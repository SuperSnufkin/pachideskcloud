import re,sys,io,urllib.request,subprocess
from playwright.sync_api import sync_playwright, expect
U='http://localhost:4173/'; PW='caballo grapa bateria correcta'; S='/tmp/shots/'
MOCK='''()=>{const q=(o,b)=>fetch('/mock?'+o,b===undefined?{}:{method:'POST',body:b});return __ycd.attach({pinned:async()=>{const i=+await(await q('op=pinned')).text();return i?{id:i}:null},get:async i=>{const r=await q('op=get&id='+i);if(!r.ok)throw Error('falta '+i);return new Uint8Array(await r.arrayBuffer())},put:async b=>+await(await q('op=put',b)).text(),pin:i=>q('op=pin&id='+i),del:a=>q('op=del',JSON.stringify(a)),close(){}})}'''
errs=[]
def page(b,**k):  # tiempo corto para fallar pronto
    c=b.new_context(service_workers='block',**k); p=c.new_page(); p.set_default_timeout(9000); p.on('pageerror',lambda e:errs.append(str(e))); p.on('console',lambda m:errs.append(m.text) if m.type=='error' and '404' not in m.text else None); return p
def sync(p):
    p.evaluate('()=>__ycd.sync()'); p.wait_for_function("()=>__ycd.state!=='sync'"); p.evaluate('()=>__ycd.sync()'); p.wait_for_function("()=>__ycd.state!=='sync'"); assert p.evaluate('()=>__ycd.state')=='ok',p.evaluate('()=>__ycd.info')
def login(p,pw=PW): p.fill('input[type=password]',pw); p.click('text=Entrar')
ok=lambda m:print('OK',m)

def app(p,n): p.locator('.mbtn').click(); p.locator('.mres .nrow:has-text("%s")'%n).first.click()
def ids(): return eval(urllib.request.urlopen(U+'mock?op=dump').read())['ids']
def shut(p): p.evaluate("()=>document.querySelectorAll('.win').forEach(w=>w.querySelector('.wx').click())"); p.wait_for_timeout(300)

def up(p,sel,f):
    with p.expect_file_chooser() as fc: p.locator(sel).first.click()
    fc.value.set_files(f)
with sync_playwright() as pw:
    b=pw.chromium.launch(); q=page(b,viewport=dict(width=393,height=852),has_touch=True,is_mobile=True,device_scale_factor=2,accept_downloads=True); q.goto(U)
    i=q.locator('input[type=password]'); i.nth(0).fill(PW); i.nth(1).fill(PW); q.click('text=Crear mi bóveda'); q.click('text=Ya la guardé, entrar'); q.wait_for_selector('#desk')
    ic=lambda n:q.locator('.dicons [data-app]').nth(n).tap()
    ic(2); up(q,'.win.act .b.pri',['/tmp/raw/foto.jpg','/tmp/raw/a.NEF']); q.wait_for_selector('text=2 archivos guardados'); q.wait_for_function("()=>document.querySelectorAll('.ph img').length===2")
    q.click('.win.act >> text=Seleccionar'); q.locator('.ph').nth(0).tap(); q.wait_for_selector('text=1 seleccionadas'); q.screenshot(path=S+'z1.png'); q.locator('.b.del').tap(); q.wait_for_function("()=>document.querySelectorAll('.ph').length===1"); q.click('.toast >> text=Deshacer'); q.wait_for_function("()=>document.querySelectorAll('.ph').length===2"); ok('Fotos: seleccionar, eliminar, deshacer')
    q.locator('.ph').nth(0).tap(); q.wait_for_selector('.vbar'); q.wait_for_timeout(700); q.screenshot(path=S+'z2.png'); q.locator('.vbar [aria-label="Eliminar"]').tap(); q.wait_for_timeout(500); assert q.locator('.vcap').inner_text().startswith('1 de 1'); q.locator('.vbar [aria-label="Eliminar"]').tap(); q.wait_for_selector('.vbar',state='detached'); q.wait_for_selector('text=Aquí aparecen todas'); q.go_back(); ok('Fotos: eliminar desde el visor')
    ic(11); q.click('.win.act >> text=Seleccionar') if q.locator('.win.act >> text=Seleccionar').count() else None; assert q.locator('.f').count()==2; q.go_back(); 
    while q.locator('.win').count(): q.go_back(); q.wait_for_timeout(100)
    ic(0); up(q,'.win.act .b.pri',['/tmp/raw/mio.zip','/tmp/raw/cosas.tar.gz','/tmp/raw/clave.zip','/tmp/raw/juego.html']); q.wait_for_selector('text=4 archivos guardados'); q.screenshot(path=S+'z3.png')
    q.locator('.wm:has-text("mio.zip") .dots').tap(); q.wait_for_timeout(200); q.screenshot(path=S+'z4.png'); q.click('.sheet >> text=Descomprimir'); q.wait_for_selector('text=/Listo: carpeta mio con 3/'); q.locator('.f:has-text("mio")').first.tap(); q.locator('.f:has-text("Fotos")').tap(); q.locator('.f:has-text("ñandú día.txt")').wait_for(); ok('descomprimir ZIP con acentos')
    q.go_back(); q.go_back(); q.locator('.f:has-text("clave.zip")').tap(); q.click('.modal >> text=Descomprimir'); q.wait_for_selector('text=El ZIP tiene contraseña'); q.locator('.f:has-text("cosas.tar.gz")').tap(); q.click('.modal >> text=Descomprimir'); q.wait_for_selector('text=/Listo: carpeta juego con 6/'); ok('TAR.GZ y aviso de ZIP con contraseña')
    # comprimir carpeta y verificar con herramientas externas
    q.locator('.wm:has(.f[title="mio"]) .dots').tap(); q.click('.sheet >> text=Comprimir'); q.fill('.modal input','salida'); q.click('.modal >> text=Aceptar'); q.wait_for_selector('text=/Creado salida.zip/'); q.locator('.wm:has-text("salida.zip") .dots').tap()
    with q.expect_download() as d: q.click('.sheet >> text=Descargar')
    d.value.save_as('/tmp/raw/salida.zip'); import zipfile; z=zipfile.ZipFile('/tmp/raw/salida.zip'); assert z.testzip() is None and 'mio/Fotos/ñandú día.txt' in z.namelist() and z.read('mio/Fotos/a.jpg')==open('/tmp/raw/foto.jpg','rb').read(),z.namelist(); ok('comprimir: válido y contenido idéntico')
    q.locator('.wm:has(.f[title="salida.zip"]) .dots').tap(); q.click('.sheet >> text=Eliminar'); q.wait_for_selector('.f[title="salida.zip"]',state='detached'); ok('menú ⋮ eliminar')
    while q.locator('.win').count(): q.go_back(); q.wait_for_timeout(100)
    ic(9); up(q,'.win.act .b.pri',['/tmp/raw/juego.zip']); q.wait_for_selector('.win.act .f:has-text("juego"):has-text("varios")'); q.screenshot(path=S+'z5.png')
    for v in (1,2):
        q.locator('.win.act .f:has-text("varios")').tap(); f=q.frame_locator('.bview iframe'); f.locator('#r',has_text='modulo').wait_for(); r=f.locator('#r').inner_text(); assert r=='modulo,7,visita%d,40,true'%v,r; q.wait_for_timeout(500); q.go_back(); q.wait_for_selector('.bview',state='detached')
    ok('app HTML de varios archivos: módulos, fetch, imágenes, CSS y datos que se conservan')
    q.go_back(); print('ERRORES',[e for e in errs if 'serviceWorker' not in e])
