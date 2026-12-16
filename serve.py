"""Tiny static server for ASTRAVIA with no-cache headers (dev helper)."""
import http.server
import socketserver
import os


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        super().end_headers()

    def log_message(self, fmt, *args):
        pass


socketserver.TCPServer.allow_reuse_address = True
port = int(os.environ.get("PORT", "3000"))
with socketserver.TCPServer(("0.0.0.0", port), Handler) as httpd:
    print(f"ASTRAVIA serving on http://0.0.0.0:{port}")
    httpd.serve_forever()
