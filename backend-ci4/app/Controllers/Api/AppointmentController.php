<?php

namespace App\Controllers\Api;

use App\Controllers\BaseController;
use App\Models\AppointmentModel;
use App\Models\BoutiqueLocationModel;

class AppointmentController extends BaseController
{
    private function jsonResponse(array $data, int $status = 200)
    {
        return $this->response
            ->setStatusCode($status)
            ->setJSON($data);
    }

    /**
     * POST /api/appointments
     *
     * Creates a new appointment.
     */
    public function create()
    {
        $data = $this->request->getJSON(true);

        if (!is_array($data)) {
            $data = $this->request->getPost();
        }

        // Customer details
        $name = trim($data['customer_name'] ?? '');
        $email = strtolower(trim($data['customer_email'] ?? ''));
        $phone = preg_replace('/\D+/', '', $data['customer_phone'] ?? '');

        // Appointment details
        $experience = trim($data['experience_type'] ?? '');
        $consultation = trim($data['consultation_type'] ?? '');
        $date = trim($data['appointment_date'] ?? '');
        $time = trim($data['appointment_time'] ?? '');
        $message = trim($data['customer_message'] ?? '');

        $boutiqueId = !empty($data['boutique_location_id'])
            ? (int) $data['boutique_location_id']
            : null;

        // Validate customer name
        if ($name === '' || mb_strlen($name) > 150) {
            return $this->jsonResponse([
                'success' => false,
                'message' => 'Please enter a valid full name.',
            ], 422);
        }

        // Validate email
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            return $this->jsonResponse([
                'success' => false,
                'message' => 'Please enter a valid email address.',
            ], 422);
        }

        // Validate phone
        if (!preg_match('/^[0-9]{7,15}$/', $phone)) {
            return $this->jsonResponse([
                'success' => false,
                'message' => 'Please enter a valid phone number.',
            ], 422);
        }

        // Validate experience
        $allowedExperiences = [
            'bridal_engagement',
            'wedding_jewellery',
            'fine_jewellery',
            'custom_design',
            'jewellery_consultation',
            'jewellery_care',
        ];

        if (!in_array($experience, $allowedExperiences, true)) {
            return $this->jsonResponse([
                'success' => false,
                'message' => 'Please select a valid experience.',
            ], 422);
        }

        // Validate consultation
        $allowedConsultations = [
            'in_store',
            'virtual',
        ];

        if (!in_array($consultation, $allowedConsultations, true)) {
            return $this->jsonResponse([
                'success' => false,
                'message' => 'Please select a valid consultation type.',
            ], 422);
        }

        // Validate date
        $dateObject = \DateTime::createFromFormat('!Y-m-d', $date);

        if (
            !$dateObject ||
            $dateObject->format('Y-m-d') !== $date ||
            $date < date('Y-m-d')
        ) {
            return $this->jsonResponse([
                'success' => false,
                'message' => 'Please select a valid future appointment date.',
            ], 422);
        }

        // Validate time
        if (!preg_match('/^(?:[01]\d|2[0-3]):[0-5]\d$/', $time)) {
            return $this->jsonResponse([
                'success' => false,
                'message' => 'Please select a valid appointment time.',
            ], 422);
        }

        if (mb_strlen($message) > 2000) {
            return $this->jsonResponse([
                'success' => false,
                'message' => 'Message cannot exceed 2000 characters.',
            ], 422);
        }

        $boutiqueStoreId = null;

        // In-store requires a valid active boutique.
        if ($consultation === 'in_store') {
            if (!$boutiqueId) {
                return $this->jsonResponse([
                    'success' => false,
                    'message' => 'Please select a boutique.',
                ], 422);
            }

            $boutique = (new BoutiqueLocationModel())
                ->where('id', $boutiqueId)
                ->where('is_active', 1)
                ->first();

            if (!$boutique) {
                return $this->jsonResponse([
                    'success' => false,
                    'message' => 'Selected boutique is unavailable.',
                ], 404);
            }

            $boutiqueStoreId = !empty($boutique['store_id'])
                ? (int) $boutique['store_id']
                : null;
        } else {
            // Virtual consultations do not require a boutique.
            $boutiqueId = null;
        }

        // Generate unique appointment number.
        $appointmentNumber = 'ELA-APT-' .
            date('Ymd') . '-' .
            strtoupper(bin2hex(random_bytes(4)));

        $appointmentModel = new AppointmentModel();

        $appointmentId = $appointmentModel->insert([
            'store_id' => $boutiqueStoreId,
            'appointment_number' => $appointmentNumber,
            'customer_id' => null,
            'boutique_location_id' => $boutiqueId,
            'customer_name' => $name,
            'customer_email' => $email,
            'customer_phone' => $phone,
            'experience_type' => $experience,
            'consultation_type' => $consultation,
            'appointment_date' => $date,
            'appointment_time' => $time,
            'customer_message' => $message ?: null,
            'status' => 'pending',
        ], true);

        if (!$appointmentId) {
            return $this->jsonResponse([
                'success' => false,
                'message' => 'Unable to book your appointment. Please try again.',
            ], 500);
        }

        return $this->jsonResponse([
            'success' => true,
            'message' => 'Your appointment request has been submitted successfully.',
            'data' => [
                'id' => (int) $appointmentId,
                'appointment_number' => $appointmentNumber,
                'customer_name' => $name,
                'consultation_type' => $consultation,
                'appointment_date' => $date,
                'appointment_time' => $time,
                'status' => 'pending',
            ],
        ], 201);
    }
}
