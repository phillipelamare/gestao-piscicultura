
/* =====================================================================
   RELATÓRIOS (igual ao Gestão de Tratos: Por dia / Por período,
   lista por grupo, toque para ver embaixo, Selecionar para exportar)
   ===================================================================== */
const gr={modo:'dia',dia:chaveDia(),per:'mes',de:'',ate:'',aberto:'',selModo:false,sel:new Set()};
ENTRAR.grel=()=>{gr.modo='dia';gr.dia=chaveDia();gr.aberto='';gr.selModo=false;gr.sel=new Set();aplicaPer(gr,'7')};
const relPer=()=>gr.modo==='dia'?{de:gr.dia,ate:gr.dia}:{de:gr.de,ate:gr.ate};
const rotPer=(de,ate)=>!de&&!ate?'Todo o período':de===ate?fmtData(de):`${de?fmtData(de):'início'} a ${ate?fmtData(ate):'hoje'}`;
const naFaixa=(k,de,ate)=>(!de||k>=de)&&(!ate||k<=ate);
const semDados=(titulo,sub,msg)=>({titulo,sub:[sub],blocos:[{txt:msg||'Nenhum registro no período.'}]});

function relVendasP(de,ate,parte){
  const l=db.vendas.filter(v=>naFaixa(v.data,de,ate)).sort((a,b)=>a.data.localeCompare(b.data)||String(a.registradoEm).localeCompare(String(b.registradoEm)));
  const kg=r3(l.reduce((s,v)=>s+pesoVenda(v),0)),rs=r2(l.reduce((s,v)=>s+valorVenda(v),0)),sub=rotPer(de,ate);
  const resumo={kv:[['Vendas',String(l.length)],['Peso vendido',fmtKg(kg)+' kg'],['Faturamento',fmtR(rs),null,true],['Preço médio',kg?fmtR(rs/kg)+'/kg':'—']]};
  if(parte==='cli'){const g=agrupaItens(l,v=>v.cliente);return{titulo:'Vendas por cliente',sub:[sub],xlsNome:'Por cliente',blocos:[resumo,{cols:[{t:'Cliente',w:40},{t:'Vendas',w:10,al:'r'},{t:'Kg',w:14,al:'r'},{t:'Valor',w:16,al:'r'},{t:'R$/kg',w:12,al:'r'}],linhas:g.map(x=>[x.k,String(x.n.size),fmtKg(x.kg),fmtR(x.r),fmtN2(x.kg?x.r/x.kg:0)]),total:['TOTAL',String(l.length),fmtKg(kg),fmtR(rs),fmtN2(kg?rs/kg:0)]}]}}
  if(parte==='cls'){const g=agrupaItens(l,(v,i)=>i.produto);return{titulo:'Vendas por peixe',sub:[sub],xlsNome:'Por peixe',blocos:[resumo,{cols:[{t:'Peixe',w:40},{t:'Kg',w:14,al:'r'},{t:'Valor',w:16,al:'r'},{t:'R$/kg',w:12,al:'r'}],linhas:g.map(x=>[x.k,fmtKg(x.kg),fmtR(x.r),fmtN2(x.kg?x.r/x.kg:0)]),total:['TOTAL',fmtKg(kg),fmtR(rs),fmtN2(kg?rs/kg:0)]}]}}
  return{titulo:'Vendas',sub:[sub],xlsNome:'Vendas',blocos:[resumo,{cols:[{t:'Data',w:11},{t:'Nº',w:7},{t:'Cliente',w:24},{t:'Itens',w:28},{t:'Kg',w:11,al:'r'},{t:'Valor',w:14,al:'r'},{t:'Cond.',w:10}],linhas:l.map(v=>[fmtData(v.data),v.num?String(v.num).padStart(4,'0'):'—',v.cliente,[...new Set((v.itens||[]).map(i=>i.produto))].join(', '),fmtKg(pesoVenda(v)),fmtR(valorVenda(v)),v.cond||'']),total:['TOTAL','','','',fmtKg(kg),fmtR(rs),'']}]};
}
/* descontos dados no recebimento: os ligados a um recebimento ficam nele; os lançados sem valor aparecem sozinhos */
const descSoltos=(de,ate,cli)=>db.ajustes.filter(a=>a.tipo==='C'&&/^Desconto no recebimento/.test(a.desc||'')&&naFaixa(a.data,de,ate)&&(!cli||a.clienteId===cli)&&!db.receb.some(r=>r.ajusteId===a.id));
function relRecebP(de,ate){
  const l=db.receb.filter(r=>naFaixa(r.data,de,ate)).sort((a,b)=>a.data.localeCompare(b.data)),ds=descSoltos(de,ate);const tot=r2(l.reduce((s,r)=>s+Number(r.valor||0),0)),td=r2(l.reduce((s,r)=>s+Number(r.desconto||0),0)+ds.reduce((s,a)=>s+Number(a.valor||0),0));
  const pf={};l.forEach(r=>pf[r.forma||'—']=r2((pf[r.forma||'—']||0)+Number(r.valor)));
  const linhas=l.map(r=>[r.data,fmtData(r.data),r.cliente,r.forma||'',r.doc||'',r.vendedor||'',fmtR(r.valor),r.desconto?fmtR(r.desconto):'']).concat(ds.map(a=>[a.data,fmtData(a.data),a.cliente,'Só desconto','',a.vendedor||'','',fmtR(a.valor)])).sort((x,y)=>x[0].localeCompare(y[0])).map(x=>x.slice(1));
  return{titulo:'Recebimentos',sub:[rotPer(de,ate)],xlsNome:'Recebimentos',blocos:[{kv:[['Recebimentos',String(l.length)],['Total recebido',fmtR(tot),'#1f8f4e',true]].concat(td?[['Descontos concedidos',fmtR(td),'#b3261e']]:[]).concat(Object.entries(pf).map(([k,v])=>['— '+k,fmtR(v)]))},
    {cols:[{t:'Data',w:11},{t:'Cliente',w:28},{t:'Forma',w:12},{t:'Doc.',w:10},{t:'Vendedor',w:12},{t:'Valor',w:13,al:'r'},{t:'Desconto',w:12,al:'r'}],linhas,total:['TOTAL','','','','',fmtR(tot),td?fmtR(td):'']}]};
}
function relCobranca(){
  const cart=carteira().filter(({t})=>t.atraso>Number(cad.params.tolerancia||0)).sort((a,b)=>ordTxt(a.c.nome,b.c.nome)||a.t.venc.localeCompare(b.t.venc));const tot=r2(cart.reduce((s,x)=>s+x.t.aberto,0));
  const fx={'A vencer':0};FAIXAS.forEach(f=>fx[f[2]]=0);carteira().forEach(({t})=>{const k=t.atraso>0?t.faixa:'A vencer';fx[k]=r2((fx[k]||0)+t.aberto)});
  return{titulo:'Cobrança — títulos vencidos',sub:['Posição em '+fmtData(chaveDia())],xlsNome:'Cobrança',blocos:[{tit:'Carteira por faixa de atraso',kv:Object.entries(fx).map(([k,v])=>[k,fmtR(v),k!=='A vencer'&&v>0?'#b3261e':null])},
    {tit:'Títulos vencidos',cols:[{t:'Cliente',w:26},{t:'Telefone',w:14},{t:'Título',w:10},{t:'Vencimento',w:11},{t:'Aberto',w:13,al:'r'},{t:'Atraso',w:9,al:'r'}],linhas:cart.map(({c,t})=>[c.nome,c.tel||'',t.tipo==='VENDA'?(t.rec.num?String(t.rec.num).padStart(4,'0'):'—'):'Ajuste',fmtData(t.venc),fmtR(t.aberto),t.atraso+' d']),total:['TOTAL','','','',fmtR(tot),'']}]};
}
function relSaldos(){
  const l=cad.clientes.map(c=>({c,p:posicao(c.id)})).filter(x=>Math.abs(x.p.saldo)>0.004).sort((a,b)=>b.p.aberto-a.p.aberto);
  const ta=r2(l.reduce((s,x)=>s+x.p.aberto,0)),tv=r2(l.reduce((s,x)=>s+x.p.vencido,0));
  return{titulo:'Posição dos clientes',sub:['Saldos em '+fmtData(chaveDia())],xlsNome:'Saldos',blocos:[{kv:[['Clientes com saldo',String(l.length)],['Total em aberto',fmtR(ta),null,true],['Total vencido',fmtR(tv),tv>0?'#b3261e':null]]},
    {cols:[{t:'Cliente',w:34},{t:'Telefone',w:15},{t:'Em aberto',w:15,al:'r'},{t:'Vencido',w:15,al:'r'},{t:'Maior atraso',w:12,al:'r'}],linhas:l.map(x=>[x.c.nome,x.c.tel||'',fmtR(x.p.aberto),fmtR(x.p.vencido),x.p.maiorAtraso?x.p.maiorAtraso+' d':'']),cores:l.map(x=>x.p.vencido>0?[null,null,null,'#b3261e',null]:null),total:['TOTAL','',fmtR(ta),fmtR(tv),'']}]};
}
function despescasNoPer(de,ate){return despescasOrd().filter(d=>(!ate||d.ini<=ate)&&(!de||(d.fim||d.ini)>=de)).reverse()}
function relFechP(de,ate){const ds=despescasNoPer(de,ate);if(!ds.length)return semDados('Fechamento da despesca',rotPer(de,ate),'Nenhuma despesca no período.');
  if(ds.length===1)return relFech(apurar(ds[0].id));
  const rs=ds.map(d=>relFech(apurar(d.id)));return{titulo:'Fechamento das despescas',sub:[rotPer(de,ate)],xlsNome:'Fechamento',blocos:rs.flatMap(r=>[{kv:[[r.sub[0],r.sub[1],null,true]]},...r.blocos])}}
