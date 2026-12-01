
/* =====================================================================
   NAVEGAÇÃO
   ===================================================================== */
let tela='inicio',relPai='gest';
const ICO_REDE=(document.querySelector('.icoRede')||{}).outerHTML||'🐟';
/* menu igual ao Gestão de Tratos: tela inicial › Operacional / Gestão › telas */
const TITULOS={inicio:'Venda direta',oper:'Operacional',gest:'Gestão',vend:'Vender',rec:'Receber',desp:'Despescar',gdoa:'Doações',ver:'Resumo do dia',despescas:'Despescas',gdesp:'Despescas efetivadas',vendas:'Vendas',gvend:'Vendas efetivadas',greceb:'Recebimentos',gcli:'Clientes',extr:'Extrato',gcob:'Cobrança',gfech:'Despescas',gcust:'Despesas',gacer:'Acerto',gpeix:'Peixes e Tanques',gres:'Resumo',grel:'Relatórios',gconf:'Configurações'};
const ICONES={oper:'🐟',gest:'📊',vend:'⚖️',rec:'💰',desp:ICO_REDE,despescas:ICO_REDE,gdesp:'📋',ver:'📋',gdoa:'🎁',vendas:'🧾',gvend:'🧾',greceb:'📒',gcli:'👥',extr:'📄',gcob:'⏰',gfech:'📦',gcust:'💸',gacer:'🤝',gpeix:'🐠',gres:'📋',grel:'📈',gconf:'⚙️'};
const PAI={oper:'inicio',gest:'inicio',ver:'inicio',vendas:'inicio',vend:'vendas',greceb:'vendas',rec:'inicio',desp:'despescas',despescas:'inicio',gdesp:'despescas',gdoa:'vendas',gvend:'vendas',gcli:'vendas',extr:'gcli',gcob:'vendas',gfech:'gest',gcust:'vendas',gacer:'gest',gpeix:'gest',gres:'gest',gconf:'gest'};
const paiDe=t=>t==='grel'?relPai:(PAI[t]||'inicio');
const DA_GESTAO=['gest','gdesp','greceb','gdoa','gvend','gcli','extr','gcob','gfech','gcust','gacer','gpeix','gres','grel','gconf'];
const FORMS=['vend','rec','desp','gdoa']; // telas de lançamento: não redesenha sozinha enquanto a pessoa digita
const ENTRAR={},RENDER={},ACOES={},CAMPOS={};
let manterForm=false;
function caminho(t){const c=[];let x=t;while(x&&x!=='inicio'){c.unshift(x);x=paiDe(x)}return c}
function ir(t){
  document.querySelectorAll('.fundo').forEach(x=>x.remove());
  tela=t;document.body.classList.toggle('naInicio',t==='inicio');
  document.querySelectorAll('.tela').forEach(e=>e.hidden=e.id!=='t-'+t);
  $('titulo').textContent=t==='inicio'?'Venda direta':t==='grel'&&relPai==='inicio'?'Relatórios do dia':(TITULOS[t]||'Venda direta');
  const bar=$('barra'),c=caminho(t);bar.hidden=t==='inicio';
  if(!bar.hidden)$('barraTxt').innerHTML='☰ '+(t==='grel'&&relPai==='inicio'?'📤 Relatórios do dia':c.map(x=>`${ICONES[x]||''} ${esc(TITULOS[x])}`).join(' › '));
  if(t==='inicio'){cadLiberado=false;marcaQuem()}
  else if(ENTRAR[t]&&!manterForm)ENTRAR[t]();
  manterForm=false;render();window.scrollTo(0,0);
}
function render(){if(RENDER[tela])RENDER[tela]();statusNuvem()}
const ocupado=()=>FORMS.concat(['gcust','gacer','gpeix','gconf']).includes(tela)||['INPUT','TEXTAREA','SELECT'].includes((document.activeElement||{}).tagName);
/* tela inicial: cada botão com a sua senha */
async function entrar(m){
  const TIT={despescas:'Despescas',vendas:'Vendas',rec:'Receber',ver:'Resumo do dia'},SK={despescas:'desp'};
  if(TIT[m]){if(!await pedirSenhaTec('Senha — '+TIT[m],SK[m]||m))return;if(['rec','desp'].includes(m)&&!quem()){escolherQuem(()=>ir(m));return}ir(m);return}
  if(m==='gest'){if(await pedirSenhaTec('Senha da Gestão','gest')){cadLiberado=true;ir('gest')}return}
}
document.querySelectorAll('[data-modo]').forEach(b=>b.onclick=()=>entrar(b.dataset.modo));
document.addEventListener('click',e=>{const b=e.target.closest('[data-ir]');if(!b)return;const t=b.dataset.ir;if(t==='grel')relPai='gest';if(['vend','rec','desp'].includes(t)&&!quem()){escolherQuem(()=>ir(t));return}ir(t)});
$('btnVoltar').onclick=()=>ir(paiDe(tela));
$('barraVoltar').onclick=()=>ir(paiDe(tela));
/* ações e campos das telas (data-a = botão, data-f = campo) */
$('wrap').addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const a=b.dataset.a;
  if(a==='quem'){escolherQuem(render);return}
  const f=(ACOES[tela]||{})[a];if(f){e.preventDefault();f(b.dataset.v,b,e)}});
['input','change'].forEach(ev=>$('wrap').addEventListener(ev,e=>{const el=e.target.closest('[data-f]');if(!el)return;const f=CAMPOS[tela];if(f)f(el.dataset.f,el,ev)}));
$('wrap').addEventListener('keydown',e=>{if(e.key!=='Enter')return;const el=e.target.closest('[data-enter]');if(!el)return;e.preventDefault();const f=(ACOES[tela]||{})[el.dataset.enter];if(f)f(el.dataset.v,el,e)});
/* relógio dos registros recentes (5 min para editar sem senha) */
setInterval(()=>{document.querySelectorAll('.relogio[data-em]').forEach(s=>{const r=restante({em:s.dataset.em});s.textContent=r>0?mmss(r):'encerrado';if(!r){const p=s.closest('.pendItem');if(p)p.querySelectorAll('button').forEach(x=>x.disabled=true)}})},1000);

/* ---------- peças comuns ---------- */
const dataHtml=(f,v,tit='Data')=>`<div class="passo">${tit?`<label>${tit}</label>`:''}<div class="dataLinha ${v!==chaveDia()?'outra':''}"><input type="date" data-f="${f}" value="${v}"></div>${v!==chaveDia()?`<p class="note" style="color:var(--warn)">⚠️ Data diferente de hoje (${nomeDia(v)})</p>`:''}</div>`;
function despHtml(k){const d=despescaDaData(k,false);
  return `<div class="resumoSel" style="display:flex;justify-content:space-between;gap:8px;align-items:center"><span>📦 ${esc(d?d.descricao:descSemana(k))}</span>${d&&d.encerrada?'<span class="estado fechada">ENCERRADA</span>':'<span class="estado aberta">ABERTA</span>'}</div>${d&&d.encerrada?'<p class="note" style="color:var(--bad)">Esta despesca está encerrada: não aceita lançamentos. Para lançar, reabra em Gestão → Fechamento.</p>':''}`}
const despFechada=k=>{const d=despescaDaData(k,false);return !!(d&&d.encerrada)};
function clientesGrade(busca,sel,opc={}){
  let l=ativos(cad.clientes).filter(c=>opc.doacao?c.doacao:(c.cliente!==false));
  const q=semAcento(busca);if(q)l=l.filter(c=>semAcento(c.nome+' '+(c.apelido||'')+' '+(c.cidade||'')+' '+(c.bairro||'')).includes(q));
  const pos={};l.forEach(c=>pos[c.id]=posicao(c.id));
  if(opc.porSaldo)l.sort((a,b)=>pos[b.id].aberto-pos[a.id].aberto||ordTxt(a.nome,b.nome));else l.sort((a,b)=>ordTxt(a.nome,b.nome));
  const tot=l.length;l=l.slice(0,q?60:200);
  /* caixa de seleção: digita o nome e a lista vai mostrando os clientes parecidos; toca para escolher */
  return `<div class="combo cliCombo"><input type="text" data-f="busca" value="${esc(busca||'')}" placeholder="Digite o nome do cliente" autocomplete="off" autocapitalize="characters"><button type="button" class="comboSeta cliSeta" aria-label="Abrir lista">▾</button>
  <div class="comboLista" ${q?'':'hidden'}>${l.length?l.map(c=>{const p=pos[c.id];return `<button type="button" data-a="cli" data-v="${c.id}" class="${c.id===sel?'sel':''} ${p.vencido>0?'venc':''}">${esc(c.nome)}<small>${[c.apelido,c.cidade].filter(Boolean).map(esc).join(' · ')}${c.apelido||c.cidade?' · ':''}${p.aberto>0.004?(p.vencido>0?'⚠️ vencido ':'')+fmtR(p.aberto):'sem débito'}</small></button>`}).join('')+(tot>l.length?`<div class="note" style="padding:8px 14px">Mostrando ${l.length} de ${tot}. Digite mais letras.</div>`:''):`<div class="note" style="padding:10px 14px">${q?'Nenhum cliente com esse nome.':'Nenhum cliente cadastrado.'}</div>`}</div></div>`;
}
function atualizaBusca(el,html){/* atualiza só a lista, mantendo o cursor no campo */
  const lista=el.closest('.combo')&&el.closest('.combo').querySelector('.comboLista');if(!lista)return;const t=document.createElement('div');t.innerHTML=html;const n=t.querySelector('.comboLista');lista.innerHTML=n?n.innerHTML:'';lista.hidden=false}
