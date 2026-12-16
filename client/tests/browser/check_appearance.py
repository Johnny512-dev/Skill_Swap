"""Optional isolated Chromium smoke test. Requires Python Playwright and Chromium.
Run from any directory: python client/tests/browser/check_appearance.py
This exercises the actual CSS and bootstrap with a static fixture, not React or SQL.
"""
from urllib.parse import urlparse
import mimetypes
from pathlib import Path
from playwright.sync_api import sync_playwright
import os, shutil

root = Path(__file__).resolve().parents[2]
url = 'https://skillswap.test/tests/browser/appearance-fixture.html'

def serve_fixture(route):
    # All requests are fulfilled from local files; no real network is accessed.
    path = (root / urlparse(route.request.url).path.lstrip('/')).resolve()
    if not path.is_relative_to(root) or not path.is_file():
        route.fulfill(status=404, body='Not found')
        return
    route.fulfill(status=200, content_type=mimetypes.guess_type(path.name)[0] or 'application/octet-stream', body=path.read_bytes())

def contrast(a,b):
    def lum(rgb):
        channels=[x/255 for x in rgb]
        return sum(k*(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4) for k,x in zip([.2126,.7152,.0722],channels))
    x,y=sorted([lum(a),lum(b)])
    return (y+.05)/(x+.05)

def rgb(page, selector, prop):
    import re
    val=page.locator(selector).first.evaluate('(el,p)=>getComputedStyle(el)[p]',prop)
    return tuple(map(int,re.findall(r'\d+',val)[:3]))

with sync_playwright() as p:
        executable=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium')
        browser=p.chromium.launch(executable_path=executable, args=['--no-sandbox'])
        ctx=browser.new_context(color_scheme='dark',viewport={'width':1280,'height':900})
        ctx.route("https://skillswap.test/**",serve_fixture)
        page=ctx.new_page(); page.goto(url)
        assert page.locator('html').get_attribute('data-theme')=='dark'
        assert rgb(page,'html','backgroundColor')==(17,19,24)
        assert rgb(page,'.whiteboard-paper','backgroundColor')==(255,255,255)
        assert rgb(page,'.card','backgroundColor')==(25,28,36)
        for selector in ['.ai-message.assistant','.ai-message.user','.input-field','.status.bg-emerald-50','.status.bg-amber-50','.status.bg-red-50','.btn-primary']:
            ratio=contrast(rgb(page,selector,'color'),rgb(page,selector,'backgroundColor'))
            assert ratio>=4.5,(selector,ratio)
            print(f'{selector}: {ratio:.2f}:1 contrast')
        page.locator('#theme').select_option('light'); assert page.locator('html').get_attribute('data-theme')=='light'
        assert page.locator('#draft').input_value()=='Keep my draft'
        assert page.locator('input[value="light"]').is_checked()
        page.reload(); assert page.locator('html').get_attribute('data-theme')=='light'
        page2=ctx.new_page(); page2.goto(url)
        page2.locator('#theme').select_option('dark'); page.wait_for_function("document.documentElement.dataset.theme === 'dark'")
        page.locator('#theme').select_option('system'); page.emulate_media(color_scheme='light');page.wait_for_function("document.documentElement.dataset.theme === 'light'")
        page.emulate_media(color_scheme='dark');page.wait_for_function("document.documentElement.dataset.theme === 'dark'")
        for width in [320,375,768,1280]:
            page.set_viewport_size({'width':width,'height':900})
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),width
        print('Chromium fixture: system switching, persisted selection, cross-tab updates, draft preservation, sample contrast and responsive widths passed.')
        if os.environ.get('THEME_SCREENSHOT'): page.screenshot(path=os.environ['THEME_SCREENSHOT'],full_page=True)
        browser.close()

