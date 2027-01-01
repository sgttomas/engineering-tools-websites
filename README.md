# Engineering Tools websites

This repository contains two independent static sites on Namecheap shared hosting.

| Domain | Source | cPanel document root relative to home | Preview |
| --- | --- | --- | --- |
| engineering-tools.dev | [dev/](dev/) | `engineering-tools.dev/` | http://127.0.0.1:8000 |
| engineering-tools.org | [org/](org/) | `engineering-tools.org/` | http://127.0.0.1:8001 |

## Develop locally

Edit each site's HTML directly. Keep its styles, scripts and images in its own
`assets/` directory. Each site is served from the domain root, so a link to
`/assets/site.css` resolves within that site. The initial pages are placeholders.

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
