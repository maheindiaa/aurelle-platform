<?php

namespace App\Controllers\Api\Admin;

use App\Controllers\BaseController;
use App\Models\HomepageCampaignModel;

class HomepageCampaignController extends BaseController
{
    private HomepageCampaignModel $campaignModel;

    public function __construct()
    {
        $this->campaignModel = new HomepageCampaignModel();
    }

    private function storeId(): int
    {
        $admin = session()->get('admin_auth');
        return (int) ($admin['store_id'] ?? 1);
    }

    private function uploadMedia(string $field, array $allowedMimes, int $maxSizeMB)
    {
        $file = $this->request->getFile($field);

        if (!$file || $file->getError() === UPLOAD_ERR_NO_FILE) {
            return null;
        }

        if (!$file->isValid()) {
            throw new \RuntimeException('Invalid uploaded file: ' . $field);
        }

        if ($file->getSizeByUnit('mb') > $maxSizeMB) {
            throw new \RuntimeException(
                $field . ' exceeds the maximum size of ' . $maxSizeMB . ' MB.'
            );
        }

        $mime = $file->getMimeType();

        if (!in_array($mime, $allowedMimes, true)) {
            throw new \RuntimeException('Unsupported file type for ' . $field);
        }

        $extensions = [
            'video/mp4'  => 'mp4',
            'video/webm' => 'webm',
            'image/jpeg' => 'jpg',
            'image/png'  => 'png',
            'image/webp' => 'webp',
            'image/gif'  => 'gif',
        ];

        $extension = $extensions[$mime] ?? null;

        if (!$extension) {
            throw new \RuntimeException('File extension is not allowed.');
        }

        $directory = FCPATH . 'uploads/homepage/';

        if (!is_dir($directory) && !mkdir($directory, 0755, true)) {
            throw new \RuntimeException('Unable to create upload directory.');
        }

        $filename = bin2hex(random_bytes(16)) . '.' . $extension;
        $file->move($directory, $filename);

        return '/uploads/homepage/' . $filename;
    }

    private function removeUploadedFile(?string $path): void
    {
        if (!$path || !str_starts_with($path, '/uploads/homepage/')) {
            return;
        }

        $fullPath = FCPATH . ltrim($path, '/');

        if (is_file($fullPath)) {
            unlink($fullPath);
        }
    }

