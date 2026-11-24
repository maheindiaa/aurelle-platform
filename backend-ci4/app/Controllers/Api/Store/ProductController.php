<?php

namespace App\Controllers\Api\Store;

use App\Controllers\BaseController;
use App\Models\ProductModel;
use App\Models\ProductVariantModel;
use App\Models\ProductSpecificationModel;
use App\Models\ProductImageModel;
use App\Models\ProductVideoModel;

class ProductController extends BaseController
{
    private int $storeId = 1;

    // GET /api/products
    // Public product listing
    public function index()
    {
        $model = new ProductModel();

        $products = $model
            ->where('store_id', $this->storeId)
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
    // Complete single product details
    public function show($id)
    {
        $product = (new ProductModel())
            ->where('store_id', $this->storeId)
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

        // Database connection for selected materials
        $db = \Config\Database::connect();

        $materialRows = $db->table('product_materials')
            ->select('material_id')
            ->where('store_id', $this->storeId)
            ->where('product_id', $id)
            ->get()
            ->getResultArray();

        $product['material_ids'] = array_map(
            static fn($row) => (int) $row['material_id'],
            $materialRows
        );

        // Product variants
        $product['variants'] = (new ProductVariantModel())
            ->where('store_id', $this->storeId)
            ->where('product_id', $id)
            ->findAll();

        // Jewellery specifications
        $product['specifications'] = (new ProductSpecificationModel())
            ->where('store_id', $this->storeId)
            ->where('product_id', $id)
            ->first();

        // Product image gallery
        $product['images'] = (new ProductImageModel())
            ->where('store_id', $this->storeId)
            ->where('product_id', $id)
            ->orderBy('sort_order', 'ASC')
            ->findAll();

        // Product videos
        $product['videos'] = (new ProductVideoModel())
            ->where('store_id', $this->storeId)
            ->where('product_id', $id)
            ->orderBy('sort_order', 'ASC')
            ->findAll();

        return $this->response->setJSON([
            'status'  => 'success',
            'message' => 'Complete product details fetched successfully.',
            'data'    => $product,
        ]);
    }
}
