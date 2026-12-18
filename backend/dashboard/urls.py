from django.urls import path

from accounts.views import (
    AdminStudentListAPIView,
    AdminStudentToggleStatusAPIView,
)
from .views import AdminDashboardAPIView, StudentDashboardAPIView

urlpatterns = [
    path(
        'dashboard/student/',
        StudentDashboardAPIView.as_view(),
        name='student-dashboard',
    ),
    path(
        'admin/dashboard/',
        AdminDashboardAPIView.as_view(),
        name='admin-dashboard',
    ),
    path(
        'admin/students/',
        AdminStudentListAPIView.as_view(),
        name='admin-students',
    ),
    path(
        'admin/students/<int:pk>/toggle-status/',
        AdminStudentToggleStatusAPIView.as_view(),
        name='admin-student-toggle',
    ),
]

