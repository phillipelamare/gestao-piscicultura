'use strict';
/* =====================================================================
   FJK PISCICULTURA — vendas, conta corrente, despesca, custos e acerto
   Mesma base dos apps Gestão de Tratos / Abastecimentos:
   funciona sem internet (guarda no aparelho) e envia para a nuvem
   (Supabase do FJK – Gestão Piscicultura) assim que o sinal volta.
   ===================================================================== */
const PRAZO=5*60*1000; // quem lançou pode editar/excluir por 5 minutos sem senha
const VERSAO='26';
const K={cad:'vd_cad',db:'vd_db',fila:'vd_fila',pend:'vd_pend',api:'vd_api',disp:'vd_disp',quem:'vd_quem',rascV:'vd_rascV',sync:'vd_sync',gest:'vd_gestOk'};
const TABS=['vendas','receb','ajustes','bags','doacoes','custos','repasses'];
const CATS=['Ração','Oxigênio / Aeração','Combustível / Transporte','Gelo','Mão de obra (fixa)','Mão de obra (diárias)','Insumos veterinários','Energia elétrica','Manutenção / Equipamentos','Alimentação','Hospedagem','Despesas administrativas','Investimentos','Outros'];
const CONDICOES=['A PRAZO','PIX','DINHEIRO','CHEQUE'];
const FORMAS=['PIX','DINHEIRO','CHEQUE'];
const FAIXAS=[[1,15,'01 a 15 dias'],[16,30,'16 a 30 dias'],[31,60,'31 a 60 dias'],[61,90,'61 a 90 dias'],[91,1e9,'acima de 90 dias']];
const MESES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const SEMANA=['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'];

const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function ler(k,p){try{const v=JSON.parse(localStorage.getItem(k));return v??p}catch(e){return p}}
function gravar(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){toast('Memória do aparelho cheia')}}
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const agora=()=>new Date().toISOString();
function chaveDia(d=new Date()){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function dDe(k){const[y,m,d]=String(k).split('-').map(Number);return new Date(y,m-1,d)}
function fmtData(k){if(!k)return'';const[y,m,d]=String(k).slice(0,10).split('-');return d+'/'+m+'/'+y}
function fmtDM(k){if(!k)return'';const[,m,d]=String(k).split('-');return d+'/'+m}
function fmtHora(iso){const d=new Date(iso);return isNaN(d)?'':String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')}
function fmtDH(iso){const d=new Date(iso);return isNaN(d)?'':fmtData(chaveDia(d))+' '+fmtHora(iso)}
function somaDias(k,n){const d=dDe(k);d.setDate(d.getDate()+Number(n||0));return chaveDia(d)}
function difDias(a,b){return Math.round((dDe(b)-dDe(a))/86400000)} // b - a
function nomeDia(k){return SEMANA[dDe(k).getDay()]}
const r2=n=>Math.round((Number(n)||0)*100+Number.EPSILON*100)/100;
const r3=n=>Math.round((Number(n)||0)*1000)/1000;
const fmtR=n=>(n==null||isNaN(n))?'—':'R$ '+Number(n).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const fmtN2=n=>Number(n||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const fmtKg=n=>Number(n||0).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:2});
const fmtI=n=>Number(n||0).toLocaleString('pt-BR',{maximumFractionDigits:0});
const fmtP=n=>(isFinite(n)?Number(n).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:2}):'0')+'%';
const numBR=s=>{s=String(s??'').trim().replace(/[^\d.,-]/g,'');if(!s)return NaN;if(/,/.test(s))s=s.replace(/\./g,'').replace(',','.');return parseFloat(s)};
const txtBR=(n,d=2)=>(n==null||isNaN(n)||n==='')?'':Number(n).toLocaleString('pt-BR',{minimumFractionDigits:0,maximumFractionDigits:d,useGrouping:false});
const ordTxt=(a,b)=>String(a).localeCompare(String(b),'pt-BR',{sensitivity:'base'});
const semAcento=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();

