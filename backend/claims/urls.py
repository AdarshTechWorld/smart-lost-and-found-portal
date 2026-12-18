from django.urls import path

from .views import AdminClaimReviewAPIView, ClaimListCreateAPIView

urlpatterns = [
    path('claims/', ClaimListCreateAPIView.as_view(), name='claim-list'),
    path('admin/claims/<int:pk>/', AdminClaimReviewAPIView.as_view(), name='admin-claim-review'),
]

