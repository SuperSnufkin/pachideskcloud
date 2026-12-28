exec(open('test/desk.py').read().split("with sync_playwright")[0])
import time,datetime,sys
def page2(b,sw='allow',**k):
    c=b.new_context(service_workers=sw,bypass_csp=k.pop('csp',False),accept_downloads=True,**k); p=c.new_page(); p.set_default_timeout(12000); p.on('pageerror',lambda e:errs.append(str(e))); p.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'ERR_' not in m.text and '404' not in m.text else None); return p
def crea(p):
    p.goto(U); i=p.locator('input[type=password]'); i.nth(0).fill(PW); i.nth(1).fill(PW); p.click('text=Crear mi bóveda'); p.click('text=Ya la guardé, entrar'); p.wait_for_selector('#desk'); return p
def cat(p,c,n): p.locator('.mbtn').click(); p.click('.cats >> text='+c); p.locator('.mres .nrow:has-text("%s")'%n).first.click()
def up(p,sel,f):
    with p.expect_file_chooser() as fc: p.locator(sel).first.click()
    fc.value.set_files(f)
def shut(p): p.evaluate("()=>document.querySelectorAll('.win').forEach(w=>w.querySelector('.wx').click())"); p.wait_for_timeout(300)
def val(p,js): return p.evaluate("async()=>{const v=__ycd.vault;"+js+"}")
def form(p,**k):
    for l,v in k.items():
        e=p.locator('.modal label',has_text=re.compile('^'+re.escape(l.replace('_',' ')))).first.locator('input,select,textarea').first
        e.select_option(label=v) if e.evaluate('e=>e.tagName')=='SELECT' else e.fill(v)
