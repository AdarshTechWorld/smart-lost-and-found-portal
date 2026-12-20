import re
from datetime import timedelta

from django.contrib.auth.models import User
from django.core import mail
from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from .models import PasswordResetCode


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


class ForgotPasswordOTPFlowTests(APITestCase):
    def setUp(self):
        self.forgot_url = reverse('auth-forgot-password')
        self.verify_url = reverse('auth-forgot-password-verify')
        self.reset_url = reverse('auth-forgot-password-reset')
        self.student = User.objects.create_user(
            username='student_otp',
            email='student_otp@imr.edu.in',
            password='OldPassword@123',
            first_name='Riya',
            last_name='Sharma',
            is_staff=False,
            is_superuser=False,
        )
        self.admin = User.objects.create_user(
            username='admin_otp',
            email='admin_otp@imr.edu.in',
            password='AdminPassword@123',
            first_name='Portal',
            last_name='Admin',
            is_staff=True,
            is_superuser=True,
        )

    def _extract_code(self, body):
        match = re.search(r'\b(\d{6})\b', body)
        self.assertIsNotNone(match, f"No 6-digit code found in email body: {body}")
        return match.group(1)

    def test_unknown_email_returns_404_and_sends_no_mail(self):
        response = self.client.post(
            self.forgot_url, {'email': 'nobody@imr.edu.in'}, format='json'
        )
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.assertEqual(len(mail.outbox), 0)

    def test_full_otp_reset_flow_sends_user_and_admin_email(self):
        # Step 1: Request 6-digit code
        req_res = self.client.post(
            self.forgot_url, {'email': self.student.email}, format='json'
        )
        self.assertEqual(req_res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(mail.outbox), 2)

        user_mail = next(
            m for m in mail.outbox if self.student.email in m.to
        )
        admin_mail = next(
            m for m in mail.outbox if self.admin.email in m.to
        )
        user_code = self._extract_code(user_mail.body)
        admin_code = self._extract_code(admin_mail.body)
        self.assertEqual(user_code, admin_code)

        # Step 2: Verify 6-digit code
        verify_res = self.client.post(
            self.verify_url,
            {'email': self.student.email, 'code': user_code},
            format='json',
        )
        self.assertEqual(verify_res.status_code, status.HTTP_200_OK)
        reset_token = verify_res.data['reset_token']
        self.assertTrue(reset_token)

        # Step 3: Reset password with only new_password & confirm_password
        reset_res = self.client.post(
            self.reset_url,
            {
                'email': self.student.email,
                'reset_token': reset_token,
                'new_password': 'RecoveredStrong@999',
                'confirm_password': 'RecoveredStrong@999',
            },
            format='json',
        )
        self.assertEqual(reset_res.status_code, status.HTTP_200_OK)
        self.student.refresh_from_db()
        self.assertTrue(self.student.check_password('RecoveredStrong@999'))
        self.assertFalse(self.student.check_password('OldPassword@123'))

        # Token cannot be reused
        reuse_res = self.client.post(
            self.reset_url,
            {
                'email': self.student.email,
                'reset_token': reset_token,
                'new_password': 'AnotherStrong@888',
                'confirm_password': 'AnotherStrong@888',
            },
            format='json',
        )
        self.assertEqual(reuse_res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_invalid_and_expired_codes_are_rejected(self):
        self.client.post(
            self.forgot_url, {'email': self.student.email}, format='json'
        )
        code = self._extract_code(mail.outbox[0].body)
        wrong_code = '000000' if code != '000000' else '111111'

        wrong_res = self.client.post(
            self.verify_url,
            {'email': self.student.email, 'code': wrong_code},
            format='json',
        )
        self.assertEqual(wrong_res.status_code, status.HTTP_400_BAD_REQUEST)

        PasswordResetCode.objects.filter(user=self.student).update(
            expires_at=timezone.now() - timedelta(minutes=1)
        )
        expired_res = self.client.post(
            self.verify_url,
            {'email': self.student.email, 'code': code},
            format='json',
        )
        self.assertEqual(expired_res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_reset_rejects_mismatched_passwords_and_unverified_token(self):
        bad_token_res = self.client.post(
            self.reset_url,
            {
                'email': self.student.email,
                'reset_token': 'forged-token',
                'new_password': 'RecoveredStrong@999',
                'confirm_password': 'RecoveredStrong@999',
            },
            format='json',
        )
        self.assertEqual(bad_token_res.status_code, status.HTTP_400_BAD_REQUEST)

        self.client.post(
            self.forgot_url, {'email': self.student.email}, format='json'
        )
        code = self._extract_code(mail.outbox[0].body)
        verify_res = self.client.post(
            self.verify_url,
            {'email': self.student.email, 'code': code},
            format='json',
        )
        token = verify_res.data['reset_token']

        mismatch_res = self.client.post(
            self.reset_url,
            {
                'email': self.student.email,
                'reset_token': token,
                'new_password': 'RecoveredStrong@999',
                'confirm_password': 'DifferentPassword@999',
            },
            format='json',
        )
        self.assertEqual(mismatch_res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('confirm_password', mismatch_res.data)