    private function campaignData(): array
    {
        $data = $this->request->getPost();

        $allowed = [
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

        return array_intersect_key($data, array_flip($allowed));
    }

    
    public function index()
    {
        $builder = $this->campaignModel
            ->where('store_id', $this->storeId());

        $placement = $this->request->getGet('placement');

        if ($placement !== null && $placement !== '') {
            if (!in_array($placement, ['hero', 'promotional'], true)) {
                return $this->response->setStatusCode(422)->setJSON([
                    'success' => false,
                    'message' => 'Invalid campaign placement.',
                ]);
            }

            $builder->where('placement', $placement);
        }

        $campaigns = $builder
            ->orderBy('sort_order', 'ASC')
            ->orderBy('id', 'DESC')
            ->findAll();

        return $this->response->setJSON([
            'success' => true,
            'data'    => $campaigns,
        ]);
    }


    
    
    public function create()
    {
        $data = $this->campaignData();

        

        // Default placement remains Hero for backward compatibility.
        $placement = $data['placement'] ?? 'hero';

        if (!in_array($placement, ['hero', 'promotional'], true)) {
            return $this->response->setStatusCode(422)->setJSON([
                'success' => false,
                'message' => 'Invalid campaign placement.',
            ]);
        }

        $data['placement'] = $placement;

        $rules = [
            'title'      => 'required|min_length[2]|max_length[200]',
            'media_type' => 'required|in_list[video,image,animation]',
            'status'     => 'required|in_list[draft,published]',
        ];

        if (!$this->validateData($data, $rules)) {
            return $this->response->setStatusCode(422)->setJSON([
                'success' => false,
                'errors'  => $this->validator->getErrors(),
            ]);
        }

        try {
            $mediaType = $data['media_type'];

            $mediaMimes = match ($mediaType) {
                'video'     => ['video/mp4', 'video/webm'],
                'image'     => ['image/jpeg', 'image/png', 'image/webp'],
                'animation' => ['image/gif'],
            };

            $mediaPath = $this->uploadMedia('media_file', $mediaMimes, 100);

            $posterPath = $this->uploadMedia(
                'poster_file',
                ['image/jpeg', 'image/png', 'image/webp'],
                5
            );

            if ($mediaPath) {
                $data['video_url'] = $mediaPath;
            }

            if ($posterPath) {
                $data['poster_image'] = $posterPath;
            }

            $data['store_id'] = $this->storeId();
            $data['sort_order'] = (int) ($data['sort_order'] ?? 0);

            $id = $this->campaignModel->insert($data);

            if (!$id) {
                throw new \RuntimeException('Unable to save campaign.');
            }

            return $this->response->setStatusCode(201)->setJSON([
                'success' => true,
                'message' => 'Homepage campaign created successfully.',
                'data'    => $this->campaignModel->find($id),
            ]);

        } catch (\Throwable $e) {
            return $this->response->setStatusCode(400)->setJSON([
                'success' => false,
                'message' => $e->getMessage(),
            ]);
        }
    }


    public function update($id)
    {
        $campaign = $this->campaignModel
            ->where('store_id', $this->storeId())
            ->find($id);

        if (!$campaign) {
            return $this->response->setStatusCode(404)->setJSON([
                'success' => false,
                'message' => 'Campaign not found.',
            ]);
        }

        $data = $this->campaignData();

        // Prevent changing campaign placement while editing.
        unset($data['placement']);

        if (isset($data['title']) && trim($data['title']) === '') {
            return $this->response->setStatusCode(422)->setJSON([
                'success' => false,
                'message' => 'Campaign title cannot be empty.',
            ]);
        }

        if (isset($data['media_type']) &&
            !in_array($data['media_type'], ['video', 'image', 'animation'], true)) {
            return $this->response->setStatusCode(422)->setJSON([
                'success' => false,
                'message' => 'Invalid media type.',
            ]);
        }

        if (isset($data['status']) &&
            !in_array($data['status'], ['draft', 'published'], true)) {
            return $this->response->setStatusCode(422)->setJSON([
                'success' => false,
                'message' => 'Invalid campaign status.',
            ]);
        }

        try {
            $mediaType = $data['media_type'] ?? $campaign['media_type'];

            $mediaMimes = match ($mediaType) {
                'video' => ['video/mp4', 'video/webm'],
                'image' => ['image/jpeg', 'image/png', 'image/webp'],
                'animation' => ['image/gif'],
            };

            $mediaPath = $this->uploadMedia('media_file', $mediaMimes, 100);
            $posterPath = $this->uploadMedia(
                'poster_file',
                ['image/jpeg', 'image/png', 'image/webp'],
                5
            );

            if ($mediaPath) {
                $this->removeUploadedFile($campaign['video_url']);
                $data['video_url'] = $mediaPath;
            }

            if ($posterPath) {
                $this->removeUploadedFile($campaign['poster_image']);
                $data['poster_image'] = $posterPath;
            }

            if (isset($data['sort_order'])) {
                $data['sort_order'] = (int) $data['sort_order'];
            }

            $this->campaignModel->update($id, $data);

            return $this->response->setJSON([
                'success' => true,
                'message' => 'Homepage campaign updated successfully.',
                'data'    => $this->campaignModel->find($id),
            ]);
        } catch (\Throwable $e) {
            return $this->response->setStatusCode(400)->setJSON([
                'success' => false,
                'message' => $e->getMessage(),
            ]);
        }
    }

    public function delete($id)
    {
        $campaign = $this->campaignModel
            ->where('store_id', $this->storeId())
            ->find($id);

        if (!$campaign) {
            return $this->response->setStatusCode(404)->setJSON([
                'success' => false,
                'message' => 'Campaign not found.',
            ]);
        }

        $this->campaignModel->delete($id);

        $this->removeUploadedFile($campaign['video_url']);
        $this->removeUploadedFile($campaign['poster_image']);

        return $this->response->setJSON([
            'success' => true,
            'message' => 'Homepage campaign deleted successfully.',
        ]);
    }

    public function updateStatus($id)
    {
        $campaign = $this->campaignModel
            ->where('store_id', $this->storeId())
            ->find($id);

        if (!$campaign) {
            return $this->response->setStatusCode(404)->setJSON([
                'success' => false,
                'message' => 'Campaign not found.',
            ]);
        }

        $data = $this->request->getJSON(true) ?? $this->request->getPost();
        $status = $data['status'] ?? '';

        if (!in_array($status, ['draft', 'published'], true)) {
            return $this->response->setStatusCode(422)->setJSON([
                'success' => false,
                'message' => 'Status must be draft or published.',
            ]);
        }

        $this->campaignModel->update($id, ['status' => $status]);

        return $this->response->setJSON([
            'success' => true,
            'message' => 'Campaign status updated.',
            'data'    => $this->campaignModel->find($id),
        ]);
    }
}
