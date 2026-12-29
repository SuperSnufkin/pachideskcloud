# Guía de Telegram: avisos, datos recordados y vista en teléfono. Uso: node test/server.mjs & python3 test/guide.py
from playwright.sync_api import sync_playwright
U='http://localhost:4173/'; PW='caballo grapa bateria correcta'; T='1234567890:'+'Ab-_5'*7; H='0123456789abcdef'*2; S='/tmp/shots/'
with sync_playwright() as pw:
    b=pw.chromium.launch(); c=b.new_context(service_workers='block',viewport=dict(width=393,height=830),device_scale_factor=2,has_touch=True,is_mobile=True); p=c.new_page(); p.set_default_timeout(9000); errs=[]; p.on('pageerror',lambda e:errs.append(str(e)))
    p.route('**/telegram.js',lambda r:r.fulfill(content_type='text/javascript',body="export const connect=async c=>{window.__c=c;let n=0,pin=0,m={};return{put:async x=>(m[++n]=x,n),get:async i=>m[i],del:async a=>a.forEach(i=>delete m[i]),pin:async i=>{pin=i},pinned:async()=>pin?{id:pin}:null,close(){}}}"))
    def opens():
        p.evaluate("()=>[...document.querySelectorAll('button')].find(b=>/^Ajustes$/.test(b.getAttribute('aria-label')||b.textContent.trim())).click()"); p.click('text=Conectar Telegram paso a paso')
    p.goto(U); i=p.locator('input[type=password]'); i.nth(0).fill(PW); i.nth(1).fill(PW); p.click('text=Crear mi bóveda'); p.click('text=Ya la guardé, entrar'); p.wait_for_selector('#desk'); opens()
    q=p.locator('.tg input'); go=p.locator('.tg button[type=submit]'); msg=p.locator('.tg .fmsg'); assert q.count()==4
    def bad(t): go.click(); assert t in msg.inner_text(),msg.inner_text(); print('OK aviso:',msg.inner_text())
    bad('Paso 1'); q.nth(0).fill('Use this token to access the HTTP API: '+T+' Keep it'); bad('Paso 2: el api_id'); q.nth(1).fill('123456'); q.nth(2).fill('abc'); bad('Paso 2: el api_hash'); q.nth(2).fill(H); q.nth(3).fill('https://t.me/publico/2'); bad('Paso 4')
    q.nth(3).fill('https://t.me/c/1234567890/2'); p.wait_for_timeout(700)
    p.reload(); p.fill('input[type=password]',PW); p.click('text=Entrar'); p.wait_for_selector('#desk'); opens(); p.wait_for_timeout(400); assert q.nth(3).input_value().endswith('/2') and H==q.nth(2).input_value(); print('OK recuerda lo escrito al volver')
    assert p.evaluate("()=>{const a=document.querySelector('.tg');return a.scrollWidth<=a.clientWidth+1}"),'se desborda'
    for n in range(4): p.locator('.step').nth(n).scroll_into_view_if_needed(); p.locator('.step').nth(n).screenshot(path=S+f'paso{n+1}.png')
    p.locator('.tg').screenshot(path=S+'guia.png')
    go.click(); p.wait_for_selector('text=Telegram conectado'); assert p.evaluate('()=>__c.token')==T and p.evaluate('()=>__c.chat')==-1001234567890; p.wait_for_timeout(500); ks=p.evaluate("()=>new Promise(r=>{const q=indexedDB.open('yourcloudedesk');q.onsuccess=()=>{const k=q.result.transaction('meta').objectStore('meta').getAllKeys();k.onsuccess=()=>r(k.result)}})"); assert 's:telegram' in ks and 's:tgdraft' not in ks,ks; print('OK conecta, saca el token del mensaje y borra el borrador')
    # recuperar desde otro dispositivo
    p=b.new_page(); p.goto(U); p.set_default_timeout(9000); p.click('text=Ya tengo una bóveda'); p.click('text=Perdí mis dispositivos'); assert p.locator('.step').count()==3; print('OK guía para recuperar'); print('ERRORES',errs)
