<?php

use CodeIgniter\Router\RouteCollection;

/** @var RouteCollection $routes */
$routes->get('/', 'Home::index');

// ==========================================
// ELARVYN ADMIN API
// ==========================================
$routes->group('api/admin', ['filter' => 'cors'], static function ($routes) {

    // AUTH
    $routes->get('csrf', 'Api\Admin\AuthController::csrf');
    $routes->post('login', 'Api\Admin\AuthController::login', ['filter' => 'csrf']);
    $routes->get('me', 'Api\Admin\AuthController::me', ['filter' => 'adminauth']);


    // EMAIL OTP AUTHENTICATION
    $routes->post('otp/send', 'Api\Admin\AuthOtpController::sendLoginOtp', [
        'filter' => 'csrf'
    ]);

    $routes->post('otp/verify', 'Api\Admin\AuthOtpController::verifyLoginOtp', [
        'filter' => 'csrf'
    ]);

    // FORGOT & RESET PASSWORD
    $routes->post('forgot-password', 'Api\Admin\AuthOtpController::forgotPassword', [
        'filter' => 'csrf'
    ]);

    $routes->post('reset-password', 'Api\Admin\AuthOtpController::resetPassword', [
        'filter' => 'csrf'
    ]);
    $routes->post('logout', 'Api\Admin\AuthController::logout', [
        'filter' => ['csrf', 'adminauth'],
    ]);

    // DASHBOARD
    $routes->get(
        'dashboard/summary',
    'Api\Admin\DashboardController::summary',
        ['filter' => 'adminauth']
    );


    // ANALYTICS
    $routes->get(
        'analytics/overview',
        'Api\Admin\AnalyticsController::overview',
        ['filter' => 'adminauth']
    );

    // ANALYTICS OPTIONS
    $routes->options(
        'analytics/overview',
        static fn () => service('response')->setStatusCode(204)
    );
    
    // PRODUCTS
    $routes->get('products', 'Api\Admin\ProductController::index', ['filter' => 'adminauth']);
    $routes->get('products/(:num)', 'Api\Admin\ProductController::show/$1', ['filter' => 'adminauth']);
    $routes->post('products', 'Api\Admin\ProductController::create', ['filter' => ['csrf', 'adminauth']]);
    $routes->put('products/(:num)', 'Api\Admin\ProductController::update/$1', ['filter' => ['csrf', 'adminauth']]);
    $routes->delete('products/(:num)', 'Api\Admin\ProductController::delete/$1', ['filter' => ['csrf', 'adminauth']]);



        // ==========================================
    // PRODUCT MEDIA MANAGEMENT
    // ==========================================

    // MULTIPLE PRODUCT IMAGES
    $routes->post(
        'products/(:num)/media/images',
        'Api\Admin\ProductController::uploadImages/$1',
        ['filter' => ['csrf', 'adminauth']]
    );

    // SET PRIMARY PRODUCT IMAGE
    $routes->put(
        'products/(:num)/media/images/(:num)/primary',
        'Api\Admin\ProductController::setPrimaryImage/$1/$2',
        ['filter' => ['csrf', 'adminauth']]
    );

    // DELETE PRODUCT IMAGE
    $routes->delete(
        'products/(:num)/media/images/(:num)',
        'Api\Admin\ProductController::deleteImage/$1/$2',
        ['filter' => ['csrf', 'adminauth']]
    );

    // ADD PRODUCT VIDEO
    $routes->post(
        'products/(:num)/media/videos',
        'Api\Admin\ProductController::addVideo/$1',
        ['filter' => ['csrf', 'adminauth']]
    );

    // DELETE PRODUCT VIDEO
    $routes->delete(
        'products/(:num)/media/videos/(:num)',
        'Api\Admin\ProductController::deleteVideo/$1/$2',
        ['filter' => ['csrf', 'adminauth']]
    );

    // CATEGORIES
    $routes->get('categories', 'Api\Admin\CategoryController::index', ['filter' => 'adminauth']);
    $routes->post('categories', 'Api\Admin\CategoryController::create', ['filter' => ['csrf', 'adminauth']]);
    $routes->put('categories/(:num)', 'Api\Admin\CategoryController::update/$1', ['filter' => ['csrf', 'adminauth']]);
    $routes->delete('categories/(:num)', 'Api\Admin\CategoryController::delete/$1', ['filter' => ['csrf', 'adminauth']]);

    // Collections API
    $routes->get('collections', 'Api\Admin\CollectionController::index', ['filter' => 'adminauth']);
    $routes->get('collections/(:num)', 'Api\Admin\CollectionController::show/$1', ['filter' => 'adminauth']);

    $routes->post('collections', 'Api\Admin\CollectionController::create', ['filter' => ['csrf', 'adminauth']]);
    $routes->put('collections/(:num)', 'Api\Admin\CollectionController::update/$1', ['filter' => ['csrf', 'adminauth']]);
    $routes->delete('collections/(:num)', 'Api\Admin\CollectionController::delete/$1', ['filter' => ['csrf', 'adminauth']]);

    $routes->post('collections/(:num)/products', 'Api\Admin\CollectionController::assignProducts/$1', ['filter' => ['csrf', 'adminauth']]);

    // MATERIALS
    $routes->get('materials', 'Api\Admin\MaterialController::index', ['filter' => 'adminauth']);
    $routes->post('materials', 'Api\Admin\MaterialController::create', ['filter' => ['csrf', 'adminauth']]);
    $routes->put('materials/(:num)', 'Api\Admin\MaterialController::update/$1', ['filter' => ['csrf', 'adminauth']]);
    $routes->delete('materials/(:num)', 'Api\Admin\MaterialController::delete/$1', ['filter' => ['csrf', 'adminauth']]);


    // ==========================================
    // COUPONS MANAGEMENT
    // ==========================================

    $routes->get(
        'coupons',
        'Api\Admin\CouponController::index',
        ['filter' => 'adminauth']
    );

    $routes->get(
        'coupons/(:num)',
        'Api\Admin\CouponController::show/$1',
        ['filter' => 'adminauth']
    );

    $routes->post(
        'coupons',
        'Api\Admin\CouponController::create',
        ['filter' => ['csrf', 'adminauth']]
    );

    $routes->put(
        'coupons/(:num)',
        'Api\Admin\CouponController::update/$1',
        ['filter' => ['csrf', 'adminauth']]
    );

    $routes->delete(
        'coupons/(:num)',
        'Api\Admin\CouponController::delete/$1',
        ['filter' => ['csrf', 'adminauth']]
    );

    $routes->patch(
        'coupons/(:num)/status',
        'Api\Admin\CouponController::updateStatus/$1',
        ['filter' => ['csrf', 'adminauth']]
    );


        // ==========================================
    // PAYMENT MANAGEMENT
    // ==========================================

    // PAYMENT VERIFICATION
    $routes->get('payments', 'Api\\Admin\\PaymentManagementController::index', ['filter' => 'adminauth']);
    $routes->get('payments/(:num)', 'Api\\Admin\\PaymentManagementController::show/$1', ['filter' => 'adminauth']);
    $routes->get('payments/(:num)/proof', 'Api\\Admin\\PaymentManagementController::paymentProof/$1', ['filter' => 'adminauth']);
    $routes->post('payments/(:num)/approve', 'Api\\Admin\\PaymentManagementController::approve/$1', ['filter' => ['csrf', 'adminauth']]);
    $routes->post('payments/(:num)/reject', 'Api\\Admin\\PaymentManagementController::reject/$1', ['filter' => ['csrf', 'adminauth']]);

    // UPI SETTINGS
    $routes->get('payments/upi-settings', 'Api\\Admin\\PaymentManagementController::getUpiSettings', ['filter' => 'adminauth']);
    $routes->put('payments/upi-settings', 'Api\\Admin\\PaymentManagementController::saveUpiSettings', ['filter' => ['csrf', 'adminauth']]);
    $routes->patch('payments/upi-settings/status', 'Api\\Admin\\PaymentManagementController::updateUpiStatus', ['filter' => ['csrf', 'adminauth']]);

    // QR CODE MANAGEMENT
    $routes->get('payments/qr-codes', 'Api\\Admin\\PaymentManagementController::qrIndex', ['filter' => 'adminauth']);
    $routes->post('payments/qr-codes', 'Api\\Admin\\PaymentManagementController::uploadQr', ['filter' => ['csrf', 'adminauth']]);
    $routes->get('payments/qr-codes/(:num)/preview', 'Api\\Admin\\PaymentManagementController::previewQr/$1', ['filter' => 'adminauth']);
    $routes->put('payments/qr-codes/(:num)', 'Api\\Admin\\PaymentManagementController::updateQr/$1', ['filter' => ['csrf', 'adminauth']]);
    $routes->post('payments/qr-codes/(:num)/image', 'Api\\Admin\\PaymentManagementController::replaceQrImage/$1', ['filter' => ['csrf', 'adminauth']]);
    $routes->patch('payments/qr-codes/(:num)/status', 'Api\\Admin\\PaymentManagementController::updateQrStatus/$1', ['filter' => ['csrf', 'adminauth']]);
    $routes->patch('payments/qr-codes/(:num)/primary', 'Api\\Admin\\PaymentManagementController::setPrimaryQr/$1', ['filter' => ['csrf', 'adminauth']]);
    $routes->delete('payments/qr-codes/(:num)', 'Api\\Admin\\PaymentManagementController::deleteQr/$1', ['filter' => ['csrf', 'adminauth']]);

    // BANK ACCOUNTS
    $routes->get('payments/bank-accounts', 'Api\\Admin\\PaymentManagementController::bankAccounts', ['filter' => 'adminauth']);
    $routes->post('payments/bank-accounts', 'Api\\Admin\\PaymentManagementController::saveBankAccount', ['filter' => ['csrf', 'adminauth']]);
    $routes->delete('payments/bank-accounts/(:num)', 'Api\\Admin\\PaymentManagementController::deleteBankAccount/$1', ['filter' => ['csrf', 'adminauth']]);

    // PAYMENT CORS PREFLIGHT
    $routes->options('payments', static fn () => service('response')->setStatusCode(204));
    $routes->options('payments/(:num)', static fn () => service('response')->setStatusCode(204));
    $routes->options('payments/(:num)/proof', static fn () => service('response')->setStatusCode(204));
    $routes->options('payments/(:num)/approve', static fn () => service('response')->setStatusCode(204));
    $routes->options('payments/(:num)/reject', static fn () => service('response')->setStatusCode(204));

    $routes->options('payments/upi-settings', static fn () => service('response')->setStatusCode(204));
    $routes->options('payments/upi-settings/status', static fn () => service('response')->setStatusCode(204));

    $routes->options('payments/qr-codes', static fn () => service('response')->setStatusCode(204));
    $routes->options('payments/qr-codes/(:num)', static fn () => service('response')->setStatusCode(204));
    $routes->options('payments/qr-codes/(:num)/preview', static fn () => service('response')->setStatusCode(204));
    $routes->options('payments/qr-codes/(:num)/image', static fn () => service('response')->setStatusCode(204));
    $routes->options('payments/qr-codes/(:num)/status', static fn () => service('response')->setStatusCode(204));
    $routes->options('payments/qr-codes/(:num)/primary', static fn () => service('response')->setStatusCode(204));

    $routes->options('payments/bank-accounts', static fn () => service('response')->setStatusCode(204));
    $routes->options('payments/bank-accounts/(:num)', static fn () => service('response')->setStatusCode(204));


    // INVENTORY
    $routes->get('inventory', 'Api\Admin\InventoryController::index', ['filter' => 'adminauth']);
    $routes->post('inventory/adjust', 'Api\Admin\InventoryController::adjust', ['filter' => ['csrf', 'adminauth']]);
    $routes->get('inventory/history/(:num)', 'Api\Admin\InventoryController::history/$1', ['filter' => 'adminauth']);

    // ORDERS
    $routes->get('orders', 'Api\Admin\OrderController::index', ['filter' => 'adminauth']);
    $routes->get('orders/(:num)', 'Api\Admin\OrderController::show/$1', ['filter' => 'adminauth']);
    $routes->patch('orders/(:num)/status', 'Api\Admin\OrderController::updateStatus/$1', [
        'filter' => ['csrf', 'adminauth'],
    ]);

    // CUSTOMERS
    $routes->get('customers', 'Api\Admin\CustomerController::index', ['filter' => 'adminauth']);
    $routes->get('customers/(:num)', 'Api\Admin\CustomerController::show/$1', ['filter' => 'adminauth']);



    // ==========================================
    // PRODUCT REVIEWS MANAGEMENT
    // ==========================================

    $routes->get(
        'reviews',
        'Api\Admin\ReviewController::index',
        ['filter' => 'adminauth']
    );

    $routes->get(
        'reviews/(:num)',
        'Api\Admin\ReviewController::show/$1',
        ['filter' => 'adminauth']
    );

    $routes->patch(
        'reviews/(:num)/status',
        'Api\Admin\ReviewController::updateStatus/$1',
        ['filter' => ['csrf', 'adminauth']]
    );

    $routes->delete(
        'reviews/(:num)',
        'Api\Admin\ReviewController::delete/$1',
        ['filter' => ['csrf', 'adminauth']]
    );

    // REVIEWS OPTIONS
    $routes->options(
        'reviews',
        static fn () => service('response')->setStatusCode(204)
    );

    $routes->options(
        'reviews/(:num)',
        static fn () => service('response')->setStatusCode(204)
    );

    $routes->options(
        'reviews/(:num)/status',
        static fn () => service('response')->setStatusCode(204)
    );


    // HOMEPAGE CAMPAIGNS
    $routes->get(
        'homepage/campaigns',
        'Api\Admin\HomepageCampaignController::index',
        ['filter' => 'adminauth']
    );

    $routes->post(
        'homepage/campaigns',
        'Api\Admin\HomepageCampaignController::create',
        ['filter' => ['csrf', 'adminauth']]
    );

    $routes->put(
        'homepage/campaigns/(:num)',
        'Api\Admin\HomepageCampaignController::update/$1',
        ['filter' => ['csrf', 'adminauth']]
    );

    $routes->delete(
        'homepage/campaigns/(:num)',
        'Api\Admin\HomepageCampaignController::delete/$1',
        ['filter' => ['csrf', 'adminauth']]
    );

    $routes->patch(
        'homepage/campaigns/(:num)/status',
        'Api\Admin\HomepageCampaignController::updateStatus/$1',
        ['filter' => ['csrf', 'adminauth']]
    );

    // ADMIN PROFILE
    $routes->post(
        'profile/update',
        'Api\Admin\ProfileController::update',
        ['filter' => ['csrf', 'adminauth']]
    );


        // ADMIN CONTACT & SECURITY
    $routes->post(
        'contact/email/current/send',
        'Api\Admin\ContactSecurityController::sendCurrentEmailOtp',
        ['filter' => ['csrf', 'adminauth']]
    );

    $routes->post(
        'contact/email/current/verify',
        'Api\Admin\ContactSecurityController::verifyCurrentEmailOtp',
        ['filter' => ['csrf', 'adminauth']]
    );

    $routes->post(
        'contact/email/new/send',
        'Api\Admin\ContactSecurityController::sendNewEmailOtp',
        ['filter' => ['csrf', 'adminauth']]
    );

    $routes->post(
        'contact/email/new/verify',
        'Api\Admin\ContactSecurityController::verifyNewEmailOtp',
        ['filter' => ['csrf', 'adminauth']]
    );

    

    // ADMIN OPTIONS
    $routes->options('csrf', static fn () => service('response')->setStatusCode(204));
    $routes->options('login', static fn () => service('response')->setStatusCode(204));
    $routes->options('me', static fn () => service('response')->setStatusCode(204));
    // OTP & PASSWORD OPTIONS
    $routes->options('otp/send', static fn () => service('response')->setStatusCode(204));

    $routes->options('otp/verify', static fn () => service('response')->setStatusCode(204));

    $routes->options('forgot-password', static fn () => service('response')->setStatusCode(204));

    $routes->options('reset-password', static fn () => service('response')->setStatusCode(204));
    $routes->options('logout', static fn () => service('response')->setStatusCode(204));

    // CONTACT EMAIL OPTIONS
    $routes->options('contact/email/current/send', static fn () => service('response')->setStatusCode(204));
    $routes->options('contact/email/current/verify', static fn () => service('response')->setStatusCode(204));
    $routes->options('contact/email/new/send', static fn () => service('response')->setStatusCode(204));
    $routes->options('contact/email/new/verify', static fn () => service('response')->setStatusCode(204));

    $routes->options('profile/update', static fn () => service('response')->setStatusCode(204));
    

    $routes->options('products', static fn () => service('response')->setStatusCode(204));
    $routes->options('products/(:num)', static fn () => service('response')->setStatusCode(204));

        // PRODUCT MEDIA CORS PREFLIGHT

    $routes->options(
        'products/(:num)/media/images',
        static fn () => service('response')->setStatusCode(204)
    );

    $routes->options(
        'products/(:num)/media/images/(:num)/primary',
        static fn () => service('response')->setStatusCode(204)
    );

    $routes->options(
        'products/(:num)/media/images/(:num)',
        static fn () => service('response')->setStatusCode(204)
    );

    $routes->options(
        'products/(:num)/media/videos',
        static fn () => service('response')->setStatusCode(204)
    );

    $routes->options(
        'products/(:num)/media/videos/(:num)',
        static fn () => service('response')->setStatusCode(204)
    );

    $routes->options('categories', static fn () => service('response')->setStatusCode(204));
    $routes->options('categories/(:num)', static fn () => service('response')->setStatusCode(204));

    // COLLECTIONS OPTIONS
    $routes->options('collections', static fn () => service('response')->setStatusCode(204));
    $routes->options('collections/(:num)', static fn () => service('response')->setStatusCode(204));
    $routes->options('collections/(:num)/products', static fn () => service('response')->setStatusCode(204));

    $routes->options('materials', static fn () => service('response')->setStatusCode(204));
    $routes->options('materials/(:num)', static fn () => service('response')->setStatusCode(204));


    // COUPONS OPTIONS
    $routes->options(
        'coupons',
        static fn () => service('response')->setStatusCode(204)
    );

    $routes->options(
        'coupons/(:num)',
        static fn () => service('response')->setStatusCode(204)
    );

    $routes->options(
        'coupons/(:num)/status',
        static fn () => service('response')->setStatusCode(204)
    );


    $routes->options('inventory', static fn () => service('response')->setStatusCode(204));
    $routes->options('inventory/adjust', static fn () => service('response')->setStatusCode(204));
    $routes->options('inventory/history/(:num)', static fn () => service('response')->setStatusCode(204));

    $routes->options('orders', static fn () => service('response')->setStatusCode(204));
    $routes->options('orders/(:num)', static fn () => service('response')->setStatusCode(204));
    $routes->options('orders/(:num)/status', static fn () => service('response')->setStatusCode(204));

    $routes->options('customers', static fn () => service('response')->setStatusCode(204));
    $routes->options('customers/(:num)', static fn () => service('response')->setStatusCode(204));


    $routes->options('homepage/campaigns', static fn () => service('response')->setStatusCode(204));
    $routes->options('homepage/campaigns/(:num)', static fn () => service('response')->setStatusCode(204));
    $routes->options('homepage/campaigns/(:num)/status', static fn () => service('response')->setStatusCode(204));

    // ==========================================
    // MASTER ADMIN: STORES & STORE ADMIN MANAGEMENT
    // ==========================================
    $routes->get('stores', 'Api\Admin\StoreAdminManagementController::listStores', ['filter' => 'adminauth']);
    $routes->post('stores', 'Api\Admin\StoreAdminManagementController::createStore', ['filter' => ['csrf', 'adminauth']]);

    $routes->get('store-admins', 'Api\Admin\StoreAdminManagementController::listStoreAdmins', ['filter' => 'adminauth']);
    $routes->post('store-admins', 'Api\Admin\StoreAdminManagementController::createStoreAdmin', ['filter' => ['csrf', 'adminauth']]);
    $routes->put('store-admins/(:num)', 'Api\Admin\StoreAdminManagementController::updateStoreAdmin/$1', ['filter' => ['csrf', 'adminauth']]);
    $routes->patch('store-admins/(:num)/status', 'Api\Admin\StoreAdminManagementController::updateStoreAdminStatus/$1', ['filter' => ['csrf', 'adminauth']]);
    $routes->get('store-admins/audit-logs', 'Api\Admin\StoreAdminManagementController::auditLogs', ['filter' => 'adminauth']);

    $routes->get('recovery-requests', 'Api\Admin\StoreAdminManagementController::listRecoveryRequests', ['filter' => 'adminauth']);
    $routes->post('recovery-requests/(:num)/approve', 'Api\Admin\StoreAdminManagementController::approveRecoveryRequest/$1', ['filter' => ['csrf', 'adminauth']]);
    $routes->post('recovery-requests/(:num)/reject', 'Api\Admin\StoreAdminManagementController::rejectRecoveryRequest/$1', ['filter' => ['csrf', 'adminauth']]);

    $routes->options('stores', static fn () => service('response')->setStatusCode(204));
    $routes->options('store-admins', static fn () => service('response')->setStatusCode(204));
    $routes->options('store-admins/(:num)', static fn () => service('response')->setStatusCode(204));
    $routes->options('store-admins/(:num)/status', static fn () => service('response')->setStatusCode(204));
    $routes->options('store-admins/audit-logs', static fn () => service('response')->setStatusCode(204));
    $routes->options('recovery-requests', static fn () => service('response')->setStatusCode(204));
    $routes->options('recovery-requests/(:num)/approve', static fn () => service('response')->setStatusCode(204));
    $routes->options('recovery-requests/(:num)/reject', static fn () => service('response')->setStatusCode(204));
});


