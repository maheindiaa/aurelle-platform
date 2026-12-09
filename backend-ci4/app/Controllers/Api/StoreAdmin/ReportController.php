<?php

namespace App\Controllers\Api\StoreAdmin;

class ReportController extends BaseStoreAdminController
{
    /**
     * GET /api/store-admin/reports/sales
     */
    public function sales()
    {
        $ctx = $this->requireContext('store.reports.view');
        if (!$ctx) {
            return $this->jsonError('Unauthorized.', 403);
        }

        $storeId = (int) $ctx['store_id'];
        try {
            [$from, $to] = $this->parseDateRange();
        } catch (\InvalidArgumentException $e) {
            return $this->jsonError($e->getMessage(), 422);
        }

        $groupBy = trim((string) ($this->request->getGet('period') ?? 'daily'));
        if (!in_array($groupBy, ['daily', 'weekly', 'monthly'], true)) {
            $groupBy = 'daily';
        }

        $start = $from . ' 00:00:00';
        $end = $to . ' 23:59:59';
        $db = db_connect();

        $summary = $db->table('orders')
            ->select("
                COUNT(*) AS order_count,
                SUM(CASE WHEN payment_status = 'paid' THEN 1 ELSE 0 END) AS paid_order_count,
                COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN total_amount ELSE 0 END), 0) AS total_sales,
                COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN discount_amount ELSE 0 END), 0) AS total_discounts
            ", false)
            ->where('store_id', $storeId)
            ->where('created_at >=', $start)
            ->where('created_at <=', $end)
            ->get()
            ->getRowArray() ?? [];

        $paidCount = (int) ($summary['paid_order_count'] ?? 0);
        $totalSales = (float) ($summary['total_sales'] ?? 0);
        $aov = $paidCount > 0 ? round($totalSales / $paidCount, 2) : 0.0;

        if ($groupBy === 'monthly') {
            $periodExpr = "DATE_FORMAT(created_at, '%Y-%m')";
        } elseif ($groupBy === 'weekly') {
            $periodExpr = "DATE_FORMAT(created_at, '%x-W%v')";
        } else {
            $periodExpr = "DATE(created_at)";
        }

        $breakdown = $db->table('orders')
            ->select("
                {$periodExpr} AS period_label,
                COUNT(*) AS order_count,
                SUM(CASE WHEN payment_status = 'paid' THEN 1 ELSE 0 END) AS paid_orders,
                COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN total_amount ELSE 0 END), 0) AS sales_amount
            ", false)
            ->where('store_id', $storeId)
            ->where('created_at >=', $start)
            ->where('created_at <=', $end)
            ->groupBy($periodExpr, false)
            ->orderBy('period_label', 'ASC')
            ->get()
            ->getResultArray();

        if (strtolower((string) $this->request->getGet('format')) === 'csv') {
            return $this->csvResponse(
                "elarvyn-sales-report-{$from}-to-{$to}.csv",
                ['Period', 'Total Orders', 'Paid Orders', 'Paid Sales (INR)'],
                array_map(static fn ($r) => [
                    $r['period_label'],
                    $r['order_count'],
                    $r['paid_orders'],
                    $r['sales_amount'],
                ], $breakdown)
            );
        }

        return $this->jsonSuccess([
            'filters' => ['from' => $from, 'to' => $to, 'period' => $groupBy],
            'summary' => [
                'order_count'      => (int) ($summary['order_count'] ?? 0),
                'paid_order_count' => $paidCount,
                'total_sales'      => $totalSales,
                'total_discounts'  => (float) ($summary['total_discounts'] ?? 0),
                'average_order_value' => $aov,
            ],
            'data' => $breakdown,
        ]);
    }

    /**
     * GET /api/store-admin/reports/products
     */
    public function products()
    {
        $ctx = $this->requireContext('store.reports.view');
        if (!$ctx) {
            return $this->jsonError('Unauthorized.', 403);
        }

        $storeId = (int) $ctx['store_id'];
        try {
            [$from, $to] = $this->parseDateRange();
        } catch (\InvalidArgumentException $e) {
            return $this->jsonError($e->getMessage(), 422);
        }

        $start = $from . ' 00:00:00';
        $end = $to . ' 23:59:59';
        $db = db_connect();

        $rows = $db->table('products p')
            ->select("
                p.id, p.name, p.sku, p.category, p.price, p.stock, p.status,
                COALESCE(SUM(CASE WHEN o.id IS NOT NULL THEN oi.quantity ELSE 0 END), 0) AS units_sold,
                COALESCE(SUM(CASE WHEN o.payment_status = 'paid' THEN oi.line_total ELSE 0 END), 0) AS revenue
            ", false)
            ->join('order_items oi', 'oi.product_id = p.id', 'left')
            ->join(
                'orders o',
                'o.id = oi.order_id AND o.store_id = ' . $storeId .
                ' AND o.created_at >= ' . $db->escape($start) .
                ' AND o.created_at <= ' . $db->escape($end),
                'left',
                false
            )
            ->where('p.store_id', $storeId)
            ->where('p.deleted_at', null)
            ->groupBy('p.id')
            ->orderBy('units_sold', 'DESC')
            ->orderBy('revenue', 'DESC')
            ->get()
            ->getResultArray();

        if (strtolower((string) $this->request->getGet('format')) === 'csv') {
            return $this->csvResponse(
                "elarvyn-product-report-{$from}-to-{$to}.csv",
                ['Product ID', 'Name', 'SKU', 'Category', 'Price', 'Current Stock', 'Status', 'Units Sold', 'Paid Revenue (INR)'],
                array_map(static fn ($r) => [
                    $r['id'],
                    $r['name'],
                    $r['sku'],
                    $r['category'] ?? '',
                    $r['price'],
                    $r['stock'],
                    $r['status'],
                    $r['units_sold'],
                    $r['revenue'],
                ], $rows)
            );
        }

        return $this->jsonSuccess([
            'filters' => ['from' => $from, 'to' => $to],
            'total'   => count($rows),
            'data'    => $rows,
        ]);
    }

    /**
     * GET /api/store-admin/reports/inventory
     */
    public function inventory()
    {
        $ctx = $this->requireContext('store.reports.view');
        if (!$ctx) {
            return $this->jsonError('Unauthorized.', 403);
        }

        $storeId = (int) $ctx['store_id'];
        try {
            [$from, $to] = $this->parseDateRange();
        } catch (\InvalidArgumentException $e) {
            return $this->jsonError($e->getMessage(), 422);
        }

        $start = $from . ' 00:00:00';
        $end = $to . ' 23:59:59';
        $db = db_connect();

        $products = $db->table('products')
            ->select('id, name, sku, category, price, stock, status')
            ->where('store_id', $storeId)
            ->where('deleted_at', null)
            ->orderBy('stock', 'ASC')
            ->get()
            ->getResultArray();

        $movements = $db->table('inventory_movements im')
            ->select('im.id, im.product_id, im.movement_type, im.quantity, im.previous_stock, im.new_stock, im.reason, im.created_at, p.name AS product_name, p.sku AS product_sku')
            ->join('products p', 'p.id = im.product_id AND p.store_id = im.store_id')
            ->where('im.store_id', $storeId)
            ->where('im.created_at >=', $start)
            ->where('im.created_at <=', $end)
            ->orderBy('im.id', 'DESC')
            ->get()
            ->getResultArray();

        if (strtolower((string) $this->request->getGet('format')) === 'csv') {
            return $this->csvResponse(
                "elarvyn-inventory-report-{$from}-to-{$to}.csv",
                ['Product ID', 'Name', 'SKU', 'Category', 'Stock', 'Stock Health', 'Unit Price'],
                array_map(static fn ($r) => [
                    $r['id'],
                    $r['name'],
                    $r['sku'],
                    $r['category'] ?? '',
                    $r['stock'],
                    ((int) $r['stock'] === 0 ? 'Out of Stock' : ((int) $r['stock'] <= 5 ? 'Low Stock' : 'Healthy')),
                    $r['price'],
                ], $products)
            );
        }

        $lowStock = array_values(array_filter($products, static fn ($p) => (int) $p['stock'] > 0 && (int) $p['stock'] <= 5));
        $outOfStock = array_values(array_filter($products, static fn ($p) => (int) $p['stock'] === 0));

        return $this->jsonSuccess([
            'filters' => ['from' => $from, 'to' => $to],
            'summary' => [
                'total_products' => count($products),
                'low_stock'      => count($lowStock),
                'out_of_stock'   => count($outOfStock),
                'movements_count'=> count($movements),
            ],
            'products'  => $products,
            'movements' => $movements,
        ]);
    }

    /**
     * GET /api/store-admin/reports/orders
     */
    public function orders()
    {
        $ctx = $this->requireContext('store.reports.view');
        if (!$ctx) {
            return $this->jsonError('Unauthorized.', 403);
        }

        $storeId = (int) $ctx['store_id'];
        try {
            [$from, $to] = $this->parseDateRange();
        } catch (\InvalidArgumentException $e) {
            return $this->jsonError($e->getMessage(), 422);
        }

        $start = $from . ' 00:00:00';
        $end = $to . ' 23:59:59';
        $db = db_connect();

        $byStatus = $db->table('orders')
            ->select('status, COUNT(*) AS count, COALESCE(SUM(total_amount), 0) AS total_amount')
            ->where('store_id', $storeId)
            ->where('created_at >=', $start)
            ->where('created_at <=', $end)
            ->groupBy('status')
            ->get()
            ->getResultArray();

        $orders = $db->table('orders o')
            ->select('o.id, o.order_number, o.status, o.payment_status, o.payment_method, o.total_amount, o.created_at, COALESCE(c.name, "Guest") AS customer_name', false)
            ->join('customers c', 'c.id = o.customer_id AND c.store_id = o.store_id', 'left')
            ->where('o.store_id', $storeId)
            ->where('o.created_at >=', $start)
            ->where('o.created_at <=', $end)
            ->orderBy('o.id', 'DESC')
            ->get()
            ->getResultArray();

        if (strtolower((string) $this->request->getGet('format')) === 'csv') {
            return $this->csvResponse(
                "elarvyn-orders-report-{$from}-to-{$to}.csv",
                ['Order Number', 'Customer', 'Order Status', 'Payment Status', 'Payment Method', 'Total (INR)', 'Order Date'],
                array_map(static fn ($r) => [
                    $r['order_number'],
                    $r['customer_name'],
                    $r['status'],
                    $r['payment_status'],
                    $r['payment_method'] ?? '',
                    $r['total_amount'],
                    $r['created_at'],
                ], $orders)
            );
        }

        return $this->jsonSuccess([
            'filters'   => ['from' => $from, 'to' => $to],
            'by_status' => $byStatus,
            'total'     => count($orders),
            'data'      => $orders,
        ]);
    }

    private function parseDateRange(): array
    {
        $to = trim((string) ($this->request->getGet('to') ?: date('Y-m-d')));
        $from = trim((string) ($this->request->getGet('from') ?: date('Y-m-d', strtotime('-29 days'))));

        $fromDt = \DateTime::createFromFormat('!Y-m-d', $from);
        $toDt = \DateTime::createFromFormat('!Y-m-d', $to);

        if (
            !$fromDt || !$toDt
            || $fromDt->format('Y-m-d') !== $from
            || $toDt->format('Y-m-d') !== $to
            || $from > $to
        ) {
            throw new \InvalidArgumentException('Invalid date range. Use YYYY-MM-DD.');
        }

        return [$from, $to];
    }

    private function csvResponse(string $filename, array $headers, array $rows)
    {
        $handle = fopen('php://temp', 'r+');
        fputcsv($handle, $headers);

        foreach ($rows as $row) {
            $safeRow = array_map(static function ($cell) {
                $str = (string) ($cell ?? '');
                if ($str !== '' && preg_match('/^[=+\-@\t\r]/', $str)) {
                    $str = "'" . $str;
                }
                return $str;
            }, $row);
            fputcsv($handle, $safeRow);
        }

        rewind($handle);
        $csv = stream_get_contents($handle);
        fclose($handle);

        return $this->response
            ->setStatusCode(200)
            ->setHeader('Content-Type', 'text/csv; charset=UTF-8')
            ->setHeader('Content-Disposition', 'attachment; filename="' . basename($filename) . '"')
            ->setBody((string) $csv);
    }
}
