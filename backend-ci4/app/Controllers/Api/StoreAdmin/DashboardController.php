<?php

namespace App\Controllers\Api\StoreAdmin;

class DashboardController extends BaseStoreAdminController
{
    /**
     * GET /api/store-admin/dashboard
     * Query params:
     * - range: today | yesterday | last_7_days | last_30_days | this_month | custom
     * - from, to: YYYY-MM-DD (used when range=custom or provided)
     */
    public function index()
    {
        $ctx = $this->requireContext('store.dashboard.view');
        if (!$ctx) {
            return $this->jsonError('Unauthorized.', 403);
        }

        $storeId = (int) $ctx['store_id'];
        $range = trim((string) ($this->request->getGet('range') ?? 'last_30_days'));

        try {
            [$from, $to, $resolvedRange] = $this->resolveDateRange($range);
        } catch (\InvalidArgumentException $e) {
            return $this->jsonError($e->getMessage(), 422);
        }

        $db = db_connect();
        $start = $from . ' 00:00:00';
        $end = $to . ' 23:59:59';

        // Product inventory KPIs (current snapshot for this store)
        $productStats = $db->table('products')
            ->select("
                COUNT(*) AS total_products,
                SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) AS active_products,
                SUM(CASE WHEN stock > 0 AND stock <= 5 THEN 1 ELSE 0 END) AS low_stock_products,
                SUM(CASE WHEN stock = 0 THEN 1 ELSE 0 END) AS out_of_stock_products
            ", false)
            ->where('store_id', $storeId)
            ->where('deleted_at', null)
            ->get()
            ->getRowArray() ?? [];

        // Order KPIs (within selected date range)
        $orderStats = $db->table('orders')
            ->select("
                COUNT(*) AS total_orders,
                SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending_orders,
                SUM(CASE WHEN status IN ('confirmed', 'processing', 'shipped') THEN 1 ELSE 0 END) AS processing_orders,
                SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) AS completed_orders,
                SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled_orders,
                SUM(CASE WHEN payment_status = 'paid' THEN total_amount ELSE 0 END) AS total_sales
            ", false)
            ->where('store_id', $storeId)
            ->where('created_at >=', $start)
            ->where('created_at <=', $end)
            ->get()
            ->getRowArray() ?? [];

        // Today's sales & This month's sales (store-scoped)
        $todayStart = date('Y-m-d 00:00:00');
        $todayEnd = date('Y-m-d 23:59:59');
        $todayRow = $db->table('orders')
            ->selectSum('total_amount', 'sales')
            ->where('store_id', $storeId)
            ->where('payment_status', 'paid')
            ->where('created_at >=', $todayStart)
            ->where('created_at <=', $todayEnd)
            ->get()
            ->getRowArray();

        $monthStart = date('Y-m-01 00:00:00');
        $monthRow = $db->table('orders')
            ->selectSum('total_amount', 'sales')
            ->where('store_id', $storeId)
            ->where('payment_status', 'paid')
            ->where('created_at >=', $monthStart)
            ->where('created_at <=', $todayEnd)
            ->get()
            ->getRowArray();

        // Daily sales trend within selected range
        $dailySales = $db->table('orders')
            ->select("
                DATE(created_at) AS sale_date,
                COUNT(*) AS orders,
                SUM(CASE WHEN payment_status = 'paid' THEN total_amount ELSE 0 END) AS revenue
            ", false)
            ->where('store_id', $storeId)
            ->where('created_at >=', $start)
            ->where('created_at <=', $end)
            ->groupBy('DATE(created_at)')
            ->orderBy('sale_date', 'ASC')
            ->get()
            ->getResultArray();

        // Order statuses within selected range
        $orderStatuses = $db->table('orders')
            ->select('status, COUNT(*) AS total')
            ->where('store_id', $storeId)
            ->where('created_at >=', $start)
            ->where('created_at <=', $end)
            ->groupBy('status')
            ->get()
            ->getResultArray();

        // Recent orders (for this store)
        $recentOrders = $db->table('orders o')
            ->select('o.id, o.order_number, o.status, o.payment_status, o.total_amount, o.created_at, COALESCE(c.name, "Guest") AS customer_name', false)
            ->join('customers c', 'c.id = o.customer_id AND c.store_id = o.store_id', 'left')
            ->where('o.store_id', $storeId)
            ->where('o.created_at >=', $start)
            ->where('o.created_at <=', $end)
            ->orderBy('o.created_at', 'DESC')
            ->limit(8)
            ->get()
            ->getResultArray();

        // Inventory alerts (low or out of stock)
        $inventoryAlerts = $db->table('products')
            ->select('id, name, sku, category, stock, status, price')
            ->where('store_id', $storeId)
            ->where('deleted_at', null)
            ->where('stock <=', 5)
            ->orderBy('stock', 'ASC')
            ->limit(10)
            ->get()
            ->getResultArray();

        // Recent store activities
        $recentActivities = $db->table('admin_audit_logs l')
            ->select('l.id, l.action, l.entity_type, l.entity_id, l.description, l.created_at, au.name AS actor_name, au.user_id AS actor_user_id')
            ->join('admin_users au', 'au.id = l.admin_user_id', 'left')
            ->where('l.store_id', $storeId)
            ->orderBy('l.id', 'DESC')
            ->limit(10)
            ->get()
            ->getResultArray();

        return $this->jsonSuccess([
            'filters' => [
                'range' => $resolvedRange,
                'from'  => $from,
                'to'    => $to,
            ],
            'store' => [
                'id'       => $storeId,
                'name'     => $ctx['store_name'],
                'slug'     => $ctx['store_slug'],
                'city'     => $ctx['store_city'],
                'state'    => $ctx['store_state'],
                'country'  => $ctx['store_country'],
                'currency' => $ctx['store_currency'],
                'status'   => $ctx['store_status'],
            ],
            'data' => [
                'summary' => [
                    'total_products'        => (int) ($productStats['total_products'] ?? 0),
                    'active_products'       => (int) ($productStats['active_products'] ?? 0),
                    'low_stock_products'    => (int) ($productStats['low_stock_products'] ?? 0),
                    'out_of_stock_products' => (int) ($productStats['out_of_stock_products'] ?? 0),
                    'total_orders'          => (int) ($orderStats['total_orders'] ?? 0),
                    'pending_orders'        => (int) ($orderStats['pending_orders'] ?? 0),
                    'processing_orders'     => (int) ($orderStats['processing_orders'] ?? 0),
                    'completed_orders'      => (int) ($orderStats['completed_orders'] ?? 0),
                    'cancelled_orders'      => (int) ($orderStats['cancelled_orders'] ?? 0),
                    'total_sales'           => (float) ($orderStats['total_sales'] ?? 0),
                    'today_sales'           => (float) ($todayRow['sales'] ?? 0),
                    'monthly_sales'         => (float) ($monthRow['sales'] ?? 0),
                ],
                'daily_sales'       => $dailySales,
                'order_statuses'    => $orderStatuses,
                'recent_orders'     => $recentOrders,
                'inventory_alerts'  => $inventoryAlerts,
                'recent_activities' => $recentActivities,
            ],
        ]);
    }

    private function resolveDateRange(string $range): array
    {
        $today = date('Y-m-d');

        switch ($range) {
            case 'today':
                return [$today, $today, 'today'];
            case 'yesterday':
                $y = date('Y-m-d', strtotime('-1 day'));
                return [$y, $y, 'yesterday'];
            case 'last_7_days':
                return [date('Y-m-d', strtotime('-6 days')), $today, 'last_7_days'];
            case 'this_month':
                return [date('Y-m-01'), $today, 'this_month'];
            case 'custom':
                $from = trim((string) $this->request->getGet('from'));
                $to = trim((string) $this->request->getGet('to'));
                $fromDt = \DateTime::createFromFormat('!Y-m-d', $from);
                $toDt = \DateTime::createFromFormat('!Y-m-d', $to);
                if (
                    !$fromDt || !$toDt
                    || $fromDt->format('Y-m-d') !== $from
                    || $toDt->format('Y-m-d') !== $to
                    || $from > $to
                ) {
                    throw new \InvalidArgumentException('Invalid custom date range. Use YYYY-MM-DD.');
                }
                return [$from, $to, 'custom'];
            case 'last_30_days':
            default:
                return [date('Y-m-d', strtotime('-29 days')), $today, 'last_30_days'];
        }
    }
}
