from django.contrib.auth.models import User
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase


class ChangePasswordAPITests(APITestCase):
    def setUp(self):
        self.url = reverse('auth-change-password')
        self.student = User.objects.create_user(
            username='student1',
            email='student1@imr.edu.in',
            password='OldPassword@123',
            first_name='Asha',
            last_name='Verma',
            is_staff=False,
            is_superuser=False,
        )
        self.admin = User.objects.create_user(
            username='admin1',
            email='admin1@imr.edu.in',
            password='AdminOld@123',
            first_name='Portal',
            last_name='Admin',
            is_staff=True,
            is_superuser=True,
        )

    def test_requires_authentication(self):
        response = self.client.post(
            self.url,
            {
                'current_password': 'OldPassword@123',
                'new_password': 'NewStrongPassword@456',
                'confirm_password': 'NewStrongPassword@456',
            },
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_student_can_change_password(self):
        self.client.force_authenticate(user=self.student)
        response = self.client.post(
            self.url,
            {
                'current_password': 'OldPassword@123',
                'new_password': 'NewStrongPassword@456',
                'confirm_password': 'NewStrongPassword@456',
            },
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.student.refresh_from_db()
        self.assertTrue(self.student.check_password('NewStrongPassword@456'))
        self.assertFalse(self.student.check_password('OldPassword@123'))

    def test_admin_can_change_password(self):
        self.client.force_authenticate(user=self.admin)
        response = self.client.post(
            self.url,
            {
                'current_password': 'AdminOld@123',
                'new_password': 'AdminNewStrong@789',
                'confirm_password': 'AdminNewStrong@789',
            },
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.admin.refresh_from_db()
        self.assertTrue(self.admin.check_password('AdminNewStrong@789'))
        self.assertFalse(self.admin.check_password('AdminOld@123'))

    def test_rejects_wrong_current_password(self):
        self.client.force_authenticate(user=self.student)
        response = self.client.post(
            self.url,
            {
                'current_password': 'WrongPassword@123',
                'new_password': 'NewStrongPassword@456',
                'confirm_password': 'NewStrongPassword@456',
            },
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('current_password', response.data)

    def test_rejects_mismatched_passwords(self):
        self.client.force_authenticate(user=self.student)
        response = self.client.post(
            self.url,
            {
                'current_password': 'OldPassword@123',
                'new_password': 'NewStrongPassword@456',
                'confirm_password': 'DifferentPassword@456',
            },
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('confirm_password', response.data)

    def test_rejects_reusing_current_password(self):
        self.client.force_authenticate(user=self.student)
        response = self.client.post(
            self.url,
            {
                'current_password': 'OldPassword@123',
                'new_password': 'OldPassword@123',
                'confirm_password': 'OldPassword@123',
            },
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('new_password', response.data)

    def test_rejects_weak_common_password(self):
        self.client.force_authenticate(user=self.student)
        response = self.client.post(
            self.url,
            {
                'current_password': 'OldPassword@123',
                'new_password': 'password123',
                'confirm_password': 'password123',
            },
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('new_password', response.data)
