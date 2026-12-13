// Minhas Finanças · serviço da função (sem Deno e sem rede direta: banco e provedor chegam prontos, para testar em Node com falsos).
// Operações: estado, verificar, registrar (conexão nova a partir do id do item), sincronizar, renovar (troca o item ao renovar a autorização) e desconectar.
// Regras: só o dono (quem é membro da casa recebe 403 antes de qualquer leitura), 2ª etapa como no banco, e o banco é acessado COMO o dono (RLS da 091).
// Sincronização idempotente: transação casa por id externo → id da instituição (Open Finance) → chave natural; nada duplica ao repetir ou ao reconectar.
// Uma sincronização por vez por conexão (índice único no banco) e intervalo mínimo entre chamadas. Logs e respostas só com códigos e contagens.
import { ErroMf, ERROS, VERSAO_FUNCAO, type ContaN, type FaturaN, type Provedor, type TransacaoN } from "./contrato.ts";
import { dataLocal } from "./pluggy.ts";

export type Linha = Record<string, any>;
export type Filtro = Record<string, unknown>;
export type Opc = { em?: [string, unknown[]]; desde?: [string, string]; ate?: [string, string]; ordem?: [string, boolean]; limite?: number };
export interface Banco {
  listar(t: string, f: Filtro, o?: Opc): Promise<Linha[]>;
  inserir(t: string, r: Linha): Promise<Linha>;            // ErroMf("duplicado") se violar chave única
  inserirVarios(t: string, rs: Linha[]): Promise<number>;  // idem
  atualizar(t: string, f: Filtro, campos: Linha, o?: Opc): Promise<number>;
  apagar(t: string, f: Filtro): Promise<number>;
  ehMembroDaCasa(uid: string): Promise<boolean>;
}
export type Ctx = { usuario: { id: string; mfaOk: boolean } | null; banco: Banco | null; provedor: Provedor; agora: () => Date; registrar: (e: Record<string, unknown>) => void };
type Resp = { status: number; corpo: Record<string, unknown> };

const OPS = ["estado", "verificar", "registrar", "sincronizar", "renovar", "desconectar"];
const GATILHOS = ["manual", "automatica"];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CHAVES_INST: Array<[string, RegExp]> = [["santander", /santander/], ["neon", /\bneon\b/], ["nubank", /nubank|nu pagamentos|nu financeira/], ["brasilcard", /brasil ?card/],
  ["picpay", /picpay/], ["mercadopago", /mercado ?pago/]];
export const MAX_CONEXOES = 10;

const norm = (t: unknown) => String(t ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
export const dec = (c: number) => (c < 0 ? "-" : "") + Math.floor(Math.abs(c) / 100) + "." + String(Math.abs(c) % 100).padStart(2, "0");
const somaDias = (iso: string, n: number) => new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10) + n)).toISOString().slice(0, 10);
export function chaveInstituicao(nome: string): string { const n = norm(nome); for (const [k, re] of CHAVES_INST) if (re.test(n)) return k; return "outra"; }
const TIPO_CONTA: Record<string, string> = { corrente: "corrente", poupanca: "poupanca", pagamento: "pagamento", investimento: "investimento", outra: "outra" };

/* chave natural das transações recebidas (data|centavos|sentido|descrição|ordem): duas compras iguais no mesmo dia continuam duas */
export function chavesNaturais(l: TransacaoN[]): string[] {
  const n: Record<string, number> = {};
  return l.map((t) => { const b = t.data + "|" + t.valor + "|" + (t.sentido === "saida" ? "s" : "e") + "|" + norm(t.descricao); n[b] = (n[b] ?? 0) + 1; return "sinc:" + b + "|" + n[b]; });
}

