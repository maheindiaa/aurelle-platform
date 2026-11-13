<?php

namespace App\Controllers\Api\Store;

use App\Controllers\BaseController;
use App\Models\ProductModel;

class ProductController extends BaseController
{
    // GET /api/products
    public function index()
    {
        $model = new ProductModel();

        $products = $model
            ->where('store_id', 1)
            ->where('status', 'active')
            ->findAll();

        return $this->response->setJSON([
            'status'  => 'success',
            'message' => 'Products fetched successfully.',
            'total'   => count($products),
            'data'    => $products,
        ]);
    }

    // GET /api/products/1
    public function show($id)
    {
        $model = new ProductModel();

        $product = $model
            ->where('store_id', 1)
            ->where('status', 'active')
            ->find($id);

        if (!$product) {
            return $this->response
                ->setStatusCode(404)
                ->setJSON([
                    'status'  => 'error',
                    'message' => 'Product not found.',
                ]);
        }

        return $this->response->setJSON([
            'status'  => 'success',
            'message' => 'Product fetched successfully.',
            'data'    => $product,
        ]);
    }
}
