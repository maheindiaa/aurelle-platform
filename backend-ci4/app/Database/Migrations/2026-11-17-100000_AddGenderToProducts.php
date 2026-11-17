<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class AddGenderToProducts extends Migration
{
    public function up()
    {
        $this->forge->addColumn('products', [
            'gender' => [
                'type'       => 'VARCHAR',
                'constraint' => 20,
                'default'    => 'unisex',
                'after'      => 'material',
            ],
        ]);
    }

    public function down()
    {
        $this->forge->dropColumn('products', 'gender');
    }
}
