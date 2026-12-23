"""Optional single-instance, owner-operated proxy for manual TravelBook searches.
Run behind HTTPS for a hosted PWA. Never deploy multiple replicas against the
public upstream. The user must read https://operations.osmfoundation.org/policies/nominatim/.
"""
import argparse
import json
import re
import time
import threading
from collections import OrderedDict, deque
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs, urlencode
from urllib.request import Request, urlopen
from urllib.error import HTTPError

UPSTREAM = 'https://nominatim.openstreetmap.org/search'
LANGUAGE = 'zh-TW,zh,en,ko,ja'

class ProxyError(Exception):
    def __init__(self, status, message):
        self.status, self.message = status, message
        super().__init__(message)

def canonical_query(query):
    params = parse_qs(query, keep_blank_values=True, max_num_fields=12)
    if any(len(v) != 1 for v in params.values()):
        raise ProxyError(400, 'Repeated parameter')
    q = params.get('q',[''])[0].strip()
    if not q or len(q) > 260 or re.search(r'https?://|[\x00-\x1f]',q,re.I):
        raise ProxyError(400, 'Public place name/address required')
    country = params.get('countrycodes',[''])[0].lower()
    if country and not re.fullmatch(r'[a-z]{2}',country):
        raise ProxyError(400, 'Invalid country')
    result = {'q':q, 'format':'jsonv2','addressdetails':'1','namedetails':'1','limit':'8','accept-language':LANGUAGE}
    if country: result['countrycodes'] = country
    return urlencode(result)

class Geocoder:
    """One shared in-process budget/cache for all travelers; no background calls."""
    def __init__(self, contact, fetch=urlopen, clock=time.monotonic, sleep=time.sleep):
        self.user_agent = f'TravelBook/4.4.0 (owner contact: {contact})'
        self.fetch, self.clock, self.sleep = fetch, clock, sleep
        self.lock = threading.Lock()
        self.cache = OrderedDict()
        self.recent = deque()
        self.last = -1e9
        self.blocked_until = 0

    def search(self, query):
        key = canonical_query(query)
        # No unlimited queued requests; reject if another user has an active request.
        if not self.lock.acquire(blocking=False):
            raise ProxyError(429,'Another search is running; try again later')
        try:
            now = self.clock()
            old = self.cache.get(key)
            if old and now-old[0]<86400:
                self.cache.move_to_end(key)
                return old[1]
            if now < self.blocked_until: raise ProxyError(429,'Upstream cooldown')
            while self.recent and now-self.recent[0]>=3600: self.recent.popleft()
            # 30 outbound queries per rolling hour, at least 1.25 s apart across all clients.
            if len(self.recent)>=30: raise ProxyError(429,'Hourly backup limit reached')
            wait = max(0,1.25-(now-self.last))
            if wait: self.sleep(wait)
            self.last = self.clock()
            self.recent.append(self.last)
            req = Request(UPSTREAM+'?'+key,headers={'User-Agent':self.user_agent,'Accept':'application/json'})
            try:
                with self.fetch(req,timeout=9) as response:
                    raw=response.read(1_000_001)
                    if len(raw)>1_000_000: raise ValueError()
                    data=json.loads(raw)
                    if not isinstance(data,list): raise ValueError()
            except HTTPError as exc:
                if exc.code in (403,429,503):
                    self.blocked_until=self.clock()+300
                raise ProxyError(503,'Upstream unavailable') from None
            except Exception:
                raise ProxyError(503,'Upstream unavailable') from None
            self.cache[key]=(self.clock(),data)
            self.cache.move_to_end(key)
            while len(self.cache)>512:self.cache.popitem(last=False)
            return data
        finally:
            self.lock.release()

def handler_factory(service, allowed):
    class Handler(BaseHTTPRequestHandler):
        def log_message(self,*args): pass  # no address/query logs
        def send_json(self, status, data):
            raw=json.dumps(data,ensure_ascii=False,separators=(',',':')).encode()
            self.send_response(status)
            if self.headers.get('Origin') in allowed:
                self.send_header('Access-Control-Allow-Origin',self.headers['Origin'])
                self.send_header('Vary','Origin')
            self.send_header('Content-Type','application/json; charset=utf-8')
            self.send_header('Cache-Control','no-store')
            self.send_header('Content-Length',str(len(raw)))
            if status==429:self.send_header('Retry-After','60')
            self.end_headers()
            self.wfile.write(raw)
        def do_GET(self):
            if self.headers.get('Origin') not in allowed:
                return self.send_json(403,{'error':'Origin not allowed'})
            parsed=urlparse(self.path)
            if parsed.path!='/search':return self.send_json(404,{'error':'Not found'})
            try:self.send_json(200,service.search(parsed.query))
            except ProxyError as ex:self.send_json(ex.status,{'error':ex.message})
            except ValueError:self.send_json(400,{'error':'Invalid search'})
    return Handler

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--contact',required=True,help='Real operator contact email or HTTPS contact page for upstream identification')
    p.add_argument('--origin',action='append',required=True,help='Allowed website origin, e.g. https://tschiyu.github.io (repeat for local testing)')
    p.add_argument('--host',default='127.0.0.1')
    p.add_argument('--port',type=int,default=8765)
    p.add_argument('--accept-policy',action='store_true',required=True,help='Confirm owner responsibility and manual-only single-instance usage')
    args=p.parse_args()
    if not re.fullmatch(r'[^\s()<>\r\n]{3,180}',args.contact) or not ('@' in args.contact or args.contact.startswith('https://')):
        p.error('Provide valid operator contact')
    for origin in args.origin:
        u=urlparse(origin)
        if u.scheme not in ('http','https') or not u.netloc or u.path or u.params or u.query or u.fragment or u.username:
            p.error('Origin must be scheme + host + optional port, without path')
    service=Geocoder(args.contact)
    with ThreadingHTTPServer((args.host,args.port),handler_factory(service,set(args.origin))) as server:
        print('TravelBook backup proxy ready; single instance only, max 30 upstream requests/hour.',flush=True)
        server.serve_forever()
if __name__=='__main__':main()
