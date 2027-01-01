<?php
declare(strict_types=1);
// Portal already authenticated this request and checked origin and CSRF on writes.
if (!defined('ET_SITE') || ET_SITE!=='org' || empty($user['id'])) exit;
header('Referrer-Policy: same-origin');
header("Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'");
header('Cache-Control: private, no-store, max-age=0');
header('Content-Type: text/html; charset=utf-8');
$id=(int)$user['id'];
$section=is_string($_GET['office']) ? $_GET['office'] : '';
if($section==='')$section='overview';
$focus=(int)($_GET['item']??0);
$isFounder=founder($id);
$registrar=staff($id,'registrar');
$admin=staff($id,'administrator');
$canFound=canFound($user);
$unlocked=($_SESSION['office_at']??0)>time()-900;
$secret=null;
$error='';
$flash=$_SESSION['office_message']??'';
unset($_SESSION['office_message']);
$areas=['overview'=>'Overview','nominations'=>'Nominations','invitations'=>'Invitations','members'=>'Members',
    'appointments'=>'Appointments','reviews'=>'Reviews','decisions'=>'Publication','audit'=>'History'];
function officeUrl(string $area,int $item=0): string {
    return '/account.php?office='.$area.($item?'&item='.$item:'');
}
function officeReturn(string $area='overview',int $item=0,string $message=''):void{
    if($message!=='')$_SESSION['office_message']=$message;
    header('Location: '.officeUrl($area,$item),true,303);exit;
}
function confirmPassword(array $account): void{
    rateLimit('office-unlock',10);
    officeRequire(password_verify(field('passphrase'),$account['pass']),'Check your passphrase and try again.');
}
function rotateOffice():void{
    session_regenerate_id(true);
    $_SESSION['csrf']=bin2hex(random_bytes(24));
    $_SESSION['office_at']=time();
}
if(!rightToView($id,$section))failPage(403,'This area requires an active appointment.');
if($post){
    $op=field('op');$go=$section;$jump=0;
    try{
        if($op==='lock'){
            unset($_SESSION['office_at']);
            $_SESSION['csrf']=bin2hex(random_bytes(24));
            gotoAccount();
        }
        if($op==='activate'||$op==='unlock'){
            officeRequire($op==='activate'?$canFound:member($id));
            confirmPassword($user);
            if($op==='activate')officeTransaction($user,$op,$go,$jump);
            rotateOffice();
            officeReturn($go,$focus,$op==='activate'?'Your administrative and registrar duties are active. Your engineering credentials remain separate.':'');
        }
        officeRequire($unlocked,'Office locked. Reopen it and repeat the action.');
        rateLimit('office-write',100);
        if($op==='authorize'||($op==='grant' && isset(OFFICE_ROLES[field('role')])))confirmPassword($user);
        $secret=officeTransaction($user,$op,$go,$jump);
        if(!$secret)officeReturn($go,$jump,'Saved. The change is recorded in the private history.');
        // Display a new code exactly once. No plaintext in a session, redirect or database.
        $section='invitations';$focus=0;
    }catch(DomainException $failure){
        $error=$failure->getMessage();
    }
}
if($unlocked && $section==='decisions' && isset($_GET['download'])){
    $w=one("SELECT * FROM office_cases WHERE id=? AND status='authorized'",[$focus]);
    if(!$w||!$isFounder||!supported($w,true))failPage(403,'No active release authorization.');
    $item=one('SELECT record FROM office_releases WHERE work=? AND edition_no=?',[$focus,$w['edition_no']]);
    if(!$item || json_decode($item['record'],true)!==releaseRecord($w))failPage(409,'Recheck the release record.');
    audit($id,'Downloaded authorized record','case',$focus);
    header('Content-Type: application/json');
    header('Content-Disposition: attachment; filename="public-record-'.$focus.'-'.$w['edition_no'].'.json"');
    exit($item['record']);
}
function beginForm(string $op,int $ref=0,?array $w=null):void{
    echo '<form method="post" autocomplete="off"><input type="hidden" name="csrf" value="'.out($_SESSION['csrf']).'">';
    echo '<input type="hidden" name="op" value="'.out($op).'"><input type="hidden" name="ref" value="'.$ref.'">';
    if($w)echo '<input type="hidden" name="edition_no" value="'.(int)$w['edition_no'].'"><input type="hidden" name="state" value="'.out($w['status']).'">';
}
function submit(string $label,string $style=''):void{
    echo '<button class="'.out($style).'" type="submit">'.out($label).'</button></form>';
}
function input(string $name,string $label,int $max=180,string $type='text',string $placeholder=''):void{
    $attrs=' name="'.out($name).'" required maxlength="'.$max.'" placeholder="'.out($placeholder).'"';
    echo '<label>'.out($label);
    if($type==='textarea')echo '<textarea'.$attrs.' rows="3"></textarea>';
    else echo '<input type="'.out($type).'"'.$attrs.'>';
    echo '</label>';
}
function passwordBox():void{
    echo '<label>Confirm your .org passphrase<input name="passphrase" type="password" autocomplete="current-password" required></label>';
}
function tick(string $name,string $message):void{
    echo '<label class="tick"><input required type="checkbox" name="'.out($name).'" value="yes"><span>'.out($message).'</span></label>';
}
function choice(string $name,string $label,array $choices):void{
    echo '<label>'.out($label).'<select name="'.out($name).'" required><option value="">Choose…</option>';
    foreach($choices as $key=>$value)echo '<option value="'.out((string)$key).'">'.out($value).'</option>';
    echo '</select></label>';
}
function stamp(int $time):string{return gmdate('j M Y · H:i',$time).' UTC';}
function go(string $area,string $label,int $item=0):void{
    echo '<a href="'.out(officeUrl($area,$item)).'">'.out($label).' →</a>';
}
function tag(string $s):void{echo '<span class="badge">'.out($s).'</span>';}
function blank(string $s):void{echo '<p class="empty">'.out($s).'</p>';}
function rowStart(string $title,string $sub=''):void{
    echo '<article class="row"><div><strong>'.out($title).'</strong>';
    if($sub!=='')echo '<small>'.out($sub).'</small>';
    echo '</div><div class="rowActions">';
}
function rowEnd():void{echo '</div></article>';}
function scopeName(array $w):string{return $w['title'].' · '.$w['subject'].' · '.$w['edition'].' · '.$w['discipline'];}
function workList(array $jobs):void{
    if(!$jobs)blank('No cases here yet.');
    foreach($jobs as $w){
        rowStart($w['title'].' · '.$w['subject'],$w['edition'].' · '.$w['discipline'].' · Case #'.$w['id']);
        tag(STEPS[$w['status']]);go('reviews','Open',(int)$w['id']);rowEnd();
    }
}
function visibleWork(int $id,bool $registrar):array{
    if($registrar)return query('SELECT * FROM office_cases ORDER BY id DESC')->fetchAll();
    return query('SELECT * FROM office_cases WHERE creator=? OR id IN
      (SELECT scope FROM office_grants WHERE account=? AND revoked IS NULL) ORDER BY id DESC',[$id,$id])->fetchAll();
}
function countOf(string $sql,array $args=[]):int{return (int)query($sql,$args)->fetchColumn();}
$locked=!$unlocked;
?>
<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Registrar’s Office · Engineering Tools.org</title><link rel="icon" href="/assets/et.svg">
<link rel="stylesheet" href="/assets/office.css"></head><body>
<a class="skip" href="#desk">Skip to the work area</a>
<header><div class="bound mast"><a class="brand" href="/"><img src="/assets/et.svg" width="36" height="40" alt="">Engineering Tools<span>.org</span></a>
<div class="tools"><a href="/account.php">My account</a>
<?php if($unlocked){beginForm('lock');submit('Lock office','small');} ?>
<form method="post" action="/account.php"><input type="hidden" name="csrf" value="<?=out($_SESSION['csrf'])?>"><button name="action" value="logout" class="small outline">Sign out</button></form>
</div></div></header>
<main class="bound" id="desk" <?php if($unlocked): ?>data-seconds="<?=max(0,$_SESSION['office_at']+900-time())?>"<?php endif; ?>>
<div class="title"><div><span class="eyebrow">Private · <?=out($user['handle'])?></span><h1>Registrar’s Office</h1></div>
<?php if($unlocked): ?><small>Locks at <?=gmdate('H:i',$_SESSION['office_at']+900)?> UTC</small><?php endif; ?></div>
<?php if($error): ?><p class="message alert" role="alert"><?=out($error)?></p><?php endif; ?>
<?php if($flash): ?><p class="message" role="status"><?=out($flash)?></p><?php endif; ?>
<?php if($locked || $canFound): ?>
<section class="unlock">
<?php if($canFound): ?>
<h2>Accept the founding appointment</h2>
<p>Your existing invitation identifies this account as the designated founder. You can manage access, verify other members and authorize individual releases.</p>
<p>Professional verification and case appointments are separate. Another registrar must verify your professional credentials.</p>
<?php beginForm('activate');tick('confirm','I accept the administrator and registrar duties for Engineering Tools.org.');passwordBox();submit('Activate my office'); ?>
<?php elseif(!member($id)): ?>
<h2>Verification pending</h2><p>A registrar needs to check your professional credentials before you can nominate members or participate in a case.</p>
<?php else: ?>
<h2>Unlock the office</h2><p>Confirm your identity for the next 15 minutes. Lock the office when you step away.</p>
<?php beginForm('unlock');passwordBox();submit('Unlock office'); ?>
<?php endif; ?>
</section>
<?php else: ?>
<p class="message alert" hidden role="alert" id="deadline">The office locks in less than two minutes. Finish your action now. Unsaved fields will clear.</p>
<nav aria-label="Office"><?php foreach($areas as $key=>$label)if(rightToView($id,$key)): ?>
<a <?=$key===$section?'aria-current="page"':''?> href="<?=out(officeUrl($key))?>"><?=out($label)?></a>
<?php endif; ?></nav>
<?php if($secret): ?>
<section class="secret"><h2>Copy this one-time invitation now</h2><p>Send the code privately to the person you checked. Ask them to use the agreed name, regulator and number on the <a href="/account.php?register" target="_blank" rel="noreferrer">invitation form</a>. This code will not be shown again.</p>
<code id="oneCode"><?=out($secret)?></code><button type="button" class="small" hidden id="copyCode">Copy code</button></section>
<?php endif; ?>
<?php require __DIR__.'/sections.php'; ?>
<?php endif; ?>
</main><footer class="bound"><span>Private office · Times in UTC</span><a href="/">Public register ↗</a></footer>
<script src="/assets/office.js"></script></body></html>
