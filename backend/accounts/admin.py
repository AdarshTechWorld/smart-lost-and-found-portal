from django.contrib import admin
from .models import UserProfile


@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    list_display = ('user', 'department', 'roll_number', 'phone')
    search_fields = ('user__username', 'user__email', 'roll_number', 'department')
