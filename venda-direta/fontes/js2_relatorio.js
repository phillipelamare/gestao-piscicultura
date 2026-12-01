
/* =====================================================================
   RELATÓRIOS: PDF (páginas A4 desenhadas), Excel (.xlsx) e texto WhatsApp
   rel = {titulo, sub, blocos:[ {kv:[[rótulo,valor,cor?,forte?]]} |
          {tit, cols:[{t,w,al}], linhas:[[...]], total:[...]} | {txt} ]}
   ===================================================================== */
/* ---------- arquivos dos relatórios: mesmo padrão do Gestão de Tratos (em azul) ----------
   Foto = PNG; PDF = as mesmas imagens, em páginas (até 45 linhas cada, o total no fim da seção);
   título "FJK - <relatório> - data", faixa da seção com o período, cabeçalho em maiúsculas, linhas zebradas, total escuro */
const AZ='#0d47a1',AZ2='#e3eefb',AZC='#64b5f6',TX='#11253d',MU='#5d6b7a',FNT='-apple-system,"Segoe UI",Roboto,Arial,sans-serif',LARG=880;
function secoesDeRel(rel){const S=[],sub=[].concat(rel.sub||[]).filter(Boolean).join(' · ');let primeira=true;
  const cab=t=>{const c=primeira?(rel.semCab1&&!t?'':[t||rel.titulo,sub].filter(Boolean).join(' · ')):(t||'');primeira=false;return c};
  for(const b of rel.blocos){
    if(b.kv)S.push({cab:cab(b.tit),cols:[['',LARG*0.56,'l'],['',LARG*0.44,'r']],linhas:b.kv.map(r=>[r[0],r[1]]),cores:b.kv.map(r=>[r[3]?AZ:null,r[2]||(r[3]?AZ:null)]),fortes:b.kv.map(r=>!!r[3])});
    if(b.txt){const ln=[];MED.font=`500 19px ${FNT}`;quebrar(MED,b.txt,LARG-20).forEach(l=>ln.push([l]));S.push({cab:cab(b.tit),cols:[['',LARG,'l']],linhas:ln,txt:true})}
    if(b.cols){const tot=b.cols.reduce((x,c)=>x+c.w,0);S.push({cab:cab(b.tit),cols:b.cols.map(c=>[c.t,c.w*LARG/tot,c.al==='r'?'r':'l']),linhas:b.linhas.length?b.linhas:[['Nenhum registro.']],cores:b.cores,total:b.total||null})}
  }
  return S;
}
const MED=document.createElement('canvas').getContext('2d');
function quebrar(c,t,w){const out=[];String(t||'').split('\n').forEach(par=>{let l='';par.split(/\s+/).forEach(p=>{const x=l?l+' '+p:p;if(c.measureText(x).width>w&&l){out.push(l);l=p}else l=x});out.push(l)});return out}
function gImagem(titulo,secoes){
  const M=30,W=M*2+LARG,RH=44;let H=120;
  secoes.forEach(s=>{H+=(s.cab?50:10)+(s.cols.some(c=>c[0])?40:6)+s.linhas.reduce((a,l)=>a+(l&&l.sub?30:RH),0)+(s.total?52:0)+24});H+=20;
  /* o iPhone não desenha canvas com mais de ~16,7 milhões de pixels: relatório comprido baixa a resolução; comprido demais avisa */
  const esc=Math.min(2,Math.sqrt(15e6/(W*H)));if(esc<0.7){const e=new Error('grande');e.grande=true;throw e}
  const cv=document.createElement('canvas');cv.width=Math.floor(W*esc);cv.height=Math.floor(H*esc);const c=cv.getContext('2d');c.scale(esc,esc);
  c.fillStyle='#fff';c.fillRect(0,0,W,H);c.fillStyle=AZ;c.fillRect(0,0,W,90);c.fillStyle=AZC;c.fillRect(0,90,W,6);
  c.textBaseline='middle';c.textAlign='left';c.fillStyle='#fff';let fs=30;c.font=`700 ${fs}px ${FNT}`;while(c.measureText(titulo).width>W-2*M&&fs>18){fs--;c.font=`700 ${fs}px ${FNT}`}c.fillText(titulo,M,40);
  c.font=`600 16px ${FNT}`;c.fillStyle='#bbdefb';c.fillText('Piscicultura · FJK',M,70);
  let y=120;const al=a=>a==='l'?'left':a==='c'?'center':'right';
  secoes.forEach(s=>{const cols=s.cols,px=(k,a)=>{let x=M;for(let i=0;i<k;i++)x+=cols[i][1];const w=cols[k][1];return a==='l'?x+8:a==='c'?x+w/2:x+w-8};
    if(s.cab){c.fillStyle=AZ2;c.fillRect(M,y,W-2*M,44);c.fillStyle='#1e88e5';c.fillRect(M,y,6,44);c.fillStyle=TX;let f=22;c.font=`700 ${f}px ${FNT}`;while(c.measureText(s.cab).width>W-2*M-30&&f>13){f--;c.font=`700 ${f}px ${FNT}`}c.textAlign='left';c.fillText(s.cab,M+16,y+22);y+=50}else y+=10;
    if(cols.some(x=>x[0])){c.font=`700 14px ${FNT}`;c.fillStyle=MU;cols.forEach(([t,w,a],k)=>{c.textAlign=al(a);let tx=String(t).toUpperCase(),f=14;while(c.measureText(tx).width>w-12&&f>9){f--;c.font=`700 ${f}px ${FNT}`}c.fillText(tx,px(k,a),y+20);c.font=`700 14px ${FNT}`});y+=40;c.fillStyle='#dde3ea';c.fillRect(M,y-2,W-2*M,2)}else y+=6;
    let zi=0;s.linhas.forEach((l,i)=>{if(l&&l.sub){c.textAlign='left';c.fillStyle=MU;c.font=`500 15px ${FNT}`;let t=String(l.sub),f=15;while(c.measureText(t).width>W-2*M-20&&f>10){f--;c.font=`500 ${f}px ${FNT}`}c.fillText(t,M+18,y+13);y+=30;c.fillStyle='#dde3ea';c.fillRect(M,y-1,W-2*M,1);return}const forte=s.fortes&&s.fortes[i];if(forte){c.fillStyle=AZ2;c.fillRect(M,y,W-2*M,RH)}else if(i%2){c.fillStyle='#f7f9fb';c.fillRect(M,y,W-2*M,RH)}
      l.forEach((v,k)=>{if(!cols[k])return;const a=cols[k][2];c.textAlign=al(a);const pe=(s.txt?'500 ':(k===0||forte?'700 ':'500 '));let t=String(v??''),f=19;c.font=pe+f+'px '+FNT;
        c.fillStyle=(s.cores&&s.cores[i]&&s.cores[i][k])||TX;while(c.measureText(t).width>cols[k][1]-12&&f>11){f--;c.font=pe+f+'px '+FNT}c.fillText(t,px(k,a),y+RH/2)});
      y+=RH;c.fillStyle='#dde3ea';c.fillRect(M,y-1,W-2*M,1)});
    if(s.total){c.fillStyle=AZ;c.fillRect(M,y+6,W-2*M,44);
      s.total.forEach((v,k)=>{if(v==null||v===''||!cols[k])return;c.textAlign=k===0?'left':al(cols[k][2]);c.fillStyle=k===0?'#fff':'#bbdefb';const tv=String(v);let f=19;c.font=`700 ${f}px ${FNT}`;if(k>0)while(c.measureText(tv).width>cols[k][1]-10&&f>10){f--;c.font=`700 ${f}px ${FNT}`}c.fillText(tv,k===0?M+12:px(k,cols[k][2]),y+28)});y+=52}
    y+=24});
  return cv;
}
/* PDF comprido: quebra as linhas em páginas; o total de cada seção fica na última parte dela */
function paginarSecoes(secoes,max=45){const tot=secoes.reduce((a,s)=>a+s.linhas.length,0);if(tot<=max+10)return [secoes];
  const P=[];let cur=[],n=0;const fecha=()=>{if(cur.length){P.push(cur);cur=[];n=0}};
  secoes.forEach(s=>{const L=s.linhas;let i=0;
    while(i<L.length){if(n>=max-3)fecha();const k=Math.min(L.length-i,max-n);cur.push(Object.assign({},s,{cab:i?(s.cab||'')+' (continuação)':s.cab,linhas:L.slice(i,i+k),cores:s.cores?s.cores.slice(i,i+k):s.cores,fortes:s.fortes?s.fortes.slice(i,i+k):s.fortes,total:i+k>=L.length?s.total:null}));n+=k+3;i+=k}});
  fecha();return P}
