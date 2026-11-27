<?php
declare(strict_types=1);
// Development router only. Run: php -S 127.0.0.1:8086 -t . router.php
$path = rawurldecode(parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/');
if (str_contains($path, "\0") || preg_match('~(?:^|/)(?:\.[^/]*|tests|router\.php)(?:/|$)~', $path) || preg_match('~\.(?:db|sqlite|sqlite3|log|env|bak|sql|md)(?:$|/)~i', $path)) {
    http_response_code(404);
    exit;
}
$allowed = ['/api/session.php', '/api/workspace.php'];
if (str_starts_with($path, '/api/') && !in_array($path, $allowed, true)) {
    http_response_code(404);
    exit;
}
if (is_file(__DIR__ . $path) || $path === '/') return false;
http_response_code(404);
echo 'Not found';
