<?php

namespace App\Controllers\Api\Admin;

use App\Controllers\BaseController;
use App\Models\CouponModel;

class CouponController extends BaseController
{
    protected CouponModel $coupons;

    public function __construct()
    {
        $this->coupons = new CouponModel();
    }

    private function storeId(): ?int
    {
        $auth = session()->get('admin_auth');

        if (!is_array($auth) || empty($auth['store_id'])) {
            return null;
        }

        return (int) $auth['store_id'];
    }

    private function respond(array $data, int $status = 200)
    {
        return $this->response
            ->setStatusCode($status)
            ->setJSON($data);
    }

    public function index()
    {
        $storeId = $this->storeId();

        if (!$storeId) {
            return $this->respond([
                'status' => 'error',
                'message' => 'Admin session not found.',
            ], 401);
        }

        $rows = $this->coupons
            ->where('store_id', $storeId)
            ->orderBy('id', 'DESC')
            ->findAll();

        return $this->respond([
            'status' => 'success',
            'coupons' => $rows,
            'total' => count($rows),
        ]);
    }

    public function show($id)
    {
        $storeId = $this->storeId();

        $coupon = $this->coupons
            ->where('store_id', $storeId)
            ->find((int) $id);

        if (!$coupon) {
            return $this->respond([
                'status' => 'error',
                'message' => 'Coupon not found.',
            ], 404);
        }

        return $this->respond([
            'status' => 'success',
            'coupon' => $coupon,
        ]);
    }

    public function create()
    {
        $storeId = $this->storeId();

        if (!$storeId) {
            return $this->respond([
                'status' => 'error',
                'message' => 'Admin session not found.',
            ], 401);
        }

        $data = $this->request->getJSON(true) ?? [];

        $code = strtoupper(trim($data['code'] ?? ''));
        $type = $data['discount_type'] ?? '';
        $value = $data['discount_value'] ?? null;

        if (
            !preg_match('/^[A-Z0-9_-]{3,50}$/', $code)
            || !in_array($type, ['percentage', 'fixed'], true)
            || !is_numeric($value)
            || (float) $value <= 0
            || ($type === 'percentage' && (float) $value > 100)
        ) {
            return $this->respond([
                'status' => 'error',
                'message' => 'Enter a valid coupon code and discount.',
            ], 422);
        }

        $db = db_connect();

        $exists = $db->table('coupons')
            ->where('store_id', $storeId)
            ->where('code', $code)
            ->countAllResults();

        if ($exists) {
            return $this->respond([
                'status' => 'error',
                'message' => 'This coupon code already exists.',
            ], 409);
        }

        $minimum = $data['minimum_order_amount'] ?? 0;
        $maximum = $data['maximum_discount'] ?? null;
        $usageLimit = $data['usage_limit'] ?? null;
        $customerLimit = $data['per_customer_limit'] ?? 1;

        if (
            !is_numeric($minimum) || (float) $minimum < 0 ||
            ($maximum !== null && (!is_numeric($maximum) || (float) $maximum < 0)) ||
            ($usageLimit !== null && (!is_numeric($usageLimit) || (int) $usageLimit < 1)) ||
            !is_numeric($customerLimit) || (int) $customerLimit < 1
        ) {
            return $this->respond([
                'status' => 'error',
                'message' => 'Invalid minimum amount or usage limits.',
            ], 422);
        }

        $now = date('Y-m-d H:i:s');

        $insert = [
            'store_id' => $storeId,
            'code' => $code,
            'description' => trim($data['description'] ?? ''),
            'discount_type' => $type,
            'discount_value' => $value,
            'minimum_order_amount' => $minimum,
            'maximum_discount' => $maximum,
            'usage_limit' => $usageLimit,
            'usage_count' => 0,
            'per_customer_limit' => $customerLimit,
            'starts_at' => $data['starts_at'] ?? null,
            'expires_at' => $data['expires_at'] ?? null,
            'is_active' => !empty($data['is_active']) ? 1 : 0,
            'created_at' => $now,
            'updated_at' => $now,
        ];

        if (!$this->coupons->insert($insert)) {
            return $this->respond([
                'status' => 'error',
                'message' => 'Could not create coupon.',
                'errors' => $this->coupons->errors(),
            ], 500);
        }

        return $this->respond([
            'status' => 'success',
            'message' => 'Coupon created successfully.',
            'id' => $this->coupons->getInsertID(),
        ], 201);
    }

