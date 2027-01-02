-- REVOLUTION FIT: banco de dados completo.
-- Cole tudo no SQL Editor do Supabase e clique em Run. Pode rodar de novo sem perder dados.

-- 1. TABELAS ---------------------------------------------------------------
create schema if not exists app;

create table if not exists academias (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (length(trim(nome)) between 1 and 120),
  endereco text not null default '', telefone text not null default '',
  logo_path text, pix text not null default '',
  horarios jsonb not null default '{}',
  retencao_dias int not null default 30 check (retencao_dias between 0 and 3650),
  criado_em timestamptz not null default now()
);
-- Usuários. O cadastro nasce pelo e-mail; user_id é ligado no primeiro login.
create table if not exists perfis (
  id uuid primary key default gen_random_uuid(),
  academia_id uuid not null references academias on delete cascade,
  user_id uuid unique references auth.users on delete set null,
  papel text not null check (papel in ('dono','personal','aluno')),
  nome text not null check (length(trim(nome)) between 1 and 120),
  email text not null check (email = lower(trim(email)) and email like '%_@_%'),
  telefone text not null default '', endereco text not null default '',
  foto_path text,
  ativo boolean not null default true, desativado_em timestamptz,
  criado_em timestamptz not null default now()
);
create unique index if not exists perfis_email on perfis (email);
-- Quem não tem e-mail entra com usuário e senha. Por baixo é uma conta com um endereço ".invalid", que nunca recebe mensagem.
-- senha_ate: a senha ainda é a provisória, criada pelo dono, e só vale até esta data. Enquanto isso a conta não vê nada.
alter table perfis add column if not exists usuario text unique check (usuario ~ '^[a-z0-9]+([._-][a-z0-9]+)*$' and length(usuario) between 3 and 40), add column if not exists senha_ate timestamptz;
create index if not exists perfis_academia on perfis (academia_id, papel);
create table if not exists personais (
  id uuid primary key references perfis on delete cascade,
  cref text not null default '', especialidade text not null default '',
  pode_cadastrar boolean not null default true,
  pode_avisar boolean not null default true
);
create table if not exists alunos (
  id uuid primary key references perfis on delete cascade,
  personal_id uuid references personais on delete set null,
  objetivo text not null default '', nascimento date,
  entrou_em date not null default current_date,
  autoriza_fotos boolean not null default false,
  biometria boolean not null default false,
  plano text not null default 'Mensal' check (plano in ('Mensal','Trimestral','Semestral','Anual')),
  valor numeric(10,2) not null default 0 check (valor >= 0),
  dia_vencimento int not null default 5 check (dia_vencimento between 1 and 31),
  cobrar_desde date not null default date_trunc('month', current_date)::date
);
create index if not exists alunos_personal on alunos (personal_id);
create table if not exists observacoes (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null references alunos on delete cascade,
  autor_id uuid references perfis on delete set null,
  texto text not null check (length(trim(texto)) between 1 and 4000),
  criado_em timestamptz not null default now()
);
create table if not exists acompanhamentos (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null references alunos on delete cascade,
  data date not null, assunto text not null default '', feito boolean not null default false
);
create table if not exists exercicios (
  id uuid primary key default gen_random_uuid(),
  academia_id uuid references academias on delete cascade, -- vazio = biblioteca geral
  nome text not null check (length(trim(nome)) between 1 and 120), grupo text not null,
  equipamento text not null default '', musculos text not null default '',
  instrucoes text[] not null default '{}', cuidados text[] not null default '{}',
  animacao text, imagem_path text, arquivado boolean not null default false
);
create unique index if not exists exercicios_geral on exercicios (animacao) where academia_id is null;
-- Sem uso: o envio de vídeo gravado saiu do aplicativo. A tabela fica porque versões antigas do Android ainda leem.
create table if not exists videos (
  id uuid primary key default gen_random_uuid(),
  academia_id uuid not null references academias on delete cascade,
  exercicio_id uuid not null references exercicios on delete cascade,
  path text not null, criado_em timestamptz not null default now(),
  unique (academia_id, exercicio_id)
);
create table if not exists fichas (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null references alunos on delete cascade,
  autor_id uuid references perfis on delete set null,
  nome text not null check (length(trim(nome)) between 1 and 80), grupos text not null default '',
  dias int[] not null default '{}' check (dias <@ array[0,1,2,3,4,5,6]), -- 0 = segunda
  inicio date not null default current_date, revisao date,
  observacoes text not null default '', ativa boolean not null default true,
  criado_em timestamptz not null default now(), atualizado_em timestamptz not null default now()
);
create index if not exists fichas_aluno on fichas (aluno_id);
create table if not exists ficha_exercicios (
  id uuid primary key default gen_random_uuid(),
  ficha_id uuid not null references fichas on delete cascade,
  exercicio_id uuid not null references exercicios on delete restrict,
  ordem int not null, series int not null default 3 check (series between 1 and 20),
  repeticoes text not null default '12', descanso int not null default 60 check (descanso between 0 and 900),
  carga numeric(7,2) check (carga >= 0), observacao text not null default ''
);
create index if not exists ficha_ex on ficha_exercicios (ficha_id, ordem);
-- O que o personal personaliza em cada exercício: aq = aquecimento {s: séries, r: repetições, c: peso}, tec = tipo de série, junto = faz sem descanso com o próximo
alter table ficha_exercicios add column if not exists extra jsonb not null default '{}' check (jsonb_typeof(extra) = 'object' and length(extra::text) < 500);
-- Personagem dos vídeos: homem ou mulher. Vazio = o aplicativo adivinha pelo nome até a pessoa confirmar
alter table alunos add column if not exists sexo text check (sexo in ('m','f'));
-- Modelos de treino guardados pelo personal: uma lista de treinos com os exercícios de cada um
create table if not exists modelos (
  id uuid primary key default gen_random_uuid(),
  academia_id uuid not null references academias on delete cascade,
  autor_id uuid references perfis on delete set null,
  nome text not null check (length(trim(nome)) between 1 and 80),
  treinos jsonb not null check (jsonb_typeof(treinos) = 'array' and jsonb_array_length(treinos) between 1 and 7 and length(treinos::text) < 100000),
  criado_em timestamptz not null default now()
);
create index if not exists modelos_academia on modelos (academia_id);
create index if not exists modelos_autor on modelos (autor_id);
create table if not exists treinos (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null references alunos on delete cascade,
  ficha_id uuid references fichas on delete set null, ficha_nome text not null,
  data date not null default current_date,
  iniciado_em timestamptz not null, finalizado_em timestamptz not null default now(),
  esforco int check (esforco between 1 and 5), comentario text not null default '' check (length(comentario) <= 1000)
);
create index if not exists treinos_aluno on treinos (aluno_id, data desc);
create index if not exists treinos_data on treinos (data);
create index if not exists treinos_fim on treinos (finalizado_em desc);
-- Se a internet cair e o aluno tocar de novo em Finalizar, o mesmo treino não entra duas vezes
create unique index if not exists treinos_unico on treinos (aluno_id, ficha_id, iniciado_em);
create table if not exists treino_exercicios (
  id uuid primary key default gen_random_uuid(),
  treino_id uuid not null references treinos on delete cascade,
  exercicio_id uuid references exercicios on delete set null, nome text not null,
  series int not null, repeticoes text not null default '', carga numeric(7,2) check (carga >= 0),
  detalhe jsonb not null default '[]' -- série por série: [{"c": carga, "r": "repetições"}]
);
create index if not exists treino_ex on treino_exercicios (treino_id);
-- Questionário de saúde: só o aluno e o personal dele leem.
create table if not exists saude (
  aluno_id uuid primary key references alunos on delete cascade,
  respostas jsonb not null default '{}', alerta boolean not null default false,
  lesoes text not null default '' check (length(lesoes) <= 1000), remedios text not null default '' check (length(remedios) <= 1000),
  emergencia text not null default '' check (length(emergencia) <= 200), atualizado_em timestamptz not null default now()
);
-- Fica verdadeiro quando o aluno sem personal salva a tela que diz que o dono também vê
alter table saude add column if not exists dono_ve boolean not null default false;
-- Formulário de corpo e objetivo: base do cálculo de calorias e da sugestão de treino. Só o aluno e o personal dele leem.
create table if not exists formularios (
  aluno_id uuid primary key references alunos on delete cascade,
  sexo text not null check (sexo in ('m','f')), nascimento date not null check (nascimento > '1900-01-01'),
  altura numeric(3,2) not null check (altura between 1 and 2.4), peso numeric(5,1) not null check (peso between 25 and 350),
  objetivo text not null check (objetivo in ('massa','emagrecer','recomp','manter')), nivel text not null check (nivel in ('ini','med','av')),
  rotina text not null check (rotina in ('sentado','pe','pesado')), dias int not null check (dias between 2 and 6),
  foco text not null default 'nenhum' check (foco in ('nenhum','pernas','peito','costas','bracos','abdomen')),
  comida text not null default 'tudo' check (comida in ('tudo','ovolacto','vegano')), nao text[] not null default '{}' check (cardinality(nao) <= 10),
  cuidado boolean not null default false, atualizado_em timestamptz not null default now()
);
-- Evolução: peso anotado pelo próprio aluno. foto_path e alunos.autoriza_fotos ficaram sem uso.
create table if not exists evolucao (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null references alunos on delete cascade,
  data date not null default current_date, peso numeric(5,1) check (peso between 20 and 400), foto_path text,
  check (peso is not null or foto_path is not null)
);
create index if not exists evolucao_aluno on evolucao (aluno_id, data);
create table if not exists avaliacoes (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null references alunos on delete cascade,
  autor_id uuid references perfis on delete set null, data date not null default current_date,
  peso numeric(5,1), altura numeric(3,2), gordura numeric(4,1),
  cintura numeric(5,1), quadril numeric(5,1), braco numeric(5,1), coxa numeric(5,1),
  texto text not null default '', visivel boolean not null default true
);
create table if not exists metas (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null references alunos on delete cascade,
  titulo text not null check (length(trim(titulo)) between 1 and 120),
  tipo text not null default 'manual' check (tipo in ('treinos','manual')),
  alvo numeric(8,1) not null check (alvo > 0), atual numeric(8,1) not null default 0, unidade text not null default '',
  inicio date not null default current_date, prazo date
);
create table if not exists mensagens (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null references alunos on delete cascade,
  personal_id uuid not null references personais on delete cascade,
  remetente_id uuid not null references perfis on delete cascade,
  texto text not null check (length(trim(texto)) between 1 and 2000),
  lida boolean not null default false, criado_em timestamptz not null default now()
);
create index if not exists mensagens_conversa on mensagens (aluno_id, criado_em);
create table if not exists avisos (
  id uuid primary key default gen_random_uuid(),
  academia_id uuid not null references academias on delete cascade,
  personal_id uuid references personais on delete cascade, -- vazio = para todos
  autor_id uuid references perfis on delete set null,
  titulo text not null check (length(trim(titulo)) between 1 and 120), texto text not null default '',
  criado_em timestamptz not null default now()
);
create table if not exists notificacoes (
  id uuid primary key default gen_random_uuid(),
  perfil_id uuid not null references perfis on delete cascade,
  tipo text not null, titulo text not null, texto text not null default '', destino text not null default '',
  lida boolean not null default false, criado_em timestamptz not null default now()
);
create index if not exists notif_perfil on notificacoes (perfil_id, criado_em desc);
-- Celulares e computadores que recebem avisos com o aplicativo fechado. Só as funções mexem aqui.
create table if not exists aparelhos (
  id uuid primary key default gen_random_uuid(),
  perfil_id uuid not null references perfis on delete cascade,
  endereco text not null unique check (length(endereco) < 1200 and endereco ~ '^https://([a-z0-9-]+\.)*(push\.apple\.com|fcm\.googleapis\.com|jmt17\.google\.com|push\.services\.mozilla\.com|notify\.windows\.com)/'),
  p256dh text not null check (length(p256dh) between 80 and 100), auth text not null check (length(auth) between 16 and 40),
  criado_em timestamptz not null default now(), visto_em timestamptz not null default now()
);
create index if not exists aparelhos_perfil on aparelhos (perfil_id);
alter table aparelhos enable row level security; revoke all on aparelhos from anon, authenticated; grant all on aparelhos to service_role;
alter table alunos add column if not exists lembrete_hora smallint default 8 check (lembrete_hora between 0 and 23); -- vazio = sem lembrete de treino
-- Pedidos de entrada: quem cria conta sem estar cadastrado espera aqui até o dono aceitar
create table if not exists pedidos (
  id uuid primary key default gen_random_uuid(),
  academia_id uuid not null references academias on delete cascade,
  user_id uuid not null unique references auth.users on delete cascade,
  nome text not null check (length(trim(nome)) between 2 and 120), email text not null,
  telefone text not null check (length(telefone) between 8 and 30),
  recusado boolean not null default false, criado_em timestamptz not null default now()
);
create index if not exists pedidos_academia on pedidos (academia_id);
create table if not exists pagamentos (
  id uuid primary key default gen_random_uuid(),
  academia_id uuid not null references academias on delete cascade,
  aluno_id uuid references alunos on delete set null, nome text not null,
  mes date not null check (extract(day from mes) = 1), meses int not null default 1 check (meses in (1,3,6,12)),
  valor numeric(10,2) not null check (valor >= 0), data date not null default current_date, forma text not null default 'Pix',
  unique (aluno_id, mes)
);
create index if not exists pagamentos_academia on pagamentos (academia_id, data desc);
create table if not exists despesas (
  id uuid primary key default gen_random_uuid(),
  academia_id uuid not null references academias on delete cascade,
  descricao text not null check (length(trim(descricao)) between 1 and 120),
  valor numeric(10,2) not null check (valor > 0), data date not null default current_date
);