document.addEventListener('focusin',e=>{const i=e.target;if(i.matches&&i.matches('.cliCombo input')){const l=i.parentNode.querySelector('.comboLista');if(l)l.hidden=false}});
document.addEventListener('click',e=>{const s=e.target.closest('.cliSeta');if(s){const l=s.parentNode.querySelector('.comboLista');if(l)l.hidden=!l.hidden;return}
  document.querySelectorAll('.cliCombo .comboLista').forEach(l=>{if(!l.hidden&&!l.parentNode.contains(e.target))l.hidden=true})});
function formCliente(c,ok){
  const n=!c;c=c||{prazo:cad.params.prazo,cliente:true};
  janela(`<h3>${n?'👤 Novo cliente':'✏️ Editar cliente'}</h3>
   <div><label>Nome *</label><input type="text" id="cN" value="${esc(c.nome||'')}"></div>
   <div><label>Apelido</label><input type="text" id="cA" value="${esc(c.apelido||'')}"></div>
   <div><label>Telefone / WhatsApp</label><input type="text" id="cT" inputmode="tel" value="${esc(c.tel||'')}" placeholder="(94) 99999-9999"></div>
   <div class="datas"><div><label>Cidade</label><input type="text" id="cC" value="${esc(c.cidade||'')}"></div><div><label>Bairro</label><input type="text" id="cB" value="${esc(c.bairro||'')}"></div></div>
   <div class="datas"><div><label>Prazo de pagamento (dias)</label><input type="number" id="cP" inputmode="numeric" value="${esc(c.prazo??cad.params.prazo)}"></div><div><label>CPF / CNPJ</label><input type="text" id="cD" value="${esc(c.doc||'')}"></div></div>
   <label class="opcao"><input type="checkbox" id="cCl" ${c.cliente!==false?'checked':''}> É cliente (compra peixe)</label>
   <label class="opcao"><input type="checkbox" id="cDo" ${c.doacao?'checked':''}> Recebe doação</label>
   <div><label>Observação</label><input type="text" id="cO" value="${esc(c.obs||'')}"></div>
   <div class="row"><button id="jC">Cancelar</button><button class="primary" id="jO">Salvar</button></div>`,(j,fechar)=>{
    setTimeout(()=>j.querySelector('#cN').focus(),60);
    j.querySelector('#jC').onclick=fechar;
    j.querySelector('#jO').onclick=()=>{const nome=j.querySelector('#cN').value.trim().toUpperCase();if(!nome){toast('Informe o nome');return}
      const dup=cad.clientes.find(x=>x.id!==c.id&&semAcento(x.nome)===semAcento(nome)&&!x.inativo);if(dup){toast('Já existe cliente com esse nome');return}
      Object.assign(c,{nome,apelido:j.querySelector('#cA').value.trim(),tel:j.querySelector('#cT').value.trim(),cidade:j.querySelector('#cC').value.trim(),bairro:j.querySelector('#cB').value.trim(),
        prazo:Math.max(0,parseInt(j.querySelector('#cP').value)||0),doc:j.querySelector('#cD').value.trim(),cliente:j.querySelector('#cCl').checked,doacao:j.querySelector('#cDo').checked,obs:j.querySelector('#cO').value.trim()});
      if(n){c.id='cl-'+uid();c.precos={};cad.clientes.push(c)}toque(c);salvarCad(n?'Cliente cadastrado':'Cliente salvo');fechar();ok&&ok(c)};
  });
}
/* alerta de inadimplência ao escolher o cliente na venda */
function checarInadimplente(c,ok){
  const p=posicao(c.id);if(!cad.params.alerta||p.vencido<=0){ok();return}
  janela(`<h3>⚠️ Cliente com título vencido</h3>
    <div class="kv"><div><span>Cliente</span><b>${esc(nomeCli(c))}</b></div><div><span>Vencido</span><b class="neg">${fmtR(p.vencido)}</b></div><div><span>Maior atraso</span><b class="neg">${p.maiorAtraso} dias</b></div><div><span>Total em aberto</span><b>${fmtR(p.aberto)}</b></div></div>
    <table class="tabela"><tr><th>Título</th><th>Venc.</th><th class="r">Aberto</th></tr>${p.vencidos.slice(0,6).map(t=>`<tr><td>${esc(t.tipo==='VENDA'?numCurto(t.rec):'Ajuste')}</td><td>${fmtData(t.venc)}</td><td class="r">${fmtR(t.aberto)}</td></tr>`).join('')}</table>
    ${cad.params.bloquear?'<p class="note" style="color:var(--bad)">Venda bloqueada para cliente inadimplente — só continua com a senha.</p>':''}
    <div class="row"><button id="jN">Voltar</button><button class="primary" id="jS" style="background:var(--bad);border-color:var(--bad)">${cad.params.bloquear?'🔒 Liberar com senha':'Continuar mesmo assim'}</button></div>`,(j,fechar)=>{
    j.querySelector('#jN').onclick=fechar;
    j.querySelector('#jS').onclick=async()=>{fechar();if(cad.params.bloquear){if(await pedirSenhaTec('Senha da Gestão para liberar a venda','gest'))ok()}else ok()};
  },'alerta');
}
function escolherClasse(ok){
  const prods=ativos(cad.produtos);
  janela(`<h3>🐟 Peixe e classificação</h3><div id="jP" class="escolha">${prods.map(p=>`<button data-p="${p.id}">${esc(p.nome)}</button>`).join('')}</div><div id="jCl"></div><button id="jF">Fechar</button>`,(j,fechar)=>{
    const mostra=pid=>{j.querySelectorAll('[data-p]').forEach(b=>b.classList.toggle('sel',b.dataset.p===pid));
      const cs=classesDo(pid);j.querySelector('#jCl').innerHTML=cs.length?`<label>Classificação</label><div class="escolha eq" style="grid-template-columns:repeat(2,1fr)">${cs.map(c=>`<button data-c="${c.id}">${esc(c.nome)}${c.preco?`<small>ref. ${fmtR(c.preco)}/kg</small>`:''}</button>`).join('')}</div>`:'<div class="vazio">Sem classificação cadastrada para este peixe (Gestão → Peixes e Tanques).</div>';
      j.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{fechar();ok(classePorId(b.dataset.c))})};
    j.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>mostra(b.dataset.p));
    if(prods.length===1)mostra(prods[0].id);
    j.querySelector('#jF').onclick=fechar;
  });
}

/* =====================================================================
   VENDER
   ===================================================================== */
let fv=null;
function fvNovo(){return{editId:null,data:chaveDia(),cliId:null,itens:[],ia:-1,cond:'A PRAZO',venc:'',vencManual:false,recebido:true,nf:'',obs:'',busca:''}}
function rascV(){if(fv&&!fv.editId)gravar(K.rascV,fv)}
ENTRAR.vend=()=>{fv=fvNovo();const r=ler(K.rascV,null);
  if(r&&r.itens&&r.itens.some(i=>(i.pesadas||[]).length)){setTimeout(()=>janela(`<h3>📝 Venda em andamento</h3><p class="note">Ficou uma venda sem gravar${r.cliId&&cliPorId(r.cliId)?' para <b>'+esc(cliPorId(r.cliId).nome)+'</b>':''} (${r.itens.reduce((s,i)=>s+(i.pesadas||[]).length,0)} pesadas). Quer continuar?</p><div class="row"><button id="jD">Descartar</button><button class="primary" id="jC">Continuar</button></div>`,(j,fechar)=>{
    j.querySelector('#jD').onclick=()=>{localStorage.removeItem(K.rascV);fechar()};j.querySelector('#jC').onclick=()=>{fv=r;fechar();render()}}),50)}
};
function vencPadrao(){const c=cliPorId(fv.cliId);return somaDias(fv.data,c?Number(c.prazo||0):Number(cad.params.prazo||0))}
RENDER.vend=()=>{
  const el=$('t-vend'),c=cliPorId(fv.cliId);if(!fv.vencManual)fv.venc=fv.cliId?vencPadrao():'';
  let h=quemHtml()+(fv.editId?`<div class="leitura aviso">✏️ Editando ${esc(numVenda(fv))} — grave para salvar as alterações.</div>`:'');
  h+=`<section class="panel"><h2>Data</h2>${dataHtml('data',fv.data,'')}</section><section class="panel"><h2>Despesca</h2>${despHtml(fv.data)}</section>`;
  h+=`<section class="panel">${titNovo('Cliente','cliNovo')}`;
  if(c){const p=posicao(c.id);h+=`<div class="resumoSel" style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span>👤 ${esc(nomeCli(c))}<br><small style="font-weight:500">Em aberto: <b class="${p.vencido>0?'neg':''}">${fmtR(p.aberto)}</b>${p.vencido>0?` · vencido ${fmtR(p.vencido)}`:''} · prazo ${c.prazo||0} dias</small></span><button class="mini" data-a="cliTroca">Trocar</button></div>`}
  else h+=`<div class="cliBox">${clientesGrade(fv.busca,null)}</div>`;
  h+=`</section>`;
  if(c){
    h+=`<section class="panel">${titNovo('Peixes e pesadas','itemNovo')}`;
    fv.itens.forEach((i,ix)=>{const neg=c.precos&&c.precos[i.classeId]!=null;h+=`<div class="item ${ix===fv.ia?'atual':''}">
      <div class="itemTopo"><div><b>${esc(i.produto)} — ${esc(i.classe)}</b><small>${neg?'Preço negociado com o cliente: '+fmtR(c.precos[i.classeId]):'Sem preço negociado'+(classePorId(i.classeId)&&classePorId(i.classeId).preco?' · ref. '+fmtR(classePorId(i.classeId).preco):'')}</small></div><button class="mini danger" data-a="itemDel" data-v="${ix}">✕</button></div>
      <div class="precoLinha"><span>R$</span><input type="text" inputmode="decimal" data-f="preco" data-i="${ix}" value="${txtBR(i.preco)}" placeholder="0,00"><span>/kg</span></div>
      ${(i.pesadas||[]).length?`<div class="pesadas">${i.pesadas.map((p,pj)=>`<button data-a="pesEd" data-v="${ix}:${pj}"><i>${pj+1}</i>${fmtKg(p)}</button>`).join('')}</div>`:'<p class="note">Nenhuma pesada ainda.</p>'}
      ${ix===fv.ia?`<div class="pesoLinha"><input type="text" class="big" id="pesoIn" inputmode="decimal" placeholder="Peso (kg)" autocomplete="off" data-enter="pesAdd"><button class="verde" data-a="pesAdd">+ Pesada</button></div>`:`<button data-a="itemSel" data-v="${ix}">⚖️ Lançar pesadas neste item</button>`}
      <div class="subtot"><span id="stq${ix}">${(i.pesadas||[]).length} pesada(s) · ${fmtKg(pesoItem(i))} kg</span><span id="stv${ix}">${fmtR(valorItem(i))}</span></div></div>`});
    h+=`</section>`;
    h+=`<section class="panel"><h2>Pagamento</h2><div class="chips">${CONDICOES.map(x=>`<button data-a="cond" data-v="${x}" class="${fv.cond===x?'sel':''}">${x}</button>`).join('')}</div>
      ${fv.cond!=='A PRAZO'?`<label class="opcao"><input type="checkbox" data-f="recebido" ${fv.recebido?'checked':''}> Já recebido agora (a venda entra quitada)</label>`:''}
      <div class="datas"><div><label>Vencimento</label><input type="date" data-f="venc" value="${fv.venc}"></div><div><label>Nº nota (opcional)</label><input type="text" data-f="nf" value="${esc(fv.nf)}"></div></div>
      <p class="note">Vencimento automático: data da venda + prazo do cliente (${c.prazo||0} dias).</p>
      <div><label>Observação</label><input type="text" data-f="obs" value="${esc(fv.obs)}"></div></section>`;
    h+=`<div class="totVenda"><div><small>Peso total</small><b id="tvP">${fmtKg(pesoVenda(fv))} kg</b></div><div style="text-align:right"><small>Valor da venda</small><b id="tvV">${fmtR(valorVenda(fv))}</b></div></div>
      <div class="row"><button class="cancelarBtn" data-a="cancelar">Cancelar</button><button class="verde" data-a="gravar" style="flex:2 1 auto">✔ GRAVAR VENDA</button></div>`;
  }
  /* editar/excluir: em Vendas › Vendas efetivadas, a qualquer hora */
  el.innerHTML=h;
};
function recentesHtml(tab,topo,linha){const r=recentes(tab);if(!r.length)return'';
  return `<details class="panel pend" open><summary><h2>Lançados agora (editar até 5 min)</h2><span class="seta">▾</span></summary>${r.map(({p,a})=>`<div class="pendItem"><div class="pendTopo">${topo(a)}</div><div class="note">${linha(a)} · <span class="relogio" data-em="${p.em}">${mmss(restante(p))}</span></div><div class="row"><button class="mini" data-a="recEd" data-v="${a.id}">✏️ Editar</button><button class="mini danger" data-a="recDel" data-v="${a.id}">🗑 Excluir</button></div></div>`).join('')}</details>`}