export async function atender(corpo: unknown, ctx: Ctx): Promise<Resp> {
  const erro = (codigo: string): Resp => ({ status: ERROS[codigo] ?? 500, corpo: { ok: false, erro: codigo } });
  const c = (corpo && typeof corpo === "object" ? corpo : {}) as Record<string, unknown>;
  const op = String(c.operacao ?? "");
  if (!OPS.includes(op)) return erro("operacao_invalida");
  if (!ctx.usuario) return erro("sem_login");
  if (!ctx.usuario.mfaOk) return erro("mfa");
  if (!ctx.banco) return erro("banco");
  const b = ctx.banco, p = ctx.provedor;
  try {
    if (await b.ehMembroDaCasa(ctx.usuario.id)) { ctx.registrar({ op, codigo: "so_dono" }); return erro("so_dono"); }
    if (op === "estado") return { status: 200, corpo: { ok: true, versao: VERSAO_FUNCAO, provedor: p.nome, configurado: p.configurado(), max_conexoes: MAX_CONEXOES } };
    if (!p.configurado()) return erro("nao_configurado");
    if (op === "verificar") { await p.verificar(); ctx.registrar({ op, codigo: "ok" }); return { status: 200, corpo: { ok: true, provedor: p.nome } }; }

    if (op === "registrar") {
      const ext = String(c.externo_id ?? "").trim();
      if (!UUID.test(ext)) return erro("entrada_invalida");
      const ja = await b.listar("mf_conexoes", { provedor: p.nome, externo_id: ext });
      if (ja.length) return erro("ja_existe");
      if ((await b.listar("mf_conexoes", {})).filter((x) => x.estado !== "desconectada").length >= MAX_CONEXOES) return erro("entrada_invalida");
      const it = await p.item(ext);
      const nomeDado = String(c.instituicao ?? "").replace(/\s+/g, " ").trim().slice(0, 80);
      const nome = nomeDado && (/meu ?pluggy/i.test(it.instituicao) || !it.instituicao) ? nomeDado : (/meu ?pluggy/i.test(it.instituicao) ? "Instituição" : it.instituicao);
      const cx = await b.inserir("mf_conexoes", { provedor: p.nome, externo_id: ext, instituicao: nome, instituicao_chave: chaveInstituicao(nomeDado || nome), instituicao_codigo: it.instituicao_codigo,
        estado: "ativa", produtos: it.produtos, consentimento_em: it.consentimento_em, consentimento_expira_em: it.consentimento_expira_em });
      const s = await sincronizar(b, p, cx, "conexao", ctx);
      ctx.registrar({ op, codigo: "ok" });
      return { status: 200, corpo: { ok: true, conexao_id: cx.id, sincronizacao: s } };
    }

    const id = String(c.conexao_id ?? "");
    if (!UUID.test(id)) return erro("entrada_invalida");
    const cx = (await b.listar("mf_conexoes", { id }))[0];   // a RLS garante que é do dono
    if (!cx) return erro("conexao_inexistente");

    if (op === "sincronizar") {
      if (cx.estado === "desconectada") return erro("conexao_desconectada");
      const g = GATILHOS.includes(String(c.gatilho)) ? String(c.gatilho) : "manual";
      const s = await sincronizar(b, p, cx, g, ctx);
      ctx.registrar({ op, codigo: s.situacao, gatilho: g });
      return { status: s.situacao === "erro" ? (ERROS[String(s.erro)] ?? 502) : 200, corpo: { ok: s.situacao !== "erro", sincronizacao: s, ...(s.situacao === "erro" ? { erro: s.erro } : {}) } };
    }
    if (op === "renovar") {
      const ext = String(c.externo_id ?? "").trim();
      if (!UUID.test(ext)) return erro("entrada_invalida");
      if (ext !== cx.externo_id && (await b.listar("mf_conexoes", { provedor: p.nome, externo_id: ext })).length) return erro("ja_existe");
      const it = await p.item(ext);
      const antigo = cx.externo_id;
      await b.atualizar("mf_conexoes", { id }, { externo_id: ext, estado: "ativa", ultimo_erro: null, falhas_seguidas: 0, desconectada_em: null, produtos: it.produtos,
        consentimento_em: it.consentimento_em, consentimento_expira_em: it.consentimento_expira_em });
      if (antigo !== ext) { try { await p.revogar(antigo); } catch (_) { /* o item antigo vencido pode já não existir: segue */ } }
      const s = await sincronizar(b, p, { ...cx, externo_id: ext, estado: "ativa" }, "conexao", ctx);
      ctx.registrar({ op, codigo: s.situacao });
      return { status: 200, corpo: { ok: true, sincronizacao: s } };
    }
    /* desconectar: revoga no provedor (apaga o item lá) e, se pedido, apaga aqui a conexão com tudo o que veio dela (contas, cartões, faturas, transações sincronizadas) */
    if (c.revogar !== false && cx.estado !== "desconectada") await p.revogar(cx.externo_id);
    if (c.apagar_dados === true) await b.apagar("mf_conexoes", { id });
    else await b.atualizar("mf_conexoes", { id }, { estado: "desconectada", desconectada_em: ctx.agora().toISOString() });
    ctx.registrar({ op, codigo: "ok", apagou: c.apagar_dados === true });
    return { status: 200, corpo: { ok: true, apagou: c.apagar_dados === true } };
  } catch (e) {
    const codigo = e instanceof ErroMf ? e.codigo : "interno";
    ctx.registrar({ op, codigo });
    return erro(codigo === "duplicado" ? "ja_existe" : codigo);
  }
}

