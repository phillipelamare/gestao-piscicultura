// receber-despesas-fjk — porta de entrada das despesas da FJK Agropecuária (centro de custo Piscicultura).
// Só grava como PENDENTE: nada vira custo sem a aprovação do administrador na tela "Despesas a aprovar".
// Publicar com a verificação de JWT DESLIGADA (quem chama é outro servidor); o acesso é pela chave secreta
// FJK_CHAVE_RECEBIMENTO (Edge Functions > Secrets), enviada no cabeçalho x-fjk-chave.
// Ações: testar | enviar {itens:[...]} (até 500) | situacao {desde?}
import { createClient } from "npm:@supabase/supabase-js@2";

const resp = (o: unknown, st = 200) => new Response(JSON.stringify(o), { status: st, headers: { "Content-Type": "application/json" } });
const enc = new TextEncoder();
async function igual(a: string, b: string) { // compara sem revelar, pelo tempo, quantas letras acertou
  const [x, y] = await Promise.all([a, b].map(async (s) => new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(s)))));
  let d = 0; for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i]; return d === 0;
}
const dataOk = (s: unknown) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s ?? "")); if (!m) return false; const d = new Date(s + "T00:00:00Z"); return !isNaN(+d) && d.toISOString().slice(0, 10) === s; };
function conferir(x: any): string {
  if (!x || typeof x !== "object") return "item inválido";
  if (!/^[A-Za-z0-9_-]{1,80}$/.test(String(x.id ?? ""))) return "id inválido";
  if (x.substitui != null && !(Array.isArray(x.substitui) && x.substitui.every((i: unknown) => /^[A-Za-z0-9_-]{1,80}$/.test(String(i))))) return "substitui inválido";
  if (x.excluido === true) return "";
  if (typeof x.valor !== "number" || !(x.valor > 0) || x.valor > 1e9) return "valor inválido";
  if (!dataOk(x.data_emissao)) return "data de emissão inválida";
  if (JSON.stringify(x).length > 60000) return "item grande demais";
  return "";
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return resp({ ok: false, erro: "use POST" }, 405);
  const chave = Deno.env.get("FJK_CHAVE_RECEBIMENTO") || "";
  if (chave.length < 32) return resp({ ok: false, erro: "chave de recebimento não configurada" }, 503);
  if (!(await igual(req.headers.get("x-fjk-chave") || "", chave))) return resp({ ok: false, erro: "chave inválida" }, 401);
  let b: any; try { b = await req.json(); } catch { return resp({ ok: false, erro: "corpo inválido" }, 400); }
  const adm = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  if (b?.acao === "testar") {
    const { data, error } = await adm.rpc("fjk_situacao_despesas", { p_desde: new Date().toISOString() });
    return error ? resp({ ok: false, erro: "banco: " + error.message }, 500) : resp({ ok: true, sistema: "Gestão Piscicultura", banco: Array.isArray(data) });
  }
  if (b?.acao === "enviar") {
    if (!Array.isArray(b.itens) || !b.itens.length || b.itens.length > 500) return resp({ ok: false, erro: "envie de 1 a 500 despesas" }, 400);
    const erros = b.itens.map((x: any) => ({ id: x?.id ?? null, erro: conferir(x) })).filter((x: any) => x.erro);
    if (erros.length) return resp({ ok: false, erro: "despesas com problema; nada foi gravado", erros }, 422);
    const { data, error } = await adm.rpc("fjk_receber_despesas", { p_itens: b.itens });
    return error ? resp({ ok: false, erro: error.message }, 500) : resp({ ok: true, itens: data });
  }
  if (b?.acao === "situacao") {
    if (b.desde != null && isNaN(Date.parse(b.desde))) return resp({ ok: false, erro: "data inválida" }, 400);
    const { data, error } = await adm.rpc("fjk_situacao_despesas", { p_desde: b.desde ?? null });
    return error ? resp({ ok: false, erro: error.message }, 500) : resp({ ok: true, itens: data });
  }
  return resp({ ok: false, erro: "ação desconhecida" }, 400);
});
