<?php

namespace App\Controllers\Api\Customer;

use App\Controllers\BaseController;
use App\Models\CustomerModel;
use App\Libraries\CustomerOtpService;

class AuthController extends BaseController
{
    private function jsonResponse(
        array $data,
        int $status = 200
    ) {
        return $this->response
            ->setStatusCode($status)
            ->setJSON($data);
    }

    /**
     * Resolve the active ELARVYN store.
     * Store ID is never accepted from the frontend.
     */
    private function getStore(): ?array
    {
        $slug = env('STORE_SLUG', 'elarvyn');

        return db_connect()
            ->table('stores')
            ->where('slug', $slug)
            ->where('status', 'active')
            ->get()
            ->getRowArray();
    }

    /**
     * CUSTOMER REGISTRATION
     * POST /api/customer/register
     */
    public function register()
    {
        $data = $this->request->getJSON(true);

        if (!is_array($data)) {
            $data = $this->request->getPost();
        }

        $name = trim($data['name'] ?? '');
        $email = strtolower(trim($data['email'] ?? ''));
        $phone = preg_replace('/\D+/', '', $data['phone'] ?? '');
        $countryCode = trim($data['country_code'] ?? '+91');
        $password = $data['password'] ?? '';
        $confirmPassword = $data['confirm_password'] ?? '';

        if ($name === '' || strlen($name) > 150) {
            return $this->jsonResponse([
                'success' => false,
                'message' => 'Please enter a valid full name.',
            ], 422);
        }

        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            return $this->jsonResponse([
                'success' => false,
                'message' => 'Please enter a valid email address.',
            ], 422);
        }

        if (!preg_match('/^[0-9]{7,15}$/', $phone)) {
            return $this->jsonResponse([
                'success' => false,
                'message' => 'Please enter a valid mobile number.',
            ], 422);
        }

        if (!preg_match('/^\+[1-9][0-9]{0,6}$/', $countryCode)) {
            return $this->jsonResponse([
                'success' => false,
                'message' => 'Invalid country calling code.',
            ], 422);
        }

        if (
            !is_string($password) ||
            strlen($password) < 8 ||
            strlen($password) > 72
        ) {
            return $this->jsonResponse([
                'success' => false,
                'message' => 'Password must be between 8 and 72 characters.',
            ], 422);
        }

        if ($password !== $confirmPassword) {
            return $this->jsonResponse([
                'success' => false,
                'message' => 'Passwords do not match.',
            ], 422);
        }

        $store = $this->getStore();

        if (!$store) {
            return $this->jsonResponse([
                'success' => false,
                'message' => 'Store is not available.',
            ], 503);
        }

        $storeId = (int) $store['id'];
        $fullPhone = $countryCode . $phone;

        $customerModel = new CustomerModel();

        // Check duplicate email within this store.
        $existingEmail = $customerModel
            ->where('store_id', $storeId)
            ->where('email', $email)
            ->first();

        if ($existingEmail) {
            return $this->jsonResponse([
                'success' => false,
                'message' => 'This email is already registered.',
            ], 409);
        }

        // Check duplicate mobile number within this store.
        $existingPhone = $customerModel
            ->where('store_id', $storeId)
            ->where('phone', $phone)
            ->where('country_code', $countryCode)
            ->first();

        if ($existingPhone) {
            return $this->jsonResponse([
                'success' => false,
                'message' => 'This mobile number is already registered.',
            ], 409);
        }

        // Create a pending customer account.
        $customerId = $customerModel->insert([
            'store_id' => $storeId,
            'name' => $name,
            'email' => $email,
            'phone' => $phone,
            'country_code' => $countryCode,
            'password_hash' => password_hash(
                $password,
                PASSWORD_DEFAULT
            ),
            'email_verified_at' => null,
            'phone_verified_at' => null,
            'account_status' => 'pending',
        ], true);

        if (!$customerId) {
            return $this->jsonResponse([
                'success' => false,
                'message' => 'Unable to create your account.',
            ], 500);
        }

        // Send email OTP.
        $otpService = new CustomerOtpService();

