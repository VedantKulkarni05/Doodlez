"""Serve a static export locally, including its real 404 document."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

OUT = Path(__file__).resolve().parents[1] / "out"


class PreviewHandler(SimpleHTTPRequestHandler):
    def send_error(self, code, message=None, explain=None):
        # Match static hosting's required 404 mapping without rewriting valid URLs.
        if code == 404 and (OUT / "404.html").is_file():
            body = (OUT / "404.html").read_bytes()
            self.send_response(404)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            if self.command != "HEAD":
                self.wfile.write(body)
        else:
            super().send_error(code, message, explain)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=3000)
    parser.add_argument("--port-file", type=Path)
    args = parser.parse_args()
    if not (OUT / "index.html").is_file():
        parser.error("Run pnpm run web:build before previewing.")
    with ThreadingHTTPServer(("127.0.0.1", args.port), partial(PreviewHandler, directory=str(OUT))) as server:
        port = server.server_port
        if args.port_file:
            args.port_file.write_text(str(port))
        print(f"Static preview: http://127.0.0.1:{port}/", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
