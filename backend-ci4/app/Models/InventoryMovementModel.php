<?php

namespace App\Models;

use CodeIgniter\Model;

class InventoryMovementModel extends Model
{
    protected $table = 'inventory_movements';
    protected $primaryKey = 'id';
    protected $returnType = 'array';

    protected $allowedFields = [
        'store_id',
        'admin_user_id',
        'product_id',
        'movement_type',
        'quantity',
        'previous_stock',
        'new_stock',
        'reason',
        'created_at',
    ];

    protected $useTimestamps = false;
}