-- Configuração do sistema. Fechado: só existe a primeira academia, e ninguém de fora cria outra.
-- Para vender a outras academias: update app.config set novas_academias = true;
create table if not exists app.config (unico boolean primary key default true check (unico), novas_academias boolean not null default false);
insert into app.config default values on conflict do nothing;

-- Segurança: chaves, limite de senhas, aceite dos termos e registro do que foi feito. As funções estão na seção 8.
alter table perfis add column if not exists termos smallint not null default 0, add column if not exists termos_em timestamptz;
alter table saude add column if not exists cifrado bytea, add column if not exists consentiu_em timestamptz;
alter table formularios add column if not exists consentiu_em timestamptz;
create table if not exists app.tentativas (conta text not null, ip text not null, quando timestamptz not null default now());
create index if not exists tentativas_conta on app.tentativas (conta, quando); create index if not exists tentativas_ip on app.tentativas (ip, quando);
create table if not exists app.segredos (nome text primary key, valor text not null); -- só quando o banco não tem cofre (vault)
create table if not exists registros (
  id bigint generated always as identity primary key, academia_id uuid not null references academias on delete cascade,
  autor text not null default '', acao text not null, alvo text not null default '', criado_em timestamptz not null default now()
);
create index if not exists registros_academia on registros (academia_id, criado_em desc);
-- As duas chaves ficam no cofre do Supabase, fora das tabelas: uma cópia do banco sem o cofre não abre as respostas de saúde.
do $$ declare n text; begin
  foreach n in array array['rf_senha','rf_saude'] loop
    if to_regclass('vault.decrypted_secrets') is not null then
      execute 'select vault.create_secret($1, $2) where not exists (select 1 from vault.secrets where name = $2)' using replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), n;
    else insert into app.segredos values (n, replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')) on conflict do nothing; end if;
  end loop; end $$;
create or replace function app.poe_segredo(n text, v text) returns void language plpgsql security definer set search_path = public as $$
begin
  if v is null then return; end if;
  if to_regclass('vault.decrypted_secrets') is not null then execute 'select vault.create_secret($1, $2) where not exists (select 1 from vault.secrets where name = $2)' using v, n;
  else insert into app.segredos values (n, v) on conflict do nothing; end if;
end $$;
create or replace function app.segredo(n text) returns text language plpgsql stable security definer set search_path = public as $$
declare v text;
begin
  if to_regclass('vault.decrypted_secrets') is not null then execute 'select decrypted_secret from vault.decrypted_secrets where name = $1' into v using n;
  else select valor into v from app.segredos where nome = n; end if;
  if v is null then raise exception 'Falta a chave % no cofre.', n; end if;
  return v;
end $$;
create or replace function app.resumo(t text) returns text language sql stable security definer set search_path = public as
$$ select encode(sha256(convert_to(k || encode(sha256(convert_to(k || t, 'utf8')), 'hex'), 'utf8')), 'hex') from app.segredo('rf_senha') k $$;
create or replace function app.registra(a uuid, p_acao text, p_alvo text) returns void language plpgsql security definer set search_path = public as $$
begin
  if a is null or not exists (select 1 from academias where id = a) then return; end if;
  delete from registros where criado_em < now() - interval '1 year';
  insert into registros (academia_id, autor, acao, alvo) values (a, coalesce((select nome from perfis where user_id = auth.uid()), ''), p_acao, left(coalesce(p_alvo, ''), 200));
end $$;

-- Tabela ou função nova nasce fechada: só abre o que este arquivo manda abrir
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from anon, authenticated;
alter default privileges revoke execute on functions from public;

-- 2. QUEM SOU EU -----------------------------------------------------------
-- Conta desativada, ou ainda com a senha provisória, não encontra perfil nenhum: fica sem acesso a nada.
-- Quem ligou a verificação em duas etapas só passa com a sessão que já digitou o código (aal2).
create or replace function app.dois() returns boolean language sql stable security definer set search_path = public as
$$ select coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb->>'aal', 'aal1') = 'aal2' or not exists (select 1 from auth.mfa_factors where user_id = auth.uid() and status::text = 'verified') $$;
create or replace function app.eu() returns perfis language sql stable security definer set search_path = public as
$$ select p from perfis p where p.user_id = auth.uid() and p.ativo and p.senha_ate is null and app.dois() $$;
create or replace function app.id() returns uuid language sql stable security definer set search_path = public as
$$ select id from perfis where user_id = auth.uid() and ativo and senha_ate is null and app.dois() $$;
create or replace function app.academia() returns uuid language sql stable security definer set search_path = public as
$$ select academia_id from perfis where user_id = auth.uid() and ativo and senha_ate is null and app.dois() $$;
create or replace function app.papel() returns text language sql stable security definer set search_path = public as
$$ select papel from perfis where user_id = auth.uid() and ativo and senha_ate is null and app.dois() $$;
create or replace function app.esperando() returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from pedidos where user_id = auth.uid() and not recusado) $$;
-- Dono da mesma academia ou o personal responsável.
create or replace function app.cuida(a uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from alunos x join perfis p on p.id = x.id
   where x.id = a and p.academia_id = app.academia() and (app.papel() = 'dono' or (app.papel() = 'personal' and x.personal_id = app.id()))) $$;
create or replace function app.ve(a uuid) returns boolean language sql stable security definer set search_path = public as
$$ select a = app.id() or app.cuida(a) $$;
-- As regras usam estas listas (calculadas uma vez por consulta) para continuar rápidas com a academia cheia
create or replace function app.meus() returns setof uuid language sql stable security definer set search_path = public as
$$ select x.id from alunos x join perfis p on p.id = x.id where p.academia_id = app.academia() and (app.papel() = 'dono' or (app.papel() = 'personal' and x.personal_id = app.id())) $$;
create or replace function app.vejo() returns setof uuid language sql stable security definer set search_path = public as
$$ select app.id() union all select app.meus() $$;
create or replace function app.meu_personal() returns uuid language sql stable security definer set search_path = public as
$$ select personal_id from alunos where id = app.id() $$;
create or replace function app.pode(o text) returns boolean language sql stable security definer set search_path = public as
$$ select app.papel() = 'dono' or exists (select 1 from personais where id = app.id() and case o when 'cadastrar' then pode_cadastrar else pode_avisar end) $$;
create or replace function app.fotos_liberadas(a uuid) returns boolean language sql stable security definer set search_path = public as
$$ select a = app.id() or exists (select 1 from alunos where id = a and autoriza_fotos and personal_id = app.id()) $$;

-- 3. PERMISSÕES (RLS) --------------------------------------------------------
do $$ declare t text; r record; begin
  for r in select policyname, tablename from pg_policies where schemaname = 'public' and policyname like 'rf_%' loop
    execute format('drop policy %I on %I', r.policyname, r.tablename); end loop;
  foreach t in array array['academias','perfis','personais','alunos','observacoes','acompanhamentos','exercicios','videos','fichas','ficha_exercicios','modelos','pedidos',
    'treinos','treino_exercicios','saude','formularios','evolucao','avaliacoes','metas','mensagens','avisos','notificacoes','pagamentos','despesas'] loop
    execute format('alter table %I enable row level security', t);
    execute format('revoke all on %I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on %I to authenticated', t);
    execute format('grant all on %I to service_role', t);
  end loop; end $$;

create policy rf_ver on academias for select to authenticated using (id = (select app.academia()));
create policy rf_mudar on academias for update to authenticated using (id = (select app.academia()) and (select app.papel()) = 'dono');

create policy rf_ver on perfis for select to authenticated using (
  id = (select app.id()) or (academia_id = (select app.academia()) and ((select app.papel()) = 'dono' or id in (select app.meus())))); -- o aluno recebe só nome e telefone do personal, por entrar()
create policy rf_mudar on perfis for update to authenticated using (
  id = (select app.id()) or (academia_id = (select app.academia()) and ((select app.papel()) = 'dono' or id in (select app.meus()))));
revoke insert, delete on perfis, personais, alunos, academias from authenticated; -- só pelas funções da seção 5

create policy rf_ver on personais for select to authenticated using (exists (select 1 from perfis p where p.id = personais.id));
create policy rf_mudar on personais for update to authenticated using ((select app.papel()) = 'dono' and exists (select 1 from perfis p where p.id = personais.id));
create policy rf_ver on alunos for select to authenticated using (id in (select app.vejo()));
create policy rf_mudar on alunos for update to authenticated using (id in (select app.vejo()));

create policy rf_tudo on observacoes for all to authenticated using (aluno_id in (select app.meus())) with check (aluno_id in (select app.meus()) and autor_id = (select app.id()));
create policy rf_ver on acompanhamentos for select to authenticated using (aluno_id in (select app.vejo()));
create policy rf_tudo on acompanhamentos for all to authenticated using (aluno_id in (select app.meus()));

create policy rf_ver on exercicios for select to authenticated using (((select app.id()) is not null and (academia_id is null or academia_id = (select app.academia())))
  or (academia_id is null and (select app.esperando()))); -- quem espera a resposta já vê os vídeos
revoke insert, update, delete on pedidos from authenticated; -- só pelas funções enviar_pedido e responder_pedido
create policy rf_ver on pedidos for select to authenticated using (user_id = (select auth.uid()) or (academia_id = (select app.academia()) and (select app.papel()) = 'dono'));
create policy rf_criar on exercicios for insert to authenticated with check (academia_id = (select app.academia()) and (select app.papel()) in ('dono','personal'));
create policy rf_mudar on exercicios for update to authenticated using (academia_id = (select app.academia()) and (select app.papel()) in ('dono','personal'));
create policy rf_ver on videos for select to authenticated using (academia_id = (select app.academia()));
revoke insert, update, delete on videos from authenticated;

create policy rf_ver on modelos for select to authenticated using (academia_id = (select app.academia()) and (select app.papel()) in ('dono','personal'));
create policy rf_criar on modelos for insert to authenticated with check (academia_id = (select app.academia()) and (select app.papel()) in ('dono','personal') and autor_id = (select app.id()));
create policy rf_mudar on modelos for update to authenticated using (academia_id = (select app.academia()) and ((select app.papel()) = 'dono' or ((select app.papel()) = 'personal' and autor_id = (select app.id()))));
create policy rf_apagar on modelos for delete to authenticated using (academia_id = (select app.academia()) and ((select app.papel()) = 'dono' or ((select app.papel()) = 'personal' and autor_id = (select app.id()))));
create policy rf_ver on fichas for select to authenticated using (aluno_id in (select app.vejo()));
create policy rf_tudo on fichas for all to authenticated using (aluno_id in (select app.meus()));
create policy rf_ver on ficha_exercicios for select to authenticated using (ficha_id in (select id from fichas));
create policy rf_tudo on ficha_exercicios for all to authenticated using (exists (select 1 from fichas f where f.id = ficha_id and f.aluno_id in (select app.meus())))
  with check (exists (select 1 from fichas f where f.id = ficha_id and f.aluno_id in (select app.meus())) and exists (select 1 from exercicios e where e.id = exercicio_id));

create policy rf_ver on treinos for select to authenticated using (aluno_id in (select app.vejo()));
create policy rf_criar on treinos for insert to authenticated with check (aluno_id = (select app.id()));
create policy rf_apagar on treinos for delete to authenticated using (aluno_id = (select app.id()));
create policy rf_ver on treino_exercicios for select to authenticated using (treino_id in (select id from treinos));
create policy rf_criar on treino_exercicios for insert to authenticated with check (exists (select 1 from treinos t where t.id = treino_id and t.aluno_id = (select app.id())));

create policy rf_meu on saude for all to authenticated using (aluno_id = (select app.id()));
create policy rf_ver on saude for select to authenticated using (exists (select 1 from alunos a where a.id = aluno_id and (a.personal_id = (select app.id()) or (dono_ve and a.personal_id is null and (select app.papel()) = 'dono' and a.id in (select app.meus())))));

-- Sem personal definido, quem cuida do aluno é o dono, então ele pode ler
create policy rf_meu on formularios for all to authenticated using (aluno_id = (select app.id()));
create policy rf_ver on formularios for select to authenticated using (exists (select 1 from alunos a where a.id = aluno_id and (a.personal_id = (select app.id()) or (a.personal_id is null and (select app.papel()) = 'dono' and a.id in (select app.meus())))));

create policy rf_meu on evolucao for all to authenticated using (aluno_id = (select app.id()));
create policy rf_ver on evolucao for select to authenticated using (aluno_id in (select app.meus()) and (foto_path is null or app.fotos_liberadas(aluno_id)));
create policy rf_ver on avaliacoes for select to authenticated using (aluno_id in (select app.meus()) or (aluno_id = (select app.id()) and visivel));
create policy rf_tudo on avaliacoes for all to authenticated using (aluno_id in (select app.meus())) with check (aluno_id in (select app.meus()) and autor_id = (select app.id()));
create policy rf_ver on metas for select to authenticated using (aluno_id in (select app.vejo()));
create policy rf_tudo on metas for all to authenticated using (aluno_id in (select app.meus()));

-- A conversa é só do aluno e do personal dele. O dono não lê.
create policy rf_ver on mensagens for select to authenticated using (aluno_id = (select app.id()) or personal_id = (select app.id()));
create policy rf_criar on mensagens for insert to authenticated with check (remetente_id = (select app.id()) and not lida and
  ((aluno_id = (select app.id()) and personal_id = (select app.meu_personal())) or (personal_id = (select app.id()) and aluno_id in (select app.meus()))));
create policy rf_lida on mensagens for update to authenticated using ((aluno_id = (select app.id()) or personal_id = (select app.id())) and remetente_id <> (select app.id()));
revoke update, delete on mensagens from authenticated; grant update (lida) on mensagens to authenticated;

