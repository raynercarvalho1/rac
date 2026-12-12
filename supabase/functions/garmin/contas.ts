// Finanças · Contas da casa no resumo da manhã: a MESMA regra de nucleo.js (ctNorm, ctMes, ctAgenda), em TypeScript para a rotina do servidor.
// Dado: chave "contas" da tabela pessoal do dono ({contas:[{id,nome,tipo,dia,valor,auto,ativa,desde}], pag:{"<id>|<AAAA-MM>":{v,em}}}).
// Só despesas registradas pelo dono; nada de saldo nem entradas. tests/financas.test.mjs compara esta função com a do núcleo.
type Conta = { id: string; nome: string; dia: number; valor: number | null; auto: boolean; ativa: boolean; desde: string };
export type EventoConta = { id: string; data: string; t: string; valor: number | null; estimado: boolean };

const mesOk = (m: unknown) => /^\d{4}-(0[1-9]|1[0-2])$/.test(String(m ?? ""));
export function ctValor(v: unknown): number | null {
  if (v === "" || v == null) return null;
  if (typeof v !== "number" && !/\d/.test(String(v))) return null;
  const n = typeof v === "number" ? v : Number(String(v).replace(/[^\d,.-]/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", "."));
  return isFinite(n) && n >= 0 && n < 1e7 ? Math.round(n * 100) / 100 : null;
}
function norm(raw: unknown): { contas: Conta[]; pag: Record<string, { v: number }> } {
  const o = raw && typeof raw === "object" && !Array.isArray(raw) ? raw as Record<string, unknown> : {};
  const ids: Record<string, boolean> = {}, contas: Conta[] = [], pag: Record<string, { v: number }> = {};
  for (const c of Array.isArray(o.contas) ? o.contas : []) {
    if (!c || typeof c !== "object") continue;
    const id = String(c.id ?? "").slice(0, 40), nome = String(c.nome ?? "").replace(/\s+/g, " ").trim().slice(0, 80);
    if (!id || id.includes("|") || !nome || ids[id]) continue;
    ids[id] = true;
    const dia = Math.round(+c.dia);
    contas.push({ id, nome, dia: dia >= 1 && dia <= 31 ? dia : 10, valor: ctValor(c.valor), auto: !!c.auto, ativa: c.ativa !== false, desde: mesOk(c.desde) ? c.desde : "2000-01" });
  }
  const P = o.pag && typeof o.pag === "object" && !Array.isArray(o.pag) ? o.pag as Record<string, unknown> : {};
  for (const k of Object.keys(P)) {
    const m = /^(.+)\|(\d{4}-\d{2})$/.exec(k), p = P[k] as Record<string, unknown> | null;
    if (!m || !ids[m[1]] || !mesOk(m[2]) || !p || typeof p !== "object") continue;
    pag[k] = { v: ctValor(p.v) ?? 0 };
  }
  return { contas, pag };
}
const ultimoDia = (mes: string) => new Date(Date.UTC(+mes.slice(0, 4), +mes.slice(5, 7), 0)).getUTCDate();
export const ctVenc = (dia: number, mes: string) => mes + "-" + String(Math.min(dia, ultimoDia(mes))).padStart(2, "0");
export function ctMesSoma(mes: string, n: number) {
  let a = +mes.slice(0, 4), m = +mes.slice(5, 7) - 1 + n;
  a += Math.floor(m / 12); m = ((m % 12) + 12) % 12;
  return a + "-" + String(m + 1).padStart(2, "0");
}
/* as contas não pagas, sem débito automático, do mês passado, deste e do próximo (como ctAgenda do núcleo, na mesma ordem) */
export function contasAgenda(raw: unknown, hoje: string): EventoConta[] {
  const d = norm(raw), mes = hoje.slice(0, 7), out: EventoConta[] = [];
  const ORD: Record<string, number> = { atrasada: 0, hoje: 1, perto: 2, aberta: 3 };
  for (const m of [ctMesSoma(mes, -1), mes, ctMesSoma(mes, 1)]) {
    const it: { c: Conta; venc: string; sit: string }[] = [];
    for (const c of d.contas) {
      const k = c.id + "|" + m;
      if (d.pag[k] || !c.ativa || c.desde > m || c.auto) continue;
      const venc = ctVenc(c.dia, m), dias = Math.round((Date.parse(venc + "T12:00:00Z") - Date.parse(hoje + "T12:00:00Z")) / 864e5);
      it.push({ c, venc, sit: dias < 0 ? "atrasada" : dias === 0 ? "hoje" : dias <= 3 ? "perto" : "aberta" });
    }
    it.sort((a, b) => ORD[a.sit] - ORD[b.sit] || a.venc.localeCompare(b.venc) || a.c.nome.localeCompare(b.c.nome));
    for (const x of it) out.push({ id: "conta|" + x.c.id + "|" + m, data: x.venc, t: x.c.nome, valor: x.c.valor, estimado: x.c.valor != null });
  }
  return out;
}
const reais = (v: number) => "R$ " + v.toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
/* o texto do evento no resumo: "Conta: Energia (cerca de R$ 189,90)" */
export const contaTexto = (e: EventoConta) => `Conta: ${e.t}${e.valor != null ? " (cerca de " + reais(e.valor) + ")" : ""}`;
