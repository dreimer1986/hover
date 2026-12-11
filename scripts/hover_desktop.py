#!/usr/bin/env python3
"""Run the extended Hover site in native desktop windows using PySide6."""
import argparse
import json
import os
import sys
from pathlib import Path

from PySide6.QtCore import Qt, QUrl
from PySide6.QtGui import QDesktopServices, QIcon
from PySide6.QtWidgets import QApplication, QFileDialog, QMessageBox
from PySide6.QtWebEngineCore import QWebEnginePage, QWebEngineProfile, QWebEngineScript, QWebEngineSettings
from PySide6.QtWebEngineWidgets import QWebEngineView

SITES = {'nas': 'https://hover.dreimer.de/play/modified/',
         'github': 'https://dreimer1986.github.io/hover/play/modified/'}


def game_url(site):
    if site in SITES:
        return QUrl(SITES[site])
    url = QUrl(site)
    if (not url.isValid() or not url.host() or url.userInfo() or url.hasQuery() or url.hasFragment()
            or (url.scheme() != 'https' and not (url.scheme() == 'http' and url.host() in ('localhost','127.0.0.1','::1')))):
        raise argparse.ArgumentTypeError('Expected nas, github or an HTTPS Hover server URL')
    if not url.path().rstrip('/').endswith('/play/modified'):
        url.setPath(url.path().rstrip('/') + '/play/modified/')
    else:
        url.setPath(url.path().rstrip('/') + '/')
    return url

ICON = Path(__file__).resolve().with_name('hover.ico')
if not ICON.is_file():
    ICON = Path(__file__).resolve().parents[1] / 'web/assets/images/ui/favicon.ceb3714b.ico'


class HoverPage(QWebEnginePage):
    def __init__(self, desktop, view):
        super().__init__(desktop.profile, view)
        self.desktop = desktop


    def acceptNavigationRequest(self, url, kind, main_frame):
        if not main_frame or url.toString() == 'about:blank':
            return True
        game = self.desktop.game
        if (url.scheme(),url.host(),url.port()) == (game.scheme(),game.host(),game.port()) and url.path().startswith(game.path().removesuffix('play/modified/')):
            return True
        if url.scheme() in ('https', 'http') and kind == self.NavigationType.NavigationTypeLinkClicked:
            QDesktopServices.openUrl(url)
        return False