const tituloArq=rel=>`FJK - ${rel.titulo} - ${fmtData(chaveDia())}`;
const blobDe=(cv,t,q)=>new Promise((ok,no)=>cv.toBlob(b=>b?ok(b):no(new Error('toBlob')),t,q));
async function gerarFoto(rel){return blobDe(gImagem(tituloArq(rel),secoesDeRel(rel)),'image/png')}
async function gerarPdf(rel){
  const P=paginarSecoes(secoesDeRel(rel)),im=[];
  for(let k=0;k<P.length;k++){const cv=gImagem(P.length>1?`${tituloArq(rel)} · pág. ${k+1}/${P.length}`:tituloArq(rel),P[k]);
    im.push({b:new Uint8Array(await (await blobDe(cv,'image/jpeg',0.92)).arrayBuffer()),w:cv.width,h:cv.height})}
  const enc=new TextEncoder(),parts=[],offs=[];let off=0;
  const add=x=>{const b=typeof x==='string'?enc.encode(x):x;parts.push(b);off+=b.length};
  const obj=(n,body)=>{offs[n]=off;add(n+' 0 obj\n');[].concat(body).forEach(add);add('\nendobj\n')};
  add('%PDF-1.4\n');
  obj(1,'<< /Type /Catalog /Pages 2 0 R >>');
  obj(2,`<< /Type /Pages /Kids [${im.map((_,i)=>(3+i*3)+' 0 R').join(' ')}] /Count ${im.length} >>`);
  im.forEach((p,i)=>{const n=3+i*3,W=595.28,H=(W*p.h/p.w).toFixed(2),cs=`q ${W} 0 0 ${H} 0 0 cm /Im${i} Do Q`;
    obj(n,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im${i} ${n+2} 0 R >> >> /Contents ${n+1} 0 R >>`);
    obj(n+1,`<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`);
    obj(n+2,[`<< /Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.b.length} >>\nstream\n`,p.b,'\nendstream'])});
  const tot=3+im.length*3,xr=off;let x=`xref\n0 ${tot}\n0000000000 65535 f \n`;
  for(let i=1;i<tot;i++)x+=String(offs[i]).padStart(10,'0')+' 00000 n \n';
  add(x+`trailer\n<< /Size ${tot} /Root 1 0 R >>\nstartxref\n${xr}\n%%EOF`);
  return new Blob(parts,{type:'application/pdf'});
}
/* nada no filtro: não gera arquivo vazio */
const relVazio=rel=>{const t=rel.blocos.filter(b=>b.cols);return t.length?!t.some(b=>b.linhas&&b.linhas.length):!rel.blocos.some(b=>(b.kv&&b.kv.length)||b.txt)};
async function exportarRel(rel,tipo,nome){
  if(relVazio(rel)){toast('Nada nesse filtro');return}
  try{toast('Gerando…');
    if(tipo==='pdf')await compartilharArquivo(await gerarPdf(rel),nomeArq(nome)+'.pdf','application/pdf');
    if(tipo==='img')await compartilharArquivo(await gerarFoto(rel),nomeArq(nome)+'.png','image/png');
    if(tipo==='xls')await compartilharArquivo(xlsxDeRel(rel),nomeArq(nome)+'.xlsx',XT);
  }catch(e){console.error(e);toast(e&&e.grande?'Muitas linhas para uma foto só: use o PDF (sai em páginas) ou diminua o período':tipo==='pdf'?'Não consegui gerar o PDF':tipo==='img'?'Não consegui gerar a imagem':'Não consegui gerar o Excel')}
}
const botoesExp=(id)=>`<div class="compart"><button class="verde" data-a="exp" data-v="pdf">📄 PDF</button><button class="verde" data-a="exp" data-v="img">🖼 Foto</button><button class="verde" data-a="exp" data-v="xls">📊 Excel</button></div>`;

/* ---------- Excel (.xlsx) ---------- */
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function crc32(b){let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=CRC[(c^b[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0}
const XT='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
function zip(files){
  const enc=new TextEncoder(),parts=[],central=[];let off=0;
  for(const[name,txt]of files){
    const nb=enc.encode(name),db_=enc.encode(txt),crc=crc32(db_),h=new DataView(new ArrayBuffer(30));
    h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(12,0x21,true);h.setUint32(14,crc,true);h.setUint32(18,db_.length,true);h.setUint32(22,db_.length,true);h.setUint16(26,nb.length,true);
    parts.push(new Uint8Array(h.buffer),nb,db_);
    const c=new DataView(new ArrayBuffer(46));
    c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint16(14,0x21,true);c.setUint32(16,crc,true);c.setUint32(20,db_.length,true);c.setUint32(24,db_.length,true);c.setUint16(28,nb.length,true);c.setUint32(42,off,true);
    central.push(new Uint8Array(c.buffer),nb);off+=30+nb.length+db_.length;
  }
  const cs=central.reduce((a,b)=>a+b.length,0),e=new DataView(new ArrayBuffer(22));
  e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cs,true);e.setUint32(16,off,true);
  return new Blob([...parts,...central,new Uint8Array(e.buffer)],{type:XT});
}
const xe=s=>String(s).replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'');
function colL(i){let s='';i++;while(i){const m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=Math.floor((i-1)/26)}return s}
/* estilos: 1 cabeçalho · 2 data · 3 número 2 casas · 4 total texto · 5 total número · 6 título */
function sheetXml(rows,widths){
  const cols='<cols>'+widths.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')+'</cols>';
  const body=rows.map((r,ri)=>`<row r="${ri+1}">`+r.map((c,ci)=>{
    if(c==null||c.v==null||c.v==='')return'';const ref=colL(ci)+(ri+1),st=c.s?` s="${c.s}"`:'';
    if(typeof c.v==='number')return`<c r="${ref}"${st}><v>${c.v}</v></c>`;
    return`<c r="${ref}"${st} t="inlineStr"><is><t xml:space="preserve">${xe(c.v)}</t></is></c>`}).join('')+'</row>').join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${cols}<sheetData>${body}</sheetData></worksheet>`;
}
function montarXlsx(ws){
  const styles=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<numFmts count="2"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/><numFmt numFmtId="167" formatCode="#,##0.00"/></numFmts>
<fonts count="4"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="14"/><color rgb="FF0D47A1"/><name val="Calibri"/></font></fonts>
<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0D47A1"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE3EEFB"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="7">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"><alignment horizontal="center" wrapText="1"/></xf>
<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="167" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="0" fontId="2" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
<xf numFmtId="167" fontId="2" fillId="3" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1"/>
<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/>
</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  const ct=ws.map((w,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('');
  return zip([
    ['[Content_Types].xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${ct}</Types>`],
    ['_rels/.rels',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${ws.map((w,i)=>`<sheet name="${xe(w[0].replace(/[\\\/?*\[\]:]/g,'-').slice(0,31))}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${ws.map((w,i)=>`<Relationship Id="rId${i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="rId${ws.length+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml',styles],
    ...ws.map((w,i)=>[`xl/worksheets/sheet${i+1}.xml`,sheetXml(w[1],w[2])]),
  ]);
}
/* converte o texto do relatório em célula: R$ e kg viram número; dd/mm/aaaa vira data */
function celula(v,tot){
  if(v==null)return null;if(typeof v==='number')return{v,s:tot?5:3};
  const s=String(v).trim();
  let m=s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);if(m)return{v:(Date.UTC(+m[3],+m[2]-1,+m[1])-Date.UTC(1899,11,30))/86400000,s:2};
  if(/^-?(R\$\s?)?-?[\d.]+(,\d+)?(\s?(kg|%))?$/.test(s)&&/\d/.test(s)){const n=numBR(s.replace(/R\$|kg|%/g,''));if(!isNaN(n))return{v:n,s:tot?5:3}}
  return{v:s,s:tot?4:0};
}
function xlsxDeRel(rel){
  const abas=[],usados={},nomeAba=t=>{let n=String(t||rel.xlsNome||'Relatório').replace(/[\\\/?*\[\]:]/g,'-').slice(0,31),k=n,i=2;while(usados[k])k=n.slice(0,28)+' '+(i++);usados[k]=1;return k};
  const res=[];rel.blocos.forEach(b=>{if(b.kv){if(b.tit)res.push([{v:b.tit,s:4}]);b.kv.forEach(r=>res.push([{v:r[0],s:r[3]?4:0},celula(r[1],r[3])]))}if(b.txt)res.push([{v:b.txt}])});
  if(res.length)abas.push([nomeAba('Resumo'),[[{v:'Item',s:1},{v:'Valor',s:1}],...res],[40,22]]);
  const tabs=rel.blocos.filter(b=>b.cols);
  tabs.forEach(b=>{const rows=[b.cols.map(c=>({v:c.t,s:1})),...b.linhas.map(r=>r&&r.sub?[{v:r.sub}]:r.map(v=>celula(v)))];if(b.total)rows.push(b.total.map(v=>celula(v,1)));
    abas.push([nomeAba(tabs.length===1?rel.xlsNome:b.tit),rows,b.cols.map(c=>Math.max(10,Math.min(48,Math.round(c.w*1.1))))])});
  if(!abas.length)abas.push([nomeAba(),[[{v:rel.titulo,s:1}]],[30]]);
  return montarXlsx(abas);
}
/* Excel com tudo (backup legível) */
function xlsxTudo(){
  const H=a=>a.map(t=>({v:t,s:1})),D=k=>celula(fmtData(k)),N=n=>({v:Number(n||0),s:3}),T=t=>({v:String(t??'')});
  const vend=[H(['Data','Título','Cliente','Despesca','Peixe','Classificação','Pesadas','Peso kg','Preço R$/kg','Valor R$','Vencimento','Condição','NF','Vendedor'])];
  db.vendas.slice().sort((a,b)=>a.data.localeCompare(b.data)).forEach(v=>(v.itens||[]).forEach(i=>vend.push([D(v.data),T(v.num||''),T(v.cliente),T((despPorId(v.despescaId)||{}).descricao),T(i.produto),T(i.classe),T((i.pesadas||[]).map(fmtKg).join(' + ')),N(pesoItem(i)),N(i.preco),N(valorItem(i)),D(v.venc),T(v.cond),T(v.nf),T(v.vendedor)])));
  const rec=[H(['Data','Cliente','Valor R$','Forma','Documento','Obs','Vendedor'])];db.receb.slice().sort((a,b)=>a.data.localeCompare(b.data)).forEach(p=>rec.push([D(p.data),T(p.cliente),N(p.valor),T(p.forma),T(p.doc),T(p.obs),T(p.vendedor)]));
  const aj=[H(['Data','Cliente','Tipo','Valor R$','Descrição'])];db.ajustes.forEach(a=>aj.push([D(a.data),T((cliPorId(a.clienteId)||{}).nome),T(a.tipo==='D'?'Débito':'Crédito/desconto'),N(a.valor),T(a.desc)]));
  const bg=[H(['Data','Despesca','Tanque','Peixe','Peso bruto kg','Tara kg','Peso líquido kg','Peixes','Obs'])];db.bags.forEach(b=>bg.push([D(b.data),T((despPorId(b.despescaId)||{}).descricao),T(b.tanque),T(b.produto),N(brutoBag(b)),N(taraBag(b)),N(b.peso),N(b.qtd),T(b.obs)]));
  const cu=[H(['Data','Despesca','Categoria','Descrição','Valor R$','Pago por'])];db.custos.forEach(c=>cu.push([D(c.data),T((despPorId(c.despescaId)||{}).descricao),T(c.categoria),T(c.desc),N(c.valor),T(pagoPorTxt(c))]));
  const rp=[H(['Data','Valor R$','Forma','Documento','Vendedor','Recebido por','Obs'])];db.repasses.forEach(r=>rp.push([D(r.data),N(r.valor),T(r.forma),T(r.doc),T(r.vendedor),T(r.recebidoPor),T(r.obs)]));
  const dc=[H(['Data','Despesca','Destinatário','Peixe','Peso kg','Peixes','Finalidade'])];db.doacoes.forEach(d=>dc.push([D(d.data),T((despPorId(d.despescaId)||{}).descricao),T(d.destinatario),T(d.produto),N(d.peso),N(d.qtd),T(d.finalidade)]));
  const cl=[H(['Cliente','Apelido','Telefone','Cidade','Bairro','Prazo (dias)','Saldo R$','Vencido R$'])];ativos(cad.clientes).forEach(c=>{const p=posicao(c.id);cl.push([T(c.nome),T(c.apelido),T(c.tel),T(c.cidade),T(c.bairro),N(c.prazo),N(p.saldo),N(p.vencido)])});
  return montarXlsx([['Vendas',vend,[11,8,28,30,14,24,30,10,10,12,11,10,8,14]],['Recebimentos',rec,[11,28,12,14,14,24,14]],['Ajustes',aj,[11,28,16,12,30]],['Despesca (bags)',bg,[11,30,14,14,12,8,24]],['Custos',cu,[11,30,24,30,12,26]],['Repasses',rp,[11,12,14,14,14,16,24]],['Doações',dc,[11,30,24,14,10,8,20]],['Clientes',cl,[28,14,16,16,16,10,12,12]]]);
}

/* ---------- Nuvem (Supabase do FJK – Gestão Piscicultura) ----------
   Cada lançamento é uma linha da tabela "registros" do sistema de gestão:
   tipo 'vd_<tabela>' (vd_vendas, vd_bags…), id do lançamento, dados = registro completo.
   Os cadastros ficam numa linha só (tipo 'vd_cad', id 'cadastros').
   Excluir marca excluido = true (o banco não apaga; o histórico fica em registros_historico).
   O acesso usa o login do sistema de gestão (mesma sessão do navegador). */
const VD='vd_',VD_CAD='cadastros';
let enviando=false,online=null,sbLocal=null,semLogin=false;
function sb(){
  try{if(window.parent!==window&&window.parent.GP_SB)return window.parent.GP_SB}catch(e){}
  if(!sbLocal&&window.supabase&&apiUrl())sbLocal=window.supabase.createClient(GP_CONFIG.SUPABASE_URL,GP_CONFIG.SUPABASE_ANON_KEY,{auth:{persistSession:true,autoRefreshToken:true,storageKey:'gp_auth'}});
  return sbLocal}
async function logado(){const c=sb();if(!c)return false;try{const{data}=await c.auth.getSession();semLogin=!(data&&data.session);return !semLogin}catch(e){return false}}
function statusNuvem(){
  const el=$('nuvem');
  if(!apiUrl()){el.textContent='Nuvem: não ligada';el.style.color='var(--warn)';return}
  if(semLogin){el.textContent='Nuvem: entre no sistema de gestão';el.style.color='var(--warn)';return}
  if(fila.length){el.textContent=`Nuvem: ${fila.length} aguardando envio`;el.style.color='var(--warn)';return}
  el.textContent=online===false?'sem internet':'Nuvem ok ✓';el.style.color=online===false?'var(--bad)':'var(--ok)';
}
const chk=r=>{if(r&&r.error)throw r.error;return r&&r.data};
/* número do título: sequência do banco (função vd_proximo_titulo); sem ela, maior número + 1 */
async function proximoTitulo(c){
  const r=await c.rpc('vd_proximo_titulo');if(!r.error&&r.data!=null)return Number(r.data);
  let n=0,de=0;while(true){const d=chk(await c.from('registros').select('dados->num').eq('tipo',VD+'vendas').range(de,de+999));d.forEach(x=>{const v=Number(x.num);if(v>n)n=v});if(d.length<1000)break;de+=1000}
  return n+1}
async function enviarOp(c,op){
  const quemEnvia=quem()||null;
  if(op.acao==='cadastros'){
    const at=chk(await c.from('registros').select('dados').eq('tipo',VD+'cad').eq('id',VD_CAD).maybeSingle());
    const novo=juntarCad(at&&at.dados,op.dados);
    chk(await c.from('registros').upsert({tipo:VD+'cad',id:VD_CAD,dados:novo,excluido:false,atualizado_em:agora(),atualizado_por:quemEnvia},{onConflict:'tipo,id'}));return{}}
  if(op.acao==='excluir'){chk(await c.from('registros').update({excluido:true,atualizado_em:agora(),atualizado_por:quemEnvia}).eq('tipo',VD+op.tab).eq('id',String(op.id)));return{}}
  const r=Object.assign({},op.dados);
  if(op.tab==='vendas'&&!r.num){const at=chk(await c.from('registros').select('dados->num').eq('tipo',VD+'vendas').eq('id',String(r.id)).maybeSingle());r.num=(at&&at.num)?at.num:await proximoTitulo(c)}
  chk(await c.from('registros').upsert({tipo:VD+op.tab,id:String(r.id),dados:r,excluido:false,atualizado_em:r.alteradoEm||agora(),atualizado_por:quemEnvia},{onConflict:'tipo,id'}));
  return{num:r.num||null}}
/* junta os cadastros de vários celulares: item a item, fica o alterado por último */
function juntarCad(velho,novo){
  if(!velho)return novo;const out=Object.assign({},velho,novo);
  ['produtos','classes','clientes','tanques','categorias','vendedores','despescas'].forEach(k=>{const m={};(velho[k]||[]).forEach(x=>m[x.id]=x);
    (novo[k]||[]).forEach(x=>{const a=m[x.id];if(!a||String(x.alt||'')>=String(a.alt||''))m[x.id]=x});out[k]=Object.keys(m).map(id=>m[id])});
  const pv=velho.params||{},pn=novo.params||{};out.params=String(pn.alt||'')>=String(pv.alt||'')?pn:pv;delete out.inicial;return out}
async function enviarFila(){
  if(!apiUrl()||enviando||!fila.length){statusNuvem();return}
  const c=sb();if(!c){online=false;statusNuvem();return}
  enviando=true;
  try{
    if(!await logado())throw new Error('login');
    while(fila.length){
      const op=fila[0],j=await enviarOp(c,op);
      if(op.acao==='salvar'&&op.tab==='vendas'&&j.num){const v=db.vendas.find(x=>x.id===op.dados.id);if(v&&!v.num){v.num=j.num;gravar(K.db,db)}
        fila.forEach(f=>{if(f!==op&&f.acao==='salvar'&&f.dados.id===op.dados.id&&!f.dados.num)f.dados.num=j.num})}
      fila.shift();gravar(K.fila,fila);online=true;
    }
  }catch(e){online=false;if(e&&e.message!=='login')console.warn('Venda direta — envio:',e)}
  enviando=false;statusNuvem();
}
function aplicaFila(){
  for(const f of fila){
    if(f.acao==='salvar'){const l=db[f.tab];const i=l.findIndex(x=>x.id===f.dados.id);if(i>=0)l[i]=f.dados;else l.push(f.dados)}
    if(f.acao==='excluir')db[f.tab]=db[f.tab].filter(x=>x.id!==f.id);
    if(f.acao==='cadastros')cad=f.dados;
  }
}
async function listarNuvem(c){const out={cadastros:null,dados:{}};TABS.forEach(t=>out.dados[t]=[]);let de=0;
  while(true){const d=chk(await c.from('registros').select('tipo,id,dados').like('tipo',VD+'%').eq('excluido',false).range(de,de+999));
    d.forEach(x=>{if(x.tipo===VD+'cad'){if(x.id===VD_CAD)out.cadastros=x.dados;return}const t=x.tipo.slice(VD.length);if(out.dados[t])out.dados[t].push(x.dados)});
    if(d.length<1000)break;de+=1000}
  return out}
async function carregar(){
  if(!apiUrl()){statusNuvem();return}
  $('btnAtualizar').classList.add('girando');
  try{
    const c=sb();if(!c)throw new Error('sem biblioteca');
    if(!await logado())throw new Error('login');
    await enviarFila();
    if(fila.length)throw new Error('fila');
    const j=await listarNuvem(c);
    if(j.cadastros&&j.cadastros.produtos)cad=j.cadastros;
    else if(!fila.some(f=>f.acao==='cadastros'))salvarCad(); // primeira vez: manda os cadastros iniciais
    garanteCad();
    TABS.forEach(t=>db[t]=j.dados[t]||[]);aplicaFila();
    gravar(K.cad,cad);gravar(K.db,db);online=true;marcaAtualizado(agora());
  }catch(e){online=false}
  $('btnAtualizar').classList.remove('girando');
  if(!document.querySelector('.fundo')&&!ocupado())render();else statusNuvem();
}