function vendasHojeHtml(){const k=chaveDia(),l=db.vendas.filter(v=>v.data===k).sort((a,b)=>String(b.registradoEm).localeCompare(String(a.registradoEm)));if(!l.length)return'';
  return `<details class="panel pend" open><summary><h2>Vendas de hoje (editar a qualquer hora)</h2><span class="seta">▾</span></summary>${l.map(a=>`<div class="pendItem"><div class="pendTopo"><b>${esc(a.cliente)}</b><span class="litros">${fmtR(valorVenda(a))}</span></div><div class="note">${fmtKg(pesoVenda(a))} kg · ${esc(numVenda(a))} · ${fmtHora(a.registradoEm)}${a.vendedor?' · '+esc(a.vendedor):''}</div><div class="row"><button class="mini" data-a="recEd" data-v="${a.id}">✏️ Editar</button><button class="mini danger" data-a="recDel" data-v="${a.id}">🗑 Excluir</button></div></div>`).join('')}</details>`}
function updTotVend(){fv.itens.forEach((i,ix)=>{const q=$('stq'+ix),v=$('stv'+ix);if(q)q.textContent=`${(i.pesadas||[]).length} pesada(s) · ${fmtKg(pesoItem(i))} kg`;if(v)v.textContent=fmtR(valorItem(i))});
  if($('tvP'))$('tvP').textContent=fmtKg(pesoVenda(fv))+' kg';if($('tvV'))$('tvV').textContent=fmtR(valorVenda(fv));rascV()}
