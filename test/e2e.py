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
with sync_playwright() as pw:
    b=pw.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"]); p=page(b,viewport=dict(width=1280,height=800),accept_downloads=True); p.goto(U); p.screenshot(path=S+'1.png')
    i=p.locator('input[type=password]'); i.nth(0).fill(PW); i.nth(1).fill(PW); p.click('text=Crear mi bóveda'); rec=p.locator('.rec').inner_text(); p.click('text=Ya la guardé, entrar'); p.wait_for_selector('#desk'); ok('crear bóveda')
    p.locator('.dock button').nth(0).click(); p.dblclick('.f:has-text("Fotos")')
    with p.expect_file_chooser() as fc: p.click('text=Subir')
    fc.value.set_files(['/tmp/raw/a.NEF','/tmp/raw/foto.jpg','/tmp/raw/tono.mp3','/tmp/raw/clip.webm']); p.wait_for_selector('text=4 archivos guardados',timeout=60000); p.wait_for_function("()=>document.querySelectorAll('.f .th img').length===3"); p.screenshot(path=S+'2.png'); ok('subir RAW, JPG, audio, video + miniaturas')
    p.dblclick('.f:has-text("a.NEF")'); p.wait_for_function("()=>document.querySelector('.stage img')?.naturalWidth>1000"); print('   RAW preview',p.evaluate("()=>{const i=document.querySelector('.stage img');return i.naturalWidth+'x'+i.naturalHeight}")); p.screenshot(path=S+'3.png'); p.click('[aria-label="Usar como fondo"]'); p.wait_for_function("()=>document.querySelector('.wall').style.backgroundImage"); p.locator('.win.act .wx').click(); ok('visor RAW y fondo')
    p.locator('.dock button').nth(1).click(); p.click('text=Nueva nota'); p.fill('.note','Secreto muy privado\nsegunda línea'); p.wait_for_selector('text=Guardada y cifrada'); p.fill('.note','Secreto muy privado\nsegunda línea editada'); p.locator('.win.act .wx').click(); p.wait_for_selector('.nrow:has-text("Secreto muy privado")'); p.locator('.win.act .wx').click(); ok('nota')
    p.dblclick('.f:has-text("tono.mp3")'); p.wait_for_function("()=>document.querySelector('.player small')?.textContent.match(/0:0[1-9] \\//)",timeout=15000); ok('audio suena'); p.screenshot(path=S+'4.png')
    p.locator('.win.act .wx').click(); p.dblclick('.f:has-text("clip.webm")'); p.wait_for_function("()=>document.querySelector('video')?.currentTime>0"); p.locator('.win.act .wx').click(); ok('video')
    # nada legible en IndexedDB
    raw=p.evaluate('''async()=>{const d=await new Promise(r=>{const q=indexedDB.open('yourcloudedesk');q.onsuccess=()=>r(q.result)});let s='';for(const t of ['meta','chunks','cids','thumbs']){const [k,v]=await Promise.all(['getAllKeys','getAll'].map(m=>new Promise(r=>{const q=d.transaction(t).objectStore(t)[m]();q.onsuccess=()=>r(q.result)})));for(const x of [...k,...v])s+=x instanceof Uint8Array?new TextDecoder('latin1').decode(x):JSON.stringify(x)}return ['Secreto muy','a.NEF','Documentos','NIKON CORP','foto.jpg'].filter(w=>s.includes(w))}'''); assert raw==[],raw; ok('almacén local sin texto legible')
    p.click('[aria-label="Bloquear"]'); p.wait_for_selector('text=Entrar'); login(p,'mala contraseña x'); p.wait_for_selector('text=Contraseña incorrecta'); login(p); p.wait_for_selector('#desk'); ok('bloquear, rechazo y entrada')
    # sincronizar
    p.evaluate(MOCK); sync(p); a=urllib.request.urlopen(U+'mock?op=all').read(); assert b'Secreto' not in a and b'foto.jpg' not in a and b'NIKON' not in a; ok('nube sin texto legible'); print('  ',urllib.request.urlopen(U+'mock?op=dump').read())
    # vincular segundo dispositivo (móvil)
    p.locator('.mbtn').click(); p.locator('.mres .nrow:has-text("Ajustes")').click()
    p.evaluate('''async()=>0''')
    # Backup
    with p.expect_download() as d: p.click('text=Descargar copia')
    d.value.save_as('/tmp/raw/bk.ycdbak'); ok('copia')
    q=page(b,viewport=dict(width=393,height=852),has_touch=True,is_mobile=True,device_scale_factor=2); q.goto(U); q.screenshot(path=S+'5.png'); q.click('text=Ya tengo una bóveda'); q.screenshot(path=S+'6.png'); q.locator('input[type=file]').set_input_files('/tmp/raw/bk.ycdbak'); q.wait_for_selector('text=Olvidé mi contraseña'); login(q); q.wait_for_selector('#desk'); q.wait_for_timeout(800); q.screenshot(path=S+'7.png'); ok('restaurar copia en móvil')
    q.evaluate(MOCK); sync(q)
    q.locator('.dock button').nth(2).tap(); q.wait_for_function("()=>document.querySelectorAll('.ph img').length===2"); q.screenshot(path=S+'8.png'); q.locator('.ph').first.tap(); q.wait_for_timeout(1200); q.screenshot(path=S+'9.png'); q.go_back(); q.wait_for_selector('.pgrid'); q.go_back(); q.wait_for_selector('.dicons'); assert q.locator('.win').count()==0; ok('botón Atrás')
    # cambios cruzados
    q.locator('.dock button').nth(1).tap(); q.locator('.nrow').first.tap(); q.fill('.note','Editada en el teléfono'); q.wait_for_selector('text=Guardada y cifrada'); q.screenshot(path=S+'10.png'); sync(q); sync(p)
    p.locator('.dock button').nth(1).click(); p.click('.nrow:has-text("Secreto")'); p.wait_for_function("()=>[...document.querySelectorAll('.note')].some(n=>n.value==='Editada en el teléfono')"); ok('edición del móvil llega a la computadora')
    # conflicto: ambos editan sin sincronizar
    p.locator('.note').last.fill('versión PC'); p.wait_for_selector('.win.act >> text=Guardada y cifrada'); p.wait_for_timeout(50); q.fill('.note','versión móvil'); q.wait_for_timeout(1600); sync(q); sync(p); sync(q)
    q.go_back(); q.wait_for_selector('.nrow:has-text("copia en conflicto")'); ok('conflicto conserva ambas versiones')
    # cambio de contraseña se propaga
    st=urllib.request.urlopen(U+'mock?op=dump').read(); print('  ',st)
    p.locator('.mbtn').click(); p.locator('.mres .nrow:has-text("Ajustes")').click(); p.wait_for_timeout(200); p.click('.set >> text=Cambiar contraseña'); k=p.locator('.modal input'); N='otra frase larga nueva'; k.nth(0).fill(PW); k.nth(1).fill(N); k.nth(2).fill(N); p.click('.modal >> text="Cambiar"'); p.wait_for_selector('text=Contraseña cambiada'); sync(p); sync(q); q.go_back(); q.click('[aria-label="Bloquear"]'); q.wait_for_selector('text=Entrar'); login(q,N); q.wait_for_selector('#desk'); ok('contraseña nueva llega al otro dispositivo')
    # vincular por código
    p.evaluate("()=>__ycd.vault.secret('telegram',{token:'1:a',apiId:'1',apiHash:'a'.repeat(32),chat:-1001,title:'Prueba'})"); p.evaluate("()=>document.querySelectorAll('.win').forEach(w=>w.querySelector('.wx').click())"); p.wait_for_timeout(500); p.locator('.mbtn').click(); p.locator('.mres .nrow:has-text("Ajustes")').click(); p.click('text=Vincular dispositivo'); p.wait_for_selector('.qr svg'); p.wait_for_timeout(300); p.screenshot(path=S+'13.png'); p.context.grant_permissions(['clipboard-read','clipboard-write']); p.click('text=Copiar enlace'); link=p.evaluate("()=>navigator.clipboard.readText()"); p.click('.modal >> text=Listo'); p.evaluate("()=>document.querySelector('.win.act .wx').click()")
    print('   largo del enlace',len(link)); y=page(b,viewport=dict(width=393,height=852),has_touch=True,is_mobile=True); y.goto(link); login2=y.locator('input'); login2.fill(N); y.click('form >> text=Vincular'); y.wait_for_selector('#desk'); assert '#' not in y.url; y.evaluate(MOCK); sync(y); y.locator('.dock button').nth(1).tap(); y.locator('.nrow').first.tap(); y.wait_for_selector('.note'); assert 'versión' in y.locator('.note').input_value(); y.go_back(); y.go_back(); y.click('[aria-label="Bloquear"]'); y.wait_for_selector('text=Entrar'); login(y,N); y.wait_for_selector('#desk'); ok('vincular con código y leer desde la nube')
    # recuperación
    q.click('[aria-label="Bloquear"]'); q.click('text=Olvidé mi contraseña'); q.fill('input',rec.lower()); q.click('text=Entrar'); q.wait_for_selector('text=Clave correcta'); k=q.locator('input'); k.nth(0).fill(PW); k.nth(1).fill(PW); q.click('text=Guardar y entrar'); q.wait_for_selector('#desk'); ok('clave de recuperación')
    # papelera
    p.locator('.dock button').nth(0).click(); p.dblclick('.win.act .f:has-text("Fotos")'); p.click('.win.act .f:has-text("clip.webm")'); p.locator('.win.act .b.del').click(); p.dblclick('.dicons button:has-text("Papelera")',force=True) if False else p.evaluate("()=>document.querySelectorAll('.dicons [data-app]')[11].dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}))"); p.click('.win.act >> text=Vaciar'); p.click('.modal >> text=Borrar >> nth=-1'); p.wait_for_selector('text=La papelera está vacía'); n0=len(eval(urllib.request.urlopen(U+'mock?op=dump').read())['ids']); sync(p); print('   mensajes',n0,'->',len(eval(urllib.request.urlopen(U+'mock?op=dump').read())['ids'])); ok('papelera')
    # Telegram real: módulo y wasm cargan, falla con elegancia sin red
    print('   telegram:',p.evaluate("async()=>{try{const m=await import('/telegram.js');const r=await Promise.race([m.connect({apiId:'1',apiHash:'a'.repeat(32),token:'1:a'}),new Promise(r=>setTimeout(()=>r('sigue intentando (sin red)'),6000))]);return String(r)}catch(e){return e.message}}"))
    p.locator('.mbtn').click(); p.locator('.mres .nrow:has-text("Ajustes")').click(); p.wait_for_timeout(400); p.screenshot(path=S+'11.png')
    t=page(b,viewport=dict(width=820,height=1100),has_touch=True); t.goto(U); i=t.locator('input[type=password]'); i.nth(0).fill(PW); i.nth(1).fill(PW); t.click('text=Crear mi bóveda'); t.click('text=Ya la guardé, entrar'); t.wait_for_selector('#desk'); t.locator('.dicons button:has-text("Ajustes")').tap(); t.click('summary'); t.wait_for_timeout(300); t.screenshot(path=S+'12.png')
    print('ERRORES',[e for e in errs if 'web.telegram' not in e and 'WebSocket' not in e])
