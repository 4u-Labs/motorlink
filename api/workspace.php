<?php
declare(strict_types=1);
require_once __DIR__ . '/storage.php';

motor_endpoint(function (): never {
    $method = motor_method(['GET','PUT']);
    $identity = motor_identity();
    if ($method === 'PUT') motor_csrf();
    // Release the PHP session lock during database operations, preserving the verified identity.
    session_write_close();
    if ($method === 'GET') motor_json(motor_load(motor_database(), $identity['owner']));
    $body = motor_body();
    if (array_diff(array_keys($body), ['state','version'])) throw new MotorError('INVALID_JSON', 422);
    $revision = motor_save(motor_database(), $identity['owner'], $body['state'] ?? null, $body['version'] ?? null);
    motor_json(['version' => $revision]);
});
