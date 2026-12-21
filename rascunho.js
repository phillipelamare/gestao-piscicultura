/* =====================================================================
   FJK — RASCUNHO AUTOMÁTICO (usado no sistema de gestão e na venda direta)
   Tudo o que é digitado nas telas e janelas fica guardado no aparelho
   enquanto se digita. Se a janela fechar, a página recarregar, a internet
   cair ou o celular desligar, ao abrir de novo a mesma tela/janela os
   campos voltam preenchidos, com o aviso "Rascunho recuperado".
   O rascunho é apagado sozinho quando o lançamento é salvo
   (ou pelo botão "Descartar" do aviso).
   ===================================================================== */
(function(){
  'use strict';
  const PFX='fjk_rasc:',DIAS=30;
  const ignora=el=>{
    if(!el||el.disabled)return true;
    const t=(el.type||'').toLowerCase();
    if(['password','file','hidden','button','submit','reset','image','search'].includes(t))return true;
    if(el.closest('#login,#tecSenha,.tecSenha,[data-norasc]'))return true;
    const nome=String(el.id||el.dataset.f||el.name||'');
    if(/^(de|ate|busca|filtro|q|lg_em|lg_pw|apiUrl)$/i.test(nome))return true;
    if(/filtr|busc|pesquis|procur/i.test(el.placeholder||''))return true;
    if(el.closest('[class*="filtro"],[class*="Filtro"]'))return true;
    return false};
  /* recipiente: janela aberta (.fundo) ou a tela atual */
  function recipiente(el){const m=el.closest('.fundo');if(m)return m;const t=document.getElementById('tela');if(t&&t.contains(el))return t;return el.closest('.tela')}
  function ctxDe(rc){
    if(!rc)return null;
    if(rc.classList.contains('fundo')){const ap=aplicado.get(rc);if(ap&&ap.ctx)return ap.ctx;
      /* janela: título + valores com que abriu (assim o rascunho de um registro nunca cai na edição de outro) */
      const h=rc.querySelector('.jt b, h3, h2'),base=campos(rc).map(({k,e})=>k+'='+padrao(e)).join('|');let x=0;for(let i=0;i<base.length;i++)x=(x*31+base.charCodeAt(i))|0;
      return 'J:'+(h?h.textContent.trim():'janela')+'@'+telaAtual()+'#'+(x>>>0).toString(36)}
    return 'T:'+telaAtual()}
  function telaAtual(){
    const cam=document.getElementById('cam');if(cam&&!document.getElementById('barra').hidden)return cam.textContent.replace(/\s+/g,' ').trim();
    if(document.getElementById('tela'))return 'inicio';
    try{if(typeof tela==='string')return tela}catch(e){}
    const t=document.getElementById('titulo');return t?t.textContent.trim():'inicio'}
  function campos(rc){
    const l=[...rc.querySelectorAll('input,textarea,select')].filter(e=>!ignora(e)&&(rc.classList.contains('fundo')||!e.closest('.fundo')));
    const cont={};return l.map(e=>{let k=e.id||e.dataset.f||e.name||e.dataset.k||'';
      if(!k){const lb=(e.closest('div,td,label')||{}).textContent||'';k=e.tagName+':'+lb.trim().slice(0,30)}
      cont[k]=(cont[k]||0)+1;return{k:k+'#'+cont[k],e}})}
  const valor=e=>e.type==='checkbox'||e.type==='radio'?(e.checked?'1':''):String(e.value??'');
  function poe(e,v){if(e.type==='checkbox'||e.type==='radio')e.checked=v==='1';else e.value=v;
    e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}
  const ler=k=>{try{return JSON.parse(localStorage.getItem(PFX+k))}catch(e){return null}};
  const gravar=(k,v)=>{try{localStorage.setItem(PFX+k,JSON.stringify(v))}catch(e){}};
  const apagar=k=>{try{localStorage.removeItem(PFX+k)}catch(e){}};
  const ini=new WeakMap(),mexido=new WeakSet(),salvo=new WeakSet(),aplicado=new WeakMap();
  /* guarda os valores originais de cada recipiente (para saber o que foi digitado) */
  const padrao=e=>e.type==='checkbox'||e.type==='radio'?(e.defaultChecked?'1':''):e.tagName==='SELECT'?(([...e.options].find(o=>o.defaultSelected)||e.options[0]||{}).value||''):String(e.defaultValue??'');
  function marcaInicio(rc,alvo){if(!ini.has(rc))ini.set(rc,{});const m=ini.get(rc);campos(rc).forEach(({k,e})=>{if(!(k in m))m[k]=e===alvo?padrao(e):valor(e)})}
  function guardar(rc){
    if(!rc||!mexido.has(rc)||salvo.has(rc))return;const ap=aplicado.get(rc),ctx=ap&&ap.ctx||ctxDe(rc);if(!ctx)return;
    const m=ini.get(rc)||{},d={},i0={};let algum=false;
    campos(rc).forEach(({k,e})=>{const v=valor(e);if(m[k]===undefined||v!==m[k]){d[k]=v;i0[k]=m[k]===undefined?'':m[k];algum=true}});
    if(algum)gravar(ctx,{em:new Date().toISOString(),c:d,i:i0});else apagar(ctx)}
  function avisar(rc,r,orig){
    const old=rc.querySelector(':scope .rascAviso');if(old)old.remove();
    const a=document.createElement('div');a.className='rascAviso';
    a.style.cssText='background:#fff4e0;color:#8a5a00;border:1px solid #f0c36d;border-radius:8px;padding:6px 10px;margin:6px 0;font-size:13px;display:flex;gap:8px;align-items:center;justify-content:space-between';
    const d=new Date(r.em),p=n=>String(n).padStart(2,'0');
    a.innerHTML='<span>📝 Rascunho recuperado de '+p(d.getDate())+'/'+p(d.getMonth()+1)+'/'+d.getFullYear()+' '+p(d.getHours())+':'+p(d.getMinutes())+'</span><button type="button" style="border:1px solid #c98a00;background:#fff;color:#8a5a00;border-radius:6px;padding:3px 10px;cursor:pointer">Descartar</button>';
    a.querySelector('button').onclick=ev=>{ev.preventDefault();ev.stopPropagation();const ap=aplicado.get(rc);apagar(ap&&ap.ctx||ctxDe(rc));
      campos(rc).forEach(({k,e})=>{if(k in orig)poe(e,orig[k])});mexido.delete(rc);a.remove()};
    const alvo=rc.classList.contains('fundo')?(rc.querySelector('.jc,.janela')||rc.firstElementChild):rc;alvo.insertBefore(a,alvo.firstChild)}
  function restaurar(rc){
    if(rc.classList.contains('fundo'))aplicado.delete(rc);
    const ctx=ctxDe(rc);if(!ctx)return;const f=campos(rc)[0];aplicado.set(rc,{ctx,m:f?f.e:null});
    marcaInicio(rc);const r=ler(ctx);if(!r||!r.c)return;
    if(Date.now()-new Date(r.em).getTime()>DIAS*864e5){apagar(ctx);return}
    const orig={};let n=0;
    /* só devolve o digitado onde o campo começou igual (evita levar o rascunho de um registro para outro) */
    campos(rc).forEach(({k,e})=>{if(k in r.c&&valor(e)!==r.c[k]&&(!r.i||!(k in r.i)||valor(e)===r.i[k])){orig[k]=valor(e);poe(e,r.c[k]);n++}});
    if(n){mexido.add(rc);avisar(rc,r,orig)}}
  function telaVisivel(){const t=document.getElementById('tela');if(t)return t;return document.querySelector('.tela:not([hidden])')}
  function recipientes(){const l=[...document.querySelectorAll('.fundo')];const t=telaVisivel();if(t)l.push(t);return l}
  let acao=0;['click','keydown'].forEach(t=>document.addEventListener(t,ev=>{if(ev.isTrusted&&(t==='click'||ev.key==='Enter'||ev.key==='F2'||ev.key==='F3'||((ev.ctrlKey||ev.metaKey)&&(ev.key==='s'||ev.key==='S'))))acao=Date.now() /* 20/12: atalhos de gravar (F2/F3/Ctrl+S) contam como ação da pessoa */},true));
  /* digitação: marca e guarda */
  const aoDigitar=ev=>{if(!ev.isTrusted)return;const el=ev.target;if(!el||!el.matches||!el.matches('input,textarea,select')||ignora(el))return;const rc=recipiente(el);if(!rc)return;
    marcaInicio(rc,el);mexido.add(rc);salvo.delete(rc);clearTimeout(aoDigitar.t);aoDigitar.t=setTimeout(()=>guardar(rc),250)};
  document.addEventListener('input',aoDigitar,true);document.addEventListener('change',aoDigitar,true);
  /* teclado numérico próprio e outros preenchimentos por código: confere a cada 2 s */
  setInterval(()=>recipientes().forEach(rc=>{if(mexido.has(rc))guardar(rc)}),2000);
  document.addEventListener('click',ev=>{const rc=ev.target.closest&&ev.target.closest('.fundo');if(rc&&ini.has(rc)&&mexido.has(rc))guardar(rc)},true);
  /* telas e janelas novas: recupera o rascunho */
  let tm=null;new MutationObserver(()=>{clearTimeout(tm);tm=setTimeout(()=>recipientes().forEach(rc=>{
    const a=aplicado.get(rc),ctx=rc.classList.contains('fundo')&&a?a.ctx:ctxDe(rc),f=campos(rc)[0];
    if(!a&&mexido.has(rc)){const f0=campos(rc)[0];aplicado.set(rc,{ctx:ctxDe(rc),m:f0?f0.e:null})} /* já começou a digitar antes */
    else if(!a||a.ctx!==ctx){ini.delete(rc);mexido.delete(rc);salvo.delete(rc);restaurar(rc)}      /* outra tela/janela */
    else if(f&&a.m!==f.e&&(!a.m||!a.m.isConnected)){                                          /* mesma tela redesenhada */
      if(Date.now()-acao<1500){aplicado.set(rc,{ctx,m:f.e});marcaInicio(rc);guardar(rc)}      /* por um botão: vale o que está na tela */
      else restaurar(rc)}                                                                       /* por atualização automática: devolve o digitado */
    else marcaInicio(rc)}),120)}).observe(document.body,{childList:true,subtree:true});
  addEventListener('pagehide',()=>recipientes().forEach(guardar));
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')recipientes().forEach(guardar)});
  /* salvou: apaga o rascunho da janela aberta (ou da tela, se não houver janela) */
  /* janelas que acabaram de fechar (o "Salvar" costuma fechar a janela e depois gravar) */
  let fechadas=[];
  const regF=ms=>ms.forEach(m=>m.removedNodes.forEach(n=>{if(n.nodeType===1&&n.classList&&n.classList.contains('fundo')){const ap=aplicado.get(n);if(ap&&ap.ctx)fechadas.push({ctx:ap.ctx,t:Date.now(),rc:n})}}));
  const obsF=new MutationObserver(regF);obsF.observe(document.body,{childList:true});
  function limpar(){regF(obsF.takeRecords());const ag=Date.now();if(ag-acao>4000)return; /* gravação automática (sem clique da pessoa) não apaga rascunho */fechadas=fechadas.filter(x=>ag-x.t<2000);
    if(fechadas.length){fechadas.forEach(x=>{apagar(x.ctx);salvo.add(x.rc)});fechadas=[];return}
    const ms=[...document.querySelectorAll('.fundo')];const rc=ms.length?ms[ms.length-1]:telaVisivel();
    if(!rc)return;const ap=aplicado.get(rc);apagar(ap&&ap.ctx||ctxDe(rc));salvo.add(rc);mexido.delete(rc);const a=rc.querySelector('.rascAviso');if(a)a.remove()}
  function embrulhar(nome){const f=window[nome];if(typeof f!=='function'||f.__rasc)return;
    const g=function(){const r=f.apply(this,arguments);try{limpar()}catch(e){}return r};g.__rasc=1;window[nome]=g}
  ['salvar','salvarReg','salvarCad'].forEach(embrulhar);
  /* limpeza de rascunhos velhos */
  try{for(let i=localStorage.length-1;i>=0;i--){const k=localStorage.key(i);if(k&&k.startsWith(PFX)){const r=ler(k.slice(PFX.length));if(!r||Date.now()-new Date(r.em).getTime()>DIAS*864e5)localStorage.removeItem(k)}}}catch(e){}
  window.FJK_RASCUNHO={limpar,guardar:()=>recipientes().forEach(guardar)};
})();
