# Account operations

Both sites use PHP with PDO SQLite and native server-side sessions. Publish
the site-specific account.php adapter with the matching site root. Keep
portal.php in the hosting home under .et-accounts, **outside every public
root**. Use mode 0700 directories for .et-accounts, dev and org beneath it.
The adapter uses the directory above the domain root. It does not read its
site identity from form data. Confirm the two origins and HTTPS redirects.

Each site has a separate database and session store. The shared cPanel
account is a common administrative boundary. Keep backups private. Never
include production data, invitation values or recovery codes in Git.

## Personal registration

- /account.php?register creates a free contributor on .dev. Listing
  submissions require sign-in and enter the submissions table for manual
  review. Follow the ownership and licence checks below.
  No user input is published automatically.
- /account.php?register on .org accepts time-limited invitations issued by
  the [Registrar’s Office](office-guide.md). Recipients enter the agreed
  name, regulator and professional number. Registration is separate from
  verification and individual technical appointments.
- /account.php signs in and /account.php?recover consumes a one-use
  recovery code, rotates it and invalidates earlier sessions. There is no
  email reset. Store the username and recovery code privately when shown.

The earlier Python email-based listing prototype is inactive and should
not be mounted alongside the account service. To exercise registration in
a test environment, use synthetic identities in isolated copies of the
two private directories, with their own disposable invitations.

## Listing review before publication

1. Find the signed-in contributor and submission time in `submissions`.
   Match `submissions.id` to `submission_attestations.submission_id` to read
   the exact statement they accepted. Older submissions may have no attestation.
   Require a fresh submission in that case.
2. Verify that the submitter owns the project or is authorized by the person
   or organization responsible for it. Check an independently attributable
   project source or direct confirmation from the responsible party. A typed
   maintainer name, a checked box or a public permissive licence alone cannot
   establish that relationship. Hold any unresolved entry. Keep the evidence
   private and record the basis of the decision with the submission ID.
3. Check the public URL, version, scope, duplication and applicable permissive
   licence for the actual resource. Review data, model and collection rights
   separately from source code. Obtain Ryan’s approval for each item before
   adding it to the public catalogue. Never publish the attestation itself.

## Browser form regression check

Use `node tools/check_form_origin.cjs` with playwright-core available and
CHROMIUM_PATH set if needed. The check loads all six live account forms
and intercepts their native POSTs locally before transmission. It requires
no account. A client that sets the Origin header manually will miss this
class of regression. Keep the server's exact origin and CSRF checks enabled.

## Listing regression check

Run `node tools/check_listing.cjs` with playwright-core, @php-wasm/node and
@php-wasm/universal available. Set CHROMIUM_PATH if needed. The test uses a
local form, a disposable PHP filesystem and a synthetic account. It checks
the declaration after editing, rejection of the old permission flag and
private storage of the statement alongside an unchanged listing.


## Private office deployment

Keep `portal.php`, `office.php`, `desk.php`, `sections.php` and `case.php` together in
the existing private .et-accounts directory, outside all public roots. Place
only the public CSS and JavaScript in .org assets. No staff record, invitation,
account configuration or database belongs in a release archive. The office
requires PHP 8.2+ and PDO SQLite. Its tables are additive in the private .org
database. Never replace that database during a code deployment or rollback.

The private org directory contains a host-provisioned founder.json with a
`handle` and `invitation_sha256` matching the designated account’s previously
redeemed invitation. Both must match. The user must also confirm the appointment
and passphrase. No public signup can choose this role. Once accepted, the one
database appointment takes precedence and the out-of-band configuration
cannot appoint a second founder. Legacy file invitations only work before
that activation. Do not reissue codes through the legacy file. Founding
succession requires a separately authorized hosting-owner operation.

Invite codes are random, shown once, and compared by digest. The register
contains private professional information. Access controls and private file
permissions apply, but the two domains share the same hosting account. These
are not separately encrypted tenant databases. Host operators with filesystem
access can read them. Protect host sign-in and backups, minimize retention
and avoid uploading documents. The in-application history is append-only,
subject to that same host boundary. Work with a separate private backup
before data migrations. Review expired and inactive accounts periodically.

The publication handoff allowlists public fields and rechecks current
appointments before download. It never copies a complete private row.
Public wording and URLs are entered by people and still require inspection.
After the owner’s individual approval and a separate release instruction,
use the downloaded object in org/assets/records.json. Confirm the project ID
and exact version, avoid duplicate entries, keep historic records, and check
the rendered finding on .org and the status link on .dev. There is no live
database-to-public-feed sync.

Run `node tools/check_office.cjs` and `node tools/check_office_browser.cjs`
with the listing test dependencies plus axe-core. These tests use an isolated
PHP filesystem and synthetic people. The browser exercise loads the private
screens through a local request handler and never requires production access.