const focaPeso=()=>setTimeout(()=>{const i=$('pesoIn');if(i)i.focus()},30);
CAMPOS.vend=(f,el,ev)=>{
  if(f==='busca'){if(ev!=='input')return;fv.busca=el.value;atualizaBusca(el,clientesGrade(fv.busca,null));return}
  if(f==='data'&&ev==='change'){if(!el.value)return;fv.data=el.value;if(fv.vencManual&&fv.venc<fv.data)fv.venc=fv.data;render();rascV();return}
  if(f==='venc'&&ev==='change'){const ok=!el.value||el.value>=fv.data;fv.venc=ok?el.value:fv.data;fv.vencManual=true;if(!ok)render();rascV();return}
  if(f==='preco'){const i=fv.itens[+el.dataset.i];const n=numBR(el.value);i.preco=isNaN(n)?0:n;updTotVend();return}
  if(f==='recebido'){fv.recebido=el.checked;rascV();return}
  if(f==='nf'||f==='obs'){fv[f]=el.value;rascV()}
};
ACOES.vend={
  cli(id){const c=cliPorId(id);checarInadimplente(c,()=>{fv.cliId=id;fv.busca='';fv.vencManual=false;
    if(!fv.itens.length){render();ACOES.vend.itemNovo()}else{fv.itens.forEach(i=>{if(c.precos&&c.precos[i.classeId]!=null)i.preco=c.precos[i.classeId]});render()}rascV()})},
  cliTroca(){fv.cliId=null;fv.vencManual=false;render()},
  cliNovo(){formCliente(null,c=>{fv.cliId=c.id;fv.busca='';render();if(!fv.itens.length)ACOES.vend.itemNovo()})},
  itemNovo(){escolherClasse(cl=>{const c=cliPorId(fv.cliId),p=prodPorId(cl.produtoId);
    const ja=fv.itens.findIndex(i=>i.classeId===cl.id);if(ja>=0){fv.ia=ja;render();focaPeso();return}
    fv.itens.push({id:uid(),classeId:cl.id,produtoId:cl.produtoId,produto:p?p.nome:'',classe:cl.nome,preco:(c&&c.precos&&c.precos[cl.id]!=null)?c.precos[cl.id]:Number(cl.preco||0),pesadas:[]});
    fv.ia=fv.itens.length-1;render();focaPeso();rascV()})},
  itemSel(v){fv.ia=+v;render();focaPeso()},
  itemDel(v){const i=fv.itens[+v];const tira=()=>{fv.itens.splice(+v,1);fv.ia=Math.min(fv.ia,fv.itens.length-1);render();rascV()};if((i.pesadas||[]).length)perguntar(`Remover ${i.produto} — ${i.classe} e suas ${i.pesadas.length} pesada(s)?`,'Remover','var(--bad)',tira);else tira()},
  pesAdd(){const inp=$('pesoIn');if(!inp)return;const n=numBR(inp.value);if(!(n>0)){toast('Digite o peso da pesada');inp.focus();return}if(n>3000){toast('Peso muito alto — confira');return}
    fv.itens[fv.ia].pesadas.push(r3(n));inp.value='';updTotVend();render();focaPeso()},
  pesEd(v){const[ix,pj]=v.split(':').map(Number);const it=fv.itens[ix];
    janela(`<h3>Pesada ${pj+1} — ${esc(it.produto)} ${esc(it.classe)}</h3><input type="text" class="big" id="jP" inputmode="decimal" value="${txtBR(it.pesadas[pj],3)}"><div class="row"><button class="danger" id="jX">🗑 Excluir pesada</button><button class="primary" id="jO">Salvar</button></div>`,(j,fechar)=>{
      const i=j.querySelector('#jP');setTimeout(()=>{i.focus();i.select()},60);
      j.querySelector('#jX').onclick=()=>{it.pesadas.splice(pj,1);fechar();render();rascV()};
      const ok=()=>{const n=numBR(i.value);if(!(n>0)){toast('Peso inválido');return}it.pesadas[pj]=r3(n);fechar();render();rascV()};j.querySelector('#jO').onclick=ok;i.onkeydown=e=>{if(e.key==='Enter')ok()}})},
  cond(v){fv.cond=v;if(v!=='A PRAZO')fv.recebido=true;render();rascV()},
  cancelar(){avisoCancelar(fv.editId?'Cancelar a edição?':'Cancelar esta venda?',()=>{localStorage.removeItem(K.rascV);ir('inicio')})},
  gravar(){gravarVenda()},
  recEd(id){const v=db.vendas.find(x=>x.id===id);if(v)editarVenda(v)},
  recDel(id){const v=db.vendas.find(x=>x.id===id);if(v)excluirVenda(v)},
};
function gravarVenda(){
  const c=cliPorId(fv.cliId);if(!c){toast('Escolha o cliente');return}
  if(despFechada(fv.data)){toast('Despesca encerrada — reabra na Gestão');return}
  const itens=fv.itens.filter(i=>(i.pesadas||[]).length);if(!itens.length){toast('Lance pelo menos uma pesada');return}
  if(itens.some(i=>!(Number(i.preco)>0))){toast('Informe o preço por kg de todos os itens');return}
  if(!fv.venc){toast('Informe o vencimento');return}
  const diverg=itens.filter(i=>!(c.precos&&Number(c.precos[i.classeId])===Number(i.preco)));
  const vai=salvaPreco=>{
    if(salvaPreco){c.precos=c.precos||{};diverg.forEach(i=>c.precos[i.classeId]=Number(i.preco));toque(c);salvarCad()}
    const d=despescaDaData(fv.data,true),antiga=fv.editId?db.vendas.find(x=>x.id===fv.editId):null;
    const v={...(antiga||{}),id:fv.editId||'vd-'+uid(),data:fv.data,despescaId:d.id,clienteId:c.id,cliente:c.nome,
      itens:itens.map(i=>({classeId:i.classeId,produtoId:i.produtoId,produto:i.produto,classe:i.classe,preco:Number(i.preco),pesadas:i.pesadas.slice()})),
      venc:fv.venc,cond:fv.cond,nf:fv.nf.trim(),obs:fv.obs.trim(),vendedor:antiga?antiga.vendedor:quem()};
    v.peso=pesoVenda(v);v.valor=valorVenda(v);
    salvarReg('vendas',v,!antiga);
    // recebido na hora: gera o recebimento junto (e acompanha a edição)
    const rv=db.receb.find(p=>p.vendaId===v.id);
    if(fv.cond!=='A PRAZO'&&fv.recebido){const p={...(rv||{}),id:rv?rv.id:'rc-'+uid(),data:v.data,clienteId:c.id,cliente:c.nome,valor:v.valor,forma:fv.cond==='CARTÃO'?'CARTÃO':fv.cond,doc:v.nf,obs:'Pago na venda',vendaId:v.id,vendedor:v.vendedor};salvarReg('receb',p,!rv)}
    else if(rv)apagarReg('receb',rv.id);
    localStorage.removeItem(K.rascV);
    const editou=!!antiga;fv=fvNovo();if(editou&&DA_GESTAO.includes(voltaEdicao)){const t=voltaEdicao;voltaEdicao='';ir(t);toast('Venda alterada')}else{render();window.scrollTo(0,0)}
    vendaGravada(v,editou);
  };
  if(diverg.length)janela(`<h3>💲 Preço diferente do negociado</h3><table class="tabela"><tr><th>Item</th><th class="r">Negociado</th><th class="r">Nesta venda</th></tr>${diverg.map(i=>`<tr><td>${esc(i.produto)} ${esc(i.classe)}</td><td class="r">${c.precos&&c.precos[i.classeId]!=null?fmtR(c.precos[i.classeId]):'—'}</td><td class="r"><b>${fmtR(i.preco)}</b></td></tr>`).join('')}</table>
    <p class="note">O preço fica gravado nesta venda e não muda com renegociações futuras.</p>
    <button class="primary" id="jS">Gravar e salvar como preço do cliente</button><button id="jU">Gravar só nesta venda</button><button id="jC">Voltar e corrigir</button>`,(j,fechar)=>{
    j.querySelector('#jS').onclick=()=>{fechar();vai(true)};j.querySelector('#jU').onclick=()=>{fechar();vai(false)};j.querySelector('#jC').onclick=fechar});
  else vai(false);
}
let voltaEdicao='';
function vendaGravada(v,editou){
  const c=cliPorId(v.clienteId)||{};
  janela(`<h3>✅ Venda ${editou?'alterada':'gravada'}</h3><div class="kv"><div><span>Cliente</span><b>${esc(v.cliente)}</b></div><div><span>Peso</span><b>${fmtKg(v.peso)} kg</b></div><div class="forte"><span>Valor</span><b>${fmtR(v.valor)}</b></div><div><span>Vencimento</span><b>${fmtData(v.venc)}</b></div></div>
    <p class="note">${v.num?'':'O número do título sai assim que a venda chegar na nuvem.'}</p>
    <button class="verde" id="jW">🖼 Nota em foto</button><button id="jP">📄 Nota em PDF</button><button class="primary" id="jN">⚖️ Nova venda</button>`,(j,fechar)=>{
    j.querySelector('#jW').onclick=()=>exportarRel(relNota(db.vendas.find(x=>x.id===v.id)||v),'img',`Nota ${v.cliente} ${fmtData(v.data).replace(/\//g,'-')}`);
    j.querySelector('#jP').onclick=()=>exportarRel(relNota(db.vendas.find(x=>x.id===v.id)||v),'pdf',`Nota ${v.cliente} ${fmtData(v.data).replace(/\//g,'-')}`);
    j.querySelector('#jN').onclick=fechar;
  });
}
function editarVenda(v,origem){
  const edita=()=>{fv={editId:v.id,num:v.num,data:v.data,cliId:v.clienteId,itens:(v.itens||[]).map(i=>({...i,id:uid(),pesadas:(i.pesadas||[]).slice()})),ia:0,cond:v.cond||'A PRAZO',venc:v.venc,vencManual:true,recebido:db.receb.some(p=>p.vendaId===v.id),nf:v.nf||'',obs:v.obs||'',busca:''};
    voltaEdicao=origem||'';manterForm=true;ir('vend')};
  if(despFechada(v.data)){toast('Despesca encerrada — reabra para alterar');return}
  edita(); // vendas: edição sem limite de tempo
}
function excluirVenda(v,depois){
  const vai=()=>confirmarExcluir(`Excluir a venda de ${v.cliente} (${fmtR(valorVenda(v))})?`,()=>{const rv=db.receb.filter(p=>p.vendaId===v.id);apagarReg('vendas',v.id);rv.forEach(p=>apagarReg('receb',p.id));toast('Venda excluída');render();depois&&depois()});
  if(despFechada(v.data)){toast('Despesca encerrada — reabra para excluir');return}
  if(ehRecente(v.id))vai();else comSenha(vai);
}
function textoNota(v){
  const P=cad.params,L=[`*${P.empresa}* — Nota de venda`,`_${P.unidade}_ · ${numVenda(v)}`,'',`Cliente: *${v.cliente}*`,`Data: ${fmtData(v.data)}   |   Vencimento: *${fmtData(v.venc)}*`,''];
  (v.itens||[]).forEach(i=>{L.push(`${i.produto} — ${i.classe}`);L.push(`   ${fmtKg(pesoItem(i))} kg × ${fmtR(i.preco)}/kg = *${fmtR(valorItem(i))}*`);L.push('   pesadas: '+(i.pesadas||[]).map(fmtKg).join(' + '))});
  L.push('',`*TOTAL DA NOTA: ${fmtR(valorVenda(v))}*`,`Peso total: ${fmtKg(pesoVenda(v))} kg`,`Condição: ${v.cond||'A PRAZO'}`);
  const p=posicao(v.clienteId);if(Math.abs(p.aberto-valorVenda(v))>0.004)L.push(`Saldo total em aberto: *${fmtR(p.aberto)}*`);
  L.push('',P.empresa);if(P.contato)L.push(P.contato);return L.join('\n');
}
function relNota(v){const p=posicao(v.clienteId),d=despPorId(v.despescaId);
  return{titulo:'Nota de venda',sub:[numVenda(v)+' · '+v.cliente,`Data ${fmtData(v.data)} · vencimento ${fmtData(v.venc)}`],blocos:[
    {kv:[['Cliente',nomeCli(cliPorId(v.clienteId))||v.cliente],['Data da venda',fmtData(v.data)],['Condição',v.cond||'A PRAZO'],['Vencimento',fmtData(v.venc)],['Despesca',d?d.descricao:'—'],['Vendedor',v.vendedor||'—']].concat(v.nf?[['Nota',v.nf]]:[])},
    {tit:'Itens',cols:[{t:'Peixe / classificação',w:34},{t:'Pesadas',w:9,al:'r'},{t:'Peso kg',w:12,al:'r'},{t:'R$/kg',w:12,al:'r'},{t:'Valor',w:15,al:'r'}],
      linhas:(v.itens||[]).flatMap(i=>[[`${i.produto} — ${i.classe}`,String((i.pesadas||[]).length),fmtKg(pesoItem(i)),fmtR(i.preco),fmtR(valorItem(i))],{sub:`Pesadas: ${(i.pesadas||[]).map(fmtKg).join(' + ')} = ${fmtKg(pesoItem(i))} kg`}]),
      total:['TOTAL',String((v.itens||[]).reduce((s,i)=>s+(i.pesadas||[]).length,0)),fmtKg(pesoVenda(v)),'',fmtR(valorVenda(v))]},
    {kv:[['Valor desta nota',fmtR(valorVenda(v)),null,true],['Saldo total em aberto do cliente',fmtR(p.aberto),p.vencido>0?'#b3261e':null,true]]},
  ],xlsNome:'Nota',semCab1:true}}

/* =====================================================================
   RECEBER
   ===================================================================== */
