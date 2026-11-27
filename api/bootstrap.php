<?php
declare(strict_types=1);

const MOTOR_GOOGLE_CLIENT_ID = '569266864432-pd09jbb5no9ekdhdr018fj643nopp817.apps.googleusercontent.com';
const MOTOR_MAX_STATE_BYTES = 6291456;
const MOTOR_MAX_BODY_BYTES = 8388608;
const MOTOR_SESSION_LIFETIME = 28800;

final class MotorError extends RuntimeException
{
    public function __construct(public string $errorCode, public int $status = 400) { parent::__construct($errorCode); }
}

function motor_json(array $body, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store, private');
    header('X-Content-Type-Options: nosniff');
    header('Referrer-Policy: same-origin');
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
    exit;
}

function motor_endpoint(callable $handler): never
{
    try { $handler(); }
    catch (MotorError $e) { motor_json(['error' => $e->errorCode], $e->status); }
    catch (Throwable $e) {
        // Never return paths, identities, OAuth responses, SQL or credentials to a caller.
        error_log('MotorLink API failure: ' . get_class($e));
        motor_json(['error' => 'SERVER_ERROR'], 500);
    }
    motor_json(['error' => 'SERVER_ERROR'], 500);
}

function motor_method(array $allowed): string
{
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    if (!in_array($method, $allowed, true)) {
        header('Allow: ' . implode(', ', $allowed));
        throw new MotorError('METHOD_NOT_ALLOWED', 405);
    }
    return $method;
}

function motor_body(): array
{
    if (!preg_match('~^application/json(?:\s*;|$)~i', $_SERVER['CONTENT_TYPE'] ?? '')) {
        throw new MotorError('JSON_REQUIRED', 415);
    }
    if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0) > MOTOR_MAX_BODY_BYTES) throw new MotorError('BODY_TOO_LARGE', 413);
    $raw = file_get_contents('php://input', false, null, 0, MOTOR_MAX_BODY_BYTES + 1);
    if ($raw === false || strlen($raw) > MOTOR_MAX_BODY_BYTES) throw new MotorError('BODY_TOO_LARGE', 413);
    try { $body = json_decode($raw, true, 64, JSON_THROW_ON_ERROR); }
    catch (JsonException $e) { throw new MotorError('INVALID_JSON'); }
    if (!is_array($body) || array_is_list($body)) throw new MotorError('INVALID_JSON');
    return $body;
}

function motor_session(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) return;
    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');
    ini_set('session.use_trans_sid', '0');
    ini_set('session.gc_maxlifetime', (string)MOTOR_SESSION_LIFETIME);
    session_name('motorlink_session');
    $secure = motor_https();
    session_set_cookie_params(['lifetime' => 0, 'path' => '/app/motor/', 'secure' => $secure, 'httponly' => true, 'samesite' => 'Strict']);
    // Local preview may be mounted at /. Scope stays restricted to its actual entry path.
    $script = $_SERVER['SCRIPT_NAME'] ?? '';
    if (str_starts_with($script, '/api/')) session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'secure' => $secure, 'httponly' => true, 'samesite' => 'Strict']);
    if (!session_start()) throw new MotorError('SESSION_UNAVAILABLE', 503);
    if (!isset($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(32));
    if (isset($_SESSION['identity']) && (($_SESSION['identity']['expires'] ?? 0) < time())) unset($_SESSION['identity']);
}

