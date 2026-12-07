<?php

namespace App\Controllers\Api;

use App\Controllers\BaseController;
use App\Models\BoutiqueLocationModel;

class BoutiqueController extends BaseController
{
    private function jsonResponse(array $data, int $status = 200)
    {
        return $this->response
            ->setStatusCode($status)
            ->setJSON($data);
    }

    private function distanceKm(
        float $lat1,
        float $lon1,
        float $lat2,
        float $lon2
    ): float {
        $earthRadius = 6371;

        $dLat = deg2rad($lat2 - $lat1);
        $dLon = deg2rad($lon2 - $lon1);

        $a = sin($dLat / 2) ** 2
            + cos(deg2rad($lat1))
            * cos(deg2rad($lat2))
            * sin($dLon / 2) ** 2;

        return 2 * $earthRadius * atan2(
            sqrt($a),
            sqrt(1 - $a)
        );
    }

    /**
     * GET /api/boutiques
     *
     * Query parameters:
     * city, postal_code, latitude, longitude
     */
    public function index()
    {
        $city = trim((string) $this->request->getGet('city'));
        $postalCode = trim(
            (string) $this->request->getGet('postal_code')
        );

        $latitude = $this->request->getGet('latitude');
        $longitude = $this->request->getGet('longitude');

        $hasCoordinates = $latitude !== null && $longitude !== null;

        if ($hasCoordinates) {
            if (
                !is_numeric($latitude) ||
                !is_numeric($longitude) ||
                (float) $latitude < -90 ||
                (float) $latitude > 90 ||
                (float) $longitude < -180 ||
                (float) $longitude > 180
            ) {
                return $this->jsonResponse([
                    'success' => false,
                    'message' => 'Invalid location coordinates.',
                ], 422);
            }

            $latitude = (float) $latitude;
            $longitude = (float) $longitude;
        }

        if ($postalCode !== '' && !preg_match('/^[0-9]{6}$/', $postalCode)) {
            return $this->jsonResponse([
                'success' => false,
                'message' => 'Please enter a valid 6-digit PIN code.',
            ], 422);
        }

        $model = new BoutiqueLocationModel();

        $builder = $model
            ->where('is_active', 1)
            ->where('deleted_at', null);

        if ($postalCode !== '') {
            $builder->where('postal_code', $postalCode);
        } elseif ($city !== '') {
            $builder->like('city', $city);
        }

        $boutiques = $builder->findAll();

        $results = [];

        foreach ($boutiques as $boutique) {
            $distance = null;

            if (
                $hasCoordinates &&
                $boutique['latitude'] !== null &&
                $boutique['longitude'] !== null
            ) {
                $distance = $this->distanceKm(
                    $latitude,
                    $longitude,
                    (float) $boutique['latitude'],
                    (float) $boutique['longitude']
                );
            }

            $boutique['distance_km'] = $distance !== null
                ? round($distance, 2)
                : null;

            $boutique['same_city'] = $city !== ''
                ? strcasecmp($city, $boutique['city']) === 0
                : false;

            unset($boutique['deleted_at']);

            $results[] = $boutique;
        }

        usort($results, function ($a, $b) use ($hasCoordinates, $city) {
            if ($city !== '' && $a['same_city'] !== $b['same_city']) {
                return $a['same_city'] ? -1 : 1;
            }

            if (
                $hasCoordinates &&
                $a['distance_km'] !== null &&
                $b['distance_km'] !== null
            ) {
                return $a['distance_km'] <=> $b['distance_km'];
            }

            return strcmp($a['city'], $b['city']);
        });

        return $this->jsonResponse([
            'success' => true,
            'count' => count($results),
            'search' => [
                'city' => $city ?: null,
                'postal_code' => $postalCode ?: null,
                'coordinates_used' => $hasCoordinates,
            ],
            'data' => $results,
        ]);
    }
}
