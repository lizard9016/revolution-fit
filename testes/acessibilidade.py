# Auditoria de acessibilidade (axe) nas telas da versão de teste e nas páginas. uso: AXE=caminho/axe.min.js python3 testes/acessibilidade.py
import os, json, http.server, threading, functools
from playwright.sync_api import sync_playwright as S
AXE=open(os.environ.get('AXE','/tmp/axe/node_modules/axe-core/axe.min.js')).read()
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
def serve(d,p): threading.Thread(target=http.server.ThreadingHTTPServer(('127.0.0.1',p),functools.partial(H,directory=d)).serve_forever,daemon=True).start()
serve('site-teste',4101); serve('site',4102); R={}
def ve(g,n):
    g.wait_for_timeout(900); g.evaluate(AXE) if not g.evaluate('!!window.axe') else None
    for v in g.evaluate("axe.run(document,{runOnly:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice']}).then(r=>r.violations.map(v=>({id:v.id,i:v.impact,h:v.help,n:v.nodes.map(x=>x.html.slice(0,170)+' | '+(x.any[0]?.message||x.failureSummary||'').slice(0,170))})))"):
        x=R.setdefault(v['id'],{'i':v['i'],'h':v['h'],'t':set(),'n':[]}); x['t'].add(n); x['n']+=[k for k in v['n'] if k not in x['n']]
with S() as p:
    b=p.chromium.launch()
    def nova(w=390,h=844): g=b.new_context(viewport={'width':w,'height':h},locale='pt-BR',reduced_motion='reduce',bypass_csp=True).new_page(); g.set_default_timeout(6000); return g
    def vai(g,h): g.evaluate("""h=>{const a=document.createElement('a');a.href='#/'+h;document.body.append(a);a.click();a.remove()}""",h)
    for quem,T in {'Dono da academia':['','usuarios','usuarios/personais','financeiro','relatorios','avisos','exercicios','modelos','academia','perfil','notificacoes'],'Personal':['','alunos','exercicios','mensagens','modelos','aluno/a1','aluno/a3','aluno/a1/ficha','perfil'],'Aluno':['','treino','progresso','mensagens','plano','plano/editar','calendario','exercicios','avisos','perfil','perfil/saude']}.items():
        g=nova(); g.goto('http://127.0.0.1:4101/'); g.wait_for_selector('text=Testar como'); ve(g,'escolha') if quem[0]=='D' else None; g.click(f'button:has(b:text-is("{quem}"))'); g.wait_for_timeout(600)
        for t in T: vai(g,t); ve(g,quem[:4]+':'+(t or 'inicio')); g.keyboard.press('Escape')
        if quem=='Personal':
            for a in ['Evolução','Avaliações','Metas','Anotações','Dados']: vai(g,'aluno/a1'); g.click(f'role=tab[name="{a}"]'); ve(g,'Pers:'+a)
        if quem[0]=='D':
            vai(g,'usuarios'); g.click('text=Cadastrar aluno'); ve(g,'Dono:cadastro'); g.keyboard.press('Escape'); vai(g,'perfil'); g.click('summary:has-text("Segurança")'); ve(g,'Dono:seguranca')
        if quem=='Aluno':
            vai(g,'exercicios'); g.locator('button:has(img)').first.click(); ve(g,'Alun:exercicio'); g.keyboard.press('Escape'); vai(g,'treino'); g.wait_for_timeout(500); c=g.locator('button:has-text("Começar"),button:has-text("Iniciar")'); c.count() and c.first.click(); ve(g,'Alun:treinando')
    g=nova(); g.goto('http://127.0.0.1:4102/'); g.wait_for_timeout(1500); ve(g,'entrada'); g.click('text=Criar conta'); ve(g,'criar')
    for f in ['privacidade','termos','excluir-conta']: g.goto(f'http://127.0.0.1:4102/{f}.html'); ve(g,f)
    b.close()
for k,v in sorted(R.items(),key=lambda x:str(x[1]['i'])): print('\n##',k,v['i'],'-',v['h'],'-',sorted(v['t'])[:9],len(v['t'])); [print('   ',x) for x in v['n'][:int(os.environ.get('N',5))]]
print('TIPOS DE FALHA',len(R))