function relBagsP(de,ate){
  const l=db.bags.filter(b=>naFaixa(b.data,de,ate)).sort((a,b)=>a.data.localeCompare(b.data)||String(a.registradoEm).localeCompare(String(b.registradoEm)));const r=resumoBags(l);
  const g=k=>Object.values(l.reduce((o,b)=>{const x=k(b);(o[x]=o[x]||{k:x,l:[]}).l.push(b);return o},{})).map(x=>({k:x.k,...resumoBags(x.l)}));
  return{titulo:'Produção (bags)',sub:[rotPer(de,ate)],xlsNome:'Bags',blocos:[{kv:[['Bags',String(r.n)],['Peso líquido',fmtKg(r.kg)+' kg',null,true],['Peixes',r.q?fmtI(r.q):'—'],['Peso médio',r.q?fmtKg(r.med)+' kg':'—']]},
    {tit:'Por tanque e peixe',cols:[{t:'Tanque · peixe',w:40},{t:'Bags',w:10,al:'r'},{t:'Kg',w:14,al:'r'},{t:'Peixes',w:12,al:'r'}],linhas:g(b=>b.tanque+' · '+b.produto).sort((a,b)=>b.kg-a.kg).map(x=>[x.k,String(x.n),fmtKg(x.kg),x.q?fmtI(x.q):'']),total:['TOTAL',String(r.n),fmtKg(r.kg),r.q?fmtI(r.q):'']},
    {tit:'Por dia',cols:[{t:'Data',w:20},{t:'Bags',w:10,al:'r'},{t:'Kg',w:14,al:'r'}],linhas:g(b=>b.data).sort((a,b)=>a.k.localeCompare(b.k)).map(x=>[fmtData(x.k),String(x.n),fmtKg(x.kg)])},
    {tit:'Bags',cols:[{t:'Data',w:11},{t:'Hora',w:8},{t:'Tanque',w:18},{t:'Peixe',w:16},{t:'Kg',w:11,al:'r'},{t:'Peixes',w:9,al:'r'},{t:'Lançado por',w:14}],linhas:l.map(b=>[fmtData(b.data),fmtHora(b.registradoEm),b.tanque,b.produto,fmtKg(b.peso),b.qtd?fmtI(b.qtd):'',b.lancadoPor||''])}]};
}
function relDoaP(de,ate){const l=db.doacoes.filter(d=>naFaixa(d.data,de,ate)).sort((a,b)=>a.data.localeCompare(b.data));const kg=r3(l.reduce((s,d)=>s+Number(d.peso||0),0));
  return{titulo:'Doações',sub:[rotPer(de,ate)],xlsNome:'Doações',blocos:[{kv:[['Doações',String(l.length)],['Peso doado',fmtKg(kg)+' kg',null,true]]},
    {cols:[{t:'Data',w:11},{t:'Destinatário',w:30},{t:'Peixe',w:16},{t:'Kg',w:11,al:'r'},{t:'Peixes',w:9,al:'r'},{t:'Finalidade',w:20}],linhas:l.map(d=>[fmtData(d.data),d.destinatario,d.produto||'',fmtKg(d.peso),d.qtd?fmtI(d.qtd):'',d.finalidade||'']),total:['TOTAL','','',fmtKg(kg),'','']}]}}
function relComparativo(){const l=despescasOrd().map(d=>({d,a:apurar(d.id)})).filter(x=>x.a.kg||x.a.prod.kg);
  return{titulo:'Comparativo entre despescas',sub:[l.length+' despescas'],xlsNome:'Comparativo',blocos:[{cols:[{t:'Despesca',w:34},{t:'Kg vend.',w:11,al:'r'},{t:'Faturamento',w:14,al:'r'},{t:'R$/kg',w:9,al:'r'},{t:'Quebra',w:9,al:'r'},{t:'Custo/kg',w:10,al:'r'},{t:'Margem',w:13,al:'r'}],
    linhas:l.map(({d,a})=>[d.descricao.replace(/^(\S+) (\d{4}) \| /,'$1/$2 ').replace(/ \((\d\d\/\d\d) a .*\)/,' ($1)'),fmtKg(a.kg),fmtR(a.fat),fmtN2(a.pm),a.prod.kg?fmtP(a.pct):'—',a.custo?fmtN2(a.custoKg):'—',fmtR(a.margem)])}]}}
function relCustosP(de,ate){const l=db.custos.filter(c=>naFaixa(c.data,de,ate)).sort((a,b)=>a.data.localeCompare(b.data));const tot=r2(l.reduce((s,c)=>s+Number(c.valor||0),0));
  const pc={},re={};l.forEach(c=>{pc[c.categoria]=r2((pc[c.categoria]||0)+Number(c.valor));if(c.pago==='reembolsar')re[c.quem||'—']=r2((re[c.quem||'—']||0)+Number(c.valor))});
  return{titulo:'Despesas',sub:[rotPer(de,ate)],xlsNome:'Despesas',blocos:[{kv:[['Lançamentos',String(l.length)],['Total de despesas',fmtR(tot),null,true]].concat(Object.entries(re).map(([k,v])=>['A reembolsar — '+k,fmtR(v),'#b3261e']))},
    {tit:'Por categoria',cols:[{t:'Categoria',w:50},{t:'Valor',w:18,al:'r'}],linhas:Object.entries(pc).sort((a,b)=>b[1]-a[1]).map(([k,v])=>[k,fmtR(v)]),total:['TOTAL',fmtR(tot)]},
    {tit:'Lançamentos',cols:[{t:'Data',w:11},{t:'Categoria',w:20},{t:'Descrição',w:30},{t:'Pago por',w:18},{t:'Valor',w:13,al:'r'}],linhas:l.map(c=>[fmtData(c.data),c.categoria,c.desc||'',pagoPorTxt(c),fmtR(c.valor)]),total:['TOTAL','','','',fmtR(tot)]}]}}