class Desktop:
    def __init__(self, game=None):
        self.game = game or game_url('nas')
        self.windows = set()
        self.profile = QWebEngineProfile('Hover', QApplication.instance())
        self.profile.downloadRequested.connect(self.download)
        self.set_defaults()
        self.main = self.window()
        self.main.resize(1100, 800)
        self.main.loadFinished.connect(self.loaded)
        self.main.setUrl(self.game)
        self.main.show()

    def set_defaults(self):
        defaults = QWebEngineScript()
        defaults.setName('Initial Retro desktop preferences')
        defaults.setInjectionPoint(QWebEngineScript.InjectionPoint.DocumentCreation)
        defaults.setWorldId(QWebEngineScript.ScriptWorldId.MainWorld)
        defaults.setSourceCode("""
            (()=>{if(location.origin===new URL(GAME_URL).origin && location.pathname.startsWith(GAME_PATH)){
              window.hoverNativeDesktop=true;
              if(localStorage.getItem('hover-desktop-initialized')) return;
              const prefs=JSON.parse(localStorage.getItem('hover-preferences')||'{}');
              prefs.retroWindowMode='browser';
              localStorage.setItem('hover-preferences',JSON.stringify(prefs));
              localStorage.setItem('hover-menu-theme','retro');
              localStorage.setItem('hover-desktop-initialized','1');
            }})();
        """.replace('GAME_URL', json.dumps(self.game.toString()))
           .replace('GAME_PATH', json.dumps(self.game.path())))
        self.profile.scripts().clear()
        self.profile.scripts().insert(defaults)

    def loaded(self, success):
        if success:
            return
        box = QMessageBox(self.main)
        box.setWindowTitle('Hover Desktop')
        box.setText('Hover konnte nicht geladen werden / Could not load Hover:\n' + self.game.toString())
        retry = box.addButton(QMessageBox.StandardButton.Retry)
        alternate = 'github' if self.game == game_url('nas') else 'nas'
        switch = box.addButton('GitHub Pages' if alternate == 'github' else 'hover.dreimer.de',
                               QMessageBox.ButtonRole.ActionRole)
        box.addButton(QMessageBox.StandardButton.Close)
        box.exec()
        if box.clickedButton() is retry:
            self.main.reload()
        elif box.clickedButton() is switch:
            self.game = game_url(alternate)
            self.set_defaults()
            self.main.setUrl(self.game)
        else:
            self.main.close()

    def window(self):
        view = QWebEngineView()
        view.setAttribute(Qt.WidgetAttribute.WA_DeleteOnClose)
        view.setWindowTitle('Hover!')
        page = HoverPage(self, view)
        view.setPage(page)
        self.windows.add(view)
        view.destroyed.connect(lambda: self.closed(view))
        view.titleChanged.connect(lambda title: view.setWindowTitle(title or 'Hover!'))
        page.windowCloseRequested.connect(view.close)
        page.geometryChangeRequested.connect(view.setGeometry)
        page.settings().setAttribute(QWebEngineSettings.WebAttribute.FullScreenSupportEnabled, True)

        def fullscreen(request):
            request.accept()
            if request.toggleOn():
                view.showFullScreen()
            else:
                view.showNormal()

        def open_window(request):
            if not request.isUserInitiated():
                return
            child = self.window()
            child.resize(816, 650)
            if request.requestedGeometry().isValid():
                child.setGeometry(request.requestedGeometry())
            request.openIn(child.page())
            child.show()

        page.fullScreenRequested.connect(fullscreen)
        page.newWindowRequested.connect(open_window)
        return view

    def closed(self, view):
        self.windows.discard(view)
        if view is self.main:
            for child in list(self.windows):
                child.close()

    def download(self, request):
        path, _ = QFileDialog.getSaveFileName(
            QApplication.activeWindow(), 'Hover!', str(Path(request.downloadDirectory()) / request.downloadFileName())
        )
        if path:
            target = Path(path)
            request.setDownloadDirectory(str(target.parent))
            request.setDownloadFileName(target.name)
            request.accept()
        else:
            request.cancel()


def install_menu_entry():
    directory = Path(os.environ.get('XDG_DATA_HOME') or Path.home() / '.local/share') / 'applications'
    directory.mkdir(parents=True, exist_ok=True)
    entry = directory / 'hover-archive-desktop.desktop'

    def argument(path):
        text = str(path).replace('%', '%%')
        for char in ('\\', '"', '$', chr(96)):
            text = text.replace(char, '\\' + char)
        return '"' + text.replace('\\', '\\\\') + '"'

    entry.write_text(
        '[Desktop Entry]\nType=Application\nName=Hover Desktop\n'
        'Comment=Play Hover in native desktop windows\n'
        'Comment[de]=Hover in eigenen Desktopfenstern spielen\n'
        f'Exec={argument(sys.executable)} {argument(Path(__file__).resolve())}\n'
        f'Icon={ICON}\nTerminal=false\nCategories=Game;ArcadeGame;\n', encoding='utf-8')
    print(entry)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--site', type=game_url, default='nas', help='nas (default), github, or your HTTPS server URL')
    parser.add_argument('--install-menu', action='store_true', help='install the Linux applications menu entry')
    args = parser.parse_args()
    if args.install_menu:
        install_menu_entry()
        sys.exit(0)
    app = QApplication(sys.argv)
    app.setApplicationName('Hover Desktop')
    app.setOrganizationName('Hover Archive')
    icon = Path(getattr(sys, '_MEIPASS', '')) / 'hover.ico' if getattr(sys, 'frozen', False) else ICON
    if icon.is_file():
        app.setWindowIcon(QIcon(str(icon)))
    desktop = Desktop(args.site)
    sys.exit(app.exec())