create policy rf_ver on avisos for select to authenticated using (academia_id = (select app.academia()) and
  (personal_id is null or (select app.papel()) = 'dono' or personal_id in ((select app.id()), (select app.meu_personal()))));
create policy rf_criar on avisos for insert to authenticated with check (academia_id = (select app.academia()) and autor_id = (select app.id()) and
  (((select app.papel()) = 'dono' and personal_id is null) or ((select app.papel()) = 'personal' and personal_id = (select app.id()) and (select app.pode('avisar')))));
create policy rf_apagar on avisos for delete to authenticated using (academia_id = (select app.academia()) and ((select app.papel()) = 'dono' or autor_id = (select app.id())));

create policy rf_ver on notificacoes for select to authenticated using (perfil_id = (select app.id()));
create policy rf_lida on notificacoes for update to authenticated using (perfil_id = (select app.id()));
create policy rf_apagar on notificacoes for delete to authenticated using (perfil_id = (select app.id()));
revoke insert, update on notificacoes from authenticated; grant update (lida) on notificacoes to authenticated;

create policy rf_dono on pagamentos for all to authenticated using (academia_id = (select app.academia()) and (select app.papel()) = 'dono')
  with check (academia_id = (select app.academia()) and (select app.papel()) = 'dono' and aluno_id in (select app.meus()));
create policy rf_meu on pagamentos for select to authenticated using (aluno_id = (select app.id()));
create policy rf_dono on despesas for all to authenticated using (academia_id = (select app.academia()) and (select app.papel()) = 'dono');

-- 4. TRAVAS E AVISOS AUTOMÁTICOS ---------------------------------------------
create or replace function app.trava_perfil() returns trigger language plpgsql set search_path = public set timezone = 'America/Sao_Paulo' as $$
begin
  if current_user <> 'authenticated' then return new; end if;
  if (new.id, new.academia_id, new.papel, new.criado_em) is distinct from (old.id, old.academia_id, old.papel, old.criado_em)
     or (new.user_id, new.usuario, new.senha_ate, new.termos) is distinct from (old.user_id, old.usuario, old.senha_ate, old.termos) then raise exception 'Este campo não pode ser alterado.'; end if;
  if new.email <> old.email and (old.user_id is not null or old.usuario is not null or app.papel() = 'aluno') then
    raise exception 'O e-mail não muda depois do primeiro acesso.'; end if;
  if new.ativo <> old.ativo then
    if app.papel() <> 'dono' then raise exception 'Só o dono ativa ou desativa contas.'; end if;
    if old.id = app.id() then raise exception 'Você não pode desativar a própria conta.'; end if;
    new.desativado_em := case when new.ativo then null else now() end;
    if new.ativo then update alunos set cobrar_desde = date_trunc('month', current_date)::date where id = new.id; end if;
  else new.desativado_em := old.desativado_em; end if;
  if new.foto_path is distinct from old.foto_path and old.id <> app.id() then raise exception 'Só a própria pessoa troca a foto.'; end if;
  return new;
end $$;
create or replace trigger trava before update on perfis for each row execute function app.trava_perfil();

create or replace function app.trava_aluno() returns trigger language plpgsql set search_path = public as $$
begin
  if new.personal_id is not null and (tg_op = 'INSERT' or new.personal_id is distinct from old.personal_id) and not exists (select 1 from perfis a join perfis b on a.academia_id = b.academia_id where a.id = new.id and b.id = new.personal_id) then
    raise exception 'Este personal não é da academia.'; end if;
  if current_user <> 'authenticated' then return new; end if;
  if new.autoriza_fotos <> old.autoriza_fotos and old.id <> app.id() then raise exception 'Só o aluno autoriza as próprias fotos.'; end if;
  if app.papel() = 'aluno' and (new.id, new.personal_id, new.objetivo, new.entrou_em) is distinct from (old.id, old.personal_id, old.objetivo, old.entrou_em) then
    raise exception 'Fale com a academia para mudar este dado.'; end if;
  if app.papel() <> 'dono' and (new.id, new.personal_id, new.plano, new.valor, new.dia_vencimento, new.biometria, new.cobrar_desde) is distinct from
     (old.id, old.personal_id, old.plano, old.valor, old.dia_vencimento, old.biometria, old.cobrar_desde) then
    raise exception 'Só o dono muda plano, valor e personal.'; end if;
  return new;
end $$;
create or replace trigger trava before insert or update on alunos for each row execute function app.trava_aluno();

create or replace function app.trava_academia() returns trigger language plpgsql set search_path = public as $$
begin if new.id <> old.id then raise exception 'Este campo não pode ser alterado.'; end if; return new; end $$;
create or replace trigger trava before update on academias for each row execute function app.trava_academia();

create or replace function app.trava_pagamento() returns trigger language plpgsql set search_path = public as $$
begin
  if new.aluno_id is not null and exists (select 1 from pagamentos p where p.aluno_id = new.aluno_id and p.id <> new.id
     and p.mes < new.mes + make_interval(months => new.meses) and new.mes < p.mes + make_interval(months => p.meses)) then
    raise exception 'Já existe pagamento nesse período.'; end if;
  return new;
end $$;
create or replace trigger trava before insert on pagamentos for each row execute function app.trava_pagamento();

create or replace function app.avisa_ficha() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.ativa then insert into notificacoes (perfil_id, tipo, titulo, texto, destino) values (new.aluno_id, 'ficha',
    case when tg_op = 'INSERT' then 'Novo treino disponível' else 'Sua ficha mudou' end, new.nome, 'treino'); end if;
  return null;
end $$;
create or replace trigger avisa after insert or update of atualizado_em on fichas for each row execute function app.avisa_ficha();
create or replace function app.avisa_formulario() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into notificacoes (perfil_id, tipo, titulo, texto, destino)
    select d.id, 'formulario', p.nome || case when tg_op = 'INSERT' then ' respondeu o formulário' else ' mudou o formulário' end, 'Veja a sugestão de treino e ajuste do seu jeito.', 'aluno/' || a.id
    from alunos a join perfis p on p.id = a.id join perfis d on d.academia_id = p.academia_id and d.ativo and (d.id = a.personal_id or (a.personal_id is null and d.papel = 'dono'))
    where a.id = new.aluno_id and not exists (select 1 from notificacoes n where n.perfil_id = d.id and n.tipo = 'formulario' and n.destino = 'aluno/' || a.id and not n.lida);
  return null;
end $$;
create or replace trigger avisa after insert or update on formularios for each row execute function app.avisa_formulario();
create or replace function app.avisa_mensagem() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into notificacoes (perfil_id, tipo, titulo, texto, destino)
    select case when new.remetente_id = new.aluno_id then new.personal_id else new.aluno_id end, 'mensagem', 'Mensagem de ' || nome, left(new.texto, 120),
      'mensagens' || case when new.remetente_id = new.aluno_id then ':' || new.aluno_id else '' end from perfis where id = new.remetente_id;
  return null;
end $$;
create or replace trigger avisa after insert on mensagens for each row execute function app.avisa_mensagem();
create or replace function app.avisa_treino() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.comentario <> '' or new.esforco = 5 then
    insert into notificacoes (perfil_id, tipo, titulo, texto, destino)
      select a.personal_id, 'retorno', p.nome || ' comentou o treino', left(case when new.esforco = 5 then 'Achou pesado demais. ' else '' end || new.comentario, 120), 'aluno/' || new.aluno_id
      from alunos a join perfis p on p.id = a.id where a.id = new.aluno_id and a.personal_id is not null; end if;
  return null;
end $$;
create or replace trigger avisa after insert on treinos for each row execute function app.avisa_treino();
create or replace function app.avisa_aviso() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into notificacoes (perfil_id, tipo, titulo, texto, destino)
    select p.id, 'aviso', new.titulo, left(new.texto, 120), 'avisos' from perfis p left join alunos a on a.id = p.id
    where p.academia_id = new.academia_id and p.ativo and p.id is distinct from new.autor_id and p.papel <> 'dono' and (new.personal_id is null or a.personal_id = new.personal_id);
  return null;
end $$;
create or replace trigger avisa after insert on avisos for each row execute function app.avisa_aviso();

-- Dono e personal recebem um aviso quando a conta deles é aberta em outro lugar. A primeira entrada não avisa.
create table if not exists app.entradas (sessao text primary key, perfil_id uuid not null references perfis on delete cascade, quando timestamptz not null default now());
create index if not exists entradas_perfil on app.entradas (perfil_id);
create or replace function app.entrada(p perfis) returns void language plpgsql security definer set search_path = public as $$
declare s text := nullif(current_setting('request.jwt.claims', true), '')::jsonb->>'session_id'; a text := coalesce(nullif(current_setting('request.headers', true), '')::json->>'user-agent', ''); ja boolean;
begin
  if s is null or p.papel = 'aluno' or exists (select 1 from app.entradas where sessao = s) then return; end if;
  select exists (select 1 from app.entradas where perfil_id = p.id) into ja;
  insert into app.entradas (sessao, perfil_id) values (s, p.id) on conflict do nothing;
  if ja then insert into notificacoes (perfil_id, tipo, titulo, texto, destino) values (p.id, 'seguranca', 'Sua conta foi aberta',
    case when a ~ 'iPhone|iPad' then 'Em um iPhone' when a ~ 'Android' then 'Em um celular Android' when a ~ 'Windows' then 'Em um computador Windows' when a ~ 'Macintosh' then 'Em um Mac' else 'Em outro aparelho' end
    || ', às ' || to_char(now() at time zone 'America/Sao_Paulo', 'HH24:MI') || '. Se não foi você, troque a senha em Perfil, Segurança.', 'perfil'); end if;
end $$;

-- 5. AÇÕES -------------------------------------------------------------------
-- Primeiro login: liga a conta ao cadastro que tem o mesmo e-mail, já confirmado.
create or replace function entrar() returns jsonb language plpgsql security definer set search_path = public as $$
declare u record; p perfis;
begin
  if not app.dois() then return jsonb_build_object('codigo', true); end if;
  delete from app.tentativas where conta = (select app.resumo('conta:' || lower(email)) from auth.users where id = auth.uid()); -- entrou: zera a conta de senhas erradas
  select * into p from perfis where user_id = auth.uid();
  if p.id is null then
    select lower(email) email, email_confirmed_at into u from auth.users where id = auth.uid();
    if u.email_confirmed_at is not null then
      update perfis set user_id = auth.uid() where email = u.email and user_id is null and ativo returning * into p;
    end if;
  end if;
  if p.id is null then return null; end if;
  if not p.ativo then return jsonb_build_object('inativo', true); end if;
  if p.senha_ate is not null then return jsonb_build_object('provisoria', true, 'vencida', p.senha_ate < now(), 'nome', p.nome, 'usuario', p.usuario); end if;
  perform app.entrada(p);
  return to_jsonb(p) || jsonb_build_object('academia', (select to_jsonb(a) from academias a where a.id = p.academia_id),
    'personal', (select to_jsonb(x) from personais x where x.id = p.id), 'aluno', (select to_jsonb(x) from alunos x where x.id = p.id),
    'meu_personal', (select jsonb_build_object('id', y.id, 'nome', y.nome, 'telefone', y.telefone) from alunos x join perfis y on y.id = x.personal_id where x.id = p.id));
end $$;

create or replace function criar_academia(p_academia text, p_nome text) returns void language plpgsql security definer set search_path = public as $$
declare a uuid; e text;
begin
  select lower(email) into e from auth.users where id = auth.uid() and email_confirmed_at is not null;
  if e is null then raise exception 'Confirme seu e-mail primeiro.'; end if;
  if exists (select 1 from perfis where user_id = auth.uid() or email = e) then raise exception 'Este e-mail já tem cadastro.'; end if;
  lock table academias in share row exclusive mode;
  if exists (select 1 from academias) and not (select novas_academias from app.config) then raise exception 'O cadastro de novas academias está fechado. Peça para a sua academia cadastrar este e-mail.'; end if;
  insert into academias (nome) values (trim(p_academia)) returning id into a;
  insert into perfis (academia_id, user_id, papel, nome, email) values (a, auth.uid(), 'dono', trim(p_nome), e);
end $$;

create or replace function app.usuario_livre(u text, de uuid) returns void language plpgsql stable set search_path = public as $$
begin
  if u is null or u !~ '^[a-z0-9]+([._-][a-z0-9]+)*$' or length(u) not between 3 and 40 then raise exception 'No usuário, use só letras sem acento, números e ponto. Exemplo: ana.silva'; end if;
  if exists (select 1 from perfis where usuario = u and id is distinct from de) then raise exception 'Já existe alguém com o usuário %. Escolha outro.', u; end if;
end $$;
create or replace function cadastrar(p jsonb) returns uuid language plpgsql security definer set search_path = public set timezone = 'America/Sao_Paulo' as $$
declare n uuid; dono boolean := app.papel() = 'dono'; pp text := p->>'papel'; u text := nullif(lower(trim(p->>'usuario')), ''); e text := nullif(lower(trim(p->>'email')), '');
begin
  if app.id() is null or pp is null or pp not in ('aluno','personal','dono') or not (dono or (pp = 'aluno' and app.papel() = 'personal' and app.pode('cadastrar'))) then
    raise exception 'Você não tem permissão para cadastrar.'; end if;
  if e is not null then u := null; elsif pp = 'aluno' or u is null then raise exception 'Escreva o e-mail.'; else perform app.usuario_livre(u, null); e := u || '@usuario.invalid'; end if;
  if exists (select 1 from perfis where email = e) then raise exception 'Este e-mail já tem cadastro.'; end if;
  insert into perfis (academia_id, papel, nome, email, usuario, telefone, endereco)
    values (app.academia(), pp, trim(p->>'nome'), e, u, coalesce(p->>'telefone',''), coalesce(p->>'endereco','')) returning id into n;
  if pp = 'dono' then return n; end if;
  if pp = 'personal' then
    insert into personais (id, cref, especialidade, pode_cadastrar, pode_avisar) values (n, coalesce(p->>'cref',''), coalesce(p->>'especialidade',''),
      coalesce((p->>'pode_cadastrar')::boolean, true), coalesce((p->>'pode_avisar')::boolean, true));
  else
    insert into alunos (id, personal_id, objetivo, nascimento, entrou_em, plano, valor, dia_vencimento, biometria)
      values (n, case when dono then nullif(p->>'personal_id','')::uuid else app.id() end, coalesce(p->>'objetivo',''), nullif(p->>'nascimento','')::date, coalesce(nullif(p->>'entrou_em','')::date, current_date),
      case when dono then coalesce(p->>'plano','Mensal') else 'Mensal' end, case when dono then coalesce((p->>'valor')::numeric, 0) else 0 end,
      case when dono then coalesce((p->>'dia_vencimento')::int, 5) else 5 end, dono and coalesce((p->>'biometria')::boolean, false));
  end if;
  return n;
