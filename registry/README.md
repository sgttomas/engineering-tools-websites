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
- /account.php?register on .org requires a one-use invitation. The private
  .et-accounts/org/invitations.json is a mapping from SHA-256 digests of
  random, high-entropy invitation codes to Unix expiry seconds. To invite
  someone, generate a fresh code with a secure random generator (at least
  128 bits). Merge its digest and deadline into the existing private map,
  preserve other active invitations and deliver the code privately.
  Remove a digest to revoke an unused invitation. The account database
  prevents concurrent reuse. Keep the private directory out of every ZIP.
- The invited professional supplies their own details. An account conveys
  no reviewing permissions or public designation. Professional verification,
  assignments, admission and authentication remain separate manual decisions.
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
