from django.contrib.auth.models import User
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
