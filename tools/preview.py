"""Build portable, offline site previews. Keep examples out of release roots."""
import base64
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / 'dist' / 'previews'
MIME = {'.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.webp': 'image/webp'}


def data(file):
    return 'data:' + MIME[file.suffix] + ';base64,' + base64.b64encode(file.read_bytes()).decode()


def build(site, examples=False):
    root = ROOT / site
    assets = root / 'assets'
    css = (assets / 'site.css').read_text()
    css = re.sub(r'url\(([^)]+)\)', lambda m: 'url(' + data(assets / m[1]) + ')', css)
    html = (root / 'index.html').read_text()
    html = re.sub(r'((?:href|src)=")assets/([^"]+\.(?:svg|webp))"',
                  lambda m: m[1] + data(assets / m[2]) + '"', html)

    def script(match):
        path = root / match[1]
        body = path.read_text()
        if examples and site == 'dev' and path.name == 'catalogue.js':
            body += '\n' + (ROOT / 'examples' / 'catalogue.js').read_text()
        return '<script>\n' + body + '\n</script>'

    html = re.sub(r'<script src="(.*?)"></script>', script, html)
    if site == 'dev':
        html = html.replace('src="assets/pipe.webp"', 'src="' + data(assets / 'pipe.webp') + '"')
    html = html.replace('<link rel="stylesheet" href="assets/site.css">',
                        '<style>' + css + '</style><script>window.designPreview=true</script>')
    records=(ROOT/'org/assets/records.json').read_text().replace('<',r'\u003c')
    html=html.replace('window.designPreview=true;', 'window.designPreview=true;window.previewRecords='+records+';')
    html=html.replace('href="/account.php',f'href="https://engineering-tools.{site}/account.php')
    other = 'org' if site == 'dev' else 'dev'
    html = html.replace('class="brand" href="./"', 'class="brand" href="engineering-tools.'+site+'.html"')
    html = html.replace('href="./" class="brand"', 'href="engineering-tools.'+site+'.html" class="brand"')
    # Keep links to the other draft local, including links generated in the UI.
    html = html.replace('</body>', '''<script>
document.addEventListener('click',function(e){
 const link=e.target.closest('a[data-cross]');
 if(!link)return;
 e.preventDefault();
 location.href='engineering-tools.''' + other + '''.html'+new URL(link.href).hash;
});
</script></body>''')
    notices = '\n'.join(path.read_text() for path in sorted(assets.glob('*-LICENSE.txt')))
    return html.replace('</head>', '<!--\n' + notices.replace('--', '- -') + '\n--></head>')


if __name__ == '__main__':
    for examples in (False, True):
        out = OUTPUT / ('illustrative' if examples else 'approved')
        out.mkdir(parents=True, exist_ok=True)
        for site in ('dev', 'org'):
            (out / f'engineering-tools.{site}.html').write_text(build(site, examples))
        print(out)
