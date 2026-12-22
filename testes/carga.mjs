// 400 alunos, 60 mil treinos: mede o tempo de cada tela como cada tipo de usuário
import pg from 'pg'
const c = new pg.Client('postgres://postgres:x@localhost/rf'); await c.connect()
await c.query(`truncate academias cascade; delete from auth.users;
insert into auth.users(id,email,email_confirmed_at) select gen_random_uuid(), 'u'||g||'@x.com', now() from generate_series(0,410) g;
insert into academias(id,nome) values ('00000000-0000-0000-0000-000000000001','X');
insert into perfis(academia_id,user_id,papel,nome,email) select '00000000-0000-0000-0000-000000000001', id, case when email='u0@x.com' then 'dono' when substring(email from 2 for position('@' in email)-2)::int<=10 then 'personal' else 'aluno' end, 'Pessoa '||email, email from auth.users;
insert into personais(id) select id from perfis where papel='personal';
insert into alunos(id,personal_id,valor) select p.id, (select id from perfis x where papel='personal' order by md5(x.id::text||p.id::text) limit 1), 100 from perfis p where papel='aluno';
insert into fichas(aluno_id,nome,dias) select a.id, 'Treino '||l, array[(ascii(l)-65)*2] from alunos a, unnest(array['A','B','C']) l;
insert into ficha_exercicios(ficha_id,exercicio_id,ordem) select f.id, e.id, 1 from fichas f, lateral (select id from exercicios order by md5(id::text||f.id::text) limit 6) e;
insert into treinos(aluno_id,ficha_id,ficha_nome,data,iniciado_em,finalizado_em) select f.aluno_id, f.id, f.nome, current_date-(g*7+(random()*3)::int), now()-make_interval(days=>g*7,mins=>50), now()-make_interval(days=>g*7) from fichas f, generate_series(1,50) g on conflict do nothing;
insert into treino_exercicios(treino_id,exercicio_id,nome,series,repeticoes,carga) select t.id, fe.exercicio_id, 'ex', 3,'12',20 from treinos t join ficha_exercicios fe on fe.ficha_id=t.ficha_id;
insert into pagamentos(academia_id,aluno_id,nome,mes,valor,data) select '00000000-0000-0000-0000-000000000001', a.id,'x',(date_trunc('month',current_date)-make_interval(months=>g))::date,100,current_date-g*30 from alunos a, generate_series(0,11) g; analyze;`)
const u = async p => (await c.query('select user_id, id from perfis where papel=$1 limit 1', [p])).rows[0], D = await u('dono'), P = await u('personal'), A = await u('aluno')
const m = async (n, w, q, v) => { await c.query('begin'); await c.query("select set_config('request.jwt.claims',$1,true)", [JSON.stringify({ sub: w.user_id })]); await c.query('set local role authenticated'); await c.query("set local statement_timeout='60s'"); const t = performance.now(); let r; try { r = await c.query(q, v) } catch (e) { r = { rowCount: e.message } } console.log(String(Math.round(performance.now() - t)).padStart(6), 'ms ', n, r.rowCount); await c.query('rollback') }
console.log((await c.query('select count(*) from treinos')).rows[0].count, 'treinos')
await m('painel do dono (30 dias)', D, "select relatorio(current_date-29,current_date)"); await m('relatório de 1 ano', D, "select relatorio(current_date-365,current_date)"); await m('resumo dono', D, 'select * from resumo_alunos()'); await m('resumo personal', P, 'select * from resumo_alunos()'); await m('últimos treinos personal', P, 'select * from treinos order by finalizado_em desc limit 12'); await m('pagamentos', D, 'select * from pagamentos'); await m('usuários', D, 'select * from perfis')
await m('treinos do aluno', A, 'select t.*, (select jsonb_agg(e) from treino_exercicios e where e.treino_id=t.id) from treinos t where aluno_id=$1 order by finalizado_em desc limit 500', [A.id]); await m('aluno visto pelo personal', P, 'select t.*, (select jsonb_agg(e) from treino_exercicios e where e.treino_id=t.id) from treinos t where aluno_id=(select id from alunos limit 1) limit 500'); await m('fichas do aluno', A, 'select * from fichas f join ficha_exercicios e on e.ficha_id=f.id where aluno_id=$1', [A.id]); await m('notificações', A, 'select * from notificacoes limit 80')
await c.end()
