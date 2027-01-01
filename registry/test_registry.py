import io
import json
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import passenger_wsgi as app


class Listings(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        for p in [patch.object(app, 'DB', Path(tmp.name)/'test.sqlite3'),
                  patch.dict(os.environ, {f'REGISTRY_{k}':'test' for k in ['SMTP','USER','PASSWORD','FROM']})]:
            p.start()
            self.addCleanup(p.stop)
        mail = patch.object(app, 'send_code')
        self.mail = mail.start()
        self.addCleanup(mail.stop)
        self.data = {'email':'owner@example.org', 'entry':dict(name='Example', by='Owner', text='A tool',
                     licence='MIT', version='0.1', kind=1, field=0, url='https://owner.example.org/code')}

    def call(self, path, body=None):
        payload = json.dumps(body).encode()
        env = dict(PATH_INFO='/api/'+path, REQUEST_METHOD='POST' if body else 'GET',
                   CONTENT_TYPE='application/json', CONTENT_LENGTH=str(len(payload)),
                   HTTP_ORIGIN=app.ORIGIN, REMOTE_ADDR='127.0.0.1')
        env['wsgi.input'] = io.BytesIO(payload)
        status = []
        data = app.application(env, lambda s,h: status.append(int(s[:3])))
        return status[0], json.loads(data[0])

    def test_publication(self):
        request = self.call('code', self.data)[1]['request']
        payload = dict(request=request, code=self.mail.call_args.args[1])
        self.assertEqual(self.call('submit',payload)[0], 201)
        self.assertEqual(self.call('submit',payload)[0], 400)
        self.assertEqual(self.call('catalogue')[1]['entries'], [])
        with app.database() as db:
            db.execute('UPDATE entries SET listed=123')
        entry = self.call('catalogue')[1]['entries'][0]
        self.assertEqual(entry,dict(self.data['entry'],id='entry-1',listed=123))

    def test_reject_files_and_unlisted_fields(self):
        self.data['entry']['document'] = 'example'
        self.assertEqual(self.call('code',self.data)[0], 400)
        self.mail.assert_not_called()

    def test_quota(self):
        for code in [200,200,200,429]:
            self.assertEqual(self.call('code',self.data)[0],code)

    def test_offline(self):
        with patch.dict(os.environ,REGISTRY_SMTP=''):
            self.assertFalse(self.call('catalogue')[1]['registration'])
            self.assertEqual(self.call('code',self.data)[0],503)
        self.mail.assert_not_called()
