from django.contrib.auth.models import User
from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.exceptions import PermissionDenied
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsAdminPermission
from notifications.models import Notification
from .matching import MATCH_THRESHOLD, calculate_match_score
from .models import Category, ItemReport
from .serializers import CategorySerializer, ItemReportSerializer


def _is_admin(user):
    return bool(user and user.is_authenticated and (user.is_staff or user.is_superuser))


def _notify_admins(message):
    admins = User.objects.filter(Q(is_staff=True) | Q(is_superuser=True))
    Notification.objects.bulk_create(
        [Notification(user=admin, message=message) for admin in admins]
    )


class CategoryListCreateAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        qs = Category.objects.all().order_by('category_name')
        active_only = str(request.query_params.get('active', '')).lower() == 'true'
        if active_only:
            qs = qs.filter(is_active=True)
        return Response(
            CategorySerializer(qs, many=True).data,
            status=status.HTTP_200_OK,
        )

    def post(self, request):
        if not _is_admin(request.user):
            raise PermissionDenied('Only administrators can create categories.')
        serializer = CategorySerializer(data=request.data)
        if serializer.is_valid():
            cat = serializer.save()
            return Response(
                CategorySerializer(cat).data,
                status=status.HTTP_201_CREATED,
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class CategoryDetailAPIView(APIView):
    permission_classes = [IsAdminPermission]

    def patch(self, request, pk):
        cat = get_object_or_404(Category, pk=pk)
        serializer = CategorySerializer(cat, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        cat = get_object_or_404(Category, pk=pk)
        linked = cat.item_reports.count()
        if linked > 0:
            return Response(
                {
                    'message': (
                        f'Cannot delete category linked to {linked} report(s). '
                        'Deactivate it instead.'
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )
        cat.delete()
        return Response({'message': 'Category deleted.'}, status=status.HTTP_200_OK)


class ItemReportListCreateAPIView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request):
        user = request.user
        params = request.query_params
        qs = ItemReport.objects.select_related('category', 'user').order_by('-created_at')

        mine = str(params.get('mine', '')).lower() == 'true'
        approved_only = str(params.get('approvedOnly', '')).lower() == 'true'
        req_status = params.get('status')

        if mine:
            qs = qs.filter(user=user)
        elif not _is_admin(user):
            # Students can browse approved reports (and see returned only if explicitly allowed)
            if req_status == 'APPROVED' or approved_only or not req_status:
                qs = qs.filter(status='APPROVED')
            else:
                qs = qs.filter(Q(status='APPROVED') | Q(user=user))

        if req_status and req_status != 'ALL':
            qs = qs.filter(status=req_status.upper())

        report_type = params.get('report_type')
        if report_type and report_type != 'ALL':
            qs = qs.filter(report_type=report_type.upper())

        category = params.get('category')
        if category and category != 'ALL':
            qs = qs.filter(category_id=category)

        location = params.get('location')
        if location:
            qs = qs.filter(location__icontains=location.strip())

        date_from = params.get('date_from')
        if date_from:
            qs = qs.filter(report_date__gte=date_from)

        date_to = params.get('date_to')
        if date_to:
            qs = qs.filter(report_date__lte=date_to)

        search = params.get('search')
        if search:
            q = search.strip()
            qs = qs.filter(
                Q(item_name__icontains=q)
                | Q(description__icontains=q)
                | Q(location__icontains=q)
                | Q(category__category_name__icontains=q)
            )

        serializer = ItemReportSerializer(
            qs, many=True, context={'request': request}
        )
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        serializer = ItemReportSerializer(
            data=request.data, context={'request': request}
        )
        if serializer.is_valid():
            item = serializer.save(user=request.user, status='PENDING')
            Notification.objects.create(
                user=request.user,
                message=(
                    f'Your {item.report_type.lower()} report "{item.item_name}" '
                    'was submitted and is pending administrator review.'
                ),
            )
            reporter = request.user.get_full_name().strip() or request.user.username
            _notify_admins(
                f'New {item.report_type.lower()} report "{item.item_name}" '
                f'submitted by {reporter}.'
            )
            return Response(
                ItemReportSerializer(item, context={'request': request}).data,
                status=status.HTTP_201_CREATED,
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class ItemReportDetailAPIView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request, pk):
        item = get_object_or_404(
            ItemReport.objects.select_related('category', 'user'), pk=pk
        )
        if (
            item.status != 'APPROVED'
            and not _is_admin(request.user)
            and item.user_id != request.user.id
        ):
            # Also allow claimants to view the item they claimed
            if not item.claims.filter(claimant=request.user).exists():
                raise PermissionDenied('You do not have permission to view this report.')

        return Response(
            ItemReportSerializer(item, context={'request': request}).data,
            status=status.HTTP_200_OK,
        )

    def patch(self, request, pk):
        item = get_object_or_404(ItemReport, pk=pk)
        if not _is_admin(request.user) and item.user_id != request.user.id:
            raise PermissionDenied('You can only edit your own reports.')
        serializer = ItemReportSerializer(
            item, data=request.data, partial=True, context={'request': request}
        )
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        item = get_object_or_404(ItemReport, pk=pk)
        if not _is_admin(request.user) and item.user_id != request.user.id:
            raise PermissionDenied('You can only delete your own reports.')
        if item.status == 'RETURNED' and not _is_admin(request.user):
            return Response(
                {'message': 'Returned reports cannot be deleted by students.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        item.delete()
        return Response({'message': 'Report deleted.'}, status=status.HTTP_200_OK)


class ItemMatchesAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        item_id = request.query_params.get('item_id')
        if not item_id:
            return Response([], status=status.HTTP_200_OK)

        source = get_object_or_404(ItemReport, pk=item_id)
        opposite_type = 'FOUND' if source.report_type == 'LOST' else 'LOST'
        candidates = (
            ItemReport.objects.filter(
                status='APPROVED',
                report_type=opposite_type,
            )
            .exclude(pk=source.pk)
            .select_related('category', 'user')
        )

        results = []
        for candidate in candidates:
            score = calculate_match_score(source, candidate)
            if score and score['total'] >= MATCH_THRESHOLD:
                data = ItemReportSerializer(
                    candidate, context={'request': request}
                ).data
                data['match_score'] = score['total']
                data['match_breakdown'] = score['breakdown']
                results.append(data)

        results.sort(key=lambda x: x['match_score'], reverse=True)
        return Response(results, status=status.HTTP_200_OK)


class AdminItemReviewAPIView(APIView):
    permission_classes = [IsAdminPermission]

    def patch(self, request, pk):
        item = get_object_or_404(ItemReport, pk=pk)
        new_status = str(request.data.get('status') or '').upper()
        valid_statuses = {code for code, _ in ItemReport.STATUS_CHOICES}
        if new_status not in valid_statuses:
            return Response(
                {'message': f'Invalid status. Allowed: {", ".join(sorted(valid_statuses))}.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        admin_note = str(request.data.get('admin_note', item.admin_note) or '').strip()
        item.status = new_status
        item.admin_note = admin_note

        if new_status == 'RETURNED':
            item.handover_to = str(
                request.data.get('handover_to', item.handover_to) or 'Verified Owner'
            ).strip()
            item.handover_date = (
                request.data.get('handover_date')
                or item.handover_date
                or timezone.now().date()
            )
            item.handover_notes = str(
                request.data.get('handover_notes', item.handover_notes) or ''
            ).strip()

        item.save()

        if new_status == 'APPROVED':
            msg = f'Your report "{item.item_name}" has been approved and is now visible in search.'
        elif new_status == 'REJECTED':
            suffix = f' Note: {admin_note}' if admin_note else ''
            msg = f'Your report "{item.item_name}" was rejected.{suffix}'
        elif new_status == 'RETURNED':
            msg = f'Handover complete: "{item.item_name}" has been marked as RETURNED.'
        else:
            msg = f'Your report "{item.item_name}" status was updated to {new_status}.'

        Notification.objects.create(user=item.user, message=msg)

        # Notify owners of high-scoring opposite reports when newly approved
        if new_status == 'APPROVED':
            opposite = 'FOUND' if item.report_type == 'LOST' else 'LOST'
            for other in ItemReport.objects.filter(
                status='APPROVED', report_type=opposite
            ).exclude(pk=item.pk):
                score = calculate_match_score(item, other)
                if score and score['total'] >= MATCH_THRESHOLD:
                    Notification.objects.create(
                        user=other.user,
                        message=(
                            f'Possible match ({score["total"]}%): "{item.item_name}" '
                            f'may match your report "{other.item_name}".'
                        ),
                    )

        return Response(
            ItemReportSerializer(item, context={'request': request}).data,
            status=status.HTTP_200_OK,
        )
