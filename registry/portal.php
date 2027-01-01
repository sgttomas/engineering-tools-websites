<?php
declare(strict_types=1);
// Private application. Each domain has its own database, cookies and invitation policy.
ini_set('display_errors', '0');
umask(0077);
$professional = ET_SITE === 'org';
$host = 'engineering-tools.' . ET_SITE;
$dir = __DIR__ . '/' . ET_SITE;
header('Cache-Control: no-store, private');
header('X-Robots-Tag: noindex, nofollow');
// Native browser forms need their own Origin. Keep external referrals private.
header('Referrer-Policy: same-origin');
header('X-Frame-Options: DENY');

function failPage(int $status, string $message): void {
    http_response_code($status);
    header('Content-Type: text/plain; charset=utf-8');
    exit($message);
}
function reply(array $body, int $status=200): void {
    http_response_code($status);
    header('Content-Type: application/json');
    exit(json_encode($body, JSON_THROW_ON_ERROR));
}
function out(string $value): string {
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}
function field(string $key): string {
    return isset($_POST[$key]) && is_string($_POST[$key]) ? $_POST[$key] : '';
}
function query(string $sql, array $params=[]): PDOStatement {
    global $db;
    $q = $db->prepare($sql);
    $q->execute($params);
    return $q;
}
function rateLimit(string $purpose, int $maximum): void {
    $now = time();
    $bucket = intdiv($now,900);
    $key = hash('sha256', $purpose . '|' . ($_SERVER['REMOTE_ADDR'] ?? '') . '|' . $bucket);
    query('DELETE FROM limits WHERE bucket < ?', [$bucket-1]);
    query('INSERT OR IGNORE INTO limits VALUES(?,?,0)', [$key,$bucket]);
    query('UPDATE limits SET uses=uses+1 WHERE key=?',[$key]);
    if (query('SELECT uses FROM limits WHERE key=?',[$key])->fetchColumn() > $maximum) {
        failPage(429,'Too many requests. Please try again in 15 minutes.');
    }
}
function startAccount(array $row): void {
    session_regenerate_id(true);
    $_SESSION=['uid'=>$row['id'],'generation'=>$row['generation'],'csrf'=>bin2hex(random_bytes(24)),'active'=>time()];
}
function gotoAccount(): void {
    header('Location: /account.php', true, 303);
    exit;
}
function validEntry(array $e): bool {
    $lengths=['name'=>90,'by'=>100,'text'=>260,'url'=>500,'licence'=>80,'version'=>90];
    if (count($e)!==8 || !is_int($e['kind']??null) || !is_int($e['field']??null)
        || $e['kind']<1 || $e['kind']>6 || $e['field']<0 || $e['field']>5) return false;
    foreach ($lengths as $k=>$max) {
        if (!is_string($e[$k]??null) || trim($e[$k])==='' || strlen($e[$k])>$max*4 ||
            preg_match_all('/./us',$e[$k])>$max || preg_match('/[[:cntrl:]]/u',str_replace(["\r","\n"],'',$e[$k]))) return false;
    }
    $parts=parse_url($e['url']);
    return filter_var($e['url'],FILTER_VALIDATE_URL)!==false && ($parts['scheme']??'')==='https'
        && strpos($parts['host']??'','.')!==false && !isset($parts['user']) && !isset($parts['pass'])
        && !isset($parts['query']) && !isset($parts['fragment']);
}