function relAcertoP(de,ate){const s={de:ga.de,ate:ga.ate,vend:ga.vend,per:ga.per};ga.de=de;ga.ate=ate;ga.vend='';const r=relAcerto(acerto());Object.assign(ga,s);return r}
const RELS=[
  {g:'🐟 Vendas',id:'vend',t:'Vendas',d:'cada venda com cliente, peso, valor e condição',f:(a,b)=>relVendasP(a,b)},
  {g:'🐟 Vendas',id:'vcli',t:'Vendas por cliente',d:'kg, valor e preço médio de cada cliente',f:(a,b)=>relVendasP(a,b,'cli')},
  {g:'🐟 Vendas',id:'vcls',t:'Vendas por peixe',d:'kg, valor e preço médio de cada peixe',f:(a,b)=>relVendasP(a,b,'cls')},
  {g:'💰 Recebimentos e cobrança',id:'rec',t:'Recebimentos',d:'o que entrou, por forma de pagamento',f:(a,b)=>relRecebP(a,b)},
  {g:'💰 Recebimentos e cobrança',id:'cob',t:'Cobrança',d:'títulos vencidos por cliente e faixa de atraso (posição de hoje)',f:()=>relCobranca()},
  {g:'💰 Recebimentos e cobrança',id:'sal',t:'Posição dos clientes',d:'saldo em aberto e vencido de cada cliente (hoje)',f:()=>relSaldos()},
  {g:'📦 Despesca e produção',id:'fech',t:'Fechamento da despesca',d:'vendido × despescado × doado, quebra, custo e margem',f:(a,b)=>relFechP(a,b)},
  {g:'📦 Despesca e produção',id:'bags',t:'Produção (bags)',d:'bags por tanque, peixe e dia',f:(a,b)=>relBagsP(a,b)},
  {g:'📦 Despesca e produção',id:'doa',t:'Doações',d:'peixe doado por destinatário',f:(a,b)=>relDoaP(a,b)},
  {g:'📦 Despesca e produção',id:'comp',t:'Comparativo entre despescas',d:'kg, preço médio, quebra, custo/kg e margem de cada semana',f:()=>relComparativo()},
  {g:'💸 Despesas e acerto',id:'cus',t:'Despesas',d:'por categoria e quem pagou (reembolsos)',f:(a,b)=>relCustosP(a,b)},
  {g:'💸 Despesas e acerto',id:'ace',t:'Acerto com a fazenda',d:'recebido, repassado e valor em mãos',f:(a,b)=>relAcertoP(a,b)},
];
const relDe=id=>{const r=RELS.find(x=>x.id===id),p=relPer();return r.f(p.de,p.ate)};
function relHtml(rel){
  const al=(b,i)=>b.cols[i]&&b.cols[i].al==='r'?'r':'';
  return rel.blocos.map(b=>(b.tit?`<div class="secTit">${esc(b.tit)}</div>`:'')
    +(b.kv?`<div class="kv">${b.kv.map(r=>`<div class="${r[3]?'forte':''}"><span>${esc(r[0])}</span><b${r[2]?` style="color:${r[2]}"`:''}>${esc(r[1])}</b></div>`).join('')}</div>`:'')
    +(b.txt?`<p class="note" style="white-space:pre-line">${esc(b.txt)}</p>`:'')
    +(b.cols?`<div class="tabWrap"><table class="tabela"><tr>${b.cols.map((c,i)=>`<th class="${al(b,i)}">${esc(c.t)}</th>`).join('')}</tr>${b.linhas.length?b.linhas.map((l,li)=>l&&l.sub?`<tr><td colspan="${b.cols.length}" style="font-size:.8rem;color:var(--muted);padding-top:0">${esc(l.sub)}</td></tr>`:`<tr>${l.map((v,i)=>`<td class="${al(b,i)}"${b.cores&&b.cores[li]&&b.cores[li][i]?` style="color:${b.cores[li][i]}"`:''}>${esc(v??'')}</td>`).join('')}</tr>`).join(''):`<tr><td colspan="${b.cols.length}">Nenhum registro.</td></tr>`}${b.total?`<tr class="tot">${b.total.map((v,i)=>`<td class="${al(b,i)}">${esc(v??'')}</td>`).join('')}</tr>`:''}</table></div>`:'')).join('');
}
function juntarRels(ids){const p=relPer(),rs=ids.map(relDe);
  return{titulo:'Relatórios',sub:[rotPer(p.de,p.ate)],xlsNome:'Relatórios',blocos:rs.flatMap(r=>[{kv:[[r.titulo.toUpperCase(),(r.sub||[]).join(' · '),'#0d47a1',true]]},...r.blocos])}}
function diaNavHtml(k,f){return `<div class="diaNav"><button data-a="diaMenos">◀</button><input type="date" data-f="${f}" value="${k}"><button data-a="diaMais">▶</button></div>${k===chaveDia()?'<p class="note" style="text-align:center;margin-top:-6px"><span class="hojeTag">Hoje</span> '+nomeDia(k)+'</p>':`<p class="note" style="text-align:center;margin-top:-6px">${nomeDia(k)}</p>`}`}
RENDER.grel=()=>{
  const p=relPer();let h=`<section class="panel">`;
  h+=`<div class="relModo"><button data-a="modo" data-v="dia" class="${gr.modo==='dia'?'sel':''}">📅 Por dia</button><button data-a="modo" data-v="per" class="${gr.modo==='per'?'sel':''}">📆 Por período</button></div>`;
  h+=gr.modo==='dia'?diaNavHtml(gr.dia,'dia'):perHtml(gr);
  h+=`<button data-a="selModo" class="${gr.selModo?'primary':''}" style="${gr.selModo?'':'border-color:var(--accent);color:var(--accent)'}">${gr.selModo?'✖ Cancelar seleção':'☑ Selecionar para exportar'}</button>`;
  if(gr.selModo)h+=`<div class="row"><button class="mini" data-a="todos">✓ Marcar todos</button><button class="mini" data-a="nenhum">Desmarcar</button></div><div class="compart"><button class="verde" data-a="expSel" data-v="pdf">📄 PDF (${gr.sel.size})</button><button class="verde" data-a="expSel" data-v="img">🖼 Foto</button><button class="verde" data-a="expSel" data-v="xls">📊 Excel</button></div>`;
  h+=`<p class="note">${gr.selModo?'Marque os relatórios e use os botões acima para gerar tudo num arquivo só.':'Toque num relatório para ver aqui embaixo. Para enviar vários juntos, use <b>Selecionar para exportar</b>.'}</p>`;
  let grp='';RELS.forEach(r=>{if(r.g!==grp){grp=r.g;h+=`<div class="gRelGrp">${esc(grp)}</div>`}
    const ab=!gr.selModo&&gr.aberto===r.id,mk=gr.sel.has(r.id);
    h+=`<button class="gRelIt ${ab||mk?'aberto':''}" data-a="${gr.selModo?'marca':'abre'}" data-v="${r.id}">${gr.selModo?`<span class="chk">${mk?'☑':'☐'}</span>`:''}<span><b>${esc(r.t)}</b><small>${esc(r.d)}</small></span>${gr.selModo?'':`<span class="seta">${ab?'▲':'▼'}</span>`}</button>`;
    if(ab){let rel;try{rel=relDe(r.id)}catch(e){console.error(e);rel=semDados(r.t,'','Não deu para montar este relatório.')}
      h+=`<div class="relPrev"><div class="compart"><button class="verde" data-a="exp" data-v="pdf">📄 PDF</button><button class="verde" data-a="exp" data-v="img">🖼 Foto</button><button class="verde" data-a="exp" data-v="xls">📊 Excel</button></div>${relHtml(rel)}</div>`}});
  h+=`</section>`;$('t-grel').innerHTML=h;
};
CAMPOS.grel=(f,el)=>{if(f==='dia'){if(el.value){gr.dia=el.value;render()}return}if(f==='de'||f==='ate'){gr[f]=el.value;gr.per='';ajustaPar(gr,f);render()}};
ACOES.grel={modo(v){gr.modo=v;render()},per(v){aplicaPer(gr,v);render()},diaMenos(){gr.dia=somaDias(gr.dia,-1);render()},diaMais(){gr.dia=somaDias(gr.dia,1);render()},
  selModo(){gr.selModo=!gr.selModo;gr.sel=new Set();render()},todos(){RELS.forEach(r=>gr.sel.add(r.id));render()},nenhum(){gr.sel.clear();render()},
  marca(id){gr.sel.has(id)?gr.sel.delete(id):gr.sel.add(id);render()},abre(id){gr.aberto=gr.aberto===id?'':id;render()},
  exp(t){const r=RELS.find(x=>x.id===gr.aberto);if(!r)return;const p=relPer();return exportarRel(relDe(r.id),t,`${r.t} ${rotPer(p.de,p.ate).replace(/\//g,'-')}`)},
  expSel(t){if(!gr.sel.size){toast('Marque pelo menos um relatório');return}const ids=RELS.filter(r=>gr.sel.has(r.id)).map(r=>r.id),p=relPer();return exportarRel(juntarRels(ids),t,`Relatorios ${rotPer(p.de,p.ate).replace(/\//g,'-')}`)}};

