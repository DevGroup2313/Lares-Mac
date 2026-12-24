# LARES  |  Copyright (c) 2026 Yannie D. Forest. All rights reserved.
# NO LICENCE IS GRANTED. No copying, adaptation, redistribution, reverse
# engineering or commercial use without the author's written permission.
# See LICENCE.txt.
# -*- mode: python ; coding: utf-8 -*-
#
# Lares for Mac: the recipe PyInstaller follows to make Lares.app.
# The cloud build (.github/workflows/build-mac.yml) runs it; you do not.
#
# The app is lares_app.py (a small server on this Mac's own loopback address,
# and a window) with the page lares.html inside it. The window is pywebview's,
# which draws with the Mac's own WebKit.

import json
import os
import re
import sys

from PyInstaller.utils.hooks import collect_all

# who the app is comes from app.json: the name under the icon, the bundle id, the file names
try:
    with open(os.path.join(SPECPATH, 'app.json'), encoding='utf-8') as _fh:
        _cfg = json.load(_fh)
except Exception:
    _cfg = {}
APP_NAME = re.sub(r'\s+', ' ', re.sub(r'[^A-Za-z0-9 ._-]', '', str(_cfg.get('name') or ''))).strip() or 'Lares'
APP_FILE = re.sub(r'[^A-Za-z0-9._-]', '', str(_cfg.get('file_name') or '')) or 'Lares'
APP_ID = str(_cfg.get('app_id') or 'com.yannieforest.nexus')
if not re.match(r'^[A-Za-z][A-Za-z0-9]*(\.[A-Za-z][A-Za-z0-9]*)+$', APP_ID):
    raise SystemExit('app.json: app_id %r is not a valid id (letters and digits, dots between)' % APP_ID)
APP_VERSION = str(_cfg.get('version') or '0.1')
APP_BUILD = os.environ.get('LARES_BUILD') or APP_VERSION

_own = [('lares.html', '.')]
# 0.16: lares.icns beside the program as well, for the app to give itself as its own icon on macOS 26 (lares_app.py, SEAL)
for _f in ('app.json', 'LICENCE.txt', 'THIRD_PARTY_NOTICES.txt', 'lares.png', 'lares.icns'):
    if os.path.isfile(os.path.join(SPECPATH, _f)):
        _own.append((_f, '.'))
ICON = 'lares.icns' if os.path.isfile(os.path.join(SPECPATH, 'lares.icns')) else None

extra_datas = []
# the way to the Mac's security chip (from 0.15), made by tools/build_enclave.sh
if not os.path.isfile(os.path.join(SPECPATH, 'liblares_enclave.dylib')):
    raise SystemExit('liblares_enclave.dylib is not made yet: run tools/build_enclave.sh first')
extra_binaries = [('liblares_enclave.dylib', '.')]
extra_hidden = []
# pywebview loads its own JavaScript from disk while a window opens, so those files travel inside the app;
# collect_all takes a package's modules, data and binaries together, and skips a package that is absent
for _pkg in ('webview', 'proxy_tools', 'objc', 'Foundation', 'AppKit', 'WebKit', 'UniformTypeIdentifiers', 'PyObjCTools'):
    try:
        _d, _b, _h = collect_all(_pkg)
        extra_datas += _d
        extra_binaries += _b
        extra_hidden += _h
    except Exception as _e:
        print('lares: nothing collected for %s (%s)' % (_pkg, _e))

a = Analysis(
    ['lares_app.py'],
    pathex=[],
    binaries=extra_binaries,
    datas=extra_datas + _own,
    # pywebview chooses its window kind while it runs, so nothing imports these by name; left out, the app
    # builds and then cannot draw a window
    hiddenimports=[
        'webview.platforms.cocoa',
        'objc',
        'Foundation',
        'AppKit',
        'WebKit',
        'UniformTypeIdentifiers',
        'PyObjCTools',
        'PyObjCTools.AppHelper',
        'http.server',
        'socketserver',
        'urllib.request',
        'urllib.error',
        'json',
        'functools',
        'threading',
    ] + extra_hidden,
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=['tkinter'],
    noarchive=False,
)

pyz = PYZ(a.pure)

exe = EXE(
    pyz,
    a.scripts,
    [],
    exclude_binaries=True,
    name=APP_FILE,
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=False,
    console=False,
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
    icon=ICON,
)

coll = COLLECT(
    exe,
    a.binaries,
    a.datas,
    strip=False,
    upx=False,
    upx_exclude=[],
    name=APP_FILE,
)

if sys.platform == 'darwin':
    app = BUNDLE(
        coll,
        name=APP_FILE + '.app',
        icon=ICON,
        bundle_identifier=APP_ID,
        info_plist={
            'CFBundleName': APP_NAME,
            'CFBundleDisplayName': APP_NAME,
            'CFBundleShortVersionString': APP_VERSION,
            'CFBundleVersion': APP_BUILD,
            'NSHighResolutionCapable': True,
            'LSMinimumSystemVersion': '11.0',
            'LSApplicationCategoryType': 'public.app-category.utilities',
            'NSHumanReadableCopyright': 'Copyright (c) 2026 Yannie D. Forest. All rights reserved.',
        },
    )
