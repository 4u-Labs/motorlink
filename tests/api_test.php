<?php
declare(strict_types=1);
require_once __DIR__ . '/../api/storage.php';

$passed = 0;
function check(bool $condition, string $label): void {
    global $passed;
    if (!$condition) throw new RuntimeException('FAILED: ' . $label);
    $passed++;
    echo "✓ $label\n";
}
function fails(callable $fn, string $code, string $label): void {
    try { $fn(); }
    catch (MotorError $e) { check($e->errorCode === $code, $label . ' (' . $e->errorCode . ')'); return; }
    throw new RuntimeException('FAILED: expected ' . $code . ': ' . $label);
}
function fixture(): array {
    return ['schema'=>1,'settings'=>['name'=>'Workshop','phone'=>'','email'=>'','address'=>'','currency'=>'BRL','technicians'=>['Pat']],
        'customers'=>[['id'=>'customer-1','name'=>'Customer','phone'=>'','email'=>'','document'=>'','notes'=>'']],
        'vehicles'=>[['id'=>'vehicle-1','customerId'=>'customer-1','type'=>'bicycle','powertrain'=>'electric','brand'=>'Example','model'=>'E-bike','year'=>2026,'plate'=>'','serial'=>'FRAME-1','mileage'=>100,'battery'=>['serial'=>'BAT-1','voltage'=>48,'capacity'=>15,'health'=>93],'notes'=>'']],
        'parts'=>[['id'=>'part-1','sku'=>'P001','name'=>'Brake pad','supplier'=>'Example','stock'=>10,'min'=>2,'cost'=>1500,'price'=>2500]],
        'orders'=>[['id'=>'order-1','number'=>1,'customerId'=>'customer-1','vehicleId'=>'vehicle-1','status'=>'repair','priority'=>'normal','technician'=>'Pat','createdAt'=>'2026-11-26T12:00:00.000Z','dueDate'=>'2026-11-27','symptoms'=>'Brakes','notes'=>'','mileage'=>100,'discount'=>0,'items'=>[['id'=>'item-1','kind'=>'part','partId'=>'part-1','name'=>'Brake pad','qty'=>2,'price'=>2500],['id'=>'item-2','kind'=>'labor','partId'=>'','name'=>'Replacement','qty'=>1.5,'price'=>4000]],'inspection'=>[['id'=>'check-1','label'=>'Brakes','result'=>'attention','note'=>'Worn pads']],'history'=>[['at'=>'2026-11-26T12:00:00.000Z','status'=>'repair','note'=>'Approved']],'approval'=>'approved','approvedAt'=>'2026-11-26T12:00:00.000Z','attachments'=>[]]],
        'payments'=>[['id'=>'payment-1','orderId'=>'order-1','amount'=>1000,'method'=>'pix','date'=>'2026-11-26','note'=>'Deposit']],
        'appointments'=>[['id'=>'appointment-1','customerId'=>'customer-1','vehicleId'=>'vehicle-1','date'=>'2026-11-27','time'=>'09:00','service'=>'Inspection','technician'=>'Pat','status'=>'scheduled']]];
}
function changed(string $collection, string $field, mixed $value): array { $s=fixture(); $s[$collection][0][$field]=$value; return $s; }
function http_checks(string $tmp): void {
    $socket=stream_socket_server('tcp://127.0.0.1:0',$errno,$error);
    if (!$socket) throw new RuntimeException('Cannot allocate isolated HTTP test port');
    $address=stream_socket_get_name($socket,false);
    fclose($socket);
    $root=dirname(__DIR__);
    $sessionDir=$tmp . '/sessions'; mkdir($sessionDir,0700,true);
    $log=$tmp . '/http.log';
    $process=proc_open([PHP_BINARY,'-d','session.save_path='.$sessionDir,'-S',$address,'-t',$root,$root.'/router.php'], [0=>['pipe','r'],1=>['file',$log,'a'],2=>['file',$log,'a']],$pipes,$root);
    if (!is_resource($process)) throw new RuntimeException('Cannot launch isolated HTTP tests');
    fclose($pipes[0]);
    $cookie=$tmp.'/cookie.txt';
    $request=function(string $path,string $method='GET',?array $body=null,array $headers=[]) use($address,$cookie):array {
        $ch=curl_init('http://'.$address.$path);
        $headers[]='Accept: application/json';
        $options=[CURLOPT_RETURNTRANSFER=>true,CURLOPT_HEADER=>true,CURLOPT_CONNECTTIMEOUT_MS=>100,CURLOPT_TIMEOUT=>3,CURLOPT_CUSTOMREQUEST=>$method,CURLOPT_COOKIEJAR=>$cookie,CURLOPT_COOKIEFILE=>$cookie,CURLOPT_HTTPHEADER=>$headers];
        if ($body!==null) { $options[CURLOPT_POSTFIELDS]=json_encode($body); $options[CURLOPT_HTTPHEADER][]='Content-Type: application/json'; }
        curl_setopt_array($ch,$options);
        $raw=curl_exec($ch); $status=(int)curl_getinfo($ch,CURLINFO_HTTP_CODE); $headerSize=(int)curl_getinfo($ch,CURLINFO_HEADER_SIZE); curl_close($ch);
        return [$status,is_string($raw)?json_decode(substr($raw,$headerSize),true):null,is_string($raw)?substr($raw,0,$headerSize):''];
    };
    try {
        for($i=0;$i<30;$i++){ $result=$request('/api/session.php'); if($result[0]!==0)break; usleep(50000); }
        [$status,$session,$headers]=$result;
        check($status===200 && $session['authenticated']===false && strlen($session['csrf'])===64,'Anonymous session returns CSRF without user data');
        check(str_contains(strtolower($headers),'httponly') && str_contains(strtolower($headers),'samesite=strict'),'Session cookie is HttpOnly and SameSite Strict');
        check(str_contains(strtolower($headers),'no-store'),'Session response forbids caching');
        [$status,$body]=$request('/api/workspace.php');
        check($status===401 && $body['error']==='AUTH_REQUIRED','Anonymous HTTP caller cannot read workspace');
        [$status,$body]=$request('/api/workspace.php','PUT',['state'=>fixture(),'version'=>0]);
        check($status===401 && $body['error']==='AUTH_REQUIRED','Anonymous HTTP caller cannot write workspace');
        [$status,$body]=$request('/api/session.php','POST',['action'=>'google','accessToken'=>'fake']);
        check($status===403 && $body['error']==='CSRF_FAILED','Login requests without CSRF are denied');
        $csrf=['X-CSRF-Token: '.$session['csrf']];
        [$status,$body]=$request('/api/session.php','POST',['action'=>'google','accessToken'=>'fake'],array_merge($csrf,['Origin: https://attacker.invalid']));
        check($status===403 && $body['error']==='ORIGIN_DENIED','Foreign origin cannot submit with stolen CSRF');
        [$status,$body]=$request('/api/session.php','POST',['action'=>'google','email'=>'attacker@example.invalid'],$csrf);
        check($status===400 && $body['error']==='GOOGLE_TOKEN_REQUIRED','Email alone cannot create an authenticated session');
        [$status,$body]=$request('/api/session.php','POST',['action'=>'google','accessToken'=>'fake'],$csrf);
        check($status===401 && $body['error']==='GOOGLE_TOKEN_INVALID','Fake Google token cannot authenticate over HTTP');
        [$status,$body]=$request('/api/session.php');
        check($body['authenticated']===false,'Failed login leaves browser unauthenticated');
        [$status,$body]=$request('/api/session.php','POST',['action'=>'logout'],$csrf);
        check($status===200 && $body['csrf']!==$session['csrf'] && $body['authenticated']===false,'Logout rotates CSRF and leaves no identity');
        [$status,$body]=$request('/api/session.php','DELETE');
        check($status===405 && $body['error']==='METHOD_NOT_ALLOWED','Unsupported endpoint methods rejected');
        check($request('/.env.example')[0]===404,'Development router denies dotfiles');
        check($request('/api/storage.php')[0]===404,'Development router denies internal PHP modules');
        check($request('/tests/api_test.php')[0]===404,'Development router denies executable test files');
        [$status,$body,$headers]=$request('/api/session.php','GET',null,['Host: 4u.ia.br']);
        check($status===200 && preg_match('/Set-Cookie:[^\r\n]*; secure;/i',$headers)===1,'Canonical production cookie stays Secure behind TLS termination');
    } finally {
        proc_terminate($process); proc_close($process);
        foreach(glob($sessionDir.'/*')?:[] as $file)unlink($file);
        rmdir($sessionDir);
    }
}