end $$;

-- Acesso com usuário e senha provisória, para dono e personal. A função "acesso" (supabase/functions/acesso) cria a conta:
-- primeiro pergunta ao banco, com a identidade de quem pediu, se pode; depois avisa que ligou.
create or replace function preparar_acesso(p_id uuid, p_usuario text) returns jsonb language plpgsql security definer set search_path = public as $$
declare p perfis; u text := lower(trim(p_usuario));
begin
  if app.papel() is distinct from 'dono' then raise exception 'Só o dono cria acesso com usuário e senha.'; end if;
  select * into p from perfis where id = p_id and academia_id = app.academia() and papel <> 'aluno';
  if p.id is null then raise exception 'Só dá para criar este acesso para dono ou personal.'; end if;
  if p.id = app.id() then raise exception 'A sua própria senha você troca no Perfil.'; end if;
  if not p.ativo then raise exception 'Reative a conta primeiro.'; end if;
  if p.user_id is not null and p.usuario is null then raise exception 'Esta pessoa já entra com o e-mail dela. Se esqueceu a senha, ela mesma cria outra em Esqueci a senha.'; end if;
  if p.user_id is not null then u := p.usuario; end if; -- quem já entrou com um usuário fica com ele e só ganha outra senha
  perform app.usuario_livre(u, p.id);
  perform app.registra(p.academia_id, 'Criou uma senha provisória', p.nome);
  return jsonb_build_object('usuario', u, 'email', u || '@usuario.invalid', 'conta', coalesce(p.user_id, (select id from auth.users where email = u || '@usuario.invalid')));
