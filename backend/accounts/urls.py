from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from .views import (
    StudentRegisterAPIView,
    LoginAPIView,
    UserProfileAPIView
)

urlpatterns = [
    path('register/', StudentRegisterAPIView.as_view()),
    path('login/', LoginAPIView.as_view()),
    path('profile/', UserProfileAPIView.as_view()),
    path('token/refresh/', TokenRefreshView.as_view()),
]