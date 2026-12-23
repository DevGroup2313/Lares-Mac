#!/usr/bin/env python3
# LARES  |  Copyright (c) 2026 Yannie D. Forest. All rights reserved.
# NO LICENCE IS GRANTED. See LICENCE.txt.
#
# Prints a recovery sheet (from 0.13) from the Mac's own window, as the app
# does, and reads the printed page back: the four rows of its key, its open
# code, one page, and nothing of the rest of Lares on it. The page is saved as
# a file in place of the print panel, which no test can press; everything
# before that is the app's own way of printing (pywebview's print_webview).
# The person is invented, and the household is made for the test alone, in a
# window that keeps nothing.
#   python3 tests/print_on_mac.py <where the printed page goes>.pdf      (on a Mac, with pywebview)
import json
import os
import re
import sys
import threading
import time

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import lares_app  # noqa: E402
import AppKit  # noqa: E402
import Foundation  # noqa: E402
import webview  # noqa: E402
from webview.platforms import cocoa  # noqa: E402

OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else "sheet.pdf")
SAID = {}

GO = """(function(){var o=window.__pr={at:'the door'},pw='quiet-lantern-brook-41';function q(x){return document.querySelector(x);}function all(x){return Array.from(document.querySelectorAll(x));}
function until(f){return new Promise(function(yes,no){var n=300;(function go(){var v;try{v=f();}catch(e){v=null;}if(v)yes(v);else if(n--<1)no(new Error(String(f).slice(0,80)));else setTimeout(go,150);})();});}
function put(n,v){q('#sgCard [name='+n+']').value=v;}function next(){q('#sgCard button[type=submit]').click();}function text(l){return l.textContent.trim();}function rows(x){return all(x).map(function(l){return l.textContent.replace(/[^0-9A-Z]/g,'');});}
var words;until(function(){return window.__sg&&window.__sg.ready&&q('#ndStars .star');}).then(function(e){e.click();return until(function(){return q('#sgCard [name=p1]');});}).then(function(){put('name','Ora');put('p1',pw);put('p2',pw);next();
return until(function(){return all('#sgCard .sg-words li').length===10;});}).then(function(){words=all('#sgCard .sg-words li').map(text);next();return until(function(){return q('#sgCard [name=w1]');});}).then(function(){
var a=all('#sgCard .sg-f>span:first-child').map(function(e){return parseInt(e.textContent.replace(/[^0-9]/g,''),10);});put('w1',words[a[0]-1]);put('w2',words[a[1]-1]);next();o.at='sealing';return until(function(){return document.getElementById('introDoor').hidden;});}).then(function(){
q('#sgKey').click();return until(function(){return q('#sgMenu [data-sgm=sheet]');});}).then(function(e){e.click();return until(function(){return q('#sgCard [name=p]');});}).then(function(){put('p',pw);next();return until(function(){return q('#sgCard .sg-code');});}).then(function(){
o.key=rows('#sgCard .sg-code li');o.print=!!q('#sgCard [data-sg=print]');q('#sgCard [data-sg=print]').click();return until(function(){return q('#sgPaper');});}).then(function(){o.open=rows('#sgPaper .sg-code li').slice(4);o.at='printing';o.done=true;}).catch(function(e){o.error=String(e);o.done=true;});})();"""


def save(view):
    """pywebview's own print_webview, line for line, with the panel left out and the page saved."""
    info = AppKit.NSPrintInfo.sharedPrintInfo().copy()
    info.setHorizontalPagination_(AppKit.NSFitPagination)
    info.setHorizontallyCentered_(Foundation.NO)
    info.setVerticallyCentered_(Foundation.NO)
    b, paper = info.imageablePageBounds(), info.paperSize()
    if Foundation.NSWidth(b) > paper.width:
        b.origin.x, b.size.width = 0, paper.width
    if Foundation.NSHeight(b) > paper.height:
        b.origin.y, b.size.height = 0, paper.height
    info.setBottomMargin_(Foundation.NSMinY(b))
    info.setTopMargin_(paper.height - Foundation.NSMinY(b) - Foundation.NSHeight(b))
    info.setLeftMargin_(Foundation.NSMinX(b))
    info.setRightMargin_(paper.width - Foundation.NSMinX(b) - Foundation.NSWidth(b))
    info.setJobDisposition_(AppKit.NSPrintSaveJob)
    info.dictionary()[AppKit.NSPrintJobSavingURL] = Foundation.NSURL.fileURLWithPath_(OUT)
    op = view._printOperationWithPrintInfo_(info)
    op.setShowsPrintPanel_(False)
    op.setShowsProgressPanel_(False)
    SAID["asked"] = True
    op.runOperationModalForWindow_delegate_didRunSelector_contextInfo_(view.window(), None, None, None)


def drive(window):
    try:
        time.sleep(3)
        window.run_js(GO)
        for _ in range(240):
            time.sleep(0.5)
            got = window.run_js("JSON.stringify(window.__pr||{})")
            SAID["page"] = json.loads(got) if isinstance(got, str) else (got or {})
            if SAID["page"].get("done"):
                break
        size = -1
        for _ in range(60):
            time.sleep(0.5)
            now = os.path.getsize(OUT) if os.path.isfile(OUT) else 0
            if now and now == size:
                break
            size = now
    except Exception as e:
        SAID["error"] = "%s: %s" % (type(e).__name__, e)
    window.destroy()


def main():
    if os.path.exists(OUT):
        os.remove(OUT)
    cocoa.BrowserView.print_webview = staticmethod(save)
    httpd, port = lares_app.serve()
    w = webview.create_window("Lares", "http://127.0.0.1:%d/%s" % (port, lares_app.PAGE), width=1280, height=860)
    threading.Timer(240, lambda: os._exit(3)).start()
    webview.start(drive, (w,), private_mode=True)
    from Quartz import PDFDocument
    page = SAID.get("page") or {}
    doc = PDFDocument.alloc().initWithURL_(Foundation.NSURL.fileURLWithPath_(OUT)) if os.path.isfile(OUT) else None
    text = str(doc.string() or "") if doc else ""
    flat = re.sub(r"[^0-9A-Z]", "", text)
    r = {"the page asked for the print": bool(SAID.get("asked")), "a page was printed": bool(doc), "one page": bool(doc) and doc.pageCount() == 1,
         "the four rows of the key": len(page.get("key") or []) == 4 and all(k in flat for k in page["key"]),
         "the open code": len(page.get("open") or []) == 4 and all(k in flat for k in page["open"]),
         "its words": "Recovery sheet, marked" in text and "Keep it well" in text, "nothing else of Lares": bool(text) and "Press your star" not in text and "All is well" not in text}
    ok = all(r.values())
    print("### The recovery sheet, printed from the Mac's window: %s" % ("passed" if ok else "FAILED"))
    for k, v in r.items():
        print("* %s: %s" % (k, "yes" if v else "NO"))
    if not ok:
        print("* What was seen: %s" % json.dumps({"at": page.get("at"), "error": page.get("error") or SAID.get("error"), "print key": page.get("print"), "bytes": os.path.getsize(OUT) if doc else 0, "text": text[:200]}))
    sys.stdout.flush()
    os._exit(0 if ok else 1)


if __name__ == "__main__":
    main()
