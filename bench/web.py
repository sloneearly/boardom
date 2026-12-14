"""Two small web servers with no extra installs:
  - the game itself, served from the repo folder (the bench's browsers open it)
  - the dashboard you watch: pictures, a live event stream (server-sent events) and a small JSON API
"""
import asyncio, functools, http.server, json, mimetypes, pathlib, socketserver, threading, urllib.parse


class _Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


def serve_game(root, port=0):
    """Serves the game folder on localhost. Returns the port."""
    class T(socketserver.ThreadingMixIn, http.server.HTTPServer):
        daemon_threads = True
        allow_reuse_address = True
    srv = T(('127.0.0.1', port), functools.partial(_Quiet, directory=str(root)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv.server_address[1]


class Dashboard:
    def __init__(self, page, runs_dir):
        self.page = pathlib.Path(page)
        self.runs = pathlib.Path(runs_dir)
        self.frames = {}          # name -> jpeg bytes
        self.clients = set()      # queues of SSE subscribers
        self.routes = {}          # POST /api/<name> -> async fn(body) -> dict
        self.state_fn = lambda: {}

    def push(self, kind, data):
        msg = ('event: %s\ndata: %s\n\n' % (kind, json.dumps(data, default=str))).encode()
        for q in list(self.clients):
            if q.qsize() < 400:
                q.put_nowait(msg)

    async def start(self, port):
        srv = await asyncio.start_server(self._handle, '127.0.0.1', port)
        return srv

    async def _handle(self, reader, writer):
        try:
            head = await asyncio.wait_for(reader.readuntil(b'\r\n\r\n'), 20)
        except Exception:
            writer.close(); return
        lines = head.decode(errors='replace').split('\r\n')
        try:
            method, target, _ = lines[0].split(' ', 2)
        except ValueError:
            writer.close(); return
        hdr = {}
        for l in lines[1:]:
            if ':' in l:
                k, v = l.split(':', 1); hdr[k.strip().lower()] = v.strip()
        body = b''
        if int(hdr.get('content-length', '0') or 0):
            body = await reader.readexactly(int(hdr['content-length']))
        path = urllib.parse.urlparse(target).path
        try:
            if path == '/events':
                return await self._sse(writer)
            if method == 'GET' and path in ('/', '/index.html'):
                return await self._send(writer, 200, self.page.read_bytes(), 'text/html; charset=utf-8')
            if method == 'GET' and path.startswith('/frame/'):
                name = path[len('/frame/'):].rsplit('.', 1)[0]
                data = self.frames.get(name)
                return await self._send(writer, 200 if data else 404, data or b'', 'image/jpeg')
            if method == 'GET' and path == '/api/state':
                return await self._send(writer, 200, json.dumps(self.state_fn(), default=str).encode(), 'application/json')
            if method == 'GET' and path.startswith('/runs/'):
                f = (self.runs / urllib.parse.unquote(path[len('/runs/'):])).resolve()
                if self.runs.resolve() in f.parents and f.is_file():
                    return await self._send(writer, 200, f.read_bytes(), mimetypes.guess_type(str(f))[0] or 'text/plain; charset=utf-8')
                return await self._send(writer, 404, b'not found', 'text/plain')
            if method == 'GET' and path.startswith('/assets/'):
                f = (self.page.parent.parent / path.lstrip('/')).resolve()
                if f.is_file():
                    return await self._send(writer, 200, f.read_bytes(), mimetypes.guess_type(str(f))[0] or 'application/octet-stream')
            if method == 'POST' and path.startswith('/api/'):
                fn = self.routes.get(path[len('/api/'):])
                if not fn:
                    return await self._send(writer, 404, b'{"error":"no such action"}', 'application/json')
                try:
                    res = await fn(json.loads(body or b'{}'))
                except Exception as e:
                    res = {'error': str(e)}
                return await self._send(writer, 200, json.dumps(res or {}, default=str).encode(), 'application/json')
            return await self._send(writer, 404, b'not found', 'text/plain')
        except (ConnectionError, asyncio.IncompleteReadError):
            pass
        finally:
            if path != '/events':
                try: writer.close()
                except Exception: pass

    async def _send(self, writer, code, data, ctype):
        writer.write(f'HTTP/1.1 {code} OK\r\nContent-Type: {ctype}\r\nContent-Length: {len(data)}\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n'.encode() + data)
        await writer.drain()

    async def _sse(self, writer):
        q = asyncio.Queue()
        self.clients.add(q)
        writer.write(b'HTTP/1.1 200 OK\r\nContent-Type: text/event-stream\r\nCache-Control: no-store\r\nConnection: keep-alive\r\n\r\n')
        try:
            writer.write(('event: hello\ndata: %s\n\n' % json.dumps(self.state_fn(), default=str)).encode())
            await writer.drain()
            while True:
                try:
                    msg = await asyncio.wait_for(q.get(), 15)
                except asyncio.TimeoutError:
                    msg = b': ping\n\n'
                writer.write(msg)
                await writer.drain()
        except Exception:
            pass
        finally:
            self.clients.discard(q)
            try: writer.close()
            except Exception: pass
