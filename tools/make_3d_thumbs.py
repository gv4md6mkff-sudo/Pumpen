"""Erzeugt die 3D-Vorschaubilder (Sammelbilder media3d/thumbs/s*.jpg + index.json)
für alle Übungen ohne Foto. Benötigt: pip install playwright opencv-python && playwright install chromium
Aufruf im App-Ordner:  python tools/make_3d_thumbs.py"""
import asyncio, subprocess, time, json, base64, os, sys
import numpy as np, cv2
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HARNESS = '''<!DOCTYPE html><html><head><meta charset="utf-8"></head><body><script>window.__RF3D_TEST=1;</script>
<script src="config.js"></script><script src="desc.js"></script><script src="data.js"></script><script src="figure.js"></script><script src="anim.js"></script><script src="rf3d.js"></script></body></html>'''
async def main():
    open(os.path.join(ROOT, '_thumbs.html'), 'w').write(HARNESS)
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8799', '-d', ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
    photos = set(json.load(open(os.path.join(ROOT, 'media/index.json')))['images'])
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
            pg = await b.new_page(); await pg.goto('http://localhost:8799/_thumbs.html'); await pg.wait_for_function('window.RF3D', timeout=60000)
            todo = [x for x in await pg.evaluate('Object.values(RF_DATA.EX).map(e=>[e.name,e.slug])') if x[1] not in photos]
            C, R, W, H = 8, 8, 320, 240; per = C * R; mp = {}; sheets = {}
            for k, (n, sl) in enumerate(todo):
                url = await pg.evaluate(f'RF3D.thumb(RF_DATA.EX[{json.dumps(n)}],400,300).then(r=>r.url)')
                im = cv2.imdecode(np.frombuffer(base64.b64decode(url.split(',')[1]), np.uint8), 1)
                s, i = divmod(k, per); sheet = sheets.setdefault(s, np.full((R * H, C * W, 3), (234, 233, 233), np.uint8))
                r, c = divmod(i, C); sheet[r*H:(r+1)*H, c*W:(c+1)*W] = cv2.resize(im, (W, H), interpolation=cv2.INTER_AREA); mp[sl] = [s, i]
            out = os.path.join(ROOT, 'media3d/thumbs'); os.makedirs(out, exist_ok=True)
            for s, sh in sheets.items(): cv2.imwrite(os.path.join(out, f's{s}.jpg'), sh, [cv2.IMWRITE_JPEG_QUALITY, 80])
            json.dump({'cols': C, 'rows': R, 'map': mp}, open(os.path.join(out, 'index.json'), 'w'), separators=(',', ':'))
            print(len(mp), 'Vorschaubilder,', len(sheets), 'Sammelbilder'); await b.close()
    finally:
        srv.kill(); os.remove(os.path.join(ROOT, '_thumbs.html'))
asyncio.run(main())