// ==========================================
// CUSTOMER AUTHENTICATION API
// ==========================================

$routes->group('api/customer', ['filter' => 'cors'], static function ($routes) {

    // CUSTOMER REGISTRATION
    $routes->post('register', 'Api\Customer\AuthController::register');

    // EMAIL / MOBILE OTP VERIFICATION
    $routes->post('verify-otp', 'Api\Customer\AuthController::verifyOtp');


    $routes->post('resend-otp', 'Api\Customer\AuthController::resendOtp');

    $routes->options(
        'resend-otp',
        static fn () => service('response')->setStatusCode(204)
    );

    // CUSTOMER LOGIN
    $routes->post('login', 'Api\Customer\AuthController::login');

    // CURRENT CUSTOMER PROFILE
    $routes->get('me', 'Api\Customer\AuthController::me');

    // CUSTOMER LOGOUT
    $routes->post('logout', 'Api\Customer\AuthController::logout');

    $routes->post('profile/update', 'Api\Customer\ProfileController::update');


    // CUSTOMER ORDER HISTORY
    $routes->get(
        'orders',
        'Api\\Customer\\OrderController::index'
    );

    $routes->options(
        'orders',
        static fn () => service('response')->setStatusCode(204)
    );

    // CUSTOMER ORDER TRACKING
    $routes->get(
        'orders/track/(:segment)',
        'Api\\Customer\\OrderController::track/$1'
    );

    $routes->options(
        'orders/track/(:segment)',
        static fn () => service('response')->setStatusCode(204)
    );

    // Customer address management
    $routes->get('addresses', 'Api\Customer\AddressController::index');
    $routes->post('addresses', 'Api\Customer\AddressController::create');
    $routes->put('addresses/(:num)', 'Api\Customer\AddressController::update/$1');
    $routes->delete('addresses/(:num)', 'Api\Customer\AddressController::delete/$1');
    $routes->patch('addresses/(:num)/default', 'Api\Customer\AddressController::setDefault/$1');

    // Customer address OPTIONS
    $routes->options('addresses', static function () {
        return service('response')->setStatusCode(204);
    });
    $routes->options('addresses/(:num)', static function () {
        return service('response')->setStatusCode(204);
    });
    $routes->options('addresses/(:num)/default', static function () {
        return service('response')->setStatusCode(204);
    });



    $routes->post(
        'change-password',
        'Api\Customer\ChangePasswordController::update'
    );

    $routes->options('change-password', static function () {
        return service('response')->setStatusCode(204);
    });


    // CORS PREFLIGHT
    $routes->options('register', static fn () => service('response')->setStatusCode(204));
    $routes->options('verify-otp', static fn () => service('response')->setStatusCode(204));
    $routes->options('login', static fn () => service('response')->setStatusCode(204));
    $routes->options('me', static fn () => service('response')->setStatusCode(204));
    $routes->options('logout', static fn () => service('response')->setStatusCode(204));

    $routes->options('profile/update', static function () {
        return service('response')->setStatusCode(204);
    });

});


