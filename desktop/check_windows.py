"""Check the running Windows executable through the CI-only Qt debugger."""
import json
import sys
from contextlib import closing
import time
from websocket import create_connection

with closing(create_connection(sys.argv[1], suppress_origin=True, timeout=15)) as socket:
    for attempt in range(60):
        socket.send(json.dumps({
            'id': attempt, 'method': 'Runtime.evaluate', 'params': {
                'expression': """location.origin === 'https://hover.dreimer.de'
                    && !!window.HoverWindows && HoverPreferences.retroWindowMode === 'browser'
                    && !!document.querySelector('#mp-create')"""
            }
        }))
        while True:
            result = json.loads(socket.recv())
            if result.get('id') == attempt:
                break
        if result['result']['result'].get('value'):
            break
        time.sleep(1)
    else:
        sys.exit('Online game did not initialize in the packaged launcher')