/* =====================================================================
   RESUMO (painel da Gestão)
   ===================================================================== */
RENDER.gres=()=>{
  const h0=chaveDia(),vh=db.vendas.filter(v=>v.data===h0),rh=db.receb.filter(r=>r.data===h0),bh=db.bags.filter(b=>b.data===h0);
  const kgH=r3(vh.reduce((s,v)=>s+pesoVenda(v),0)),rsH=r2(vh.reduce((s,v)=>s+valorVenda(v),0)),recH=r2(rh.reduce((s,r)=>s+Number(r.valor),0)),bH=resumoBags(bh);
  let aRec=0,venc=0,nV=0;cad.clientes.forEach(c=>{const p=posicao(c.id);aRec=r2(aRec+p.aberto);venc=r2(venc+p.vencido);if(p.vencido>0)nV++});
  const tRec=r2(db.receb.reduce((s,r)=>s+Number(r.valor||0),0)),tRep=r2(db.repasses.reduce((s,r)=>s+Number(r.valor||0),0)),tMao=r2(db.custos.filter(c=>c.pago==='emmaos').reduce((s,c)=>s+Number(c.valor||0),0));
  const d=despescaDaData(h0,false)||despescasOrd()[0];
  let h=`<section class="panel"><h2>Hoje · ${fmtData(h0)}</h2><div class="stat"><div><small>Vendas</small><b class="num">${vh.length}</b></div><div><small>Kg vendidos</small><b class="num">${fmtKg(kgH)}</b></div><div><small>Faturado</small><b class="num">${fmtR(rsH).replace('R$ ','')}</b></div></div>
    <div class="stat"><div><small>Recebido</small><b class="num pos">${fmtR(recH).replace('R$ ','')}</b></div><div><small>Bags</small><b class="num">${bH.n}</b></div><div><small>Kg despescado</small><b class="num">${fmtKg(bH.kg)}</b></div></div></section>`;
  if(d){const a=apurar(d.id);h+=`<section class="panel"><div class="curhead"><h2>Despesca</h2>${d.encerrada?'<span class="estado fechada">ENCERRADA</span>':'<span class="estado aberta">ABERTA</span>'}</div><p class="note">${esc(d.descricao)}</p>
    <div class="kv"><div><span>Vendido</span><b>${fmtKg(a.kg)} kg · ${fmtR(a.fat)}</b></div><div><span>Preço médio</span><b>${fmtR(a.pm)}/kg</b></div><div><span>Despescado (bags)</span><b>${fmtKg(a.prod.kg)} kg</b></div><div><span>Diferença (quebra)</span><b class="${a.dif>0?'neg':''}">${fmtKg(a.dif)} kg · ${fmtP(a.pct)}</b></div><div><span>Custo · custo/kg</span><b>${fmtR(a.custo)} · ${fmtR(a.custoKg)}</b></div><div class="forte"><span>Margem bruta</span><b class="${a.margem<0?'neg':'pos'}">${fmtR(a.margem)}</b></div></div>
    <button data-ir="gfech">📦 Abrir fechamento</button></section>`}
  h+=`<section class="panel"><h2>Carteira de clientes</h2><div class="kv"><div><span>A receber</span><b>${fmtR(aRec)}</b></div><div class="forte"><span>Vencido (${nV} cliente${nV===1?'':'s'})</span><b class="${venc>0?'neg':''}">${fmtR(venc)}</b></div></div><button data-ir="gcob">⏰ Cobrança</button></section>
    <section class="panel"><h2>Dinheiro em mãos (geral)</h2><div class="kv"><div><span>Recebido dos clientes</span><b>${fmtR(tRec)}</b></div><div><span>− Repassado à fazenda</span><b>${fmtR(tRep)}</b></div><div><span>− Despesas pagas em mãos</span><b>${fmtR(tMao)}</b></div><div class="forte"><span>= Em mãos</span><b>${fmtR(r2(tRec-tRep-tMao))}</b></div></div><button data-ir="gacer">🤝 Acerto com a fazenda</button></section>`;
  $('t-gres').innerHTML=h;
};

/* =====================================================================
   VISUALIZAR (só olhar, sem lançar; atualiza sozinho)
   ===================================================================== */
const gw={modo:'dia',dia:chaveDia(),per:'7',de:'',ate:''};
ENTRAR.ver=()=>{gw.modo='dia';gw.dia=chaveDia();aplicaPer(gw,'7')};
const verPer=()=>gw.modo==='dia'?{de:gw.dia,ate:gw.dia}:{de:gw.de,ate:gw.ate};
function relResumoDia(){const {de,ate}=verPer(),b=relBagsP(de,ate),v=relVendasP(de,ate),r=relRecebP(de,ate);
  return{titulo:gw.modo==='dia'?'Resumo do dia':'Resumo do período',sub:[rotPer(de,ate)],xlsNome:'Resumo',blocos:[
    {tit:'Despesca (bags)',kv:b.blocos[0].kv},Object.assign({},b.blocos[1],{tit:'Despesca por tanque e peixe'}),
    {tit:'Vendas',kv:v.blocos[0].kv},Object.assign({},v.blocos[1],{tit:'Vendas'}),
    {tit:'Recebimentos',kv:r.blocos[0].kv},Object.assign({},r.blocos[1],{tit:'Recebimentos'})]}}