// PUBLIC STORE PRODUCT AND HOMEPAGE API
$routes->group('api', ['filter' => 'cors'], static function ($routes) {

    // PRODUCTS
    $routes->get('products', 'Api\Store\ProductController::index');
    $routes->get('products/(:num)', 'Api\Store\ProductController::show/$1');

        // PUBLIC STORE COLLECTIONS
    $routes->get(
        'collections',
        'Api\Store\CollectionController::index'
    );

    $routes->get(
        'collections/(:segment)',
        'Api\Store\CollectionController::show/$1'
    );

    // COLLECTIONS CORS
    $routes->options(
        'collections',
        static fn () => service('response')->setStatusCode(204)
    );

    $routes->options(
        'collections/(:segment)',
        static fn () => service('response')->setStatusCode(204)
    );

    // HOMEPAGE CAMPAIGNS
    $routes->get(
        'homepage/campaigns',
        'Api\Store\HomepageCampaignController::index'
    );

    // CORS preflight
    $routes->options(
        'homepage/campaigns',
        static fn () => service('response')->setStatusCode(204)
    );
});

// ==========================================
// PUBLIC STORE CART API
// ==========================================
$routes->group('api/cart', ['filter' => 'cors'], static function ($routes) {

    $routes->get('/', 'Api\Store\CartController::show');
    $routes->post('items', 'Api\Store\CartController::add');
    $routes->put('items/(:num)', 'Api\Store\CartController::update/$1');
    $routes->delete('items/(:num)', 'Api\Store\CartController::remove/$1');

    $routes->options('/', static fn () => service('response')->setStatusCode(204));
    $routes->options('items', static fn () => service('response')->setStatusCode(204));
    $routes->options('items/(:num)', static fn () => service('response')->setStatusCode(204));
});


