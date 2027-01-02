# Planilha com tudo: o dono toca no botão do painel e o arquivo de Excel abre de verdade, com as contas certas e sem nada particular.
# Precisa do banco vazio. Com "carga" no fim do comando, repete com 300 alunos e um ano de treinos.
import datetime as dt, os, random, subprocess, sys, time, zipfile
import openpyxl
from playwright.sync_api import sync_playwright as S
U='http://localhost:4000/'; er=[]; SAI='/tmp/planilha'; os.makedirs(SAI,exist_ok=True); random.seed(7)
def sql(q):
    r=subprocess.run(['psql','-d','rf','-tA','-v','ON_ERROR_STOP=1','-f','-'],input=q,env={**os.environ,'PGUSER':'postgres','PGPASSWORD':'x','PGHOST':'localhost'},capture_output=True,text=True)
    assert r.returncode==0,r.stderr[:400]; return r.stdout.strip()
q=lambda s:"'"+str(s).replace("'","''")+"'"
def novo(b,w=390,h=844,**k):
    c=b.new_context(viewport={'width':w,'height':h},locale='pt-BR',service_workers='block',**k); c.route('https://api.pwnedpasswords.com/**',lambda r:r.fulfill(body='000:1',headers={'access-control-allow-origin':'*'})); g=c.new_page(); g.set_default_timeout(25000); g.on('pageerror',lambda e:er.append(str(e))); g.on('console',lambda m:m.type=='error' and 'WebSocket' not in m.text and er.append(m.text)); return g
H=dt.date.today(); D=lambda n:(H-dt.timedelta(days=n)).isoformat()
ALUNOS=[('Aparecida Ramos','1952-03-14','Equilíbrio e força','Mensal',89.9,5),('José Antônio Lima','1948-07-02','Fortalecer o joelho','Mensal',89.9,10),('Maria das Dores Costa','1956-11-21','Emagrecer','Trimestral',240,5),('Sebastião Nunes','1950-01-30','Melhorar o fôlego','Mensal',89.9,15),
 ('Neusa Barbosa','1959-09-08','Mais disposição','Semestral',450,5),('Carlos Henrique Dias','1985-05-17','Ganhar massa','Mensal',99.9,20),('Ivone Martins','1946-12-12','Postura','Mensal',89.9,10),('Fernanda Alves','1992-02-25','Condicionamento','Anual',900,5)]