def guardar(p): p.locator('.modal .t.pri').last.click(); p.wait_for_selector('.modal',state='detached')
only=sys.argv[1:]
def T(n,f):
    if only and n.split()[0] not in only: return
    try: f(); ok(n)
    except Exception as e: print('FALLO',n,'|',str(e)[:700].replace('\n',' ')); P.screenshot(path=S+'fail-%s.png'%n.split()[0]); P.evaluate("()=>document.querySelectorAll('.mbg').forEach(m=>m._end?m._end():m.remove())"); shut(P); P.evaluate("()=>document.querySelectorAll('.mbg').forEach(m=>m.querySelectorAll('button')[1]?.click())")
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--autoplay-policy=no-user-gesture-required','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']); P=p=crea(page2(b,viewport=dict(width=1280,height=800),permissions=['microphone','clipboard-read','clipboard-write']))
    p.locator('.dock [data-app=files]').click(); up(p,'.win.act .b.pri',['/tmp/raw/a.NEF','/tmp/raw/foto.jpg','/tmp/raw/libro.pdf']); p.wait_for_selector('text=3 archivos guardados'); p.wait_for_timeout(500); shut(p)
    def t():
        cat(p,'Gráficos','Revelador'); p.locator('.pickg .ph').first.click(); p.click('.modal >> text="Usar"'); p.wait_for_selector('.win.act .estage canvas',timeout=40000); p.screenshot(path=S+'n1.png'); print('  ',p.locator('.win.act .tools small').inner_text()); p.locator('.sl:has-text("Exposición") input').evaluate("e=>{e.value=1.2;e.dispatchEvent(new Event('input'))}"); p.wait_for_timeout(300); p.click('text=Guardar JPG'); p.wait_for_selector('text=/Revelada: \\d+/',timeout=60000); print('  ',p.locator('.toast').last.inner_text()); shut(p)
    T('raw revelado de 16 bits',t)
    def t():
        cat(p,'Gráficos','Hojas de contacto'); p.click('text=Seleccionar todas'); p.click('.modal >> text="Usar"'); p.wait_for_selector('.estage canvas'); p.fill('.win.act [placeholder=Opcional]','Rollo de prueba'); p.wait_for_timeout(900); p.screenshot(path=S+'n2.png'); p.click('text=Guardar PDF'); p.wait_for_selector('text=Rollo de prueba.pdf guardado',timeout=40000); shut(p)
        with p.expect_download() as d: val(p,"const n=Object.values(v.nodes).find(n=>n.n==='Rollo de prueba.pdf'),b=await v.read(n.id),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='h.pdf';a.click()")
        d.value.save_as('/tmp/raw/h.pdf'); r=subprocess.run(['pdfinfo','/tmp/raw/h.pdf'],capture_output=True,text=True); assert 'Pages:' in r.stdout and '612 x 792' in r.stdout,r.stderr+r.stdout
    T('contacto hoja y PDF válido',t)
    def t():
        cat(p,'Gráficos','Lote'); p.click('text=Seleccionar todas'); p.click('.modal >> text="Usar"'); p.wait_for_selector('.estage canvas'); p.fill('.win.act [placeholder="© Tu nombre"]','© Prueba'); p.locator('.win.act select').first.select_option('1080'); p.wait_for_timeout(300); p.screenshot(path=S+'n3.png'); p.click('text=/^Procesar \\d/'); p.wait_for_selector('text=/fotos en Fotos . Lote/',timeout=60000); r=val(p,"const d=Object.values(v.nodes).find(n=>/^Lote/.test(n.n)),l=v.list(d.id),b=await createImageBitmap(await v.read(l[0].id));return [l.length,Math.max(b.width,b.height)]"); assert r[0]==3 and r[1]==1080,r; shut(p)
    T('lote con marca de agua',t)
    def t():
        cat(p,'Gráficos','Dibujo'); bb=p.locator('.board canvas').bounding_box(); X,Y=bb['x'],bb['y']
        p.mouse.move(X+50,Y+50); p.mouse.down(); [p.mouse.move(X+50+i*9,Y+80+(i%5)*12) for i in range(25)]; p.mouse.up(); p.click('[aria-label=Flecha]'); p.mouse.move(X+100,Y+250); p.mouse.down(); p.mouse.move(X+300,Y+180); p.mouse.up(); p.click('[aria-label=Texto]'); p.mouse.click(X+320,Y+300); p.fill('.modal input','Hola'); guardar(p); p.click('[aria-label=Goma]'); p.mouse.move(X+100,Y+90); p.mouse.down(); p.mouse.move(X+130,Y+110,steps=4); p.mouse.up(); p.screenshot(path=S+'n4.png'); p.click('.win.act [aria-label=Deshacer]'); p.click('.win.act >> text=Guardar'); p.wait_for_selector('text=Guardado: Dibujo.png'); shut(p)
    T('dibujo y anotaciones',t)
    def t():
        cat(p,'Oficina','PDF'); p.locator('.nrow:has-text("libro.pdf")').click(); p.wait_for_selector('.pp canvas'); p.fill('[aria-label="Buscar en el PDF"]','camaleon'); p.keyboard.press('Enter'); p.wait_for_selector('text=Página 5 (1 de 2)'); p.keyboard.press('Enter'); p.wait_for_selector('text=Página 10 (2 de 2)'); p.wait_for_timeout(500); p.screenshot(path=S+'n5.png'); shut(p)
    T('pdf leer y buscar',t)
    def t():
        cat(p,'Oficina','Calendario'); p.click('.win.act >> text="Evento"'); form(p,Título='Sesión en el parque',Hora='10:30',Se_repite='Cada semana',Lugar='Bosque'); guardar(p); p.wait_for_selector('.mcal i:has-text("Sesión")'); assert p.locator('.mcal i:has-text("Sesión")').count()>=1; p.click('[aria-label="Mes siguiente"]'); p.wait_for_timeout(150); n=p.locator('.mcal i:has-text("Sesión")').count(); assert n==6,n; p.screenshot(path=S+'n6.png')
        with p.expect_download() as d: p.click('[aria-label="Exportar .ics"]')
        x=open(d.value.path()).read(); assert 'RRULE:FREQ=WEEKLY' in x and 'T103000' in x; p.locator('.mcal button:has(i)').first.click(); p.locator('.agenda .nrow').first.click(); p.click('.modal >> text=Eliminar'); p.wait_for_timeout(200); assert p.locator('.mcal i').count()==0; val(p,"await v.putRec('evento',{t:'Boda de Ana',fecha:'2027-02-20',hora:'17:00',rep:'',aviso:'',lugar:'Coyoacán',nota:''})"); shut(p)
    T('calendario repetir, exportar, borrar',t)
    def t():
        r=p.evaluate("async()=>1"); cat(p,'Oficina','Hojas'); p.click('.win.act >> text="Nueva"'); p.wait_for_selector('.sh td')
        for v in ['Producto','Cámara','Rollo','Total']: p.keyboard.type(v); p.keyboard.press('Enter')
        p.locator('.sh tbody tr').nth(0).locator('td').nth(1).click()
        for v in ['Precio','1500.5','99','=SUMA(B2:B3)','=B4*1.16','=SI(B4>1000,"caro","ok")','=B7','=1/0','=PROMEDIO(B2:B3)','=CONTAR.SI(B2:B3,">100")','=noexiste(1)']: p.keyboard.type(v); p.keyboard.press('Enter')
        g=lambda r,c:p.locator('.sh tbody tr').nth(r).locator('td').nth(c).inner_text(); got=[g(i,1) for i in range(1,11)]; assert got==['1,500.5','99','1,599.5','1,855.42','caro','#CICLO','#DIV/0','799.75','1','#NOMBRE'],got
        p.locator('.sh tbody tr').nth(1).locator('td').nth(2).click(); p.keyboard.type('=B2*2'); p.keyboard.press('Enter'); p.locator('.sh tbody tr').nth(1).locator('td').nth(2).click(); p.keyboard.press('Control+c'); p.keyboard.press('ArrowDown'); p.keyboard.press('Control+v'); p.wait_for_timeout(100); assert g(2,2)=='198',g(2,2); p.keyboard.press('Control+z'); assert g(2,2)==''; p.screenshot(path=S+'n7.png'); p.wait_for_timeout(1900); shut(p); r=val(p,"const n=Object.values(v.nodes).find(n=>n.n==='Hoja.csv');return await(await v.read(n.id)).text()"); assert '=SUMA(B2:B3)' in r,r
    T('hoja fórmulas, copiar, deshacer, guardar',t)
    def t():
        cat(p,'Accesorios','Código'); p.click('.win.act >> text="Nuevo"'); p.wait_for_selector('.cm-content'); p.click('.win.act >> text=Vista previa'); f=p.frame_locator('.prev iframe'); f.locator('h1',has_text='Hola').wait_for(); p.locator('.cm-line:has-text("<h1>")').click(); p.keyboard.press('End'); p.keyboard.type('<h2>vivo</h2>'); f.locator('h2',has_text='vivo').wait_for(); p.wait_for_timeout(300); p.screenshot(path=S+'n8.png'); p.keyboard.press('Control+s'); p.wait_for_selector('text=Guardado y cifrado'); shut(p); assert p.locator('.modal').count()==0
    T('codigo vista previa y guardar',t)
    def t():
        cat(p,'Gráficos','Rollos'); p.click('.win.act >> text="Rollo"'); form(p,Película='Ilford HP5',Expuesta='800',Cámara='Diana F+',Revelado='D-76'); guardar(p); p.wait_for_selector('.win.act >> text="Foto"'); 
        for n in ('Mercado','Puente'): p.click('.win.act >> text="Foto"'); form(p,Diafragma='8',Velocidad='1/125',Qué='%s'%n); guardar(p)
        p.wait_for_selector('.nrow:has-text("Puente")'); assert '2' in p.locator('.nrow:has-text("Puente") .hr').inner_text(); p.screenshot(path=S+'n9.png'); shut(p)
    T('rollos bitácora',t)
    def t():
        cat(p,'Multimedia','Grabadora'); p.click('.recb'); p.wait_for_timeout(1800); p.screenshot(path=S+'n10.png'); p.click('.recb'); p.wait_for_selector('.nrow:has-text("Nota de voz")'); r=val(p,"const n=Object.values(v.nodes).find(n=>/^Nota de voz/.test(n.n));return n.s"); assert r>2000,r; shut(p)
    T('grabadora de voz',t)
    def t():
        cat(p,'Accesorios','Contraseñas'); up(p,'.win.act [aria-label="Importar CSV"]',['/tmp/raw/claves.csv']); p.wait_for_selector('text=2 contraseñas importadas'); p.click('[aria-label="Copiar contraseña de Correo"]'); p.wait_for_timeout(200); assert p.evaluate('()=>navigator.clipboard.readText()')=='clave,con"coma'; p.click('.win.act >> text="Nueva"'); form(p,Sitio='Foro'); p.click('.modal >> text=Generar'); v=p.locator('.modal label:has-text("Contraseña") input').input_value(); assert len(v)==20; guardar(p); p.wait_for_selector('.pw:has-text("Foro")'); p.screenshot(path=S+'n11.png'); shut(p)
    T('claves importar, copiar, generar',t)
    def t():
        ids=val(p,"return Object.values(v.nodes).filter(n=>/\\.(NEF|jpg)$/.test(n.n)&&!n.x).map(n=>n.id)"); p.locator('.dock [data-app=photos]').click(); p.click('.win.act >> text=Seleccionar'); p.locator('.ph').nth(0).click(); p.locator('.ph').nth(1).click(); p.click('.win.act [aria-label="Más acciones"]'); p.click('.sheet >> text=Agregar a álbum'); p.fill('.modal input','Portafolio'); guardar(p); p.click('.fch >> text=Portafolio'); p.wait_for_function("()=>document.querySelectorAll('.pgrid .ph').length===2"); p.locator('.ph').first.click(button='right'); p.click('.sheet >> text=Marcar con estrella'); p.wait_for_selector('.fch >> text="★"'); p.locator('.ph').first.click(button='right'); p.click('.sheet >> text=Etiquetas'); p.fill('.modal input','boda, cliente'); guardar(p); p.click('.fch >> text="#boda"'); p.wait_for_function("()=>document.querySelectorAll('.pgrid .ph').length===1"); p.screenshot(path=S+'n12.png'); shut(p); p.locator('.dock [data-app=files]').click(); p.click('.places >> text=boda'); assert p.locator('.win.act .f').count()==1; shut(p)
    T('etiquetas, estrellas y álbumes',t)
    def t():
        val(p,"await v.addFile('','apuntes.md',new Blob(['primera línea\\nLa receta del revelador lleva Metol y sulfito\\nfin']),'text/markdown')")
        def q(s,exp):
            p.keyboard.press('Control+k'); p.fill('.fin input',s); p.wait_for_selector('.fres .nrow:has-text("%s")'%exp); 
        q('METOL sulfito','apuntes.md'); p.screenshot(path=S+'n13.png'); p.keyboard.press('Escape'); q('boda ana','Boda de Ana'); p.keyboard.press('Escape'); q('hp5 puente','Ilford HP5'); p.keyboard.press('Escape'); q('correo','Correo'); p.keyboard.press('Escape'); q('pelicula','Rollos'); p.keyboard.press('Escape'); q('12*(3+4)','= 84'); p.keyboard.press('Escape'); q('fondo','Apariencia'); p.keyboard.press('Escape'); q('calcula','Calculadora'); p.keyboard.press('Enter'); p.wait_for_selector('.calc'); shut(p); q('clave,con','Sin') if False else None
    T('buscador general',t)
    def t():
        p.reload(); p.fill('input',PW); p.click('text="Entrar"'); p.wait_for_selector('#desk'); assert p.evaluate("()=>!!navigator.serviceWorker.controller"); p.locator('.dock [data-app=files]').click(); up(p,'.win.act .b.pri',['/tmp/raw/grande.webm']); p.wait_for_selector('text=Archivo guardado',timeout=60000); p.dblclick('.f:has-text("grande.webm")'); p.wait_for_function("()=>document.querySelector('video')?.currentTime>.5"); assert '/stream/' in p.evaluate("()=>document.querySelector('video').src"); p.evaluate("()=>{document.querySelector('video').currentTime=50}"); p.wait_for_function("()=>{const v=document.querySelector('video');return v.currentTime>50.4&&!v.seeking}",timeout=20000); shut(p)
    T('video por tramos y salto al final',t)
    def t():
        p.evaluate("async()=>{const f=new FormData();f.append('title','Una nota');f.append('text','texto compartido SECRETO');f.append('archivos',new File([await(await fetch('icon-192.png')).blob()],'desde galeria.png',{type:'image/png'}));const r=await fetch('compartir',{method:'POST',body:f});return r.url}"); raw=p.evaluate("""async()=>{const d=await new Promise(r=>{const q=indexedDB.open('yourcloudedesk');q.onsuccess=()=>r(q.result)});return await new Promise(r=>{const q=d.transaction('meta').objectStore('meta').getAll(IDBKeyRange.bound('in:','in;'));q.onsuccess=()=>r(q.result.map(x=>new TextDecoder('latin1').decode(x.data)+new TextDecoder('latin1').decode(x.info)))})}"""); assert len(raw)==2 and not any('SECRETO' in x or 'galeria' in x for x in raw),len(raw)
        p.goto(U+'?recibido=2'); p.wait_for_selector('text=2 elementos recibidos'); p.fill('input',PW); p.click('text="Entrar"'); p.wait_for_selector('.f:has-text("desde galeria.png")'); p.wait_for_selector('.f:has-text("Una nota.md")'); assert '?' not in p.url; shut(p)
    T('recibir desde la galería, cifrado con la bóveda cerrada',t)
    def t():
        c=p.context.new_cdp_session(p); c.send('WebAuthn.enable'); c.send('WebAuthn.addVirtualAuthenticator',{'options':{'protocol':'ctap2','ctap2Version':'ctap2_1','transport':'internal','hasResidentKey':True,'hasUserVerification':True,'isUserVerified':True,'hasPrf':True,'automaticPresenceSimulation':True}}); app(p,'Ajustes'); p.click('text=Activar entrada con huella'); p.fill('.modal input',PW); p.click('.modal >> text=Aceptar'); p.wait_for_selector('text=Listo: la próxima vez'); shut(p); p.click('.panel [aria-label="Bloquear"]'); p.wait_for_selector('text=Entrar con huella'); p.click('text=Entrar con huella'); p.wait_for_selector('#desk'); assert val(p,"return Object.keys(v.nodes).length>5")
    T('huella: activar y entrar',t)
    def t():
        val(p,"await v.secret('copia',{at:Date.now()-9*864e5})"); p.reload(); p.fill('input',PW); p.click('text="Entrar"'); p.wait_for_selector('text=/Guarda una copia/',timeout=9000); p.click('.toast >> text=Ver'); p.wait_for_selector('text=/Última copia desde aquí/'); shut(p)
    T('recordatorio de copia',t)
    def t():
        global P
        px=subprocess.Popen(['node','test/peer.mjs']); time.sleep(1.5); PC="globalThis.__ycdPeer={host:'localhost',port:9100,path:'/p',config:{iceServers:[]}}"
        try:
            A=page2(b,sw='block',csp=True,viewport=dict(width=1100,height=750),permissions=['clipboard-read','clipboard-write','microphone']); A.add_init_script(PC); crea(A); A.locator('.dock [data-app=files]').click(); up(A,'.win.act .b.pri',['/tmp/raw/a.NEF']); A.wait_for_selector('text=Archivo guardado'); A.locator('.f:has-text("a.NEF")').click(button='right'); A.click('.sheet >> text=Compartir con enlace'); A.click('.modal >> text=Crear enlace'); A.wait_for_selector('.qr svg'); A.screenshot(path=S+'n14.png'); A.click('text=Copiar enlace'); link=A.evaluate('()=>navigator.clipboard.readText()'); A.click('.modal >> text=Listo')
            B=page2(b,sw='block',csp=True,viewport=dict(width=393,height=852),permissions=['microphone']); B.add_init_script(PC); B.goto(link); B.wait_for_selector('.rf:has-text("a.NEF")',timeout=20000); assert '#' not in B.url; B.screenshot(path=S+'n15.png')
            with B.expect_download(timeout=60000) as d: B.click('text="Descargar"')
            assert open(d.value.path(),'rb').read()==open('/tmp/raw/a.NEF','rb').read(); B.wait_for_selector('text=Descarga completa y verificada'); A.wait_for_timeout(4500); C=page2(b,sw='block',csp=True,viewport=dict(width=393,height=852)); C.add_init_script(PC); C.goto(link); C.wait_for_selector('text=/cerró su escritorio|No se pudo conectar/',timeout=20000)
        finally: px.kill()
    T('enlace directo: archivo idéntico y se cierra tras un uso',t)
    print('ERRORES',list(dict.fromkeys(errs))[:8])