// PUBLIC STORE CHECKOUT API
$routes->group('api', ['filter' => 'cors'], static function ($routes) {
    $routes->post(
        'checkout',
        'Api\Store\CheckoutController::placeOrder'
    );

    $routes->options(
        'checkout',
        static fn () => service('response')->setStatusCode(204)
    );
});



 // ==========================================
// PUBLIC STORE COUPON API
// ==========================================
$routes->group('api', ['filter' => 'cors'], static function ($routes) {

    // AVAILABLE COUPONS FOR CUSTOMERS
    $routes->get(
        'coupons/available',
        'Api\Store\CouponController::available'
    );

    // APPLY COUPON
    $routes->post(
        'coupons/apply',
        'Api\Store\CouponController::apply'
    );

    // CORS PREFLIGHT - AVAILABLE COUPONS
    $routes->options(
        'coupons/available',
        static fn () => service('response')->setStatusCode(204)
    );

    // CORS PREFLIGHT - APPLY COUPON
    $routes->options(
        'coupons/apply',
        static fn () => service('response')->setStatusCode(204)
    );

});
// PUBLIC STORE CHECKOUT + PAYMENT API
$routes->group('api', ['filter' => 'cors'], static function ($routes) {

    // Existing checkout
    $routes->post(
        'checkout',
        'Api\Store\CheckoutController::placeOrder'
    );

    $routes->options(
        'checkout',
        static fn () => service('response')->setStatusCode(204)
    );

    // Customer UPI payment details
    $routes->get(
        'payment/upi-details',
        'Api\Store\PaymentController::upiDetails'
    );

    $routes->options(
        'payment/upi-details',
        static fn () => service('response')->setStatusCode(204)
    );

    // Customer QR image
    $routes->get(
        'payment/qr-image/(:num)',
        'Api\Store\PaymentController::qrImage/$1'
    );

    $routes->options(
        'payment/qr-image/(:num)',
        static fn () => service('response')->setStatusCode(204)
    );

    // Customer UTR submission
    $routes->post(
        'payment/submit-utr',
        'Api\Store\PaymentController::submitUtr'
    );

    $routes->options(
        'payment/submit-utr',
        static fn () => service('response')->setStatusCode(204)
    );
});