def semeia():
    ac=sql('select id from academias'); L=["set session_replication_role = replica;","update academias set nome='Exemplo com dados inventados';",f"insert into perfis(academia_id,papel,nome,email,telefone) values('{ac}','personal','Paula Reis','paula@exemplo.com','(11) 90000-0100');","insert into personais(id,cref,especialidade) select id,'000000-G/SP','Terceira idade' from perfis where papel='personal';"]
    for i,(n,nas,ob,pl,v,dia) in enumerate(ALUNOS):
        e=n.split()[0].lower().replace('é','e').replace('ã','a')+f'{i+1}@exemplo.com'; ent=D(400-i*37)
        L+=[f"insert into perfis(academia_id,papel,nome,email,telefone,endereco,criado_em) values('{ac}','aluno',{q(n)},'{e}','(11) 90000-{i+1:04d}','Rua Exemplo, {i*11+10}','{ent}');",
            f"insert into alunos(id,personal_id,objetivo,nascimento,entrou_em,plano,valor,dia_vencimento,cobrar_desde) select p.id,(select id from perfis where papel='personal'),{q(ob)},'{nas}','{ent}','{pl}',{v},{dia},date_trunc('month',current_date - interval '2 month') from perfis p where email='{e}';",
            f"insert into fichas(aluno_id,nome,dias,inicio,revisao) select id,'Treino '||l,array[d,d+3],'{D(40)}','{D(-20)}' from perfis, (values('A',0),('B',2)) x(l,d) where email='{e}';"]
    L+=["insert into ficha_exercicios(ficha_id,exercicio_id,ordem,series,repeticoes,carga,descanso,observacao,extra) select f.id,e.id,x.k,x.s,x.r,x.c,60,x.o,x.x::jsonb from fichas f join (values('A',1,'Leg press 45 graus',3,'12',40,'Não estique o joelho todo','{\"aq\":{\"s\":1,\"r\":\"15\",\"c\":\"20 kg\"}}'),('A',2,'Cadeira extensora',3,'12',15,'','{}'),('A',3,'Puxada na frente',3,'10',20,'','{}'),('A',4,'Esteira',1,'10 min',null,'Ritmo de conversa','{}'),('B',1,'Remada baixa',3,'12',20,'','{}'),('B',2,'Elevação lateral',3,'12',2.5,'Sem subir o ombro','{}'),('B',3,'Panturrilha em pé',3,'15',null,'Segure no apoio','{}')) x(l,k,n,s,r,c,o,x) on f.nome='Treino '||x.l join exercicios e on e.nome=x.n;"]
    sql('\n'.join(L)); al=[l.split('|') for l in sql("select p.id,p.nome,a.plano,a.valor from perfis p join alunos a using(id) order by p.nome").split('\n')]; L=["set session_replication_role = replica;"]
    for i,(d,n,pl,v) in enumerate(al):
        k={'Mensal':1,'Trimestral':3,'Semestral':6,'Anual':12}[pl]
        for m in ([2,1,0] if k==1 else [2]):
            if m==0 and i%3==0: continue
            mes=(H.replace(day=1)-dt.timedelta(days=m*30)).replace(day=1); L.append(f"insert into pagamentos(academia_id,aluno_id,nome,mes,meses,valor,data,forma) values((select id from academias),'{d}',{q(n)},'{mes}',{k},{v},'{mes+dt.timedelta(days=3+i%9)}',{q(['Dinheiro','Pix','Cartão'][i%3])});")
        for g in range(1,29):
            if random.random()<.38:
                ini=f"{D(g)} 0{8+i%2}:{random.randint(10,50)}:00-03"; L.append(f"with t as (insert into treinos(aluno_id,ficha_nome,data,iniciado_em,finalizado_em,esforco,comentario) values('{d}','Treino {'AB'[g%2]}','{D(g)}','{ini}','{ini}'::timestamptz + interval '{random.randint(32,58)} min',{random.randint(2,4)},{q(random.choice(['','','','Joelho incomodou um pouco','Treino bom hoje']))}) returning id) insert into treino_exercicios(treino_id,exercicio_id,nome,series,repeticoes,carga,detalhe) select t.id,e.exercicio_id,z.nome,e.series,e.repeticoes,e.carga,(select jsonb_agg(case when s>0 then jsonb_build_object('c',e.carga,'r',e.repeticoes) end) from generate_series(1,e.series) s) from t, fichas f join ficha_exercicios e on e.ficha_id=f.id join exercicios z on z.id=e.exercicio_id where f.aluno_id='{d}' and f.nome='Treino {'AB'[g%2]}' order by e.ordem;")
        if i%2==0: L.append(f"insert into avaliacoes(aluno_id,data,peso,altura,gordura,cintura,quadril,braco,coxa,texto) values('{d}','{D(35)}',{60+i*3.5},{1.55+i*.03:.2f},{28-i*.7:.1f},{82+i},{98+i},{27+i*.5},{50+i*.6},'Boa evolução no equilíbrio');")
    L+=[f"insert into despesas(academia_id,descricao,valor,data) select id,x.d,x.v,x.q::date from academias,(values('Aluguel',2800,'{D(22)}'),('Energia',612.4,'{D(15)}'),('Manutenção da esteira',350,'{D(9)}')) x(d,v,q);",
        "insert into saude(aluno_id,respostas,alerta,lesoes) select id,'{\"coracao\":true}',true,'SEGREDO SAUDE' from alunos;","insert into mensagens(aluno_id,personal_id,remetente_id,texto) select id,personal_id,id,'SEGREDO CONVERSA' from alunos;","insert into observacoes(aluno_id,autor_id,texto) select id,personal_id,'SEGREDO ANOTACAO' from alunos;"]
    sql('\n'.join(L))
def carga():
    ac=sql('select id from academias'); sql(f"""set session_replication_role = replica;
    insert into perfis(academia_id,papel,nome,email) select '{ac}','aluno','Pessoa '||i,'a'||i||'@a.com' from generate_series(1,300) i;
    insert into alunos(id,valor,entrou_em) select id,100,current_date-400 from perfis where email ~ '^a[0-9]+@a.com';
    insert into fichas(aluno_id,nome,dias) select a.id,'Treino '||l,array[n] from alunos a join perfis p using(id), (values('A',0),('B',2),('C',4)) v(l,n) where p.email ~ '^a[0-9]+@a.com';
    insert into ficha_exercicios(ficha_id,exercicio_id,ordem) select f.id,e.id,e.k from fichas f join perfis p on p.id=f.aluno_id, (select id,row_number() over(order by nome) k from exercicios limit 6) e where p.email ~ '^a[0-9]+@a.com';
    insert into treinos(aluno_id,ficha_nome,data,iniciado_em,finalizado_em) select a.id,'Treino A',current_date-g,now()-make_interval(days=>g,hours=>1),now()-make_interval(days=>g) from alunos a join perfis p using(id), generate_series(0,363) g where g%7 in (0,2,4) and p.email ~ '^a[0-9]+@a.com';
    insert into treino_exercicios(treino_id,exercicio_id,nome,series,repeticoes,carga,detalhe) select t.id,e.id,e.nome,3,'12',40,'[{{"c":40,"r":"12"}},{{"c":40,"r":"12"}},{{"c":40,"r":"10"}}]' from treinos t join perfis p on p.id=t.aluno_id, (select id,nome from exercicios order by nome limit 6) e where p.email ~ '^a[0-9]+@a.com';
    analyze;""")
