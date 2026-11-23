<?php

namespace App\Libraries;

use App\Models\CustomerOtpModel;

class CustomerOtpService
{
    private CustomerOtpModel $otpModel;

    private int $expirySeconds = 300;
    private int $cooldownSeconds = 60;
    private int $maxAttempts = 5;

    public function __construct()
    {
        $this->otpModel = new CustomerOtpModel();
    }

    public function sendOtp(
        int $storeId,
        ?int $customerId,
        string $channel,
        string $purpose,
        string $destination
    ): array {
        $channel = strtolower(trim($channel));
        $destination = trim($destination);

        if (!in_array($channel, ['email', 'sms'], true)) {
            return [
                'success' => false,
                'message' => 'Invalid OTP channel.',
            ];
        }

        if ($storeId < 1 || $destination === '') {
            return [
                'success' => false,
                'message' => 'Invalid OTP request.',
            ];
        }

        if ($channel === 'email' &&
            !filter_var($destination, FILTER_VALIDATE_EMAIL)) {
            return [
                'success' => false,
                'message' => 'Invalid email address.',
            ];
        }

        $now = date('Y-m-d H:i:s');

        // Find latest OTP for cooldown.
        $recent = $this->otpModel
            ->where('store_id', $storeId)
            ->where('destination', $destination)
            ->where('purpose', $purpose)
            ->orderBy('id', 'DESC')
            ->first();

        if ($recent) {
            $lastSent = strtotime($recent['last_sent_at']);

            if (
                $lastSent !== false &&
                time() - $lastSent < $this->cooldownSeconds
            ) {
                return [
                    'success' => false,
                    'message' => 'Please wait before requesting another OTP.',
                    'retry_after' => $this->cooldownSeconds -
                        (time() - $lastSent),
                ];
            }
        }

        // Generate secure OTP.
        $otp = (string) random_int(100000, 999999);

        // Invalidate previous unverified OTPs.
        $this->otpModel
            ->where('store_id', $storeId)
            ->where('destination', $destination)
            ->where('purpose', $purpose)
            ->where('verified_at', null)
            ->set(['expires_at' => $now])
            ->update();

        $saved = $this->otpModel->insert([
            'customer_id' => $customerId,
            'store_id' => $storeId,
            'channel' => $channel,
            'purpose' => $purpose,
            'destination' => $destination,
            'otp_hash' => password_hash($otp, PASSWORD_DEFAULT),
            'expires_at' => date(
                'Y-m-d H:i:s',
                time() + $this->expirySeconds
            ),
            'attempts' => 0,
            'max_attempts' => $this->maxAttempts,
            'last_sent_at' => $now,
            'verified_at' => null,
            'created_at' => $now,
        ]);

        if (!$saved) {
            return [
                'success' => false,
                'message' => 'Unable to create OTP.',
            ];
        }

        $isDemo = (
            ENVIRONMENT === 'development' &&
            strtolower((string) env('OTP_MODE', 'production')) === 'demo'
        );

        // DEVELOPMENT DEMO MODE.
        if ($isDemo) {
            log_message(
                'debug',
                'ELARVYN CUSTOMER DEMO OTP | Channel: {channel} | Destination: {destination} | Purpose: {purpose} | OTP: {otp}',
                [
                    'channel' => $channel,
                    'destination' => $destination,
                    'purpose' => $purpose,
                    'otp' => $otp,
                ]
            );

            return [
                'success' => true,
                'message' => 'Development OTP generated.',
                'otp_id' => $saved,
                'debug_otp' => $otp,
                'expires_in' => $this->expirySeconds,
            ];
        }

        // Production SMS requires a configured SMS provider.
        if ($channel === 'sms') {
            $this->otpModel->update($saved, [
                'expires_at' => $now,
            ]);

            log_message(
                'error',
                'Customer SMS provider is not configured.'
            );

            return [
                'success' => false,
                'message' => 'Mobile OTP delivery is not configured.',
            ];
        }

        // Production email delivery.
        $mailer = service('email');

        $mailer->clear(true);
        $mailer->setTo($destination);
        $mailer->setSubject('ELARVYN - Email Verification');

        $message = '
        <!DOCTYPE html>
        <html>
        <body style="font-family:Arial,sans-serif;color:#333;">
            <div style="max-width:500px;margin:auto;padding:25px;">
                <h2 style="color:#b08d57;">ELARVYN</h2>
                <h3>Email Verification</h3>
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
            $this->otpModel->update($saved, [
                'expires_at' => $now,
            ]);

            log_message(
                'error',
                'Customer OTP email delivery failed: {details}',
                [
                    'details' => $mailer->printDebugger([
                        'headers',
                        'subject',
                    ]),
                ]
            );

            $mailer->clear(true);

            return [
                'success' => false,
                'message' => 'Unable to send verification email.',
            ];
        }

        $mailer->clear(true);

        return [
            'success' => true,
            'message' => 'OTP sent successfully.',
            'otp_id' => $saved,
            'expires_in' => $this->expirySeconds,
        ];
    }

    
public function verifyOtp(
    int $storeId,
    string $destination,
    string $channel,
    string $purpose,
    string $submittedOtp
): array {

    $channel = strtolower(trim($channel));
    $destination = trim($destination);

    if (!in_array($channel, ['email', 'sms'], true)) {
        return [
            'success' => false,
            'message' => 'Invalid OTP channel.',
        ];
    }

    if (!preg_match('/^[0-9]{6}$/', $submittedOtp)) {
        return [
            'success' => false,
            'message' => 'Invalid OTP format.',
        ];
    }

    $record = $this->otpModel
        ->where('store_id', $storeId)
        ->where('destination', $destination)
        ->where('channel', $channel)
        ->where('purpose', $purpose)
        ->where('verified_at', null)
        ->orderBy('id', 'DESC')
        ->first();

    if (!$record) {
        return [
            'success' => false,
            'message' => 'Invalid or expired OTP.',
        ];
    }

    if (strtotime($record['expires_at']) <= time()) {
        return [
            'success' => false,
            'message' => 'OTP has expired.',
        ];
    }

    if ((int) $record['attempts'] >=
        (int) $record['max_attempts']) {
        return [
            'success' => false,
            'message' => 'Maximum OTP attempts exceeded.',
        ];
    }

    $this->otpModel->update($record['id'], [
        'attempts' => (int) $record['attempts'] + 1,
    ]);

    if (!password_verify($submittedOtp, $record['otp_hash'])) {
        return [
            'success' => false,
            'message' => 'Incorrect OTP.',
        ];
    }

    $this->otpModel->update($record['id'], [
        'verified_at' => date('Y-m-d H:i:s'),
    ]);

    return [
        'success' => true,
        'message' => 'OTP verified successfully.',
        'customer_id' => $record['customer_id'],
        'channel' => $record['channel'],
    ];
}

}