let fr=null;
ENTRAR.rec=()=>{fr={data:chaveDia(),cliId:null,valor:'',desc:'',forma:'PIX',doc:'',obs:'',busca:''}};
RENDER.rec=()=>{
  const el=$('t-rec'),c=cliPorId(fr.cliId);let h=quemHtml();
  h+=`<section class="panel"><h2>Data</h2>${dataHtml('data',fr.data,'')}</section><section class="panel">${titNovo('Cliente','cliNovo')}`;
  if(c){const p=posicao(c.id);h+=`<div class="resumoSel" style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span>👤 ${esc(nomeCli(c))}</span><button class="mini" data-a="cliTroca">Trocar</button></div>
    <div class="stat"><div><small>Em aberto</small><b class="num">${fmtR(p.aberto)}</b></div><div><small>Vencido</small><b class="num ${p.vencido>0?'neg':''}">${fmtR(p.vencido)}</b></div></div>
    ${p.abertos.length?`<div class="tabWrap"><table class="tabela"><tr><th>Título</th><th>Venc.</th><th class="r">Aberto</th><th></th></tr>${p.abertos.map(t=>`<tr${fr.vendaId===t.ref?' style="background:#e3eefb"':''}><td>${t.tipo==='VENDA'?esc(numCurto(t.rec)):'Ajuste'}<br><small>${fmtData(t.data)}</small></td><td>${fmtData(t.venc)}</td><td class="r">${fmtR(t.aberto)}</td><td class="r">${sitTag(t)}${t.tipo==='VENDA'?`<br><button class="mini${fr.vendaId===t.ref?' sel':''}" data-a="tit" data-v="${t.ref}" style="margin-top:4px">${fr.vendaId===t.ref?'✓ Este título':'Pagar este'}</button>`:''}</td></tr>`).join('')}</table></div><p class="note">${fr.vendaId?'O valor vai para o título escolhido (o que sobrar quita os mais antigos).':'Toque em <b>Pagar este</b> para escolher o título. Sem escolher, o recebimento quita os títulos mais antigos primeiro.'}</p>`:'<div class="vazio">Cliente sem débito em aberto.</div>'}`}
  else h+=`<div class="cliBox">${clientesGrade(fr.busca,null,{porSaldo:true})}</div>`;
  h+=`</section>`;
  if(c){const p=posicao(c.id);h+=`<section class="panel"><h2>Valor recebido</h2><input type="text" class="big" data-f="valor" inputmode="decimal" value="${esc(fr.valor)}" placeholder="R$ 0,00">
    <label>Desconto (R$)</label><input type="text" inputmode="decimal" data-f="desc" value="${esc(fr.desc||'')}" placeholder="R$ 0,00">
    <p class="note">O desconto abate do débito do cliente, mas não entra como dinheiro recebido.</p>
    ${p.aberto>0.004?`<button data-a="tudo">Receber o total em aberto (${fmtR(p.aberto)})</button>`:''}
    <label>Forma</label><div class="chips">${FORMAS.map(x=>`<button data-a="forma" data-v="${x}" class="${fr.forma===x?'sel':''}">${x}</button>`).join('')}</div>
    <div class="datas"><div><label>Comprovante / doc.</label><input type="text" data-f="doc" value="${esc(fr.doc)}"></div><div><label>Observação</label><input type="text" data-f="obs" value="${esc(fr.obs)}"></div></div>
    <div class="row"><button class="cancelarBtn" data-a="cancelar">Cancelar</button><button class="verde" data-a="gravar" style="flex:2 1 auto">✔ GRAVAR RECEBIMENTO</button></div></section>`}
  /* editar/excluir: em Vendas › Recebimentos, a qualquer hora */
  el.innerHTML=h;
};
CAMPOS.rec=(f,el,ev)=>{if(f==='busca'){if(ev!=='input')return;fr.busca=el.value;atualizaBusca(el,clientesGrade(fr.busca,null,{porSaldo:true}));return}
  if(f==='data'&&ev==='change'){if(el.value){fr.data=el.value;render()}return}
  if(['valor','desc','doc','obs'].includes(f))fr[f]=el.value};
ACOES.rec={
  cli(id){fr.cliId=id;fr.busca='';render()},cliTroca(){fr.cliId=null;fr.valor='';fr.vendaId=null;render()},
  cliNovo(){formCliente(null,c=>{fr.cliId=c.id;render()})},
  tit(id){if(fr.vendaId===id){fr.vendaId=null;render();return}fr.vendaId=id;const t=posicao(fr.cliId).abertos.find(x=>x.ref===id);if(t)fr.valor=txtBR(Math.max(0,r2(t.aberto-(r2(numBR(fr.desc))||0))));render()},
  tudo(){fr.valor=txtBR(Math.max(0,r2(posicao(fr.cliId).aberto-(r2(numBR(fr.desc))||0))));render()},
  forma(v){fr.forma=v;render()},
  cancelar(){avisoCancelar('Cancelar este recebimento?',()=>ir('inicio'))},
  gravar(){const c=cliPorId(fr.cliId),v=r2(numBR(fr.valor))||0,dsc=r2(numBR(fr.desc))||0;if(!c){toast('Escolha o cliente');return}if(!(v>0)&&!(dsc>0)){toast('Informe o valor');return}if(v<0||dsc<0){toast('Valor inválido');return}
    const p=posicao(c.id);const vai=()=>{const r={id:'rc-'+uid(),data:fr.data,clienteId:c.id,cliente:c.nome,valor:v,forma:fr.forma,doc:fr.doc.trim(),obs:fr.obs.trim(),vendedor:quem()};if(fr.vendaId)r.vendaId=fr.vendaId;
      if(dsc>0){const aj={id:'aj-'+uid(),clienteId:c.id,cliente:c.nome,tipo:'C',data:fr.data,valor:dsc,desc:'Desconto no recebimento'+(fr.obs.trim()?' — '+fr.obs.trim():''),vendedor:quem()};if(fr.vendaId)aj.vendaId=fr.vendaId;salvarReg('ajustes',aj,true);r.desconto=dsc;r.ajusteId=aj.id}
      if(v>0)salvarReg('receb',r,true);ENTRAR.rec();render();window.scrollTo(0,0);
      const sal=posicao(c.id).aberto;janela(`<h3>✅ Recebimento gravado</h3><div class="kv"><div><span>Cliente</span><b>${esc(c.nome)}</b></div><div class="forte"><span>Recebido</span><b>${fmtR(v)}</b></div>${dsc>0?`<div><span>Desconto</span><b>${fmtR(dsc)}</b></div>`:''}<div><span>Saldo em aberto agora</span><b>${fmtR(sal)}</b></div></div>
        ${v>0?'<button class="verde" id="jW">🖼 Recibo em foto</button>':''}<button class="primary" id="jF">OK</button>`,(j,fechar)=>{if(v>0)j.querySelector('#jW').onclick=()=>exportarRel(relRecibo(r),'img',`Recibo ${r.cliente} ${fmtData(r.data).replace(/\//g,'-')}`);j.querySelector('#jF').onclick=fechar})};
    if(r2(v+dsc)>p.aberto+0.004)perguntar(`O valor com desconto (${fmtR(r2(v+dsc))}) é maior que o débito em aberto (${fmtR(p.aberto)}).`,'Gravar mesmo assim','var(--warn)',vai,'A diferença fica como crédito do cliente.');else vai()},
  recEd(id){const r=db.receb.find(x=>x.id===id);if(r)editarReceb(r)},
  recDel(id){const r=db.receb.find(x=>x.id===id);if(r)excluirReceb(r)},
};
function relRecibo(r){const p=posicao(r.clienteId);return{titulo:'Recibo',sub:[r.cliente,'Data '+fmtData(r.data)],xlsNome:'Recibo',blocos:[{kv:[['Recebemos de',r.cliente],['Valor recebido',fmtR(r.valor),'#1f8f4e',true]].concat(r.desconto?[['Desconto concedido',fmtR(r.desconto)]]:[]).concat([['Forma de pagamento',r.forma||'—'],['Data',fmtData(r.data)]]).concat(r.doc?[['Comprovante',r.doc]]:[]).concat([['Recebido por',r.vendedor||'—']])},{kv:[['Saldo em aberto após este pagamento',fmtR(p.aberto),p.vencido>0?'#b3261e':null,true]]}]}}
function textoRecibo(r){const P=cad.params;const sal=posicao(r.clienteId).aberto;
  return [`*${P.empresa}* — Recibo`,`_${P.unidade}_`,'',`Recebemos de *${r.cliente}* o valor de *${fmtR(r.valor)}* (${r.forma}) em ${fmtData(r.data)}.`,r.doc?`Comprovante: ${r.doc}`:'','',`Saldo em aberto após este pagamento: *${fmtR(sal)}*`,'',P.empresa,P.contato||''].filter((x,i,a)=>x!==''||a[i-1]!=='').join('\n').trim()}
