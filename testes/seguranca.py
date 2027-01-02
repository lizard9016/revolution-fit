# Senha forte, limite de tentativas, conta antiga, termos, duas etapas, aparelhos, saúde cifrada, registro e saída por tempo parado. Precisa do banco vazio.
import os, subprocess, hashlib
from playwright.sync_api import sync_playwright as S
U='http://localhost:4000/'; er=[]; os.makedirs('/tmp/seg',exist_ok=True)
def sql(q): r=subprocess.run(['psql','-d','rf','-tAc',q],env={**os.environ,'PGUSER':'postgres','PGPASSWORD':'x','PGHOST':'localhost'},capture_output=True,text=True); assert r.returncode==0,r.stderr; return r.stdout.strip()
VZ=hashlib.sha1(b'flamengo1981').hexdigest().upper()
def novo(b,w=390,h=844,dono=False,**k):
    c=b.new_context(viewport={'width':w,'height':h},locale='pt-BR',service_workers='block',**k); c.route('https://api.pwnedpasswords.com/**',lambda r:r.fulfill(body=(VZ[5:] if r.request.url.endswith(VZ[:5]) else '000')+':9',headers={'access-control-allow-origin':'*'}))
    if dono: c.route('**/config.js',lambda r:r.fulfill(content_type='text/javascript',body="window.RF_CONFIG={url:location.origin,chave:'publica',soDono:true,academiaPronta:true}"))
    g=c.new_page(); g.set_default_timeout(15000); g.on('pageerror',lambda e:er.append(str(e))); g.on('console',lambda m:m.type=='error' and 'WebSocket' not in m.text and '400 (Bad' not in m.text and '422 (' not in m.text and 'Invalid' not in m.text and er.append(m.text)); return g