// ==========================================
// PUBLIC STORE NEWSLETTER API
// ==========================================
$routes->group('api', ['filter' => 'cors'], static function ($routes) {

    $routes->post(
        'newsletter/subscribe',
        'NewsletterController::subscribe'
    );

    $routes->options(
        'newsletter/subscribe',
        static fn () => service('response')->setStatusCode(204)
    );

});


// ==========================================
// ELARVYN BOUTIQUE LOCATION API
// ==========================================

$routes->group('api', ['filter' => 'cors'], static function ($routes) {

    $routes->get(
        'boutiques',
        'Api\BoutiqueController::index'
    );

    $routes->options(
        'boutiques',
        static fn () => service('response')->setStatusCode(204)
    );

});

// ==========================================
// ELARVYN APPOINTMENT BOOKING API
// ==========================================

$routes->group('api', ['filter' => 'cors'], static function ($routes) {

    // CREATE APPOINTMENT
    $routes->post(
        'appointments',
        'Api\AppointmentController::create'
    );

    // CORS PREFLIGHT
    $routes->options(
        'appointments',
        static fn () => service('response')->setStatusCode(204)
    );

});

// ==========================================
// ELARVYN STORE ADMIN API (STRICT STORE ISOLATION)
// ==========================================
$routes->group('api/store-admin', ['filter' => 'cors'], static function ($routes) {

    // AUTH & RECOVERY
    $routes->get('csrf', 'Api\StoreAdmin\AuthController::csrf');
    $routes->post('login', 'Api\StoreAdmin\AuthController::login', ['filter' => 'csrf']);
    $routes->get('me', 'Api\StoreAdmin\AuthController::me', ['filter' => 'storeadminauth']);
    $routes->post('logout', 'Api\StoreAdmin\AuthController::logout', ['filter' => ['csrf', 'storeadminauth']]);
    $routes->post('profile/update', 'Api\StoreAdmin\AuthController::updateProfile', ['filter' => ['csrf', 'storeadminauth']]);
    $routes->post('change-password', 'Api\StoreAdmin\AuthController::changePassword', ['filter' => ['csrf', 'storeadminauth']]);
    $routes->get('activity', 'Api\StoreAdmin\AuthController::activity', ['filter' => 'storeadminauth']);

    $routes->post('forgot-user-id', 'Api\StoreAdmin\RecoveryController::forgotUserId', ['filter' => 'csrf']);
    $routes->post('forgot-password', 'Api\StoreAdmin\RecoveryController::forgotPassword', ['filter' => 'csrf']);
    $routes->post('claim-user-id', 'Api\StoreAdmin\RecoveryController::claimUserId', ['filter' => 'csrf']);
    $routes->post('reset-password', 'Api\StoreAdmin\RecoveryController::resetPassword', ['filter' => 'csrf']);

    // DASHBOARD
    $routes->get('dashboard', 'Api\StoreAdmin\DashboardController::index', ['filter' => 'storeadminauth']);

    // CATALOG (PRODUCTS, CATEGORIES, COLLECTIONS)
    $routes->get('products/meta', 'Api\StoreAdmin\ProductController::meta', ['filter' => 'storeadminauth']);
    $routes->get('products', 'Api\StoreAdmin\ProductController::index', ['filter' => 'storeadminauth']);
    $routes->get('products/(:num)', 'Api\StoreAdmin\ProductController::show/$1', ['filter' => 'storeadminauth']);
    $routes->post('products', 'Api\StoreAdmin\ProductController::create', ['filter' => ['csrf', 'storeadminauth']]);
    $routes->put('products/(:num)', 'Api\StoreAdmin\ProductController::update/$1', ['filter' => ['csrf', 'storeadminauth']]);
    $routes->post('products/(:num)', 'Api\StoreAdmin\ProductController::update/$1', ['filter' => ['csrf', 'storeadminauth']]);

    $routes->post('products/(:num)/media/images', 'Api\StoreAdmin\ProductController::uploadImages/$1', ['filter' => ['csrf', 'storeadminauth']]);
    $routes->put('products/(:num)/media/images/(:num)/primary', 'Api\StoreAdmin\ProductController::setPrimaryImage/$1/$2', ['filter' => ['csrf', 'storeadminauth']]);
    $routes->delete('products/(:num)/media/images/(:num)', 'Api\StoreAdmin\ProductController::deleteImage/$1/$2', ['filter' => ['csrf', 'storeadminauth']]);

    $routes->get('categories', 'Api\StoreAdmin\ProductController::categories', ['filter' => 'storeadminauth']);
    $routes->post('categories', 'Api\StoreAdmin\ProductController::createCategory', ['filter' => ['csrf', 'storeadminauth']]);
    $routes->get('collections', 'Api\StoreAdmin\ProductController::collections', ['filter' => 'storeadminauth']);
    $routes->post('collections', 'Api\StoreAdmin\ProductController::createCollection', ['filter' => ['csrf', 'storeadminauth']]);

    // INVENTORY
    $routes->get('inventory', 'Api\StoreAdmin\InventoryController::index', ['filter' => 'storeadminauth']);
    $routes->post('inventory/adjust', 'Api\StoreAdmin\InventoryController::adjust', ['filter' => ['csrf', 'storeadminauth']]);
    $routes->get('inventory/history', 'Api\StoreAdmin\InventoryController::history', ['filter' => 'storeadminauth']);
    $routes->get('inventory/history/(:num)', 'Api\StoreAdmin\InventoryController::history/$1', ['filter' => 'storeadminauth']);

    // ORDERS
    $routes->get('orders', 'Api\StoreAdmin\OrderController::index', ['filter' => 'storeadminauth']);
    $routes->get('orders/(:num)', 'Api\StoreAdmin\OrderController::show/$1', ['filter' => 'storeadminauth']);
    $routes->patch('orders/(:num)/status', 'Api\StoreAdmin\OrderController::updateStatus/$1', ['filter' => ['csrf', 'storeadminauth']]);

    // CUSTOMERS
    $routes->get('customers', 'Api\StoreAdmin\CustomerController::index', ['filter' =>  'storeadminauth']);
    $routes->get('customers/(:num)', 'Api\StoreAdmin\CustomerController::show/$1', ['filter' => 'storeadminauth']);

    // APPOINTMENTS
    $routes->get('appointments', 'Api\StoreAdmin\AppointmentController::index', ['filter' => 'storeadminauth']);
    $routes->get('appointments/(:num)', 'Api\StoreAdmin\AppointmentController::show/$1', ['filter' => 'storeadminauth']);
    $routes->patch('appointments/(:num)/status', 'Api\StoreAdmin\AppointmentController::updateStatus/$1', ['filter' => ['csrf', 'storeadminauth']]);

    // REPORTS
    $routes->get('reports/sales', 'Api\StoreAdmin\ReportController::sales', ['filter' => 'storeadminauth']);
    $routes->get('reports/products', 'Api\StoreAdmin\ReportController::products', ['filter' => 'storeadminauth']);
    $routes->get('reports/inventory', 'Api\StoreAdmin\ReportController::inventory', ['filter' => 'storeadminauth']);
    $routes->get('reports/orders', 'Api\StoreAdmin\ReportController::orders', ['filter' => 'storeadminauth']);

    // CORS PREFLIGHT OPTIONS
    $routes->options('csrf', static fn () => service('response')->setStatusCode(204));
    $routes->options('login', static fn () => service('response')->setStatusCode(204));
    $routes->options('me', static fn () => service('response')->setStatusCode(204));
    $routes->options('logout', static fn () => service('response')->setStatusCode(204));
    $routes->options('profile/update', static fn () => service('response')->setStatusCode(204));
    $routes->options('change-password', static fn () => service('response')->setStatusCode(204));
    $routes->options('activity', static fn () => service('response')->setStatusCode(204));
    $routes->options('forgot-user-id', static fn () => service('response')->setStatusCode(204));
    $routes->options('forgot-password', static fn () => service('response')->setStatusCode(204));
    $routes->options('claim-user-id', static fn () => service('response')->setStatusCode(204));
    $routes->options('reset-password', static fn () => service('response')->setStatusCode(204));
    $routes->options('dashboard', static fn () => service('response')->setStatusCode(204));
    $routes->options('products/meta', static fn () => service('response')->setStatusCode(204));
    $routes->options('products', static fn () => service('response')->setStatusCode(204));
    $routes->options('products/(:num)', static fn () => service('response')->setStatusCode(204));
    $routes->options('products/(:num)/media/images', static fn () => service('response')->setStatusCode(204));
    $routes->options('products/(:num)/media/images/(:num)/primary', static fn () => service('response')->setStatusCode(204));
    $routes->options('products/(:num)/media/images/(:num)', static fn () => service('response')->setStatusCode(204));
    $routes->options('categories', static fn () => service('response')->setStatusCode(204));
    $routes->options('collections', static fn () => service('response')->setStatusCode(204));
    $routes->options('inventory', static fn () => service('response')->setStatusCode(204));
    $routes->options('inventory/adjust', static fn () => service('response')->setStatusCode(204));
    $routes->options('inventory/history', static fn () => service('response')->setStatusCode(204));
    $routes->options('inventory/history/(:num)', static fn () => service('response')->setStatusCode(204));
    $routes->options('orders', static fn () => service('response')->setStatusCode(204));
    $routes->options('orders/(:num)', static fn () => service('response')->setStatusCode(204));
    $routes->options('orders/(:num)/status', static fn () => service('response')->setStatusCode(204));
    $routes->options('customers', static fn () => service('response')->setStatusCode(204));
    $routes->options('customers/(:num)', static fn () => service('response')->setStatusCode(204));
    $routes->options('appointments', static fn () => service('response')->setStatusCode(204));
    $routes->options('appointments/(:num)', static fn () => service('response')->setStatusCode(204));
    $routes->options('appointments/(:num)/status', static fn () => service('response')->setStatusCode(204));
    $routes->options('reports/sales', static fn () => service('response')->setStatusCode(204));
    $routes->options('reports/products', static fn () => service('response')->setStatusCode(204));
    $routes->options('reports/inventory', static fn () => service('response')->setStatusCode(204));
    $routes->options('reports/orders', static fn () => service('response')->setStatusCode(204));
});