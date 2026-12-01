-- =====================================================================
-- FJK - GESTÃO PISCICULTURA  |  Módulo VENDA DIRETA (pasta venda-direta/)
-- Rodar uma única vez no SQL Editor do Supabase (depois do schema.sql).
-- =====================================================================
-- Os lançamentos da venda direta usam a mesma tabela "registros":
--   tipo 'vd_vendas', 'vd_receb', 'vd_ajustes', 'vd_bags', 'vd_doacoes',
--   'vd_custos', 'vd_repasses' (um registro por linha) e 'vd_cad' (cadastros,
--   id 'cadastros'). Nada novo é preciso para eles: valem as mesmas regras de
--   login, "vale o último", histórico e exclusão lógica do schema.sql.
-- Aqui só se cria o número sequencial dos títulos de venda (nunca repete,
-- mesmo com vários celulares lançando ao mesmo tempo).

create sequence if not exists public.vd_titulo_seq;

create or replace function public.vd_proximo_titulo()
returns bigint language sql security definer set search_path = public as $$
  select nextval('public.vd_titulo_seq')
$$;

revoke all on function public.vd_proximo_titulo() from public, anon;
grant execute on function public.vd_proximo_titulo() to authenticated;
