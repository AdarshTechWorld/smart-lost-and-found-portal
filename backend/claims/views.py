from django.contrib.auth.models import User
from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsAdminPermission
from items.models import ItemReport
from notifications.models import Notification
from .models import Claim
from .serializers import ClaimSerializer


def _is_admin(user):
    return bool(user and user.is_authenticated and (user.is_staff or user.is_superuser))


def _notify_admins(message):
    admins = User.objects.filter(Q(is_staff=True) | Q(is_superuser=True))
    Notification.objects.bulk_create(
        [Notification(user=admin, message=message) for admin in admins]
    )


class ClaimListCreateAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        qs = Claim.objects.select_related(
            'item_report', 'item_report__category', 'claimant'
        ).order_by('-created_at')

        mine = str(request.query_params.get('mine', '')).lower() == 'true'
        if mine or not _is_admin(user):
            qs = qs.filter(claimant=user)

        req_status = request.query_params.get('status')
        if req_status and req_status != 'ALL':
            qs = qs.filter(status=req_status.upper())

        return Response(ClaimSerializer(qs, many=True).data, status=status.HTTP_200_OK)

    def post(self, request):
        item_id = request.data.get('item_report')
        claim_description = str(request.data.get('claim_description') or '').strip()

        if not item_id:
            return Response(
                {'message': 'Item report ID is required.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if len(claim_description) < 15:
            return Response(
                {'message': 'Please provide supporting details (at least 15 characters).'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        item = get_object_or_404(ItemReport, pk=item_id)
        if item.status != 'APPROVED':
            return Response(
                {'message': 'Claims can only be submitted on approved reports.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if item.user_id == request.user.id:
            return Response(
                {'message': 'You cannot submit a claim on your own report.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if Claim.objects.filter(
            item_report=item, claimant=request.user, status='PENDING'
        ).exists():
            return Response(
                {'message': 'You already have a pending claim for this item.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        claim = Claim.objects.create(
            item_report=item,
            claimant=request.user,
            claim_description=claim_description,
            status='PENDING',
        )

        Notification.objects.create(
            user=request.user,
            message=(
                f'Your claim for "{item.item_name}" has been submitted and is '
                'awaiting administrator verification.'
            ),
        )
        claimant_name = request.user.get_full_name().strip() or request.user.username
        _notify_admins(
            f'New ownership claim submitted by {claimant_name} for "{item.item_name}".'
        )

        return Response(ClaimSerializer(claim).data, status=status.HTTP_201_CREATED)


class AdminClaimReviewAPIView(APIView):
    permission_classes = [IsAdminPermission]

    def patch(self, request, pk):
        claim = get_object_or_404(
            Claim.objects.select_related('item_report', 'claimant'), pk=pk
        )
        new_status = str(request.data.get('status') or '').upper()
        if new_status not in {'APPROVED', 'REJECTED', 'PENDING'}:
            return Response(
                {'message': 'Status must be APPROVED, REJECTED, or PENDING.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        admin_note = str(request.data.get('admin_note', claim.admin_note) or '').strip()
        claim.status = new_status
        claim.admin_note = admin_note
        claim.save(update_fields=['status', 'admin_note', 'updated_at'])

        item_name = claim.item_report.item_name
        if new_status == 'APPROVED':
            msg = (
                f'Your claim for "{item_name}" was APPROVED! Please visit the '
                'Student Welfare Cell for physical handover verification.'
            )
        elif new_status == 'REJECTED':
            suffix = f' Reason: {admin_note}' if admin_note else ''
            msg = f'Your claim for "{item_name}" was REJECTED.{suffix}'
        else:
            msg = f'Your claim for "{item_name}" status was updated to {new_status}.'

        Notification.objects.create(user=claim.claimant, message=msg)
        return Response(ClaimSerializer(claim).data, status=status.HTTP_200_OK)
