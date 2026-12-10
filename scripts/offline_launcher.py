#!/usr/bin/env python3
"""Serve this archive locally without external Python packages. Ctrl+C stops it."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os
import sys
import threading
import webbrowser

if __name__ == '__main__':
    root = Path(__file__).resolve().parent
    lobby = root / 'local-lobby'
    if sys.version_info >= (3, 11) and lobby.is_dir():
        sys.path.insert(0, str(lobby))
        for flag in ('AIOHTTP_NO_EXTENSIONS', 'MULTIDICT_NO_EXTENSIONS', 'YARL_NO_EXTENSIONS',
                     'PROPCACHE_NO_EXTENSIONS', 'FROZENLIST_NO_EXTENSIONS'):
            os.environ[flag] = '1'
        os.environ['ALLOWED_ORIGINS'] = 'http://localhost:8088,http://127.0.0.1:8088'
        from app import create_app
        from aiohttp import web
        url = 'http://127.0.0.1:8088/'
        threading.Timer(.5, lambda: webbrowser.open(url)).start()
        web.run_app(create_app(root), host='127.0.0.1', port=8088, access_log=None)
        sys.exit(0)
    handler = partial(SimpleHTTPRequestHandler, directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1', 8088), handler) as server:
        url = f'http://127.0.0.1:{server.server_port}/'
        print(f'Hover offline: {url}\nStop: Ctrl+C / Beenden: Strg+C', flush=True)
        threading.Timer(.5, lambda: webbrowser.open(url)).start()
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
