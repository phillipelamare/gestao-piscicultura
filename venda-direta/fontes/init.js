
/* ---------- início ---------- */
marcaAtualizado();marcaQuem();statusNuvem();carregar();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