set_exception_handler(function(Throwable $e) {
    error_log('Engineering Tools '.ET_SITE.' account error '.get_class($e).' line '.$e->getLine());
    failPage(503,'Account service temporarily unavailable. Please try again later.');
});
if (($_SERVER['HTTP_HOST']??'')!==$host) failPage(400,'Use the primary site address.');
if (!in_array($_SERVER['REQUEST_METHOD'],['GET','HEAD','POST'],true)) failPage(405,'Unsupported request.');
if ((int)($_SERVER['CONTENT_LENGTH']??0)>16384) failPage(413,'Request too large.');
if (($_GET['api']??'')==='me' && $_SERVER['REQUEST_METHOD']==='GET' && !isset($_COOKIE['__Host-ET'.ET_SITE])) {
    reply(['signedIn'=>false,'csrf'=>null]);
}
$db=new PDO('sqlite:'.$dir.'/accounts.sqlite3',null,null,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);
$db->exec("PRAGMA busy_timeout=5000;
 CREATE TABLE IF NOT EXISTS accounts (
 id INTEGER PRIMARY KEY, handle TEXT UNIQUE COLLATE NOCASE, pass TEXT, recovery TEXT,
 fullname TEXT, regulator TEXT, number TEXT, invitation TEXT UNIQUE,
 generation INTEGER DEFAULT 1, created INTEGER);
 CREATE TABLE IF NOT EXISTS limits(key TEXT PRIMARY KEY,bucket INTEGER,uses INTEGER);
 CREATE TABLE IF NOT EXISTS submissions(id INTEGER PRIMARY KEY, owner INTEGER, entry TEXT, submitted INTEGER);");
$sessionDir=$dir.'/sessions';
if(!is_dir($sessionDir)) mkdir($sessionDir,0700);
session_save_path($sessionDir);
ini_set('session.use_strict_mode','1');
ini_set('session.use_only_cookies','1');
ini_set('session.gc_maxlifetime','7200');
session_name('__Host-ET'.ET_SITE);
session_set_cookie_params(['path'=>'/','secure'=>true,'httponly'=>true,'samesite'=>'Lax']);
if(!session_start()) failPage(503,'Unable to start a private session.');
if(isset($_SESSION['active']) && time()-$_SESSION['active']>7200) $_SESSION=[];
$_SESSION['csrf']=$_SESSION['csrf']??bin2hex(random_bytes(24));
$_SESSION['active']=time();
$user=null;
if(isset($_SESSION['uid'])) {
    $user=query('SELECT * FROM accounts WHERE id=? AND generation=?',[$_SESSION['uid'],$_SESSION['generation']])->fetch();
}
$api=$_GET['api']??'';
$post=$_SERVER['REQUEST_METHOD']==='POST';
if ($post) {
    if (($_SERVER['HTTP_ORIGIN']??'')!=='https://'.$host ||
        !hash_equals($_SESSION['csrf'],$_SERVER['HTTP_X_CSRF_TOKEN']??field('csrf'))) {
        if ($api!=='') reply(['error'=>'Reload the page before submitting.'],403);
        // Reloading a failed POST would resubmit the same stale form.
        $fresh='/account.php'.(isset($_GET['register'])?'?register':(isset($_GET['recover'])?'?recover':''));
        http_response_code(403);
        header('Content-Type: text/html; charset=utf-8');
        exit('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'.
            '<title>Reopen form · Engineering Tools</title><link rel="stylesheet" href="/assets/site.css">'.
            '<link rel="stylesheet" href="/assets/account.css"><body class="account '.ET_SITE.'"><main class="accountMain">'.
            '<h1>Reopen this form</h1><p>We could not verify this submission. Your account has not changed.</p>'.
            '<a href="'.$fresh.'">Open a fresh form →</a></main></body></html>');
    }
}
if ($professional) {
    require_once __DIR__.'/office.php';
    officeSchema();
    if ($user && blocked((int)$user['id'])) {
        $_SESSION=[];
        session_destroy();
        failPage(403,'Account access is suspended.');
    }
    if (isset($_GET['office'])) {
        if ($api!=='') failPage(404,'Unknown service.');
        if (!$user) {
            header('Location: /account.php',true,303);
            exit;
        }
        require __DIR__.'/desk.php';
        exit;
    }
}
if ($api==='me' && !$post) reply(['signedIn'=>(bool)$user,'csrf'=>$user?$_SESSION['csrf']:null]);
if ($api==='submit' && !$professional && $post) {
    if (!$user) reply(['error'=>'Sign in to submit this listing.'],401);
    rateLimit('listing',12);
    $data=json_decode(file_get_contents('php://input'),true,8);
    $statement='I own this project or am authorized to submit it on behalf of the person or organization responsible for it. The resource is publicly available under the stated licence.';
    if (($data['attestation']??null)!==$statement) {
        reply(['error'=>'Reopen the listing form and confirm project ownership or authorization and the stated licence.'],400);
    }
    if (!is_array($data['entry']??null) || !validEntry($data['entry'])) {
        reply(['error'=>'Check the listing details and public URL.'],400);
    }
    // Keep the exact declaration private and tied to this submission. Older entries have no such record.
    $db->exec('CREATE TABLE IF NOT EXISTS submission_attestations (
        submission_id INTEGER PRIMARY KEY REFERENCES submissions(id), statement TEXT NOT NULL)');
    $db->beginTransaction();
    query('INSERT INTO submissions(owner,entry,submitted) VALUES (?,?,?)',[$user['id'],json_encode($data['entry'],JSON_THROW_ON_ERROR),time()]);
    query('INSERT INTO submission_attestations(submission_id,statement) VALUES (?,?)',[$db->lastInsertId(),$statement]);
    $db->commit();
    reply(['pending'=>true],201);
}
if($api!=='')failPage(404,'Unknown service.');
$mode=isset($_GET['register'])?'register':(isset($_GET['recover'])?'recover':'login');
$error='';
$handle=trim(field('handle'));
$full=trim(field('fullname'));
$body=trim(field('regulator'));
$number=trim(field('number'));
if($post) {
    if(field('action')==='logout') {
        $_SESSION=[];
        session_destroy();
        setcookie(session_name(),'', ['expires'=>1,'path'=>'/','secure'=>true,'httponly'=>true,'samesite'=>'Lax']);
        gotoAccount();
    }
    if($user)gotoAccount();
    rateLimit($mode,$mode==='register'?8:24);
    $pass=field('password');
    $account=query('SELECT * FROM accounts WHERE handle=?',[$handle])->fetch();
    if(!preg_match('/^[a-zA-Z0-9][a-zA-Z0-9_.-]{2,39}$/D',$handle)) {
        $error='Use 3–40 characters for your username. Start with a letter or digit.';
    } elseif($mode==='login') {
        if($account && password_verify($pass,$account['pass']) && (!$professional || !blocked((int)$account['id']))){
            startAccount($account);
            gotoAccount();
        }
        $error='Check your username and passphrase.';
    } elseif(strlen($pass)>72 || preg_match_all('/./us',$pass)<15 || strpos($pass,chr(0))!==false) {
        $error='Choose at least 15 characters, up to 72 bytes.';
    } elseif($pass!==field('confirm')) {
        $error='Enter the same passphrase in both fields.';
    } else {
        $recovery=bin2hex(random_bytes(20));
        $recoveryHash=hash('sha256',$recovery);
        if($mode==='recover' && $professional && $account && blocked((int)$account['id'])) {
            $error='Check your username and recovery code.';
        } elseif($mode==='recover') {
            $q=query('UPDATE accounts SET pass=?,recovery=?,generation=generation+1 WHERE handle=? AND recovery=?',
                [password_hash($pass,PASSWORD_BCRYPT,['cost'=>12]),$recoveryHash,$handle,hash('sha256',trim(field('key')))]);
            if(!$q->rowCount())$error='Check your username and recovery code.';
        } else {
            $invitation=null;
            $hash=password_hash($pass,PASSWORD_BCRYPT,['cost'=>12]);
            if($professional)$db->exec('BEGIN IMMEDIATE');
            try {
                if($professional) {
                    $invitation=hash('sha256',trim(field('invite')));
                    $nomination=enrolledInvite($invitation,$full,$body,$number);
                    // Before the founder accepts, honour the original, unredeemed private file invitations.
                    $file=$dir.'/invitations.json';
                    $legacy=!one('SELECT 1 FROM office_founder') && is_file($file)?json_decode(file_get_contents($file),true):[];
                    if((!$nomination && ($legacy[$invitation]??0)<=time()) || one('SELECT 1 FROM accounts WHERE invitation=?',[$invitation])){
                        $error='Check your invitation, name, regulator and registration number. The code may have expired or already been used.';
                    } elseif($full==='' || $body==='' || $number==='' || max(strlen($full),strlen($body),strlen($number))>200) {
                        $error='Enter your name, regulator and professional registration number.';
                    }
                } else {$full=$body=$number='';}
                if(!$error) {
                    $q=query('INSERT OR IGNORE INTO accounts(handle,pass,recovery,fullname,regulator,number,invitation,created) VALUES(?,?,?,?,?,?,?,?)',
                        [$handle,$hash,$recoveryHash,$full,$body,$number,$invitation,time()]);
                    if(!$q->rowCount())$error='This username or invitation has already been used.';
                    elseif($professional && $nomination)claimInvite($nomination,latestId());
                }
                if($professional)$db->exec($error?'ROLLBACK':'COMMIT');
            }catch(Throwable $failure){
                if($professional)$db->exec('ROLLBACK');
                if(!($failure instanceof DomainException))throw $failure;
                $error=$failure->getMessage();
            }
        }
        if(!$error){
            startAccount(query('SELECT * FROM accounts WHERE handle=?',[$handle])->fetch());
            $_SESSION['new_key']=$recovery;
            gotoAccount();
        }
    }
}
$title=$user?'Your account':($mode==='recover'?'Recover access':($mode==='login'?'Sign in':($professional?'Accept your invitation':'Create a contributor account')));
$csrf=out($_SESSION['csrf']);
header('Content-Type: text/html; charset=utf-8');
?>
<!doctype html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title><?=out($title)?> · Engineering Tools.<?=ET_SITE?></title>
<link rel="icon" href="/assets/et.svg"><link rel="stylesheet" href="/assets/site.css">
<link rel="stylesheet" href="/assets/account.css"></head>
<body class="account <?=ET_SITE?>">
<main class="accountMain">
<a class="brand" href="/"><img src="/assets/et.svg" width="36" height="40" alt="">Engineering Tools<span>.<?=ET_SITE?></span></a>
<div class="accountBody">
<p class="accountRole"><?=$professional?'Professional register':'Open development'?></p>
<h1><?=out($title)?></h1>
<?php if($user): ?>
<p>Signed in as <strong><?=out($user['handle'])?></strong>.</p>
<?php if(isset($_SESSION['new_key'])): ?>
<section class="recovery"><h2>Save your recovery code</h2><p>Keep it with your username in a private password manager. This code appears once and replaces any earlier one.</p>
<code><?=out($_SESSION['new_key'])?></code></section>
<?php unset($_SESSION['new_key']);endif; ?>
<?php if($professional): ?>
<h2>Professional details</h2><p><?=out($user['fullname'])?><br><?=out($user['regulator'])?> · <?=out($user['number'])?></p>
<?php if(verified((int)$user['id'])): ?>
<p>Professional credentials checked through <?=gmdate('j M Y',(int)one('SELECT verified_until FROM office_people WHERE account=?',[$user['id']])['verified_until']-1)?>. Appointments are specific to their scope.</p>
<?php else: ?>
<p>Professional verification is pending. No review authority or professional authentication has been granted.</p>
<?php endif; ?>
<p><a href="?office=overview">Open the Registrar’s Office →</a></p>
<a href="/#register">Visit the public register →</a>
<?php else: ?>
<a href="/#list">List a project →</a>
<h2>Your submissions</h2>
<?php $entries=query('SELECT entry,submitted FROM submissions WHERE owner=? ORDER BY id DESC',[$user['id']])->fetchAll();if(!$entries): ?>
<p>No submissions yet. New listings are checked before publication.</p>
<?php else: foreach($entries as $item): ?>
<p><?=out(json_decode($item['entry'],true)['name'])?> · Submitted <?=gmdate('Y-m-d',$item['submitted'])?></p>
<?php endforeach;endif;endif; ?>
<form method="post"><input type="hidden" name="csrf" value="<?=$csrf?>"><button name="action" value="logout">Sign out</button></form>
<?php else: ?>
<?php if($error): ?><p role="alert"><?=out($error)?></p><?php endif; ?>
<?php if($mode==='register'): ?>
<p><?=$professional?'Use the name, regulator and number agreed with the registrar. Your professional details stay private and are checked separately after registration.':'Registration is free. Choose a username for submitting public links. You keep your files on your own host.'?></p>
<?php elseif($mode==='recover'): ?><p>Use the private code saved when you registered. You’ll receive a replacement code after resetting your passphrase.</p>
<?php else: ?><p><a href="?register"><?=$professional?'Accept an invitation':'Register for free'?> →</a></p><?php endif; ?>
<form method="post">
<input type="hidden" name="csrf" value="<?=$csrf?>">
<?php if($mode==='register' && $professional): ?>
<label>Invitation code<input required name="invite" autocomplete="off" maxlength="100" spellcheck="false"></label>
<label>Full name<input required name="fullname" autocomplete="name" maxlength="100" value="<?=out($full)?>"></label>
<label>Professional regulator and jurisdiction<input required name="regulator" maxlength="120" value="<?=out($body)?>"></label>
<label>Professional registration number<input required name="number" maxlength="80" value="<?=out($number)?>"></label>
<?php endif; ?>
<label>Username<input name="handle" required autocomplete="username" autocapitalize="none" spellcheck="false" minlength="3" maxlength="40" value="<?=out($handle)?>"></label>
<?php if($mode==='register'): ?><p class="hint">Use 3–40 letters, digits, full stops, underscores or hyphens. Start with a letter or digit.</p><?php endif; ?>
<?php if($mode==='recover'): ?><label>Recovery code<input required name="key" autocomplete="off"></label><?php endif; ?>
<label><?=$mode==='recover'?'New passphrase':'Passphrase'?><input name="password" required type="password" autocomplete="<?=$mode==='login'?'current-password':'new-password'?>"></label>
<?php if($mode!=='login'): ?>
<p class="hint">At least 15 characters, up to 72 bytes. Save the recovery code shown on the next page. There is no email reset.</p>
<label>Confirm passphrase<input name="confirm" required type="password" autocomplete="new-password"></label>
<?php endif; ?>
<button type="submit"><?=$mode==='register'?'Create account':($mode==='recover'?'Reset passphrase':'Sign in')?></button>
</form>
<p><?=$mode==='login'?'<a href="?recover">Recover access</a>':'<a href="account.php">Already registered? Sign in</a>'?></p>
<?php endif; ?>
</div><a href="/">← Back to the <?=$professional?'public register':'catalogue'?></a>
</main></body></html>
