from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from .views import (
    ChangePasswordAPIView,
    ForgotPasswordAPIView,
    LoginAPIView,
    ResetPasswordAPIView,
    StudentRegisterAPIView,
    UserProfileAPIView,
    VerifyResetCodeAPIView,
)

urlpatterns = [
    path('register/', StudentRegisterAPIView.as_view(), name='auth-register'),
    path('login/', LoginAPIView.as_view(), name='auth-login'),
    path('profile/', UserProfileAPIView.as_view(), name='auth-profile'),
    path(
        'change-password/',
        ChangePasswordAPIView.as_view(),
        name='auth-change-password',
    ),
    path(
        'forgot-password/',
        ForgotPasswordAPIView.as_view(),
        name='auth-forgot-password',
    ),
    path(
        'forgot-password/verify/',
        VerifyResetCodeAPIView.as_view(),
        name='auth-forgot-password-verify',
    ),
    path(
        'forgot-password/reset/',
        ResetPasswordAPIView.as_view(),
        name='auth-forgot-password-reset',
    ),
    path('token/refresh/', TokenRefreshView.as_view(), name='token-refresh'),
]
