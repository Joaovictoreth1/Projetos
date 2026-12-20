"""Serve the root below a GitHub Pages-style project path."""

import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit


class Handler(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        relative = urlsplit(path).path.removeprefix("/Projetos/")
        return super().translate_path("/" + relative)

    def do_GET(self):
        if not self.path.startswith("/Projetos/"):
            self.send_error(404)
            return
        super().do_GET()


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[1]
    with ThreadingHTTPServer(
        ("127.0.0.1", int(sys.argv[1])), partial(Handler, directory=root)
    ) as server:
        server.serve_forever()
