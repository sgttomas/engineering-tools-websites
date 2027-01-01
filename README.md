# Engineering Tools websites

This repository contains two independent static sites on Namecheap shared hosting.

| Domain | Source | cPanel document root relative to home | Preview |
| --- | --- | --- | --- |
| engineering-tools.dev | [dev/](dev/) | `engineering-tools.dev/` | http://127.0.0.1:8000 |
| engineering-tools.org | [org/](org/) | `engineering-tools.org/` | http://127.0.0.1:8001 |

## Develop locally

Edit each site's HTML directly. Keep its styles, scripts and images in its own
`assets/` directory. Each site is served from the domain root, so a link to
`/assets/site.css` resolves within that site.

The .dev catalogue uses public metadata in `dev/assets/catalogue.js`.
Keep the project files, models, datasets and libraries at the publisher’s host.
The private index builder works in the browser and reads file metadata only.
The independent .org register in `org/assets/records.json` has one draft candidate,
the SWBPIPE Open Manual. Its registration is pending. No version is admitted.
Never infer an admission or professional review from a .dev listing.

Run each preview in a separate terminal from the repository root.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dev
python3 -m http.server 8001 --bind 127.0.0.1 --directory org
```

Python previews do not apply Apache configuration or test production TLS.

## Prepare a release

From a clean checkout with Python 3.9+ and Git, run the following command.

```sh
python3 tools/package.py
```

The script packages committed public files from HEAD into separate ZIPs in
`dist/`. Each archive starts at its site's `index.html`. Inspect the file list
before upload. Add new public file types or directories to the packaging
rules deliberately. Keep private material outside both site trees.

## Publish

Commits and packaging have no effect on hosting. Publish only the approved
site and revision. Verify its document root in cPanel Domains, back up files
being replaced, and preserve unrelated files and host-managed configuration.
The shared account's `public_html/` belongs to chirality.dev.

For each release, verify the domain and its www address over HTTPS, compare
the served files with the approved revision, and record results in [reviews/](reviews/).
Keep separate publication histories for the two sites. See [AGENTS.md](AGENTS.md).

## Account service and public status

The [Registrar’s Office guide](registry/office-guide.md) covers invitation,
verification, case appointments and the private publication handoff.

See [the private service notes](registry/README.md) for the PHP deployment,
private directories and invitation procedure. The static previews do not
provide accounts. Only the public register publishes standing. Use a stable
`projectId` matching the .dev entry and include the precise subject, edition
and public record address. Development and review have separate lifecycles.
The two sites read the same public .org JSON. The .dev request omits cookies.
An unavailable register never establishes that a project has passed a review.

The valve and bridge illustrations are original artwork for these sites.
DM Sans, IBM Plex Mono and Newsreader are locally served with their SIL Open Font Licences.


## Design and evidence review

Read the [comparative survey](reviews/design-survey.md) and [identity study](reviews/identity.html).
The public roots contain the individually approved draft selections. The
additional catalogue entries in `examples/` are for offline demonstration
only. Do not move them into either website without individual approval.

Generate two pairs of linked HTML previews with no live registration.

```sh
python3 tools/preview.py
python3 tools/check_bend.py
```

Open the files in `dist/previews/approved/` for the draft selection or
`dist/previews/illustrative/` to include the marked examples. The package
script reads only the two site roots from the selected Git commit.

The second command checks the hand-reference data shown in the public
register's VI–A4 illustration. It performs no software qualification or
professional review.
