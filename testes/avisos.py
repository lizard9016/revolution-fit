# Avisos com o aplicativo fechado, sair só deste aparelho e abrir com internet ruim. Precisa do banco vazio e do servidor.mjs com saída em /tmp/serv.log
import json, os, subprocess, time
from playwright.sync_api import sync_playwright as S
U='http://localhost:4000/'; er=[]
sql=lambda q: subprocess.run(['psql','-d','rf','-tAc',q],env={**os.environ,'PGUSER':'postgres','PGPASSWORD':'x','PGHOST':'localhost'},capture_output=True,text=True).stdout.strip()
FALSO="""(()=>{let s=null;const K=x=>btoa('B'.repeat(x)).replace(/=+$/,''),n={endpoint:'https://web.push.apple.com/teste',options:{},unsubscribe:async()=>{s=null},toJSON:()=>({endpoint:n.endpoint,keys:{p256dh:K(65),auth:K(16)}})};
PushManager.prototype.subscribe=async function(o){window.__assinou=o.applicationServerKey.length;localStorage.setItem('falso',1);return s=n};PushManager.prototype.getSubscription=async()=>s||(localStorage.getItem('falso')?n:null);let p='default';Object.defineProperty(Notification,'permission',{get:()=>localStorage.getItem('perm')||p});Notification.requestPermission=async()=>{localStorage.setItem('perm','granted');return 'granted'}})()"""
def novo(b,**k):
    c=b.new_context(viewport={'width':390,'height':844},locale='pt-BR',**k); c.route('https://api.pwnedpasswords.com/**',lambda r:r.fulfill(body='000:1',headers={'access-control-allow-origin':'*'})); g=c.new_page(); g.set_default_timeout(20000); g.on('pageerror',lambda e:er.append(str(e))); return g
def foto(g,n): g.wait_for_timeout(400); g.screenshot(path=f'/tmp/av_{n}.png'); w=g.evaluate('document.documentElement.scrollWidth-innerWidth'); w>0 and print('ESTOURO',n,w)
with S() as p:
    b=p.chromium.launch(); sql("update app.config set push_publica='"+'B'*87+"'")
    g=novo(b); g.add_init_script(FALSO); g.goto(U); g.click('text=Criar conta'); g.get_by_label('E-mail').fill('dono@rev.com'); g.get_by_label('Senha').fill('treino8274'); g.click('button[type=submit]'); g.click('text=Sou dono de academia'); g.get_by_label('Seu nome').fill('Marcos Dias'); g.click('text=Criar academia'); g.wait_for_selector('text=Quer receber notificações?'); foto(g,'1')
    g.click('button:text-is("Sim")'); g.wait_for_selector('text=Notificações ligadas'); assert g.evaluate('window.__assinou')==65 and sql('select count(*) from aparelhos')=='1'; assert g.locator('dialog').count()==0; print('liga')
    g.evaluate("location.hash='#/perfil'"); g.click('summary:has-text("Avisos neste aparelho")'); foto(g,'2'); g.click('text=Mandar um teste'); g.wait_for_selector('text=Aviso enviado'); assert sql("select count(*) from notificacoes where tipo='teste'")=='1'; print('teste')
    # chegada de verdade no guardador (service worker), com o texto e o destino
    w=g.context.service_workers[0]
    N=w.evaluate("async()=>{const L=[];Object.defineProperty(self.registration,'showNotification',{value:async(t,o)=>{L.push([t,o.body,o.data.ir,o.tag])},configurable:true});Object.defineProperty(self.navigator,'setAppBadge',{value:async n=>{L.push(['bolinha',n])},configurable:true});for(const d of [JSON.stringify({id:'1',t:'Mensagem de Ana',x:'Oi',ir:'mensagens/9',n:3}),undefined])self.dispatchEvent(new PushEvent('push',d?{data:d}:{}));await new Promise(r=>setTimeout(r,300));return L}")
    assert N==[['Mensagem de Ana','Oi','mensagens/9','1'],['bolinha',3],['Revolution Fit','','',None]],N; print('chega')
    g.evaluate("navigator.serviceWorker.dispatchEvent(new MessageEvent('message',{data:{ir:'financeiro'}}))"); g.wait_for_function("location.hash=='#/financeiro'"); print('toque leva à tela')
    # reabrir: confirma sozinho; desligar: não volta sozinho
    sql('delete from aparelhos'); g.reload(); g.wait_for_timeout(2500); assert sql('select count(*) from aparelhos')=='1'; print('religa ao abrir')
    # internet ruim com a conta vencida: abre com o que tem e volta sozinho
    g.evaluate("()=>{const k=Object.keys(localStorage).find(k=>/auth-token/.test(k)),v=JSON.parse(localStorage[k]);v.expires_at=1;localStorage[k]=JSON.stringify(v)}")
    ruim=[1]; g.route('**/auth/v1/token*',lambda r:r.abort() if ruim else r.continue_()); g.evaluate("location.hash='#/perfil'"); g.reload(); t=time.time(); g.wait_for_selector('h1:has-text("Perfil")'); print('internet ruim: abriu em %.1fs'%(time.time()-t)); assert g.locator('text=Continuar com Google').count()==0; foto(g,'3')
    g.wait_for_timeout(3000); assert g.locator('h1:has-text("Perfil")').count(); ruim.clear(); g.evaluate("location.hash='#/usuarios'"); g.wait_for_selector('text=Nenhum aluno',timeout=45000) if g.locator('text=Nenhum aluno').count() else g.wait_for_timeout(35000); assert g.evaluate("JSON.parse(localStorage[Object.keys(localStorage).find(k=>/auth-token/.test(k))]).expires_at")>1; foto(g,'4'); print('voltou sozinho')
    g.evaluate("location.hash='#/perfil'"); g.click('text=Sair da conta'); g.wait_for_selector('text=Continuar com Google'); assert sql('select count(*) from aparelhos')=='0'; assert open('/tmp/serv.log').read().rstrip().endswith('SAIU local'); print('sai só deste aparelho')
    # conta encerrada pelo servidor: aí sim pede para entrar
    # outra pessoa no mesmo aparelho: pergunta de novo, e o não é respeitado
    g.click('text=Criar conta'); g.get_by_label('E-mail').fill('ana@rev.com'); g.get_by_label('Senha').fill('treino8274'); g.click('button[type=submit]'); g.wait_for_selector('h1:has-text("Quase lá")'); assert g.locator('text=Quer receber').count()==0
    sql("insert into perfis(academia_id,papel,nome,email) select id,'aluno','Ana Souza','ana@rev.com' from academias; insert into alunos(id) select id from perfis where email='ana@rev.com'"); g.reload(); g.wait_for_selector('text=Quer receber notificações?'); foto(g,'5'); g.click('button:text-is("Não")'); g.wait_for_selector('text=ligar depois no Perfil'); g.reload(); g.wait_for_timeout(2500); assert g.locator('text=Quer receber').count()==0 and sql('select count(*) from aparelhos')=='0'; print('não é não')
    g.evaluate("location.hash='#/perfil'"); g.click('summary:has-text("Avisos neste aparelho")'); g.click('button:text-is("Ligar avisos")'); g.get_by_label('Lembrete nos dias de treino').select_option('18'); g.wait_for_selector('text=Lembrete às 18h'); assert sql('select lembrete_hora from alunos')=='18' and sql('select count(*) from aparelhos')=='1'; foto(g,'6'); print('liga depois e escolhe a hora')
    print('ERROS',er)
