-- =====================================================================
-- Gestão Piscicultura | Despesas recebidas da FJK Agropecuária
-- Rodar uma vez no SQL Editor (pode ser rodado de novo sem problema).
-- SÓ ACRESCENTA: não apaga nem altera tabela, coluna, função, regra ou dado que já existe.
--
-- As despesas recebidas ficam em public.registros, tipo 'desp_ext', id 'fjk_<id da origem>'.
-- Situação (dados.status): pend  aguardando aprovação   | aprov aprovada (criou lançamento no fluxo de caixa)
--                          vinc  ligada a um lançamento que já existia | recus recusada
--                          cancel retirada na origem    | subst substituída por outra despesa (pedidos que viraram uma nota)
-- dados.alteracao: mudança feita na origem depois da aprovação, esperando decisão do administrador.
-- =====================================================================

-- 1) Ninguém grava 'desp_ext' direto pelo site: só as funções abaixo.
drop policy if exists "fjk desp_ext insere so pela funcao" on public.registros;
create policy "fjk desp_ext insere so pela funcao" on public.registros as restrictive for insert to authenticated with check (tipo <> 'desp_ext');
drop policy if exists "fjk desp_ext altera so pela funcao" on public.registros;
create policy "fjk desp_ext altera so pela funcao" on public.registros as restrictive for update to authenticated using (tipo <> 'desp_ext') with check (tipo <> 'desp_ext');

-- 2) Gravação interna (mantém a regra "vale a última informação" e o histórico)
create or replace function public.fjk_grava(p_tipo text, p_id text, p_dados jsonb, p_por text, p_excluido boolean default false)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare ag timestamptz := clock_timestamp(); ant timestamptz; d jsonb; iso text;
begin
  select atualizado_em into ant from public.registros where tipo = p_tipo and id = p_id for update;
  if ant is not null and ant >= ag then ag := ant + interval '1 millisecond'; end if;
  iso := to_char(ag at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
  d := p_dados || jsonb_build_object('_id', p_id, 'Modified Date', iso);
  if not (d ? 'Created Date') then d := d || jsonb_build_object('Created Date', iso); end if;
  if p_excluido then d := d || jsonb_build_object('excluido', true, 'excluido_em', iso, 'excluido_por', p_por); end if;
  insert into public.registros (tipo, id, dados, excluido, atualizado_em, atualizado_por)
  values (p_tipo, p_id, d, p_excluido, ag, p_por)
  on conflict (tipo, id) do update set dados = excluded.dados, excluido = excluded.excluido, atualizado_em = excluded.atualizado_em, atualizado_por = excluded.atualizado_por;
  return d;
end $$;

-- soma (ou retira) um rateio do custo dos lotes
create or replace function public.fjk_custo_lotes(p_rateio jsonb, p_sinal int, p_por text)
returns void language plpgsql security definer set search_path to 'public' as $$
declare x jsonb; d jsonb;
begin
  for x in select value from jsonb_array_elements(case when jsonb_typeof(p_rateio) = 'array' then p_rateio else '[]'::jsonb end) order by value->>'l' loop
    select dados into d from public.registros where tipo = 'lote' and id = x->>'l' and not excluido for update;
    if d is null then continue; end if;
    perform public.fjk_grava('lote', x->>'l', d || jsonb_build_object('custo_total',
      round(coalesce(nullif(d->>'custo_total','')::numeric, 0) + p_sinal * coalesce((x->>'v')::numeric, 0), 2)), p_por);
  end loop;
end $$;

-- 3) Recebimento (chamado só pela função de servidor receber-despesas-fjk)
create or replace function public.fjk_receber_despesas(p_itens jsonb)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare
  it jsonb; novo jsonb; a jsonb; o jsonb; k text; ids text[]; n_ok int; soma numeric; fl jsonb; f text; fd jsonb;
  res jsonb := '[]'::jsonb; v_id text; st text; mudou boolean; por constant text := 'FJK Agropecuária';