def foto(g,n,cheia=False): g.wait_for_timeout(500); g.screenshot(path=f'/tmp/seg/{n}.png',full_page=cheia); w=g.evaluate('document.documentElement.scrollWidth-innerWidth'); w>0 and print('ESTOURO',n,w)
def campos(g,e,s): g.get_by_label('E-mail').fill(e); g.get_by_label('Senha',exact=False).first.fill(s); g.click('button[type=submit]')
def entra(g,e,s): g.goto(U); g.click('text=Já tenho conta'); campos(g,e,s)
def vai(g,h): g.evaluate("h=>location.hash=h",'#/'+h); g.wait_for_timeout(600)
def sai(g): vai(g,'perfil'); g.click('text=Sair da conta'); g.wait_for_selector('text=Já tenho conta')
def seg(g): vai(g,'perfil'); g.click('summary:has-text("Segurança")'); g.wait_for_selector('h3:has-text("senha")')
import traceback
def roda(p):
    global X; b=p.chromium.launch(); X=b; sql('alter table perfis alter column termos set default 0')
    d=novo(b); d.goto(U); foto(d,'01_abertura'); d.click('text=Criar conta'); foto(d,'02_criar')
    for s,m in [('curta1','pelo menos 8'),('soletrasaqui','Misture letras'),('marcos1234','nome nem o seu e-mail'),('senha9876','fácil de adivinhar'),('flamengo1981','vazamento')]: campos(d,'marcos@rev.com',s); d.wait_for_selector('text='+m)
    campos(d,'marcos@rev.com','girafa8274'); d.click('text=Sou dono de academia'); d.get_by_label('Seu nome').fill('Marcos Dias'); d.click('text=Criar academia')
    d.wait_for_selector('h1:has-text("Antes de começar")'); foto(d,'03_termos',True); d.click('text=Li e aceito'); d.wait_for_selector('text=Comece por aqui'); d.reload(); d.wait_for_selector('text=Comece por aqui'); assert sql('select termos, termos_em is not null from perfis')=='1|t'; assert sql("select encrypted_password like 'Rf1!%' from auth.users")=='t'; print('senha forte e termos')
    # limite de tentativas
    x=novo(b); x.goto(U); x.click('text=Já tenho conta')
    for i in range(5): campos(x,'marcos@rev.com','errada%d'%i); x.wait_for_selector(['text=senha incorretos.']*2 and 'text='+['incorretos.','incorretos.','mais 2 vezes','mais 1 vez','Espere 15 minutos para'][i]); x.wait_for_timeout(300)
    campos(x,'marcos@rev.com','girafa8274'); x.wait_for_selector('text=Muitas tentativas'); foto(x,'04_limite'); d.reload(); d.wait_for_selector('text=Comece por aqui'); vai(d,'academia'); d.click('summary:has-text("Registro de segurança")'); d.wait_for_selector('text=Muitas senhas erradas: Marcos Dias'); print('limite de tentativas')
    sql("delete from app.tentativas")
    # conta de antes: entra com a senha antiga e fica protegida
    sql("update auth.users set encrypted_password='velha123'"); campos(x,'marcos@rev.com','velha123'); x.wait_for_selector('text=Olá, Marcos'); x.wait_for_timeout(500); assert sql("select encrypted_password like 'Rf1!%' from auth.users")=='t'; sai(x); x.click('text=Já tenho conta'); campos(x,'marcos@rev.com','velha123'); x.wait_for_selector('text=Olá, Marcos'); print('conta antiga protegida')
    # trocar senha
    sql("insert into auth.sessions(user_id,user_agent) select id,'Mozilla/5.0 (iPhone; CPU' from auth.users union all select id,'Mozilla/5.0 (Windows NT 10' from auth.users"); seg(x); foto(x,'05_seguranca',True); x.get_by_label('Senha atual').fill('errada99'); x.get_by_label('Senha nova (8').fill('janela5193'); x.get_by_role('button',name='Trocar senha').click(); x.wait_for_selector('text=A senha atual está errada'); x.get_by_label('Senha atual').fill('velha123'); x.get_by_role('button',name='Trocar senha').click(); x.wait_for_selector('text=Senha trocada'); print('troca de senha pede a atual')
    # duas etapas
    x.get_by_role('button',name='Ligar',exact=True).click(); D=x.locator('dialog'); D.get_by_label('Código de 6').wait_for(); x.wait_for_function("document.querySelector('dialog img').naturalWidth>0"); foto(x,'06_ligar'); D.get_by_label('Código de 6').fill('000000'); D.get_by_role('button',name='Ligar').click(); x.wait_for_selector('text=Código errado'); D.get_by_label('Código de 6').fill('123 456'); D.get_by_role('button',name='Ligar').click(); x.wait_for_selector('text=Verificação ligada'); x.wait_for_selector('text=Desligar'); foto(x,'07_ligada',True)
    sai(x); x.click('text=Já tenho conta'); campos(x,'marcos@rev.com','janela5193'); x.wait_for_selector('h1:has-text("Digite o código")'); foto(x,'08_codigo'); x.get_by_label('Código de 6').fill('111111'); x.click('button[type=submit]'); x.wait_for_selector('text=Código errado'); x.get_by_label('Código de 6').fill('123456'); x.click('button[type=submit]'); x.wait_for_selector('text=Olá, Marcos'); x.reload(); x.wait_for_selector('text=Olá, Marcos'); print('duas etapas ao entrar')
    d.reload(); d.wait_for_selector('h1:has-text("Digite o código")'); print('o outro aparelho também pede')
    # outro dono tira
    vai(x,'usuarios/donos'); x.click('button:has-text("Cadastrar dono")'); D.get_by_label('Nome completo').fill('Adriano Lima'); D.get_by_label('E-mail').fill('adriano@rev.com'); D.get_by_role('button',name='Cadastrar',exact=True).click(); x.wait_for_timeout(1200); a=novo(b); a.goto(U); a.click('text=Criar conta'); campos(a,'adriano@rev.com','tucano7391'); a.click('text=Li e aceito'); a.wait_for_selector('text=Olá, Adriano'); vai(a,'usuarios/donos'); a.click('text=Marcos Dias'); a.click('text=Tirar as duas etapas'); foto(a,'09_tirar'); a.click('text=Tocar de novo para tirar'); a.wait_for_selector('text=etapas tirada'); vai(d,''); d.reload(); d.wait_for_selector('text=Olá, Marcos'); print('outro dono tira a verificação')
    # aluno: consentimento, saúde fechada, excluir
    sql("update perfis set termos=1"); vai(d,'usuarios'); d.click('button:has-text("Cadastrar aluno")'); E=d.locator('dialog'); E.get_by_label('Nome completo').fill('Ana Souza'); E.get_by_label('E-mail').fill('ana@rev.com'); E.get_by_role('button',name='Cadastrar',exact=True).click(); d.wait_for_timeout(1200)
    n=novo(b); n.goto(U); n.click('text=Criar conta'); campos(n,'ana@rev.com','tucano7391'); n.click('text=Li e aceito'); n.wait_for_selector('nav >> text=Início'); vai(n,'perfil/saude'); N=n.locator('dialog'); N.get_by_label('Outras lesões').fill('joelho esquerdo'); N.get_by_role('button',name='Salvar').click(); n.wait_for_selector('text=Marque a autorização'); N.get_by_text('Autorizo a academia').scroll_into_view_if_needed(); foto(n,'10_consentimento'); N.get_by_text('Autorizo a academia').click(); N.get_by_role('button',name='Salvar').click(); n.wait_for_selector('text=Respostas salvas'); assert sql("select lesoes='' and cifrado is not null and consentiu_em is not null from saude")=='t'; n.reload(); N.get_by_label('Outras lesões').wait_for(); n.wait_for_timeout(500); assert N.get_by_label('Outras lesões').input_value()=='joelho esquerdo'; n.click('[aria-label=Fechar]')
    d.reload(); d.click('text=Ana Souza'); d.click('text=Ver treinos e evolução'); d.click('role=tab[name="Dados"]'); d.wait_for_selector('text=joelho esquerdo'); print('saúde cifrada, aluno e dono sem personal leem')
    vai(n,'perfil'); n.click('summary:has-text("Segurança")'); n.wait_for_selector('text=Trocar senha'); assert n.locator('text=duas etapas').count()==0; foto(n,'11_aluno',True)
    # site só do dono: o aluno consegue apagar a conta por ali
    w=novo(b,dono=True); entra(w,'ana@rev.com','tucano7391'); w.wait_for_selector('text=Conta pronta'); foto(w,'12_site_aluno'); w.click('text=Excluir minha conta'); w.get_by_label('Escreva EXCLUIR').fill('excluir'); w.click('text=Excluir para sempre'); w.wait_for_selector('text=Já tenho conta'); assert sql("select count(*) from auth.users where email='ana@rev.com'")=='0'; print('excluir pelo site')
    # computador parado
    c=novo(b,1280,800,dono=True); entra(c,'adriano@rev.com','tucano7391'); c.wait_for_selector('text=Olá, Adriano'); c.mouse.move(300,300); c.wait_for_timeout(300); assert c.evaluate("+localStorage.getItem('rf-uso')>0"); c.evaluate("localStorage.setItem('rf-uso',Date.now()-37e5)"); c.reload(); c.wait_for_selector('text=ficou 1 hora sem uso'); foto(c,'13_parado'); assert c.evaluate("!localStorage.getItem('rf-uso')"); c.click('text=Já tenho conta'); campos(c,'adriano@rev.com','tucano7391'); c.wait_for_selector('text=Olá, Adriano'); vai(c,'academia'); c.click('summary:has-text("Registro de segurança")'); c.wait_for_selector('text=Tirou a verificação em duas etapas: Marcos Dias'); foto(c,'14_registro',True); print('sai sozinho parado; registro')
    # páginas
    for f in ['privacidade','termos','excluir-conta']: g=novo(b); g.goto(U+f+'.html'); g.wait_for_selector('h1'); foto(g,'20_'+f); assert g.evaluate("getComputedStyle(document.body).backgroundColor")=='rgb(0, 0, 0)'; g.close()
    # dentro de outra página não abre
    f=novo(b); f.route('**/presa',lambda r:r.fulfill(content_type='text/html',body='<iframe src="/" style="width:390px;height:700px"></iframe>')); f.goto(U+'presa'); f.frame_locator('iframe').get_by_text('direto no navegador').wait_for(); print('não abre dentro de outro site')
    b.close()
with S() as p:
    try: roda(p)
    except Exception as e:
        print(str(e)[:400], [l.strip()[:60] for l in traceback.format_exc().split('\n') if 'seguranca.py' in l]); [g.screenshot(path=f'/tmp/seg/falha{i}.png') for i,g in enumerate(q for c in X.contexts for q in c.pages)]; er.append('parou')
print('ERROS',er)