/* ---------- Semana da despesca (segunda a domingo; a semana é do mês da segunda) ---------- */
function segundaDe(k){const d=dDe(k);const w=(d.getDay()+6)%7;d.setDate(d.getDate()-w);return chaveDia(d)}
function semanaDoMes(seg){const d=dDe(seg);const p=new Date(d.getFullYear(),d.getMonth(),1);const desl=(7-((p.getDay()+6)%7))%7;const ps=new Date(p);ps.setDate(1+desl);return Math.max(1,Math.floor((d-ps)/604800000+1e-9)+1)}
function descSemana(k){const s=segundaDe(k),dom=somaDias(s,6),d=dDe(s);const m=MESES[d.getMonth()];return `${m[0].toUpperCase()+m.slice(1)} ${d.getFullYear()} | Semana ${semanaDoMes(s)} (${fmtDM(s)} a ${fmtData(dom)})`}

/* ---------- Estado ---------- */
function cadInicial(){const P1='p-tamba',P2='p-tila';return{inicial:true,
  produtos:[{id:P1,nome:'TAMBATINGA'},{id:P2,nome:'TILÁPIA'}],
  classes:[{id:'c-1',produtoId:P1,nome:'Inteiro — padrão',preco:0},{id:'c-2',produtoId:P1,nome:'Inteiro — acima de 2,0 kg',preco:0},{id:'c-3',produtoId:P1,nome:'Inteiro — 1,0 a 2,0 kg',preco:0},{id:'c-4',produtoId:P1,nome:'Eviscerado',preco:0},{id:'c-5',produtoId:P2,nome:'Inteiro — padrão',preco:0},{id:'c-6',produtoId:P2,nome:'Filé',preco:0}],
  clientes:[],tanques:[],categorias:CATS.map((n,i)=>({id:'cat-'+(i+1),nome:n})),vendedores:[],despescas:[],
  params:{prazo:7,tolerancia:0,alerta:true,bloquear:false,empresa:'FJK AGROPECUÁRIA',unidade:'Piscicultura',contato:'',alt:''}}}
let disp=ler(K.disp,null);if(!disp){disp='pc-'+uid();gravar(K.disp,disp)}
let cad=ler(K.cad,null)||cadInicial();
let db=ler(K.db,{});TABS.forEach(t=>{if(!Array.isArray(db[t]))db[t]=[]});
let fila=ler(K.fila,[]);
let pend=ler(K.pend,[]);
/* nuvem = Supabase do sistema de gestão (config.js da pasta acima); vazio = só no aparelho */
const apiUrl=()=>(window.GP_CONFIG&&GP_CONFIG.SUPABASE_URL&&GP_CONFIG.SUPABASE_ANON_KEY)?'supabase':'';
function garanteCad(){['produtos','classes','clientes','tanques','categorias','vendedores','despescas'].forEach(k=>{if(!Array.isArray(cad[k]))cad[k]=[]});
  cad.params=Object.assign(cadInicial().params,cad.params||{});}
garanteCad();

const ativos=l=>l.filter(x=>!x.inativo&&!x.excluido);
const naoExcl=l=>l.filter(x=>!x.excluido);
const porId=(l,id)=>l.find(x=>x.id===id);
const prodPorId=id=>porId(cad.produtos,id), classePorId=id=>porId(cad.classes,id), cliPorId=id=>porId(cad.clientes,id), despPorId=id=>porId(cad.despescas,id);
const classesDo=pid=>ativos(cad.classes).filter(c=>c.produtoId===pid);
const nomeCli=c=>c?(c.apelido?`${c.nome} (${c.apelido})`:c.nome):'—';
const quem=()=>ler(K.quem,'');

function toast(t){const el=$('toast');el.textContent=t;el.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>el.hidden=true,2800)}

/* ---------- Gravação (aparelho + fila para a nuvem) ---------- */
function salvarCad(msg){cad.params.alt=cad.params.alt||'';delete cad.inicial;gravar(K.cad,cad);
  fila=fila.filter(f=>f.acao!=='cadastros');fila.push({acao:'cadastros',dados:cad});gravar(K.fila,fila);if(msg)toast(msg);enviarFila()}
const toque=o=>{o.alt=agora();return o};
function salvarReg(tab,rec,novo){
  rec.alteradoEm=agora();if(novo){rec.registradoEm=rec.registradoEm||rec.alteradoEm;rec.disp=disp;rec.lancadoPor=rec.lancadoPor||quem()}
  const i=db[tab].findIndex(x=>x.id===rec.id);if(i>=0)db[tab][i]=rec;else db[tab].push(rec);
  gravar(K.db,db);
  fila.push({acao:'salvar',tab,dados:rec});gravar(K.fila,fila);
  if(novo){pend.push({id:rec.id,tab,em:rec.registradoEm});pend=pend.filter(p=>restante(p)>0);gravar(K.pend,pend)}
  enviarFila();
}
function apagarReg(tab,id){db[tab]=db[tab].filter(x=>x.id!==id);gravar(K.db,db);pend=pend.filter(p=>p.id!==id);gravar(K.pend,pend);
  fila.push({acao:'excluir',tab,id});gravar(K.fila,fila);enviarFila()}