end $$;
create or replace function ligar_acesso(p_id uuid, p_usuario text, p_conta uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  update perfis set user_id = p_conta, usuario = p_usuario, email = p_usuario || '@usuario.invalid', senha_ate = now() + interval '7 days' where id = p_id and papel <> 'aluno';
  if not found then raise exception 'Cadastro não encontrado.'; end if;
end $$;
-- A pessoa troca a provisória pela senha dela
create or replace function conta_provisoria() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare p perfis;
begin
  select * into p from perfis where user_id = auth.uid() and ativo and senha_ate is not null;
  if p.id is null then raise exception 'Esta conta não está com senha provisória.'; end if;
  if p.senha_ate < now() then raise exception 'A senha provisória venceu. Peça outra para a academia.'; end if;
  return jsonb_build_object('conta', p.user_id, 'email', p.email);
end $$;
create or replace function senha_propria(p_conta uuid) returns void language sql security definer set search_path = public as $$ update perfis set senha_ate = null where user_id = p_conta $$;
-- A pessoa troca o usuário pelo Gmail: pega um código com a conta antiga, entra com o Google e entrega o código com a conta nova
create table if not exists app.trocas (perfil_id uuid primary key references perfis on delete cascade, codigo text not null unique, ate timestamptz not null);
create or replace function pedir_troca() returns uuid language plpgsql security definer set search_path = public as $$
declare p perfis; c uuid := gen_random_uuid();
begin
  select * into p from perfis where user_id = auth.uid() and ativo and app.dois();
  if p.usuario is null then raise exception 'Sua conta já entra com o e-mail.'; end if;
  if p.senha_ate < now() then raise exception 'A senha provisória venceu. Peça outra para a academia.'; end if;
  insert into app.trocas values (p.id, encode(sha256(convert_to(c::text, 'utf8')), 'hex'), now() + interval '20 minutes') on conflict (perfil_id) do update set codigo = excluded.codigo, ate = excluded.ate;
  return c;
end $$;
create or replace function concluir_troca(p_codigo uuid) returns void language plpgsql security definer set search_path = public as $$
declare t app.trocas; p perfis; u record;
begin
  delete from app.trocas where codigo = encode(sha256(convert_to(p_codigo::text, 'utf8')), 'hex') returning * into t;
  if t.perfil_id is null or t.ate < now() then raise exception 'O tempo para colocar o Gmail acabou. Entre com o seu usuário e tente de novo.'; end if;
  select id, lower(email) email, email_confirmed_at into u from auth.users where id = auth.uid();
  if u.email_confirmed_at is null then raise exception 'Este e-mail ainda não foi confirmado.'; end if;
  select * into p from perfis where id = t.perfil_id and ativo and usuario is not null for update;
  if p.id is null then raise exception 'Cadastro não encontrado.'; end if;
  if exists (select 1 from perfis where user_id = u.id or email = u.email) then raise exception 'O e-mail % já é de outro cadastro da academia. Entre com o seu usuário e escolha outro.', u.email; end if;
  delete from pedidos where user_id = u.id;
  update perfis set user_id = u.id, email = u.email, usuario = null, senha_ate = null where id = p.id;
  delete from auth.users where id = p.user_id;
end $$;

-- Pedido de entrada: a pessoa manda nome e telefone, o dono aceita ou recusa
create or replace function enviar_pedido(p_nome text, p_telefone text) returns void language plpgsql security definer set search_path = public as $$
declare e text; a uuid; j pedidos;
begin
  select lower(email) into e from auth.users where id = auth.uid() and email_confirmed_at is not null;
  if e is null then raise exception 'Confirme seu e-mail primeiro.'; end if;
  if exists (select 1 from perfis where user_id = auth.uid() or email = e) then raise exception 'Este e-mail já tem cadastro. Fale com a academia.'; end if;
  if length(trim(coalesce(p_nome,''))) not between 2 and 120 then raise exception 'Escreva seu nome completo.'; end if;
  if length(regexp_replace(coalesce(p_telefone,''), '\D', '', 'g')) not between 10 and 15 or length(trim(p_telefone)) > 30 then raise exception 'Escreva o telefone com DDD.'; end if;
  if (select count(*) from academias) <> 1 then raise exception 'Peça para a sua academia cadastrar este e-mail.'; end if;
  select id into a from academias;
  if (select count(*) from pedidos where criado_em > now() - interval '1 hour') >= 30 then raise exception 'Muitos pedidos agora. Tente de novo mais tarde.'; end if;
  select * into j from pedidos where user_id = auth.uid();
  if j.recusado then raise exception 'A academia não aceitou este pedido. Fale com a recepção.'; end if;
  if j.id is not null then update pedidos set nome = trim(p_nome), telefone = trim(p_telefone) where id = j.id; return; end if;
  insert into pedidos (academia_id, user_id, nome, email, telefone) values (a, auth.uid(), trim(p_nome), e, trim(p_telefone));
  insert into notificacoes (perfil_id, tipo, titulo, texto) select id, 'pedido', 'Pedido de entrada', trim(p_nome) || ', ' || trim(p_telefone) from perfis where academia_id = a and papel = 'dono' and ativo;
end $$;
create or replace function responder_pedido(p_id uuid, p_aceita boolean, p jsonb default '{}') returns uuid language plpgsql security definer set search_path = public as $$
declare j pedidos; n uuid;
begin
  if app.papel() is distinct from 'dono' then raise exception 'Só o dono responde aos pedidos.'; end if;
  select * into j from pedidos where id = p_id and academia_id = app.academia() for update;
  if j.id is null then raise exception 'Este pedido já foi respondido.'; end if;
  if not coalesce(p_aceita, false) then update pedidos set recusado = true where id = j.id; return null; end if;
  n := cadastrar(coalesce(p, '{}') || jsonb_build_object('papel', 'aluno', 'nome', j.nome, 'email', j.email, 'telefone', j.telefone));
  update perfis set user_id = j.user_id where id = n;
  return n;
end $$;
-- Cadastrou a pessoa por qualquer caminho: o pedido dela sai da fila
create or replace function app.limpa_pedido() returns trigger language plpgsql security definer set search_path = public as $$
begin delete from pedidos where email = new.email; return new; end $$;
create or replace trigger limpa_pedido after insert on perfis for each row execute function app.limpa_pedido();

-- Exclusão definitiva: só conta desativada e depois do prazo de retenção da academia.
create or replace function excluir_usuario(p_id uuid) returns void language plpgsql security definer set search_path = public set timezone = 'America/Sao_Paulo' as $$
declare p perfis; d int; quando date;
begin
  select * into p from perfis where id = p_id and academia_id = app.academia() and app.papel() = 'dono' and papel <> 'dono';
  if p.id is null then raise exception 'Você não pode excluir este cadastro.'; end if;
  if p.ativo then raise exception 'Desative a conta antes de excluir.'; end if;
  select retencao_dias into d from academias where id = p.academia_id;
  if p.desativado_em + make_interval(days => d) > now() then
    quando := (p.desativado_em + make_interval(days => d))::date;
    raise exception 'Pela regra de retenção, este cadastro só pode ser excluído a partir de %.', to_char(quando, 'DD/MM/YYYY'); end if;
  delete from perfis where id = p.id;
  if p.user_id is not null then delete from auth.users where id = p.user_id; end if;
end $$;

-- A própria pessoa exclui a conta pelo aplicativo (exigência das lojas). Pagamentos ficam no financeiro só com o nome.
create or replace function excluir_minha_conta() returns void language plpgsql security definer set search_path = public as $$
declare p perfis;
begin
  if auth.uid() is null then raise exception 'Entre na conta primeiro.'; end if;
  select * into p from perfis where user_id = auth.uid();
  if not app.dois() then raise exception 'Digite o código da verificação em duas etapas primeiro.'; end if;
  if p.papel = 'dono' then raise exception 'A conta do dono guarda a academia inteira e não pode ser excluída por aqui.'; end if;
  delete from perfis where id = p.id;
  delete from auth.users where id = auth.uid();
end $$;

create or replace function salvar_ficha(p jsonb) returns uuid language plpgsql security invoker set search_path = public as $$
declare f uuid := nullif(p->>'id','')::uuid; d int[] := array(select x::int from jsonb_array_elements_text(coalesce(p->'dias','[]')) x);
begin
  if jsonb_array_length(coalesce(p->'exercicios','[]')) = 0 then raise exception 'Adicione pelo menos um exercício.'; end if;
  if f is null then
    insert into fichas (aluno_id, autor_id, nome, grupos, dias, inicio, revisao, observacoes) values ((p->>'aluno_id')::uuid, app.id(), trim(p->>'nome'), coalesce(p->>'grupos',''), d,
      (p->>'inicio')::date, nullif(p->>'revisao','')::date, coalesce(p->>'observacoes','')) returning id into f;
  else
    update fichas set nome = trim(p->>'nome'), grupos = coalesce(p->>'grupos',''), dias = d, inicio = (p->>'inicio')::date, revisao = nullif(p->>'revisao','')::date,
      observacoes = coalesce(p->>'observacoes',''), atualizado_em = clock_timestamp() where id = f;
    if not found then raise exception 'Ficha não encontrada.'; end if;
    delete from ficha_exercicios where ficha_id = f;
  end if;
  insert into ficha_exercicios (ficha_id, exercicio_id, ordem, series, repeticoes, descanso, carga, observacao, extra)
    select f, (x->>'exercicio_id')::uuid, o, (x->>'series')::int, coalesce(x->>'repeticoes',''), (x->>'descanso')::int, nullif(x->>'carga','')::numeric, coalesce(x->>'observacao',''), coalesce(x->'extra', '{}')
    from jsonb_array_elements(p->'exercicios') with ordinality t(x, o);
  return f;
end $$;

create or replace function finalizar_treino(p jsonb) returns uuid language plpgsql security invoker set search_path = public as $$
declare t uuid; ini timestamptz := least((p->>'iniciado_em')::timestamptz, now());
begin
  select id into t from treinos where aluno_id = app.id() and ficha_id = (p->>'ficha_id')::uuid and iniciado_em = ini;
  if t is not null then return t; end if;
  if jsonb_array_length(coalesce(p->'itens','[]')) = 0 then raise exception 'Conclua pelo menos um exercício.'; end if;
  insert into treinos (aluno_id, ficha_id, ficha_nome, data, iniciado_em, finalizado_em, esforco, comentario)
    select app.id(), f.id, f.nome, (p->>'data')::date, ini, greatest(ini, least(coalesce((p->>'finalizado_em')::timestamptz, now()), now())), (p->>'esforco')::int, coalesce(trim(p->>'comentario'), '') from fichas f where f.id = (p->>'ficha_id')::uuid and f.aluno_id = app.id() returning id into t;
  if t is null then raise exception 'Ficha não encontrada.'; end if;
  insert into treino_exercicios (treino_id, exercicio_id, nome, series, repeticoes, carga, detalhe)
    select t, (x->>'exercicio_id')::uuid, x->>'nome', (x->>'series')::int, coalesce(x->>'repeticoes',''), nullif(x->>'carga','')::numeric, coalesce(x->'detalhe', '[]') from jsonb_array_elements(p->'itens') x;
  return t;
end $$;

-- 6. NÚMEROS DOS PAINÉIS (respeitam as permissões de quem pergunta) ------------
drop function if exists resumo_alunos();
create or replace function resumo_alunos() returns table (id uuid, nome text, email text, telefone text, ativo boolean, entrou boolean, criado_em timestamptz, personal_id uuid, objetivo text,
  fichas bigint, revisao date, ultimo date, treinos30 bigint, nao_lidas bigint, nascimento date, alerta boolean) language sql stable security definer set search_path = public set timezone = 'America/Sao_Paulo' as $$
  select p.id, p.nome, p.email, p.telefone, p.ativo, p.user_id is not null, p.criado_em, a.personal_id, a.objetivo,
    (select count(*) from fichas f where f.aluno_id = a.id and f.ativa), (select min(f.revisao) from fichas f where f.aluno_id = a.id and f.ativa),
    (select max(t.data) from treinos t where t.aluno_id = a.id), (select count(*) from treinos t where t.aluno_id = a.id and t.data > current_date - 30),
    (select count(*) from mensagens m where m.aluno_id = a.id and m.personal_id = eu.id and m.remetente_id = a.id and not m.lida),
    a.nascimento, a.personal_id = eu.id and coalesce((select s.alerta from saude s where s.aluno_id = a.id), false)
  from (select app.id() id) eu, alunos a join perfis p on p.id = a.id where a.id in (select app.meus()) order by lower(p.nome) $$;

create or replace function relatorio(p_de date, p_ate date) returns jsonb language plpgsql stable security definer set search_path = public set timezone = 'America/Sao_Paulo' as $$
declare ac uuid := app.academia();
begin
  if app.papel() is distinct from 'dono' then raise exception 'Só o dono vê os relatórios.'; end if;
  if p_ate - p_de not between 0 and 366 then raise exception 'Escolha um período de até um ano.'; end if;
  return (with al as materialized (select id, nome, ativo, criado_em from perfis where academia_id = ac and papel = 'aluno'),
    t as materialized (select x.id, x.aluno_id, x.data, x.iniciado_em, x.finalizado_em from treinos x where x.data between p_de and p_ate and x.aluno_id in (select id from al)),
    pd as (select data, count(*) n from t group by 1), pa as (select aluno_id, count(*) n from t group by 1),
    ul as (select aluno_id, max(data) d from treinos where aluno_id in (select id from al) group by 1)
  select jsonb_build_object(
    'alunos', (select count(*) from al), 'ativos', (select count(*) from al where ativo), 'personais', (select count(*) from perfis where academia_id = ac and papel = 'personal' and ativo),
    'fichas', (select count(*) from fichas where ativa and aluno_id in (select id from al)), 'treinos', (select count(*) from t), 'treinaram', (select count(*) from pa),
    'novos', (select count(*) from al where criado_em::date between p_de and p_ate),
    'minutos', (select round(avg(least(extract(epoch from finalizado_em - iniciado_em) / 60, 240))) from t),
    'por_dia', (select jsonb_agg(jsonb_build_object('d', d::date, 'n', coalesce(pd.n, 0)) order by d) from generate_series(p_de, p_ate, '1 day') d left join pd on pd.data = d::date),
    'por_semana', (select jsonb_agg((select coalesce(sum(n), 0) from pd where extract(isodow from data) = k) order by k) from generate_series(1, 7) k),
    'crescimento', (select jsonb_agg(jsonb_build_object('m', m::date, 'n', (select count(*) from al where date_trunc('month', criado_em) = m), 'total', (select count(*) from al where criado_em < m + interval '1 month')) order by m)
      from generate_series(date_trunc('month', p_ate::timestamptz) - interval '5 months', date_trunc('month', p_ate::timestamptz), '1 month') m),
    'uso', (select coalesce(jsonb_agg(x), '[]') from (select e.nome, count(*) n from treino_exercicios e join t on t.id = e.treino_id group by 1 order by 2 desc, 1 limit 10) x),
    'frequencia', (select coalesce(jsonb_agg(x), '[]') from (select al.nome, al.ativo, coalesce(pa.n, 0) n, ul.d ultimo from al left join pa on pa.aluno_id = al.id left join ul on ul.aluno_id = al.id order by 3 desc, 1) x)));
end $$;

-- Planilha com tudo, só para o dono: um treino por linha já resumido, um período por vez, e a evolução de carga de cada aluno
create or replace function planilha_treinos(p_de date, p_ate date) returns json language plpgsql stable security definer set search_path = public set timezone = 'America/Sao_Paulo' as $$
declare ac uuid := app.academia();
begin
  if app.papel() is distinct from 'dono' then raise exception 'Só o dono baixa a planilha.'; end if;
  return (select coalesce(json_agg(json_build_array(t.data, t.aluno_id, t.ficha_nome, greatest(1, round(extract(epoch from t.finalizado_em - t.iniciado_em) / 60)), t.esforco, e.x, t.comentario) order by t.data, t.finalizado_em), '[]')
    from treinos t join perfis p on p.id = t.aluno_id left join lateral (select string_agg(nome || ' ' || series || 'x' || repeticoes || coalesce(', ' || replace(trim_scale(carga)::text, '.', ',') || ' kg', ''), '; ') x from treino_exercicios where treino_id = t.id) e on true
    where p.academia_id = ac and t.data between p_de and p_ate);
end $$;
create or replace function planilha_cargas() returns json language plpgsql security definer set search_path = public as $$
declare ac uuid := app.academia();
begin
  if app.papel() is distinct from 'dono' then raise exception 'Só o dono baixa a planilha.'; end if;
  perform app.registra(ac, 'Baixou a planilha com tudo', '');
  return (select coalesce(json_agg(json_build_array(aluno_id, nome, n, primeira, ultima, maior, quando) order by nome), '[]') from (
    select t.aluno_id, e.nome, count(*) n, (array_agg(e.carga order by t.finalizado_em))[1] primeira, (array_agg(e.carga order by t.finalizado_em desc))[1] ultima, max(e.carga) maior, max(t.data) quando
    from treino_exercicios e join treinos t on t.id = e.treino_id join perfis p on p.id = t.aluno_id where p.academia_id = ac and e.carga > 0 group by 1, 2) x);
end $$;

-- Avisos com o aplicativo fechado: o banco chama a função "avisar" (supabase/functions/avisar), que entrega em cada aparelho.
alter table app.config add column if not exists aviso_url text, add column if not exists aviso_chave text, add column if not exists push_publica text, add column if not exists push_secreta jsonb;
-- As chaves dos avisos ficam no cofre, não na tabela
do $$ declare c app.config; begin
  select * into c from app.config limit 1;
  perform app.poe_segredo('rf_aviso', coalesce(c.aviso_chave, replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')));
  perform app.poe_segredo('rf_push', c.push_secreta::text);
  update app.config set aviso_chave = null, push_secreta = null where aviso_chave is not null or push_secreta is not null;
end $$;
do $$ begin create extension if not exists pg_net; exception when others then raise notice 'Avisos com o app fechado precisam do pg_net: %', sqlerrm; end $$;
create or replace function app.empurra() returns trigger language plpgsql security definer set search_path = public as $$
declare c app.config; j jsonb;
begin
  select jsonb_agg(n.id) into j from novas n where exists (select 1 from aparelhos a where a.perfil_id = n.perfil_id);
  select * into c from app.config limit 1;
  if j is null or c.aviso_url is null then return null; end if;
  perform net.http_post(url := c.aviso_url, body := jsonb_build_object('ids', j), headers := jsonb_build_object('Content-Type', 'application/json', 'x-chave', app.segredo('rf_aviso')), timeout_milliseconds := 15000);
  return null;
exception when others then raise warning 'Aviso não enviado: %', sqlerrm; return null; -- o aviso nunca impede de gravar
end $$;
create or replace trigger empurra after insert on notificacoes referencing new table as novas for each statement execute function app.empurra();

create or replace function chave_avisos() returns text language sql stable security definer set search_path = public as $$ select push_publica from app.config limit 1 $$;
create or replace function ligar_avisos(p_endereco text, p_p256dh text, p_auth text) returns void language plpgsql security definer set search_path = public as $$
begin
  if app.id() is null then raise exception 'Entre na sua conta primeiro.'; end if;
  insert into aparelhos (perfil_id, endereco, p256dh, auth) values (app.id(), p_endereco, p_p256dh, p_auth)
    on conflict (endereco) do update set perfil_id = excluded.perfil_id, p256dh = excluded.p256dh, auth = excluded.auth, visto_em = now();
  delete from aparelhos where id in (select id from aparelhos where perfil_id = app.id() order by visto_em desc offset 8);
end $$;
create or replace function desligar_avisos(p_endereco text) returns void language sql security definer set search_path = public as $$ delete from aparelhos where endereco = p_endereco and perfil_id = app.id() $$;
create or replace function testar_aviso() returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from aparelhos where perfil_id = app.id()) then raise exception 'Ligue os avisos primeiro.'; end if;
  if exists (select 1 from notificacoes where perfil_id = app.id() and tipo = 'teste' and criado_em > now() - interval '15 seconds') then raise exception 'Espere alguns segundos para testar de novo.'; end if;
  delete from notificacoes where perfil_id = app.id() and tipo = 'teste';
  insert into notificacoes (perfil_id, tipo, titulo, texto) values (app.id(), 'teste', 'Avisos funcionando', 'É assim que eles chegam, mesmo com o aplicativo fechado.');
end $$;
-- Só para a função "avisar"
create or replace function avisos_para_enviar(p_chave text, p_ids uuid[]) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare c app.config;
begin
  select * into c from app.config limit 1;
  if p_chave is null or sha256(convert_to(p_chave, 'utf8')) is distinct from sha256(convert_to(app.segredo('rf_aviso'), 'utf8')) then return null; end if;
  if cardinality(p_ids) > 1000 then raise exception 'Avisos demais de uma vez.'; end if;
  return jsonb_build_object('publica', c.push_publica, 'secreta', case when c.push_publica is not null then app.segredo('rf_push')::jsonb end, 'itens', coalesce((select jsonb_agg(jsonb_build_object('id', n.id, 'titulo', n.titulo, 'texto', n.texto, 'destino', n.destino,
    'novas', (select count(*) from notificacoes x where x.perfil_id = n.perfil_id and not x.lida), 'aparelho', a.id, 'endereco', a.endereco, 'p256dh', a.p256dh, 'auth', a.auth))
    from notificacoes n join perfis p on p.id = n.perfil_id and p.ativo join aparelhos a on a.perfil_id = n.perfil_id where n.id = any (p_ids)), '[]'));
end $$;
create or replace function guardar_chaves_avisos(p_chave text, p_publica text, p_secreta jsonb) returns void language plpgsql security definer set search_path = public as $$
begin
  if p_chave is distinct from app.segredo('rf_aviso') or exists (select 1 from app.config where push_publica is not null) then return; end if;
  perform app.poe_segredo('rf_push', p_secreta::text); update app.config set push_publica = p_publica;
end $$;
create or replace function tirar_aparelhos(p_ids uuid[]) returns void language sql security definer set search_path = public as $$ delete from aparelhos where id = any (p_ids) $$;
revoke all on function avisos_para_enviar(text,uuid[]), guardar_chaves_avisos(text,text,jsonb), tirar_aparelhos(uuid[]) from public, anon, authenticated;
grant execute on function avisos_para_enviar(text,uuid[]), guardar_chaves_avisos(text,text,jsonb), tirar_aparelhos(uuid[]) to service_role;
revoke all on function chave_avisos(), ligar_avisos(text,text,text), desligar_avisos(text), testar_aviso() from public, anon;
grant execute on function chave_avisos(), ligar_avisos(text,text,text), desligar_avisos(text), testar_aviso() to authenticated;

-- Alunos com a mensalidade em aberto que vence no dia d (mesma regra da tela Financeiro)
create or replace function app.vencendo(d date) returns table (id uuid, nome text, academia_id uuid) language sql stable security definer set search_path = public as $$
  select p.id, p.nome, p.academia_id from alunos a join perfis p on p.id = a.id cross join (select date_trunc('month', d)::date c) m
  where p.ativo and a.valor > 0 and d = c + least(a.dia_vencimento, extract(day from c + interval '1 month' - interval '1 day')::int) - 1 and a.entrou_em <= d and a.cobrar_desde <= c
    and not exists (select 1 from pagamentos g where g.aluno_id = a.id and g.mes <= c and c < g.mes + make_interval(months => g.meses)) $$;
-- Lembretes: roda de hora em hora se o agendador (pg_cron) existir no projeto. Treino na hora que o aluno escolheu; mensalidade às 9h.
drop function if exists app.lembretes();
create or replace function app.lembretes(agora timestamptz default now()) returns void language plpgsql security definer set search_path = public as $$
declare l timestamp := agora at time zone 'America/Sao_Paulo'; h int := extract(hour from l); d date := l::date;
begin
  insert into notificacoes (perfil_id, tipo, titulo, texto, destino)
  select p.id, 'lembrete', 'Hoje é dia de treino', min(f.nome), 'treino' from fichas f join perfis p on p.id = f.aluno_id join alunos a on a.id = p.id
  where f.ativa and p.ativo and a.lembrete_hora = h and (extract(isodow from d)::int - 1) = any (f.dias)
    and not exists (select 1 from treinos t where t.aluno_id = p.id and t.data = d)
    and not exists (select 1 from notificacoes n where n.perfil_id = p.id and n.tipo = 'lembrete' and n.criado_em > now() - interval '12 hours')
  group by p.id;
  if h <> 9 then return; end if;
  insert into notificacoes (perfil_id, tipo, titulo, texto, destino)
  select v.id, 'mensalidade', x.t, x.s, 'perfil' from (values (3, 'Sua mensalidade vence em 3 dias', 'Vence dia ' || to_char(d + 3, 'DD/MM') || '. Veja como pagar no seu perfil.'), (0, 'Sua mensalidade vence hoje', 'Veja como pagar no seu perfil.'),
    (-1, 'Sua mensalidade venceu ontem', 'Se já pagou, avise a academia para dar baixa.')) x (k, t, s) cross join lateral app.vencendo(d + x.k) v
  where not exists (select 1 from notificacoes n where n.perfil_id = v.id and n.tipo = 'mensalidade' and n.criado_em > now() - interval '12 hours');
  insert into notificacoes (perfil_id, tipo, titulo, texto, destino)
  select o.id, 'mensalidade', case when count(*) = 1 then 'Uma mensalidade venceu ontem' else count(*) || ' mensalidades venceram ontem' end, left(string_agg(v.nome, ', ' order by v.nome), 160), 'financeiro'
  from app.vencendo(d - 1) v join perfis o on o.academia_id = v.academia_id and o.papel = 'dono' and o.ativo
  where not exists (select 1 from notificacoes n where n.perfil_id = o.id and n.tipo = 'mensalidade' and n.criado_em > now() - interval '12 hours') group by o.id;
  delete from pedidos where recusado and criado_em < now() - interval '30 days';
end $$;
do $$ begin
  create extension if not exists pg_cron;
  perform cron.schedule('rf_lembretes', '0 * * * *', 'select app.lembretes()');
exception when others then raise notice 'Lembretes não agendados: %', sqlerrm; end $$;

revoke all on all functions in schema app from public, anon;
grant usage on schema app to authenticated;
grant execute on function app.eu(), app.id(), app.academia(), app.papel(), app.cuida(uuid), app.ve(uuid), app.meus(), app.vejo(), app.meu_personal(), app.esperando(), app.pode(text), app.fotos_liberadas(uuid) to authenticated;
revoke all on function app.usuario_livre(text,uuid) from public;
revoke all on function ligar_acesso(uuid,text,uuid), senha_propria(uuid) from public, anon, authenticated;
grant execute on function ligar_acesso(uuid,text,uuid), senha_propria(uuid) to service_role;
revoke all on function preparar_acesso(uuid,text), conta_provisoria(), pedir_troca(), concluir_troca(uuid) from public, anon;
grant execute on function preparar_acesso(uuid,text), conta_provisoria(), pedir_troca(), concluir_troca(uuid) to authenticated;
revoke all on function entrar(), criar_academia(text,text), cadastrar(jsonb), excluir_usuario(uuid), excluir_minha_conta(), enviar_pedido(text,text), responder_pedido(uuid,boolean,jsonb), salvar_ficha(jsonb), finalizar_treino(jsonb), resumo_alunos(), relatorio(date,date), planilha_treinos(date,date), planilha_cargas() from public, anon;
grant execute on function entrar(), criar_academia(text,text), cadastrar(jsonb), excluir_usuario(uuid), excluir_minha_conta(), enviar_pedido(text,text), responder_pedido(uuid,boolean,jsonb), salvar_ficha(jsonb), finalizar_treino(jsonb), resumo_alunos(), relatorio(date,date), planilha_treinos(date,date), planilha_cargas() to authenticated;

do $$ declare t text; begin
  foreach t in array array['notificacoes','mensagens','pedidos'] loop
    begin execute format('alter publication supabase_realtime add table %I', t); exception when duplicate_object or undefined_object then null; end;
  end loop; end $$;

-- 7. ARQUIVOS ----------------------------------------------------------------
-- logos: público. videos: imagem dos exercícios criados pela academia. fotos: a de perfil, caminho academia/perfil/tipo/arquivo.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('logos', 'logos', true, 2097152, array['image/png','image/jpeg','image/webp']),
  ('videos', 'videos', false, 5242880, array['image/png','image/jpeg','image/webp']),
  ('fotos', 'fotos', false, 5242880, array['image/png','image/jpeg','image/webp']) on conflict (id) do update set file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
create or replace function app.ve_foto(n text) returns boolean language plpgsql stable security definer set search_path = public as $$
declare a text[] := string_to_array(n, '/'); d uuid;
begin
  if array_length(a, 1) <> 4 or a[1] is distinct from app.academia()::text then return false; end if;
  d := a[2]::uuid;
  if d = app.id() then return true; end if;
  if a[3] = 'perfil' then return app.papel() = 'dono' or app.cuida(d) or d = app.meu_personal(); end if;
  return app.fotos_liberadas(d);
exception when others then return false; end $$;
revoke all on function app.ve_foto(text) from public; grant execute on function app.ve_foto(text) to authenticated;
create or replace function app.cabe_arquivo(b text, n text) returns boolean language sql stable security definer set search_path = public as $$
  select count(*) < case b when 'fotos' then 10 when 'logos' then 20 else 500 end from storage.objects o where o.bucket_id = b
    and case when b = 'fotos' then starts_with(o.name, split_part(n, '/', 1) || '/' || split_part(n, '/', 2) || '/') else starts_with(o.name, split_part(n, '/', 1) || '/') end $$;
revoke all on function app.cabe_arquivo(text,text) from public; grant execute on function app.cabe_arquivo(text,text) to authenticated;
drop policy if exists rf_logos on storage.objects; drop policy if exists rf_videos_ver on storage.objects; drop policy if exists rf_videos on storage.objects;
drop policy if exists rf_fotos_ver on storage.objects; drop policy if exists rf_fotos on storage.objects; drop policy if exists rf_fotos_dono on storage.objects;
create policy rf_logos on storage.objects for all to authenticated using (bucket_id = 'logos' and split_part(name, '/', 1) = app.academia()::text and app.papel() = 'dono') with check (bucket_id = 'logos' and split_part(name, '/', 1) = app.academia()::text and app.papel() = 'dono' and app.cabe_arquivo(bucket_id, name));
create policy rf_videos_ver on storage.objects for select to authenticated using (bucket_id = 'videos' and split_part(name, '/', 1) = app.academia()::text);
create policy rf_videos on storage.objects for all to authenticated using (bucket_id = 'videos' and split_part(name, '/', 1) = app.academia()::text and app.papel() in ('dono','personal')) with check (bucket_id = 'videos' and split_part(name, '/', 1) = app.academia()::text and app.papel() in ('dono','personal') and app.cabe_arquivo(bucket_id, name));
create policy rf_fotos_ver on storage.objects for select to authenticated using (bucket_id = 'fotos' and app.ve_foto(name));
-- Depois que um cadastro é excluído, o dono consegue apagar os arquivos que sobraram.
create or replace function app.orfao(n text) returns boolean language sql stable security definer set search_path = public as $$
  select app.papel() = 'dono' and split_part(n, '/', 1) = app.academia()::text and not exists (select 1 from perfis where id::text = split_part(n, '/', 2)) $$;
revoke all on function app.orfao(text) from public; grant execute on function app.orfao(text) to authenticated;
create policy rf_fotos_dono on storage.objects for all to authenticated using (bucket_id = 'fotos' and app.orfao(name)) with check (false);
create policy rf_fotos on storage.objects for all to authenticated using (bucket_id = 'fotos' and split_part(name, '/', 1) = app.academia()::text and split_part(name, '/', 2) = app.id()::text and split_part(name, '/', 3) = 'perfil') with check (bucket_id = 'fotos' and split_part(name, '/', 1) = app.academia()::text and split_part(name, '/', 2) = app.id()::text and split_part(name, '/', 3) = 'perfil' and app.cabe_arquivo(bucket_id, name));

-- 8. SEGURANÇA ---------------------------------------------------------------
-- A senha digitada nunca é a senha da conta: o banco mistura com a chave do cofre e com o e-mail. Sem passar por aqui, adivinhar senha não funciona.
-- Limites: 5 tentativas a cada 15 minutos por conta e rede, 20 por hora por conta e 100 a cada 15 minutos por rede. Entrar certo zera.
create or replace function app.tempera(p_conta text, p_senha text) returns text language sql stable security definer set search_path = public as
$$ select 'Rf1!' || app.resumo('senha:' || lower(trim(p_conta)) || chr(10) || p_senha) $$;
create or replace function app.senha_fraca(p_conta text, s text) returns text language plpgsql immutable set search_path = public as $$
declare b text := lower(s); n text;
begin
  if length(s) < 8 then return 'A senha precisa de pelo menos 8 caracteres.'; end if;
  if length(s) > 200 then return 'Use uma senha mais curta.'; end if;
  if b !~ '[[:alpha:]]' or b !~ '[0-9]' then return 'Misture letras e números na senha.'; end if;
  if b ~ '(senha|12345|54321|qwerty|abcd|admin|password|academia|revolution|00000|11111)' then return 'Esta senha é fácil de adivinhar. Escolha outra.'; end if;
  foreach n in array regexp_split_to_array(split_part(lower(p_conta), '@', 1), '[._0-9-]+') loop
    if length(n) >= 4 and position(n in b) > 0 then return 'Não use o seu nome nem o seu e-mail na senha.'; end if; end loop;
  return null;
end $$;
create or replace function temperar(p_conta text, p_senha text, p_nova boolean default false) returns jsonb language plpgsql security definer set search_path = public as $$
declare c text := lower(trim(coalesce(p_conta, ''))); h json := nullif(current_setting('request.headers', true), '')::json; kc text; ki text; n int; h1 int; e text; p perfis;
begin
  if length(c) not between 3 and 254 or length(coalesce(p_senha, '')) not between 1 and 200 then return jsonb_build_object('erro', 'E-mail, usuário ou senha incorretos.'); end if;
  if p_nova then e := app.senha_fraca(c, p_senha); if e is not null then return jsonb_build_object('erro', e); end if; end if;
  kc := app.resumo('conta:' || c); ki := app.resumo('rede:' || coalesce(h->>'cf-connecting-ip', trim(split_part(h->>'x-forwarded-for', ',', 1)), ''));
  perform pg_advisory_xact_lock(hashtextextended(kc, 0));
  delete from app.tentativas where quando < now() - interval '1 day';
  select count(*) into n from app.tentativas where conta = kc and ip = ki and quando > now() - interval '15 minutes';
  select count(*) into h1 from app.tentativas where conta = kc and quando > now() - interval '1 hour';
  if n >= 5 or h1 >= 20
    or (select count(*) from app.tentativas where ip = ki and quando > now() - interval '15 minutes') >= 100 then
    select * into p from perfis where email = c;
    if p.id is not null and not exists (select 1 from registros where academia_id = p.academia_id and acao = 'Muitas senhas erradas' and alvo = p.nome and criado_em > now() - interval '1 hour') then
      perform app.registra(p.academia_id, 'Muitas senhas erradas', p.nome);
      if not exists (select 1 from notificacoes where perfil_id = p.id and tipo = 'seguranca' and titulo = 'Erraram a sua senha várias vezes' and criado_em > now() - interval '1 day') then
        insert into notificacoes (perfil_id, tipo, titulo, texto, destino) values (p.id, 'seguranca', 'Erraram a sua senha várias vezes', 'Ninguém entrou. Se não foi você, escolha uma senha mais forte em Perfil, Segurança.', 'perfil'); end if;
    end if;
    return jsonb_build_object('erro', case when h1 >= 20 then 'Muitas tentativas nesta conta. Espere 1 hora ou entre com o Google.' else 'Muitas tentativas. Espere 15 minutos ou entre com o Google.' end);
  end if;
  insert into app.tentativas (conta, ip) values (kc, ki);
  return jsonb_build_object('s', app.tempera(c, p_senha), 'restam', 4 - n);
end $$;
-- Para a função "acesso", que cria e troca a senha provisória com a chave do servidor
create or replace function temperar_servidor(p_conta text, p_senha text, p_nova boolean) returns jsonb language sql stable security definer set search_path = public as
$$ select case when p_nova and app.senha_fraca(p_conta, p_senha) is not null then jsonb_build_object('erro', app.senha_fraca(p_conta, p_senha)) else jsonb_build_object('s', app.tempera(p_conta, p_senha)) end $$;

-- Respostas de saúde cifradas (AES-256). O aplicativo grava normalmente e o banco guarda fechado; só ler_saude abre, e só para quem a regra da tabela deixa ver.
create or replace function app.cifra_saude() returns trigger language plpgsql security definer set search_path = public, extensions as $$
begin
  if new.respostas <> '{}' or new.lesoes || new.remedios || new.emergencia <> '' then
    new.cifrado := pgp_sym_encrypt(jsonb_build_object('respostas', new.respostas, 'lesoes', new.lesoes, 'remedios', new.remedios, 'emergencia', new.emergencia)::text, app.segredo('rf_saude'), 'cipher-algo=aes256');
    new.respostas := '{}'; new.lesoes := ''; new.remedios := ''; new.emergencia := '';
  end if;
  return new;
end $$;
create or replace trigger cifra before insert or update on saude for each row execute function app.cifra_saude();
create or replace function app.abre(b bytea) returns jsonb language sql stable security definer set search_path = public, extensions as
$$ select case when b is null then '{}' else pgp_sym_decrypt(b, app.segredo('rf_saude'))::jsonb end $$;
create or replace function ler_saude(p_aluno uuid) returns jsonb language sql stable security invoker set search_path = public as
$$ select (to_jsonb(s) - 'cifrado') || app.abre(s.cifrado) from saude s where s.aluno_id = p_aluno $$;
update saude set atualizado_em = atualizado_em where cifrado is null; -- fecha o que já existia

-- Termos de uso e política de privacidade: guarda a versão aceita e a data
create or replace function aceitar_termos(p_versao int) returns void language plpgsql security definer set search_path = public as $$
begin update perfis set termos = p_versao, termos_em = now() where id = app.id() and p_versao between 1 and 1000; if not found then raise exception 'Entre na conta primeiro.'; end if; end $$;

-- Onde a minha conta está aberta
create or replace function meus_acessos() returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('senha', coalesce((select encrypted_password from auth.users where id = auth.uid()), '') <> '', 'acessos', coalesce(jsonb_agg(jsonb_build_object('aparelho', coalesce(s.user_agent, ''), 'quando', coalesce(s.refreshed_at at time zone 'utc', s.created_at), 'este', s.id::text = nullif(current_setting('request.jwt.claims', true), '')::jsonb->>'session_id') order by coalesce(s.refreshed_at at time zone 'utc', s.created_at) desc), '[]'))
  from auth.sessions s where s.user_id = auth.uid() and app.dois() $$;
-- Perdeu o celular do código: outro dono tira a verificação
create or replace function com_codigo() returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(p.id), '[]') from perfis p where p.academia_id = app.academia() and app.papel() = 'dono' and exists (select 1 from auth.mfa_factors f where f.user_id = p.user_id and f.status::text = 'verified') $$;
create or replace function tirar_codigo(p_id uuid) returns void language plpgsql security definer set search_path = public as $$
declare p perfis;
begin
  select * into p from perfis where id = p_id and academia_id = app.academia() and app.papel() = 'dono' and id <> app.id();
  if p.id is null then raise exception 'Você não pode mudar este acesso.'; end if;
  if not exists (select 1 from auth.mfa_factors where user_id = p.user_id) then raise exception 'Esta pessoa não usa a verificação em duas etapas.'; end if;
  delete from auth.mfa_factors where user_id = p.user_id;
  perform app.registra(p.academia_id, 'Tirou a verificação em duas etapas', p.nome);
end $$;

create or replace function app.reais(v numeric) returns text language sql immutable set search_path = public as $$ select replace(to_char(v, 'FM9999990.00'), '.', ',') $$;
-- Registro do que mexe com dinheiro, pessoas e permissões. Só o dono lê; ninguém muda nem apaga.
create or replace function app.anota() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_table_name = 'perfis' then
    if tg_op = 'INSERT' then perform app.registra(new.academia_id, 'Cadastrou ' || new.papel, new.nome);
    elsif tg_op = 'DELETE' then perform app.registra(old.academia_id, 'Excluiu o cadastro', old.nome);
    elsif new.ativo <> old.ativo then perform app.registra(new.academia_id, case when new.ativo then 'Reativou a conta' else 'Desativou a conta' end, new.nome); end if;
  elsif tg_table_name = 'pagamentos' then
    if tg_op = 'INSERT' then perform app.registra(new.academia_id, 'Registrou pagamento', new.nome || ', R$ ' || app.reais(new.valor));
    elsif tg_op = 'DELETE' then perform app.registra(old.academia_id, 'Apagou pagamento', old.nome || ', R$ ' || app.reais(old.valor));
    elsif new.valor <> old.valor then perform app.registra(new.academia_id, 'Mudou pagamento', new.nome || ', de R$ ' || app.reais(old.valor) || ' para R$ ' || app.reais(new.valor)); end if;
  elsif tg_table_name = 'despesas' then
    if tg_op = 'DELETE' then perform app.registra(old.academia_id, 'Apagou despesa', old.descricao || ', R$ ' || app.reais(old.valor));
    else perform app.registra(new.academia_id, 'Registrou despesa', new.descricao || ', R$ ' || app.reais(new.valor)); end if;
  elsif tg_table_name = 'personais' then
    if (new.pode_cadastrar, new.pode_avisar) is distinct from (old.pode_cadastrar, old.pode_avisar) then perform app.registra((select academia_id from perfis where id = new.id), 'Mudou as permissões', (select nome from perfis where id = new.id)); end if;
  elsif tg_table_name = 'alunos' then
    if (new.plano, new.valor) is distinct from (old.plano, old.valor) then perform app.registra((select academia_id from perfis where id = new.id), 'Mudou o plano', (select nome from perfis where id = new.id) || ', R$ ' || app.reais(new.valor)); end if;
  elsif tg_table_name = 'academias' then
    if new.pix <> old.pix then
      perform app.registra(new.id, 'Mudou a chave Pix', new.pix);
      insert into notificacoes (perfil_id, tipo, titulo, texto, destino) select id, 'seguranca', 'A chave Pix da academia mudou', 'Se não foi você, confira agora em Academia.', 'academia' from perfis where academia_id = new.id and papel = 'dono' and ativo;
    end if;
    if new.retencao_dias <> old.retencao_dias then perform app.registra(new.id, 'Mudou o prazo de guardar dados', new.retencao_dias || ' dias'); end if;
  end if;
  return null;
end $$;
create or replace trigger anota after insert or update or delete on perfis for each row execute function app.anota();
create or replace trigger anota after insert or update or delete on pagamentos for each row execute function app.anota();
create or replace trigger anota after insert or delete on despesas for each row execute function app.anota();
create or replace trigger anota after update on personais for each row execute function app.anota();
create or replace trigger anota after update on alunos for each row execute function app.anota();
create or replace trigger anota after update on academias for each row execute function app.anota();

-- Ninguém dispara mensagens em massa
create or replace function app.freia_mensagem() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from mensagens where remetente_id = new.remetente_id and criado_em > now() - interval '1 minute') >= 20 then raise exception 'Muitas mensagens seguidas. Espere um minuto.'; end if;
  return new;
