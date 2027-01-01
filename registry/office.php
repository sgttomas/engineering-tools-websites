<?php
declare(strict_types=1);
// This file and its database live outside both document roots.
if (!defined('ET_SITE') || ET_SITE !== 'org') exit;

const OFFICE_ROLES = ['administrator'=>'Administrator','registrar'=>'Registrar'];
const CASE_ROLES = ['maintainer'=>'Maintainer','reviewer'=>'Reviewer','approver'=>'Approving engineer'];
const REVIEW_TYPES = ['Applications','Components','Builder tools','Reference libraries','Models','Training datasets'];
const STEPS = ['proposed'=>'Proposed','preparing'=>'Preparing evidence','review'=>'Under review',
    'changes'=>'Changes requested','accepted'=>'Awaiting release decision','declined'=>'Declined',
    'authorized'=>'Handoff authorized','held'=>'On hold'];

function officeSchema(): void {
    global $db;
    $db->exec("PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS office_founder(singleton INTEGER PRIMARY KEY CHECK(singleton=1), account INTEGER UNIQUE REFERENCES accounts);
    CREATE TABLE IF NOT EXISTS office_people(
        account INTEGER PRIMARY KEY REFERENCES accounts, blocked INTEGER NOT NULL DEFAULT 0,
        verified_until INTEGER DEFAULT 0, verifier INTEGER REFERENCES accounts, basis TEXT);
    CREATE TABLE IF NOT EXISTS office_nominees(
        id INTEGER PRIMARY KEY, sponsor INTEGER REFERENCES accounts, name TEXT, regulator TEXT,
        number TEXT, reason TEXT, state TEXT, checked_by INTEGER REFERENCES accounts, basis TEXT, created INTEGER);
    CREATE TABLE IF NOT EXISTS office_invites(
        id INTEGER PRIMARY KEY, nomination INTEGER REFERENCES office_nominees, issuer INTEGER REFERENCES accounts,
        digest TEXT UNIQUE, expires INTEGER, revoked INTEGER, claimed INTEGER UNIQUE REFERENCES accounts);
    CREATE UNIQUE INDEX IF NOT EXISTS office_open_invite ON office_invites(nomination) WHERE revoked IS NULL AND claimed IS NULL;
    CREATE TABLE IF NOT EXISTS office_cases(
        id INTEGER PRIMARY KEY, creator INTEGER REFERENCES accounts, project TEXT, title TEXT, subject TEXT,
        edition TEXT, kind TEXT, discipline TEXT, source TEXT, licence TEXT, claim TEXT, status TEXT,
        eligibility TEXT, edition_no INTEGER NOT NULL DEFAULT 0, created INTEGER);
    CREATE TABLE IF NOT EXISTS office_grants(
        id INTEGER PRIMARY KEY, account INTEGER REFERENCES accounts, role TEXT, scope INTEGER,
        issuer INTEGER REFERENCES accounts, created INTEGER, revoked INTEGER);
    CREATE UNIQUE INDEX IF NOT EXISTS office_active_grant ON office_grants(account,role,scope) WHERE revoked IS NULL;
    CREATE TABLE IF NOT EXISTS office_packets(
        work INTEGER REFERENCES office_cases, edition_no INTEGER, author INTEGER REFERENCES accounts,
        public_id TEXT UNIQUE, summary TEXT, limits TEXT, evidence TEXT, method TEXT, created INTEGER,
        PRIMARY KEY(work,edition_no));
    CREATE TABLE IF NOT EXISTS office_findings(
        id INTEGER PRIMARY KEY, work INTEGER REFERENCES office_cases, edition_no INTEGER,
        appointment INTEGER REFERENCES office_grants, verdict TEXT, note TEXT, created INTEGER,
        UNIQUE(work,edition_no,appointment));
    CREATE TABLE IF NOT EXISTS office_comments(
        id INTEGER PRIMARY KEY, work INTEGER REFERENCES office_cases, author INTEGER REFERENCES accounts,
        body TEXT, created INTEGER);
    CREATE TABLE IF NOT EXISTS office_releases(
        work INTEGER REFERENCES office_cases, edition_no INTEGER, author INTEGER REFERENCES accounts,
        record TEXT, created INTEGER, PRIMARY KEY(work,edition_no));
    CREATE TABLE IF NOT EXISTS office_log(
        id INTEGER PRIMARY KEY, actor INTEGER REFERENCES accounts, event TEXT, entity TEXT, ref INTEGER,
        member INTEGER REFERENCES accounts, created INTEGER);
    CREATE TRIGGER IF NOT EXISTS office_log_no_update BEFORE UPDATE ON office_log BEGIN SELECT RAISE(ABORT,'History is append-only'); END;
    CREATE TRIGGER IF NOT EXISTS office_log_no_delete BEFORE DELETE ON office_log BEGIN SELECT RAISE(ABORT,'History is append-only'); END;");
}
function one(string $sql, array $args=[]): ?array {
    return query($sql,$args)->fetch() ?: null;
}
function officeRequire(bool $ok, string $error='That action is unavailable for this account or the record has changed.'): void {
    if (!$ok) throw new DomainException($error);
}
function textField(string $name, int $limit=180): string {
    $s=trim(field($name));
    officeRequire($s!=='' && preg_match('//u',$s)===1 && strlen($s)<=$limit*4 &&
        preg_match_all('/./us',$s)<=$limit && !preg_match('/[\x00-\x08\x0b\x0c\x0e-\x1f]/',$s),
        'Check the required fields and length limits.');
    return $s;
}
function publicAddress(string $name): string {
    $url=textField($name,500);
    $parts=parse_url($url);
    officeRequire(filter_var($url,FILTER_VALIDATE_URL)!==false && ($parts['scheme']??'')==='https'
        && !array_intersect(['query','user','pass','fragment'],array_keys($parts)) && strpos($parts['host']??'','.')!==false,
        'Provide a public HTTPS address without login information, query parameters or a fragment.');
    return $url;
}
function audit(int $actor, string $event, string $entity, int $ref, ?int $member=null): void {
    query('INSERT INTO office_log(actor,event,entity,ref,member,created) VALUES(?,?,?,?,?,?)',
        [$actor,$event,$entity,$ref,$member,time()]);
}
function latestId(): int { global $db;return (int)$db->lastInsertId(); }
function founder(int $id): bool {
    return (bool)one('SELECT 1 FROM office_founder WHERE account=?',[$id]);
}
function canFound(array $account): bool {
    if (one('SELECT 1 FROM office_founder')) return false;
    $file=__DIR__.'/org/founder.json';
    if(!is_file($file) || empty($account['invitation'])) return false;
    $allowed=json_decode(file_get_contents($file),true);
    return !empty($allowed['invitation_sha256']) && ($allowed['handle']??null)===$account['handle']
        && hash_equals($allowed['invitation_sha256'],$account['invitation']);
}
function blocked(int $id): bool {
    return (bool)one('SELECT 1 FROM office_people WHERE account=? AND blocked=1',[$id]);
}
function verified(int $id): bool {
    return (bool)one('SELECT 1 FROM office_people WHERE account=? AND blocked=0 AND verified_until>?',[$id,time()]);
}
function appointment(int $id, string $role, int $scope=0): ?array {
    return one('SELECT g.* FROM office_grants g JOIN office_people p ON p.account=g.account
        WHERE g.account=? AND g.role=? AND g.scope=? AND g.revoked IS NULL AND p.blocked=0 AND p.verified_until>?',
        [$id,$role,$scope,time()]);
}
function staff(int $id,string $role): bool {
    return isset(OFFICE_ROLES[$role]) && (founder($id) || appointment($id,$role)!==null);
}
function member(int $id): bool {return verified($id)||founder($id);}
function hasWork(int $id, array $work): bool {
    return member($id) && (staff($id,'registrar') || (int)$work['creator']===$id ||
        (bool)one('SELECT 1 FROM office_grants WHERE account=? AND scope=? AND revoked IS NULL',[$id,$work['id']]));
}
function rightToView(int $id,string $area): bool {
    if(blocked($id))return false;
    switch ($area) {
        case 'overview': return true;
        case 'nominations': case 'reviews':return member($id);
        case 'invitations':return staff($id,'registrar');
        case 'members':case 'appointments':case 'audit':return staff($id,'registrar')||staff($id,'administrator');
        case 'decisions':return founder($id);
    }
    return false;
}
function enrolledInvite(string $hash,string $name,string $regulator,string $number): ?array {
    $row=one("SELECT i.id,i.nomination,i.issuer,n.name,n.regulator,n.number FROM office_invites i JOIN office_nominees n ON n.id=i.nomination
        WHERE i.digest=? AND i.claimed IS NULL AND i.revoked IS NULL AND i.expires>? AND n.state='invited'",[$hash,time()]);
    if(!$row || !staff((int)$row['issuer'],'registrar'))return null;
    $match=static fn($v)=>strtolower(preg_replace('/\s+/u',' ',trim($v)));
    foreach(['name'=>$name,'regulator'=>$regulator,'number'=>$number] as $k=>$v) {
        if($match($v)!==$match($row[$k]))return null;
    }
    return $row;
}
function claimInvite(array $invite,int $newId): void {
    $q=query('UPDATE office_invites SET claimed=?,digest=NULL WHERE id=? AND claimed IS NULL AND revoked IS NULL AND expires>?',
        [$newId,$invite['id'],time()]);
    officeRequire($q->rowCount()===1,'The invitation is no longer active.');
    query("UPDATE office_nominees SET state='joined',number='',reason='',name='',regulator='' WHERE id=?",[$invite['nomination']]);
    audit($newId,'Accepted invitation','invitation',(int)$invite['id'],$newId);
}
function nomineeAction(int $id,string $op,int $ref): ?string {
    if($op==='nominate'){
        officeRequire(field('consent')==='yes','Obtain the nominee’s consent first.');
        officeRequire(member($id));
        query("INSERT INTO office_nominees(sponsor,name,regulator,number,reason,state,created)
            VALUES (?,?,?,?,?,'nominated',?)",[$id,textField('name',100),textField('regulator',120),textField('number',80),textField('reason',500),time()]);
        audit($id,'Nominated professional','nomination',latestId());return null;
    }
    officeRequire(staff($id,'registrar'));
    $n=one('SELECT * FROM office_nominees WHERE id=?',[$ref]);
    officeRequire($n!==null);
    if($op==='screen'){
        officeRequire($n['state']==='nominated' && field('checked')==='yes');
        officeRequire(!one('SELECT 1 FROM accounts WHERE lower(trim(regulator))=lower(?) AND lower(trim(number))=lower(?)',
            [$n['regulator'],$n['number']]),'An account already has this professional registration. Review the existing member instead.');
        query("UPDATE office_nominees SET state='checked',basis=?,checked_by=? WHERE id=?",[textField('basis',300),$id,$ref]);
        audit($id,'Checked nomination','nomination',$ref);
    }elseif($op==='decline_nomination'){
        officeRequire(in_array($n['state'],['checked','nominated'],true));
        query("UPDATE office_nominees SET state='declined',number='',reason='',name='',regulator='',basis=NULL WHERE id=?",[$ref]);
        audit($id,'Closed nomination','nomination',$ref);
    }elseif($op==='issue'){
        officeRequire(in_array($n['state'],['checked','invited'],true));
        $days=(int)field('days');
        officeRequire(in_array($days,[1,3,7,14],true));
        $existing=one('SELECT * FROM office_invites WHERE nomination=? AND revoked IS NULL AND claimed IS NULL',[$ref]);
        if($existing){
            officeRequire($existing['expires']<=time(),'Revoke the active invitation before issuing another.');
            query('UPDATE office_invites SET revoked=?,digest=NULL WHERE id=?',[time(),$existing['id']]);
            audit($id,'Retired expired invitation','invitation',(int)$existing['id']);
        }
        $expires=time()+$days*86400;
        if(!founder($id)) {
            $validity=one('SELECT verified_until FROM office_people WHERE account=?',[$id]);
            officeRequire($validity && $expires<=(int)$validity['verified_until'],'Choose a duration within your current verification period.');
        }
        $code=bin2hex(random_bytes(20));
        query('INSERT INTO office_invites(nomination,issuer,digest,expires) VALUES(?,?,?,?)',
            [$ref,$id,hash('sha256',$code),$expires]);
        audit($id,'Issued invitation','invitation',latestId());
        query("UPDATE office_nominees SET state='invited' WHERE id=?",[$ref]);
        return $code;
    }elseif($op==='revoke_invite'){
        $inv=one('SELECT id FROM office_invites WHERE nomination=? AND revoked IS NULL AND claimed IS NULL',[$ref]);
        officeRequire($inv!==null && (int)$inv['id']===(int)field('invite_id'));
        query('UPDATE office_invites SET revoked=?,digest=NULL WHERE id=?',[time(),$inv['id']]);
        query("UPDATE office_nominees SET state='checked' WHERE id=?",[$ref]);
        audit($id,'Revoked invitation','invitation',(int)$inv['id']);
    }else officeRequire(false);
    return null;
}
function closeIssuerInvites(int $actor,int $issuer): void {
    $open=query('SELECT id,nomination FROM office_invites WHERE issuer=? AND claimed IS NULL AND revoked IS NULL',[$issuer])->fetchAll();
    foreach($open as $invite) {
        query('UPDATE office_invites SET digest=NULL,revoked=? WHERE id=?',[time(),$invite['id']]);
        query("UPDATE office_nominees SET state='checked' WHERE id=?",[$invite['nomination']]);
        audit($actor,'Revoked outstanding invitation','invitation',(int)$invite['id'],$issuer);
    }
}
function revokeGrants(int $actor,int $subject): void {
    if(!founder($subject))closeIssuerInvites($actor,$subject);
    foreach(query('SELECT id,role FROM office_grants WHERE account=? AND revoked IS NULL',[$subject]) as $g){
        audit($actor,'Revoked '.$g['role'],'appointment',(int)$g['id'],$subject);
    }
    query('UPDATE office_grants SET revoked=? WHERE account=? AND revoked IS NULL',[time(),$subject]);
    query('UPDATE accounts SET generation=generation+1 WHERE id=?',[$subject]);
}
function membershipAction(int $id,string $op,int $ref): void {
    officeRequire($ref!==$id && (bool)one('SELECT 1 FROM accounts WHERE id=?',[$ref]),
        'A different authorized officer must act on this account.');
    query('INSERT OR IGNORE INTO office_people(account) VALUES(?)',[$ref]);
    if($op==='suspend'||$op==='restore'){
        officeRequire(staff($id,'administrator') && !founder($ref));
        officeRequire(blocked($ref)===($op==='restore'));
        query('UPDATE office_people SET blocked=?,verified_until=0 WHERE account=?',[(int)($op==='suspend'),$ref]);
        revokeGrants($id,$ref);
        audit($id,$op==='suspend'?'Suspended account':'Restored pending account','member',$ref);
    }else{
        officeRequire(staff($id,'registrar')&&!blocked($ref));
        if($op==='verify'){
            $date=DateTimeImmutable::createFromFormat('!Y-m-d',field('until'),new DateTimeZone('UTC'));
            officeRequire($date && $date->format('Y-m-d')===field('until') && $date->getTimestamp()+86400>time()
                && $date->getTimestamp()<time()+366*86400,'Choose a future verification date within one year.');
            officeRequire(field('checked')==='yes','Confirm the independent professional check.');
            $basis=textField('basis',300);
            if(!verified($ref))revokeGrants($id,$ref);
            query('UPDATE office_people SET verified_until=?,verifier=?,basis=? WHERE account=?',
                [$date->getTimestamp()+86400,$id,$basis,$ref]);
            audit($id,'Recorded professional verification','member',$ref);
        }elseif($op==='hold'){
            query('UPDATE office_people SET verified_until=0,verifier=?,basis=? WHERE account=?',[$id,textField('basis',300),$ref]);
            revokeGrants($id,$ref);
            audit($id,'Withdrew verification and appointments','member',$ref);
        }else officeRequire(false);
    }
}
function grantAction(int $id,string $op,int $ref): void {
    if($op==='revoke_role'){
        $g=one('SELECT * FROM office_grants WHERE id=? AND revoked IS NULL',[$ref]);
        officeRequire($g && (int)$g['account']!==$id && (isset(OFFICE_ROLES[$g['role']])?
            staff($id,'administrator'):staff($id,'registrar')));
        if($g['role']==='registrar' && !founder((int)$g['account']))closeIssuerInvites($id,(int)$g['account']);
        query('UPDATE office_grants SET revoked=? WHERE id=?',[time(),$ref]);
        audit($id,'Revoked '.$g['role'],'appointment',$ref,(int)$g['account']);return;
    }
    $role=field('role');$scope=(int)field('scope');
    officeRequire(verified($ref)&&$id!==$ref,'Select a different, currently verified member.');
    if(isset(OFFICE_ROLES[$role])){
        officeRequire($scope===0 && staff($id,'administrator') && !founder($ref));
    }else{
        officeRequire(field('qualified')==='yes','Confirm the competence and conflict check.');
        officeRequire(staff($id,'registrar') && isset(CASE_ROLES[$role]) && $scope>0);
        $w=one('SELECT * FROM office_cases WHERE id=?',[$scope]);
        officeRequire($w && !in_array($w['status'],['proposed','declined','authorized'],true));
        officeRequire($role==='maintainer'||(int)$w['creator']!==$ref,'A proposer cannot review or approve their own work.');
        officeRequire(!one('SELECT 1 FROM office_grants WHERE scope=? AND account=? AND role<>?',[$scope,$ref,$role]),
            'This member already holds or held a different responsibility for this case.');
    }
    officeRequire(!appointment($ref,$role,$scope),'This appointment already exists.');
    query('INSERT INTO office_grants(account,role,scope,issuer,created) VALUES(?,?,?,?,?)',[$ref,$role,$scope,$id,time()]);
    audit($id,'Appointed '.$role,'appointment',latestId(),$ref);
}

function workAt(int $id): array {
    $row=one('SELECT * FROM office_cases WHERE id=?',[$id]);
    officeRequire($row!==null);
    return $row;
}
function packet(array $w): ?array {
    return one('SELECT * FROM office_packets WHERE work=? AND edition_no=?',[$w['id'],$w['edition_no']]);
}
function supported(array $w,bool $decision=false): bool {
    $p=packet($w);
    if(!$p||!appointment((int)$p['author'],'maintainer',(int)$w['id']))return false;
    $checked=0;$approved=0;
    $grants=query("SELECT g.*, p.verified_until, p.blocked, f.verdict FROM office_grants g
        LEFT JOIN office_people p ON p.account=g.account
        LEFT JOIN office_findings f ON f.appointment=g.id AND f.work=g.scope AND f.edition_no=?
        WHERE g.scope=? AND g.revoked IS NULL",[$w['edition_no'],$w['id']]);
    foreach($grants as $g){
        if($g['role']==='maintainer')continue;
        if($g['blocked']||$g['verified_until']<=time())return false;
        if($g['role']==='reviewer'){
            if($g['verdict']!=='support')return false;
            ++$checked;
        }elseif($g['role']==='approver'&&$g['verdict']==='accept')++$approved;
    }
    return $checked>0 && (!$decision||$approved===1);
}
// Only deliberately public fields, never an account row, annotation or finding.
function releaseRecord(array $w): array {
    $p=packet($w);
    officeRequire($p!==null);
    return ['id'=>$p['public_id'],'projectId'=>$w['project'],
        'name'=>$w['title'],'subtitle'=>$w['subject'],'type'=>$w['kind'],'version'=>$w['edition'],
        'stage'=>'Admitted','record'=>'https://engineering-tools.org/#finding/'.$p['public_id'],'url'=>$w['source'],'licence'=>$w['licence'],'summary'=>$p['summary'],
        'limitations'=>$p['limits'],'evidence'=>$p['evidence']];
}
function proposedWork(int $id): int {
    officeRequire(member($id) && field('authorized')==='yes','Confirm you represent the project owner.');
    $project=textField('project',70);
    officeRequire((bool)preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/D',$project),'Use the catalogue ID, such as swbpipe.');
    officeRequire(in_array(field('kind'),REVIEW_TYPES,true));
    $edition=textField('edition',90);
    officeRequire(!in_array(strtolower($edition),['latest','main','master','current','head','unknown','tbd','in development'],true),
        'Use a specific revision, release or edition.');
    query("INSERT INTO office_cases(creator,project,title,subject,edition,kind,discipline,source,licence,claim,status,created)
        VALUES (?,?,?,?,?,?,?,?,?,?,'proposed',?)",[$id,$project,textField('title',90),textField('subject',130),
        $edition,field('kind'),textField('discipline',90),publicAddress('source'),textField('licence',80),textField('claim',700),time()]);
    $ref=latestId();
    audit($id,'Proposed a case and attested authority','case',$ref);
    return $ref;
}
function reviewAction(int $id,string $op,int $ref): void {
    $w=workAt($ref);$state=$w['status'];$n=(int)$w['edition_no'];
    officeRequire(hasWork($id,$w) && (string)$n===field('edition_no') && $state===field('state'),
        'This case changed or is no longer assigned to you. Reopen it to see the current state.');
    if($op==='comment'){
        query('INSERT INTO office_comments(work,author,body,created) VALUES(?,?,?,?)',[$ref,$id,textField('note',1500),time()]);
        audit($id,'Added private note','case',$ref);return;
    }
    if($op==='eligible'){
        officeRequire($state==='proposed' && staff($id,'registrar') && $id!==(int)$w['creator'] && field('checked')==='yes');
        query('UPDATE office_cases SET eligibility=? WHERE id=?',[textField('basis',400),$ref]);
        $next='preparing';$event='Checked project authority and licence';
    }elseif($op==='prepare'){
        officeRequire(in_array($state,['preparing','changes'],true) && appointment($id,'maintainer',$ref));
        ++$n;
        query('INSERT INTO office_packets(work,edition_no,author,public_id,summary,limits,evidence,method,created)
               VALUES (?,?,?,?,?,?,?,?,?)',[$ref,$n,$id,'review-'.bin2hex(random_bytes(10)),textField('summary',600),textField('limits',600),
            publicAddress('evidence'),textField('method',1500),time()]);
        $next='review';$event='Submitted evidence';
    }elseif(in_array($op,['finding','decide'],true)){
        $isReview=$op==='finding';
        $grant=appointment($id,$isReview?'reviewer':'approver',$ref);
        officeRequire($grant && $state==='review' && $id!==(int)$w['creator'] && field('independent')==='yes');
        $verdict=field('verdict');
        if($isReview){
            officeRequire(in_array($verdict,['support','changes'],true));
            $next=($verdict==='support')?'review':'changes';
        }else{
            officeRequire(supported($w) && in_array($verdict,['accept','decline','changes'],true),
                'All active assigned reviewers must support this evidence first.');
            $next=['accept'=>'accepted','decline'=>'declined','changes'=>'changes'][$verdict];
        }
        officeRequire(!one('SELECT 1 FROM office_findings WHERE work=? AND edition_no=? AND appointment=?',[$ref,$n,$grant['id']]),
            'A finding already exists for this assignment.');
        query('INSERT INTO office_findings(work,edition_no,appointment,verdict,note,created) VALUES(?,?,?,?,?,?)',
            [$ref,$n,$grant['id'],$verdict,textField('note',2000),time()]);
        $event=($isReview?'Reviewer finding':'Engineering decision').' · '.$verdict;
    }elseif($op==='rework'){
        officeRequire(staff($id,'registrar') && in_array($state,['review','accepted','held'],true));
        query('INSERT INTO office_comments(work,author,body,created) VALUES(?,?,?,?)',[$ref,$id,textField('note',600),time()]);
        $next='changes';$event='Returned for new evidence';
    }elseif($op==='hold_release'){
        officeRequire(founder($id) && in_array($state,['accepted','authorized'],true));
        $next='held';$event='Stopped publication handoff';
    }elseif($op==='authorize'){
        officeRequire(founder($id) && $state==='accepted' && supported($w,true) && field('approved')==='yes',
            'An active engineering decision and explicit approval of the public fields are required.');
        query('INSERT INTO office_releases(work,edition_no,author,record,created) VALUES(?,?,?,?,?)',
            [$ref,$n,$id,json_encode(releaseRecord($w),JSON_THROW_ON_ERROR|JSON_UNESCAPED_SLASHES|JSON_PRETTY_PRINT),time()]);
        $next='authorized';$event='Authorized publication handoff';
    }else officeRequire(false);
    query('UPDATE office_cases SET status=?,edition_no=? WHERE id=?',[$next,$n,$ref]);
    audit($id,$event.' · packet '.$n,'case',$ref);
}
function officeTransaction(array $user,string $op,string &$section,int &$focus): ?string {
    global $db;
    $id=(int)$user['id'];$ref=(int)field('ref');
    $secret=null;
    $db->exec('BEGIN IMMEDIATE');
    try{
        if(in_array($op,['hold','suspend','restore','decline_nomination'],true)) officeRequire(field('confirm')==='yes');
        officeRequire(!blocked($id) && (bool)one('SELECT 1 FROM accounts WHERE id=? AND generation=?',[$id,$user['generation']]));
        if($op==='activate'){
            officeRequire(canFound($user) && field('confirm')==='yes');
            query('INSERT INTO office_founder(singleton,account) VALUES(1,?)',[$id]);
            audit($id,'Accepted founding administrator and registrar duties','member',$id);
            $section='overview';
        }elseif(in_array($op,['nominate','screen','issue','revoke_invite','decline_nomination'],true)){
            $secret=nomineeAction($id,$op,$ref);
            $section=in_array($op,['issue','revoke_invite','screen'],true)?'invitations':'nominations';
        }elseif(in_array($op,['verify','hold','suspend','restore'],true)){
            membershipAction($id,$op,$ref);$section='members';
        }elseif(in_array($op,['grant','revoke_role'],true)){
            grantAction($id,$op,$ref);$section='appointments';
        }elseif($op==='propose'){
            $focus=proposedWork($id);$section='reviews';
        }else{
            reviewAction($id,$op,$ref);
            $focus=$ref;$section='reviews';
        }
        $db->exec('COMMIT');
        return $secret;
    }catch(Throwable $error){
        $db->exec('ROLLBACK');
        throw $error;
    }
}
