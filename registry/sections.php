<?php
declare(strict_types=1);
if (!defined('ET_SITE') || ET_SITE!=='org' || empty($unlocked) || !rightToView($id,$section)) exit;
if($section==='overview'): ?>
<section class="summary">
<div><span class="eyebrow"><?= $isFounder?'Administrator · Registrar':($registrar?'Registrar':($admin?'Administrator':'Member')) ?></span>
<h2>Work awaiting attention</h2><p>Appointments are limited to the case and edition shown. Only a separate publication decision can release a record.</p></div>
<aside><span>My professional status</span><strong><?=verified($id)?'Verified':'Pending verification'?></strong>
<?php if(!verified($id)): ?><small>Another registrar must confirm your credentials.</small><?php endif; ?></aside>
</section>
<div class="metrics">
<?php
if($registrar){
    $tiles=[
        ['nominations','Nominations',countOf("SELECT COUNT(*) FROM office_nominees WHERE state='nominated'")],
        ['invitations','Ready to invite',countOf("SELECT COUNT(*) FROM office_nominees WHERE state='checked'")],
        ['members','Awaiting checks',countOf('SELECT COUNT(*) FROM accounts a LEFT JOIN office_people p ON p.account=a.id WHERE COALESCE(p.blocked,0)=0 AND COALESCE(p.verified_until,0)<=? AND a.id<>?', [time(),$id])],
        ['reviews','Open reviews',countOf("SELECT COUNT(*) FROM office_cases WHERE status='review'")]
    ];
    if($isFounder)$tiles[]=['decisions','Release decisions',countOf("SELECT COUNT(*) FROM office_cases WHERE status='accepted'")];
    foreach($tiles as [$area,$label,$count]): ?>
    <a href="<?=out(officeUrl($area))?>"><b><?=$count?></b><span><?=out($label)?> →</span></a>
    <?php endforeach;
}
?></div>
<?php if($isFounder && !verified($id)): ?>
<section class="guide"><span class="eyebrow">Getting started</span><h2>Bring in a second professional</h2>
<ol><li>Nominate a professional who has agreed to participate. Check their standing and issue a private invitation.</li>
<li>After they join, verify their details and appoint them as a registrar if they will take on that duty.</li>
<li>That registrar can independently check your credentials. Each review assignment is a separate decision.</li></ol>
<?php go('nominations','Start a nomination'); ?></section>
<?php endif; ?>
<h2>My appointments</h2>
<?php
$mine=query('SELECT g.*, w.title,w.subject,w.edition,w.discipline FROM office_grants g LEFT JOIN office_cases w ON w.id=g.scope WHERE g.account=? AND g.revoked IS NULL',[$id])->fetchAll();
if(!$mine&&!$isFounder)blank('No appointments yet.');
if($isFounder){rowStart('Founding administrator and registrar','Office operations only');tag('Active');rowEnd();}
foreach($mine as $g){
    rowStart((OFFICE_ROLES+CASE_ROLES)[$g['role']],$g['scope']?scopeName($g):'Office operations');
    if($g['scope'])go('reviews','Open case',(int)$g['scope']);else tag('Active');rowEnd();
}
if(member($id)){echo '<h2>Recent cases</h2>';workList(array_slice(visibleWork($id,$registrar),0,5));}
?>
<?php elseif($section==='nominations'): ?>
<div class="split"><section><h2><?=$registrar?'Nominations':'My nominations'?></h2><p>Check professional standing before sending an invitation. A registration still needs an independent account check.</p>
<?php
$rows=$registrar?query("SELECT * FROM office_nominees WHERE state NOT IN ('joined','declined') ORDER BY id DESC")->fetchAll():
    query("SELECT id,name,regulator,state FROM office_nominees WHERE sponsor=? AND state NOT IN ('joined','declined') ORDER BY id DESC",[$id])->fetchAll();
