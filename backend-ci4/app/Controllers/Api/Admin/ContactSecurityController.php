<?php

namespace App\Controllers\Api\Admin;

use App\Controllers\BaseController;
use App\Services\Admin\AdminOtpService;

class ContactSecurityController extends BaseController
{
    private function getAdmin()
    {
        $auth = session()->get('admin_auth');

        if (!$auth || empty($auth['id'])) {
            return null;
        }

        return db_connect()->table('admin_users')
            ->where('id', (int) $auth['id'])
            ->where('deleted_at', null)
            ->get()
            ->getRowArray();
    }

    private function otpService(): AdminOtpService
    {
        return new AdminOtpService();
    }

    /**
     * STEP 1: Send OTP to currently registered email.
     */
    public function sendCurrentEmailOtp()
    {
        $admin = $this->getAdmin();

        if (!$admin) {
            return $this->response->setStatusCode(401)->setJSON([
                'success' => false,
                'message' => 'Please login again.',
            ]);
        }

        $result = $this->otpService()->sendOtp(
            (int) $admin['id'],
            $admin['email'],
            'email_change_current'
        );

        return $this->response
            ->setStatusCode($result['success'] ? 200 : 422)
            ->setJSON($result);
    }

    /**
     * STEP 2: Verify current email OTP.
     */
    public function verifyCurrentEmailOtp()
    {
        $admin = $this->getAdmin();

        if (!$admin) {
            return $this->response->setStatusCode(401)->setJSON([
                'success' => false,
                'message' => 'Please login again.',
            ]);
        }

        $data = $this->request->getJSON(true) ?? [];
        $otp = trim($data['otp'] ?? '');

        $result = $this->otpService()->verifyOtp(
            $admin['email'],
            $otp,
            'email_change_current',
            (int) $admin['id']
        );

        if (!$result['success']) {
            return $this->response->setStatusCode(422)->setJSON($result);
        }

        session()->set('email_change_current_verified', true);

        return $this->response->setJSON([
            'success' => true,
            'message' => 'Current email verified successfully.',
        ]);
    }

    /**
     * STEP 3: Send OTP to the proposed new email.
     */
    public function sendNewEmailOtp()
    {
        $admin = $this->getAdmin();

        if (!$admin) {
            return $this->response->setStatusCode(401)->setJSON([
                'success' => false,
                'message' => 'Please login again.',
            ]);
        }

        if (!session()->get('email_change_current_verified')) {
            return $this->response->setStatusCode(403)->setJSON([
                'success' => false,
                'message' => 'Verify your current email first.',
            ]);
        }

        $data = $this->request->getJSON(true) ?? [];
        $newEmail = strtolower(trim($data['new_email'] ?? ''));

        if (!filter_var($newEmail, FILTER_VALIDATE_EMAIL)) {
            return $this->response->setStatusCode(422)->setJSON([
                'success' => false,
                'message' => 'Enter a valid new email address.',
            ]);
        }

        if ($newEmail === strtolower($admin['email'])) {
            return $this->response->setStatusCode(422)->setJSON([
                'success' => false,
                'message' => 'New email must be different from current email.',
            ]);
        }

        $duplicate = db_connect()->table('admin_users')
            ->where('email', $newEmail)
            ->where('deleted_at', null)
            ->countAllResults();

        if ($duplicate > 0) {
            return $this->response->setStatusCode(409)->setJSON([
                'success' => false,
                'message' => 'This email is already registered.',
            ]);
        }

        session()->remove('email_change_new_verified');

        session()->set('email_change_pending', [
            'admin_id' => (int) $admin['id'],
            'email' => $newEmail,
        ]);

        $result = $this->otpService()->sendOtp(
            (int) $admin['id'],
            $newEmail,
            'email_change_new'
        );

        return $this->response
            ->setStatusCode($result['success'] ? 200 : 422)
            ->setJSON($result);
    }

    /**
     * STEP 4: Verify new email OTP and update database.
     */
    public function verifyNewEmailOtp()
    {
        $admin = $this->getAdmin();

        if (!$admin) {
            return $this->response->setStatusCode(401)->setJSON([
                'success' => false,
                'message' => 'Please login again.',
            ]);
        }

        if (!session()->get('email_change_current_verified')) {
            return $this->response->setStatusCode(403)->setJSON([
                'success' => false,
                'message' => 'Verify your current email first.',
            ]);
        }

        $pending = session()->get('email_change_pending');

        if (
            !$pending ||
            (int) $pending['admin_id'] !== (int) $admin['id']
        ) {
            return $this->response->setStatusCode(403)->setJSON([
                'success' => false,
                'message' => 'Please request a new email verification OTP.',
            ]);
        }

        $data = $this->request->getJSON(true) ?? [];
        $otp = trim($data['otp'] ?? '');

        $newEmail = $pending['email'];

        $result = $this->otpService()->verifyOtp(
            $newEmail,
            $otp,
            'email_change_new',
            (int) $admin['id']
        );

        if (!$result['success']) {
            return $this->response->setStatusCode(422)->setJSON($result);
        }

        $updated = db_connect()->table('admin_users')
            ->where('email', $newEmail)
            ->where('id !=', (int) $admin['id'])
            ->where('deleted_at', null)
            ->countAllResults();

        if ($duplicate > 0) {
            session()->remove([
                'email_change_current_verified',
                'email_change_pending',
            ]);

            return $this->response->setStatusCode(409)->setJSON([
                'success' => false,
                'message' => 'This email is already registered.',
            ]);
        }

        $updated = db()->table('admin_users')
            ->where('id', (int) $admin['id'])
            ->where('deleted_at', null)
            ->update([
                'email' => $newEmail,
                'updated_at' => date('Y-m-d H:i:s'),
            ]);

        if (!$updated && db_connect()->error()['code'] !== 0) {
            return $this->response->setStatusCode(500)->setJSON([
                'success' => false,
                'message' => 'Unable to update email address.',
            ]);
        }

        session()->remove([
            'email_change_current_verified',
            'email_change_new_verified',
            'email_change_pending',
        ]);

        return $this->response->setJSON([
            'success' => true,
            'message' => 'Email address updated successfully.',
            'email' => $newEmail,
        ]);
    }
}
