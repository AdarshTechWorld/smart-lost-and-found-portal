from rest_framework import serializers

from accounts.models import UserProfile
from .models import Category, ItemReport

ALLOWED_IMAGE_CONTENT_TYPES = {'image/jpeg', 'image/jpg', 'image/png', 'image/webp'}
MAX_IMAGE_SIZE = 5 * 1024 * 1024  # 5 MB


class CategorySerializer(serializers.ModelSerializer):
    items_count = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = [
            'id',
            'category_name',
            'description',
            'is_active',
            'created_at',
            'items_count',
        ]

    def get_items_count(self, obj):
        return obj.item_reports.count()


class ItemReportSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(
        source='category.category_name', read_only=True
    )
    claims_count = serializers.SerializerMethodField()
    reporter_name = serializers.SerializerMethodField()
    reporter_email = serializers.SerializerMethodField()
    reporter_department = serializers.SerializerMethodField()

    class Meta:
        model = ItemReport
        fields = [
            'id',
            'user',
            'category',
            'category_name',
            'item_name',
            'description',
            'report_type',
            'location',
            'item_image',
            'report_date',
            'status',
            'admin_note',
            'handover_to',
            'handover_date',
            'handover_notes',
            'claims_count',
            'reporter_name',
            'reporter_email',
            'reporter_department',
            'created_at',
            'updated_at',
        ]
        read_only_fields = [
            'id',
            'user',
            'status',
            'admin_note',
            'handover_to',
            'handover_date',
            'handover_notes',
            'created_at',
            'updated_at',
        ]

    def _can_view_private(self, obj):
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return False
        return (
            request.user.is_staff
            or request.user.is_superuser
            or request.user.id == obj.user_id
        )

    def get_claims_count(self, obj):
        return obj.claims.count()

    def get_reporter_name(self, obj):
        if not self._can_view_private(obj):
            return 'Campus Member'
        return obj.user.get_full_name().strip() or obj.user.username

    def get_reporter_email(self, obj):
        if not self._can_view_private(obj):
            return ''
        return obj.user.email

    def get_reporter_department(self, obj):
        if not self._can_view_private(obj):
            return ''
        profile = UserProfile.objects.filter(user=obj.user).first()
        return profile.department if profile else ''

    def validate_item_image(self, value):
        if value is None:
            return value
        content_type = getattr(value, 'content_type', '')
        if content_type and content_type.lower() not in ALLOWED_IMAGE_CONTENT_TYPES:
            raise serializers.ValidationError(
                'Please upload a valid image file (JPG, PNG, or WEBP).'
            )
        if value.size > MAX_IMAGE_SIZE:
            raise serializers.ValidationError('Image size must be 5 MB or less.')
        return value

