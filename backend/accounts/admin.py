from django.contrib import admin
from .models import PasswordResetCode, UserProfile


@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    list_display = ('user', 'department', 'roll_number', 'phone')
    search_fields = ('user__username', 'user__email', 'roll_number', 'department')


@admin.register(PasswordResetCode)
class PasswordResetCodeAdmin(admin.ModelAdmin):
    list_display = (
        'user',
        'is_verified',
        'is_used',
        'attempts',
        'expires_at',
        'created_at',
    )
    list_filter = ('is_verified', 'is_used')
    search_fields = ('user__username', 'user__email')
    readonly_fields = ('code_hash', 'reset_token_hash', 'created_at')