RENDER.ver=()=>{
  const {de,ate}=verPer(),dia=gw.modo==='dia',dt=x=>dia?fmtHora(x.registradoEm):fmtDM(x.data);
  const vs=db.vendas.filter(v=>naFaixa(v.data,de,ate)).sort((a,b)=>b.data.localeCompare(a.data)||String(b.registradoEm).localeCompare(String(a.registradoEm)));
  const rs=db.receb.filter(r=>naFaixa(r.data,de,ate)).sort((a,b)=>b.data.localeCompare(a.data)||String(b.registradoEm||'').localeCompare(String(a.registradoEm||'')));
  const bs=db.bags.filter(b=>naFaixa(b.data,de,ate));
  const kg=r3(vs.reduce((s,v)=>s+pesoVenda(v),0)),rv=r2(vs.reduce((s,v)=>s+valorVenda(v),0)),rr=r2(rs.reduce((s,r)=>s+Number(r.valor),0)),rb=resumoBags(bs);
  const porT=Object.values(bs.reduce((o,b)=>{const x=b.tanque+' · '+b.produto;(o[x]=o[x]||{k:x,l:[]}).l.push(b);return o},{})).map(x=>({k:x.k,...resumoBags(x.l)})).sort((a,b)=>b.kg-a.kg);
  $('t-ver').innerHTML=`<section class="panel"><div class="relModo"><button data-a="modo" data-v="dia" class="${dia?'sel':''}">📅 Por dia</button><button data-a="modo" data-v="per" class="${dia?'':'sel'}">📆 Por período</button></div>
     ${dia?diaNavHtml(gw.dia,'dia'):perHtml(gw)}<p class="note">Atualiza sozinho enquanto a tela estiver aberta.</p></section>
   <section class="panel"><h2>Despesca</h2><div class="stat"><div><small>Bags</small><b class="num">${rb.n}</b></div><div><small>Kg despescado</small><b class="num">${fmtKg(rb.kg)}</b></div><div><small>Peixes</small><b class="num">${rb.q?fmtI(rb.q):'—'}</b></div></div>
     ${porT.length?tabHtml(['Tanque · peixe','Bags','Kg'],porT.map(x=>[x.k,String(x.n),fmtKg(x.kg)])):'<div class="vazio">Nenhum bag.</div>'}</section>
   <section class="panel"><h2>Vendas</h2><div class="stat"><div><small>Vendas</small><b class="num">${vs.length}</b></div><div><small>Kg vendidos</small><b class="num">${fmtKg(kg)}</b></div><div><small>Faturado</small><b class="num">${fmtR(rv).replace('R$ ','')}</b></div></div>
     ${vs.map(v=>`<div class="reg" style="cursor:default"><div><span class="eqn">${esc(v.cliente)}</span><div class="faz">${dt(v)} · ${esc((v.itens||[]).map(i=>i.produto+' '+i.classe).join(', '))}${v.vendedor?' · '+esc(v.vendedor):''}</div></div><div class="lt">${fmtR(valorVenda(v))}<small>${fmtKg(pesoVenda(v))} kg</small></div></div>`).join('')||'<div class="vazio">Nenhuma venda.</div>'}</section>
   <section class="panel"><h2>Recebimentos</h2><div class="stat"><div><small>Recebimentos</small><b class="num">${rs.length}</b></div><div><small>Recebido</small><b class="num pos">${fmtR(rr).replace('R$ ','')}</b></div></div>
     ${rs.map(r=>`<div class="reg" style="cursor:default"><div><span class="eqn">${esc(r.cliente)}</span><div class="faz">${dia?'':fmtDM(r.data)+' · '}${esc(r.forma||'')}${r.vendedor?' · '+esc(r.vendedor):''}</div></div><div class="lt mais">${fmtR(r.valor)}</div></div>`).join('')||'<div class="vazio">Nenhum recebimento.</div>'}</section>
   ${vs.length||rs.length||bs.length?`<section class="panel">${botoesExp()}</section>`:''}`;
};
CAMPOS.ver=(f,el)=>{if(f==='dia'&&el.value){gw.dia=el.value;render();return}if(f==='de'||f==='ate'){gw[f]=el.value;gw.per='';ajustaPar(gw,f);render()}};
ACOES.ver={modo(v){gw.modo=v;render()},per(v){aplicaPer(gw,v);render()},diaMenos(){gw.dia=somaDias(gw.dia,-1);render()},diaMais(){gw.dia=somaDias(gw.dia,1);render()},
  exp(t){const {de,ate}=verPer();return exportarRel(relResumoDia(),t,`${gw.modo==='dia'?'Resumo do dia':'Resumo'} ${rotPer(de,ate).replace(/\//g,'-')}`)}};

/* =====================================================================
   CONFIG. (quadros iguais ao Gestão de Tratos)
   ===================================================================== */
const gq={sub:''};
ENTRAR.gconf=()=>{gq.sub=''};
const _renderConfAntigo=RENDER.gconf;
RENDER.gconf=()=>{
  const el=$('t-gconf');
  if(!gq.sub){el.innerHTML=`<div class="gCfgTiles">
    <button data-a="sub" data-v="senha" style="--c:#b3261e"><span class="gIc">🔒</span>Senhas</button>
    <button data-a="sub" data-v="venda" style="--c:#1e6fd0"><span class="gIc">🧾</span>Venda e cobrança</button>
    <button data-a="sub" data-v="vend" style="--c:#2e8b3d"><span class="gIc">👤</span>Vendedores</button>
    <button data-a="sub" data-v="desp" style="--c:#0b3a82"><span class="gIc">📦</span>Despescas</button>
    <button data-a="sub" data-v="cat" style="--c:#8a5a12"><span class="gIc">💸</span>Despesas (categorias)</button>
    <button data-a="sub" data-v="emp" style="--c:#8a5a12"><span class="gIc">🏢</span>Empresa</button>
    <button data-a="sub" data-v="nuvem" style="--c:#6b7479"><span class="gIc">☁️</span>Nuvem e backup</button></div>
    <p class="note" style="text-align:center">v${VERSAO} · aparelho ${esc(disp)}</p>`;return}
  _renderConfAntigo();
  const secs=[...el.querySelectorAll(':scope > section, :scope > details')];
  const mapa={venda:0,vend:1,desp:2,nuvem:[3,4]};
  if(gq.sub==='senha'){el.innerHTML=`<section class="panel"><h2>Senhas para abrir</h2><p class="note">Senha de cada botão da tela inicial. Deixe em branco para abrir direto, sem senha. A senha da Gestão também libera venda bloqueada e reabre despesca.</p>
      ${[['desp','🐟 Despescas'],['vendas','🧾 Vendas'],['ver','📋 Resumo do dia'],['gest','📊 Gestão']].map(([k,t])=>`<div><label>${t}</label><input type="text" inputmode="numeric" maxlength="8" id="sn_${k}" value="${esc(senhaDe(k))}" autocomplete="off" placeholder="sem senha"></div>`).join('')}
      <button class="primary" data-a="salvarSenha">Salvar senhas</button></section>`;return}
  if(gq.sub==='cat'){let h='';h+=`<section class="panel">${titNovo('Categorias de despesa','addCat')}<div class="fzBloco">${naoExcl(cad.categorias).sort((a,b)=>ordTxt(a.nome,b.nome)).map(t=>linhaCad(t,'categorias')).join('')}</div></section>`;el.innerHTML=h+`<p class="note">Toque em ✏️ para alterar o nome, 🗑 para excluir (só se não tiver despesa lançada) ou Inativar para esconder da lista.</p>`;return}
  if(gq.sub==='emp'){const P=cad.params;el.innerHTML=`<section class="panel"><h2>Empresa (nas notas e relatórios)</h2><div><label>Empresa</label><input type="text" id="pEmp" value="${esc(P.empresa)}"></div><div><label>Unidade</label><input type="text" id="pUni" value="${esc(P.unidade)}"></div><div><label>Contato no rodapé (telefone, PIX)</label><input type="text" id="pCont" value="${esc(P.contato||'')}"></div><button class="primary" data-a="salvarEmp">Salvar</button></section>`;return}
  const idx=[].concat(mapa[gq.sub]);
  secs.forEach((s,i)=>{if(!idx.includes(i))s.remove()});
  if(gq.sub==='venda'){el.querySelectorAll('#pEmp,#pUni,#pCont').forEach(i=>i.parentNode.remove())}
};
const _acConf=ACOES.gconf;
ACOES.gconf=Object.assign({},_acConf,{
  sub(v){gq.sub=v;render();window.scrollTo(0,0)},addCat(){ACOES.gpeix.addCat()},
  salvarP(){const P=cad.params;P.prazo=Math.max(0,parseInt($('pPrazo').value)||0);P.tolerancia=Math.max(0,parseInt($('pTol').value)||0);P.alerta=$('pAlerta').checked;P.bloquear=$('pBloq').checked;P.alt=agora();salvarCad('Parâmetros salvos')},
  salvarEmp(){const P=cad.params;P.empresa=$('pEmp').value.trim()||'FJK AGROPECUÁRIA';P.unidade=$('pUni').value.trim()||'Piscicultura';P.contato=$('pCont').value.trim();P.alt=agora();salvarCad('Salvo')},
  salvarSenha(){const S={};Object.keys(SENHAS_PADRAO).forEach(k=>{S[k]=$('sn_'+k).value.replace(/\D/g,'')});cad.params.senhas=S;cad.params.alt=agora();try{Object.keys(SENHAS_PADRAO).forEach(k=>localStorage.removeItem('vd_senhaOk_'+k))}catch(e){}salvarCad('Senhas salvas');gq.sub='';render()}});
/* o ❮ e o "voltar" da barra: dentro de um quadro da Config. voltam para os quadros */
const _paiDe=paiDe;
$('btnVoltar').onclick=$('barraVoltar').onclick=e=>{if(e)e.stopPropagation();if(tela==='gconf'&&gq.sub){gq.sub='';render();return}ir(paiDe(tela))};
/* tocar em qualquer lugar da barra volta para o menu anterior */
$('barra').onclick=e=>{if(e.target.closest('#barraVoltar'))return;if(tela==='gconf'&&gq.sub){gq.sub='';render();return}ir(paiDe(tela))};

