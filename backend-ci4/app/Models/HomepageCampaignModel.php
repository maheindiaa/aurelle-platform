<?php

namespace App\Models;

use CodeIgniter\Model;

class HomepageCampaignModel extends Model
{
    protected $table            = 'homepage_campaigns';
    protected $primaryKey       = 'id';
    protected $returnType       = 'array';
    protected $useAutoIncrement = true;

    protected $allowedFields = [
        'store_id',
        'title',
        'subtitle',
        'description',
        'media_type',
        'video_url',
        'poster_image',
        'mobile_video_url',
        'button_text',
        'button_url',
        'sort_order',
        'starts_at',
        'ends_at',
        'status',
        'placement',
    ];

    protected $useTimestamps = true;
    protected $createdField  = 'created_at';
    protected $updatedField  = 'updated_at';
}