function restante(p){return Math.max(0,PRAZO-(Date.now()-new Date(p.em).getTime()))}
const recentes=tab=>pend.filter(p=>p.tab===tab&&restante(p)>0).map(p=>({p,a:db[tab].find(a=>a.id===p.id)})).filter(x=>x.a);
const ehRecente=id=>pend.some(p=>p.id===id&&restante(p)>0);
function mmss(ms){const s=Math.ceil(ms/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}

/* ---------- Despesca da semana ---------- */
function despescaDaData(k,criar){
  const id='sem-'+segundaDe(k);let d=despPorId(id);
  if(!d)d=cad.despescas.find(x=>x.ini<=k&&(x.fim||x.ini)>=k);
  if(!d&&criar){d=toque({id,descricao:descSemana(k),ini:segundaDe(k),fim:somaDias(segundaDe(k),6),encerrada:false});cad.despescas.push(d);salvarCad()}
  return d||null;
}
const despescasOrd=()=>cad.despescas.slice().sort((a,b)=>String(b.ini).localeCompare(String(a.ini)));

/* ---------- Vendas: peso, valor e conta corrente ---------- */
const pesoItem=i=>r3((i.pesadas||[]).reduce((s,p)=>s+Number(p||0),0));
const valorItem=i=>r2(pesoItem(i)*Number(i.preco||0));
const pesoVenda=v=>r3((v.itens||[]).reduce((s,i)=>s+pesoItem(i),0));
const valorVenda=v=>r2((v.itens||[]).reduce((s,i)=>s+valorItem(i),0));
const numVenda=v=>v.num?'Título '+String(v.num).padStart(4,'0'):'Título (aguardando nº)';
const numCurto=v=>v.num?'Nº '+String(v.num).padStart(4,'0'):'s/ nº';
const descItens=v=>(v.itens||[]).map(i=>`${i.produto} — ${fmtKg(pesoItem(i))} kg × ${fmtR(i.preco)}`).join('; ');

function movimentos(cliId){
  const m=[];
  db.vendas.filter(v=>v.clienteId===cliId).forEach(v=>m.push({data:v.data,ordem:1,tipo:'VENDA',ref:v.id,rec:v,hist:numVenda(v)+(v.nf?' (NF '+v.nf+')':'')+' — '+descItens(v),debito:valorVenda(v),credito:0,peso:pesoVenda(v),venc:v.venc||v.data,despescaId:v.despescaId}));
  db.ajustes.filter(a=>a.clienteId===cliId).forEach(a=>m.push({data:a.data,ordem:2,tipo:a.tipo==='D'?'DEBITO':'CREDITO',ref:a.id,rec:a,hist:(a.tipo==='D'?'Débito — ':'Crédito/desconto — ')+(a.desc||''),debito:a.tipo==='D'?Number(a.valor):0,credito:a.tipo==='C'?Number(a.valor):0,peso:0,venc:a.venc||a.data}));
  db.receb.filter(p=>p.clienteId===cliId).forEach(p=>m.push({data:p.data,ordem:3,tipo:'PAGAMENTO',ref:p.id,rec:p,hist:'Recebimento'+(p.forma?' — '+p.forma:'')+(p.doc?' (doc. '+p.doc+')':'')+(p.obs?' — '+p.obs:''),debito:0,credito:Number(p.valor),peso:0,venc:p.data}));
  m.sort((a,b)=>String(a.data).localeCompare(String(b.data))||a.ordem-b.ordem||String(a.rec.registradoEm||'').localeCompare(String(b.rec.registradoEm||'')));
  let s=0;m.forEach(x=>{s=r2(s+x.debito-x.credito);x.saldo=s});return m;
}
function faixaDe(d){for(const[a,b,r]of FAIXAS)if(d>=a&&d<=b)return r;return''}
/* baixa automática FIFO: os créditos quitam os títulos mais antigos primeiro */
function titulos(cliId,ref=chaveDia(),movs){
  movs=movs||movimentos(cliId);const out=[];
  // o que foi pago na própria venda (à vista) quita primeiro aquela venda; o resto segue a ordem FIFO
  const lig={},ids=new Set(movs.filter(m=>m.debito>0).map(m=>m.ref));let cred=0;
  movs.forEach(m=>{if(m.credito<=0)return;const vid=m.rec&&m.rec.vendaId;if(vid&&ids.has(vid))lig[vid]=r2((lig[vid]||0)+m.credito);else cred=r2(cred+m.credito)});
  const ap1={};movs.forEach(m=>{if(m.debito>0&&lig[m.ref]){const a=Math.min(lig[m.ref],m.debito);ap1[m.ref]=a;cred=r2(cred+lig[m.ref]-a)}});
  for(const m of movs){if(m.debito<=0)continue;const resto=r2(m.debito-(ap1[m.ref]||0));const apF=Math.min(cred,resto);cred=r2(cred-apF);const ap=r2((ap1[m.ref]||0)+apF);const ab=r2(m.debito-ap);
    const sit=ab<=0.004?'QUITADA':ap>0?'PARCIAL':'EM ABERTO';const atraso=ab>0.004?Math.max(0,difDias(m.venc,ref)):0;
    out.push({...m,valor:m.debito,pago:r2(ap),aberto:ab,sit,atraso,faixa:ab>0.004&&atraso>0?faixaDe(atraso):''})}
  return out;
}
function posicao(cliId,movs){movs=movs||movimentos(cliId);const t=titulos(cliId,undefined,movs);const tol=Number(cad.params.tolerancia||0);
  const ab=t.filter(x=>x.aberto>0.004);const vencidos=ab.filter(x=>x.atraso>tol);
  return{saldo:movs.length?movs[movs.length-1].saldo:0,aberto:r2(ab.reduce((s,x)=>s+x.aberto,0)),vencido:r2(vencidos.reduce((s,x)=>s+x.aberto,0)),maiorAtraso:vencidos.reduce((m,x)=>Math.max(m,x.atraso),0),titulos:t,abertos:ab,vencidos}}
/* cor financeira: verde quitado · azul a vencer · laranja vence em 3 dias · vermelho vencido · vinho +30 dias */
function sitTag(t){
  if(t.aberto<=0.004)return'<span class="sit quit">Quitada</span>';
  if(t.atraso>30)return`<span class="sit vinho">${t.atraso} dias</span>`;
  if(t.atraso>0)return`<span class="sit venc">Vencida ${t.atraso}d</span>`;
  const f=difDias(chaveDia(),t.venc);if(f<=3)return`<span class="sit vence3">${f<=0?'Vence hoje':'Vence em '+f+'d'}</span>`;
  return`<span class="sit avenc">${t.sit==='PARCIAL'?'Parcial · ':''}A vencer</span>`;
}
function sitVenda(v){const t=titulos(v.clienteId).find(x=>x.ref===v.id);return t?sitTag(t):''}

/* ---------- Senhas (igual ao Gestão de Tratos) ----------
   cada botão da tela inicial tem a sua senha e editar/excluir tem outra.
   Ficam em Gestão › Config. › Senhas (vazia = não pede). */
const SENHAS_PADRAO={desp:'',vendas:'',ver:'',gest:'0000'};
let cadLiberado=false;
const turnoAtual=()=>chaveDia()+(new Date().getHours()<12?'M':'T');
/* senha de cada botão da tela inicial (em branco = abre direto); editar/excluir não pede */
function senhaDe(m){if(!(m in SENHAS_PADRAO))return '';const x=cad&&cad.params&&cad.params.senhas;return x&&typeof x[m]==='string'?x[m]:SENHAS_PADRAO[m]}
const senhaPorTurno=()=>!!(cad&&cad.params&&cad.params.senhaTurno);
function turnoOk(m){try{return senhaPorTurno()&&localStorage.getItem('vd_senhaOk_'+m)===turnoAtual()}catch(e){return false}}
function marcaTurno(m){try{localStorage.setItem('vd_senhaOk_'+m,turnoAtual())}catch(e){}}
let senhaDig='',senhaRes=null,senhaModo='acao';
const senhaAtual=()=>senhaDe(senhaModo);
function mostrarSenha(){$('senhaValor').textContent='●'.repeat(senhaDig.length)+'○'.repeat(Math.max(0,senhaAtual().length-senhaDig.length))}
function verSenha(v){$('tecSenha').hidden=!v;$('senhaFundo').hidden=!v}
function pedirSenhaTec(tit,modo){modo=modo||'acao';return new Promise(r=>{if(!senhaDe(modo)||(modo!=='acao'&&turnoOk(modo))){r(true);return}
  if(senhaRes)senhaRes(false);senhaRes=r;senhaModo=modo;senhaDig='';$('senhaTit').textContent=tit||'Digite a senha';mostrarSenha();verSenha(true)})}
const fimSenha=v=>{const r=senhaRes;senhaRes=null;verSenha(false);senhaDig='';if(v&&senhaModo!=='acao')marcaTurno(senhaModo);if(r)r(v)};
$('senhaFundo').onclick=()=>fimSenha(false);
$('tecSenha').addEventListener('pointerdown',e=>e.preventDefault());
$('tecSenha').addEventListener('click',e=>{const b=e.target.closest('button[data-s]');if(!b)return;const k=b.dataset.s,sn=senhaAtual();
  if(k==='cancelar'){fimSenha(false);return}
  if(k==='del')senhaDig=senhaDig.slice(0,-1);else if(k!=='ok'&&senhaDig.length<sn.length)senhaDig+=k;
  mostrarSenha();
  if(k==='ok'||senhaDig.length===sn.length){if(senhaDig===sn)fimSenha(true);else{toast('Senha errada');senhaDig='';mostrarSenha()}}});
document.addEventListener('keydown',e=>{if($('tecSenha').hidden||e.ctrlKey||e.metaKey||e.altKey)return;
  const k=/^[0-9]$/.test(e.key)?e.key:e.key==='Backspace'?'del':e.key==='Enter'?'ok':e.key==='Escape'?'cancelar':null;if(!k)return;
  e.preventDefault();const b=$('tecSenha').querySelector(`button[data-s="${k}"]`);if(b)b.click()});
/* senha para editar/excluir (padrão 1010) */
async function comSenha(ok,tit){if(await pedirSenhaTec(tit||'Senha para alterar','acao'))ok()}

/* ---------- Janelas ---------- */
function janela(html,montar,cls){
  const f=document.createElement('div');f.className='fundo';f.innerHTML=`<div class="janela ${cls||''}">${html}</div>`;
  document.body.appendChild(f);const fechar=()=>f.remove();
  f.onclick=e=>{if(e.target===f)fechar()};if(montar)montar(f.firstChild,fechar);return fechar;
}
function perguntar(txt,sim,cor,ok,det){janela(`<h3>${esc(txt)}</h3>${det?`<p class="note">${det}</p>`:''}<div class="row"><button id="jNao">Cancelar</button><button class="primary" id="jSim" style="background:${cor};border-color:${cor}">${sim}</button></div>`,(j,fechar)=>{j.querySelector('#jNao').onclick=fechar;j.querySelector('#jSim').onclick=()=>{fechar();ok()}})}
const confirmarExcluir=(txt,ok)=>perguntar(txt,'Sim, excluir','var(--bad)',ok);
function avisoCancelar(txt,ok){janela(`<h3>⚠️ ${esc(txt)}</h3><p class="note" style="color:var(--bad)">O que foi preenchido será apagado e nada será lançado.</p><div class="row"><button id="jNao">Não, continuar</button><button class="primary" id="jSim" style="background:var(--bad);border-color:var(--bad)">Sim, cancelar</button></div>`,(j,fechar)=>{j.querySelector('#jNao').onclick=fechar;j.querySelector('#jSim').onclick=()=>{fechar();ok()}},'alerta')}
function campoTexto(tit,valor,ok,ph){janela(`<h3>${esc(tit)}</h3><input type="text" id="jT" value="${esc(valor||'')}" placeholder="${esc(ph||'')}"><div class="row"><button id="jC">Cancelar</button><button class="primary" id="jO">Salvar</button></div>`,(j,fechar)=>{const i=j.querySelector('#jT');setTimeout(()=>i.focus(),60);const vai=()=>{const v=i.value.trim();if(!v){toast('Preencha o campo');return}fechar();ok(v)};j.querySelector('#jO').onclick=vai;i.onkeydown=e=>{if(e.key==='Enter')vai()};j.querySelector('#jC').onclick=fechar})}

/* ---------- Quem está lançando (vendedor deste aparelho) ---------- */
function escolherQuem(depois){
  const vs=ativos(cad.vendedores);
  janela(`<h3>👤 Quem está lançando neste celular?</h3>
    ${vs.length?`<div class="escolha op">${vs.map(v=>`<button data-v="${esc(v.nome)}" class="${quem()===v.nome?'sel':''}">${esc(v.nome)}</button>`).join('')}</div>`:'<div class="vazio">Nenhum nome cadastrado ainda.</div>'}
    <div class="row"><input type="text" id="jNovo" placeholder="Outro nome"><button class="lima" id="jAdd" style="flex:0 0 auto">Usar</button></div>
    <p class="note">Fica gravado neste aparelho e vai em cada venda e recebimento (usado no Acerto com a Fazenda).</p>`,(j,fechar)=>{
    const usar=n=>{n=String(n||'').trim();if(!n)return;gravar(K.quem,n);if(!cad.vendedores.some(v=>semAcento(v.nome)===semAcento(n))){cad.vendedores.push(toque({id:'v-'+uid(),nome:n}));salvarCad()}fechar();marcaQuem();if(depois)depois()};
    j.querySelectorAll('button[data-v]').forEach(b=>b.onclick=()=>usar(b.dataset.v));
    j.querySelector('#jAdd').onclick=()=>usar(j.querySelector('#jNovo').value);
  });
}
function marcaQuem(){const q=quem();$('iniQuem').innerHTML=q?`Lançando como <b>${esc(q)}</b> · <a href="#" id="trocaQuem">trocar</a>`:'<a href="#" id="trocaQuem">Informar quem está lançando</a>';
  $('trocaQuem').onclick=e=>{e.preventDefault();escolherQuem()}}
const quemHtml=()=>`<div class="quem"><span>Lançando como <b>${esc(quem()||'—')}</b></span><button data-a="quem">Trocar</button></div>`;

/* ---------- Datas no formato 30/10/2026 ---------- */
const _vDesc=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value');
function mascaraData(inp){
  if(inp.dataset.mask)return;inp.dataset.mask='1';
  const box=document.createElement('span');box.className='dataBox';inp.parentNode.insertBefore(box,inp);box.appendChild(inp);
  const txt=document.createElement('span');txt.className='dataTxt';box.insertBefore(txt,inp);
  const upd=()=>{const v=_vDesc.get.call(inp);txt.textContent=v?fmtData(v):'dd/mm/aaaa';txt.classList.toggle('vazio',!v)};
  Object.defineProperty(inp,'value',{configurable:true,get(){return _vDesc.get.call(inp)},set(v){_vDesc.set.call(inp,v);upd()}});
  inp.addEventListener('input',upd);inp.addEventListener('change',upd);upd();
}
new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType!==1)return;if(n.matches&&n.matches('input[type=date]'))mascaraData(n);n.querySelectorAll&&n.querySelectorAll('input[type=date]').forEach(mascaraData)}))).observe(document.body,{childList:true,subtree:true});

/* ---------- Compartilhar ---------- */
function baixar(blob,nome){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=nome;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}
async function compartilharArquivo(blob,nome,tipo){
  const f=new File([blob],nome,{type:tipo});
  if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:nome});return}catch(e){if(e.name==='AbortError')return}}
  baixar(blob,nome);toast('Arquivo salvo em Downloads');
}
function foneWa(t){let d=String(t||'').replace(/\D/g,'');if(!d)return'';if(d.length<=11)d='55'+d;return d}
async function compartilharTexto(txt,fone){
  const f=foneWa(fone);
  if(f){window.open('https://wa.me/'+f+'?text='+encodeURIComponent(txt),'_blank');return}
  if(navigator.share){try{await navigator.share({text:txt});return}catch(e){if(e.name==='AbortError')return}}
  try{await navigator.clipboard.writeText(txt);toast('Texto copiado — cole no WhatsApp')}catch(e){window.open('https://wa.me/?text='+encodeURIComponent(txt),'_blank')}
}
const nomeArq=s=>String(s).replace(/[\\/:*?"<>|]/g,'-').replace(/\s+/g,' ').trim();
