from playwright.sync_api import sync_playwright
import subprocess,time,os,signal
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(); g=c.new_page(); g.goto('http://localhost:4173/'); g.evaluate("()=>navigator.serviceWorker.ready.then(()=>1)"); g.wait_for_timeout(800)
    i=g.locator('input[type=password]'); i.nth(0).fill('caballo grapa bateria'); i.nth(1).fill('caballo grapa bateria'); g.click('text=Crear mi bóveda'); g.click('text=Ya la guardé, entrar'); g.wait_for_selector('#desk')
    c.set_offline(True); g.reload(); g.fill('input','caballo grapa bateria'); g.click('text=Entrar'); g.wait_for_selector('#desk'); print('OK abre sin internet')
