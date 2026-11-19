<?php

namespace App\Controllers\Api\Store;

use App\Controllers\BaseController;
use Config\Database;

class CollectionController extends BaseController
{
    /**
     * Current store ID.
     * For the current single-store ELARVYN setup,
     * this defaults to store ID 1.
     */
    private function storeId(): int
    {
        return (int) env('ELARVYN_STORE_ID', 1);
    }

    /**
     * GET /api/collections
     * Return active collections for storefront.
     */
    public function index()
    {
        $storeId = $this->storeId();

        if ($storeId <= 0) {
            return $this->response->setStatusCode(500)->setJSON([
                'status'  => 'error',
                'message' => 'Store configuration is invalid.',
            ]);
        }

        $db = Database::connect();

        $collections = $db->table('collections')
            ->select([
                'id',
                'name',
                'slug',
                'description',
                'image',
                'sort_order',
            ])
            ->where('store_id', $storeId)
            ->where('status', 'active')
            ->where('deleted_at', null)
            ->orderBy('sort_order', 'ASC')
            ->get()
            ->getResultArray();

        foreach ($collections as &$collection) {
            $collection['product_count'] = $db
                ->table('product_collections')
                ->where('store_id', $storeId)
                ->where('collection_id', $collection['id'])
                ->countAllResults();
        }

        unset($collection);

        return $this->response->setJSON([
            'status' => 'success',
            'total'  => count($collections),
            'data'   => $collections,
        ]);
    }

    /**
     * GET /api/collections/{slug}
     * Return one active collection with assigned products.
     */
    public function show(string $slug)
    {
        $storeId = $this->storeId();
        $db = Database::connect();

        $collection = $db->table('collections')
            ->select([
                'id',
                'name',
                'slug',
                'description',
                'image',
                'sort_order',
            ])
            ->where('store_id', $storeId)
            ->where('slug', $slug)
            ->where('status', 'active')
            ->where('deleted_at', null)
            ->get()
            ->getRowArray();

        if (!$collection) {
            return $this->response->setStatusCode(404)->setJSON([
                'status'  => 'error',
                'message' => 'Collection not found.',
            ]);
        }

        $products = $db->table('product_collections')
            ->select([
                'products.id',
                'products.name',
                'products.sku',
                'products.price',
                'products.featured_image',
            ])
            ->join(
                'products',
                'products.id = product_collections.product_id'
            )
            ->where('product_collections.store_id', $storeId)
            ->where('product_collections.collection_id', $collection['id'])
            ->where('products.store_id', $storeId)
            ->get()
            ->getResultArray();

        $collection['products'] = $products;
        $collection['product_count'] = count($products);

        return $this->response->setJSON([
            'status' => 'success',
            'data'   => $collection,
        ]);
    }
}
