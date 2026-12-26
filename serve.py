#!/usr/bin/env python3
"""Lokaler Server fuer Kiezkloppe, ohne Internet und ohne Cache."""
import http.server, os, sys
os.chdir(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.woff2': 'font/woff2'}
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store'); super().end_headers()
    def log_message(self, *a): pass
port = int(sys.argv[1]) if len(sys.argv) > 1 else 4173
print(f'Kiezkloppe laeuft: http://localhost:{port}  (beenden mit Ctrl+C)', flush=True)
class S(http.server.ThreadingHTTPServer):
    request_queue_size = 256  # die Seite laedt viele Dateien gleichzeitig
    daemon_threads = True
S(('127.0.0.1', port), H).serve_forever()
