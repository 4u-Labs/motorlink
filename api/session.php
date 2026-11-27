<?php
declare(strict_types=1);
require_once __DIR__ . '/bootstrap.php';

motor_endpoint(function (): never {
    $method = motor_method(['GET', 'POST']);
    motor_session();
    if ($method === 'POST') {
        motor_csrf();
        $body = motor_body();
        if (($body['action'] ?? '') === 'google') {
            // Limit attempts per browser session; upstream handles provider-level rate limiting.
            $attempts = $_SESSION['login_attempts'] ?? [];
            $attempts = array_values(array_filter($attempts, fn($at) => $at > time() - 300));
            if (count($attempts) >= 8) throw new MotorError('TOO_MANY_ATTEMPTS', 429);
            $attempts[] = time();
            $_SESSION['login_attempts'] = $attempts;
            if (!is_string($body['accessToken'] ?? null)) throw new MotorError('GOOGLE_TOKEN_REQUIRED', 400);
            $identity = motor_google_identity($body['accessToken']);
            session_regenerate_id(true);
            $_SESSION['identity'] = $identity;
            $_SESSION['csrf'] = bin2hex(random_bytes(32));
            unset($_SESSION['login_attempts']);
        } elseif (($body['action'] ?? '') === 'logout') {
            $_SESSION = ['csrf' => bin2hex(random_bytes(32))];
            session_regenerate_id(true);
        } else throw new MotorError('INVALID_ACTION');
    }
    $identity = $_SESSION['identity'] ?? null;
    $response = ['authenticated' => is_array($identity), 'csrf' => $_SESSION['csrf'], 'hubAvailable' => true];
    if (is_array($identity)) $response['user'] = ['name' => $identity['name'], 'email' => $identity['email']];
    motor_json($response);
});
