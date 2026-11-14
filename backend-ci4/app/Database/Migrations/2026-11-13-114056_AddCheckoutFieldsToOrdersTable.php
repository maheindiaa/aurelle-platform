<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class AddCheckoutFieldsToOrdersTable extends Migration
{
    public function up()
    {
        $this->forge->addColumn('orders', [
            'coupon_code' => [
                'type' => 'VARCHAR',
                'constraint' => 100,
                'null' => true,
                'after' => 'discount_amount',
            ],
            'customer_email' => [
                'type' => 'VARCHAR',
                'constraint' => 150,
                'null' => true,
                'after' => 'customer_id',
            ],
            'customer_phone' => [
                'type' => 'VARCHAR',
                'constraint' => 30,
                'null' => true,
                'after' => 'customer_email',
            ],
        ]);
    }

    public function down()
    {
        $this->forge->dropColumn('orders', [
            'coupon_code',
            'customer_email',
            'customer_phone',
        ]);
    }
}
 