/* ---------------- sincronização de uma conexão ---------------- */
export async function sincronizar(b: Banco, p: Provedor, cx: Linha, gatilho: string, ctx: Ctx): Promise<Record<string, unknown>> {
  const agora = ctx.agora(), iso = agora.toISOString(), hoje = dataLocal(iso)!;
  /* sincronização presa há mais de 10 min (função interrompida): fecha como tempo esgotado */
  await b.atualizar("mf_sincronizacoes", { conexao_id: cx.id, situacao: "rodando" }, { situacao: "erro", erro: "tempo_esgotado", terminada_em: iso }, { ate: ["iniciada_em", new Date(agora.getTime() - 10 * 60e3).toISOString()] });
  if (gatilho !== "conexao") {
    const ult = (await b.listar("mf_sincronizacoes", { conexao_id: cx.id }, { ordem: ["iniciada_em", false], limite: 1 }))[0];
    const min = gatilho === "automatica" ? 30 : 2;
    if (ult && agora.getTime() - Date.parse(ult.iniciada_em) < min * 60e3) throw new ErroMf(ult.situacao === "rodando" ? "ja_sincronizando" : "cedo_demais");
  }
  let sinc: Linha;
  try { sinc = await b.inserir("mf_sincronizacoes", { conexao_id: cx.id, gatilho, iniciada_em: iso }); }
  catch (e) { if (e instanceof ErroMf && e.codigo === "duplicado") throw new ErroMf("ja_sincronizando"); throw e; }
  await b.atualizar("mf_conexoes", { id: cx.id }, { estado: "sincronizando", ultima_sync_em: iso });
  const n = { contas: 0, cartoes: 0, faturas: 0, transacoes_novas: 0, transacoes_atualizadas: 0, transacoes_removidas: 0 };
  try {
    const it = await p.item(cx.externo_id);
    if (it.situacao === "consentimento") throw new ErroMf("consentimento_expirado");
    if (it.situacao === "login") throw new ErroMf("login_erro");
    const contas = await p.contas(cx.externo_id);
    for (const c of contas) {
      if (c.tipo === "conta") {
        const contaId = await gravarConta(b, cx, c, iso, hoje); n.contas++;
        await gravarTransacoes(b, p, { conta_id: contaId }, c.externo_id, cx.ultima_sync_ok_em, hoje, new Map(), n);
      } else {
        const cartaoId = await gravarCartao(b, cx, c, iso); n.cartoes++;
        const fm = await gravarFaturas(b, cartaoId, await p.faturas(c.externo_id)); n.faturas += fm.size;
        await gravarTransacoes(b, p, { cartao_id: cartaoId }, c.externo_id, cx.ultima_sync_ok_em, hoje, fm, n);
      }
    }
    const fim = ctx.agora().toISOString();
    await b.atualizar("mf_sincronizacoes", { id: sinc.id }, { situacao: "ok", terminada_em: fim, ...n });
    await b.atualizar("mf_conexoes", { id: cx.id }, { estado: "ativa", ultima_sync_ok_em: fim, ultimo_erro: null, falhas_seguidas: 0, produtos: it.produtos,
      consentimento_em: it.consentimento_em, consentimento_expira_em: it.consentimento_expira_em, ...(it.instituicao_codigo ? { instituicao_codigo: it.instituicao_codigo } : {}) });
    return { situacao: "ok", ...n };
  } catch (e) {
    const codigo = e instanceof ErroMf ? e.codigo : "interno";
    const fim = ctx.agora().toISOString();
    try {
      await b.atualizar("mf_sincronizacoes", { id: sinc.id }, { situacao: n.transacoes_novas || n.transacoes_atualizadas ? "parcial" : "erro", erro: /^[a-z][a-z0-9_]{1,40}$/.test(codigo) ? codigo : "interno", terminada_em: fim, ...n });
      await b.atualizar("mf_conexoes", { id: cx.id }, { estado: codigo === "consentimento_expirado" || codigo === "login_erro" || codigo === "item_inexistente" ? "atualizar_consentimento" : "erro",
        ultimo_erro: /^[a-z][a-z0-9_]{1,40}$/.test(codigo) ? codigo : "interno", falhas_seguidas: (Number(cx.falhas_seguidas) || 0) + 1 });
    } catch (_) { /* o registro da falha não pode esconder a falha */ }
    return { situacao: "erro", erro: codigo, ...n };
  }
}

