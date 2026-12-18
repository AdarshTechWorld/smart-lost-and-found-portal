from django.urls import path

from .views import (
    AdminItemReviewAPIView,
    CategoryDetailAPIView,
    CategoryListCreateAPIView,
    ItemMatchesAPIView,
    ItemReportDetailAPIView,
    ItemReportListCreateAPIView,
)

urlpatterns = [
    path('categories/', CategoryListCreateAPIView.as_view(), name='category-list'),
    path('categories/<int:pk>/', CategoryDetailAPIView.as_view(), name='category-detail'),
    path('items/', ItemReportListCreateAPIView.as_view(), name='item-list'),
    path('items/matches/', ItemMatchesAPIView.as_view(), name='item-matches'),
    path('items/<int:pk>/', ItemReportDetailAPIView.as_view(), name='item-detail'),
    path('admin/items/<int:pk>/', AdminItemReviewAPIView.as_view(), name='admin-item-review'),
]

