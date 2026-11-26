<?php

namespace App\Controllers\Api\Store;

use App\Controllers\BaseController;
use App\Models\CartModel;
use App\Models\CartItemModel;
use App\Models\ProductModel;

class CartController extends BaseController
{
    private int $storeId = 1;

    private function getCart(bool $create = true): ?array
    {
        $token = $this->request->getHeaderLine('X-Cart-Token');
        $model = new CartModel();

        if ($token !== '') {
            $cart = $model
                ->where('store_id', $this->storeId)
                ->where('cart_token', $token)
                ->where('status', 'active')
                ->first();

            if ($cart) {
                return $cart;
            }

            return null;
        }

        if (!$create) {
            return null;
        }

        $token = bin2hex(random_bytes(32));

        $id = $model->insert([
            'store_id' => $this->storeId,
            'cart_token' => $token,
            'status' => 'active',
        ]);

        return $model->find($id);
    }

    private function cartResponse(array $cart)
    {
        $items = (new CartItemModel())
            ->where('cart_id', $cart['id'])
            ->findAll();

        $total = 0;

        foreach ($items as &$item) {
            $product = (new ProductModel())->find($item['product_id']);

            $item['product'] = $product ? [
                'id' => $product['id'],
                'name' => $product['name'],
                'slug' => $product['slug'],
                'sku' => $product['sku'],
                'image' => $product['featured_image'],
                'available_stock' => $product['stock'],
            ] : null;

            $item['line_total'] = (float) $item['unit_price']
                * (int) $item['quantity'];

            $total += $item['line_total'];
        }

        return $this->response->setJSON([
            'status' => 'success',
            'cart_token' => $cart['cart_token'],
            'total_items' => count($items),
            'subtotal' => round($total, 2),
            'data' => $items,
        ]);
    }

    // GET /api/cart
    
    public function show()
    {
        $cart = $this->getCart();

        if (!$cart) {
            return $this->response
                ->setStatusCode(404)
                ->setJSON([
                    'status' => 'error',
                    'message' => 'Cart not found. Start a new cart.',
                ]);
        }

        return $this->cartResponse($cart);
    }


    // POST /api/cart/items
    public function add()
    {
        $data = $this->request->getJSON(true) ?? [];

        $validation = service('validation');
        $validation->setRules([
            'product_id' => 'required|integer',
            'quantity' => 'required|integer|greater_than[0]',
        ]);

        if (!$validation->run($data)) {
            return $this->response->setStatusCode(422)->setJSON([
                'status' => 'error',
                'errors' => $validation->getErrors(),
            ]);
        }

        $product = (new ProductModel())
            ->where('store_id', $this->storeId)
            ->where('status', 'active')
            ->find($data['product_id']);

        if (!$product) {
            return $this->response->setStatusCode(404)->setJSON([
                'status' => 'error',
                'message' => 'Product unavailable.',
            ]);
        }

        $cart = $this->getCart();

        if (!$cart) {
            return $this->response->setStatusCode(400)->setJSON([
                'status' => 'error',
                'message' => 'Invalid cart token.',
            ]);
        }

        $items = new CartItemModel();

        $existing = $items
            ->where('cart_id', $cart['id'])
            ->where('product_id', $product['id'])
            ->first();

        $quantity = (int) $data['quantity']
            + (int) ($existing['quantity'] ?? 0);

        if ($quantity > (int) $product['stock']) {
            return $this->response->setStatusCode(422)->setJSON([
                'status' => 'error',
                'message' => 'Requested quantity exceeds available stock.',
            ]);
        }

        if ($existing) {
            $items->update($existing['id'], [
                'quantity' => $quantity,
                'unit_price' => $product['price'],
            ]);
        } else {
            $items->insert([
                'cart_id' => $cart['id'],
                'product_id' => $product['id'],
                'quantity' => $quantity,
                'unit_price' => $product['price'],
            ]);
        }

        return $this->cartResponse($cart);
    }

    // PUT /api/cart/items/1
    public function update($itemId)
    {
        $data = $this->request->getJSON(true) ?? [];

        $validation = service('validation');
        $validation->setRules([
            'quantity' => 'required|integer|greater_than[0]',
        ]);

        if (!$validation->run($data)) {
            return $this->response->setStatusCode(422)->setJSON([
                'status' => 'error',
                'errors' => $validation->getErrors(),
            ]);
        }

        $cart = $this->getCart(false);

        if (!$cart) {
            return $this->response->setStatusCode(404)->setJSON([
                'status' => 'error',
                'message' => 'Cart not found.',
            ]);
        }

        $items = new CartItemModel();
        $item = $items
            ->where('cart_id', $cart['id'])
            ->find($itemId);

        if (!$item) {
            return $this->response->setStatusCode(404)->setJSON([
                'status' => 'error',
                'message' => 'Cart item not found.',
            ]);
        }

        $product = (new ProductModel())->find($item['product_id']);

        if (!$product || (int) $data['quantity'] > (int) $product['stock']) {
            return $this->response->setStatusCode(422)->setJSON([
                'status' => 'error',
                'message' => 'Requested quantity exceeds available stock.',
            ]);
        }

        $items->update($itemId, [
            'quantity' => (int) $data['quantity'],
        ]);

        return $this->cartResponse($cart);
    }

    // DELETE /api/cart/items/1
    public function remove($itemId)
    {
        $cart = $this->getCart(false);

        if (!$cart) {
            return $this->response->setStatusCode(404)->setJSON([
                'status' => 'error',
                'message' => 'Cart not found.',
            ]);
        }

        $items = new CartItemModel();
        $item = $items
            ->where('cart_id', $cart['id'])
            ->find($itemId);

        if (!$item) {
            return $this->response->setStatusCode(404)->setJSON([
                'status' => 'error',
                'message' => 'Cart item not found.',
            ]);
        }

        $items->delete($itemId);

        return $this->cartResponse($cart);
    }
}
