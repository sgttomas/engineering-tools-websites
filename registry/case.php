<?php
declare(strict_types=1);
if (!defined('ET_SITE') || ET_SITE!=='org' || empty($unlocked) || empty($case) || !hasWork($id,$case))exit;
$state=$case['status'];$packet=packet($case);$n=(int)$case['edition_no'];
$reviewer=appointment($id,'reviewer',$focus);$approver=appointment($id,'approver',$focus);
$maintainer=appointment($id,'maintainer',$focus);
?>
<div class="back"><?php go('reviews','All cases'); ?></div>
<section class="caseHead"><div><span class="eyebrow">Case #<?=$focus?> · <?=out($case['discipline'])?></span>
<h2><?=out($case['title'].' · '.$case['subject'])?></h2><p><?=out($case['edition'])?> · <?=out($case['kind'])?> · <?=out($case['licence'])?></p></div>
<?php tag(STEPS[$state]); ?></section>
<div class="split"><section>
<h3>Claim to examine</h3>
<p><?=out($case['claim'])?></p>
<a href="<?=out($case['source'])?>" rel="noreferrer" target="_blank">Source at <?=out(parse_url($case['source'],PHP_URL_HOST))?> ↗</a>
<?php if($state==='proposed' && $registrar): ?>
<section class="sheet"><h3>Eligibility</h3>
<?php if($case['creator']==$id): ?>
<p>Another registrar must check your proposal.</p>
<?php else: ?>
<p>Proposed by <?=out((string)query('SELECT handle FROM accounts WHERE id=?',[$case['creator']])->fetchColumn())?>. Check owner or representative authority, version, public access and licence.</p>
<?php beginForm('eligible',$focus,$case);input('basis','Private basis for the check',400);
tick('checked','I verified the submitter’s authority and the terms for this resource.');submit('Open for appointments');endif; ?>
</section>
<?php elseif($registrar && $case['eligibility']): ?>
<details><summary>Private eligibility check</summary><p><?=out($case['eligibility'])?></p></details>
<?php endif; ?>
<?php if($packet): ?>
<h3>Evidence packet <?=$n?></h3><p><?=out($packet['summary'])?></p>
<p><strong>Limitations</strong><br><?=out($packet['limits'])?></p>
<a href="<?=out($packet['evidence'])?>" rel="noreferrer" target="_blank">Evidence at <?=out(parse_url($packet['evidence'],PHP_URL_HOST))?> ↗</a>
<details open><summary>Private method and criteria</summary><p><?=out($packet['method'])?></p></details>
<?php endif; ?>
<?php if($maintainer && in_array($state,['preparing','changes'],true)): ?>
<section class="sheet"><h3>Prepare evidence</h3><p>New evidence requires fresh findings. The summary, limits and public evidence link may appear in a release.</p>
<?php beginForm('prepare',$focus,$case);input('summary','Public summary',600,'textarea');input('limits','Public limitations and exclusions',600,'textarea');
input('evidence','Public evidence URL',500,'url');
input('method','Private method, criteria, tolerances and execution path',1500,'textarea');
submit('Submit evidence for review'); ?>
</section>
<?php endif; ?>
<h3>Findings and engineering decisions</h3>
<?php
$findings=query('SELECT f.*,g.role,a.handle FROM office_findings f JOIN office_grants g ON g.id=f.appointment
    JOIN accounts a ON a.id=g.account WHERE f.work=? ORDER BY f.id DESC',[$focus])->fetchAll();
if(!$findings)blank('No findings recorded.');
foreach($findings as $f): ?>
<details <?=$f['edition_no']==$n?'open':''?>><summary>Packet <?=(int)$f['edition_no']?> · <?=out($f['handle'])?> · <?=out(ucfirst($f['verdict']))?></summary>
<small><?=out(CASE_ROLES[$f['role']])?> · <?=stamp((int)$f['created'])?></small><p><?=out($f['note'])?></p></details>
<?php endforeach; ?>
<?php if($state==='review' && ($reviewer||$approver)):
 $hasFinding=one('SELECT 1 FROM office_findings WHERE work=? AND edition_no=? AND appointment=?',[$focus,$n,($reviewer?:$approver)['id']]);
 if(!$hasFinding && ($reviewer||supported($case))): ?>
<section class="sheet"><h3><?=$reviewer?'Record your finding':'Engineering decision'?></h3>
<?php beginForm($reviewer?'finding':'decide',$focus,$case);
choice('verdict','Disposition',$reviewer?['support'=>'Support this claim','changes'=>'Request changes']:
    ['accept'=>'Accept within scope','changes'=>'Request changes','decline'=>'Decline']);
input('note','Private rationale, observations, discrepancies and limits',2000,'textarea');
tick('independent','I have no unresolved conflict and have examined this specific evidence packet.');
submit('Record decision'); ?>
</section>
<?php elseif($approver): blank('A current maintainer and support from all assigned reviewers are required.');endif;endif; ?>
<?php if($isFounder && in_array($state,['accepted','authorized','held'],true)): ?>
<section class="sheet public"><h3>Publication handoff</h3>
<p>Only the fields below will leave this office. Check the public wording, release rights, scope and edition. Private professional data must never appear in these fields.</p>
<pre><?=out(json_encode(releaseRecord($case),JSON_PRETTY_PRINT|JSON_UNESCAPED_SLASHES|JSON_UNESCAPED_UNICODE))?></pre>
<?php if(!supported($case,true)): ?>
<p>One or more required appointments or findings are no longer current. Handoff is blocked. Return the case for review.</p>
<?php elseif($state==='accepted'): ?>
<?php beginForm('authorize',$focus,$case);tick('approved','I authorize only these public fields for this version. I have checked for confidential material.');passwordBox();submit('Authorize handoff'); ?>
<?php elseif($state==='authorized'): ?>
<a href="?office=decisions&amp;item=<?=$focus?>&amp;download=1" download>Download authorized public JSON ↓</a>
<p>Publishing requires the separate website release process. Stopping a handoff blocks future downloads. It cannot recall exported files or withdraw an existing publication.</p>
<?php endif; ?>
<?php if(in_array($state,['accepted','authorized'],true)){
    beginForm('hold_release',$focus,$case);submit('Hold publication','outline');
} ?>
</section>
<?php endif; ?>
</section>
<section><div class="sheet"><h3>Assigned team</h3>
<?php $team=query('SELECT a.handle,a.id,g.role FROM office_grants g JOIN accounts a ON a.id=g.account WHERE scope=? AND revoked IS NULL',[$focus])->fetchAll();
if(!$team)blank('No appointments yet.');
foreach($team as $t){
    rowStart($t['handle'],CASE_ROLES[$t['role']]);if(!verified((int)$t['id']))tag('Inactive');rowEnd();
}
if($registrar && $state!=='proposed')go('appointments','Manage appointments');
?>
</div>
<?php if($registrar && in_array($state,['review','accepted','held'],true)): ?>
<details><summary>Return for new evidence</summary>
<?php beginForm('rework',$focus,$case);input('note','What needs to change?',600,'textarea');submit('Require fresh review','outline'); ?>
</details><?php endif; ?>
<?php if($n>1): ?><details><summary>Previous packets</summary>
<?php foreach(query('SELECT * FROM office_packets WHERE work=? AND edition_no<? ORDER BY edition_no DESC',[$focus,$n]) as $past): ?>
<h3>Packet <?=(int)$past['edition_no']?></h3><p><?=out($past['summary'])?></p><p><?=out($past['limits'])?></p>
<p><?=out($past['method'])?></p><a href="<?=out($past['evidence'])?>" target="_blank" rel="noreferrer">Evidence ↗</a>
<?php endforeach; ?></details><?php endif; ?>
<h3>Private discussion</h3><p>Visible to the proposer, assigned team and registrars.</p>
<?php foreach(query('SELECT c.*,a.handle FROM office_comments c JOIN accounts a ON a.id=c.author WHERE c.work=? ORDER BY c.id',[$focus]) as $note): ?>
<article class="comment"><small><?=out($note['handle'])?> · <?=stamp((int)$note['created'])?></small><p><?=out($note['body'])?></p></article>
<?php endforeach;
beginForm('comment',$focus,$case);input('note','Add a private note',1500,'textarea');submit('Add note','outline'); ?>
</section></div>
