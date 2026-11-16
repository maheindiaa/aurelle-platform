<?php

namespace App\Controllers\Api\Admin;

use App\Controllers\BaseController;

class DashboardController extends BaseController
{
    public function summary()
    {
        $db = \Config\Database::connect();

        $adminAuth = session()->get('admin_auth');
        $storeId = (int) ($adminAuth['store_id'] ?? 0);

        if ($storeId <= 0) {
            return $this->response->setStatusCode(403)->setJSON([
                'status' => 'error',
                'message' => 'Invalid admin store session.',
            ]);
        }

        // KPI SUMMARY
        $products = $db->table('products')
            ->where('store_id', $storeId)
            ->where('deleted_at', null)
            ->countAllResults();

        $customers = $db->table('customers')
            ->where('store_id', $storeId)
            ->where('deleted_at', null)
            ->countAllResults();

        $orders = $db->table('orders')
            ->where('store_id', $storeId)
            ->countAllResults();

        $revenueRow = $db->table('orders')
            ->selectSum('total_amount', 'revenue')
            ->where('store_id', $storeId)
            ->where('payment_status', 'paid')
            ->get()
            ->getRowArray();

        $pendingOrders = $db->table('orders')
            ->where('store_id', $storeId)
            ->where('status', 'pending')
            ->countAllResults();

        // LOW STOCK
        $lowStock = $db->table('products')
            ->select('id, name, sku, stock, price')
            ->where('store_id', $storeId)
            ->where('deleted_at', null)
            ->where('stock <=', 5)
            ->orderBy('stock', 'ASC')
            ->get()
            ->getResultArray();

        // ORDER STATUS BREAKDOWN
        $orderStatuses = $db->table('orders')
            ->select('status, COUNT(*) as total')
            ->where('store_id', $storeId)
            ->groupBy('status')
            ->get()
            ->getResultArray();

        // DAILY REVENUE - LAST 7 DAYS
        $dailySales = $db->query("
            SELECT DATE(created_at) AS sale_date,
                   SUM(total_amount) AS revenue,
                   COUNT(*) AS orders
            FROM orders
            WHERE store_id = ?
              AND payment_status = 'paid'
              AND created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
            GROUP BY DATE(created_at)
            ORDER BY sale_date ASC
        ", [$storeId])->getResultArray();

        // TOP SELLING PRODUCTS
        $topProducts = $db->table('order_items oi')
            ->select('oi.product_id, oi.product_name, SUM(oi.quantity) AS total_sold, SUM(oi.line_total) AS sales')
            ->join('orders o', 'o.id = oi.order_id')
            ->where('o.store_id', $storeId)
            ->where('o.payment_status', 'paid')
            ->groupBy('oi.product_id, oi.product_name')
            ->orderBy('total_sold', 'DESC')
            ->limit(5)
            ->get()
            ->getResultArray();

        // CATEGORY SALES
        $categorySales = $db->table('order_items oi')
            ->select('p.category, SUM(oi.quantity) AS quantity_sold, SUM(oi.line_total) AS sales')
            ->join('orders o', 'o.id = oi.order_id')
            ->join('products p', 'p.id = oi.product_id', 'left')
            ->where('o.store_id', $storeId)
            ->where('o.payment_status', 'paid')
            ->groupBy('p.category')
            ->get()
            ->getResultArray();

        // RECENT ORDERS
        $recentOrders = $db->table('orders')
            ->select('id, order_number, status, payment_status, total_amount, created_at')
            ->where('store_id', $storeId)
            ->orderBy('created_at', 'DESC')
            ->limit(5)
            ->get()
            ->getResultArray();

        return $this->response->setJSON([
            'status' => 'success',
            'data' => [
                'summary' => [
                    'total_products' => $products,
                    'total_customers' => $customers,
                    'total_orders' => $orders,
                    'total_revenue' => (float) ($revenueRow['revenue'] ?? 0),
                    'pending_orders' => $pendingOrders,
                    'low_stock_count' => count($lowStock),
                ],
                'low_stock_products' => $lowStock,
                'order_statuses' => $orderStatuses,
                'daily_sales' => $dailySales,
                'top_products' => $topProducts,
                'category_sales' => $categorySales,
                'recent_orders' => $recentOrders,
            ],
        ]);
    }
}
