-- =====================================================================
-- FJK - GESTÃO PISCICULTURA  |  Banco de dados (Supabase / PostgreSQL)
-- Rodar uma única vez no SQL Editor do projeto Supabase.
-- =====================================================================
-- Estrutura: uma tabela "registros" guarda todos os cadastros e lançamentos,
-- com os mesmos nomes de tabela e de campo do Meu Pescado (dentro de "dados").
-- Exemplos de "tipo": viveiros (tanques), linha1 (linhas), lote, pesagem
-- (biometria), nutri__o (nutrição), mortalidade, transferencia_tanque, despesca,
-- lotevendidos, calcario, analiseagua, estoque, controleestoque, custos2,
-- fluxocaixa, conta_bancaria, parceiros1, user, recibo, pedidos, config.

create table if not exists public.registros (
  tipo          text        not null,
  id            text        not null,
  dados         jsonb       not null default '{}'::jsonb,
  excluido      boolean     not null default false,
  atualizado_em timestamptz not null default now(),
  atualizado_por text,
  primary key (tipo, id)
);

create index if not exists registros_tipo_atual_idx on public.registros (tipo, atualizado_em desc);
create index if not exists registros_lote_idx  on public.registros ((dados->>'fk_lote'));
create index if not exists registros_data_idx  on public.registros (tipo, (dados->>'data'));

-- Regra: entre aparelhos vale sempre a informação enviada por último.
-- Um aparelho com dado mais antigo não sobrescreve o que já está no banco.
create or replace function public.registros_ultimo_vale()
returns trigger language plpgsql as $$
begin
  if tg_op = 'UPDATE' and new.atualizado_em < old.atualizado_em then
    return old;
  end if;
  return new;
end $$;

drop trigger if exists trg_registros_ultimo_vale on public.registros;
create trigger trg_registros_ultimo_vale
  before update on public.registros
  for each row execute function public.registros_ultimo_vale();

-- Histórico de alterações (backup automático de cada mudança)
create table if not exists public.registros_historico (
  hid        bigserial primary key,
  tipo       text not null,
  id         text not null,
  dados      jsonb,
  excluido   boolean,
  gravado_em timestamptz not null default now()
);

create or replace function public.registros_guardar_historico()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.registros_historico (tipo, id, dados, excluido)
  values (old.tipo, old.id, old.dados, old.excluido);
  return new;
end $$;

drop trigger if exists trg_registros_historico on public.registros;
create trigger trg_registros_historico
  after update on public.registros
  for each row when (old.dados is distinct from new.dados or old.excluido is distinct from new.excluido)
  execute function public.registros_guardar_historico();

-- Acesso: somente usuários logados (Supabase Auth, e-mail e senha).
-- A chave pública sozinha não lê nem grava nada. Os usuários são criados
-- pelo painel do Supabase (Authentication > Users), com o cadastro público
-- DESATIVADO (Authentication > Sign In / Providers > Allow new users to sign up).
-- Exclusão física não é permitida: o sistema marca "excluido = true".
alter table public.registros enable row level security;
alter table public.registros_historico enable row level security;

drop policy if exists "app le e grava" on public.registros;
drop policy if exists "logado le" on public.registros;
drop policy if exists "logado insere" on public.registros;
drop policy if exists "logado altera" on public.registros;
create policy "logado le" on public.registros
  for select to authenticated using (true);
create policy "logado insere" on public.registros
  for insert to authenticated with check (true);
create policy "logado altera" on public.registros
  for update to authenticated using (true) with check (true);

-- Histórico: gravado só pelo gatilho (security definer); usuários logados podem consultar.
drop policy if exists "app grava historico" on public.registros_historico;
drop policy if exists "logado le historico" on public.registros_historico;
create policy "logado le historico" on public.registros_historico
  for select to authenticated using (true);

revoke all on public.registros, public.registros_historico from anon;
revoke truncate, references, trigger, delete on public.registros, public.registros_historico from authenticated;
grant usage on schema public to authenticated;
grant select, insert, update on public.registros to authenticated;
grant select on public.registros_historico to authenticated;

-- Atualização em tempo real entre aparelhos
alter publication supabase_realtime add table public.registros;
