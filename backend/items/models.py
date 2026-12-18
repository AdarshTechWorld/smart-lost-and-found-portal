from django.db import models


class Category(models.Model):

    category_name = models.CharField(
        max_length=100,
        unique=True
    )

    description = models.TextField(
        blank=True,
        null=True
    )

    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.category_name

class ItemReport(models.Model):

    REPORT_TYPE = [
        ('LOST', 'Lost'),
        ('FOUND', 'Found'),
    ]

    STATUS_CHOICES = [
        ('PENDING', 'Pending'),
        ('APPROVED', 'Approved'),
        ('REJECTED', 'Rejected'),
        ('RETURNED', 'Returned'),
        ('CLOSED', 'Closed'),
    ]

    user = models.ForeignKey(
        'auth.User',
        on_delete=models.CASCADE,
        related_name='item_reports'
    )

    category = models.ForeignKey(
        Category,
        on_delete=models.PROTECT,
        related_name='item_reports'
    )

    item_name = models.CharField(max_length=200)

    description = models.TextField()

    report_type = models.CharField(
        max_length=10,
        choices=REPORT_TYPE
    )

    location = models.CharField(max_length=255)

    item_image = models.ImageField(
        upload_to='item_images/',
        blank=True,
        null=True
    )

    report_date = models.DateField()

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='PENDING'
    )

    admin_note = models.TextField(blank=True, default='')

    handover_to = models.CharField(max_length=200, blank=True, default='')

    handover_date = models.DateField(blank=True, null=True)

    handover_notes = models.TextField(blank=True, default='')

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.item_name} - {self.report_type}"