setInterval(()=>{if(tela==='ver'&&document.visibilityState==='visible')carregar()},30000);

/* =====================================================================
   DATAS: em todo lugar a data tem ◀ ▶ dos lados (passa 1 dia para trás/frente)
   e tocar na data abre o calendário para escolher
   ===================================================================== */
function poeSetasData(raiz){(raiz||document).querySelectorAll('input[type=date]').forEach(i=>{if(i.closest('.diaNav,.dSetas'))return;
  const alvo=i.parentNode&&i.parentNode.classList.contains('dataBox')?i.parentNode:i;
  const w=document.createElement('div');w.className='dSetas';alvo.parentNode.insertBefore(w,alvo);
  const b=d=>{const x=document.createElement('button');x.type='button';x.className='gSeta';x.dataset.dseta=d;x.textContent=d<0?'◀':'▶';x.setAttribute('aria-label',d<0?'Dia anterior':'Próximo dia');return x};
  w.append(b(-1),alvo,b(1))})}
new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.nodeType===1&&(n.matches('input[type=date]')||n.querySelector('input[type=date]'))){poeSetasData(n.parentNode||n);}}).observe(document.body,{childList:true,subtree:true});
poeSetasData();
document.addEventListener('click',e=>{const b=e.target.closest('[data-dseta]');if(b){e.preventDefault();e.stopPropagation();const i=b.parentNode.querySelector('input[type=date]');const v=i.value||chaveDia();i.value=somaDias(v,Number(b.dataset.dseta));
    i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}));return}
  const i=e.target.closest('input[type=date]');if(!i)return;
  if(matchMedia('(hover:hover) and (pointer:fine)').matches){e.preventDefault();e.stopPropagation();abrirCalendario(i);return}
  if(i.showPicker){try{i.showPicker()}catch(x){}}},true);