$tmp = sys_get_temp_dir() . '/motor-tests-' . bin2hex(random_bytes(6));
putenv('MOTOR_DATA_DIR=' . $tmp);
try {
    check(motor_validate_state(fixture()) === fixture(), 'Valid complete multivehicle workspace accepted');
    $s=fixture(); $s['customers'][0]['name']=str_repeat('á',200);
    check(motor_validate_state($s)===$s, 'PT text maxlength counts characters instead of UTF8 bytes');
    $s['customers'][0]['name']=str_repeat('á',201);
    fails(fn()=>motor_validate_state($s), 'INVALID_STATE', 'Character count above maxlength still rejected');
    $s=fixture(); $s['customers'][0]['name']=str_repeat('🚗',100);
    check(motor_validate_state($s)===$s, 'Astral characters match UTF16 maxlength units');
    $s['customers'][0]['name']=str_repeat('🚗',101);
    fails(fn()=>motor_validate_state($s), 'INVALID_STATE', 'Astral characters cannot bypass UTF16 maxlength');
    $s=fixture(); $s['vehicles'][0]['mileage']=1000000000; $s['orders'][0]['mileage']=1000000000; $s['parts'][0]['stock']=100000000; $s['parts'][0]['min']=100000000;
    check(motor_validate_state($s)===$s, 'Backend accepts documented frontend mileage and inventory upper bounds');
    $s=fixture(); $s['vehicles'][0]['battery']=['serial'=>'B','voltage'=>'48','capacity'=>'15.5','health'=>'93'];
    check(motor_validate_state($s)===$s, 'Numeric battery form strings accepted without coercing saved shape');
    $s=fixture(); $s['settings']['name']='';
    check(motor_validate_state($s)===$s, 'Unnamed new workspace can save before workshop setup');
    $s=fixture(); $s['orders'][0]['items']=[]; $s['payments']=[];
    fails(fn()=>motor_validate_state($s), 'INVALID_STATE', 'Consuming work orders require at least one item');
    fails(fn()=>motor_validate_state(changed('vehicles','customerId','stranger')), 'INVALID_REFERENCE', 'Foreign customer reference rejected');
    $s=fixture(); $s['customers'][]=['id'=>'other','name'=>'Other']; $s['orders'][0]['customerId']='other';
    fails(fn()=>motor_validate_state($s), 'VEHICLE_CUSTOMER_MISMATCH', 'Vehicle and order customer must match');
    $s=fixture(); $s['parts'][0]['stock']=1;
    fails(fn()=>motor_validate_state($s), 'INSUFFICIENT_STOCK', 'Consumed stock cannot become negative');
    $s=fixture(); $s['parts'][0]['stock']=1; $s['orders'][0]['status']='approval';
    check(motor_validate_state($s)===$s, 'Unapproved estimates do not consume inventory');
    $s=fixture(); $s['parts'][0]['stock']=1; $s['orders'][0]['status']='cancelled'; $s['payments']=[];
    check(motor_validate_state($s)===$s, 'Cancellation releases inventory');
    $s=fixture(); $s['orders'][0]['status']='delivered'; $s['parts'][0]['stock']=1;
    fails(fn()=>motor_validate_state($s), 'INSUFFICIENT_STOCK', 'Delivered orders retain stock consumption');
    $s=fixture(); $s['parts'][0]['stock']=3; $copy=$s['orders'][0]; $copy['id']='order-2'; $copy['number']=2; $s['orders'][]=$copy;
    fails(fn()=>motor_validate_state($s), 'INSUFFICIENT_STOCK', 'Multiple orders aggregate consumption');
    fails(fn()=>motor_validate_state(changed('payments','amount',11001)), 'PAYMENT_EXCEEDS_TOTAL', 'Overpayment rejected against rounded line totals');
    $s=fixture(); $s['payments'][0]['amount']=11000;
    check(motor_validate_state($s)===$s, 'Exact fully paid total accepted with decimal labor quantity');
    $s=fixture(); $s['orders'][0]['items']=[['id'=>'rounding-item','kind'=>'labor','partId'=>'','name'=>'Fractional service','qty'=>1.005,'price'=>100]]; $s['payments'][0]['amount']=101;
    check(motor_validate_state($s)===$s, 'Half-cent decimal rounding agrees with JavaScript at 1.005 (regression)');
    $s['orders'][0]['items'][0]['qty']=1.0004;
    fails(fn()=>motor_validate_state($s), 'INVALID_STATE', 'Quantities with more than three decimals rejected consistently');
    fails(fn()=>motor_validate_state(changed('orders','status','cancelled')), 'PAYMENT_ON_CANCELLED_ORDER', 'Payment on cancellation rejected');
    fails(fn()=>motor_validate_state(changed('payments','amount',10.5)), 'INVALID_STATE', 'Fractional cents rejected');
    fails(fn()=>motor_validate_state(changed('orders','discount',11001)), 'INVALID_STATE', 'Discount larger than total rejected');
    fails(fn()=>motor_validate_state(changed('orders','approval','pending')), 'APPROVAL_REQUIRED', 'Repair requires recorded approval');
    fails(fn()=>motor_validate_state(changed('parts','stock',-1)), 'INVALID_STATE', 'Negative baseline stock rejected');
    fails(fn()=>motor_validate_state(changed('vehicles','powertrain','magic')), 'INVALID_STATE', 'Unknown powertrain rejected');
    $s=fixture(); $s['customers'][]=$s['customers'][0];
    fails(fn()=>motor_validate_state($s), 'DUPLICATE_ID', 'Duplicate IDs rejected');
    $s=fixture(); $copy=$s['orders'][0]; $copy['id']='order-2'; $s['orders'][]=$copy;
    fails(fn()=>motor_validate_state($s), 'DUPLICATE_ORDER_NUMBER', 'Duplicate order numbers rejected');
    $s=fixture(); $s['customers'][0]['unexpected']='<script>';
    fails(fn()=>motor_validate_state($s), 'INVALID_STATE', 'Unknown fields cannot smuggle unexpected data');
    fails(fn()=>motor_validate_state(changed('appointments','date','2026-02-31')), 'INVALID_STATE', 'Invalid calendar date rejected');
    fails(fn()=>motor_validate_state(changed('orders','createdAt','2026-02-31T12:00:00.000Z')), 'INVALID_STATE', 'Invalid timestamp calendar date rejected');
    fails(fn()=>motor_validate_state(changed('appointments','time','25:88')), 'INVALID_STATE', 'Invalid appointment time rejected');
    $s=fixture(); $s['vehicles'][0]['battery']['health']=101;
    fails(fn()=>motor_validate_state($s), 'INVALID_STATE', 'Battery health stays in measured percentage range');
    $s=fixture(); $s['orders'][0]['attachments']=[['id'=>'img-1','name'=>'x.svg','at'=>'2026-11-26T12:00:00.000Z','data'=>'data:image/svg+xml;base64,PHN2Zz4=']];
    fails(fn()=>motor_validate_state($s), 'INVALID_IMAGE', 'Active SVG attachments rejected');
    $s['orders'][0]['attachments'][0]['data']='data:image/png;base64,' . base64_encode('<script>alert(1)</script>');
    fails(fn()=>motor_validate_state($s), 'INVALID_IMAGE', 'Forged raster MIME rejected by decoded image inspection');
    $s['orders'][0]['attachments'][0]['data']='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl6nr8AAAAASUVORK5CYII=';
    check(motor_validate_state($s)===$s, 'Valid raster photo accepted');
    $s=fixture(); $s['schema']=2;
    fails(fn()=>motor_validate_state($s), 'UNSUPPORTED_SCHEMA', 'Unknown backup schema rejected');
    $s=fixture(); $s['orders'][0]['items'][0]['qty']=0;
    fails(fn()=>motor_validate_state($s), 'INVALID_STATE', 'Zero quantity rejected');
    $db=motor_database();
    $alice=hash('sha256','alice'); $bob=hash('sha256','bob');
    check(motor_load($db,$alice)===['state'=>null,'version'=>0], 'New tenant workspace starts empty');
    check(motor_save($db,$alice,fixture(),0)===1, 'Initial save assigns version 1');
    check(motor_load($db,$alice)['state']===fixture(), 'Full round trip preserves real state');
    check(motor_load($db,$bob)===['state'=>null,'version'=>0], 'Different identity cannot read another tenant');
    fails(fn()=>motor_save($db,$alice,fixture(),0), 'VERSION_CONFLICT', 'Stale browser cannot overwrite newer revision');
    check(motor_load($db,$alice)['version']===1, 'Rejected stale write leaves revision unchanged');
    $s=fixture(); $s['settings']['name']='Bob workshop';
    check(motor_save($db,$bob,$s,0)===1, 'Other tenant can save independently');
    check(motor_load($db,$alice)['state']['settings']['name']==='Workshop', 'Other tenant write does not affect first tenant');
    check(motor_save($db,$alice,fixture(),1)===2, 'Matching version permits next save');
    check((int)$db->query('SELECT count(*) FROM audit_versions')->fetchColumn()===3, 'Committed revisions get integrity audit metadata');
    fails(fn()=>motor_save($db,$alice,fixture(),'2'), 'INVALID_VERSION', 'Noninteger revision rejected');
    fails(fn()=>motor_load($db,"' OR 1=1 --"), 'AUTH_REQUIRED', 'Invalid owner key rejected before querying');
    check((fileperms($tmp) & 0777)===0700, 'Private storage directory has 0700 permissions');
    check((fileperms($tmp . '/motor.sqlite') & 0777)===0600, 'Database has 0600 permissions');
    $tables=$db->query("SELECT name FROM sqlite_master WHERE type='table'")->fetchAll(PDO::FETCH_COLUMN);
    check(!in_array('users',$tables,true), 'No duplicate user or credit database created');
    putenv('MOTOR_DATA_DIR=' . dirname(__DIR__) . '/database');
    fails(fn()=>motor_storage_directory(), 'STORAGE_MUST_BE_PRIVATE', 'Databases under public web root rejected');
    putenv('MOTOR_DATA_DIR=relative/path');
    fails(fn()=>motor_storage_directory(), 'STORAGE_CONFIGURATION', 'Relative storage paths rejected');
    $unsafe=$tmp.'-unsafe'; mkdir($unsafe,0755); chmod($unsafe,0755); putenv('MOTOR_DATA_DIR='.$unsafe);
    fails(fn()=>motor_database(), 'STORAGE_PERMISSIONS', 'Nonprivate existing directory rejected without changing permissions');
    check((fileperms($unsafe) & 0777)===0755, 'Misconfigured existing directory permissions remain unchanged');
    rmdir($unsafe);
    putenv('MOTOR_DATA_DIR='.$tmp);
    putenv('MOTOR_HUB_AUTH_URL=http://4u.ia.br/app/office/keepai/api/auth.php');
    fails(fn()=>motor_hub_url(), 'AUTH_CONFIGURATION', 'Unencrypted central hub URL rejected');
    putenv('MOTOR_HUB_AUTH_URL=https://attacker.invalid/api/auth.php');
    fails(fn()=>motor_hub_url(), 'AUTH_CONFIGURATION', 'Arbitrary outbound hub destination rejected');
    putenv('MOTOR_HUB_AUTH_URL');
    check(motor_hub_url()==='https://4u.ia.br/app/office/keepai/api/auth.php', 'Verified current central hub path is default');
    fails(fn()=>motor_google_identity('fake'), 'GOOGLE_TOKEN_INVALID', 'Malformed access token fails closed without network');
    http_checks($tmp);
    echo "\n$passed backend checks passed.\n";
} finally {
    $db=null;
    if (is_dir($tmp)) { foreach (glob($tmp . '/*') ?: [] as $file) unlink($file); rmdir($tmp); }
    putenv('MOTOR_DATA_DIR');
    putenv('MOTOR_HUB_AUTH_URL');
}
