<?php

namespace App\Controllers\Api\Store;

use App\Controllers\BaseController;
use CodeIgniter\Database\Exceptions\DatabaseException;
use Throwable;

class CheckoutController extends BaseController
{
    private int $storeId = 1;

    /**
     * POST /api/checkout
     *
     * Required header:
     * X-Cart-Token: token returned by GET /api/cart
     */
    public function placeOrder()
    {
        $data = $this->request->getJSON(true) ?? [];

        $validation = service('validation');

        $validation->setRules([
            'name'            => 'required|min_length[2]|max_length[150]',
            'email'           => 'permit_empty|valid_email|max_length[150]',
            'phone'           => 'required|min_length[10]|max_length[20]',
            'shipping_address'=> 'required',
            'billing_address' => 'permit_empty',
            'notes'           => 'permit_empty|max_length[1000]',
            'payment_method'  => 'required|in_list[cod,upi]',
        ]);

        if (!$validation->run($data)) {
            return $this->response
                ->setStatusCode(422)
                ->setJSON([
                    'status' => 'error',
                    'message' => 'Please check the checkout details.',
                    'errors' => $validation->getErrors(),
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

        $shippingAddress = $this->formatAddress($data['shipping_address']);
        $billingAddress = $this->formatAddress(
            $data['billing_address'] ?? null
        );

        if ($shippingAddress === null) {
            return $this->response
                ->setStatusCode(422)
                ->setJSON([
                    'status' => 'error',
                    'message' => 'Invalid shipping address.',
                ]);
        }

        if ($billingAddress === null) {
            $billingAddress = $shippingAddress;
        }

        $db = \Config\Database::connect();

        try {
            $db->transBegin();

            // Lock and verify the active cart.
            $cart = $db->query(
                'SELECT * FROM carts
                 WHERE store_id = ?
                   AND cart_token = ?
                   AND status = ?
                 LIMIT 1 FOR UPDATE',
                [$this->storeId, $cartToken, 'active']
            )->getRowArray();

            if (!$cart) {
                $db->transRollback();

                return $this->response
                    ->setStatusCode(404)
                    ->setJSON([
                        'status' => 'error',
                        'message' => 'Active cart not found.',
                    ]);
            }

            // Lock cart items and their products.
            $cartItems = $db->query(
                'SELECT
                    ci.id AS cart_item_id,
                    ci.product_id,
                    ci.quantity,
                    p.name AS product_name,
                    p.sku,
                    p.price,
                    p.stock,
                    p.status AS product_status
                 FROM cart_items ci
                 INNER JOIN products p ON p.id = ci.product_id
                 WHERE ci.cart_id = ?
                   AND p.store_id = ?
                 FOR UPDATE',
                [$cart['id'], $this->storeId]
            )->getResultArray();

            if (empty($cartItems)) {
                $db->transRollback();

                return $this->response
                    ->setStatusCode(422)
                    ->setJSON([
                        'status' => 'error',
                        'message' => 'Your cart is empty.',
                    ]);
            }

            // Recheck stock and calculate prices from the database.
            $subtotal = 0;

            foreach ($cartItems as $item) {
                $quantity = (int) $item['quantity'];
                $stock = (int) $item['stock'];

                if (
                    $item['product_status'] !== 'active' ||
                    $quantity < 1 ||
                    $quantity > $stock
                ) {
                    $db->transRollback();

                    return $this->response
                        ->setStatusCode(422)
                        ->setJSON([
                            'status' => 'error',
                            'message' => 'Insufficient stock or an unavailable product.',
                            'product' => $item['product_name'],
                            'available_stock' => $stock,
                        ]);
                }

                $subtotal += (float) $item['price'] * $quantity;
            }

            $subtotal = round($subtotal, 2);

            // Find an existing customer in this store.
            $customerBuilder = $db->table('customers')
                ->where('store_id', $this->storeId);

            $email = trim($data['email'] ?? '');
            $phone = trim($data['phone']);

            if ($email !== '') {
                $customerBuilder->groupStart()
                    ->where('email', $email)
                    ->orWhere('phone', $phone)
                    ->groupEnd();
            } else {
                $customerBuilder->where('phone', $phone);
            }

            $customer = $customerBuilder->get()->getRowArray();

            $customerData = [
                'store_id' => $this->storeId,
                'name' => trim($data['name']),
                'email' => $email !== '' ? $email : null,
                'phone' => $phone,
            ];

            if ($customer) {
                $db->table('customers')
                    ->where('id', $customer['id'])
                    ->update($customerData);

                $customerId = (int) $customer['id'];
            } else {
                $db->table('customers')->insert($customerData);
                $customerId = (int) $db->insertID();
            }

            // Initial checkout: no configured shipping, tax or discounts.
            $shippingAmount = 0;
            $taxAmount = 0;
            $discountAmount = 0;
            $totalAmount = round(
                $subtotal + $shippingAmount + $taxAmount - $discountAmount,
                2
            );

            $orderNumber = 'ELA-' . date('Ymd') . '-'
                . strtoupper(bin2hex(random_bytes(4)));

            $orderData = [
                'store_id' => $this->storeId,
                'customer_id' => $customerId,
                'customer_email' => $email !== '' ? $email : null,
                'customer_phone' => $phone,
                'order_number' => $orderNumber,
                'status' => 'pending',
                'payment_status' => 'pending',
                'payment_method' => $data['payment_method'],
                'subtotal' => $subtotal,
                'discount_amount' => $discountAmount,
                'shipping_amount' => $shippingAmount,
                'tax_amount' => $taxAmount,
                'total_amount' => $totalAmount,
                'shipping_address' => $shippingAddress,
                'billing_address' => $billingAddress,
                'notes' => trim($data['notes'] ?? ''),
            ];

            $db->table('orders')->insert($orderData);
            $orderId = (int) $db->insertID();

            if ($orderId < 1) {
                throw new DatabaseException('Order could not be created.');
            }

            // Create order items, deduct stock and record movements.
            foreach ($cartItems as $item) {
                $quantity = (int) $item['quantity'];
                $unitPrice = (float) $item['price'];
                $lineTotal = round($unitPrice * $quantity, 2);

                $db->table('order_items')->insert([
                    'order_id' => $orderId,
                    'product_id' => $item['product_id'],
                    'product_name' => $item['product_name'],
                    'sku' => $item['sku'],
                    'quantity' => $quantity,
                    'unit_price' => $unitPrice,
                    'line_total' => $lineTotal,
                ]);

                $previousStock = (int) $item['stock'];
                $newStock = $previousStock - $quantity;

                $db->table('products')
                    ->where('id', $item['product_id'])
                    ->where('store_id', $this->storeId)
                    ->update(['stock' => $newStock]);

                $db->table('inventory_movements')->insert([
                    'store_id' => $this->storeId,
                    'product_id' => $item['product_id'],
                    'movement_type' => 'sale',
                    'quantity' => $quantity,
                    'previous_stock' => $previousStock,
                    'new_stock' => $newStock,
                    'reason' => 'Order ' . $orderNumber,
                    'created_at' => date('Y-m-d H:i:s'),
                ]);
            }

            // Mark cart as checked out; retain its items for order history
            // only through order_items, not in the active cart.
            $db->table('carts')
                ->where('id', $cart['id'])
                ->update(['status' => 'checked_out']);

            if ($db->transStatus() === false) {
                throw new DatabaseException('Checkout transaction failed.');
            }

            $db->transCommit();

            return $this->response
                ->setStatusCode(201)
                ->setJSON([
                    'status' => 'success',
                    'message' => 'Your order has been placed successfully.',
                    'data' => [
                        'order_id' => $orderId,
                        'order_number' => $orderNumber,
                        'order_status' => 'pending',
                        'payment_method' => $data['payment_method'],
                        'payment_status' => 'pending',
                        'subtotal' => $subtotal,
                        'shipping_amount' => $shippingAmount,
                        'tax_amount' => $taxAmount,
                        'total_amount' => $totalAmount,
                    ],
                ]);

        } catch (Throwable $e) {
            if ($db->transStatus() !== false) {
                $db->transRollback();
            } else {
                $db->transRollback();
            }

            log_message('error', 'Checkout failed: ' . $e->getMessage());

            return $this->response
                ->setStatusCode(500)
                ->setJSON([
                    'status' => 'error',
                    'message' => 'Unable to place your order. Please try again.',
                ]);
        }
    }

    /**
     * Accept either an address string or an address object.
     */
    private function formatAddress($address): ?string
    {
        if (is_string($address)) {
            $address = trim($address);

            return $address !== '' ? $address : null;
        }

        if (is_array($address) && !empty($address)) {
            return json_encode(
                $address,
                JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES
            ) ?: null;
        }

        return null;
    }
}