end $$;
create or replace trigger freia before insert on mensagens for each row execute function app.freia_mensagem();

-- Ninguém enche o banco: cada linha tem um tamanho máximo, e cada aluno um número de treinos por dia
create or replace function app.cabe() returns trigger language plpgsql set search_path = public as $$
begin if octet_length(to_jsonb(new)::text) > tg_argv[0]::int then raise exception 'O texto é grande demais.'; end if; return new; end $$;
do $$ declare x record; begin
  for x in select * from (values ('perfis', 4000), ('alunos', 4000), ('personais', 4000), ('academias', 8000), ('saude', 40000), ('formularios', 4000), ('evolucao', 6000), ('observacoes', 20000), ('avaliacoes', 20000), ('acompanhamentos', 6000), ('metas', 4000), ('treinos', 8000),
    ('treino_exercicios', 10000), ('fichas', 20000), ('ficha_exercicios', 12000), ('modelos', 120000), ('exercicios', 20000), ('avisos', 20000), ('mensagens', 12000), ('pagamentos', 6000), ('despesas', 4000), ('pedidos', 4000)) v(t, n) loop
    execute format('create or replace trigger cabe before insert or update on %I for each row execute function app.cabe(%L)', x.t, x.n); end loop; end $$;
create or replace function app.freia_treino() returns trigger language plpgsql security definer set search_path = public as $$
begin if (select count(*) from treinos where aluno_id = new.aluno_id and data = new.data) >= 10 then raise exception 'Já tem treinos demais neste dia.'; end if; return new; end $$;
create or replace trigger freia before insert on treinos for each row execute function app.freia_treino();

