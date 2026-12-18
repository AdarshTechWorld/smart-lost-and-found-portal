from django.contrib.auth.models import User
from django.db import models


class UserProfile(models.Model):
    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name='profile',
    )
    department = models.CharField(max_length=120, blank=True, default='')
    roll_number = models.CharField(max_length=60, blank=True, default='')
    phone = models.CharField(max_length=30, blank=True, default='')

    def __str__(self):
        return f"Profile - {self.user.username}"
