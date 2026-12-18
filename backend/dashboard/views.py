from django.contrib.auth.models import User
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsAdminPermission
from claims.models import Claim
from claims.serializers import ClaimSerializer
from items.matching import MATCH_THRESHOLD, calculate_match_score
from items.models import Category, ItemReport
from items.serializers import ItemReportSerializer
from notifications.models import Notification


class StudentDashboardAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        my_items = (
            ItemReport.objects.filter(user=user)
            .select_related('category', 'user')
            .order_by('-created_at')
        )
        my_claims = (
            Claim.objects.filter(claimant=user)
            .select_related('item_report', 'item_report__category', 'claimant')
            .order_by('-created_at')
        )
        approved_pool = list(
            ItemReport.objects.filter(status='APPROVED').select_related('category')
        )

        possible_matches = 0
        for src in my_items.filter(status='APPROVED'):
            for cand in approved_pool:
                res = calculate_match_score(src, cand)
                if res and res['total'] >= MATCH_THRESHOLD:
                    possible_matches += 1

        return Response(
            {
                'counts': {
                    'my_reports': my_items.count(),
                    'lost_reports': my_items.filter(report_type='LOST').count(),
                    'found_reports': my_items.filter(report_type='FOUND').count(),
                    'pending_reports': my_items.filter(status='PENDING').count(),
                    'my_claims': my_claims.count(),
                    'approved_claims': my_claims.filter(status='APPROVED').count(),
                    'possible_matches': possible_matches,
                    'unread_notifications': Notification.objects.filter(
                        user=user, is_read=False
                    ).count(),
                },
                'recent_reports': ItemReportSerializer(
                    my_items[:5], many=True, context={'request': request}
                ).data,
                'recent_claims': ClaimSerializer(my_claims[:4], many=True).data,
            },
            status=status.HTTP_200_OK,
        )


class AdminDashboardAPIView(APIView):
    permission_classes = [IsAdminPermission]

    def get(self, request):
        items_qs = ItemReport.objects.select_related('category', 'user')
        claims_qs = Claim.objects.select_related(
            'item_report', 'item_report__category', 'claimant'
        )
        return Response(
            {
                'counts': {
                    'total_reports': items_qs.count(),
                    'pending_reports': items_qs.filter(status='PENDING').count(),
                    'approved_reports': items_qs.filter(status='APPROVED').count(),
                    'returned_items': items_qs.filter(status='RETURNED').count(),
                    'pending_claims': claims_qs.filter(status='PENDING').count(),
                    'total_claims': claims_qs.count(),
                    'total_students': User.objects.filter(
                        is_staff=False, is_superuser=False
                    ).count(),
                    'total_categories': Category.objects.count(),
                },
                'pending_reports': ItemReportSerializer(
                    items_qs.filter(status='PENDING').order_by('-created_at')[:5],
                    many=True,
                    context={'request': request},
                ).data,
                'pending_claims': ClaimSerializer(
                    claims_qs.filter(status='PENDING').order_by('-created_at')[:5],
                    many=True,
                ).data,
            },
            status=status.HTTP_200_OK,
        )