/* no computador: calendário próprio (o do navegador nem sempre abre ao clicar) */
document.addEventListener('mousedown',e=>{const i=e.target.closest&&e.target.closest('input[type=date]');if(i&&matchMedia('(hover:hover) and (pointer:fine)').matches)e.preventDefault()},true);
document.addEventListener('keydown',e=>{const i=e.target;if(i&&i.matches&&i.matches('input[type=date]')&&(e.key==='Enter'||e.key===' ')&&matchMedia('(pointer:fine)').matches){e.preventDefault();abrirCalendario(i)}},true);
const MESES_CAL=['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
function abrirCalendario(inp){const sel=inp.value||chaveDia();let [y,m]=sel.split('-').map(Number);m--;
  janela('<div class="cal"></div>',(j,fechar)=>{const box=j.querySelector('.cal');
    const pinta=()=>{const ini=new Date(y,m,1),dow=(ini.getDay()+6)%7,nd=new Date(y,m+1,0).getDate(),hj=chaveDia();let c='';
      for(let k=0;k<dow;k++)c+='<span></span>';
      for(let d=1;d<=nd;d++){const k=`${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;c+=`<button type="button" data-d="${k}" class="${k===sel?'sel':''} ${k===hj?'hoje':''}">${d}</button>`}
      box.innerHTML=`<div class="calCab"><button type="button" data-m="-1">◀</button><b>${MESES_CAL[m]} ${y}</b><button type="button" data-m="1">▶</button></div>
        <div class="calSem">${['S','T','Q','Q','S','S','D'].map(x=>`<span>${x}</span>`).join('')}</div><div class="calDias">${c}</div>
        <div class="row"><button type="button" data-x="hoje">Hoje</button><button type="button" data-x="fechar">Fechar</button></div>`};
    pinta();
    box.onclick=e=>{const b=e.target.closest('button');if(!b)return;e.stopPropagation();
      if(b.dataset.m){m+=Number(b.dataset.m);if(m<0){m=11;y--}if(m>11){m=0;y++}pinta();return}
      if(b.dataset.x==='fechar'){fechar();return}
      const v=b.dataset.x==='hoje'?chaveDia():b.dataset.d;if(!v)return;fechar();inp.value=v;inp.dispatchEvent(new Event('input',{bubbles:true}));inp.dispatchEvent(new Event('change',{bubbles:true}))}},'calJan')}


/* =====================================================================
   DESPESCAS EFETIVADAS: bags lançados (filtros: período, despesca, tanque e peixe)
   ===================================================================== */
const gq2={per:'7',de:'',ate:'',desp:'',tq:'',pr:''};
ENTRAR.gdesp=()=>{aplicaPer(gq2,'7');gq2.desp='';gq2.tq='';gq2.pr=''};
function bagsFiltro(){return db.bags.filter(b=>(gq2.desp?b.despescaId===gq2.desp:naFaixa(b.data,gq2.de,gq2.ate))&&(!gq2.tq||b.tanque===gq2.tq)&&(!gq2.pr||(b.produtoId||b.produto)===gq2.pr)).sort((a,b)=>b.data.localeCompare(a.data)||String(b.registradoEm).localeCompare(String(a.registradoEm)))}
/* soma por tanque · peixe; o ajuste manual só vale quando todos os bags daquele tanque na despesca estão no filtro */
function tanquesFiltro(l){const porD={},out={};l.forEach(b=>(porD[b.despescaId]=porD[b.despescaId]||[]).push(b));
  Object.entries(porD).forEach(([did,bs])=>tanquesDe(bs,despPorId(did)).forEach(t=>{
    const inteiro=db.bags.filter(b=>b.despescaId===did&&b.tanque===t.tanque&&(b.produtoId||b.produto)===t.produtoId).length===t.n;
    const u=inteiro?t:{...t,kg:t.calc.kg,q:t.calc.q,med:t.calc.med,aj:null};
    const o=out[t.k]=out[t.k]||{k:t.k,tanque:t.tanque,produtoId:t.produtoId,produto:t.produto,n:0,bruto:0,tara:0,kg:0,q:0,aj:null,nd:0,medAj:null,l:[]};
    o.n+=u.n;o.bruto=r3(o.bruto+u.bruto);o.tara=r3(o.tara+u.tara);o.kg=r3(o.kg+u.kg);o.q+=Number(u.q||0);o.nd++;if(u.aj){o.aj=u.aj;if(u.aj.med!=null)o.medAj=u.aj.med}o.l.push(...t.l)}));
  return Object.values(out).map(o=>({...o,med:o.nd===1&&o.medAj!=null?o.medAj:(o.q?r3(o.kg/o.q):0),calc:resumoBags(o.l)})).sort((a,b)=>ordTxt(a.tanque,b.tanque)||ordTxt(a.produto,b.produto))}
/* saída (vendido + doado) do mesmo filtro: por despesca ou pelas datas; não existe saída por tanque */
function saidaFiltro(A){if(gq2.tq)return null;if(gq2.desp)return difDesp(gq2.desp,gq2.pr);
  const p=gq2.pr?prodPorId(gq2.pr):null,its=db.vendas.filter(v=>naFaixa(v.data,gq2.de,gq2.ate)).flatMap(v=>v.itens||[]).filter(i=>!gq2.pr||i.produtoId===gq2.pr);
  const B=r3(its.reduce((s,i)=>s+pesoItem(i),0)),fat=r2(its.reduce((s,i)=>s+valorItem(i),0)),pm=B?r2(fat/B):0;
  const C=r3(db.doacoes.filter(x=>naFaixa(x.data,gq2.de,gq2.ate)&&(!gq2.pr||x.produtoId===gq2.pr||(p&&x.produto===p.nome))).reduce((s,x)=>s+Number(x.peso||0),0));
  const S=r3(B+C),dif=r3(A-S),base=A||S;
  return{d:null,A,B,C,S,dif,pct:base?r2(dif/base*100):0,pm,valor:r2(dif*pm),leitura:classificarQuebra(dif,base),cor:!A&&!S?'':dif<0?'azul':dif>0?'verm':''}}
const despsNoFiltro=()=>gq2.desp?[gq2.desp]:despescasOrd().filter(d=>(!gq2.ate||d.ini<=gq2.ate)&&(!gq2.de||(d.fim||d.ini)>=gq2.de)).map(d=>d.id);
function atalhoSemana(st,v){const h=chaveDia(),d=dDe(h);
  if(v==='sem'){st.de=segundaDe(h);st.ate=somaDias(st.de,6)}
  if(v==='semant'){st.de=somaDias(segundaDe(h),-7);st.ate=somaDias(st.de,6)}
  if(v==='mesant'){st.de=chaveDia(new Date(d.getFullYear(),d.getMonth()-1,1));st.ate=chaveDia(new Date(d.getFullYear(),d.getMonth(),0))}
  st.per=v}
RENDER.gdesp=()=>{const l=bagsFiltro(),tqs=tanquesFiltro(l),tot=totTanques(tqs),x=saidaFiltro(tot.kg);
  const tqn=[...new Set(db.bags.map(b=>b.tanque))].sort(ordTxt),prs=naoExcl(cad.produtos);
  let h=`<section class="panel"><h2>Filtros</h2>${gq2.desp?'':perHtml(gq2)+`<div class="atalhos">${[['sem','Semana atual'],['semant','Semana anterior'],['mesant','Mês anterior']].map(([k,t])=>`<button class="mini${gq2.per===k?' sel':''}" data-a="sem" data-v="${k}">${t}</button>`).join('')}</div>`}
   ${despSelHtml(gq2.desp,true,'Despesca')}${selSetas('Tanque / viveiro','tq',[['','Todos os tanques']].concat(tqn.map(t=>[t,t])),gq2.tq)}${selSetas('Peixe','pr',[['','Todos os peixes']].concat(prs.map(p=>[p.id,p.nome])),gq2.pr)}
   <p class="note">Exibindo: <b>${esc(gq2.desp?(despPorId(gq2.desp)||{}).descricao||'':rotPer(gq2.de,gq2.ate))}</b></p>${botoesExp()}</section>
   <section class="panel">${titNovo('Despescas efetivadas','novoBag')}<div class="stat"><div><small>Bags</small><b class="num">${tot.n}</b></div><div><small>Líquido kg</small><b class="num">${fmtKg(tot.kg)}</b></div><div><small>Peixes</small><b class="num">${tot.q?fmtI(tot.q):'—'}</b></div><div><small>Média kg</small><b class="num">${tot.q?fmtKg(tot.med):'—'}</b></div></div>
   <button class="primary" data-a="dif">⚖️ Diferença: despesca da fazenda × saída da semana</button></section>`;
  if(tqs.length)h+=`<section class="panel"><h2>Bags por tanque</h2>${tabTanquesHtml(tqs,gq2.desp?'ajTq':'')}${gq2.desp?'<p class="note">Toque num tanque para ajustar total, peixes ou média.</p>':''}</section>`;
  h+='<section class="panel"><h2>Bags</h2>';
  let dia='';l.forEach(b=>{if(b.data!==dia){dia=b.data;const dv=resumoBags(l.filter(x=>x.data===dia));h+=`<div class="dia"><span>${nomeDia(dia)}, ${fmtData(dia)}</span><span>${dv.n} bags · ${fmtKg(dv.kg)} kg</span></div>`}
    h+=`<button class="reg" data-a="ed" data-v="${b.id}"><div><span class="eqn">${esc(b.tanque)} · ${esc(b.produto)}</span><div class="faz">${fmtHora(b.registradoEm)}${b.bruto!=null&&b.bruto!==''?` · bruto ${fmtKg(b.bruto)} − tara ${fmtKg(b.tara)}`:''}${b.lancadoPor?' · '+esc(b.lancadoPor):''}${b.qtd?' · '+fmtI(b.qtd)+' peixes':''}</div>${b.obs?`<div class="obs">${esc(b.obs)}</div>`:''}</div><div class="lt">${fmtKg(b.peso)}<small>kg</small></div></button>`});
  if(!l.length)h+='<div class="vazio">Nenhuma despesca no filtro.</div>';
  h+=`<p class="note">Toque num bag para ver, editar ou excluir.</p></section>`+rodapeHtml(tot,x)+(gq2.tq?'<p class="note">Com filtro de tanque a saída (vendido + doado) não é exibida: as vendas não são registradas por tanque.</p>':'');
  $('t-gdesp').innerHTML=h};
CAMPOS.gdesp=(f,el)=>{if(f==='de'||f==='ate'){gq2[f]=el.value;gq2.per='';ajustaPar(gq2,f);render();return}if(['desp','tq','pr'].includes(f)){gq2[f]=el.value;render()}};
ACOES.gdesp={per(v){aplicaPer(gq2,v);render()},sem(v){atalhoSemana(gq2,v);render()},novoBag(){if(!quem()){escolherQuem(()=>ir('desp'));return}ir('desp')},ed(id){const b=db.bags.find(x=>x.id===id);if(b)editarBag(b)},
  ajTq(k){const d=despPorId(gq2.desp);if(d)ajustarTanque(d,k)},
  dif(){const ids=despsNoFiltro();if(!ids.length){toast('Nenhuma despesca no filtro');return}janelaDif(ids[0],gq2.pr,ids)},
  exp(t){const d=gq2.desp&&despPorId(gq2.desp),de=d?d.ini:gq2.de,ate=d?d.fim:gq2.ate,l=bagsFiltro().slice().reverse(),tqs=tanquesFiltro(l),x=totTanques(tqs),s=saidaFiltro(x.kg),p=gq2.pr&&prodPorId(gq2.pr);
    const r={titulo:'Relatório de despesca',sub:[d?d.descricao:rotPer(de,ate),gq2.tq?'Tanque '+gq2.tq:'',p?'Peixe '+p.nome:''].filter(Boolean),xlsNome:'Despescas',blocos:[
      {kv:[['Bags',String(x.n)],['Peso bruto',fmtKg(x.bruto)+' kg'],['Tara',fmtKg(x.tara)+' kg'],['Peso líquido',fmtKg(x.kg)+' kg',null,true],['Peixes',x.q?fmtI(x.q):'—'],['Peso médio',x.q?fmtKg(x.med)+' kg/peixe':'—']].concat(x.ajust?[['Observação','Contém ajuste manual de tanque']]:[])},
      {tit:'Por tanque',cols:[{t:'Tanque · peixe',w:26},{t:'Bags',w:7,al:'r'},{t:'Bruto',w:11,al:'r'},{t:'Tara',w:10,al:'r'},{t:'Líquido',w:11,al:'r'},{t:'Peixes',w:9,al:'r'},{t:'Média',w:9,al:'r'}],
       linhas:tqs.map(t=>[t.tanque+' · '+t.produto+(t.aj?' (ajustado)':''),String(t.n),fmtKg(t.bruto),fmtKg(t.tara),fmtKg(t.kg),t.q?fmtI(t.q):'',t.q?fmtKg(t.med):'']),
       total:['TOTAL',String(x.n),fmtKg(x.bruto),fmtKg(x.tara),fmtKg(x.kg),x.q?fmtI(x.q):'',x.q?fmtKg(x.med):'']}]
      .concat(s?[{tit:'Despesca da fazenda × saída',kv:[['(A) Despescado',fmtKg(s.A)+' kg'],['(B) Vendido',fmtKg(s.B)+' kg'],['(C) Doado',fmtKg(s.C)+' kg'],['(B+C) Saída total',fmtKg(s.S)+' kg'],['(=) Diferença (A−B−C)',`${fmtKg(s.dif)} kg (${fmtP(s.pct)})`,s.cor==='azul'?'#1e6fd0':s.cor==='verm'?'#b3261e':null,true],['Valor equivalente',fmtR(s.valor)],['Leitura',s.leitura[0]]]}]:[])
      .concat([{tit:'Bags',cols:[{t:'Data',w:10},{t:'Hora',w:7},{t:'Tanque',w:14},{t:'Peixe',w:13},{t:'Bruto',w:9,al:'r'},{t:'Tara',w:8,al:'r'},{t:'Líquido',w:9,al:'r'},{t:'Peixes',w:8,al:'r'},{t:'Lançado por',w:13}],
       linhas:l.map(b=>[fmtData(b.data),fmtHora(b.registradoEm),b.tanque,b.produto,fmtKg(brutoBag(b)),fmtKg(taraBag(b)),fmtKg(b.peso),b.qtd?fmtI(b.qtd):'',b.lancadoPor||'']),
       total:['TOTAL','','','',fmtKg(resumoBags(l).bruto),fmtKg(resumoBags(l).tara),fmtKg(resumoBags(l).kg),resumoBags(l).q?fmtI(resumoBags(l).q):'','']}])};
    return exportarRel(r,t,`Despesca ${(d?d.descricao.replace(/^.*\((.*)\)$/,'$1'):rotPer(de,ate)).replace(/\//g,'-')}`)}};

/* =====================================================================
   RECEBIMENTOS: relação do que foi recebido (filtro de período, cliente e forma)
   ===================================================================== */
const gr2={per:'7',de:'',ate:'',cli:'',forma:''};
ENTRAR.greceb=()=>{aplicaPer(gr2,'7');gr2.cli='';gr2.forma=''};
const recFiltro=()=>db.receb.filter(r=>naFaixa(r.data,gr2.de,gr2.ate)&&(!gr2.cli||r.clienteId===gr2.cli)&&(!gr2.forma||r.forma===gr2.forma)).sort((a,b)=>b.data.localeCompare(a.data)||String(b.registradoEm||'').localeCompare(String(a.registradoEm||'')));
RENDER.greceb=()=>{const l=recFiltro(),tot=r2(l.reduce((s,r)=>s+Number(r.valor||0),0)),ds=gr2.forma?[]:descSoltos(gr2.de,gr2.ate,gr2.cli),td=r2(l.reduce((s,r)=>s+Number(r.desconto||0),0)+ds.reduce((s,a)=>s+Number(a.valor||0),0));
  const clis=[...new Map(db.receb.map(r=>[r.clienteId,r.cliente])).entries()].sort((a,b)=>ordTxt(a[1],b[1])),formas=[...new Set(db.receb.map(r=>r.forma).filter(Boolean))].sort(ordTxt);
  const pf={};l.forEach(r=>pf[r.forma||'—']=r2((pf[r.forma||'—']||0)+Number(r.valor)));
  let h=`<section class="panel"><h2>Filtros</h2>${perHtml(gr2)}${selSetas('Cliente','cli',[['','Todos os clientes']].concat(clis),gr2.cli)}${selSetas('Forma de pagamento','forma',[['','Todas as formas']].concat(formas.map(f=>[f,f])),gr2.forma)}${botoesExp()}</section>
   <section class="panel">${titNovo('Recebimentos','novoRec')}<div class="stat"><div><small>Recebimentos</small><b class="num">${l.length}</b></div><div><small>Total recebido</small><b class="num pos">${fmtR(tot).replace('R$ ','')}</b></div>${td?`<div><small>Descontos</small><b class="num neg">${fmtR(td).replace('R$ ','')}</b></div>`:''}</div>
   ${Object.keys(pf).length>1?`<div class="kv">${Object.entries(pf).map(([k,v])=>`<div><span>${esc(k)}</span><b>${fmtR(v)}</b></div>`).join('')}</div>`:''}`;
  const L=l.map(r=>({k:'r',d:r.data,r})).concat(ds.map(a=>({k:'a',d:a.data,r:a}))).sort((x,y)=>y.d.localeCompare(x.d));
  let dia='';L.forEach(({k,r})=>{if(r.data!==dia){dia=r.data;h+=`<div class="dia"><span>${nomeDia(dia)}, ${fmtData(dia)}</span><span>${fmtR(r2(l.filter(x=>x.data===dia).reduce((s,x)=>s+Number(x.valor),0)))}</span></div>`}
    if(k==='a'){h+=`<button class="reg" data-a="edAj" data-v="${r.id}"><div><span class="eqn">${esc(r.cliente)}</span><div class="faz">Só desconto${r.vendedor?' · '+esc(r.vendedor):''}</div></div><div class="lt neg">−${fmtR(r.valor)}<small>desconto</small></div></button>`;return}
    h+=`<button class="reg" data-a="ed" data-v="${r.id}"><div><span class="eqn">${esc(r.cliente)}</span><div class="faz">${esc(r.forma||'')}${r.doc?' · '+esc(r.doc):''}${r.vendedor?' · '+esc(r.vendedor):''}</div>${r.desconto?`<div class="obs" style="color:var(--bad)">Desconto: ${fmtR(r.desconto)}</div>`:''}${r.obs?`<div class="obs">${esc(r.obs)}</div>`:''}</div><div class="lt mais">${fmtR(r.valor)}</div></button>`});
  if(!L.length)h+='<div class="vazio">Nenhum recebimento no filtro.</div>';
  h+=`<p class="note">Toque num recebimento para ver, editar ou excluir.</p></section>`;
  $('t-greceb').innerHTML=h};
CAMPOS.greceb=(f,el)=>{if(f==='de'||f==='ate'){gr2[f]=el.value;gr2.per='';ajustaPar(gr2,f);render();return}if(f==='cli'||f==='forma'){gr2[f]=el.value;render()}};
ACOES.greceb={per(v){aplicaPer(gr2,v);render()},novoRec(){if(!quem()){escolherQuem(()=>ir('rec'));return}ir('rec')},ed(id){const r=db.receb.find(x=>x.id===id);if(r)editarReceb(r)},edAj(id){const a=db.ajustes.find(x=>x.id===id);if(a)editarAjuste(a)},
  exp(t){const l=recFiltro().slice().reverse(),tot=r2(l.reduce((s,r)=>s+Number(r.valor||0),0)),c=gr2.cli&&cliPorId(gr2.cli),ds=gr2.forma?[]:descSoltos(gr2.de,gr2.ate,gr2.cli),td=r2(l.reduce((s,r)=>s+Number(r.desconto||0),0)+ds.reduce((s,a)=>s+Number(a.valor||0),0));
    const lin=l.map(r=>[r.data,fmtData(r.data),r.cliente,r.forma||'',r.doc||'',r.vendedor||'',fmtR(r.valor),r.desconto?fmtR(r.desconto):'']).concat(ds.map(a=>[a.data,fmtData(a.data),a.cliente,'Só desconto','',a.vendedor||'','',fmtR(a.valor)])).sort((x,y)=>x[0].localeCompare(y[0])).map(x=>x.slice(1));
    const r={titulo:'Recebimentos',sub:[rotPer(gr2.de,gr2.ate),c?c.nome:'',gr2.forma].filter(Boolean),xlsNome:'Recebimentos',blocos:[{kv:[['Recebimentos',String(l.length)],['Total recebido',fmtR(tot),'#1f8f4e',true]].concat(td?[['Descontos concedidos',fmtR(td),'#b3261e']]:[])},
      {cols:[{t:'Data',w:11},{t:'Cliente',w:28},{t:'Forma',w:12},{t:'Doc.',w:10},{t:'Vendedor',w:12},{t:'Valor',w:13,al:'r'},{t:'Desconto',w:12,al:'r'}],linhas:lin,total:['TOTAL','','','','',fmtR(tot),td?fmtR(td):'']}]};
    return exportarRel(r,t,`Recebimentos ${rotPer(gr2.de,gr2.ate).replace(/\//g,'-')}`)}};

/* números dos quadradinhos: diminui a letra até caber (sem cortar com "…") */
function ajustaNums(){document.querySelectorAll('.tela:not([hidden]) .stat b').forEach(b=>{b.style.fontSize='';let f=parseFloat(getComputedStyle(b).fontSize),n=0;while(b.scrollWidth>b.clientWidth+1&&f>8&&n<40){f-=1;b.style.fontSize=f+'px';n++}})}
{const _r=render;render=function(){_r();ajustaNums()}}
addEventListener('resize',()=>ajustaNums());
