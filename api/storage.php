<?php
declare(strict_types=1);
require_once __DIR__ . '/validation.php';

function motor_canonical_path(string $path): string
{
    $real = realpath($path);
    if ($real !== false) return rtrim($real, DIRECTORY_SEPARATOR);
    $parent = dirname($path);
    if ($parent === $path) throw new MotorError('STORAGE_CONFIGURATION', 503);
    return motor_canonical_path($parent) . DIRECTORY_SEPARATOR . basename($path);
}

function motor_storage_directory(): string
{
    $dir = getenv('MOTOR_DATA_DIR') ?: '/home/fabiano/private/motor';
    if (!str_starts_with($dir, '/') || str_contains($dir, "\0") || preg_match('~(?:^|/)\.\.?(?:/|$)~', $dir)) throw new MotorError('STORAGE_CONFIGURATION', 503);
    $canonical = motor_canonical_path($dir);
    $forbidden = [dirname(__DIR__, 3), $_SERVER['DOCUMENT_ROOT'] ?? ''];
    foreach ($forbidden as $root) {
        if ($root === '') continue;
        $root = motor_canonical_path($root);
        if ($canonical === $root || str_starts_with($canonical . '/', $root . '/')) throw new MotorError('STORAGE_MUST_BE_PRIVATE', 503);
    }
    return $canonical;
}

function motor_database(): PDO
{
    $dir = motor_storage_directory();
    umask(0077);
    if (!is_dir($dir) && !mkdir($dir, 0700, true) && !is_dir($dir)) throw new MotorError('STORAGE_UNAVAILABLE', 503);
    // Do not chmod an arbitrary pre-existing directory supplied by a misconfigured environment.
    clearstatcache(true, $dir);
    if ((fileperms($dir) & 0777) !== 0700) throw new MotorError('STORAGE_PERMISSIONS', 503);
    if (function_exists('posix_geteuid') && fileowner($dir) !== posix_geteuid()) throw new MotorError('STORAGE_PERMISSIONS', 503);
    $file = $dir . '/motor.sqlite';
    if (is_link($file)) throw new MotorError('STORAGE_CONFIGURATION', 503);
    $db = new PDO('sqlite:' . $file, null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
    chmod($file, 0600);
    $db->exec('PRAGMA busy_timeout=5000');
    $db->exec('PRAGMA journal_mode=WAL');
    $db->exec('PRAGMA foreign_keys=ON');
    $db->exec('CREATE TABLE IF NOT EXISTS workspaces (owner TEXT PRIMARY KEY, revision INTEGER NOT NULL, state TEXT NOT NULL, updated_at TEXT NOT NULL)');
    $db->exec('CREATE TABLE IF NOT EXISTS audit_versions (owner TEXT NOT NULL, revision INTEGER NOT NULL, checksum TEXT NOT NULL, at TEXT NOT NULL, PRIMARY KEY(owner, revision))');
    return $db;
}

function motor_owner(string $owner): void
{
    if (!preg_match('/^[a-f0-9]{64}$/D', $owner)) throw new MotorError('AUTH_REQUIRED', 401);
}

function motor_load(PDO $db, string $owner): array
{
    motor_owner($owner);
    $q = $db->prepare('SELECT revision, state FROM workspaces WHERE owner = ?');
    $q->execute([$owner]);
    $row = $q->fetch();
    if (!$row) return ['state' => null, 'version' => 0];
    return ['state' => json_decode($row['state'], true, 64, JSON_THROW_ON_ERROR), 'version' => (int)$row['revision']];
}

function motor_save(PDO $db, string $owner, mixed $state, mixed $expectedVersion): int
{
    motor_owner($owner);
    if (!is_int($expectedVersion) || $expectedVersion < 0) throw new MotorError('INVALID_VERSION', 422);
    motor_validate_state($state);
    $encoded = json_encode($state, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
    // A write lock covers comparison plus update; concurrent tabs cannot silently overwrite a revision.
    $db->exec('BEGIN IMMEDIATE');
    try {
        $q = $db->prepare('SELECT revision FROM workspaces WHERE owner = ?');
        $q->execute([$owner]);
        $revision = $q->fetchColumn();
        $current = $revision === false ? 0 : (int)$revision;
        if ($current !== $expectedVersion) throw new MotorError('VERSION_CONFLICT', 409);
        $next = $current + 1;
        $now = gmdate('Y-m-d\TH:i:s\Z');
        $q = $db->prepare('INSERT INTO workspaces(owner, revision, state, updated_at) VALUES(?,?,?,?) ON CONFLICT(owner) DO UPDATE SET revision=excluded.revision, state=excluded.state, updated_at=excluded.updated_at');
        $q->execute([$owner, $next, $encoded, $now]);
        $q = $db->prepare('INSERT INTO audit_versions(owner,revision,checksum,at) VALUES(?,?,?,?)');
        $q->execute([$owner, $next, hash('sha256', $encoded), $now]);
        // Audit keeps integrity metadata, never duplicate customer records or credentials.
        $q = $db->prepare('DELETE FROM audit_versions WHERE owner = ? AND revision <= ?');
        $q->execute([$owner, max(0, $next - 100)]);
        $db->exec('COMMIT');
        return $next;
    } catch (Throwable $e) {
        $db->exec('ROLLBACK');
        throw $e;
    }
}
