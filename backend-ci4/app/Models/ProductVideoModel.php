<?php

namespace App\Models;

use CodeIgniter\Model;

class ProductVideoModel extends Model
{
    protected $table = 'product_videos';
    protected $primaryKey = 'id';
    protected $returnType = 'array';

    protected $allowedFields = [
        'store_id',
        'product_id',
        'title',
        'video_path',
        'video_url',
        'thumbnail_path',
        'sort_order',
        'status',
    ];

    protected $useTimestamps = true;
    protected $createdField = 'created_at';
    protected $updatedField = 'updated_at';
}
