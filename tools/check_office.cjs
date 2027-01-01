// Offline integration exercise. No host data, credentials or network connections.
const { PHP } = require('@php-wasm/universal');
const { loadNodeRuntime } = require('@php-wasm/node');
const { randomBytes, createHash } = require('node:crypto');
const fs = require('node:fs'),
  path = require('node:path'),
  assert = require('node:assert/strict');
const repo = path.resolve(__dirname, '..'),
  root = '/app/.et-accounts';
const read = (name) => fs.readFileSync(path.join(repo, name));
const random = () => randomBytes(20).toString('hex');
const fingerprint = (value) => createHash('sha256').update(value).digest('hex');
async function fixture() {
  const php = new PHP(await loadNodeRuntime('8.3', { emscriptenOptions: { processId: 89 } }));
  for (const d of ['/app', '/app/org', '/app/dev', root, root + '/org', root + '/dev']) php.mkdir(d);
  for (const file of ['portal', 'office', 'desk', 'case', 'sections'])
    php.writeFile(root + '/' + file + '.php', read('registry/' + file + '.php'));
  for (const site of ['dev', 'org'])
    php.writeFile('/app/' + site + '/account.php', read(site + '/account.php'));
  const invitation = random();
  php.writeFile(
    root + '/org/invitations.json',
    JSON.stringify({ [fingerprint(invitation)]: Math.ceil(Date.now() / 1000) + 600 }),
  );
  php.writeFile(
    root + '/org/founder.json',
    JSON.stringify({ handle: 'founder', invitation_sha256: fingerprint(invitation) }),
  );
  const users = {};
  const person = (handle) => ({
    name: 'Member ' + handle,
    regulator: 'Example regulator',
    number: 'TEST-' + handle,
  });
  function add(handle, site = 'org') {
    return (users[handle] = { site, handle, pass: random(), cookie: '', csrf: '', ...person(handle) });
  }
  async function request(actor, query = '', data, expect = 200) {
    const { site } = actor,
      host = 'engineering-tools.' + site;
    const headers = {
      host,
      origin: 'https://' + host,
      cookie: actor.cookie,
      'content-type': 'application/x-www-form-urlencoded',
    };
    const body = data
      ? Buffer.from(new URLSearchParams({ csrf: actor.csrf, ...data }).toString())
      : undefined;
    const result = await php.run({
      scriptPath: '/app/' + site + '/account.php',
      relativeUri: '/account.php' + query,
      protocol: 'https',
      method: data ? 'POST' : 'GET',
      headers,
      body,
      server: {
        HTTP_HOST: host,
        HTTP_ORIGIN: 'https://' + host,
        REMOTE_ADDR: '127.0.0.' + (Object.keys(users).indexOf(actor.handle) + 1),
      },
    });
    if (result.errors) throw Error(result.errors.split('\n')[0]);
    if (result.headers['set-cookie']) actor.cookie = result.headers['set-cookie'].at(-1).split(';')[0];
    const text = result.text;
    actor.csrf = text.match(/name="csrf" value="([a-f0-9]+)"/)?.[1] || actor.csrf;
    const dest = result.headers.location?.[0];
    if (expect !== null)
      assert.equal(
        result.httpStatusCode,
        expect,
        'unexpected response for ' +
          (data?.op || query || 'account') +
          ' ' +
          (text.match(/role="alert">([^<]+)/)?.[1] || ''),
      );
    return { text, dest, status: result.httpStatusCode, headers: result.headers };
  }
  async function create(user, code, valid = true) {
    await request(user, '?register');
    const result = await request(
      user,
      '?register',
      {
        handle: user.handle,
        fullname: user.name,
        regulator: user.regulator,
        number: user.number,
        invite: code,
        password: user.pass,
        confirm: user.pass,
      },
      valid ? 303 : 200,
    );
    if (!valid) {
      assert.match(result.text, /Check your invitation/);
      return;
    }
    assert.match((await request(user)).text, /Save your recovery code/);
  }
  async function view(user, tab = 'overview', ref) {
    return (await request(user, '?office=' + tab + (ref ? '&item=' + ref : ''))).text;
  }
  async function act(user, op, fields = {}, expected = 'saved', tab = 'overview') {
    const res = await request(user, '?office=' + tab, { op, ...fields }, expected === 'saved' ? 303 : 200);
    if (expected === 'denied') {
      assert.match(res.text, /role="alert"/);
      assert(!res.text.includes('class="secret"'));
    }
    if (expected === 'saved') return (await request(user, res.dest.slice('/account.php'.length))).text;
    return res.text;
  }
  async function login(user) {
    await request(user);
    await request(user, '', { handle: user.handle, password: user.pass }, 303);
    await request(user);
  }
  async function unlock(user) {
    return act(user, 'unlock', { passphrase: user.pass });
  }
  async function appoint(user, ref, role, scope = 0, expect = 'saved') {
    return act(user, 'grant', { ref, role, scope, qualified: 'yes', passphrase: user.pass }, expect);
  }
  async function verify(user, subject, expected = 'saved') {
    return act(
      user,
      'verify',
      {
        ref: subject,
        until: new Date(Date.now() + 86400000 * 30).toISOString().slice(0, 10),
        basis: 'PRIVATE regulator note',
        checked: 'yes',
      },
      expected,
    );
  }
  async function setup() {
    const founder = add('founder');
    await create(founder, invitation);
    assert.match(await view(founder), /Accept the founding appointment/);
    assert.match(
      await act(founder, 'activate', { passphrase: founder.pass, confirm: 'yes' }),
      /Bring in a second professional/,
    );
    return founder;
  }
  return { php, users, add, request, create, act, login, view, unlock, verify, appoint, setup, person };
}
async function run() {
  const { php, add, request, create, act, login, view, unlock, verify, appoint, setup } = await fixture();
  try {
    const founder = await setup();
    await verify(founder, 1, 'denied');
    await appoint(founder, 1, 'reviewer', 1, 'denied');
    const dev = add('contributor', 'dev');
    await create(dev, '');
    assert(!(await view(dev)).includes('Registrar’s Office'));
    await request(add('visitor'), '?office=overview', null, 303);
    async function join(handle, ref) {
      const member = add(handle);
      const profile = {
        name: member.name,
        regulator: member.regulator,
        number: member.number,
        reason: 'PRIVATE reason',
        consent: 'yes',
      };
      await act(founder, 'nominate', profile);
      await act(founder, 'issue', { ref, days: 3 }, 'denied');
      await act(founder, 'screen', { ref, basis: 'PRIVATE vetting record', checked: 'yes' });
      const issue = async () => {
        const html = await act(founder, 'issue', { ref, days: 3 }, 'issued', 'invitations');
        const code = html.match(/<code id="oneCode">([a-f0-9]{40})<\/code>/)?.[1];
        assert(code);
        assert(!(await view(founder, 'invitations')).includes(code));
        return code;
      };
      let code = await issue();
      if (ref === 1) {
        await act(founder, 'revoke_invite', { ref, invite_id: 1 });
        await create(member, code, false);
        code = await issue();
        await create(add('different'), code, false);
      }
      if (ref === 2) {
        const expiry = await php.run({
          code: `<?php
      $db=new PDO('sqlite:/app/.et-accounts/org/accounts.sqlite3');
      echo $db->exec('UPDATE office_invites SET expires=0 WHERE nomination=2 AND claimed IS NULL');`,
        });
        assert.equal(expiry.text, '1');
        await create(member, code, false);
        code = await issue();
      }
      await create(member, code);
      if (ref === 1) await create(add('other'), code, false);
      assert.match(await view(member), /Verification pending/);
      await request(member, '?office=members', null, 403);
      await verify(founder, ref + 1);
      await login(member);
      await unlock(member);
      return member;
    }
    const registrar = await join('registrar', 1);
    await appoint(founder, 2, 'registrar');
    await verify(registrar, 1);
    await login(founder);
    await unlock(founder);
    const owner = await join('maintainer', 2),
      reviewer = await join('reviewer', 3),
      approver = await join('approver', 4);
    console.log(
      'Founder, consent, vetting, one-time invitations, membership and separate professional checks OK',
    );
    const proposal = {
      project: 'example-tool',
      title: 'Example tool',
      subject: 'Beam element',
      edition: '1.0.0',
      kind: 'Components',
      discipline: 'Structures',
      source: 'https://example.org/releases/1',
      licence: 'MIT',
      claim: 'PRIVATE test claim',
      authorized: 'yes',
    };
    await act(owner, 'propose', proposal);
    await act(owner, 'propose', { ...proposal, edition: '1.0.1' });
    const state = (state, edition_no = 0, other = {}) => ({ ref: 1, state, edition_no, ...other });
    await act(
      founder,
      'eligible',
      state('proposed', 0, { basis: 'PRIVATE authority evidence', checked: 'yes' }),
    );
    await appoint(founder, 3, 'maintainer', 1);
    await appoint(founder, 3, 'approver', 1, 'denied');
    await appoint(founder, 4, 'reviewer', 1);
    await appoint(founder, 4, 'approver', 1, 'denied');
    await appoint(founder, 5, 'approver', 1);
    assert(!(await view(reviewer, 'reviews', 2)).includes('PRIVATE test claim'));
    assert(!(await view(reviewer, 'reviews', 1)).includes('PRIVATE authority evidence'));
    await request(reviewer, '?office=audit', null, 403);
    const packet = {
      summary: 'Public summary',
      limits: 'Public exclusions',
      evidence: 'https://example.org/evidence',
      method: 'PRIVATE method',
    };
    await act(owner, 'prepare', state('preparing', 0, packet));
    const finding = { verdict: 'support', note: 'PRIVATE finding', independent: 'yes' };
    await act(approver, 'decide', state('review', 1, { ...finding, verdict: 'accept' }), 'denied');
    await act(reviewer, 'finding', state('review', 1, { ...finding, verdict: 'changes' }));
    await act(owner, 'prepare', state('changes', 1, packet));
    await act(reviewer, 'finding', state('review', 1, finding), 'denied');
    await act(reviewer, 'finding', state('review', 2, finding));
    await act(approver, 'decide', state('review', 2, { ...finding, verdict: 'accept' }));
    await act(founder, 'comment', state('accepted', 2, { note: 'PRIVATE discussion' }));
    const release = state('accepted', 2, { passphrase: founder.pass, approved: 'yes' });
    await act(founder, 'authorize', release);
    const url = '?office=decisions&item=1&download=1';
    await request(approver, url, null, 403);
    assert(!JSON.parse((await request(founder, '?api=me')).text).roles);
    const exported = (await request(founder, url)).text;
    assert(!/PRIVATE|TEST-|regulator|founder|invitation/i.test(exported));
    assert.equal(JSON.parse(exported).version, '1.0.0');
    assert.equal(JSON.parse(exported).summary, packet.summary);
    assert.equal(JSON.parse(exported).stage, 'Admitted');
    assert.deepEqual(
      Object.keys(JSON.parse(exported)).sort(),
      [
        'id',
        'projectId',
        'name',
        'subtitle',
        'type',
        'version',
        'stage',
        'record',
        'url',
        'licence',
        'summary',
        'limitations',
        'evidence',
      ].sort(),
    );
    assert.equal(
      JSON.parse(exported).record,
      'https://engineering-tools.org/#finding/' + JSON.parse(exported).id,
    );
    await act(founder, 'revoke_role', { ref: 3 });
    assert(!(await view(reviewer, 'reviews', 1)).includes('PRIVATE test claim'));
    await request(founder, url, null, 403);
    const log = await view(founder, 'audit');
    assert.match(log, /Authorized publication handoff/);
    assert(!/PRIVATE |TEST-|[0-9a-f]{40}<\/code>/.test(log));
    await act(founder, 'suspend', { ref: 5, confirm: 'yes' });
    await request(approver, '?office=reviews', null, 303);
    await act(founder, 'restore', { ref: 5, confirm: 'yes' });
    await login(approver);
    assert.match(await view(approver), /Verification pending/);
    const waiting = add('awaiting');
    await act(registrar, 'nominate', {
      name: waiting.name,
      regulator: waiting.regulator,
      number: waiting.number,
      reason: 'Example practice',
      consent: 'yes',
    });
    await act(registrar, 'screen', { ref: 5, basis: 'Synthetic check only', checked: 'yes' });
    const issuePage = await act(registrar, 'issue', { ref: 5, days: 3 }, 'issued', 'invitations');
    const outstanding = issuePage.match(/<code id="oneCode">([a-f0-9]{40})<\/code>/)[1];
    await act(founder, 'revoke_role', { ref: 1 });
    await create(waiting, outstanding, false);
    await request(registrar, '?office=invitations', null, 403);
    await act(founder, 'lock');
    assert.match(await view(founder), /Unlock the office/);
    console.log(
      'Scoped assignments, revisions, release gate, private data separation, revocation and suspension OK',
    );
  } finally {
    php.exit();
  }
}
module.exports = { fixture };
if (require.main === module)
  run().catch((e) => {
    console.error(e.stack);
    process.exitCode = 1;
  });
