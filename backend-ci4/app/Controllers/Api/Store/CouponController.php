<?php

namespace App\Controllers\Api\Store;

use App\Controllers\BaseController;

class CouponController extends BaseController
{
    private int $storeId = 1;

    /**
     * POST /api/coupons/apply
     */
    public function available()
    {
        $db = \Config\Database::connect();
        $now = date('Y-m-d H:i:s');

        $builder = $db->table('coupons')
            ->select([
                'id',
                'code',
                'description',
                'discount_type',
                'discount_value',
                'minimum_order_amount',
                'maximum_discount',
                'starts_at',
                'expires_at',
            ])
            ->where('store_id', $this->storeId)
            ->where('is_active', 1);

        // Coupon start date
        $builder->groupStart()
            ->where('starts_at', null)
            ->orWhere('starts_at <=', $now)
            ->groupEnd();

        // Coupon expiry date
        $builder->groupStart()
            ->where('expires_at', null)
            ->orWhere('expires_at >=', $now)
            ->groupEnd();

        // Usage limit
        $builder->groupStart()
            ->where('usage_limit', null)
            ->orWhere('usage_count < usage_limit', null, false)
            ->groupEnd();

        $coupons = $builder
            ->orderBy('id', 'DESC')
            ->get()
            ->getResultArray();

        return $this->response->setJSON([
            'status' => 'success',
            'message' => 'Available coupons fetched successfully.',
            'data' => [
                'coupons' => $coupons,
                'total' => count($coupons),
            ],
        ]);
    }

    public function apply()
    {
        $data = $this->request->getJSON(true) ?? [];

        $code = strtoupper(trim($data['code'] ?? ''));

        if ($code === '') {
            return $this->response
                ->setStatusCode(422)
                ->setJSON([
                    'status' => 'error',
                    'message' => 'Please enter a coupon code.',
                ]);
        }

        $cartToken = $this->request->getHeaderLine('X-Cart-Token');

        if ($cartToken === '') {
            return $this->response
                ->setStatusCode(400)
                ->setJSON([
                    'status' => 'error',
                    'message' => 'Cart token is required.',
                ]);
        }

        $db = \Config\Database::connect();

        // Find active cart
        $cart = $db->table('carts')
            ->where('store_id', $this->storeId)
            ->where('cart_token', $cartToken)
            ->where('status', 'active')
            ->get()
            ->getRowArray();

        if (!$cart) {
            return $this->response
                ->setStatusCode(404)
                ->setJSON([
                    'status' => 'error',
                    'message' => 'Active cart not found.',
                ]);
        }

        // Calculate subtotal from database prices
        $cartItems = $db->table('cart_items ci')
            ->select('ci.quantity, p.price, p.stock, p.status')
            ->join('products p', 'p.id = ci.product_id')
            ->where('ci.cart_id', $cart['id'])
            ->where('p.store_id', $this->storeId)
            ->get()
            ->getResultArray();

        if (empty($cartItems)) {
            return $this->response
                ->setStatusCode(422)
                ->setJSON([
                    'status' => 'error',
                    'message' => 'Your cart is empty.',
                ]);
        }

        $subtotal = 0;

        foreach ($cartItems as $item) {
            $quantity = (int) $item['quantity'];
            $stock = (int) $item['stock'];

            if (
                $item['status'] !== 'active' ||
                $quantity < 1 ||
                $quantity > $stock
            ) {
                return $this->response
                    ->setStatusCode(422)
                    ->setJSON([
                        'status' => 'error',
                        'message' => 'Cart contains an unavailable product.',
                    ]);
            }

            $subtotal += (float) $item['price'] * $quantity;
        }

        $subtotal = round($subtotal, 2);

        // Find coupon
        $coupon = $db->table('coupons')
            ->where('store_id', $this->storeId)
            ->where('code', $code)
            ->where('is_active', 1)
            ->get()
            ->getRowArray();

        if (!$coupon) {
            return $this->response
                ->setStatusCode(422)
                ->setJSON([
                    'status' => 'error',
                    'message' => 'Invalid or inactive coupon code.',
                ]);
        }

        $now = date('Y-m-d H:i:s');

        if (
            !empty($coupon['starts_at']) &&
            $now < $coupon['starts_at']
        ) {
            return $this->response
                ->setStatusCode(422)
                ->setJSON([
                    'status' => 'error',
                    'message' => 'This coupon is not active yet.',
                ]);
        }

        if (
            !empty($coupon['expires_at']) &&
            $now > $coupon['expires_at']
        ) {
            return $this->response
                ->setStatusCode(422)
                ->setJSON([
                    'status' => 'error',
                    'message' => 'This coupon has expired.',
                ]);
        }

        if (
            $coupon['usage_limit'] !== null &&
            (int) $coupon['usage_count'] >=
            (int) $coupon['usage_limit']
        ) {
            return $this->response
                ->setStatusCode(422)
                ->setJSON([
                    'status' => 'error',
                    'message' => 'Coupon usage limit reached.',
                ]);
        }

        $minimumOrder = (float) $coupon['minimum_order_amount'];

        if ($subtotal < $minimumOrder) {
            return $this->response
                ->setStatusCode(422)
                ->setJSON([
                    'status' => 'error',
                    'message' => 'Minimum order value is '
                        . '₹' . number_format($minimumOrder, 2),
                ]);
        }

        // Calculate discount
        $discountValue = (float) $coupon['discount_value'];

        if ($coupon['discount_type'] === 'percentage') {
            $discount = ($subtotal * $discountValue) / 100;

            if ($coupon['maximum_discount'] !== null) {
                $discount = min(
                    $discount,
                    (float) $coupon['maximum_discount']
                );
            }
        } else {
            $discount = $discountValue;
        }

        $discount = round(
            min($discount, $subtotal),
            2
        );

        $total = round($subtotal - $discount, 2);

        return $this->response->setJSON([
            'status' => 'success',
            'message' => 'Coupon applied successfully.',
            'data' => [
                'coupon_id' => (int) $coupon['id'],
                'code' => $coupon['code'],
                'description' => $coupon['description'],
                'discount_type' => $coupon['discount_type'],
                'discount_value' => $discountValue,
                'subtotal' => $subtotal,
                'discount_amount' => $discount,
                'total' => $total,
            ],
        ]);
    }
}