        $emailResult = $otpService->sendOtp(
            $storeId,
            (int) $customerId,
            'email',
            'registration',
            $email
        );

        // Send mobile OTP.
        $phoneResult = $otpService->sendOtp(
            $storeId,
            (int) $customerId,
            'sms',
            'registration',
            $fullPhone
        );

        $response = [
            'success' => $emailResult['success'] &&
                         $phoneResult['success'],
            'message' => 'Registration request processed.',
            'customer_id' => (int) $customerId,
            'verification' => [
                'email' => [
                    'success' => $emailResult['success'],
                    'message' => $emailResult['message'],
                ],
                'mobile' => [
                    'success' => $phoneResult['success'],
                    'message' => $phoneResult['message'],
                ],
            ],
        ];

        // Demo OTPs are returned only in local development demo mode.
        if (
            ENVIRONMENT === 'development' &&
            strtolower((string) env('OTP_MODE', 'production')) === 'demo'
        ) {
            if (isset($emailResult['debug_otp'])) {
                $response['verification']['email']['demo_otp'] =
                    $emailResult['debug_otp'];
            }

            if (isset($phoneResult['debug_otp'])) {
                $response['verification']['mobile']['demo_otp'] =
                    $phoneResult['debug_otp'];
            }
        }

        return $this->jsonResponse(
            $response,
            $response['success'] ? 201 : 422
        );
    }

    /**
     * VERIFY EMAIL OR MOBILE OTP
     * POST /api/customer/verify-otp
     */
    public function verifyOtp()
    {
        $data = $this->request->getJSON(true);

        if (!is_array($data)) {
            $data = $this->request->getPost();
        }

        $channel = strtolower(trim($data['channel'] ?? ''));
        $otp = trim($data['otp'] ?? '');
        $destination = trim($data['destination'] ?? '');

        if (!in_array($channel, ['email', 'sms'], true)) {
            return $this->jsonResponse([
                'success' => false,
                'message' => 'Invalid verification channel.',
            ], 422);
        }

        if (!preg_match('/^[0-9]{6}$/', $otp)) {
            return $this->jsonResponse([
                'success' => false,
                'message' => 'Please enter a valid 6-digit OTP.',
            ], 422);
        }

        $store = $this->getStore();

        if (!$store) {
            return $this->jsonResponse([
                'success' => false,
                'message' => 'Store is not available.',
            ], 503);
        }

        $storeId = (int) $store['id'];

        // Verify OTP using the customer OTP service.
        $otpService = new CustomerOtpService();

        $result = $otpService->verifyOtp(
            $storeId,
            $destination,
            $channel,
            'registration',
            $otp
        );

        if (empty($result['success'])) {
            return $this->jsonResponse([
                'success' => false,
                'message' => $result['message'] ??
                    'OTP verification failed.',
            ], 422);
        }

        $customerId = (int) ($result['customer_id'] ?? 0);

        if ($customerId < 1) {
            return $this->jsonResponse([
                'success' => false,
                'message' => 'Invalid customer verification.',
            ], 422);
        }

        $customerModel = new CustomerModel();

        $customer = $customerModel
            ->where('id', $customerId)
            ->where('store_id', $storeId)
            ->first();

        if (!$customer) {
            return $this->jsonResponse([
                'success' => false,
                'message' => 'Customer account not found.',
            ], 404);
        }

        // Update only the verified channel.
        $verifiedChannel = $result['channel'] ?? $channel;

        if ($verifiedChannel === 'email') {
            $customerModel->update($customerId, [
                'email_verified_at' => date('Y-m-d H:i:s'),
            ]);
        } elseif ($verifiedChannel === 'sms') {
            $customerModel->update($customerId, [
                'phone_verified_at' => date('Y-m-d H:i:s'),
            ]);
        }

        // Activate only after both verifications are complete.
        $customer = $customerModel
            ->where('id', $customerId)
            ->where('store_id', $storeId)
            ->first();

        $activated = false;

        if (
            !empty($customer['email_verified_at']) &&
            !empty($customer['phone_verified_at'])
        ) {
            $customerModel->update($customerId, [
                'account_status' => 'active',
            ]);

            $activated = true;
        }

        return $this->jsonResponse([
            'success' => true,
            'message' => $activated
                ? 'Your ELARVYN account is now active.'
                : 'Verification successful. Please verify the other channel.',
            'verified_channel' => $verifiedChannel,
            'account_status' => $activated ? 'active' : 'pending',
            'next_step' => $activated
                ? 'login'
                : 'verify_remaining_channel',
        ]);
    }



    /**
     * CUSTOMER LOGIN
     * POST /api/customer/login
     */
    public function login()
    {
        $data = $this->request->getJSON(true);

        if (!is_array($data)) {
            $data = $this->request->getPost();
        }

        $identifier = trim($data['identifier'] ?? '');
        $password = $data['password'] ?? '';
        $countryCode = trim($data['country_code'] ?? '+91');

        if ($identifier === '' || !is_string($password) || $password === '') {
            return $this->jsonResponse([
                'success' => false,
                'message' => 'Email/mobile and password are required.',
            ], 422);
        }

        $store = $this->getStore();

        if (!$store) {
            return $this->jsonResponse([
                'success' => false,
                'message' => 'Store is not available.',
            ], 503);
        }

        $storeId = (int) $store['id'];
        $customerModel = new CustomerModel();

        // Find customer by email or mobile.
        $builder = $customerModel
            ->where('store_id', $storeId);

        if (filter_var($identifier, FILTER_VALIDATE_EMAIL)) {
            $builder->where('email', strtolower($identifier));
        } else {
            $phone = preg_replace('/\D+/', '', $identifier);
            $codeDigits = preg_replace('/\D+/', '', $countryCode);

            // Support mobile entered with or without country code.
            if (
                $codeDigits !== '' &&
                str_starts_with($phone, $codeDigits) &&
                strlen($phone) > strlen($codeDigits) + 7
            ) {
                $phone = substr($phone, strlen($codeDigits));
            }

            if (
                !preg_match('/^[0-9]{7,15}$/', $phone) ||
                !preg_match('/^\+[1-9][0-9]{0,6}$/', $countryCode)
            ) {
                return $this->jsonResponse([
                    'success' => false,
                    'message' => 'Please enter a valid email or mobile number.',
                ], 422);
            }

            $builder
                ->where('phone', $phone)
                ->where('country_code', $countryCode);
        }

        $customer = $builder->first();

        // Use a generic message to avoid revealing account existence.
        if (
            !$customer ||
            empty($customer['password_hash']) ||
            !password_verify($password, $customer['password_hash'])
        ) {
            return $this->jsonResponse([
                'success' => false,
                'message' => 'Invalid login credentials.',
            ], 401);
        }

        if ($customer['account_status'] !== 'active') {
            return $this->jsonResponse([
                'success' => false,
                'message' => 'Your account is not active. Please complete verification.',
                'account_status' => $customer['account_status'],
                'next_step' => 'verify_account',
            ], 403);
        }

        if (
            empty($customer['email_verified_at']) ||
            empty($customer['phone_verified_at'])
        ) {
            return $this->jsonResponse([
                'success' => false,
                'message' => 'Please verify your email and mobile number.',
            ], 403);
        }

        // Separate customer session. Admin session remains untouched.
        $session = session();
        $session->regenerate(true);

        $session->set('customer_auth', [
            'id' => (int) $customer['id'],
            'store_id' => $storeId,
            'name' => $customer['name'],
            'email' => $customer['email'],
            'phone' => $customer['phone'],
            'country_code' => $customer['country_code'],
            'authenticated' => true,
        ]);

        return $this->jsonResponse([
            'success' => true,
            'message' => 'Login successful.',
            'customer' => [
                'id' => (int) $customer['id'],
                'name' => $customer['name'],
                'email' => $customer['email'],
                'phone' => $customer['phone'],
                'country_code' => $customer['country_code'],
            ],
        ]);
    }

    /**
     * GET CURRENT CUSTOMER
     * GET /api/customer/me
     */
    public function me()
    {
        $auth = session()->get('customer_auth');

        if (empty($auth['authenticated']) || empty($auth['id'])) {
            return $this->jsonResponse([
                'success' => false,
                'message' => 'Please login first.',
            ], 401);
        }

        $customer = (new CustomerModel())
            ->where('id', (int) $auth['id'])
            ->where('store_id', (int) $auth['store_id'])
            ->first();

        if (!$customer || $customer['account_status'] !== 'active') {
            session()->remove('customer_auth');

            return $this->jsonResponse([
                'success' => false,
                'message' => 'Customer account is unavailable.',
            ], 401);
        }

        return $this->jsonResponse([
            'success' => true,
            'customer' => [
                'id' => (int) $customer['id'],
                'name' => $customer['name'],
                'email' => $customer['email'],
                'phone' => $customer['phone'],
                'country_code' => $customer['country_code'],
            ],
        ]);
    }

    /**
     * CUSTOMER LOGOUT
     * POST /api/customer/logout
     */
    public function logout()
    {
        session()->remove('customer_auth');

        return $this->jsonResponse([
            'success' => true,
            'message' => 'Logout successful.',
        ]);
    }



    /**
     * RESEND CUSTOMER OTP
     * POST /api/customer/resend-otp
     */
    public function resendOtp()
    {
        $data = $this->request->getJSON(true);

        if (!is_array($data)) {
            $data = $this->request->getPost();
        }

        $channel = strtolower(trim($data['channel'] ?? ''));
        $destination = trim($data['destination'] ?? '');

        if (!in_array($channel, ['email', 'sms'], true) || $destination === '') {
            return $this->jsonResponse([
                'success' => false,
                'message' => 'Valid channel and destination are required.',
            ], 422);
        }

        $store = $this->getStore();

        if (!$store) {
            return $this->jsonResponse([
                'success' => false,
                'message' => 'Store is not available.',
            ], 503);
        }

        $storeId = (int) $store['id'];
        $customerModel = new CustomerModel();

        if ($channel === 'email') {
            $destination = strtolower($destination);

            if (!filter_var($destination, FILTER_VALIDATE_EMAIL)) {
                return $this->jsonResponse([
                    'success' => false,
                    'message' => 'Invalid email address.',
                ], 422);
            }

            $customer = $customerModel
                ->where('store_id', $storeId)
                ->where('email', $destination)
                ->first();

            $verified = $customer['email_verified_at'] ?? null;
        } else {
            // Expected format: +919876501234
            if (!preg_match('/^\+[1-9][0-9]{7,14}$/', $destination)) {
                return $this->jsonResponse([
                    'success' => false,
                    'message' => 'Enter mobile number with country code.',
                ], 422);
            }

            $digits = substr($destination, 1);
            $phone = substr($digits, -10);
            $countryCode = '+' . substr($digits, 0, -10);

            $customer = $customerModel
                ->where('store_id', $storeId)
                ->where('phone', $phone)
                ->where('country_code', $countryCode)
                ->first();

            $verified = $customer['phone_verified_at'] ?? null;
        }

        if (!$customer || $customer['account_status'] !== 'pending') {
            return $this->jsonResponse([
                'success' => false,
                'message' => 'Pending customer account not found.',
            ], 404);
        }

        if (!empty($verified)) {
            return $this->jsonResponse([
                'success' => false,
                'message' => 'This contact is already verified.',
            ], 409);
        }

        $otpService = new CustomerOtpService();

        $result = $otpService->sendOtp(
            $storeId,
            (int) $customer['id'],
            $channel,
            'registration',
            $destination
        );

        if (empty($result['success'])) {
            return $this->jsonResponse([
                'success' => false,
                'message' => $result['message'] ?? 'Unable to resend OTP.',
                'retry_after' => $result['retry_after'] ?? null,
            ], 429);
        }

        $response = [
            'success' => true,
            'message' => 'OTP sent successfully.',
            'expires_in' => $result['expires_in'] ?? 300,
        ];

        if (
            ENVIRONMENT === 'development' &&
            strtolower((string) env('OTP_MODE', 'production')) === 'demo' &&
            isset($result['debug_otp'])
        ) {
            $response['demo_otp'] = $result['debug_otp'];
        }

        return $this->jsonResponse($response);
    }


}
