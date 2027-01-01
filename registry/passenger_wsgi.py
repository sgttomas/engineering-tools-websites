"""Private WSGI application mounted at /api on the development site only."""
import argparse
import contextlib
from email.message import EmailMessage
from http import HTTPStatus
import ipaddress
import json
import os
from pathlib import Path
import re
import secrets
import smtplib
import sqlite3
import ssl
import time
from urllib.parse import urlsplit

ORIGIN = 'https://engineering-tools.dev'
LIMITS = dict(name=90, by=100, text=260, licence=80, version=90, url=500)
DB = Path(os.environ.get('REGISTRY_DB', Path.home() / '.engineering-tools' / 'catalogue.sqlite3'))


@contextlib.contextmanager
def database():
    DB.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    with contextlib.closing(sqlite3.connect(DB)) as db, db:
        db.executescript("""
            CREATE TABLE IF NOT EXISTS challenges (
                id TEXT PRIMARY KEY, email TEXT, addr TEXT, created INTEGER,
                attempts INTEGER, code TEXT, entry TEXT
            );
            CREATE TABLE IF NOT EXISTS entries (
                id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT, entry TEXT, listed INTEGER
            );
        """)
        yield db


def validate(entry):
    if not isinstance(entry, dict) or set(entry) != set(LIMITS) | {'kind', 'field'}:
        raise ValueError
    for key, length in LIMITS.items():
        v = entry[key]
        if not isinstance(v, str) or not v.strip() or len(v) > length:
            raise ValueError
        if any(ord(ch) < 32 and ch not in '\n\r' for ch in v):
            raise ValueError
    for key, minimum in [('kind', 1), ('field', 0)]:
        if type(entry[key]) is not int or not minimum <= entry[key] < minimum + 6:
            raise ValueError
    url = urlsplit(entry['url'])
    if (url.scheme != 'https' or not url.hostname or '.' not in url.hostname or
            url.username is not None or url.query or url.fragment or
            any(c.isspace() or c == '\\' for c in entry['url'])):
        raise ValueError
    if url.port is not None and url.port < 1:
        raise ValueError
    try:
        addr = ipaddress.ip_address(url.hostname)
    except ValueError:
        return
    if not addr.is_global:
        raise ValueError


def send_code(address, code):
    msg = EmailMessage()
    msg['From'] = os.environ['REGISTRY_FROM']
    msg['To'] = address
    msg['Subject'] = 'Confirm your Engineering Tools listing'
    msg.set_content(f'Your code is {code}. It expires in 15 minutes. '
                    'If you did not request a listing, ignore this message.')
    with smtplib.SMTP_SSL(os.environ['REGISTRY_SMTP'], 465, timeout=12,
                          context=ssl.create_default_context()) as mail:
        mail.login(os.environ['REGISTRY_USER'], os.environ['REGISTRY_PASSWORD'])
        mail.send_message(msg)


def handle(env):
    path = env['PATH_INFO'].removeprefix('/api/')
    if path.startswith('/'):
        path = path[1:]
    ready = all(os.environ.get('REGISTRY_' + k) for k in ('SMTP', 'USER', 'PASSWORD', 'FROM'))
    if path == 'catalogue' and env['REQUEST_METHOD'] == 'GET':
        with database() as db:
            rows = db.execute('SELECT id, entry, listed FROM entries WHERE listed IS NOT NULL ORDER BY listed DESC')
            entries = [dict(json.loads(entry), id=f'entry-{i}', listed=stamp) for i, entry, stamp in rows]
        return 200, dict(entries=entries, registration=ready)
    if path not in ('code', 'submit') or env['REQUEST_METHOD'] != 'POST':
        return 404, dict(error='Unknown request.')
    if not ready:
        return 503, dict(error='Registration is offline.')
    if env.get('HTTP_ORIGIN') != ORIGIN or env.get('CONTENT_TYPE') != 'application/json':
        return 403, dict(error='Submit from Engineering Tools.dev.')
    size = int(env.get('CONTENT_LENGTH') or 0)
    if not 0 < size <= 8192:
        raise ValueError
    data = json.loads(env['wsgi.input'].read(size))
    if not isinstance(data, dict):
        raise ValueError
    now = int(time.time())
    if path == 'code':
        email = data.get('email')
        if not isinstance(email, str) or len(email) > 254 or not re.fullmatch(
                r'[A-Za-z0-9._+%-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,63}', email):
            raise ValueError
        validate(data.get('entry'))
        addr = env['REMOTE_ADDR']
        request = secrets.token_urlsafe(24)
        code = f'{secrets.randbelow(100_000_000):08d}'
        with database() as db:
            db.execute('DELETE FROM challenges WHERE created<=?', (now - 900,))
            count = db.execute('SELECT count(*) FROM challenges WHERE email=? COLLATE NOCASE OR addr=?',
                               (email, addr)).fetchone()[0]
            if count >= 3:
                return 429, dict(error='Please wait 15 minutes before requesting another code.')
            db.execute('INSERT INTO challenges VALUES (?,?,?,?,0,?,?)',
                       (request, email, addr, now, code, json.dumps(data['entry'])))
        send_code(email, code)
        return 200, dict(request=request)
    request, code = data.get('request'), data.get('code')
    if not isinstance(request, str) or not isinstance(code, str) or not re.fullmatch('[0-9]{8}', code):
        raise ValueError
    with database() as db:
        db.execute('BEGIN IMMEDIATE')
        row = db.execute('SELECT email,code,entry FROM challenges WHERE id=? AND created>? AND attempts<5',
                         (request, now - 900)).fetchone()
        if not row or not secrets.compare_digest(row[1], code):
            db.execute('UPDATE challenges SET attempts=attempts+1 WHERE id=?', (request,))
            return 400, dict(error='Invalid or expired code.')
        db.execute("UPDATE challenges SET attempts=5,code=NULL,entry=NULL WHERE id=?", (request,))
        db.execute('INSERT INTO entries(email,entry) VALUES (?,?)', (row[0], row[2]))
    return 201, dict(submitted=True)


def application(environ, start_response):
    try:
        status, result = handle(environ)
    except (ValueError, RecursionError):
        status, result = 400, dict(error='Check the entry, email and public HTTPS address.')
    except (OSError, sqlite3.Error, smtplib.SMTPException):
        status, result = 503, dict(error='Registration is unavailable. Try again later.')
    start_response(f'{status} {HTTPStatus(status).phrase}', [('Content-Type', 'application/json'),
                   ('Cache-Control', 'no-store'), ('X-Content-Type-Options', 'nosniff')])
    return [json.dumps(result).encode()]


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Manage public catalogue links only.')
    action = parser.add_mutually_exclusive_group()
    action.add_argument('--list', action='store_true')
    action.add_argument('--publish', type=int)
    action.add_argument('--remove', type=int)
    args = parser.parse_args()
    with database() as db:
        if args.publish is not None:
            db.execute('UPDATE entries SET listed=? WHERE id=? AND listed IS NULL',
                       (int(time.time()), args.publish))
        elif args.remove is not None:
            db.execute('DELETE FROM entries WHERE id=?', (args.remove,))
        else:
            for number, entry, stamp in db.execute('SELECT id,entry,listed FROM entries'):
                print(number, 'listed' if stamp else 'pending', entry)
