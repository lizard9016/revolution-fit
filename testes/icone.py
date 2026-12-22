from playwright.sync_api import sync_playwright as S
with S() as p:
    b=p.chromium.launch(); s=open('public/icone.svg').read()
    for n in (192,512):
        g=b.new_page(viewport={'width':n,'height':n}); g.set_content(f'<body style="margin:0"><div style="width:{n}px;height:{n}px">{s}</div>'); g.screenshot(path=f'public/icone-{n}.png')
