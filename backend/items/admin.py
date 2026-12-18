from django.contrib import admin
from .models import Category, ItemReport


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ('category_name', 'is_active', 'created_at')
    search_fields = ('category_name',)
    list_filter = ('is_active',)


@admin.register(ItemReport)
class ItemReportAdmin(admin.ModelAdmin):
    list_display = (
        'item_name',
        'report_type',
        'category',
        'location',
        'report_date',
        'status',
        'user',
    )
    list_filter = ('report_type', 'status', 'category')
    search_fields = ('item_name', 'description', 'location', 'user__username')
