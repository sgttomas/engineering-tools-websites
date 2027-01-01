"""Package the two public roots from a clean Git checkout without deploying."""
from pathlib import Path, PurePosixPath
from subprocess import check_output
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path(__file__).resolve().parents[1]
ASSETS = {".css", ".js", ".svg", ".png", ".jpg", ".jpeg", ".webp", ".ico", ".woff2"}


def git(*args):
    return check_output(["git", *args], cwd=ROOT)


def public(path):
    if str(path) in {".htaccess", "account.php", "assets/records.json"}:
        return True
    if any(part.startswith(".") for part in path.parts):
        return False
    if path.parts[0] == "assets":
        return path.suffix.lower() in ASSETS or path.name in {
            "DM-Sans-LICENSE.txt", "Newsreader-LICENSE.txt", "IBM-Plex-Mono-LICENSE.txt"
        }
    return str(path) in {"robots.txt", "sitemap.xml"} or (
        path.suffix == ".html" and not path.name.endswith(".tpl.html")
        and not path.name.startswith("_")
    )


def package(commit, site):
    files = {}
    for entry in git("ls-tree", "-rz", f"{commit}:{site}").split(b"\0"):
        if not entry:
            continue
        meta, name = entry.decode().split("\t", 1)
        mode, _, oid = meta.split()
        if mode not in {"100644", "100755"} or not public(PurePosixPath(name)):
            raise SystemExit(f"Review unrecognized public file: {site}/{name}")
        files[name] = oid
    if "index.html" not in files:
        raise SystemExit(f"Missing {site}/index.html")
    archive = ROOT / "dist" / f"engineering-tools.{site}.zip"
    archive.parent.mkdir(exist_ok=True)
    with ZipFile(archive, "w", ZIP_DEFLATED) as output:
        for name, oid in files.items():
            output.writestr(name, git("cat-file", "blob", oid))
    print(f"{archive.name}: {len(files)} files from {commit[:12]}")


if __name__ == "__main__":
    if git("status", "--porcelain"):
        raise SystemExit("Commit or set aside local changes before packaging.")
    revision = git("rev-parse", "HEAD").decode().strip()
    for suffix in ("dev", "org"):
        package(revision, suffix)
