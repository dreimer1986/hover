#!/bin/sh
set -eu
cd "$(dirname "$0")"
target="${XDG_DATA_HOME:-$HOME/.local/share}/hover-desktop"
mkdir -p "$target"
install -m 644 hover_desktop.py hover.ico "$target/"
if python3 -c 'from PySide6.QtWebEngineWidgets import QWebEngineView' 2>/dev/null; then
    interpreter=$(command -v python3)
else
    python3 -m venv "$target/venv"
    interpreter="$target/venv/bin/python"
    "$interpreter" -m pip install 'PySide6==6.12.1'
fi
"$interpreter" "$target/hover_desktop.py" --install-menu
