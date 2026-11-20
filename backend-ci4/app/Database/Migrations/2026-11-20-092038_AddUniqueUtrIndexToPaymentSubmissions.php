<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class AddUniqueUtrIndexToPaymentSubmissions extends Migration
{
    public function up()
    {
        $this->db->query(
            'ALTER TABLE payment_submissions
             ADD UNIQUE KEY uq_payment_store_utr
             (store_id, transaction_reference)'
        );
    }

    public function down()
    {
        $this->db->query(
            'ALTER TABLE payment_submissions
             DROP INDEX uq_payment_store_utr'
        );
    }
}
