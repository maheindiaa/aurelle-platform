<?php

namespace App\Controllers\Api\Admin;

use App\Controllers\BaseController;
use App\Models\ProductReviewModel;

class ReviewController extends BaseController
{
    private function storeId(): int
    {
        return (int) (session()->get('admin_auth')['store_id'] ?? 0);
    }

    /**
     * GET /api/admin/reviews
     */
    public function index()
    {
        $storeId = $this->storeId();

        if ($storeId <= 0) {
            return $this->response->setStatusCode(401)->setJSON([
                'status'  => 'error',
                'message' => 'Invalid admin session.',
            ]);
        }

        $model = new ProductReviewModel();

        $status = strtolower(trim((string) $this->request->getGet('status')));
        $search = trim((string) $this->request->getGet('search'));

        $builder = $model->where('store_id', $storeId);

        if (in_array($status, ['pending', 'approved', 'rejected'], true)) {
            $builder->where('status', $status);
        }

        if ($search !== '') {
            $builder->groupStart()
                ->like('customer_name', $search)
                ->orLike('customer_email', $search)
                ->orLike('product_name', $search)
                ->orLike('title', $search)
                ->orLike('comment', $search)
                ->groupEnd();
        }

        $reviews = $builder
            ->orderBy('id', 'DESC')
            ->findAll();

        $summaryModel = new ProductReviewModel();

        $summary = [
            'total' => $summaryModel
                ->where('store_id', $storeId)
                ->countAllResults(),

            'pending' => $summaryModel
                ->where('store_id', $storeId)
                ->where('status', 'pending')
                ->countAllResults(),

            'approved' => $summaryModel
                ->where('store_id', $storeId)
                ->where('status', 'approved')
                ->countAllResults(),

            'rejected' => $summaryModel
                ->where('store_id', $storeId)
                ->where('status', 'rejected')
                ->countAllResults(),
        ];

        return $this->response->setJSON([
            'status'  => 'success',
            'summary' => $summary,
            'total'   => count($reviews),
            'data'    => $reviews,
        ]);
    }

    /**
     * GET /api/admin/reviews/{id}
     */
    public function show($id)
    {
        $review = (new ProductReviewModel())
            ->where('store_id', $this->storeId())
            ->find((int) $id);

        if (!$review) {
            return $this->response->setStatusCode(404)->setJSON([
                'status'  => 'error',
                'message' => 'Review not found.',
            ]);
        }

        return $this->response->setJSON([
            'status' => 'success',
            'data'   => $review,
        ]);
    }

    /**
     * PATCH /api/admin/reviews/{id}/status
     */
    public function updateStatus($id)
    {
        $input = $this->request->getJSON(true);

        if (!is_array($input)) {
            $input = $this->request->getRawInput();
        }

        $status = strtolower(trim((string) ($input['status'] ?? '')));

        if (!in_array($status, ['pending', 'approved', 'rejected'], true)) {
            return $this->response->setStatusCode(422)->setJSON([
                'status'  => 'error',
                'message' => 'Status must be pending, approved or rejected.',
            ]);
        }

        $model = new ProductReviewModel();

        $review = $model
            ->where('store_id', $this->storeId())
            ->find((int) $id);

        if (!$review) {
            return $this->response->setStatusCode(404)->setJSON([
                'status'  => 'error',
                'message' => 'Review not found.',
            ]);
        }

        $model->update((int) $id, [
            'status' => $status,
        ]);

        return $this->response->setJSON([
            'status'  => 'success',
            'message' => 'Review status updated successfully.',
            'data'    => [
                'id'     => (int) $id,
                'status' => $status,
            ],
        ]);
    }

    /**
     * DELETE /api/admin/reviews/{id}
     */
    public function delete($id)
    {
        $model = new ProductReviewModel();

        $review = $model
            ->where('store_id', $this->storeId())
            ->find((int) $id);

        if (!$review) {
            return $this->response->setStatusCode(404)->setJSON([
                'status'  => 'error',
                'message' => 'Review not found.',
            ]);
        }

        $model->delete((int) $id);

        return $this->response->setJSON([
            'status'  => 'success',
            'message' => 'Review deleted successfully.',
        ]);
    }
}