function motor_https(): bool
{
    // The canonical site is HTTPS even if a trusted local reverse proxy terminates TLS.
    // Do not trust arbitrary X-Forwarded-Proto supplied by a caller.
    $host = strtolower($_SERVER['HTTP_HOST'] ?? '');
    return in_array($host, ['4u.ia.br','www.4u.ia.br','4u.ia.br:443','www.4u.ia.br:443'], true)
        || (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (int)($_SERVER['SERVER_PORT'] ?? 0) === 443;
}

function motor_csrf(): void
{
    motor_session();
    $given = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    if (!is_string($given) || !hash_equals($_SESSION['csrf'], $given)) throw new MotorError('CSRF_FAILED', 403);
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($origin !== '') {
        $secure = motor_https();
        $expected = ($secure ? 'https://' : 'http://') . ($_SERVER['HTTP_HOST'] ?? '');
        if (!hash_equals($expected, $origin)) throw new MotorError('ORIGIN_DENIED', 403);
    }
    if (isset($_SERVER['HTTP_SEC_FETCH_SITE']) && $_SERVER['HTTP_SEC_FETCH_SITE'] === 'cross-site') throw new MotorError('ORIGIN_DENIED', 403);
}

function motor_identity(): array
{
    motor_session();
    $identity = $_SESSION['identity'] ?? null;
    if (!is_array($identity) || empty($identity['owner'])) throw new MotorError('AUTH_REQUIRED', 401);
    return $identity;
}

function motor_hub_url(): string
{
    $url = getenv('MOTOR_HUB_AUTH_URL') ?: 'https://4u.ia.br/app/office/keepai/api/auth.php';
    $parts = parse_url($url);
    if (!$parts || ($parts['scheme'] ?? '') !== 'https' || ($parts['host'] ?? '') !== '4u.ia.br' || isset($parts['user']) || isset($parts['pass']) || isset($parts['port']) || isset($parts['query']) || isset($parts['fragment']) || !preg_match('~^/app/[a-zA-Z0-9/_-]+/auth\.php$~', $parts['path'] ?? '')) {
        throw new MotorError('AUTH_CONFIGURATION', 503);
    }
    return $url;
}

function motor_http(string $url, ?array $body = null, ?string $bearer = null): array
{
    if (!function_exists('curl_init')) throw new MotorError('AUTH_UNAVAILABLE', 503);
    $ch = curl_init($url);
    $headers = ['Accept: application/json'];
    if ($bearer !== null) $headers[] = 'Authorization: Bearer ' . $bearer;
    $options = [CURLOPT_RETURNTRANSFER => true, CURLOPT_CONNECTTIMEOUT => 5, CURLOPT_TIMEOUT => 12, CURLOPT_SSL_VERIFYPEER => true, CURLOPT_SSL_VERIFYHOST => 2, CURLOPT_FOLLOWLOCATION => false, CURLOPT_PROTOCOLS => CURLPROTO_HTTPS, CURLOPT_HTTPHEADER => $headers];
    if ($body !== null) {
        $options[CURLOPT_POST] = true;
        $options[CURLOPT_POSTFIELDS] = json_encode($body, JSON_THROW_ON_ERROR);
        $options[CURLOPT_HTTPHEADER][] = 'Content-Type: application/json';
    }
    curl_setopt_array($ch, $options);
    $result = curl_exec($ch);
    $status = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    if (!is_string($result)) throw new MotorError('AUTH_UNAVAILABLE', 503);
    if (strlen($result) > 1048576) throw new MotorError('AUTH_UNAVAILABLE', 503);
    $decoded = json_decode($result, true);
    if ($status >= 500) throw new MotorError('AUTH_UNAVAILABLE', 503);
    if ($status !== 200 || !is_array($decoded)) throw new MotorError('GOOGLE_TOKEN_INVALID', 401);
    return $decoded;
}

function motor_google_identity(string $token): array
{
    if (strlen($token) < 20 || strlen($token) > 4096 || preg_match('/[\x00-\x20\x7f]/', $token)) throw new MotorError('GOOGLE_TOKEN_INVALID', 401);
    $info = motor_http('https://oauth2.googleapis.com/tokeninfo?access_token=' . rawurlencode($token));
    if (($info['aud'] ?? '') !== MOTOR_GOOGLE_CLIENT_ID || (int)($info['expires_in'] ?? 0) <= 0) throw new MotorError('GOOGLE_TOKEN_INVALID', 401);
    $profile = motor_http('https://www.googleapis.com/oauth2/v3/userinfo', null, $token);
    $email = strtolower(trim((string)($profile['email'] ?? '')));
    if (($profile['email_verified'] ?? false) !== true || !filter_var($email, FILTER_VALIDATE_EMAIL) || empty($profile['sub'])) throw new MotorError('GOOGLE_TOKEN_INVALID', 401);
    if (isset($info['sub']) && $info['sub'] !== $profile['sub']) throw new MotorError('GOOGLE_TOKEN_INVALID', 401);
    if (isset($info['email']) && strtolower($info['email']) !== $email) throw new MotorError('GOOGLE_TOKEN_INVALID', 401);
    // Send the verified token to the existing central identity hub. No separate user or credit records.
    $hub = motor_http(motor_hub_url() . '?action=google', ['access_token' => $token]);
    $user = $hub['user'] ?? null;
    $centralId = is_array($user) ? ($user['id'] ?? null) : null;
    if (($hub['success'] ?? false) !== true || !is_array($user) || (!is_int($centralId) && !is_string($centralId)) || !preg_match('/^[1-9][0-9]{0,18}$/D', (string)$centralId) || strtolower((string)($user['email'] ?? '')) !== $email) throw new MotorError('HUB_IDENTITY_MISMATCH', 401);
    return ['owner' => hash('sha256', 'keepai:' . (string)$user['id']), 'name' => substr((string)($profile['name'] ?? $email), 0, 200), 'email' => $email, 'expires' => time() + MOTOR_SESSION_LIFETIME];
}
