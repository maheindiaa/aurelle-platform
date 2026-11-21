<?php

namespace App\Controllers\Api\Admin;

use App\Controllers\BaseController;

class AnalyticsController extends BaseController
{
    private function storeId(): int
    {
        return (int) (session()->get('admin_auth')['store_id'] ?? 0);
    }

    private function dateRange(): array
    {
        $to = $this->request->getGet('to') ?: date('Y-m-d');
        $from = $this->request->getGet('from') ?: date('Y-m-d', strtotime('-29 days'));

        $fromDate = \DateTime::createFromFormat('Y-m-d', $from);
        $toDate = \DateTime::createFromFormat('Y-m-d', $to);

        if (
            !$fromDate || !$toDate ||
            $fromDate->format('Y-m-d') !== $from ||
            $toDate->format('Y-m-d') !== $to ||
            $from > $to
        ) {
            throw new \InvalidArgumentException('Invalid date range. Use YYYY-MM-DD.');
        }

        return [$from, $to];
    }

    private function jsonError(string $message, int $code = 400)
    {
        return $this->response
            ->setStatusCode($code)
            ->setJSON([
                'status' => 'error',
                'message' => $message,
            ]);
    }

    public function overview()
    {
        $storeId = $this->storeId();

        if ($storeId <= 0) {
            return $this->jsonError('Invalid admin session.', 401);
        }

        try {
            [$from, $to] = $this->dateRange();
        } catch (\InvalidArgumentException $e) {
            return $this->jsonError($e->getMessage());
        }

        $db = db_connect();

        $start = $from . ' 00:00:00';
        $end = $to . ' 23:59:59';

        $previousFrom = date('Y-m-d', strtotime($from . ' -' .
            ((strtotime($to) - strtotime($from)) / 86400 + 1) . ' days'));

        $previousTo = date('Y-m-d', strtotime($from . ' -1 day'));

        // SALES AND ORDER KPIs
        $sales = $db->table('orders')
            ->select("
                COUNT(*) AS total_orders,
                SUM(CASE WHEN payment_status = 'paid'
                    THEN total_amount ELSE 0 END) AS revenue,
                SUM(CASE WHEN status = 'pending'
                    THEN 1 ELSE 0 END) AS pending_orders,
                SUM(CASE WHEN status = 'delivered'
                    THEN 1 ELSE 0 END) AS delivered_orders,
                SUM(CASE WHEN payment_status = 'paid'
                    THEN 1 ELSE 0 END) AS paid_orders
            ", false)
            ->where('store_id', $storeId)
            ->where('created_at >=', $start)
            ->where('created_at <=', $end)
            ->get()->getRowArray();

        $previous = $db->table('orders')
            ->select("
                COUNT(*) AS total_orders,
                SUM(CASE WHEN payment_status = 'paid'
                    THEN total_amount ELSE 0 END) AS revenue
            ", false)
            ->where('store_id', $storeId)
            ->where('created_at >=', $previousFrom . ' 00:00:00')
            ->where('created_at <=', $previousTo . ' 23:59:59')
            ->get()->getRowArray();

        $customers = $db->table('customers')
            ->where('store_id', $storeId)
            ->where('created_at >=', $start)
            ->where('created_at <=', $end)
            ->countAllResults();

        $totalCustomers = $db->table('customers')
            ->where('store_id', $storeId)
            ->countAllResults();

        $products = $db->table('products')
            ->where('store_id', $storeId)
            ->countAllResults();

        $averageOrderValue = (int) ($sales['paid_orders'] ?? 0) > 0
            ? (float) $sales['revenue'] / (int) $sales['paid_orders']
            : 0;

        // DAILY SALES
        $dailySales = $db->table('orders')
            ->select("
                DATE(created_at) AS sale_date,
                COUNT(*) AS orders,
                SUM(CASE WHEN payment_status = 'paid'
                    THEN total_amount ELSE 0 END) AS revenue
            ", false)
            ->where('store_id', $storeId)
            ->where('created_at >=', $start)
            ->where('created_at <=', $end)
            ->groupBy('DATE(created_at)')
            ->orderBy('sale_date', 'ASC')
            ->get()->getResultArray();

        // ORDER STATUS
        $orderStatuses = $db->table('orders')
            ->select('status, COUNT(*) AS total')
            ->where('store_id', $storeId)
            ->where('created_at >=', $start)
            ->where('created_at <=', $end)
            ->groupBy('status')
            ->get()->getResultArray();

        // PAYMENT STATUS
        $paymentStatuses = $db->table('orders')
            ->select('payment_status, COUNT(*) AS total')
            ->where('store_id', $storeId)
            ->where('created_at >=', $start)
            ->where('created_at <=', $end)
            ->groupBy('payment_status')
            ->get()->getResultArray();

        // CATEGORY PERFORMANCE
        $categorySales = $db->table('order_items oi')
            ->select("
                COALESCE(NULLIF(p.category, ''), 'Uncategorised') AS category,
                SUM(oi.quantity) AS quantity_sold,
                SUM(oi.line_total) AS sales
            ", false)
            ->join('orders o', 'o.id = oi.order_id')
            ->join('products p', 'p.id = oi.product_id', 'left')
            ->where('o.store_id', $storeId)
            ->where('o.payment_status', 'paid')
            ->where('o.created_at >=', $start)
            ->where('o.created_at <=', $end)
            ->groupBy('p.category')
            ->orderBy('sales', 'DESC')
            ->get()->getResultArray();

        // PRODUCT GENDER
        $genderSales = $db->table('order_items oi')
            ->select("
                COALESCE(NULLIF(p.gender, ''), 'Not specified') AS gender,
                SUM(oi.quantity) AS quantity_sold,
                SUM(oi.line_total) AS sales
            ", false)
            ->join('orders o', 'o.id = oi.order_id')
            ->join('products p', 'p.id = oi.product_id', 'left')
            ->where('o.store_id', $storeId)
            ->where('o.payment_status', 'paid')
            ->where('o.created_at >=', $start)
            ->where('o.created_at <=', $end)
            ->groupBy('p.gender')
            ->orderBy('sales', 'DESC')
            ->get()->getResultArray();

        // MATERIAL PERFORMANCE
        $materialSales = $db->table('order_items oi')
            ->select("
                COALESCE(NULLIF(p.material, ''), 'Not specified') AS material,
                SUM(oi.quantity) AS quantity_sold,
                SUM(oi.line_total) AS sales
            ", false)
            ->join('orders o', 'o.id = oi.order_id')
            ->join('products p', 'p.id = oi.product_id', 'left')
            ->where('o.store_id', $storeId)
            ->where('o.payment_status', 'paid')
            ->where('o.created_at >=', $start)
            ->where('o.created_at <=', $end)
            ->groupBy('p.material')
            ->orderBy('sales', 'DESC')
            ->get()->getResultArray();

        // TOP SELLING PRODUCTS
        $topProducts = $db->table('order_items oi')
            ->select("
                oi.product_id,
                oi.product_name,
                SUM(oi.quantity) AS total_sold,
                SUM(oi.line_total) AS sales
            ", false)
            ->join('orders o', 'o.id = oi.order_id')
            ->where('o.store_id', $storeId)
            ->where('o.payment_status', 'paid')
            ->where('o.created_at >=', $start)
            ->where('o.created_at <=', $end)
            ->groupBy(['oi.product_id', 'oi.product_name'])
            ->orderBy('total_sold', 'DESC')
            ->limit(10)
            ->get()->getResultArray();

        // INVENTORY
        $inventory = $db->table('products')
            ->select("
                COUNT(*) AS total_products,
                SUM(CASE WHEN stock <= 5 THEN 1 ELSE 0 END) AS low_stock,
                SUM(CASE WHEN stock = 0 THEN 1 ELSE 0 END) AS out_of_stock,
                SUM(stock) AS total_stock
            ", false)
            ->where('store_id', $storeId)
            ->get()->getRowArray();

        // CUSTOMER GROWTH
        $customerGrowth = $db->table('customers')
            ->select("
                DATE(created_at) AS date,
                COUNT(*) AS new_customers
            ", false)
            ->where('store_id', $storeId)
            ->where('created_at >=', $start)
            ->where('created_at <=', $end)
            ->groupBy('DATE(created_at)')
            ->orderBy('date', 'ASC')
            ->get()->getResultArray();

        return $this->response->setJSON([
            'status' => 'success',
            'filters' => [
                'from' => $from,
                'to' => $to,
                'previous_from' => $previousFrom,
                'previous_to' => $previousTo,
            ],
            'data' => [
                'summary' => [
                    'revenue' => (float) ($sales['revenue'] ?? 0),
                    'orders' => (int) ($sales['total_orders'] ?? 0),
                    'pending_orders' => (int) ($sales['pending_orders'] ?? 0),
                    'delivered_orders' => (int) ($sales['delivered_orders'] ?? 0),
                    'paid_orders' => (int) ($sales['paid_orders'] ?? 0),
                    'average_order_value' => round($averageOrderValue, 2),
                    'new_customers' => $customers,
                    'total_customers' => $totalCustomers,
                    'total_products' => $products,
                ],
                'comparison' => [
                    'previous_revenue' => (float) ($previous['revenue'] ?? 0),
                    'previous_orders' => (int) ($previous['total_orders'] ?? 0),
                ],
                'daily_sales' => $dailySales,
                'order_statuses' => $orderStatuses,
                'payment_statuses' => $paymentStatuses,
                'category_sales' => $categorySales,
                'gender_sales' => $genderSales,
                'material_sales' => $materialSales,
                'top_products' => $topProducts,
                'inventory' => $inventory,
                'customer_growth' => $customerGrowth,
            ],
        ]);
    }
}
