"""Receives frames from the game's ?film= mode and writes them as JPEGs: python3 tools/film-recorder.py <out dir> [port]"""
import sys, os, base64, http.server
out = sys.argv[1]; port = int(sys.argv[2]) if len(sys.argv) > 2 else 8793; os.makedirs(out, exist_ok=True)
class H(http.server.BaseHTTPRequestHandler):
    def _cors(self): self.send_header('Access-Control-Allow-Origin', '*'); self.send_header('Access-Control-Allow-Headers', '*')
    def do_OPTIONS(self): self.send_response(204); self._cors(); self.end_headers()
    def do_POST(self):
        body = self.rfile.read(int(self.headers.get('Content-Length', 0))).decode()
        if self.path.startswith('/frame'):
            n = int(self.path.split('n=')[1]); open(os.path.join(out, 'f%05d.jpg' % n), 'wb').write(base64.b64decode(body.split(',', 1)[1]))
        else: open(os.path.join(out, 'DONE'), 'w').write(body)
        self.send_response(200); self._cors(); self.end_headers(); self.wfile.write(b'ok')
    def log_message(self, *a): pass
http.server.ThreadingHTTPServer(('127.0.0.1', port), H).serve_forever()