alter table registros enable row level security; revoke all on registros from anon, authenticated; grant select on registros to authenticated; grant all on registros to service_role;
drop policy if exists rf_ver on registros; create policy rf_ver on registros for select to authenticated using (academia_id = (select app.academia()) and (select app.papel()) = 'dono');
revoke all on app.tentativas, app.segredos, app.entradas from public, anon, authenticated;
revoke all on function app.dois(), app.segredo(text), app.resumo(text), app.registra(uuid,text,text), app.tempera(text,text), app.senha_fraca(text,text), app.cifra_saude(), app.abre(bytea), app.reais(numeric), app.anota(), app.freia_mensagem(), app.freia_treino(), app.cabe(), app.poe_segredo(text,text), app.entrada(perfis) from public, anon, authenticated;
grant execute on function app.abre(bytea) to authenticated;
revoke all on function temperar_servidor(text,text,boolean) from public, anon, authenticated; grant execute on function temperar_servidor(text,text,boolean) to service_role;
revoke all on function temperar(text,text,boolean) from public; grant execute on function temperar(text,text,boolean) to anon, authenticated; -- a única função que funciona antes de entrar
revoke all on function ler_saude(uuid), aceitar_termos(int), meus_acessos(), com_codigo(), tirar_codigo(uuid) from public, anon; grant execute on function ler_saude(uuid), aceitar_termos(int), meus_acessos(), com_codigo(), tirar_codigo(uuid) to authenticated;
notify pgrst, 'reload schema';

