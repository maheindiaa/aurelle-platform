<?php

namespace App\Services\Admin;

use App\Models\Admin\AdminAuthOtpModel;

class AdminOtpService
{
    private AdminAuthOtpModel $otpModel;

    public function __construct()
    {
        $this->otpModel = new AdminAuthOtpModel();
    }

    /**
     * Generate and send OTP.
     *
     * Supported purposes:
     * - login
     * - password_reset
     */
    public function sendOtp(
        int $adminId,
        string $email,
        string $purpose
    ): array {
        $allowedPurposes = [
            'login',
            'password_reset',
            'email_change_current',
            'email_change_new',
            'phone_change_initial',
        ];

        if (!in_array($purpose, $allowedPurposes, true)) {
            return [
                'success' => false,
                'message' => 'Invalid OTP purpose.',
            ];
        }

        $db = db_connect();

        // Invalidate previous OTPs for this admin and purpose.
        $db->table('admin_auth_otps')
            ->where('admin_id', $adminId)
            ->where('purpose', $purpose)
            ->where('consumed_at', null)
            ->update([
                'consumed_at' => date('Y-m-d H:i:s'),
            ]);

        // Generate secure 6-digit OTP.
        $otp = (string) random_int(100000, 999999);

        $now = date('Y-m-d H:i:s');

        // Store only the OTP hash.
        $saved = $this->otpModel->insert([
            'admin_id'   => $adminId,
            'email'      => strtolower(trim($email)),
            'purpose'    => $purpose,
            'otp_hash'   => password_hash($otp, PASSWORD_DEFAULT),
            'expires_at' => date('Y-m-d H:i:s', time() + 300),
            'attempts'   => 0,
            'consumed_at'=> null,
            'created_at' => $now,
        ]);

        if (!$saved) {
            return [
                'success' => false,
                'message' => 'Unable to create OTP.',
            ];
        }



        // LOCAL DEVELOPMENT: Log OTP instead of sending email.
        if (ENVIRONMENT === 'development') {
            log_message(
                'debug',
                'ELARVYN DEV OTP | Email: {email} | Purpose: {purpose} | OTP: {otp}',
                [
                    'email'   => $email,
                    'purpose' => $purpose,
                    'otp'     => $otp,
                ]
            );

            return [
                'success' => true,
                'message' => 'Development OTP generated. Check writable/logs.',
            ];
        }

        // Send OTP email.
        $mailer = service('email');

        $mailer->clear(true);
        $mailer->setTo($email);
        $purposeLabels = [
            'login' => 'Admin Login Verification',
            'password_reset' => 'Password Reset Verification',      
            'email_change_current' => 'Current Email Verification',
            'email_change_new' => 'New Email Verification',
            'phone_change_initial' => 'Mobile Registration Verification',
        ];

        $heading = $purposeLabels[$purpose];

        $mailer->setSubject('ELARVYN - ' . $heading);

        $message = '
        <!DOCTYPE html>
        <html>
        <body style="font-family:Arial,sans-serif;color:#333;">
            <div style="max-width:500px;margin:auto;padding:25px;">
                <h2 style="color:#b08d57;">ELARVYN</h2>
                <h3>' . esc($heading) . '</h3>
                <p>Your verification OTP is:</p>
                <h1 style="letter-spacing:8px;color:#b08d57;">'
                    . esc($otp) .
                '</h1>
                <p>This OTP is valid for 5 minutes.</p>
                <p>Do not share this OTP with anyone.</p>
                <hr>
                <small>ELARVYN Fine Jewellery House</small>
            </div>
        </body>
        </html>';

        $mailer->setMessage($message);
        $mailer->setMailType('html');

        if (!$mailer->send()) {
            // Invalidate OTP if email delivery fails.
            $this->otpModel->update($saved, [
                'consumed_at' => date('Y-m-d H:i:s'),
            ]);

            log_message('error', 'ELARVYN OTP email delivery failed: '
                . $mailer->printDebugger(['headers', 'subject']));

            return [
                'success' => false,
                'message' => 'Unable to send verification email.',
            ];
        }

        $mailer->clear(true);

        return [
            'success' => true,
            'message' => 'OTP sent successfully.',
        ];
    }

    /**
     * Verify OTP and consume it after successful verification.
     */
    public function verifyOtp(
        string $email,
        string $otp,
        string $purpose,
        ?int $adminId = null
    ): array {
        if (
            !in_array($purpose, [
                'login',
                'password_reset',
                'email_change_current',
                'email_change_new',
                'phone_change_initial',
            ], true) ||
            !preg_match('/^[0-9]{6}$/', $otp)
        ) {
            return [
                'success' => false,
                'message' => 'Invalid OTP.',
            ];
        }

        $otpQuery = $this->otpModel
            ->where('email', strtolower(trim($email)))
            ->where('purpose', $purpose)
            ->where('consumed_at', null);

        if ($adminId !== null) {
            $otpQuery->where('admin_id', $adminId);
        }

        $record = $otpQuery
            ->orderBy('id', 'DESC')
            ->first();

        if (!$record) {
            return [
                'success' => false,
                'message' => 'Invalid or expired OTP.',
            ];
        }

        // Check expiry.
        if (strtotime($record['expires_at']) < time()) {
            $this->otpModel->update($record['id'], [
                'consumed_at' => date('Y-m-d H:i:s'),
            ]);

            return [
                'success' => false,
                'message' => 'OTP has expired. Please request a new one.',
            ];
        }

        // Maximum 5 attempts.
        if ((int) $record['attempts'] >= 5) {
            $this->otpModel->update($record['id'], [
                'consumed_at' => date('Y-m-d H:i:s'),
            ]);

            return [
                'success' => false,
                'message' => 'Maximum OTP attempts exceeded.',
            ];
        }

        // Count this verification attempt.
        $this->otpModel->update($record['id'], [
            'attempts' => (int) $record['attempts'] + 1,
        ]);

        if (!password_verify($otp, $record['otp_hash'])) {
            return [
                'success' => false,
                'message' => 'Incorrect OTP.',
            ];
        }

        // Consume OTP so it cannot be reused.
        $this->otpModel->update($record['id'], [
            'consumed_at' => date('Y-m-d H:i:s'),
        ]);

        return [
            'success' => true,
            'admin_id' => (int) $record['admin_id'],
            'message'  => 'OTP verified successfully.',
        ];
    }
}
