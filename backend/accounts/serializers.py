from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

from notifications.models import Notification
from .models import UserProfile


class StudentRegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)
    department = serializers.CharField(required=False, allow_blank=True, default='MCA')
    roll_number = serializers.CharField(required=False, allow_blank=True, default='')
    phone = serializers.CharField(required=False, allow_blank=True, default='')

    class Meta:
        model = User
        fields = [
            'id',
            'username',
            'first_name',
            'last_name',
            'email',
            'password',
            'department',
            'roll_number',
            'phone',
        ]

    def validate_username(self, value):
        value = value.strip()
        if len(value) < 3:
            raise serializers.ValidationError("Username must be at least 3 characters.")
        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError("Username is already taken.")
        return value

    def validate_email(self, value):
        value = value.strip().lower()
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("Email already registered.")
        return value

    def create(self, validated_data):
        department = validated_data.pop('department', 'MCA')
        roll_number = validated_data.pop('roll_number', '')
        phone = validated_data.pop('phone', '')

        user = User.objects.create_user(
            username=validated_data['username'].strip(),
            first_name=validated_data.get('first_name', '').strip(),
            last_name=validated_data.get('last_name', '').strip(),
            email=validated_data['email'].strip().lower(),
            password=validated_data['password'],
            is_staff=False,
            is_superuser=False,
        )

        UserProfile.objects.create(
            user=user,
            department=department.strip(),
            roll_number=roll_number.strip(),
            phone=phone.strip(),
        )

        Notification.objects.create(
            user=user,
            message=(
                'Welcome to the Smart Lost & Found Portal! You can now report '
                'lost/found items and submit ownership claims.'
            ),
        )
        return user


class UserProfileSerializer(serializers.ModelSerializer):
    full_name = serializers.SerializerMethodField()
    department = serializers.SerializerMethodField()
    roll_number = serializers.SerializerMethodField()
    phone = serializers.SerializerMethodField()
    created_at = serializers.DateTimeField(source='date_joined', read_only=True)
    reports_count = serializers.SerializerMethodField()
    claims_count = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id',
            'username',
            'first_name',
            'last_name',
            'full_name',
            'email',
            'department',
            'roll_number',
            'phone',
            'is_staff',
            'is_superuser',
            'is_active',
            'created_at',
            'reports_count',
            'claims_count',
        ]

    def _get_profile(self, obj):
        profile, _ = UserProfile.objects.get_or_create(user=obj)
        return profile

    def get_full_name(self, obj):
        return obj.get_full_name().strip() or obj.username

    def get_department(self, obj):
        return self._get_profile(obj).department

    def get_roll_number(self, obj):
        return self._get_profile(obj).roll_number

    def get_phone(self, obj):
        return self._get_profile(obj).phone

    def get_reports_count(self, obj):
        return obj.item_reports.count()

    def get_claims_count(self, obj):
        return obj.claims.count()


class ChangePasswordSerializer(serializers.Serializer):
    current_password = serializers.CharField(write_only=True, required=True)
    new_password = serializers.CharField(
        write_only=True, required=True, min_length=8
    )
    confirm_password = serializers.CharField(write_only=True, required=True)

    def validate_current_password(self, value):
        user = self.context['request'].user
        if not user.check_password(value):
            raise serializers.ValidationError("Current password is incorrect.")
        return value

    def validate(self, attrs):
        user = self.context['request'].user
        current_password = attrs.get('current_password')
        new_password = attrs.get('new_password')
        confirm_password = attrs.get('confirm_password')

        if new_password != confirm_password:
            raise serializers.ValidationError(
                {"confirm_password": ["New passwords do not match."]}
            )

        if current_password and new_password == current_password:
            raise serializers.ValidationError(
                {
                    "new_password": [
                        "New password must be different from your current password."
                    ]
                }
            )

        try:
            validate_password(new_password, user=user)
        except DjangoValidationError as exc:
            raise serializers.ValidationError(
                {"new_password": list(exc.messages)}
            )

        return attrs


class VerifyResetCodeSerializer(serializers.Serializer):
    email = serializers.EmailField(required=True)
    code = serializers.RegexField(
        regex=r'^\d{6}$',
        required=True,
        error_messages={
            'invalid': 'Please enter the 6-digit verification code.',
            'blank': 'Verification code is required.',
        },
    )

    def validate_email(self, value):
        return value.strip().lower()


class ResetPasswordSerializer(serializers.Serializer):
    email = serializers.EmailField(required=True)
    reset_token = serializers.CharField(required=True, write_only=True)
    new_password = serializers.CharField(
        required=True, write_only=True, min_length=8
    )
    confirm_password = serializers.CharField(required=True, write_only=True)

    def validate_email(self, value):
        return value.strip().lower()

    def validate(self, attrs):
        new_password = attrs.get('new_password')
        confirm_password = attrs.get('confirm_password')

        if new_password != confirm_password:
            raise serializers.ValidationError(
                {"confirm_password": ["Passwords do not match."]}
            )

        user = self.context.get('user')
        try:
            validate_password(new_password, user=user)
        except DjangoValidationError as exc:
            raise serializers.ValidationError(
                {"new_password": list(exc.messages)}
            )

        return attrs
