from django.urls import path

from .views import (
    NotificationListAPIView,
    NotificationMarkAllReadAPIView,
    NotificationMarkReadAPIView,
)

urlpatterns = [
    path('notifications/', NotificationListAPIView.as_view(), name='notification-list'),
    path(
        'notifications/mark-all-read/',
        NotificationMarkAllReadAPIView.as_view(),
        name='notification-mark-all-read',
    ),
    path(
        'notifications/<int:pk>/',
        NotificationMarkReadAPIView.as_view(),
        name='notification-mark-read',
    ),
]