    public function update($id)
    {
        $storeId = $this->storeId();

        $coupon = $this->coupons
            ->where('store_id', $storeId)
            ->find((int) $id);

        if (!$coupon) {
            return $this->respond([
                'status' => 'error',
                'message' => 'Coupon not found.',
            ], 404);
        }

        $data = $this->request->getJSON(true) ?? [];

        $code = strtoupper(trim($data['code'] ?? $coupon['code']));
        $type = $data['discount_type'] ?? $coupon['discount_type'];
        $value = $data['discount_value'] ?? $coupon['discount_value'];

        if (
            !preg_match('/^[A-Z0-9_-]{3,50}$/', $code)
            || !in_array($type, ['percentage', 'fixed'], true)
            || !is_numeric($value)
            || (float) $value <= 0
            || ($type === 'percentage' && (float) $value > 100)
        ) {
            return $this->respond([
                'status' => 'error',
                'message' => 'Invalid coupon code or discount.',
            ], 422);
        }

        $duplicate = $this->coupons
            ->where('store_id', $storeId)
            ->where('code', $code)
            ->where('id !=', (int) $id)
            ->first();

        if ($duplicate) {
            return $this->respond([
                'status' => 'error',
                'message' => 'Coupon code already exists.',
            ], 409);
        }

        $allowed = [
            'code', 'description', 'discount_type', 'discount_value',
            'minimum_order_amount', 'maximum_discount', 'usage_limit',
            'per_customer_limit', 'starts_at', 'expires_at', 'is_active',
        ];

        $update = [];

        foreach ($allowed as $field) {
            if (array_key_exists($field, $data)) {
                $update[$field] = $data[$field];
            }
        }

        $update['code'] = $code;
        $update['discount_type'] = $type;
        $update['discount_value'] = $value;
        $update['updated_at'] = date('Y-m-d H:i:s');

        if (!$this->coupons->update((int) $id, $update)) {
            return $this->respond([
                'status' => 'error',
                'message' => 'Could not update coupon.',
            ], 500);
        }

        return $this->respond([
            'status' => 'success',
            'message' => 'Coupon updated successfully.',
        ]);
    }



    /**
     * PATCH /api/admin/coupons/{id}/status
     * Activate or deactivate coupon
     */
    public function updateStatus($id)
    {
        $storeId = $this->storeId();

        if (!$storeId) {
            return $this->respond([
                'status' => 'error',
                'message' => 'Admin session not found.',
            ], 401);
        }

        $coupon = $this->coupons
            ->where('store_id', $storeId)
            ->find((int) $id);

        if (!$coupon) {
            return $this->respond([
                'status' => 'error',
                'message' => 'Coupon not found.',
            ], 404);
        }

        $data = $this->request->getJSON(true) ?? [];

        if (!array_key_exists('is_active', $data)
            || !in_array($data['is_active'], [0, 1, '0', '1', true, false], true)
        ) {
            return $this->respond([
                'status' => 'error',
                'message' => 'is_active must be 0 or 1.',
            ], 422);
        }

        $updated = $this->coupons->update((int) $id, [
            'is_active' => (int) $data['is_active'],
            'updated_at' => date('Y-m-d H:i:s'),
        ]);

        if (!$updated) {
            return $this->respond([
                'status' => 'error',
                'message' => 'Could not update coupon status.',
            ], 500);
        }

        return $this->respond([
            'status' => 'success',
            'message' => 'Coupon status updated successfully.',
            'is_active' => (int) $data['is_active'],
        ]);
    }


    public function delete($id)
    {
        $storeId = $this->storeId();

        $coupon = $this->coupons
            ->where('store_id', $storeId)
            ->find((int) $id);

        if (!$coupon) {
            return $this->respond([
                'status' => 'error',
                'message' => 'Coupon not found.',
            ], 404);
        }

        $this->coupons->delete((int) $id);

        return $this->respond([
            'status' => 'success',
            'message' => 'Coupon deleted successfully.',
        ]);
    }
}