with S() as p:
    b=p.chromium.launch(); g=novo(b); g.goto(U); g.click('text=Criar conta'); g.get_by_label('E-mail').fill('dono@rev.com'); g.get_by_label('Senha').fill('treino8274'); g.click('button[type=submit]'); g.click('text=Sou dono de academia'); g.get_by_label('Seu nome').fill('Marcos Dias'); g.click('text=Criar academia'); g.wait_for_selector('text=Comece por aqui')
    assert g.locator('text=Cópia de tudo').count()==0; semeia(); g.reload(); g.wait_for_selector('text=Cópia de tudo'); g.wait_for_selector('text=Você ainda não baixou neste aparelho')
    c=g.locator('section:has(h2:text-is("Cópia de tudo"))'); c.scroll_into_view_if_needed(); g.wait_for_timeout(400); g.screenshot(path=SAI+'/botao.png'); w=g.evaluate('document.documentElement.scrollWidth-innerWidth'); assert w<=0,w
    with g.expect_download() as e: g.click('text=Baixar planilha')
    f=SAI+'/exemplo.xlsx'; e.value.save_as(f); assert e.value.suggested_filename==f'Revolution_Fit_{H}.xlsx',e.value.suggested_filename; g.wait_for_selector('text=Última cópia neste aparelho: hoje.')
    assert zipfile.ZipFile(f).testzip() is None; X=openpyxl.load_workbook(f); assert X.sheetnames==['Alunos','Pagamentos','Despesas','Fichas','Treinos','Cargas','Avaliações','Equipe','Sobre'],X.sheetnames
    n=lambda t:int(sql('select count(*) from '+t)); A=X['Alunos']; assert A.max_row-1==len(ALUNOS)==n('alunos'); v={c.value:i for i,c in enumerate(A[1])}
    l=next(r for r in A.iter_rows(min_row=2,values_only=True) if r[0]=='Aparecida Ramos'); assert l[v['Nascimento']]==dt.datetime(1952,3,14) and l[v['Valor']]==89.9 and l[v['Personal']]=='Paula Reis' and l[v['Idade']]>=74,l
    P=X['Pagamentos']; assert P.max_row-1==n('pagamentos') and abs(sum(r[5] for r in P.iter_rows(min_row=2,values_only=True))-float(sql('select sum(valor) from pagamentos')))<.01; assert X['Despesas'].max_row-1==3
    assert X['Fichas'].max_row-1==n('ficha_exercicios') and X['Treinos'].max_row-1==n('treinos') and X['Avaliações'].max_row-1==n('avaliacoes') and X['Equipe'].max_row-1==2; assert 'Aquecimento 1 x 15, 20 kg. Não estique o joelho todo' in [r[12] for r in X['Fichas'].iter_rows(values_only=True)]
    assert any('Leg press 45 graus 3x12, 40 kg; Cadeira extensora 3x12, 15 kg' in (r[5] or '') for r in X['Treinos'].iter_rows(values_only=True)); r=next(r for r in X['Cargas'].iter_rows(min_row=2,values_only=True) if r[1]=='Elevação lateral'); assert r[3:6]==(2.5,2.5,2.5),r
    tudo=''.join(zipfile.ZipFile(f).read(x).decode() for x in zipfile.ZipFile(f).namelist()); assert 'SEGREDO' not in tudo; print('planilha certa:',{k:X[k].max_row-1 for k in X.sheetnames},os.path.getsize(f)//1024,'KB; nada particular dentro')
    # iPhone: a folha de salvar só abre logo depois do toque; se demorou, o botão pede mais um
    g.evaluate("()=>{window.__v=0;navigator.canShare=()=>true;navigator.share=async d=>{window.__f=d.files[0].name;if(!window.__v++)throw new DOMException('x','NotAllowedError')}}"); g.click('text=Baixar planilha'); g.click('text=Pronta. Toque para salvar'); g.wait_for_function('window.__v===2'); g.wait_for_selector('text=Baixar planilha'); print('segundo toque no iPhone:',g.evaluate('window.__f'))
    g.evaluate("()=>{localStorage.removeItem('rf-planilha');navigator.share=async()=>{throw new DOMException('x','AbortError')}}"); g.reload(); g.wait_for_selector('text=Você ainda não baixou'); g.evaluate("()=>{navigator.canShare=()=>true;navigator.share=async()=>{throw new DOMException('x','AbortError')}}"); g.click('text=Baixar planilha'); g.wait_for_timeout(1500); assert g.locator('text=Você ainda não baixou').count()==1; print('desistir não conta como cópia feita')
    if 'carga' in sys.argv:
        carga(); h=novo(b); h.set_default_timeout(240000); h.goto(U); h.click('text=Já tenho conta'); h.get_by_label('E-mail').fill('dono@rev.com'); h.get_by_label('Senha').fill('treino8274'); h.click('button[type=submit]'); h.wait_for_selector('text=Cópia de tudo'); t=time.time()
        with h.expect_download(timeout=240000) as e: h.click('text=Baixar planilha')
        e.value.save_as(SAI+'/carga.xlsx'); print('300 alunos, 1 ano:',round(time.time()-t,1),'s,',round(os.path.getsize(SAI+'/carga.xlsx')/1e6,1),'MB,',n('treinos'),'treinos; memória',round(h.evaluate('performance.memory.usedJSHeapSize')/1e6),'MB')
    b.close()
print('ERROS',er)
