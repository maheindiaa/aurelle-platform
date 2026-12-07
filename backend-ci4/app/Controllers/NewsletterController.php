<?php

namespace App\Controllers;

use App\Models\NewsletterSubscriberModel;
use CodeIgniter\RESTful\ResourceController;

class NewsletterController extends ResourceController
{
    protected $format = 'json';

    public function subscribe()
    {
        $data = $this->request->getJSON(true) ?? $this->request->getPost();

        $email = strtolower(trim($data['email'] ?? ''));

        if (
            empty($email) ||
            ! filter_var($email, FILTER_VALIDATE_EMAIL) ||
            strlen($email) > 191
        ) {
            return $this->respond([
                'success' => false,
                'message' => 'Please enter a valid email address.',
            ], 422);
        }

        $model = new NewsletterSubscriberModel();

        try {
            $existing = $model->where('email', $email)->first();

            if ($existing && $existing['status'] === 'active') {
                return $this->respond([
                    'success' => false,
                    'message' => 'This email is already subscribed.',
                ], 409);
            }

            $now = date('Y-m-d H:i:s');

            if ($existing) {
                $model->update($existing['id'], [
                    'status'          => 'active',
                    'subscribed_at'   => $now,
                    'unsubscribed_at' => null,
                ]);
            } else {
                $model->insert([
                    'email'        => $email,
                    'status'       => 'active',
                    'subscribed_at' => $now,
                ]);
            }

            return $this->respond([
                'success' => true,
                'message' => 'Thank you for subscribing to ELARVYN.',
            ], 201);

        } catch (\Throwable $e) {
            log_message('error', 'Newsletter subscription failed: ' . $e->getMessage());

            return $this->respond([
                'success' => false,
                'message' => 'Unable to process your subscription right now.',
            ], 500);
        }
    }
}