-- 8. BIBLIOTECA DE EXERCÍCIOS (58, igual para todas as academias)
insert into exercicios (animacao, nome, grupo, equipamento, musculos, instrucoes, cuidados) values
  ('supino_reto', 'Supino reto com barra', 'Peito', 'Banco reto e barra', 'Peito, tríceps, ombro', array['Deite com os pés firmes no chão e segure a barra um pouco além dos ombros','Desça a barra devagar até a linha do peito','Empurre para cima até quase estender os braços'], array['Peça ajuda de alguém em cargas altas','Não bata a barra no peito']),
  ('supino_inclinado', 'Supino inclinado com halteres', 'Peito', 'Banco inclinado e halteres', 'Peito superior, ombro', array['Ajuste o banco entre 30 e 45 graus','Desça os halteres ao lado do peito','Suba aproximando os halteres sem bater um no outro'], array['Mantenha as costas apoiadas no banco','Não deixe os punhos dobrarem para trás']),
  ('supino_inclinado_smith', 'Supino inclinado no Smith', 'Peito', 'Máquina Smith e banco inclinado', 'Peito superior, ombro, tríceps', array['Ajuste o banco entre 30 e 45 graus, com a barra na linha da parte alta do peito','Segure um pouco além dos ombros e gire a barra para soltar os ganchos','Desça devagar até perto do peito e empurre até quase estender os braços'], array['Ajuste as travas de segurança logo abaixo do peito','No fim da série, gire a barra e confira se os ganchos prenderam']),
  ('crucifixo', 'Crucifixo na máquina', 'Peito', 'Máquina voador (peck deck)', 'Peito', array['Ajuste o banco para as mãos ficarem na altura do peito','Feche os braços à frente em arco','Volte devagar até sentir o peito alongar'], array['Não abra os braços além do confortável','Mantenha os cotovelos levemente dobrados']),
  ('crossover', 'Crossover', 'Peito', 'Polia dupla', 'Peito', array['Fique no centro com um pé à frente','Puxe os cabos para baixo e para a frente até as mãos se encontrarem','Volte controlando a subida'], array['Mantenha o tronco parado','Não estique os cotovelos por completo']),
  ('flexao', 'Flexão de braço', 'Peito', 'Peso do corpo', 'Peito, tríceps', array['Apoie as mãos um pouco além dos ombros','Desça o corpo reto até perto do chão','Empurre o chão e volte'], array['Não deixe o quadril cair','Apoie os joelhos se ainda for difícil']),
  ('triceps_polia', 'Tríceps na polia', 'Tríceps', 'Polia alta', 'Tríceps', array['Segure a barra com os cotovelos junto ao corpo','Empurre para baixo até estender os braços','Volte devagar até a altura do peito'], array['Só o antebraço se move','Não jogue o corpo sobre a barra']),
  ('triceps_testa', 'Tríceps testa', 'Tríceps', 'Banco reto e barra', 'Tríceps', array['Deite e estenda os braços acima do peito','Dobre só os cotovelos, levando a barra em direção à testa','Estenda de novo'], array['Comece com pouca carga','Não abra os cotovelos']),
  ('triceps_frances', 'Tríceps francês', 'Tríceps', 'Banco e halter', 'Tríceps', array['Sente e segure o halter acima da cabeça','Desça o halter atrás da cabeça dobrando os cotovelos','Estenda os braços'], array['Mantenha o abdômen firme','Segure bem o halter com as duas mãos']),
  ('puxada_frente', 'Puxada na frente', 'Costas', 'Polia alta', 'Costas, bíceps', array['Segure a barra aberta e prenda as coxas no apoio','Puxe a barra até a parte alta do peito','Suba devagar até alongar as costas'], array['Não puxe atrás da nuca','Evite balançar o tronco']),
  ('barra_fixa', 'Barra fixa', 'Costas', 'Barra fixa', 'Costas, bíceps', array['Pendure-se com as mãos além dos ombros','Suba até o queixo passar da barra','Desça controlando'], array['Não se solte de uma vez na descida','Use elástico ou máquina assistida se precisar']),
  ('remada_curvada', 'Remada curvada', 'Costas', 'Barra', 'Costas, bíceps', array['Incline o tronco com os joelhos levemente dobrados','Puxe a barra em direção ao umbigo','Desça até estender os braços'], array['Mantenha a coluna reta o tempo todo','Reduza a carga se sentir a lombar']),
  ('remada_cavalinho', 'Remada cavalinho na máquina', 'Costas', 'Máquina com apoio de peito', 'Costas, bíceps', array['Apoie o peito no encosto e os pés na plataforma','Puxe os pegadores ao lado do tronco, juntando as escápulas','Desça devagar até estender os braços'], array['Não tire o peito do apoio para ajudar a puxar','Não encolha os ombros']),
  ('remada_baixa', 'Remada baixa', 'Costas', 'Polia baixa', 'Costas, bíceps', array['Sente com os pés apoiados e o tronco ereto','Puxe o cabo até a cintura, juntando as escápulas','Volte estendendo os braços'], array['Não balance o corpo','Não arredonde as costas na volta']),
  ('remada_unilateral', 'Remada unilateral com halter', 'Costas', 'Banco e halter', 'Costas, bíceps', array['Apoie um joelho e uma mão no banco','Puxe o halter ao lado do corpo','Desça até estender o braço'], array['Mantenha as costas retas','Não gire o tronco']),
  ('desenvolvimento', 'Desenvolvimento com halteres', 'Ombros', 'Banco com encosto e halteres', 'Ombro, tríceps', array['Sente com as costas apoiadas e halteres na altura das orelhas','Empurre para cima','Desça devagar'], array['Não arqueie a lombar','Não bata os halteres no alto']),
  ('elevacao_lateral', 'Elevação lateral', 'Ombros', 'Halteres', 'Ombro lateral', array['Fique em pé com os halteres ao lado do corpo','Suba os braços até a linha dos ombros','Desça devagar'], array['Não passe da altura dos ombros','Use carga leve e sem impulso']),
  ('elevacao_frontal', 'Elevação frontal', 'Ombros', 'Halteres', 'Ombro anterior', array['Segure os halteres à frente das coxas','Suba os braços à frente até a altura dos ombros','Desça controlando'], array['Não balance o tronco','Mantenha o abdômen firme']),
  ('crucifixo_inverso', 'Crucifixo inverso na máquina', 'Ombros', 'Máquina voador invertida', 'Ombro posterior, trapézio', array['Sente de frente para o encosto','Abra os braços para trás em arco','Volte devagar'], array['Não encolha os ombros','Mantenha o peito apoiado']),
  ('encolhimento', 'Encolhimento com halteres', 'Ombros', 'Halteres', 'Trapézio', array['Fique em pé com os halteres ao lado do corpo','Suba os ombros em direção às orelhas','Segure um instante e desça'], array['Não gire os ombros','Não dobre os cotovelos']),
  ('rosca_direta', 'Rosca direta', 'Bíceps', 'Barra', 'Bíceps', array['Segure a barra com as palmas para a frente','Suba dobrando os cotovelos','Desça até quase estender'], array['Mantenha os cotovelos junto ao corpo','Não use o balanço das costas']),
  ('rosca_martelo', 'Rosca martelo', 'Bíceps', 'Halteres', 'Bíceps, antebraço', array['Segure os halteres com as palmas viradas uma para a outra','Suba um braço por vez','Desça controlando'], array['Não gire o punho','Mantenha o tronco parado']),
  ('rosca_scott', 'Rosca Scott', 'Bíceps', 'Banco Scott e barra', 'Bíceps', array['Apoie a parte de trás dos braços no banco','Suba a barra até perto dos ombros','Desça devagar'], array['Não estique o cotovelo com força no fim','Não tire os braços do apoio']),
  ('rosca_inclinada', 'Rosca no banco inclinado', 'Bíceps', 'Banco inclinado e halteres', 'Bíceps', array['Deixe o banco perto de 45 graus, encoste as costas e deixe os braços soltos ao lado, palmas para a frente','Suba os halteres dobrando só os cotovelos','Desça devagar até quase estender'], array['Não leve os cotovelos para a frente','Comece com menos peso do que na rosca direta']),
  ('agachamento', 'Agachamento livre', 'Pernas', 'Barra e suporte', 'Quadríceps, glúteo', array['Apoie a barra no trapézio, com os pés na largura dos ombros','Desça levando o quadril para trás e para baixo','Suba empurrando o chão'], array['Joelhos seguem a direção dos pés','Mantenha a coluna firme e use as travas do suporte']),
  ('leg_press', 'Leg press 45 graus', 'Pernas', 'Leg press', 'Quadríceps, glúteo', array['Apoie bem as costas e os pés na plataforma','Desça até os joelhos dobrarem cerca de 90 graus','Empurre sem travar os joelhos'], array['Não tire o quadril do banco','Só solte a trava com os pés firmes']),
  ('cadeira_extensora', 'Cadeira extensora', 'Pernas', 'Cadeira extensora', 'Quadríceps', array['Ajuste o encosto e o rolo acima dos pés','Estenda as pernas','Desça devagar'], array['Não chute o peso','Reduza a carga se sentir o joelho']),
  ('mesa_flexora', 'Mesa flexora', 'Pernas', 'Mesa flexora', 'Posterior de coxa', array['Deite de bruços com o rolo acima dos calcanhares','Dobre os joelhos trazendo o rolo para perto do glúteo','Volte devagar'], array['Não levante o quadril','Não solte o peso na volta']),
  ('stiff', 'Stiff', 'Pernas', 'Barra', 'Posterior de coxa, glúteo, lombar', array['Em pé, joelhos levemente dobrados','Desça a barra rente às pernas levando o quadril para trás','Suba contraindo o glúteo'], array['Não arredonde as costas','Desça só até onde mantiver a coluna reta']),
  ('levantamento_terra', 'Levantamento terra', 'Pernas', 'Barra', 'Posterior de coxa, glúteo, costas', array['Fique com a barra sobre o meio dos pés','Segure a barra com as costas retas e o peito aberto','Suba estendendo joelhos e quadril juntos'], array['Aprenda com o personal antes de usar carga','Nunca suba com a coluna curvada']),
  ('afundo', 'Afundo com halteres', 'Pernas', 'Halteres', 'Quadríceps, glúteo', array['Dê um passo grande à frente','Desça até o joelho de trás chegar perto do chão','Suba empurrando o pé da frente'], array['Mantenha o tronco ereto','Não bata o joelho no chão']),
  ('bulgaro', 'Agachamento búlgaro', 'Pernas', 'Banco e halteres', 'Quadríceps, glúteo', array['Apoie o peito do pé de trás no banco','Desça dobrando o joelho da frente','Suba empurrando o calcanhar'], array['Ache o equilíbrio antes de usar carga','Joelho segue a direção do pé']),
  ('panturrilha', 'Panturrilha em pé', 'Pernas', 'Halteres ou máquina', 'Panturrilha', array['Fique em pé com os halteres ao lado do corpo','Suba na ponta dos pés','Desça devagar até apoiar o calcanhar'], array['Faça o movimento completo','Apoie-se se perder o equilíbrio']),
  ('elevacao_pelvica', 'Elevação pélvica', 'Glúteos', 'Banco e barra', 'Glúteo, posterior de coxa', array['Apoie as costas no banco e a barra sobre o quadril','Suba o quadril até alinhar com os joelhos','Desça controlando'], array['Use proteção na barra','Não arqueie a lombar no alto']),
  ('cadeira_abdutora', 'Cadeira abdutora', 'Glúteos', 'Cadeira abdutora', 'Glúteo médio', array['Sente com as costas apoiadas e os joelhos contra as almofadas','Abra as pernas','Feche devagar'], array['Não use impulso','Mantenha o quadril no banco']),
  ('cadeira_adutora', 'Cadeira adutora', 'Glúteos', 'Cadeira adutora', 'Parte interna da coxa', array['Sente com as pernas abertas contra as almofadas','Feche as pernas','Abra devagar'], array['Não abra além do confortável','Não deixe o peso bater']),
  ('abdominal', 'Abdominal supra', 'Abdômen', 'Colchonete', 'Abdômen', array['Deite com os joelhos dobrados e as mãos atrás da cabeça','Tire os ombros do chão contraindo o abdômen','Desça devagar'], array['Não puxe o pescoço','Solte o ar na subida']),
  ('infra', 'Elevação de pernas', 'Abdômen', 'Colchonete', 'Abdômen inferior', array['Deite com as pernas estendidas','Suba as pernas até a vertical','Desça sem tocar o chão'], array['Mantenha a lombar no chão','Dobre os joelhos se ficar pesado']),
  ('prancha', 'Prancha', 'Abdômen', 'Colchonete', 'Abdômen, lombar', array['Apoie antebraços e pontas dos pés','Mantenha o corpo em linha reta','Respire e segure pelo tempo da ficha'], array['Não deixe o quadril cair nem subir','Pare se sentir dor na lombar']),
  ('esteira', 'Esteira', 'Cardio', 'Esteira', 'Pernas, condicionamento', array['Comece devagar por alguns minutos','Aumente a velocidade aos poucos','Diminua o ritmo antes de parar'], array['Prenda a trava de segurança','Não desça com a esteira andando']),
  ('supino_halteres', 'Supino reto com halteres', 'Peito', 'Banco reto e halteres', 'Peito, tríceps, ombro', array['Deite com um halter em cada mão ao lado do peito','Empurre para cima até quase estender os braços','Desça devagar até sentir o peito alongar'], array['Mantenha os punhos retos','Peça ajuda para pegar halteres pesados']),
  ('pullover', 'Pullover com halter', 'Costas', 'Banco reto e halter', 'Costas, peito', array['Deite e segure um halter com as duas mãos acima do peito','Leve o halter para trás da cabeça com os cotovelos levemente dobrados','Volte pelo mesmo caminho'], array['Desça só até onde for confortável para o ombro','Não arqueie a lombar']),
  ('paralelas', 'Mergulho nas paralelas', 'Tríceps', 'Barras paralelas', 'Tríceps, peito', array['Apoie-se nas barras com os braços estendidos','Desça dobrando os cotovelos até cerca de 90 graus','Empurre e volte ao alto'], array['Não desça além do confortável para o ombro','Use a máquina assistida se precisar']),
  ('triceps_coice', 'Tríceps coice', 'Tríceps', 'Halteres', 'Tríceps', array['Incline o tronco e leve os cotovelos para junto do corpo','Estenda os braços para trás','Volte devagar'], array['Só o antebraço se move','Mantenha as costas retas']),
  ('pulldown', 'Pulldown com braços estendidos', 'Costas', 'Polia alta', 'Costas', array['Segure a barra com os braços quase estendidos','Puxe em arco até as coxas','Suba controlando'], array['Não dobre os cotovelos para compensar','Mantenha o tronco parado']),
  ('pullover_polia', 'Pullover na polia', 'Costas', 'Polia alta e corda', 'Costas', array['Segure a corda, dê um passo para trás e incline o tronco com os braços à frente da cabeça','Puxe em arco até o lado das coxas, levantando o tronco','Volte devagar até sentir as costas alongarem'], array['Mantenha os cotovelos só levemente dobrados','Não arredonde as costas']),
  ('face_pull', 'Face pull', 'Ombros', 'Polia alta e corda', 'Ombro posterior, trapézio', array['Segure a corda na altura do rosto','Puxe em direção ao rosto abrindo os cotovelos','Volte devagar'], array['Use carga leve','Não jogue o corpo para trás']),
  ('remada_alta', 'Remada alta', 'Ombros', 'Barra', 'Ombro, trapézio', array['Segure a barra à frente das coxas','Suba a barra rente ao corpo, com os cotovelos à frente das mãos','Desça devagar'], array['Não passe da linha do peito','Troque o exercício se sentir dor no ombro']),
  ('agachamento_sumo', 'Agachamento sumô com halter', 'Pernas', 'Halter', 'Parte interna da coxa, glúteo, quadríceps', array['Abra bem os pés, com as pontas para fora','Desça segurando o halter entre as pernas','Suba apertando o glúteo'], array['Joelhos seguem a direção dos pés','Mantenha o tronco ereto']),
  ('cadeira_flexora', 'Cadeira flexora', 'Pernas', 'Cadeira flexora', 'Posterior de coxa', array['Ajuste o encosto e apoie o rolo atrás dos tornozelos','Puxe o rolo para baixo dobrando os joelhos','Volte devagar'], array['Não tire o quadril do banco','Não solte o peso na volta']),
  ('panturrilha_sentado', 'Panturrilha sentado', 'Pernas', 'Máquina ou barra', 'Panturrilha', array['Sente com o peso apoiado sobre as coxas','Suba os calcanhares o máximo que puder','Desça devagar'], array['Faça o movimento completo','Proteja as coxas do contato com a barra']),
  ('gluteo_coice', 'Glúteo quatro apoios', 'Glúteos', 'Colchonete', 'Glúteo, posterior de coxa', array['Apoie mãos e joelhos no chão','Leve uma perna para trás e para cima com o joelho dobrado','Volte sem encostar o joelho e troque de lado ao fim'], array['Não arqueie a lombar','Mantenha o abdômen firme']),
  ('lombar', 'Extensão lombar no banco', 'Costas', 'Banco romano', 'Lombar, glúteo', array['Apoie o quadril no banco e prenda os pés','Desça o tronco com as costas retas','Suba até alinhar o corpo'], array['Não passe da linha do corpo na subida','Faça devagar, sem impulso']),
  ('abdominal_bicicleta', 'Abdominal bicicleta', 'Abdômen', 'Colchonete', 'Abdômen, oblíquos', array['Deite com as mãos atrás da cabeça e tire os ombros do chão','Traga um joelho enquanto estende a outra perna','Alterne em ritmo controlado'], array['Não puxe o pescoço','Mantenha a lombar no chão']),
  ('escalador', 'Escalador', 'Cardio', 'Peso do corpo', 'Abdômen, pernas, condicionamento', array['Fique na posição de flexão','Traga um joelho em direção ao peito','Troque as pernas em ritmo constante'], array['Não deixe o quadril subir','Mantenha as mãos abaixo dos ombros']),
  ('polichinelo', 'Polichinelo', 'Cardio', 'Peso do corpo', 'Corpo todo, condicionamento', array['Comece em pé com os braços ao lado do corpo','Salte abrindo as pernas e subindo os braços','Volte à posição inicial'], array['Caia com os joelhos levemente dobrados','Faça sem salto se tiver dor no joelho']),
  ('eliptico', 'Elíptico', 'Cardio', 'Elíptico', 'Pernas, condicionamento', array['Suba no aparelho e segure as alças','Mova pernas e braços em ritmo constante','Reduza o ritmo nos minutos finais'], array['Mantenha o tronco ereto','Não tire os pés dos pedais em movimento']),
  ('bicicleta', 'Bicicleta ergométrica', 'Cardio', 'Bicicleta', 'Pernas, condicionamento', array['Ajuste o banco na altura do quadril','Pedale em ritmo constante','Reduza o ritmo nos minutos finais'], array['O joelho não deve esticar por completo embaixo','Mantenha os ombros soltos'])
on conflict (animacao) where academia_id is null do nothing;

notify pgrst, 'reload schema';