function editarReceb(r){
  const ed=()=>janela(`<h3>✏️ Recebimento — ${esc(r.cliente)}</h3><div><label>Data</label><input type="date" id="jD" value="${r.data}"></div><div><label>Valor</label><input type="text" class="big" id="jV" inputmode="decimal" value="${txtBR(r.valor)}"></div>
    <div><label>Desconto (R$)</label><input type="text" id="jDs" inputmode="decimal" value="${r.desconto?txtBR(r.desconto):''}" placeholder="R$ 0,00"></div>
    <div><label>Pagar o título</label><select id="jTi"><option value="">Automático (mais antigo primeiro)</option>${db.vendas.filter(v=>v.clienteId===r.clienteId).sort((a,b)=>a.data.localeCompare(b.data)).map(v=>`<option value="${v.id}" ${v.id===r.vendaId?'selected':''}>${esc(numCurto(v))} · ${fmtData(v.data)} · ${fmtR(valorVenda(v))}</option>`).join('')}</select></div>
    <div><label>Forma</label><select id="jF">${(FORMAS.includes(r.forma)||!r.forma?FORMAS:FORMAS.concat([r.forma])).map(f=>`<option ${f===r.forma?'selected':''}>${f}</option>`).join('')}</select></div><div class="datas"><div><label>Doc.</label><input type="text" id="jDc" value="${esc(r.doc||'')}"></div><div><label>Obs.</label><input type="text" id="jO" value="${esc(r.obs||'')}"></div></div>
    <div class="row"><button class="danger" id="jX">🗑 Excluir</button><button class="primary" id="jS">Salvar</button></div>`,(j,fechar)=>{
    j.querySelector('#jX').onclick=()=>{fechar();confirmarExcluir(`Excluir recebimento de ${fmtR(r.valor)}${r.desconto?' (e o desconto de '+fmtR(r.desconto)+')':''}?`,()=>{if(r.ajusteId&&db.ajustes.some(a=>a.id===r.ajusteId))apagarReg('ajustes',r.ajusteId);apagarReg('receb',r.id);render();toast('Excluído')})};
    j.querySelector('#jS').onclick=()=>{const v=r2(numBR(j.querySelector('#jV').value));if(!(v>0)){toast('Valor inválido');return}
      const dsc=r2(numBR(j.querySelector('#jDs').value))||0,dt=j.querySelector('#jD').value||r.data,ti=j.querySelector('#jTi').value,n={...r,data:dt,valor:v,forma:j.querySelector('#jF').value,doc:j.querySelector('#jDc').value.trim(),obs:j.querySelector('#jO').value.trim()};if(ti)n.vendaId=ti;else delete n.vendaId;
      const aj=r.ajusteId&&db.ajustes.find(a=>a.id===r.ajusteId);
      if(dsc>0){if(aj){const a1={...aj,valor:dsc,data:dt};if(ti)a1.vendaId=ti;else delete a1.vendaId;salvarReg('ajustes',a1,false)}else{const a2={id:'aj-'+uid(),clienteId:r.clienteId,cliente:r.cliente,tipo:'C',data:dt,valor:dsc,desc:'Desconto no recebimento',vendedor:r.vendedor||quem()};if(ti)a2.vendaId=ti;salvarReg('ajustes',a2,true);n.ajusteId=a2.id}n.desconto=dsc}
      else{if(aj)apagarReg('ajustes',aj.id);delete n.desconto;delete n.ajusteId}
      salvarReg('receb',n,false);fechar();render();toast('Recebimento salvo')}});
  if(ehRecente(r.id))ed();else comSenha(ed);
}
function excluirReceb(r){const vai=()=>confirmarExcluir(`Excluir recebimento de ${r.cliente} (${fmtR(r.valor)})?`,()=>{if(r.ajusteId&&db.ajustes.some(a=>a.id===r.ajusteId))apagarReg('ajustes',r.ajusteId);apagarReg('receb',r.id);render();toast('Excluído')});if(ehRecente(r.id))vai();else comSenha(vai)}

/* =====================================================================
   DESPESCA (pesagem dos bags na fazenda)
   Cada bag: peso BRUTO − tara = LÍQUIDO (ou líquido direto). Por tanque/peixe
   somam-se os bags; total, peixes e média podem ser ajustados à mão
   (ajuste fica na despesca, sem mexer nos bags).
   ===================================================================== */
const TARA_K='vd_taraBag',LIQ_K='vd_liqDireto';
/* o que está sendo digitado na pesagem fica guardado no aparelho até o bag ser lançado */
const FB_K='vd_fbRasc';
let fb=Object.assign({data:chaveDia(),tanque:'',produtoId:'',bruto:'',tara:ler(TARA_K,''),liq:!!ler(LIQ_K,false),peso:'',qtd:'',obs:''},ler(FB_K,{}));
const fbGuarda=()=>gravar(FB_K,{data:fb.data,tanque:fb.tanque,produtoId:fb.produtoId,bruto:fb.bruto,peso:fb.peso,qtd:fb.qtd,obs:fb.obs});
ENTRAR.desp=()=>{if(!fb.bruto&&!fb.peso&&!fb.qtd&&!fb.obs)fb.data=chaveDia()};
/* bruto/tara de bag lançado com líquido direto: bruto = líquido, tara = 0 */
const brutoBag=b=>b.bruto!=null&&b.bruto!==''?Number(b.bruto):Number(b.peso||0);
const taraBag=b=>b.tara!=null&&b.tara!==''?Number(b.tara):0;
function resumoBags(l){const kg=r3(l.reduce((s,b)=>s+Number(b.peso||0),0)),q=l.reduce((s,b)=>s+Number(b.qtd||0),0);
  return{n:l.length,kg,q,med:q?r3(kg/q):0,bruto:r3(l.reduce((s,b)=>s+brutoBag(b),0)),tara:r3(l.reduce((s,b)=>s+taraBag(b),0))}}
/* ---------- tanques da despesca (com os ajustes manuais) ---------- */
const chaveTq=(t,p)=>String(t)+'||'+String(p);
const ajTq=(d,t,p)=>(d&&d.ajTanque&&d.ajTanque[chaveTq(t,p)])||null;
function tanquesDe(bags,d){const g={};
  bags.forEach(b=>{const p=b.produtoId||b.produto,k=chaveTq(b.tanque,p);(g[k]=g[k]||{k,tanque:b.tanque,produtoId:p,produto:b.produto,l:[]}).l.push(b)});
  return Object.values(g).map(x=>{const c=resumoBags(x.l),bd=d||despPorId(x.l[0].despescaId),a=ajTq(bd,x.tanque,x.produtoId);
    const kg=a&&a.kg!=null?Number(a.kg):c.kg,q=a&&a.qtd!=null?Number(a.qtd):c.q,med=a&&a.med!=null?Number(a.med):(q?r3(kg/q):0);
    return{...x,calc:c,n:c.n,bruto:c.bruto,tara:c.tara,kg:r3(kg),q,med,aj:a}}).sort((a,b)=>ordTxt(a.tanque,b.tanque)||ordTxt(a.produto,b.produto))}
function totTanques(t){const kg=r3(t.reduce((s,x)=>s+x.kg,0)),q=t.reduce((s,x)=>s+Number(x.q||0),0);
  return{n:t.reduce((s,x)=>s+x.n,0),bruto:r3(t.reduce((s,x)=>s+x.bruto,0)),tara:r3(t.reduce((s,x)=>s+x.tara,0)),kg,q,med:q?r3(kg/q):0,tanques:[...new Set(t.map(x=>x.tanque))],ajust:t.some(x=>x.aj)}}
/* despescado por despesca, já com os ajustes (usado no fechamento e na diferença) */
function prodDesp(did){const d=despPorId(did);return totTanques(tanquesDe(db.bags.filter(b=>b.despescaId===did),d))}
/* ---------- diferença: despesca da fazenda × saída da semana ---------- */
function difDesp(did,pid){const d=despPorId(did),bags=db.bags.filter(b=>b.despescaId===did&&(!pid||(b.produtoId||b.produto)===pid));
  const A=totTanques(tanquesDe(bags,d)).kg;
  const vs=db.vendas.filter(v=>v.despescaId===did),its=vs.flatMap(v=>v.itens||[]).filter(i=>!pid||i.produtoId===pid);
  const B=r3(its.reduce((s,i)=>s+pesoItem(i),0)),fat=r2(its.reduce((s,i)=>s+valorItem(i),0)),pm=B?r2(fat/B):0;
  const C=r3(db.doacoes.filter(x=>x.despescaId===did&&(!pid||x.produtoId===pid||x.produto===(prodPorId(pid)||{}).nome)).reduce((s,x)=>s+Number(x.peso||0),0));
  const S=r3(B+C),dif=r3(A-S),base=A||S;
  return{d,A,B,C,S,dif,pct:base?r2(dif/base*100):0,pm,valor:r2(dif*pm),leitura:classificarQuebra(dif,base),
    cor:!A&&!S?'':dif<0?'azul':dif>0?'verm':'',sentido:dif<0?'retirado a MENOS na fazenda (conferir vendas)':dif>0?'retirado a MAIS na fazenda (conferir bags)':'sem diferença'}}
function difHtml(x){if(!x.d)return'<div class="vazio">Sem despesca.</div>';
  return `<div class="difGrade">
    <div><small>(A) Despescado</small><b>${fmtKg(x.A)} kg</b></div><div><small>(B) Vendido</small><b>${fmtKg(x.B)} kg</b></div><div><small>(C) Doado</small><b>${fmtKg(x.C)} kg</b></div>
    <div class="forte"><small>(B+C) Saída total</small><b>${fmtKg(x.S)} kg</b></div>
    <div class="forte dif ${x.cor}"><small>(=) Diferença (A−B−C)</small><b>${fmtKg(x.dif)} kg · ${fmtP(x.pct)}</b></div>
    <div><small>Valor equivalente</small><b>${fmtR(x.valor)}</b></div></div>
    <div class="quebra ${x.leitura[1]}">${esc(x.leitura[0])}</div>
    <p class="difLeg"><span class="qd azul"></span>retirado a MENOS na fazenda (conferir vendas) <span class="qd verm"></span>retirado a MAIS na fazenda (conferir bags)</p>
    ${x.cor?`<p class="note difSent ${x.cor}"><b>${esc(x.sentido)}</b></p>`:''}<p class="note">Valor equivalente = diferença × preço médio de venda da semana (${fmtR(x.pm)}/kg).</p>`}
function relDiferenca(ids,pid){const l=ids.map(id=>difDesp(id,pid)).filter(x=>x.d&&(x.A||x.S)),p=pid?prodPorId(pid):null;
  const t={A:0,B:0,C:0,S:0,dif:0,v:0};l.forEach(x=>{t.A+=x.A;t.B+=x.B;t.C+=x.C;t.S+=x.S;t.dif+=x.dif;t.v+=x.valor});const base=t.A||t.S;
  return{titulo:'Diferença por semana — fazenda × saída',sub:[l.length+' despesca(s)',p?'Peixe: '+p.nome:'Todos os peixes'],xlsNome:'Diferença',blocos:[
    {cols:[{t:'Despesca',w:34},{t:'(A) Despesc.',w:11,al:'r'},{t:'(B) Vend.',w:10,al:'r'},{t:'(C) Doado',w:9,al:'r'},{t:'(B+C)',w:10,al:'r'},{t:'Dif. kg',w:10,al:'r'},{t:'%',w:7,al:'r'},{t:'Valor',w:12,al:'r'},{t:'Leitura',w:24}],
     linhas:l.map(x=>[x.d.descricao,fmtKg(x.A),fmtKg(x.B),fmtKg(x.C),fmtKg(x.S),fmtKg(x.dif),fmtP(x.pct),fmtR(x.valor),x.leitura[0]]),
     total:['TOTAL',fmtKg(t.A),fmtKg(t.B),fmtKg(t.C),fmtKg(t.S),fmtKg(t.dif),fmtP(base?t.dif/base*100:0),fmtR(t.v),'']},
    {txt:'Diferença = despescado na fazenda (A) − vendido (B) − doado (C). Negativa: retirado a menos na fazenda (conferir vendas). Positiva: retirado a mais na fazenda (conferir bags). Valor equivalente = diferença × preço médio de venda da semana.'}]}}
