<?php
declare(strict_types=1);
require_once __DIR__ . '/bootstrap.php';

const MOTOR_ORDER_STATUSES = ['received','diagnosis','approval','repair','ready','delivered','cancelled'];

function motor_fail(string $code = 'INVALID_STATE'): never { throw new MotorError($code, 422); }
function motor_fields(array $value, array $allowed): void
{
    foreach (array_keys($value) as $key) if (!is_string($key) || !in_array($key, $allowed, true)) motor_fail();
}
function motor_text(mixed $value, int $max = 200, bool $required = false): void
{
    if (!is_string($value) || preg_match('/[\x00-\x08\x0b\x0c\x0e-\x1f]/', $value) || ($required && trim($value) === '')) motor_fail();
    // Match JS String.length/HTML maxlength (UTF-16 units), not UTF-8 bytes.
    $characters = preg_match_all('/./us', $value);
    $surrogates = preg_match_all('/[\x{10000}-\x{10FFFF}]/u', $value);
    if ($characters === false || $surrogates === false || $characters + $surrogates > $max) motor_fail();
}
function motor_optional_text(array $row, array $fields, int $max = 200): void
{
    foreach ($fields as $field) if (array_key_exists($field, $row)) motor_text($row[$field], $max);
}
function motor_number(mixed $value, float $min = 0, float $max = 100000000, bool $integer = false): void
{
    if ((!is_int($value) && !is_float($value)) || !is_finite((float)$value) || $value < $min || $value > $max || ($integer && !is_int($value))) motor_fail();
}
function motor_enum(mixed $value, array $allowed): void { if (!is_string($value) || !in_array($value, $allowed, true)) motor_fail(); }
function motor_id(mixed $value): void { if (!is_string($value) || !preg_match('/^[a-zA-Z0-9_-]{1,80}$/D', $value)) motor_fail(); }
function motor_list(mixed $value, int $max): void { if (!is_array($value) || !array_is_list($value) || count($value) > $max) motor_fail(); }
function motor_date(mixed $value, bool $empty = true, bool $timestamp = false): void
{
    if (!is_string($value) || strlen($value) > 40) motor_fail();
    if ($empty && $value === '') return;
    if ($timestamp) {
        if (!preg_match('/^(\d{4})-(\d{2})-(\d{2})T([01]\d|2[0-3]):([0-5]\d):([0-5]\d)(?:\.\d{1,3})?Z$/D', $value, $match)) motor_fail();
        if (!checkdate((int)$match[2], (int)$match[3], (int)$match[1])) motor_fail();
    } else {
        if (!preg_match('/^(\d{4})-(\d{2})-(\d{2})$/D', $value, $match) || !checkdate((int)$match[2], (int)$match[3], (int)$match[1])) motor_fail();
    }
}
function motor_map(array $rows, int $max): array
{
    motor_list($rows, $max);
    $map = [];
    foreach ($rows as $row) {
        if (!is_array($row) || array_is_list($row)) motor_fail();
        motor_id($row['id'] ?? null);
        if (isset($map[$row['id']])) motor_fail('DUPLICATE_ID');
        $map[$row['id']] = $row;
    }
    return $map;
}
function motor_ref(mixed $id, array $map): array
{
    motor_id($id);
    if (!isset($map[$id])) motor_fail('INVALID_REFERENCE');
    return $map[$id];
}

