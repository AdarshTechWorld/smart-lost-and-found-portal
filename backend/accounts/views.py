from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from .models import UserProfile
from .permissions import IsAdminPermission
from .serializers import (
    ChangePasswordSerializer,
    StudentRegisterSerializer,
    UserProfileSerializer,
)


class StudentRegisterAPIView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = StudentRegisterSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.save()
            return Response(
                {
                    "message": "Student registered successfully.",
                    "user": UserProfileSerializer(user).data,
                },
                status=status.HTTP_201_CREATED,
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class LoginAPIView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        identifier = str(
            request.data.get('username') or request.data.get('email') or ''
        ).strip()
        password = request.data.get('password') or ''

        if not identifier or not password:
            return Response(
                {"message": "Username/email and password are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Allow signing in with either username or registered email
        matched_user = (
            User.objects.filter(username__iexact=identifier).first()
            or User.objects.filter(email__iexact=identifier).first()
        )
        username_to_auth = matched_user.username if matched_user else identifier

        if matched_user and not matched_user.is_active:
            if matched_user.check_password(password):
                return Response(
                    {
                        "message": (
                            "Your account has been deactivated. "
                            "Please contact the administrator."
                        )
                    },
                    status=status.HTTP_403_FORBIDDEN,
                )

        user = authenticate(request, username=username_to_auth, password=password)
        if user is None:
            return Response(
                {"message": "Invalid username/email or password."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        refresh = RefreshToken.for_user(user)
        return Response(
            {
                "message": "Login successful.",
                "access": str(refresh.access_token),
                "refresh": str(refresh),
                "user": UserProfileSerializer(user).data,
            },
            status=status.HTTP_200_OK,
        )


class UserProfileAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(
            {
                "message": "Profile fetched successfully.",
                "user": UserProfileSerializer(request.user).data,
            },
            status=status.HTTP_200_OK,
        )

    def patch(self, request):
        user = request.user
        if 'first_name' in request.data:
            user.first_name = str(request.data.get('first_name') or '').strip()
        if 'last_name' in request.data:
            user.last_name = str(request.data.get('last_name') or '').strip()
        user.save(update_fields=['first_name', 'last_name'])

        profile, _ = UserProfile.objects.get_or_create(user=user)
        if 'department' in request.data:
            profile.department = str(request.data.get('department') or '').strip()
        if 'roll_number' in request.data:
            profile.roll_number = str(request.data.get('roll_number') or '').strip()
        if 'phone' in request.data:
            profile.phone = str(request.data.get('phone') or '').strip()
        profile.save()

        return Response(
            {
                "message": "Profile updated successfully.",
                "user": UserProfileSerializer(user).data,
            },
            status=status.HTTP_200_OK,
        )


class ChangePasswordAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(
            data=request.data, context={'request': request}
        )
        if serializer.is_valid():
            user = request.user
            user.set_password(serializer.validated_data['new_password'])
            user.save(update_fields=['password'])
            return Response(
                {"message": "Password updated successfully."},
                status=status.HTTP_200_OK,
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class ForgotPasswordAPIView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = str(request.data.get('email') or '').strip().lower()
        if not email:
            return Response(
                {"message": "Please provide your registered email address."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return Response(
            {
                "message": (
                    "If an account matches that email, password reset "
                    "instructions have been recorded. Please contact the "
                    "Student Welfare Cell admin if you need immediate access."
                )
            },
            status=status.HTTP_200_OK,
        )


class AdminStudentListAPIView(APIView):
    permission_classes = [IsAdminPermission]

    def get(self, request):
        students = (
            User.objects.filter(is_staff=False, is_superuser=False)
            .select_related('profile')
            .order_by('-date_joined')
        )
        return Response(
            UserProfileSerializer(students, many=True).data,
            status=status.HTTP_200_OK,
        )


class AdminStudentToggleStatusAPIView(APIView):
    permission_classes = [IsAdminPermission]

    def patch(self, request, pk):
        student = get_object_or_404(
            User, pk=pk, is_staff=False, is_superuser=False
        )
        student.is_active = not student.is_active
        student.save(update_fields=['is_active'])
        return Response(
            UserProfileSerializer(student).data,
            status=status.HTTP_200_OK,
        )
