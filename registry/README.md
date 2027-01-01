# Development catalogue registration

This is a separate Python 3.10+ WSGI service for engineering-tools.dev only.
The public website never stores hosted artifacts. The service accepts a small
JSON record, verifies the contributor's email and queues the record for an
availability and licence check. There are no passwords or public profiles.
This step makes no judgement about engineering fitness.

## Operation

- Keep this directory and its SQLite database outside every public root.
  Configure a private Python application at `https://engineering-tools.dev/api`
  with startup file `passenger_wsgi.py` and entry point `application`.
  Confirm the actual mount and HTTPS origin before enabling submission.
- Set `REGISTRY_DB` to a private absolute path if the default
  `~/.engineering-tools/catalogue.sqlite3` is unsuitable. Use a directory
  accessible only to the account. Treat the database and backups as private.
- Use the host's private environment settings for `REGISTRY_FROM`,
  `REGISTRY_SMTP` (SMTP over TLS, port 465), `REGISTRY_USER` and
  `REGISTRY_PASSWORD`. Without these, registration stays offline.
  Verify mail delivery, host request limits and the address passed as
  REMOTE_ADDR before opening publicly. Keep request bodies out of logs.
- Each submission requires an email code. It expires in 15 minutes.
  New requests prune expired challenges. A contributor email stays with
  the submitted listing until removed. It is never in the catalogue response.
- With the same environment, run `python3 passenger_wsgi.py --list` to see
  pending and listed records. Confirm that the submitted URL is public,
  the contributor can list it, and the licence permits the stated use.
  Check model, dataset and reference rights separately from source code.
  Reject private URLs, restricted material and duplicates. Publish an
  authorized entry with `--publish ID`. Delete it with `--remove ID`.
  The listing ID remains stable. Keep credential-bearing URLs out of records.
- Never deploy the service on engineering-tools.org. Professional records
  require a separate decision, evidence and a version-specific scope.

Run `python3 -m unittest discover -s registry` from the repository root.
Tests use a temporary database and mock outbound mail.
