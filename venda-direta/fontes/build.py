# Monta o app a partir das fontes: python3 venda-direta/fontes/build.py  (gera venda-direta/index.html e venda-direta/gestao.js)
import pathlib
b=pathlib.Path(__file__).resolve().parent;saida=b.parent
html=(b/'corpo.html').read_text(encoding='utf-8')
js=''.join((b/f).read_text(encoding='utf-8') for f in ['js1_nucleo.js','js2_relatorio.js','js3_campo.js'])
html=html.replace('{{CSS}}',(b/'base.css').read_text(encoding='utf-8')).replace('{{LOGO_TOPO}}',(b/'logo_topo.b64').read_text().strip()).replace('{{LOGO_REL}}',(b/'logo_rel.b64').read_text().strip()).replace('{{JS}}',js)
(saida/'index.html').write_text(html,encoding='utf-8')
g=''.join((b/f).read_text(encoding='utf-8') for f in ['js4_gestao.js','js5_rel.js','init.js'])
(saida/'gestao.js').write_text(g,encoding='utf-8')
print('ok',len(html),len(g))