begin
  if jsonb_typeof(p_itens) is distinct from 'array' then raise exception 'lista de despesas inválida'; end if;
  perform pg_advisory_xact_lock(hashtext('fjk_despesas'));
  for it in select value from jsonb_array_elements(p_itens) loop
    v_id := 'fjk_' || (it->>'id');
    select dados into a from public.registros where tipo = 'desp_ext' and id = v_id for update;

    -- retirada na origem (excluída, ou deixou de ser do centro de custo Piscicultura)
    if coalesce((it->>'excluido')::boolean, false) then
      if a is not null then
        st := a->>'status';
        if st in ('pend','recus') then
          a := public.fjk_grava('desp_ext', v_id, a || jsonb_build_object('status', 'cancel'), por);
        elsif st in ('aprov','vinc') and coalesce(a->'alteracao'->>'tipo','') <> 'exclusao' and not (a ? 'mantida_exclusao') then
          a := public.fjk_grava('desp_ext', v_id, a || jsonb_build_object('alteracao', jsonb_build_object('tipo', 'exclusao', 'em', now())), por);
        end if;
      end if;
      res := res || jsonb_build_array(jsonb_build_object('id', it->>'id', 'status', coalesce(a->>'status', 'cancel')));
      continue;
    end if;

    novo := jsonb_build_object('id_origem', it->>'id', 'origem', 'FJK', 'valor', round((it->>'valor')::numeric, 2), 'valor_nota', (it->>'valor_nota')::numeric,
      'data_emissao', it->>'data_emissao', 'fornecedor', it->>'fornecedor', 'fornecedor_doc', it->>'fornecedor_doc',
      'tipo_documento', it->>'tipo_documento', 'documento', it->>'documento', 'centro_custo', it->>'centro_custo', 'plano_contas', it->>'plano_contas',
      'operacao', it->>'operacao', 'fazenda', it->>'fazenda', 'observacao', it->>'observacao', 'parcelamento', it->>'parcelamento', 'itens', coalesce(it->'itens', '[]'::jsonb));

    if a is null then
      -- vários pedidos já recebidos que viraram uma nota só: não duplica o custo
      ids := array(select 'fjk_' || value from jsonb_array_elements_text(coalesce(it->'substitui', '[]'::jsonb)));
      st := 'pend'; fl := '[]'::jsonb;
      if coalesce(array_length(ids, 1), 0) > 0 then
        select count(*), sum((dados->>'valor')::numeric) into n_ok, soma from public.registros
          where tipo = 'desp_ext' and id = any(ids) and dados->>'status' = 'aprov' and coalesce(dados->'alteracao', 'null'::jsonb) = 'null'::jsonb;
        if n_ok = array_length(ids, 1) and abs(soma - (novo->>'valor')::numeric) < 0.005 then
          st := 'aprov';
          select jsonb_agg(z) into fl from public.registros r, jsonb_array_elements(r.dados->'fluxos') z where r.tipo = 'desp_ext' and r.id = any(ids);
          foreach k in array ids loop
            select dados into o from public.registros where tipo = 'desp_ext' and id = k;
            perform public.fjk_grava('desp_ext', k, o || jsonb_build_object('status', 'subst', 'substituida_por', v_id), por);
            novo := novo || jsonb_build_object('decidido_por', o->'decidido_por', 'decidido_em', o->'decidido_em', 'categoria', o->'categoria', 'divisao', o->'divisao');
          end loop;
          for f in select jsonb_array_elements_text(fl) loop
            select dados into fd from public.registros where tipo = 'fluxocaixa' and id = f and not excluido for update;
            if fd is not null then perform public.fjk_grava('fluxocaixa', f, fd || jsonb_build_object('numero_nota_fiscal', coalesce(novo->>'documento','')), por); end if;
          end loop;
        else
          foreach k in array ids loop
            select dados into o from public.registros where tipo = 'desp_ext' and id = k for update;
            if o->>'status' in ('pend','recus') then perform public.fjk_grava('desp_ext', k, o || jsonb_build_object('status', 'subst', 'substituida_por', v_id), por);
            elsif o->>'status' in ('aprov','vinc') then perform public.fjk_grava('desp_ext', k, o || jsonb_build_object('alteracao', jsonb_build_object('tipo', 'exclusao', 'substituida_por', v_id, 'em', now())), por); end if;
          end loop;
        end if;
      end if;
      a := public.fjk_grava('desp_ext', v_id, novo || jsonb_build_object('status', st, 'fluxos', fl, 'recebida_em', now()) || case when st = 'aprov' then jsonb_build_object('valor_aprovado', novo->'valor') else '{}'::jsonb end, por);
    else
      st := a->>'status';
      mudou := (a->>'valor')::numeric is distinct from (novo->>'valor')::numeric or a->>'data_emissao' is distinct from novo->>'data_emissao';
      if st in ('aprov','vinc') then
        if mudou then
          if (a->'alteracao'->'novo') is distinct from novo then
            a := public.fjk_grava('desp_ext', v_id, a || jsonb_build_object('alteracao', jsonb_build_object('tipo', 'valor', 'novo', novo, 'em', now())), por); end if;
        elsif not (a @> novo) or coalesce(a->'alteracao', 'null'::jsonb) <> 'null'::jsonb then
          -- mudou só documento/observação (ou a origem voltou ao que era): atualiza sem mexer no custo
          if st = 'aprov' and a->>'documento' is distinct from novo->>'documento' then
            for f in select jsonb_array_elements_text(a->'fluxos') loop
              select dados into fd from public.registros where tipo = 'fluxocaixa' and id = f and not excluido for update;
              if fd is not null then perform public.fjk_grava('fluxocaixa', f, fd || jsonb_build_object('numero_nota_fiscal', coalesce(novo->>'documento','')), por); end if;
            end loop;
          end if;
          a := public.fjk_grava('desp_ext', v_id, (a || novo) - 'alteracao', por);
        end if;
      elsif st = 'pend' then
        if not (a @> novo) then a := public.fjk_grava('desp_ext', v_id, a || novo, por); end if;
      elsif st = 'recus' then
        if mudou or a->>'centro_custo' is distinct from novo->>'centro_custo' then
          a := public.fjk_grava('desp_ext', v_id, a || novo || jsonb_build_object('status', 'pend', 'reenviada', true), por);
        elsif not (a @> novo) then a := public.fjk_grava('desp_ext', v_id, a || novo, por); end if;
      elsif st in ('cancel','subst') then
        a := public.fjk_grava('desp_ext', v_id, a || novo || jsonb_build_object('status', 'pend', 'fluxos', '[]'::jsonb), por);
      end if;
    end if;
    res := res || jsonb_build_array(jsonb_build_object('id', it->>'id', 'status', a->>'status'));
  end loop;
  return res;
