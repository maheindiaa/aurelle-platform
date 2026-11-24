<?php

namespace App\Models;

use CodeIgniter\Model;

class ProductSpecificationModel extends Model
{
    protected $table = 'product_specifications';
    protected $primaryKey = 'id';
    protected $returnType = 'array';

    protected $allowedFields = [
        'store_id',
        'product_id',
        'metal_type',
        'gross_weight',
        'net_weight',
        'stone_type',
        'stone_weight_carat',
        'diamond_cut',
        'diamond_clarity',
        'diamond_color',
        'dimensions',
        'certification',
        'care_instructions',
        'additional_specs',
    ];

    protected $useTimestamps = true;
    protected $createdField = 'created_at';
    protected $updatedField = 'updated_at';
}
