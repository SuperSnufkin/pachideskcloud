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
with sync_playwright() as pw:
    b=pw.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"]); p=page(b,viewport=dict(width=1280,height=800),accept_downloads=True); p.goto(U)
    i=p.locator('input[type=password]'); i.nth(0).fill(PW); i.nth(1).fill(PW); p.click('text=Crear mi bóveda'); p.click('text=Ya la guardé, entrar'); p.wait_for_selector('#desk'); p.screenshot(path=S+'a1.png')
    app(p,'Archivos'); p.dblclick('.f:has-text("Fotos")')
    with p.expect_file_chooser() as fc: p.click('text=Subir')
    fc.value.set_files(['/tmp/raw/a.NEF','/tmp/raw/foto.jpg','/tmp/raw/clip.webm']); p.wait_for_selector('text=3 archivos guardados',timeout=60000); p.wait_for_function("()=>document.querySelectorAll('.f .th img').length===3"); ok('miniatura de video')
    # copiar / pegar / cortar / arrastrar
    p.click('.f:has-text("foto.jpg")'); p.click('[aria-label="Copiar"]'); p.click('.crumbs >> text=Inicio'); p.dblclick('.f:has-text("Documentos")'); p.click('text="Pegar"'); p.wait_for_selector('.f:has-text("foto.jpg")'); p.click('text="Pegar"'); p.wait_for_selector('.f:has-text("foto (2).jpg")'); ok('copiar y pegar')
    p.click('.f:has-text("foto (2).jpg")'); p.keyboard.press('Control+x'); p.click('.crumbs >> text=Inicio'); p.locator('.files').click(position=dict(x=300,y=300)); p.click('text="Pegar"'); p.wait_for_selector('.f:has-text("foto (2).jpg")'); ok('cortar con teclado')
    p.drag_and_drop('.f:has-text("foto (2).jpg")','.f:has-text("Videos")'); p.wait_for_selector('.f:has-text("foto (2).jpg")',state='detached'); ok('arrastrar a carpeta')
    p.click('.f:has-text("Fotos")'); p.keyboard.press('Control+c'); p.click('text="Pegar"'); p.wait_for_selector('.f:has-text("Fotos (2)")'); ok('copiar carpeta completa')
    p.evaluate(MOCK); sync(p); n=len(ids()); assert n==4,n; ok('las copias no ocupan espacio extra en la nube (%d bloques)'%n)
    # borrar original y seguir leyendo la copia
    p.click('.f:has-text("Fotos"):not(:has-text("(2)"))'); p.locator('.win.act .b.del').click(); shut(p); app(p,'Papelera'); p.click('text=Vaciar'); p.locator('.modal .t').last.click(); p.wait_for_selector('text=La papelera está vacía'); sync(p); shut(p)
    q=page(b,viewport=dict(width=393,height=852),has_touch=True,is_mobile=True,device_scale_factor=2); q.goto(U+'#x'); q.evaluate("async()=>0")
    link=p.evaluate("async()=>{const v=__ycd.vault;await v.secret('telegram',{token:'1:a',apiId:'1',apiHash:'a'.repeat(32),chat:-1001,title:'P'});return 1}"); app(p,'Ajustes'); p.click('text=Vincular dispositivo'); p.wait_for_selector('.qr svg'); p.context.grant_permissions(['clipboard-read','clipboard-write']); p.click('text=Copiar enlace'); link=p.evaluate("()=>navigator.clipboard.readText()"); p.click('.modal >> text=Listo'); shut(p)
    q.goto(link); q.wait_for_selector('form >> text=Vincular'); q.fill('input',PW); q.click('form >> text=Vincular'); q.wait_for_selector('#desk'); q.evaluate(MOCK); sync(q); q.wait_for_timeout(300); q.screenshot(path=S+'a2.png')
    q.locator('.dicons [data-app]').nth(2).tap(); q.wait_for_selector('.ph'); assert q.locator('.ph').count()==4; q.locator('.ph').nth(0).tap(); q.wait_for_function("()=>document.querySelector('.stage img')?.naturalWidth>1000"); q.go_back(); q.go_back(); ok('la copia sobrevive al borrar el original y se abre en otro dispositivo')
    # original borrado en un dispositivo mientras otro lo copia
    q.evaluate("async()=>{const v=__ycd.vault,n=Object.values(v.nodes).find(n=>n.n==='a.NEF'&&!n.x);await v.copy([n.id],'')}"); p.evaluate("async()=>{const v=__ycd.vault,a=Object.values(v.nodes).filter(n=>n.n==='a.NEF'&&!n.x).map(n=>n.id);await v.destroy(a)}")
    q.evaluate("async()=>{const v=__ycd.vault,n=Object.values(v.nodes).find(n=>n.n==='a.NEF'&&!n.x);await v.read(n.id)}"); sync(p); sync(q); sync(p); r=p.evaluate("async()=>{const v=__ycd.vault,n=Object.values(v.nodes).find(n=>n.n==='a.NEF'&&!n.x);for(let i=0;i<n.k;i++)await new Promise(r=>{const d=indexedDB.open('yourcloudedesk');d.onsuccess=()=>{const t=d.result.transaction('chunks','readwrite');t.objectStore('chunks').delete(n.cid+'/'+i);t.oncomplete=r}});return (await v.read(n.id)).size}"); assert r==10656312; ok('borrado y copia simultáneos: no se pierde nada')
    # editor
    p.evaluate("()=>__ycd.vault.commit()"); app(p,'Editor de fotos'); p.locator('.ph[aria-label^="a.NEF"]').first.click(); p.wait_for_selector('.estage canvas')
    def mean(): return p.evaluate("()=>{const c=document.querySelector('.estage canvas'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let r=0,g=0,b=0;for(let i=0;i<d.length;i+=4){r+=d[i];g+=d[i+1];b+=d[i+2]}const n=d.length/4;return [r/n,g/n,b/n].map(Math.round).concat(c.width,c.height)}")
    def setv(l,v): p.locator('.sl:has-text("%s") input'%l).evaluate("(e,v)=>{e.dispatchEvent(new Event('pointerdown'));e.value=v;e.dispatchEvent(new Event('input'))}",v); p.wait_for_timeout(120)
    m0=mean(); setv('Exposición',40); m1=mean(); print(m0,m1); assert sum(m1[:3])>sum(m0[:3])*1.1; p.click('[aria-label="Deshacer"]'); p.wait_for_timeout(120); assert mean()==m0; print('  ',m0,m1); t0=p.evaluate("()=>performance.now()")
    setv('Contraste',20); setv('Temperatura',30); setv('Viñeta',40); p.screenshot(path=S+'a3.png'); p.click('text=Filtros'); p.wait_for_timeout(200); p.click('text="ByN duro"'); p.wait_for_timeout(200); m=mean(); assert max(m[:3])-min(m[:3])<=1,m; p.screenshot(path=S+'a4.png')
    p.click('text=Recorte'); p.click('text="1:1"'); p.wait_for_timeout(200); setv('Enderezar',5); p.click('[aria-label="Girar a la derecha"]'); p.wait_for_timeout(200); p.click('text="4:5"'); p.wait_for_timeout(300); bb=p.locator('.crop .se').bounding_box(); p.mouse.move(bb['x']+18,bb['y']+18); p.mouse.down(); p.mouse.move(bb['x']-60,bb['y']-60,steps=5); p.mouse.up(); assert p.evaluate("()=>{const a=document.querySelector('.estage canvas').getBoundingClientRect(),b=document.querySelector('.estage').getBoundingClientRect();return a.bottom<=b.bottom&&a.right<=b.right&&a.top>=b.top}"); p.screenshot(path=S+'a5.png'); p.click('text=Guardar copia'); p.wait_for_selector('text=/Guardada:/',timeout=30000); msg=p.locator('.toast').last.inner_text(); w,hh=map(int,re.search(r'(\d+) × (\d+)',msg).groups()); print('  ',msg); assert abs(w/hh-.8)<.01; ok('editor: ajustes, deshacer, filtros, recorte y guardado'); shut(p)
    # videos
    app(p,'Videos'); p.wait_for_selector('.vd img'); p.screenshot(path=S+'a6.png'); p.click('.vd'); p.wait_for_function("()=>document.querySelector('video')?.currentTime>0"); shut(p); ok('videos')
    # calculadora
    app(p,'Calculadora')
    for e,v in (('2+3×4','14'),('(1+2)^2','9'),('-2^2','-4'),('200+10%','200.1'),('√16÷4','1'),('0.1+0.2','0.3'),('2π','6.28318530718'),('1/0','Resultado no válido')):
        p.fill('.cin',e); p.click('.eq'); got=p.locator('.cout').inner_text() if '1/0'==e else p.input_value('.cin'); assert got==v,(e,got)
    p.screenshot(path=S+'a7.png'); shut(p); ok('calculadora')
    # tareas
    app(p,'Tareas'); p.fill('[aria-label="Nueva tarea"]','Revelar rollo'); p.keyboard.press('Enter'); p.fill('[aria-label="Nueva tarea"]','Subir proyecto'); p.keyboard.press('Enter'); p.locator('.tk input').first.check(); p.wait_for_timeout(500); p.screenshot(path=S+'a8.png'); sync(p); sync(q); q.locator('.dicons button:has-text("Tareas")').tap(); q.wait_for_selector('.tk.done:has-text("Revelar rollo")'); q.screenshot(path=S+'a9.png'); q.go_back(); shut(p); ok('tareas sincronizadas')
    # mis apps
    app(p,'Mis apps')
    with p.expect_file_chooser() as fc: p.click('text=Agregar .html o .zip')
    fc.value.set_files('/tmp/raw/juego.html'); p.click('.win.act .f:has-text("juego")'); f=p.frame_locator('.bview iframe'); f.locator('#r',has_text='corre').wait_for(); r=f.locator('#r').inner_text(); assert r=='corre:storage',r; assert not f.locator('body').get_attribute('data-idb'); shut(p); ok('app HTML corre aislada')
    # navegador
    app(p,'Navegador'); p.screenshot(path=S+'a10.png'); p.fill('[aria-label="Dirección"]','https://youtu.be/dQw4w9WgXcQ?t=3'); p.keyboard.press('Enter'); assert 'youtube-nocookie.com/embed/dQw4w9WgXcQ' in p.locator('.bview iframe').get_attribute('src'); p.fill('[aria-label="Dirección"]','cámaras de 35 mm'); p.keyboard.press('Enter'); assert 'duckduckgo.com/?q=c%C3%A1maras' in p.locator('.bview a').get_attribute('href'); p.fill('[aria-label="Dirección"]','es.wikipedia.org/wiki/Nikon'); p.keyboard.press('Enter'); assert p.locator('.bview iframe').get_attribute('src')=='https://es.wikipedia.org/wiki/Nikon'; p.fill('[aria-label="Dirección"]','javascript:alert(1)'); p.keyboard.press('Enter'); assert p.locator('.bview iframe').count()==0; ok('navegador')
    # editor en móvil
    q.locator('.dicons button:has-text("Editor")').tap(); q.locator('.ph[aria-label^="a.NEF"]').first.tap(); q.wait_for_selector('.estage canvas'); q.wait_for_timeout(300); q.screenshot(path=S+'a11.png'); q.click('text=Recorte'); q.wait_for_timeout(300); q.screenshot(path=S+'a12.png'); q.go_back(); q.locator('.dicons button:has-text("Calculadora")').tap(); q.wait_for_timeout(200); q.screenshot(path=S+'a13.png'); q.go_back()
    print('ERRORES',[e for e in errs if not any(w in e for w in ('ERR_','web.telegram','WebSocket','net::'))])