if(!$rows)blank('No open nominations.');
foreach($rows as $n): ?>
<details><summary><?=out($n['name'])?> <?php tag(ucfirst($n['state'])); ?></summary>
<p><?=out($n['regulator'])?></p>
<?php if($registrar): ?>
<p>Registration <?=out($n['number'])?> · Nominated by <?=out((string)query('SELECT handle FROM accounts WHERE id=?',[$n['sponsor']])->fetchColumn())?></p>
<p><?=out($n['reason'])?></p>
<?php if($n['state']==='nominated'){
    beginForm('screen',(int)$n['id']);input('basis','How was this checked?',300,'text','Regulator, date and outcome');
    tick('checked','I checked their professional standing and suitability for invitation.');submit('Mark ready to invite');
}else go('invitations','Manage invitation');
if($n['state']!=='invited'){
    beginForm('decline_nomination',(int)$n['id']);tick('confirm','Close this nomination and clear the personal details.');submit('Close nomination','outline');
}
endif; ?>
</details>
<?php endforeach; ?>
</section><section class="sheet"><h2>Nominate someone</h2>
<p>Agree on the spelling of these details with the nominee. Use their professional registration number, never a government identity number or scans.</p>
<?php beginForm('nominate');input('name','Full name',100);input('regulator','Regulator and jurisdiction',120);input('number','Registration number',80);
input('reason','Relevant practice and proposed contribution',500,'textarea');
tick('consent','The nominee has agreed to share these details for this purpose.');submit('Save nomination'); ?>
</section></div>
<?php elseif($section==='invitations'): ?>
<h2>Invitations</h2><p>Each code is bound to one nomination. Send it through a private channel. The office never sends email automatically.</p>
<?php
$invites=query("SELECT n.id,n.name,n.regulator,n.state,i.expires,i.id AS invite_id FROM office_nominees n
    LEFT JOIN office_invites i ON n.id=i.nomination AND i.claimed IS NULL AND i.revoked IS NULL
    WHERE n.state IN ('checked','invited') ORDER BY n.id DESC")->fetchAll();
if(!$invites){blank('No nominations ready for invitation.');go('nominations','Review nominations');}
foreach($invites as $n):
$active=$n['expires']>time();
?>
<section class="sheet invite"><div><h3><?=out($n['name'])?></h3><p><?=out($n['regulator'])?></p>
<?php tag(!$n['expires']?'Ready':(($active?'Expires ':'Expired ').stamp((int)$n['expires']))); ?></div>
<?php if($active){beginForm('revoke_invite',(int)$n['id']);echo '<input type="hidden" name="invite_id" value="'.(int)$n['invite_id'].'">';submit('Revoke code','outline');}
else {beginForm('issue',(int)$n['id']);choice('days','Valid for',[1=>'24 hours',3=>'3 days',7=>'7 days',14=>'14 days']);submit('Issue one-time code');} ?>
</section>
<?php endforeach; ?>
<?php elseif($section==='members'): ?>
<h2>Members</h2><p>Open one account to see the actions available to you. Only registrars can inspect professional details. Use a dated reference to the regulator’s record rather than copying private documents.</p>
<?php
$people=query('SELECT a.id,a.handle,p.blocked,p.verified_until FROM accounts a LEFT JOIN office_people p ON a.id=p.account ORDER BY a.id DESC')->fetchAll();
foreach($people as $m){
    $target=(int)$m['id'];
    rowStart($m['handle'].($target===$id?' · You':''),'Account #'.$target);
    tag($m['blocked']?'Suspended':($m['verified_until']>time()?'Verified until '.gmdate('j M Y',$m['verified_until']-1):'Pending'));
    go('members','Open',$target);rowEnd();
    if($target!==$focus)continue;
    echo '<section class="sheet">';
    if($registrar){
        $info=one('SELECT a.fullname,a.regulator,a.number,p.basis,p.verifier FROM accounts a LEFT JOIN office_people p ON a.id=p.account WHERE a.id=?',[$target]);
        audit($id,'Viewed professional details','member',$target);
        echo '<h3>'.out($info['fullname']).'</h3><p>'.out($info['regulator']).' · '.out($info['number']).'</p>';
        if($info['basis'])echo '<p>Last check by account #'.(int)$info['verifier'].' · '.out($info['basis']).'</p>';
        if($target!==$id && !$m['blocked']){
            beginForm('verify',$target);
            input('basis','Private reference to the independent check',300);
            input('until','Verified through (up to one year)',10,'date');
            tick('checked','I verified identity, regulator, registration and current professional standing.');submit('Record verification');
            if(verified($target)){
                echo '<details><summary>Withdraw verification</summary>';
                beginForm('hold',$target);input('basis','Reason for withdrawing verification',300);
                tick('confirm','End this person’s appointments and sign them out.');submit('Withdraw verification','danger');echo '</details>';
            }
        }
    }
    if($admin && $target!==$id && !founder($target)){
        $label=$m['blocked']?'Restore account':'Suspend account';
        echo '<details><summary>'.$label.'</summary>';
        beginForm($m['blocked']?'restore':'suspend',$target);
        tick('confirm',$m['blocked']?'Restore in a pending state without appointments.':'End all appointments and block sign-in.');
        submit($label,'danger');echo '</details>';
    }
    if($target===$id)blank('Another authorized officer must make changes to your account.');
    echo '</section>';
}
?>
<?php elseif($section==='appointments'): ?>
<div class="split"><section><h2>Appointments</h2>
<p>Only verified members can be appointed. A technical appointment covers one edition, discipline and subject. The project proposer cannot review or approve it.</p>
<?php
$grants=query('SELECT g.*,a.handle,w.title,w.subject,w.edition,w.discipline FROM office_grants g JOIN accounts a ON a.id=g.account
    LEFT JOIN office_cases w ON w.id=g.scope WHERE g.revoked IS NULL ORDER BY g.id DESC')->fetchAll();
$displayed=0;
foreach($grants as $g){
    if($g['scope']?!$registrar:!$admin)continue;
    ++$displayed;
    rowStart($g['handle'].' · '.(OFFICE_ROLES+CASE_ROLES)[$g['role']],$g['scope']?scopeName($g):'Office operations');
    if(!verified((int)$g['account']))tag('Inactive');
    if($g['account']!=$id){beginForm('revoke_role',(int)$g['id']);submit('Revoke','small outline');}rowEnd();
}
if(!$displayed)blank('No delegated appointments yet.');
if($isFounder)echo '<p>The founding appointment is managed separately.</p>';
?>
</section><section class="sheet"><h2>New appointment</h2>
<?php
$eligible=query('SELECT a.id,a.handle FROM accounts a JOIN office_people p ON p.account=a.id WHERE a.id<>? AND p.verified_until>? AND p.blocked=0 ORDER BY a.handle',[$id,time()])->fetchAll(PDO::FETCH_KEY_PAIR);
if(!$eligible){blank('A second verified member is needed.');go('members','Check members');}
else{
 $officers=$eligible;
 unset($officers[(int)query('SELECT account FROM office_founder')->fetchColumn()]);
 if($admin && $officers){
    echo '<h3>Office duties</h3>';
    beginForm('grant');choice('ref','Member',$officers);choice('role','Responsibility',OFFICE_ROLES);
    passwordBox();submit('Appoint officer');
 }
 if($registrar){
    echo '<h3>Engineering duties</h3>';
    $scopes=[];
    foreach(query("SELECT * FROM office_cases WHERE status IN ('preparing','review','changes','accepted','held')") as $w)$scopes[$w['id']]=scopeName($w);
    if(!$scopes){blank('Check the authority and licence of a proposed case first.');go('reviews','Open reviews');}
    else{beginForm('grant');choice('ref','Member',$eligible);choice('role','Responsibility',CASE_ROLES);choice('scope','Case and edition',$scopes);
        tick('qualified','I checked competence and conflicts for this exact scope.');submit('Assign case');}
 }
}
?>
</section></div>
<?php elseif($section==='reviews'): ?>
<?php if(!$focus): ?>
<div class="split"><section><h2>Review cases</h2>
<p>Each case covers a single subject and revision. Create a separate case for a different edition or component.</p>
<?php workList(visibleWork($id,$registrar)); ?>
</section><section class="sheet"><h2>Propose a case</h2><p>Use wording suitable for public release. Only the review group and its registrars can see the proposal here.</p>
<?php beginForm('propose');input('project','Catalogue ID',70,'text','swbpipe');input('title','Resource name',90);
input('subject','Component or subject',130,'text','Open Manual');input('edition','Exact edition or source revision',90);
choice('kind','Resource type',array_combine(REVIEW_TYPES,REVIEW_TYPES));input('discipline','Discipline',90);
input('source','Public source URL',500,'url');input('licence','Licence',80);input('claim','Claim to examine',700,'textarea');
tick('authorized','I own this resource or represent the responsible team. The resource is publicly available under the stated licence.');
submit('Propose for private review'); ?>
</section></div>
<?php else: ?>
<?php $case=one('SELECT * FROM office_cases WHERE id=?',[$focus]);if(!$case||!hasWork($id,$case)): ?>
<p class="empty">This case is unavailable.</p><?php go('reviews','Return to reviews'); ?>
<?php else: require __DIR__.'/case.php';endif; ?>
<?php endif; ?>
<?php elseif($section==='decisions'): ?>
<h2>Publication decisions</h2>
<p>Only technically accepted packets are eligible for a release decision. Open a case to inspect its exact public fields. Authorization creates a private handoff. The public register changes only after a separate release.</p>
<?php workList(query("SELECT * FROM office_cases WHERE status IN ('accepted','authorized','held') ORDER BY id DESC")->fetchAll()); ?>
<?php elseif($section==='audit'): ?>
<h2>Private history</h2><p>Account actions are recorded in UTC. Invitation codes, credentials and the text of private findings are excluded.</p>
<?php
$before=max(0,(int)($_GET['before']??0));
$history=query("SELECT l.*,a.handle FROM office_log l JOIN accounts a ON a.id=l.actor WHERE (CAST(? AS INTEGER)=0 OR l.id<?) ORDER BY l.id DESC LIMIT 51",[$before,$before])->fetchAll();
if(!$history)blank('No recorded actions.');
foreach(array_slice($history,0,50) as $h){
 rowStart($h['event'],$h['handle'].' · '.stamp((int)$h['created']));
 echo '<small>'.out(ucfirst($h['entity'])).' #'.(int)$h['ref'].($h['member']?' · Account #'.(int)$h['member']:'').'</small>';rowEnd();
}
if(count($history)>50)echo '<a href="?office=audit&amp;before='.(int)$history[49]['id'].'">Earlier actions →</a>';
?>
<?php endif; ?>
