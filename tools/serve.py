"""Локальный сервер без кеша: python tools/serve.py -> http://localhost:4480/?nosw"""
import http.server, os
from pathlib import Path
os.chdir(Path(__file__).resolve().parent.parent)
class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self): self.send_header("Cache-Control", "no-store"); super().end_headers()
    def log_message(self, *a): pass
http.server.ThreadingHTTPServer(("127.0.0.1", 4480), H).serve_forever()