end $$;

-- 4) Resposta para a FJK: situação de cada despesa
create or replace function public.fjk_situacao_despesas(p_desde timestamptz default null)
returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', dados->>'id_origem', 'status', dados->>'status', 'valor', (dados->>'valor')::numeric, 'motivo', dados->>'motivo',
    'decidido_por', dados->>'decidido_por', 'decidido_em', dados->>'decidido_em', 'alteracao', dados->'alteracao'->>'tipo', 'atualizado_em', atualizado_em) order by atualizado_em), '[]'::jsonb)
  from public.registros where tipo = 'desp_ext' and (p_desde is null or atualizado_em > p_desde) $$;

-- 5) Decisão do administrador (chamada pela tela "Despesas a aprovar"). Tudo ou nada, numa operação só.
create or replace function public.fjk_decidir_despesa(p_id text, p_acao text, p_dados jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare a jsonb; st text; fx jsonb; f text; fid text; cid constant text := 'conta_fjk_custos'; c jsonb; rat jsonb; soma numeric; v numeric; por text; parc text; motivo text; n int;
begin
  if public.gp_nivel() is distinct from 'admin' then raise exception 'Somente o administrador aprova as despesas recebidas.'; end if;
  por := coalesce(nullif(p_dados->>'usuario',''), auth.jwt()->>'email');
  perform pg_advisory_xact_lock(hashtext('fjk_despesas'));
  select dados into a from public.registros where tipo = 'desp_ext' and id = p_id and not excluido for update;
  if a is null then raise exception 'Despesa não encontrada.'; end if;
  st := a->>'status'; v := (a->>'valor')::numeric;

  if p_acao in ('aprovar','vincular','recusar') then
    if st <> 'pend' then raise exception 'Esta despesa já foi decidida por outra pessoa. Atualize a tela.'; end if;
    -- a origem pode ter corrigido o valor enquanto a janela estava aberta
    if p_acao <> 'recusar' and round((p_dados->>'valor')::numeric, 2) is distinct from v then raise exception 'O valor desta despesa mudou na FJK. Abra de novo para conferir.'; end if;
  end if;

  if p_acao = 'aprovar' then
    if coalesce(p_dados->>'subcategoria','') = '' then raise exception 'Escolha a categoria.'; end if;
    rat := coalesce(p_dados->'rateio', '[]'::jsonb);
    if p_dados->>'subcategoria' in ('Estoque','Doação') then
      if jsonb_array_length(rat) > 0 then raise exception 'Esta categoria não é rateada.'; end if;
    else
      select coalesce(sum((x->>'v')::numeric), 0), count(*) into soma, n from jsonb_array_elements(rat) x;
      if n = 0 then raise exception 'Escolha os tanques do rateio.'; end if;
      if soma <> v then raise exception 'O rateio (%) não fecha com o valor da despesa (%).', soma, v; end if;
      if exists (select 1 from jsonb_array_elements(rat) x where not exists (select 1 from public.registros r where r.tipo = 'lote' and r.id = x->>'l' and not r.excluido)) then raise exception 'Há lote do rateio que não existe mais. Abra de novo.'; end if;
    end if;
    parc := nullif(p_dados->>'fk_parceiro','');
    if parc is null and coalesce(p_dados->>'novo_parceiro','') <> '' then
      parc := 'fjkp_' || replace(gen_random_uuid()::text, '-', '');
      perform public.fjk_grava('parceiros1', parc, jsonb_build_object('nome', p_dados->>'novo_parceiro', 'os_tipo_parceiro', 'Fornecedor de insumos', 'cnpj', coalesce(a->>'fornecedor_doc',''), 'ativo', true), por);
    end if;
    -- conta à parte: a despesa já é paga pela FJK, então não mexe no saldo das contas da piscicultura
    if not exists (select 1 from public.registros where tipo = 'conta_bancaria' and id = cid) then
      perform public.fjk_grava('conta_bancaria', cid, jsonb_build_object('nome_conta', 'Pago pela FJK Agropecuária', 'banco', '', 'os_tipo_conta', 'Outro', 'saldo', 0, 'padrao', false, 'externa', true), por);
    end if;
    fid := 'fjkd_' || replace(gen_random_uuid()::text, '-', '');
    fx := jsonb_build_object('os_tipo_fluxo', 'Saída', 'os_status', 'Pago', 'os_categoria', p_dados->>'categoria', 'subcategoria', p_dados->>'subcategoria',
      'valor', v, 'data_entrada', a->>'data_emissao', 'data_cobranca', a->>'data_emissao', 'data_pagamento', a->>'data_emissao', 'fk_parceiro', parc, 'fk_conta_bancaria', cid,
      'numero_nota_fiscal', coalesce(a->>'documento',''), 'descricao', coalesce(p_dados->>'descricao',''), 'fk_desp_ext', p_id, 'criado_por', por,
      'rateio', rat, 'fk_lote', (select coalesce(jsonb_agg(x->'l'), '[]'::jsonb) from jsonb_array_elements(rat) x), 'valor_rateado', case when jsonb_array_length(rat) > 0 then v else 0 end);
    if jsonb_array_length(rat) > 0 then fx := fx || jsonb_build_object('os_tipoDivisao', p_dados->>'divisao'); end if;
    perform public.fjk_grava('fluxocaixa', fid, fx, por);
    perform public.fjk_custo_lotes(rat, 1, por);
    a := a || jsonb_build_object('status', 'aprov', 'fluxos', jsonb_build_array(fid), 'categoria', p_dados->>'subcategoria', 'divisao', p_dados->>'divisao', 'fk_parceiro', parc, 'motivo', null, 'valor_aprovado', v);

  elsif p_acao = 'vincular' then
    f := p_dados->>'fluxo';
    if not exists (select 1 from public.registros where tipo = 'fluxocaixa' and id = f and not excluido and dados->>'os_tipo_fluxo' = 'Saída') then raise exception 'Lançamento não encontrado.'; end if;
    if exists (select 1 from public.registros where tipo = 'desp_ext' and dados->>'status' in ('aprov','vinc') and dados->'fluxos' ? f) then raise exception 'Este lançamento já está ligado a outra despesa da FJK.'; end if;
    a := a || jsonb_build_object('status', 'vinc', 'fluxos', jsonb_build_array(f), 'motivo', null, 'valor_aprovado', v);

  elsif p_acao = 'recusar' then
    motivo := trim(coalesce(p_dados->>'motivo','')); if motivo = '' then raise exception 'Informe o motivo.'; end if;
    a := a || jsonb_build_object('status', 'recus', 'motivo', motivo);

  elsif p_acao in ('desfazer','aceitar') then
    -- desfazer: volta para aprovação | aceitar: aceita a mudança da origem (novo valor volta para aprovar; retirada sai do custo)
    if p_acao = 'aceitar' and coalesce(a->'alteracao', 'null'::jsonb) = 'null'::jsonb then raise exception 'Não há alteração para aceitar.'; end if;
    if st not in ('aprov','vinc','recus') then raise exception 'Esta despesa não está decidida.'; end if;
    if st = 'aprov' then
      for f in select jsonb_array_elements_text(coalesce(a->'fluxos', '[]'::jsonb)) loop
        select dados into fx from public.registros where tipo = 'fluxocaixa' and id = f and not excluido for update;
        if fx is not null then
          perform public.fjk_custo_lotes(fx->'rateio', -1, por);
          perform public.fjk_grava('fluxocaixa', f, fx, por, true);
        end if;
      end loop;
    end if;
    if a->'alteracao'->>'tipo' = 'exclusao' then a := a || jsonb_build_object('status', case when a->'alteracao' ? 'substituida_por' then 'subst' else 'cancel' end);
    else a := a || coalesce(a->'alteracao'->'novo', '{}'::jsonb) || jsonb_build_object('status', 'pend'); end if;
    a := (a || jsonb_build_object('fluxos', '[]'::jsonb, 'motivo', null)) - 'alteracao' - 'mantida' - 'mantida_exclusao' - 'valor_aprovado';

  elsif p_acao = 'manter' then
    if coalesce(a->'alteracao', 'null'::jsonb) = 'null'::jsonb then raise exception 'Não há alteração para decidir.'; end if;
    -- mantém o custo como foi aprovado e guarda os dados novos para não perguntar de novo
    a := (a || coalesce(a->'alteracao'->'novo', '{}'::jsonb) || case when a->'alteracao'->>'tipo' = 'exclusao' then '{"mantida": true, "mantida_exclusao": true}'::jsonb else '{"mantida": true}'::jsonb end) - 'alteracao';
  else raise exception 'Ação inválida.'; end if;

  a := a || jsonb_build_object('decidido_por', por, 'decidido_em', now(),
    'hist', coalesce(a->'hist', '[]'::jsonb) || jsonb_build_array(jsonb_build_object('acao', p_acao, 'por', por, 'em', now(), 'motivo', nullif(p_dados->>'motivo',''))));
  return public.fjk_grava('desp_ext', p_id, a, por);
end $$;

-- 6) Permissões: o site só chama a decisão; o recebimento e a consulta, só o servidor
revoke all on function public.fjk_grava(text,text,jsonb,text,boolean) from public, anon, authenticated;
revoke all on function public.fjk_custo_lotes(jsonb,int,text) from public, anon, authenticated;
revoke all on function public.fjk_receber_despesas(jsonb) from public, anon, authenticated;
revoke all on function public.fjk_situacao_despesas(timestamptz) from public, anon, authenticated;
revoke all on function public.fjk_decidir_despesa(text,text,jsonb) from public, anon;
grant execute on function public.fjk_receber_despesas(jsonb) to service_role;
grant execute on function public.fjk_situacao_despesas(timestamptz) to service_role;
grant execute on function public.fjk_decidir_despesa(text,text,jsonb) to authenticated;
notify pgrst, 'reload schema';