function motor_validate_state(mixed $state): array
{
    if (!is_array($state) || array_is_list($state)) motor_fail();
    motor_fields($state, ['schema','settings','customers','vehicles','parts','orders','payments','appointments']);
    if (($state['schema'] ?? null) !== 1) motor_fail('UNSUPPORTED_SCHEMA');
    foreach (['settings','customers','vehicles','parts','orders','payments','appointments'] as $key) if (!is_array($state[$key] ?? null)) motor_fail();
    try { $encoded = json_encode($state, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); }
    catch (JsonException $e) { motor_fail(); }
    if (strlen($encoded) > MOTOR_MAX_STATE_BYTES) throw new MotorError('STATE_TOO_LARGE', 413);

    $settings = $state['settings'];
    motor_fields($settings, ['name','phone','email','address','currency','technicians']);
    motor_text($settings['name'] ?? null, 200);
    motor_optional_text($settings, ['phone','email']);
    motor_optional_text($settings, ['address'], 1000);
    motor_enum($settings['currency'] ?? null, ['BRL']);
    motor_list($settings['technicians'] ?? null, 100);
    foreach ($settings['technicians'] as $name) motor_text($name, 120, true);

    $customers = motor_map($state['customers'], 10000);
    foreach ($customers as $row) {
        motor_fields($row, ['id','name','phone','email','document','notes']);
        motor_text($row['name'] ?? null, 200, true);
        motor_optional_text($row, ['phone','email','document']);
        motor_optional_text($row, ['notes'], 6000);
    }
    $vehicles = motor_map($state['vehicles'], 20000);
    foreach ($vehicles as $row) {
        motor_fields($row, ['id','customerId','type','powertrain','brand','model','year','plate','serial','mileage','battery','notes']);
        motor_ref($row['customerId'] ?? null, $customers);
        motor_enum($row['type'] ?? null, ['car','motorcycle','bicycle','scooter','other']);
        motor_enum($row['powertrain'] ?? null, ['combustion','electric','hybrid','human']);
        motor_text($row['model'] ?? null, 200, true);
        motor_optional_text($row, ['brand','plate','serial']);
        if (array_key_exists('year', $row)) {
            if (is_string($row['year']) && preg_match('/^\d{4}$|^$/D', $row['year'])) { /* form year text */ }
            else motor_number($row['year'], 0, 2100, true);
        }
        if (array_key_exists('mileage', $row)) motor_number($row['mileage'], 0, 1000000000);
        motor_optional_text($row, ['notes'], 6000);
        if (array_key_exists('battery', $row)) {
            if (!is_array($row['battery'])) motor_fail();
            motor_fields($row['battery'], ['serial','voltage','capacity','health']);
            motor_optional_text($row['battery'], ['serial']);
            foreach (['voltage','capacity','health'] as $field) {
                if (!array_key_exists($field, $row['battery'])) continue;
                $value = $row['battery'][$field];
                // Empty readings mean not measured. Numeric readings remain bounded, never inferred.
                if ($value === '' || $value === null) continue;
                if (is_string($value) && preg_match('/^\d+(?:[.,]\d+)?$/D', $value)) $value = (float)str_replace(',', '.', $value);
                motor_number($value, 0, $field === 'health' ? 100 : 100000);
            }
        }
    }
    $parts = motor_map($state['parts'], 20000);
    $stock = [];
    foreach ($parts as $row) {
        motor_fields($row, ['id','sku','name','supplier','stock','min','cost','price']);
        motor_text($row['name'] ?? null, 200, true);
        motor_optional_text($row, ['sku','supplier']);
        motor_number($row['stock'] ?? null, 0, 100000000);
        motor_number($row['min'] ?? 0, 0, 100000000);
        motor_number($row['cost'] ?? 0, 0, 10000000000, true);
        motor_number($row['price'] ?? null, 0, 10000000000, true);
        $stock[$row['id']] = (float)$row['stock'];
    }
    $orders = motor_map($state['orders'], 20000);
    $totals = [];
    $numbers = [];
    foreach ($orders as $row) {
        motor_fields($row, ['id','number','customerId','vehicleId','status','priority','technician','createdAt','dueDate','symptoms','notes','mileage','discount','items','inspection','history','approval','approvedAt','attachments']);
        motor_number($row['number'] ?? null, 1, 1000000000, true);
        if (isset($numbers[$row['number']])) motor_fail('DUPLICATE_ORDER_NUMBER');
        $numbers[$row['number']] = true;
        motor_ref($row['customerId'] ?? null, $customers);
        $vehicle = motor_ref($row['vehicleId'] ?? null, $vehicles);
        if ($vehicle['customerId'] !== $row['customerId']) motor_fail('VEHICLE_CUSTOMER_MISMATCH');
        motor_enum($row['status'] ?? null, MOTOR_ORDER_STATUSES);
        motor_enum($row['priority'] ?? 'normal', ['normal','high']);
        motor_optional_text($row, ['technician']);
        motor_optional_text($row, ['symptoms','notes'], 12000);
        motor_date($row['createdAt'] ?? null, false, true);
        if (isset($row['dueDate'])) motor_date($row['dueDate']);
        if (isset($row['mileage'])) motor_number($row['mileage'], 0, 1000000000);
        motor_enum($row['approval'] ?? 'pending', ['pending','approved','declined']);
        if (in_array($row['status'], ['repair','ready','delivered'], true) && ($row['approval'] ?? '') !== 'approved') motor_fail('APPROVAL_REQUIRED');
        if (!empty($row['approvedAt'])) motor_date($row['approvedAt'], false, true);
        $items = motor_map($row['items'] ?? [], 200);
        if (in_array($row['status'], ['repair','ready','delivered'], true) && $items === []) motor_fail();
        $sum = 0;
        foreach ($items as $item) {
            motor_fields($item, ['id','kind','partId','name','qty','price']);
            motor_enum($item['kind'] ?? null, ['part','labor']);
            motor_text($item['name'] ?? null, 200, true);
            motor_number($item['qty'] ?? null, 0.001, 1000000);
            if (abs($item['qty'] * 1000 - round($item['qty'] * 1000)) > 0.00001) motor_fail();
            motor_number($item['price'] ?? null, 0, 10000000000, true);
            $line = floor((round($item['qty'] * 1000) * $item['price'] + 500) / 1000);
            if ($line > 1000000000000) motor_fail();
            $sum += (int)$line;
            if ($sum > 1000000000000) motor_fail();
            if (!empty($item['partId'])) {
                if ($item['kind'] !== 'part') motor_fail('INVALID_REFERENCE');
                motor_ref($item['partId'], $parts);
                if (in_array($row['status'], ['repair','ready','delivered'], true)) $stock[$item['partId']] -= $item['qty'];
            } elseif (isset($item['partId']) && $item['partId'] !== '' && $item['partId'] !== null) motor_fail();
        }
        $discount = $row['discount'] ?? 0;
        motor_number($discount, 0, (float)$sum, true);
        $totals[$row['id']] = $sum - $discount;
        $inspection = motor_map($row['inspection'] ?? [], 100);
        foreach ($inspection as $item) {
            motor_fields($item, ['id','label','result','note']);
            motor_text($item['label'] ?? null, 200, true);
            motor_enum($item['result'] ?? null, ['pending','ok','attention','urgent']);
            motor_optional_text($item, ['note'], 2000);
        }
        motor_list($row['history'] ?? [], 1000);
        foreach ($row['history'] ?? [] as $item) {
            if (!is_array($item)) motor_fail();
            motor_fields($item, ['at','status','note']);
            motor_date($item['at'] ?? null, false, true);
            motor_enum($item['status'] ?? null, MOTOR_ORDER_STATUSES);
            motor_optional_text($item, ['note'], 2000);
        }
        $attachments = motor_map($row['attachments'] ?? [], 5);
        foreach ($attachments as $file) {
            motor_fields($file, ['id','name','data','at']);
            motor_text($file['name'] ?? null, 200, true);
            if (isset($file['at'])) motor_date($file['at'], false, true);
            $data = $file['data'] ?? null;
            if (!is_string($data) || strlen($data) > 1024100 || !preg_match('~^data:(image/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$~D', $data, $matches)) motor_fail('INVALID_IMAGE');
            $bytes = base64_decode($matches[2], true);
            if ($bytes === false || strlen($bytes) > 768000) motor_fail('INVALID_IMAGE');
            $image = @getimagesizefromstring($bytes);
            if (!$image || ($image['mime'] ?? '') !== $matches[1] || $image[0] > 8192 || $image[1] > 8192 || $image[0] * $image[1] > 25000000) motor_fail('INVALID_IMAGE');
        }
    }
    foreach ($stock as $quantity) if ($quantity < -0.000001) motor_fail('INSUFFICIENT_STOCK');
    $payments = motor_map($state['payments'], 50000);
    $paid = [];
    foreach ($payments as $row) {
        motor_fields($row, ['id','orderId','amount','method','date','note']);
        $order = motor_ref($row['orderId'] ?? null, $orders);
        if ($order['status'] === 'cancelled') motor_fail('PAYMENT_ON_CANCELLED_ORDER');
        motor_number($row['amount'] ?? null, 1, 1000000000000, true);
        motor_enum($row['method'] ?? null, ['pix','cash','card','transfer','other']);
        motor_date($row['date'] ?? null, false);
        motor_optional_text($row, ['note'], 2000);
        $paid[$row['orderId']] = ($paid[$row['orderId']] ?? 0) + $row['amount'];
        if ($paid[$row['orderId']] > $totals[$row['orderId']]) motor_fail('PAYMENT_EXCEEDS_TOTAL');
    }
    $appointments = motor_map($state['appointments'], 20000);
    foreach ($appointments as $row) {
        motor_fields($row, ['id','customerId','vehicleId','date','time','service','technician','status']);
        motor_ref($row['customerId'] ?? null, $customers);
        $vehicle = motor_ref($row['vehicleId'] ?? null, $vehicles);
        if ($vehicle['customerId'] !== $row['customerId']) motor_fail('VEHICLE_CUSTOMER_MISMATCH');
        motor_date($row['date'] ?? null, false);
        if (!is_string($row['time'] ?? null) || !preg_match('/^(?:[01]\d|2[0-3]):[0-5]\d$/D', $row['time'])) motor_fail();
        motor_text($row['service'] ?? null, 500, true);
        motor_optional_text($row, ['technician']);
        motor_enum($row['status'] ?? null, ['scheduled','done','cancelled']);
    }
    return $state;
}
