
<?php

use CodeIgniter\Router\RouteCollection;

/** @var RouteCollection $routes */
$routes->get('/', 'Home::index');

// ELARVYN Admin REST API
$routes->group('api/admin', ['filter' => 'cors'], static function ($routes) {

    // CSRF token
    $routes->get('csrf', 'Api\Admin\AuthController::csrf');

    // Admin login
    $routes->post('login', 'Api\Admin\AuthController::login', [
        'filter' => 'csrf',
    ]);

    // Protected admin profile
    $routes->get('me', 'Api\Admin\AuthController::me', [
        'filter' => 'adminauth',
    ]);

    // Admin logout
    $routes->post('logout', 'Api\Admin\AuthController::logout', [
        'filter' => ['csrf', 'adminauth'],
    ]);

    // CORS preflight
    $routes->options('csrf', static fn () => service('response')->setStatusCode(204));
    $routes->options('login', static fn () => service('response')->setStatusCode(204));
    $routes->options('me', static fn () => service('response')->setStatusCode(204));
    $routes->options('logout', static fn () => service('response')->setStatusCode(204));
});