function janelaDif(did,pid,ids){const x=difDesp(did,pid);
  janela(`<h3>⚖️ Diferença fazenda × saída</h3><p class="note">${esc(x.d?x.d.descricao:'')}${pid?' · '+esc((prodPorId(pid)||{}).nome||''):''}</p>${difHtml(x)}
    <p class="note"><b>Relatório da diferença por semana</b> (${(ids||[did]).length} despesca(s))</p>
    <div class="compart"><button class="verde" id="jP">📄 PDF</button><button class="verde" id="jI">🖼 Foto</button><button class="verde" id="jX">📊 Excel</button></div>
    <div class="row"><button id="jF">Fechar</button></div>`,(j,fechar)=>{
    const ex=t=>exportarRel(relDiferenca(ids||[did],pid),t,'Diferenca '+fmtData(chaveDia()).replace(/\//g,'-'));
    j.querySelector('#jP').onclick=()=>ex('pdf');j.querySelector('#jI').onclick=()=>ex('img');j.querySelector('#jX').onclick=()=>ex('xls');j.querySelector('#jF').onclick=fechar})}
/* rodapé com os totais (igual ao sistema local) */
function rodapeHtml(t,x){return `<section class="panel rodape"><div class="rodL">${t.n} bag(s) · Bruto <b>${fmtKg(t.bruto)}</b> · Tara <b>${fmtKg(t.tara)}</b> · LÍQUIDO <b>${fmtKg(t.kg)} kg</b> · Peixes <b>${fmtI(t.q)}</b> · Média <b>${t.q?fmtKg(t.med):'—'} kg/peixe</b> · Tanques: <b>${t.tanques.length?esc(t.tanques.join(', ')):'—'}</b>${t.ajust?' <span class="tag">com ajuste manual</span>':''}</div>
  ${x?`<div class="rodL">SAÍDA TOTAL (vendido + doado): <b>${fmtKg(x.S)} kg</b> = vendido ${fmtKg(x.B)} + doado ${fmtKg(x.C)} · despescado <b>${fmtKg(x.A)} kg</b> · diferença <b class="dif ${x.cor}">${fmtKg(x.dif)} kg (${fmtP(x.pct)})</b></div>`:''}</section>`}
function tabTanquesHtml(t,acao){if(!t.length)return'';return `<div class="tabWrap"><table class="tabela"><tr><th>Tanque · peixe</th><th class="r">Bags</th><th class="r">Bruto</th><th class="r">Tara</th><th class="r">Líquido</th><th class="r">Peixes</th><th class="r">Média</th></tr>
  ${t.map(x=>`<tr${acao?` data-a="${acao}" data-v="${esc(x.k)}" class="clic"`:''}><td>${esc(x.tanque)} · ${esc(x.produto)}${x.aj?' <span class="tag">ajustado</span>':''}</td><td class="r">${x.n}</td><td class="r">${fmtKg(x.bruto)}</td><td class="r">${fmtKg(x.tara)}</td><td class="r">${fmtKg(x.kg)}</td><td class="r">${x.q?fmtI(x.q):'—'}</td><td class="r">${x.q||x.aj&&x.aj.med!=null?fmtKg(x.med):'—'}</td></tr>`).join('')}</table></div>`}
const liqAtual=()=>{if(fb.liq)return numBR(fb.peso);const b=numBR(fb.bruto),t=numBR(fb.tara);return b>0?r3(b-(t>0?t:0)):NaN};
RENDER.desp=()=>{
  const el=$('t-desp'),d=despescaDaData(fb.data,false),tq=ativos(cad.tanques),pr=ativos(cad.produtos);
  if(!fb.produtoId&&pr.length===1)fb.produtoId=pr[0].id;
  const lq=liqAtual();
  let h=quemHtml()+`<section class="panel"><h2>Despesca</h2>${despHtml(fb.data)}${dataHtml('data',fb.data,'Data da despesca')}</section>`;
  h+=`<section class="panel"><h2>Pesagem de bag</h2><label>Tanque / viveiro</label>${tq.length?`<div class="escolha">${tq.map(t=>`<button data-a="tq" data-v="${esc(t.nome)}" class="${fb.tanque===t.nome?'sel':''}">${esc(t.nome)}</button>`).join('')}</div>`:'<div class="vazio">Nenhum tanque cadastrado.</div>'}<button class="mini" data-a="tqNovo">+ Tanque</button>
    <label>Peixe</label><div class="escolha eq">${pr.map(p=>`<button data-a="pr" data-v="${p.id}" class="${fb.produtoId===p.id?'sel':''}">${esc(p.nome)}</button>`).join('')}</div>
    <label class="chk"><input type="checkbox" data-f="liq" ${fb.liq?'checked':''}> Informar peso LÍQUIDO direto</label>
    ${fb.liq?`<div><label>Peso LÍQUIDO do bag (kg)</label><input type="text" class="big" id="bagPeso" data-f="peso" inputmode="decimal" value="${esc(fb.peso)}" placeholder="0,0" data-enter="gravar"></div>`
    :`<div class="datas"><div><label>Peso BRUTO (kg)</label><input type="text" class="big" id="bagPeso" data-f="bruto" inputmode="decimal" value="${esc(fb.bruto)}" placeholder="0,0" data-enter="gravar"></div><div><label>Tara do bag (kg)</label><input type="text" data-f="tara" inputmode="decimal" value="${esc(fb.tara)}" placeholder="0,0" data-enter="gravar"></div></div>
      <p class="note" id="liqCalc">Líquido: <b>${lq>0?fmtKg(lq)+' kg':'—'}</b></p>`}
    <div class="datas"><div><label>Qtd. de peixes</label><input type="number" data-f="qtd" inputmode="numeric" value="${esc(fb.qtd)}" data-enter="gravar"></div><div><label>Observação</label><input type="text" data-f="obs" value="${esc(fb.obs)}" data-enter="gravar"></div></div>
    <button class="verde" data-a="gravar">✔ LANÇAR BAG (Enter)</button></section>`;
  if(d){const bags=db.bags.filter(b=>b.despescaId===d.id),tqs=tanquesDe(bags,d),tot=totTanques(tqs),x=difDesp(d.id);
    const sel=fb.tanque&&fb.produtoId?tqs.find(t=>t.k===chaveTq(fb.tanque,fb.produtoId)):null;
    if(sel){h+=`<section class="panel"><div class="curhead"><h2>${esc(sel.tanque)} · ${esc(sel.produto)}</h2><button class="novoBt" data-a="ajTq" data-v="${esc(sel.k)}">✏️ Ajustar</button></div>
      <div class="stat"><div><small>Bags</small><b class="num">${sel.n}</b></div><div><small>Líquido kg</small><b class="num">${fmtKg(sel.kg)}</b></div><div><small>Peixes</small><b class="num">${sel.q?fmtI(sel.q):'—'}</b></div><div><small>Média kg</small><b class="num">${sel.q||sel.aj&&sel.aj.med!=null?fmtKg(sel.med):'—'}</b></div></div>
      ${sel.aj?`<p class="note" style="color:var(--warn)">⚠️ Ajustado manualmente${sel.aj.por?' por '+esc(sel.aj.por):''}${sel.aj.em?' em '+fmtDH(sel.aj.em):''}. Calculado pelos bags: ${fmtKg(sel.calc.kg)} kg · ${fmtI(sel.calc.q)} peixes · média ${sel.calc.q?fmtKg(sel.calc.med):'—'} kg${sel.aj.obs?' — '+esc(sel.aj.obs):''}</p>`:''}
      ${sel.l.slice().sort((a,b)=>String(b.registradoEm).localeCompare(String(a.registradoEm))).map((b,i,a)=>`<button class="reg" data-a="bagEd" data-v="${b.id}"><div><span class="eqn">Bag ${a.length-i} · ${fmtData(b.data)}</span><div class="faz">${fmtHora(b.registradoEm)}${b.bruto!=null&&b.bruto!==''?` · bruto ${fmtKg(b.bruto)} − tara ${fmtKg(b.tara)}`:' · líquido direto'}${b.qtd?' · '+fmtI(b.qtd)+' peixes':''}${b.lancadoPor?' · '+esc(b.lancadoPor):''}${ehRecente(b.id)?' <span class="tag">editável</span>':''}</div>${b.obs?`<div class="obs">${esc(b.obs)}</div>`:''}</div><div class="lt">${fmtKg(b.peso)}<small>kg</small></div></button>`).join('')}</section>`}
    h+=`<section class="panel"><h2>Bags por tanque — ${esc(d.descricao)}</h2>${tqs.length?tabTanquesHtml(tqs,'ajTq')+'<p class="note">Toque num tanque para ajustar total, peixes ou média.</p>':'<div class="vazio">Nenhum bag nesta despesca.</div>'}
      <button class="primary" data-a="dif">⚖️ Diferença: despesca da fazenda × saída da semana</button></section>`;
    h+=rodapeHtml(tot,x)}
  el.innerHTML=h;
};
CAMPOS.desp=(f,el,ev)=>{if(f==='data'&&ev==='change'){if(el.value){fb.data=el.value;fbGuarda();render()}return}
  if(f==='liq'){fb.liq=el.checked;gravar(LIQ_K,fb.liq);render();setTimeout(()=>{const i=$('bagPeso');if(i)i.focus()},40);return}
  if(['peso','bruto','tara','qtd','obs'].includes(f)){fb[f]=el.value;fbGuarda()}
  if(f==='tara')gravar(TARA_K,fb.tara);
  if(f==='bruto'||f==='tara'){const c=$('liqCalc'),l=liqAtual();if(c)c.innerHTML=`Líquido: <b>${l>0?fmtKg(l)+' kg':(numBR(fb.bruto)>0?'<span style="color:var(--bad)">tara maior que o bruto</span>':'—')}</b>`}};
ACOES.desp={
  tq(v){fb.tanque=v;fbGuarda();render()},pr(v){fb.produtoId=v;fbGuarda();render()},
  tqNovo(){campoTexto('Novo tanque / viveiro','',n=>{n=n.toUpperCase();if(cad.tanques.some(t=>!t.inativo&&semAcento(t.nome)===semAcento(n))){toast('Já existe');return}cad.tanques.push(toque({id:'tq-'+uid(),nome:n}));salvarCad('Tanque cadastrado');fb.tanque=n;render()},'Ex.: VIVEIRO 01')},
  gravar(){if(!fb.tanque){toast('Escolha o tanque');return}if(!fb.produtoId){toast('Escolha o peixe');return}
    let bruto=null,tara=null;
    if(!fb.liq){bruto=numBR(fb.bruto);tara=numBR(fb.tara);if(!(tara>=0))tara=0;if(!(bruto>0)){toast('Informe o peso bruto');return}if(tara>=bruto){toast('Tara maior ou igual ao bruto — confira');return}}
    const kg=fb.liq?numBR(fb.peso):r3(bruto-tara);if(!(kg>0)){toast('Informe o peso líquido');return}if(kg>3000){toast('Peso muito alto — confira');return}
    if(despFechada(fb.data)){toast('Despesca encerrada — reabra na Gestão');return}
    const d=despescaDaData(fb.data,true),p=prodPorId(fb.produtoId);
    salvarReg('bags',{id:'bg-'+uid(),despescaId:d.id,data:fb.data,tanque:fb.tanque,produtoId:p.id,produto:p.nome,bruto:fb.liq?null:r3(bruto),tara:fb.liq?null:r3(tara),peso:r3(kg),qtd:parseInt(fb.qtd)||0,obs:fb.obs.trim()},true);
    fb.bruto='';fb.peso='';fb.qtd='';fb.obs='';fbGuarda();render();toast(`Bag de ${fmtKg(kg)} kg líquido gravado`);setTimeout(()=>{const i=$('bagPeso');if(i)i.focus()},40)},
  bagEd(id){const b=db.bags.find(x=>x.id===id);if(b)editarBag(b)},
  ajTq(k){const d=despescaDaData(fb.data,false);if(d)ajustarTanque(d,k)},
  dif(){const d=despescaDaData(fb.data,false);if(d)janelaDif(d.id,'',despescasOrd().map(x=>x.id))},
};
/* ajuste manual do tanque: total líquido, peixes e média (cada um pode ficar fora do cálculo dos bags) */
function ajustarTanque(d,k){
  if(d.encerrada){toast('Despesca encerrada — reabra para alterar');return}
  const t=tanquesDe(db.bags.filter(b=>b.despescaId===d.id),d).find(x=>x.k===k);if(!t)return;const a=t.aj||{};
  const ed=()=>janela(`<h3>✏️ Ajustar ${esc(t.tanque)} · ${esc(t.produto)}</h3><p class="note">Calculado pelos ${t.n} bag(s): <b>${fmtKg(t.calc.kg)} kg</b> · <b>${fmtI(t.calc.q)}</b> peixes · média <b>${t.calc.q?fmtKg(t.calc.med):'—'} kg</b>. Deixe em branco para usar o cálculo. Os bags não são alterados.</p>
    <div><label>Peso líquido total (kg)</label><input type="text" class="big" id="jK" inputmode="decimal" value="${a.kg!=null?txtBR(a.kg,3):''}" placeholder="${txtBR(t.calc.kg,3)}"></div>
    <div class="datas"><div><label>Qtd. de peixes</label><input type="number" id="jQ" value="${a.qtd!=null?a.qtd:''}" placeholder="${t.calc.q||''}"></div><div><label>Peso médio (kg/peixe)</label><input type="text" id="jM" inputmode="decimal" value="${a.med!=null?txtBR(a.med,3):''}" placeholder="automático"></div></div>
    <div><label>Motivo / observação</label><input type="text" id="jO" value="${esc(a.obs||'')}"></div>
    <div class="row">${t.aj?'<button class="danger" id="jR">↺ Restaurar cálculo</button>':''}<button id="jC">Cancelar</button><button class="primary" id="jS">Salvar</button></div>`,(j,fechar)=>{
    const salvar=v=>{d.ajTanque=d.ajTanque||{};if(v)d.ajTanque[k]=v;else delete d.ajTanque[k];toque(d);salvarCad(v?'Ajuste salvo':'Cálculo restaurado');fechar();render()};
    if(j.querySelector('#jR'))j.querySelector('#jR').onclick=()=>salvar(null);
    j.querySelector('#jC').onclick=fechar;
    j.querySelector('#jS').onclick=()=>{const vk=j.querySelector('#jK').value.trim(),vq=j.querySelector('#jQ').value.trim(),vm=j.querySelector('#jM').value.trim();
      const kg=vk?numBR(vk):null,qtd=vq?parseInt(vq):null,med=vm?numBR(vm):null;
      if(vk&&!(kg>0)){toast('Peso total inválido');return}if(vq&&!(qtd>=0)){toast('Quantidade inválida');return}if(vm&&!(med>0)){toast('Média inválida');return}
      if(kg==null&&qtd==null&&med==null){salvar(null);return}
      salvar({kg:kg==null?null:r3(kg),qtd,med:med==null?null:r3(med),obs:j.querySelector('#jO').value.trim(),por:quem(),em:agora()})}});
  if(cadLiberado)ed();else comSenha(ed,'Senha para ajustar o tanque');
}
function editarBag(b){
  if(despFechada(b.data)){toast('Despesca encerrada — reabra para alterar');return}
  const comBruto=b.bruto!=null&&b.bruto!=='';
  const ed=()=>janela(`<h3>✏️ Bag — ${esc(b.tanque)} · ${esc(b.produto)}</h3>
    <label class="chk"><input type="checkbox" id="jL" ${comBruto?'':'checked'}> Peso LÍQUIDO direto</label>
    <div id="jBT" ${comBruto?'':'hidden'} class="datas"><div><label>Bruto (kg)</label><input type="text" class="big" id="jB" inputmode="decimal" value="${comBruto?txtBR(b.bruto,3):''}"></div><div><label>Tara (kg)</label><input type="text" id="jTa" inputmode="decimal" value="${comBruto?txtBR(b.tara,3):txtBR(numBR(fb.tara)||0,3)}"></div></div>
    <div id="jLQ" ${comBruto?'hidden':''}><label>Peso líquido (kg)</label><input type="text" class="big" id="jP" inputmode="decimal" value="${txtBR(b.peso,3)}"></div>
    <p class="note" id="jCalc"></p>
    <div class="datas"><div><label>Peixes</label><input type="number" id="jQ" value="${b.qtd||''}"></div><div><label>Tanque</label><select id="jT">${ativos(cad.tanques).map(t=>`<option ${t.nome===b.tanque?'selected':''}>${esc(t.nome)}</option>`).join('')}</select></div></div>
    <div><label>Data</label><input type="date" id="jD" value="${b.data}"></div>
    <div><label>Observação</label><input type="text" id="jO" value="${esc(b.obs||'')}"></div>
    <div class="row"><button class="danger" id="jX">🗑 Excluir</button><button class="primary" id="jS">Salvar</button></div>`,(j,fechar)=>{
    const q=s=>j.querySelector(s),liq=()=>q('#jL').checked;
    const calc=()=>{if(liq()){q('#jCalc').textContent='';return}const br=numBR(q('#jB').value),ta=numBR(q('#jTa').value)||0;q('#jCalc').innerHTML=br>0?`Líquido: <b>${fmtKg(r3(br-ta))} kg</b>`:''};
    q('#jL').onchange=()=>{q('#jBT').hidden=liq();q('#jLQ').hidden=!liq();calc()};q('#jB').oninput=calc;q('#jTa').oninput=calc;calc();
    q('#jX').onclick=()=>{fechar();confirmarExcluir(`Excluir bag de ${fmtKg(b.peso)} kg?`,()=>{apagarReg('bags',b.id);render();toast('Bag excluído')})};
    q('#jS').onclick=()=>{let br=null,ta=null,kg;
      if(liq()){kg=numBR(q('#jP').value)}else{br=numBR(q('#jB').value);ta=numBR(q('#jTa').value)||0;if(!(br>0)){toast('Bruto inválido');return}if(ta>=br){toast('Tara maior ou igual ao bruto');return}kg=r3(br-ta)}
      if(!(kg>0)){toast('Peso inválido');return}
      const nd=q('#jD').value||b.data,dn=despescaDaData(nd,true);if(dn.encerrada){toast('A despesca dessa data está encerrada');return}
      salvarReg('bags',{...b,data:nd,despescaId:dn.id,bruto:br==null?null:r3(br),tara:ta==null?null:r3(ta),peso:r3(kg),qtd:parseInt(q('#jQ').value)||0,tanque:q('#jT').value||b.tanque,obs:q('#jO').value.trim()},false);fechar();render();toast('Bag salvo')}});
  if(ehRecente(b.id)||cadLiberado)ed();else comSenha(ed);
}