async function gravarConta(b: Banco, cx: Linha, c: ContaN, iso: string, hoje: string): Promise<string> {
  const campos: Linha = { nome: c.nome, instituicao: cx.instituicao, tipo: TIPO_CONTA[c.subtipo] ?? "outra", numero_final: c.numero_final, moeda: c.moeda,
    saldo: c.saldo == null ? null : dec(c.saldo), saldo_disponivel: c.saldo_disponivel == null ? null : dec(c.saldo_disponivel), saldo_em: iso };
  const id = await achar(b, "mf_contas", cx.id, c, campos);
  if (c.saldo != null) {
    const pt = await b.listar("mf_saldos", { conta_id: id, data: hoje });
    if (pt.length) await b.atualizar("mf_saldos", { id: pt[0].id }, { saldo: dec(c.saldo) });
    else { try { await b.inserir("mf_saldos", { conta_id: id, data: hoje, saldo: dec(c.saldo) }); } catch (e) { if (!(e instanceof ErroMf && e.codigo === "duplicado")) throw e; } }
  }
  return id;
}
async function gravarCartao(b: Banco, cx: Linha, c: ContaN, iso: string): Promise<string> {
  const campos: Linha = { nome: c.nome, instituicao: cx.instituicao, bandeira: c.bandeira, titular: c.titular, tipo_titular: c.tipo_titular, numero_final: c.numero_final && /^\d{4}$/.test(c.numero_final) ? c.numero_final : null,
    limite_total: c.limite_total == null ? null : dec(c.limite_total), limite_disponivel: c.limite_disponivel == null ? null : dec(c.limite_disponivel),
    limite_utilizado: c.saldo == null ? null : dec(c.saldo), saldo_em: iso };
  if (c.dia_fechamento) campos.dia_fechamento = c.dia_fechamento;   // sem dado da instituição, o que eu informei fica
  if (c.dia_vencimento) campos.dia_vencimento = c.dia_vencimento;
  return await achar(b, "mf_cartoes", cx.id, c, campos);
}
/* acha a conta ou o cartão pelo id externo; ao renovar (item novo, ids novos), casa pelos 4 últimos dígitos quando só um bate; senão cria */
async function achar(b: Banco, t: string, conexao: string, c: ContaN, campos: Linha): Promise<string> {
  let ex = (await b.listar(t, { conexao_id: conexao, externo_id: c.externo_id }))[0];
  if (!ex && c.numero_final) { const l = (await b.listar(t, { conexao_id: conexao, numero_final: c.numero_final })); if (l.length === 1) ex = l[0]; }
  if (ex) { await b.atualizar(t, { id: ex.id }, { ...campos, externo_id: c.externo_id }); return ex.id; }
  return (await b.inserir(t, { ...campos, conexao_id: conexao, origem: "sincronizada", externo_id: c.externo_id })).id;
}
async function gravarFaturas(b: Banco, cartao: string, fs: FaturaN[]): Promise<Map<string, string>> {
  const m = new Map<string, string>();
  for (const f of fs) {
    const ref = f.vencimento.slice(0, 7) + "-01";
    const campos: Linha = { origem: "sincronizada", externo_id: f.externo_id, vencimento: f.vencimento, fechamento: f.fechamento && f.fechamento <= f.vencimento ? f.fechamento : null,
      valor_total: dec(f.valor_total), valor_minimo: f.valor_minimo == null ? null : dec(Math.max(0, f.valor_minimo)), encargos: f.encargos == null ? null : dec(f.encargos) };
    const ex = (await b.listar("mf_faturas", { cartao_id: cartao, referencia: ref }))[0];
    if (ex) { await b.atualizar("mf_faturas", { id: ex.id }, campos); m.set(f.externo_id, ex.id); }
    else m.set(f.externo_id, (await b.inserir("mf_faturas", { ...campos, cartao_id: cartao, referencia: ref })).id);
  }
  return m;
}
const CAMPOS_TX = ["externo_id", "provedor_ref", "chave_natural", "data", "data_compra", "descricao", "descricao_original", "valor", "sentido", "situacao", "provedor_categoria", "parcela_numero", "parcela_total", "fatura_id", "apagada_em", "categoria"];
async function gravarTransacoes(b: Banco, p: Provedor, alvo: Linha, contaExt: string, ultimaOk: string | null, hoje: string, fm: Map<string, string>, n: Record<string, number>) {
  const desde = ultimaOk ? somaDias(dataLocal(ultimaOk) ?? hoje, -40) : somaDias(hoje, -365);
  const janela = await p.transacoes(contaExt, { desde });
  const tardias = ultimaOk ? await p.transacoes(contaExt, { criadasDesde: new Date(Date.parse(ultimaOk) - 864e5).toISOString() }) : [];
  const vistos = new Set(janela.map((t) => t.externo_id)), todas = janela.concat(tardias.filter((t) => !vistos.has(t.externo_id)));
  const recebidos = new Set(todas.map((t) => t.externo_id)), chaves = chavesNaturais(todas);
  /* o que já existe: a janela (com folga) e, fora dela, os ids recebidos */
  const filtro = { ...alvo, origem: "sincronizada" };
  const exist = await b.listar("mf_transacoes", filtro, { desde: ["data", somaDias(desde, -60)] });
  const tem = new Set(exist.map((x) => x.externo_id)), faltam = [...recebidos].filter((x) => !tem.has(x));
  for (let i = 0; i < faltam.length; i += 200) exist.push(...await b.listar("mf_transacoes", filtro, { em: ["externo_id", faltam.slice(i, i + 200)] }));
  const porExt = new Map<string, Linha>(), porRef = new Map<string, Linha>(), porChave = new Map<string, Linha>();
  for (const x of exist) { porExt.set(x.externo_id, x); if (!recebidos.has(x.externo_id)) { if (x.provedor_ref) porRef.set(x.provedor_ref, x); if (x.chave_natural) porChave.set(x.chave_natural, x); } }
  const novas: Linha[] = [], usados = new Set<string>();
  for (let i = 0; i < todas.length; i++) {
    const t = todas[i];
    let x = porExt.get(t.externo_id);
    if (!x && t.provedor_ref) { const r = porRef.get(t.provedor_ref); if (r && !usados.has(r.id)) x = r; }
    if (!x) { const r = porChave.get(chaves[i]); if (r && !usados.has(r.id)) x = r; }
    const campos: Linha = { externo_id: t.externo_id, provedor_ref: t.provedor_ref, chave_natural: chaves[i], data: t.data, data_compra: t.data_compra, descricao: t.descricao, descricao_original: t.descricao_original,
      valor: dec(t.valor), sentido: t.sentido, situacao: t.situacao, provedor_categoria: t.provedor_categoria, parcela_numero: t.parcela_numero, parcela_total: t.parcela_total,
      fatura_id: t.fatura_externo ? fm.get(t.fatura_externo) ?? null : null, apagada_em: null };
    if (x) {
      usados.add(x.id);
      if (!x.categoria_manual) campos.categoria = t.categoria;
      if (!alvo.cartao_id) delete campos.fatura_id;
      const mud: Linha = {};
      for (const k of CAMPOS_TX) if (k in campos && String(campos[k] ?? "") !== String(k === "valor" ? (x[k] == null ? "" : dec(centavosDe(x[k]))) : x[k] ?? "")) mud[k] = campos[k];
      if (Object.keys(mud).length) { await b.atualizar("mf_transacoes", { id: x.id }, mud); n.transacoes_atualizadas++; }
    } else novas.push({ ...campos, ...alvo, origem: "sincronizada", categoria: t.categoria });
  }
  for (let i = 0; i < novas.length; i += 500) {
    const lote = novas.slice(i, i + 500);
    try { n.transacoes_novas += await b.inserirVarios("mf_transacoes", lote); }
    catch (e) {
      if (!(e instanceof ErroMf && e.codigo === "duplicado")) throw e;
      for (const r of lote) { try { await b.inserir("mf_transacoes", r); n.transacoes_novas++; } catch (e2) { if (!(e2 instanceof ErroMf && e2.codigo === "duplicado")) throw e2; } }
    }
  }
  /* pendentes que a instituição substituiu ou cancelou: somem da janela consultada → exclusão lógica (voltam se reaparecerem) */
  const daJanela = new Set(janela.map((t) => t.externo_id));
  for (const x of exist) {
    if (x.situacao === "pendente" && !x.apagada_em && x.data >= desde && !daJanela.has(x.externo_id) && !usados.has(x.id)) {
      await b.atualizar("mf_transacoes", { id: x.id }, { apagada_em: new Date().toISOString() }); n.transacoes_removidas++;
    }
  }
}
function centavosDe(v: unknown): number { const s = String(v ?? "0"); const m = /^(-?)(\d*)(?:\.(\d*))?$/.exec(s); if (!m) return 0; const d = (m[3] ?? "") + "00"; const c = parseInt(m[2] || "0", 10) * 100 + parseInt(d.slice(0, 2), 10); return m[1] ? -c : c; }
