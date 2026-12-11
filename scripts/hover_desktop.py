#!/usr/bin/env python3
"""Run the extended Hover site in native desktop windows using PySide6."""
import os
import sys
from pathlib import Path

from PySide6.QtCore import Qt, QUrl
from PySide6.QtGui import QDesktopServices, QIcon
from PySide6.QtWidgets import QApplication, QFileDialog
from PySide6.QtWebEngineCore import QWebEnginePage, QWebEngineProfile, QWebEngineScript, QWebEngineSettings
from PySide6.QtWebEngineWidgets import QWebEngineView

GAME = QUrl('https://dreimer1986.github.io/hover/play/modified/')
ICON = Path(__file__).resolve().parents[1] / 'web/assets/images/ui/favicon.ceb3714b.ico'


class HoverPage(QWebEnginePage):
    def acceptNavigationRequest(self, url, kind, main_frame):
        if not main_frame or url.toString() == 'about:blank':
            return True
        if url.scheme() == 'https' and url.host() == GAME.host() and url.path().startswith('/hover/'):
            return True
        if url.scheme() in ('https', 'http') and kind == self.NavigationType.NavigationTypeLinkClicked:
            QDesktopServices.openUrl(url)
        return False


class Desktop:
    def __init__(self):
        self.windows = set()
        self.profile = QWebEngineProfile('Hover', QApplication.instance())
        self.profile.downloadRequested.connect(self.download)
        defaults = QWebEngineScript()
        defaults.setName('Initial Retro desktop preferences')
        defaults.setInjectionPoint(QWebEngineScript.InjectionPoint.DocumentCreation)
        defaults.setWorldId(QWebEngineScript.ScriptWorldId.MainWorld)
        defaults.setSourceCode("""
            if(location.origin==='https://dreimer1986.github.io' && location.pathname.startsWith('/hover/play/modified/') &&
               !localStorage.getItem('hover-desktop-initialized')){
              const prefs=JSON.parse(localStorage.getItem('hover-preferences')||'{}');
              prefs.retroWindowMode='browser';
              localStorage.setItem('hover-preferences',JSON.stringify(prefs));
              localStorage.setItem('hover-menu-theme','retro');
              localStorage.setItem('hover-desktop-initialized','1');
            }
        """)
        self.profile.scripts().insert(defaults)
        self.main = self.window()
        self.main.resize(1100, 800)
        self.main.setUrl(GAME)
        self.main.show()

    def window(self):
        view = QWebEngineView()
        view.setAttribute(Qt.WidgetAttribute.WA_DeleteOnClose)
        view.setWindowTitle('Hover!')
        page = HoverPage(self.profile, view)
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
    if sys.argv[1:] == ['--install-menu']:
        install_menu_entry()
        sys.exit(0)
    app = QApplication(sys.argv)
    app.setApplicationName('Hover Desktop')
    app.setOrganizationName('Hover Archive')
    if ICON.is_file():
        app.setWindowIcon(QIcon(str(ICON)))
    desktop = Desktop()
    sys.exit(app.exec())
