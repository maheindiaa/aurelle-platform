<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class AddPlacementToHomepageCampaigns extends Migration
{
    public function up()
    {
        $this->forge->addColumn('homepage_campaigns', [
            'placement' => [
                'type'       => 'VARCHAR',
                'constraint' => 20,
                'default'    => 'hero',
                'null'       => false,
                'after'      => 'status',
            ],
        ]);

        // Preserve all existing campaigns as Hero campaigns.
        $this->db->table('homepage_campaigns')
            ->update(['placement' => 'hero']);
    }

    public function down()
    {
        $this->forge->dropColumn('homepage_campaigns', 'placement');
    }
}
