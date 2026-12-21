import hashlib
import logging
import secrets
from datetime import timedelta

from django.conf import settings
from django.contrib.auth import authenticate
from django.contrib.auth.hashers import check_password, make_password
from django.contrib.auth.models import User
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.mail import send_mail
from django.core.validators import validate_email
from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from .models import PasswordResetCode, UserProfile
from .permissions import IsAdminPermission
from .serializers import (
    ChangePasswordSerializer,
    ResetPasswordSerializer,
    StudentRegisterSerializer,
    UserProfileSerializer,
    VerifyResetCodeSerializer,
)

logger = logging.getLogger(__name__)
MAX_RESET_ATTEMPTS = 5


def _hash_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode('utf-8')).hexdigest()


def _get_admin_notification_emails(exclude_email: str = '') -> list[str]:
    """Return active admin/staff recipients, excluding the requesting user."""
    configured = (
        User.objects.filter(is_active=True)
        .filter(Q(is_superuser=True) | Q(is_staff=True))
        .exclude(email='')
        .values_list('email', flat=True)
    )

    seen = {exclude_email.strip().lower()} if exclude_email else set()
    recipients = []

    for addr in configured:
        addr = addr.strip()
        if not addr:
            continue

        lowered = addr.lower()
        if lowered not in seen:
            seen.add(lowered)
            recipients.append(addr)

    return recipients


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
        if 'email' in request.data:
            user.email = str(request.data.get('email') or '').strip()
        user.save(update_fields=['first_name', 'last_name','email'])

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
        email = str(request.data.get("email") or "").strip().lower()

        if not email:
            return Response(
                {"message": "Please provide your registered email address."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            validate_email(email)
        except DjangoValidationError:
            return Response(
                {"message": "Please enter a valid email address."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = User.objects.filter(email__iexact=email).first()

        if user is None:
            return Response(
                {"message": "No account found with this email address."},
                status=status.HTTP_404_NOT_FOUND,
            )

        if not user.is_active:
            return Response(
                {
                    "message": (
                        "Your account has been deactivated. "
                        "Please contact the administrator."
                    )
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        # Check SMTP configuration
        if not settings.EMAIL_HOST_USER or not settings.EMAIL_HOST_PASSWORD:
            logger.error("Password reset email configuration is incomplete.")

            return Response(
                {
                    "message": (
                        "Email service is not configured. "
                        "Please contact the administrator."
                    )
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        ttl_minutes = getattr(
            settings,
            "PASSWORD_RESET_CODE_TTL_MINUTES",
            10
        )

        code = f"{secrets.randbelow(1_000_000):06d}"

        # Invalidate previous unused OTPs
        PasswordResetCode.objects.filter(
            user=user,
            is_used=False
        ).update(is_used=True)

        reset_record = PasswordResetCode.objects.create(
            user=user,
            code_hash=make_password(code),
            expires_at=timezone.now() + timedelta(minutes=ttl_minutes),
        )

        display_name = user.get_full_name().strip() or user.username

        # Use the same configured Gmail sender for student and admin emails.
        from_email = settings.DEFAULT_FROM_EMAIL or settings.EMAIL_HOST_USER

        user_subject = (
            "Password Reset Verification Code - Smart Lost & Found Portal"
        )

        user_body = (
            f"Hello {display_name},\n\n"
            f"Your 6-digit password reset verification code is: {code}\n\n"
            f"This code will expire in {ttl_minutes} minutes.\n\n"
            "If you did not request a password reset, please ignore this email "
            "or contact the administrator.\n\n"
            "Regards,\n"
            "Smart Lost & Found Portal"
        )
        try:
            # Send OTP to registered user
            email_sent = send_mail(
                subject=user_subject,
                message=user_body,
                from_email=from_email,
                recipient_list=[user.email],
                fail_silently=False,
            )

            if email_sent != 1:
                raise Exception("Password reset email was not sent.")

        except Exception as e:
            logger.exception(
                "Failed to send password reset email for user %s. Error: %s",
                user.pk,
                str(e)
            )

            reset_record.delete()

            return Response(
                {
                    "message": "Unable to send verification email right now. Please try again later.",
                    "error": str(e) if settings.DEBUG else None,
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        # Admin notification (without OTP)
        try:
            admin_emails = _get_admin_notification_emails(
                exclude_email=user.email
            )

            if admin_emails:
                admin_subject = (
                    f"[Admin Notification] Password Reset Requested - "
                    f"{user.username}"
                )

                admin_body = (
                    "A password reset was requested on the "
                    "Smart Lost & Found Portal.\n\n"
                    f"User: {display_name}\n"
                    f"Username: {user.username}\n"
                    f"Email: {user.email}\n\n"
                    "The verification code has been sent to the registered user."
                )

                send_mail(
                    subject=admin_subject,
                    message=admin_body,
                    from_email=from_email,
                    recipient_list=admin_emails,
                    fail_silently=False,
                )

        except Exception:
            logger.exception(
                "Failed to send admin password reset notification "
                "for user %s",
                user.pk
            )

        return Response(
            {
                "message": (
                    "A 6-digit verification code has been sent to your "
                    "registered email address."
                ),
                "email": user.email,
                "expires_in_minutes": ttl_minutes,
            },
            status=status.HTTP_200_OK,
        )


class VerifyResetCodeAPIView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = VerifyResetCodeSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(
                serializer.errors, status=status.HTTP_400_BAD_REQUEST
            )

        email = serializer.validated_data['email']
        code = serializer.validated_data['code']

        user = User.objects.filter(email__iexact=email).first()
        if user is None:
            return Response(
                {"message": "No account found with this email address."},
                status=status.HTTP_404_NOT_FOUND,
            )

        record = (
            PasswordResetCode.objects.filter(user=user, is_used=False)
            .order_by('-created_at')
            .first()
        )
        if record is None or record.is_expired:
            if record is not None:
                record.is_used = True
                record.save(update_fields=['is_used'])
            return Response(
                {
                    "message": (
                        "Verification code has expired or is invalid. "
                        "Please request a new code."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if record.attempts >= MAX_RESET_ATTEMPTS:
            record.is_used = True
            record.save(update_fields=['is_used'])
            return Response(
                {
                    "message": (
                        "Too many invalid attempts. "
                        "Please request a new verification code."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not check_password(code, record.code_hash):
            record.attempts += 1
            update_fields = ['attempts']
            if record.attempts >= MAX_RESET_ATTEMPTS:
                record.is_used = True
                update_fields.append('is_used')
                message = (
                    "Too many invalid attempts. "
                    "Please request a new verification code."
                )
            else:
                remaining = MAX_RESET_ATTEMPTS - record.attempts
                message = (
                    f"Invalid verification code. {remaining} attempt(s) remaining."
                )
            record.save(update_fields=update_fields)
            return Response(
                {"message": message},
                status=status.HTTP_400_BAD_REQUEST,
            )

        ttl_minutes = getattr(settings, 'PASSWORD_RESET_CODE_TTL_MINUTES', 10)
        raw_token = secrets.token_urlsafe(32)
        record.is_verified = True
        record.reset_token_hash = _hash_token(raw_token)
        record.expires_at = timezone.now() + timedelta(minutes=ttl_minutes)
        record.save(
            update_fields=['is_verified', 'reset_token_hash', 'expires_at']
        )

        return Response(
            {
                "message": (
                    "Code verified successfully. Please enter your new password."
                ),
                "reset_token": raw_token,
            },
            status=status.HTTP_200_OK,
        )


class ResetPasswordAPIView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = str(request.data.get('email') or '').strip().lower()
        user = User.objects.filter(email__iexact=email).first()
        if user is None:
            return Response(
                {"message": "No account found with this email address."},
                status=status.HTTP_404_NOT_FOUND,
            )

        serializer = ResetPasswordSerializer(
            data=request.data, context={'user': user}
        )
        if not serializer.is_valid():
            return Response(
                serializer.errors, status=status.HTTP_400_BAD_REQUEST
            )

        token_hash = _hash_token(serializer.validated_data['reset_token'])
        record = PasswordResetCode.objects.filter(
            user=user,
            is_verified=True,
            is_used=False,
            reset_token_hash=token_hash,
        ).first()

        if record is None or record.is_expired:
            if record is not None:
                record.is_used = True
                record.save(update_fields=['is_used'])
            return Response(
                {
                    "message": (
                        "Your verification session has expired. "
                        "Please request a new code."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        user.set_password(serializer.validated_data['new_password'])
        user.save(update_fields=['password'])

        PasswordResetCode.objects.filter(user=user, is_used=False).update(
            is_used=True
        )

        return Response(
            {
                "message": (
                    "Password reset successfully. "
                    "You can now sign in with your new password."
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
