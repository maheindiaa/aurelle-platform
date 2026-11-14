<?php

namespace App\Controllers\Api\Store;

use App\Controllers\BaseController;
use App\Models\HomepageCampaignModel;

class HomepageCampaignController extends BaseController
{
    // GET /api/homepage/campaigns
    public function index()
    {
        $model = new HomepageCampaignModel();

        $now = date('Y-m-d H:i:s');

        $campaigns = $model
            ->where('store_id', 1)
            ->where('status', 'published')
            ->groupStart()
                ->where('starts_at', null)
                ->orWhere('starts_at <=', $now)
            ->groupEnd()
            ->groupStart()
                ->where('ends_at', null)
                ->orWhere('ends_at >=', $now)
            ->groupEnd()
            ->orderBy('sort_order', 'ASC')
            ->orderBy('id', 'DESC')
            ->findAll();

        return $this->response->setJSON([
            'status'  => 'success',
            'message' => 'Homepage campaigns fetched successfully.',
            'total'   => count($campaigns),
            'data'    => $campaigns,
        ]);
    }
}
