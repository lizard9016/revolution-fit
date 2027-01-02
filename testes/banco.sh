service postgresql start >/dev/null 2>&1; sleep 2
su postgres -c "psql -qc \"drop database if exists rf with (force)\" -c 'create database rf' -c \"alter user postgres password 'x'\""
for r in authenticator anon authenticated service_role; do su postgres -c "psql -qc 'drop role if exists $r'"; done
D=$(cd "$(dirname "$0")/.." && pwd); for f in testes/base.sql supabase/instalar.sql supabase/instalar.sql; do su postgres -c "psql -d rf -v ON_ERROR_STOP=1 -q" < $D/$f 2>&1 | grep -v 'already exists, skipping' ; done
su postgres -c "psql -d rf -qc 'alter table perfis alter column termos set default 1'" # nos testes os termos já vêm aceitos; acesso.py testa a tela
