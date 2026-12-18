from django.contrib import admin
from .models import Claim


@admin.register(Claim)
class ClaimAdmin(admin.ModelAdmin):
    list_display = ('item_report', 'claimant', 'status', 'created_at')
    list_filter = ('status',)
    search_fields = ('item_report__item_name', 'claimant__username', 'claim_description')
