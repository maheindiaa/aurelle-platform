<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class AddPayerNameToPaymentSubmissions extends Migration
{
    public function up()
    {
        $this->forge->addColumn('payment_submissions', [
            'payer_name' => [
                'type'       => 'VARCHAR',
                'constraint' => 150,
                'null'       => true,
                'after'       => 'transaction_reference',
            ],
        ]);
    }

    public function down()
    {
        $this->forge->dropColumn(
            'payment_submissions',
            'payer_name'
        );
    }
}
