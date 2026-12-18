from rest_framework import serializers

from accounts.models import UserProfile
from .models import Claim


class ClaimSerializer(serializers.ModelSerializer):
    item_name = serializers.CharField(source='item_report.item_name', read_only=True)
    report_type = serializers.CharField(source='item_report.report_type', read_only=True)
    item_status = serializers.CharField(source='item_report.status', read_only=True)
    item_location = serializers.CharField(source='item_report.location', read_only=True)
    item_date = serializers.DateField(source='item_report.report_date', read_only=True)
    item_category_name = serializers.CharField(
        source='item_report.category.category_name', read_only=True
    )
    claimant_name = serializers.SerializerMethodField()
    claimant_email = serializers.CharField(source='claimant.email', read_only=True)
    claimant_department = serializers.SerializerMethodField()
    claimant_roll_number = serializers.SerializerMethodField()

    class Meta:
        model = Claim
        fields = [
            'id',
            'item_report',
            'claimant',
            'claim_description',
            'status',
            'admin_note',
            'item_name',
            'report_type',
            'item_status',
            'item_location',
            'item_date',
            'item_category_name',
            'claimant_name',
            'claimant_email',
            'claimant_department',
            'claimant_roll_number',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'claimant', 'status', 'admin_note', 'created_at', 'updated_at']

    def _profile(self, obj):
        return UserProfile.objects.filter(user=obj.claimant).first()

    def get_claimant_name(self, obj):
        return obj.claimant.get_full_name().strip() or obj.claimant.username

    def get_claimant_department(self, obj):
        profile = self._profile(obj)
        return profile.department if profile else ''

    def get_claimant_roll_number(self, obj):
        profile = self._profile(obj)
        return profile.roll_number if profile else ''

