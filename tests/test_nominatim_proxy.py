import json
import sys
import unittest
from pathlib import Path
from urllib.parse import parse_qs
from unittest.mock import Mock
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from nominatim_proxy import Geocoder,ProxyError,canonical_query
class Response:
    def __enter__(self):return self
    def __exit__(self,*a):pass
    def read(self,n):return b'[{"lat":"24.78","lon":"121.01"}]'
class ProxyTests(unittest.TestCase):
    def test_query(self):
        q=parse_qs(canonical_query('q=Main+Street+1&countrycodes=TW&limit=999'))
        self.assertEqual(q['q'],['Main Street 1']);self.assertEqual(q['limit'],['8']);self.assertEqual(q['countrycodes'],['tw'])
        for invalid in ['q=','q=abc&q=def','q=https%3A%2F%2Fexample.org','q=hello&countrycodes=XX,YY']:
            with self.assertRaises(ProxyError):canonical_query(invalid)
    def test_cache_and_user_agent(self):
        f=Mock(return_value=Response());g=Geocoder('ops@example.org',fetch=f)
        self.assertEqual(g.search('q=Name'),g.search('q=Name'));f.assert_called_once()
        req=f.call_args.args[0];self.assertIn('TravelBook/4.4.0',req.get_header('User-agent'));self.assertIn('ops@example.org',req.get_header('User-agent'))
    def test_global_limits(self):
        now=[0];f=Mock(return_value=Response());sleep=lambda sec:now.__setitem__(0,now[0]+sec)
        g=Geocoder('ops@example.org',fetch=f,clock=lambda:now[0],sleep=sleep)
        for i in range(30):g.search('q=Name'+str(i))
        self.assertGreaterEqual(now[0],29*1.25);self.assertEqual(f.call_count,30)
        with self.assertRaises(ProxyError) as e:g.search('q=New')
        self.assertEqual(e.exception.status,429)
        g.lock.acquire()
        try:
            with self.assertRaises(ProxyError):g.search('q=New')
        finally:g.lock.release()
    def test_upstream_cooldown(self):
        from urllib.error import HTTPError
        f=Mock(side_effect=HTTPError('https://example.org',429,'limit',{},None));g=Geocoder('ops@example.org',fetch=f)
        with self.assertRaises(ProxyError):g.search('q=Name')
        with self.assertRaises(ProxyError) as err:g.search('q=Other')
        self.assertEqual(err.exception.status,429);f.assert_called_once()
