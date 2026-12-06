// RAC Inbox · Lote 7: a lógica PURA do rascunho (docs/inbox.md, "Rascunhos"). Sem Deno e sem rede própria: o Worker (ou o adaptador do Gmail/Outlook), o banco e o relógio entram como dependências
// (tests/inbox_rascunho_servico.test.mjs). Decisão do dono (06/12/2026): o rascunho fica na PRÓPRIA conta (pasta Rascunhos), para aparecer também no Spark, no Mail e no site do provedor; o RAC não guarda o texto.
// Regras:
//   - a pasta é a que o servidor identificou como Rascunhos (uso "rascunhos"); sem ela, nada é gravado ("destino_ausente");
//   - salvar de novo um rascunho = gravar o NOVO primeiro e só depois levar o ANTERIOR para a Lixeira (o mesmo "excluir" de organizar.ts): o texto nunca se perde; se a Lixeira falhar, sobra uma versão antiga;
//   - UMA tentativa: resposta incerta nunca é repetida (o texto continua aberto na tela e o dono confere a pasta Rascunhos);
//   - depois de salvo, a pasta Rascunhos é sincronizada (melhor esforço) e a resposta traz o UID do rascunho novo, para o próximo "Salvar" substituí-lo.
// A credencial só existe como argumento desta chamada; nada do texto é registrado.
import type { Banco, Worker } from "./servico.ts";
import type { Pedido } from "./contrato.ts";
import { sincronizarPasta } from "./sync.ts";
import { organizarPuro } from "./organizar.ts";

type Ras = Extract<Pedido, { operacao: "salvar_rascunho" }>;
export type ResultadoRascunho = { tipo: "sucesso"; corpo: Record<string, unknown> } | { tipo: "falha"; codigo: string; detalhe?: string };
export interface EntradaRascunho {
  p: Ras; dono: string; conta: string; credencial: { usuario: string; senha: string };
  worker: Worker; banco: Banco | null; agora: () => Date; marcarAtiva: () => Promise<void>; credencialRecusada: () => Promise<void>;
}
const CANAL_RECUSADO = ["assinatura_invalida", "chave_desconhecida", "timestamp_fora_da_janela", "cabecalhos_invalidos", "replay", "canal_nao_configurado", "registro_indisponivel"];
const AUTENTICACAO_RECUSADA = ["autenticacao_recusada", "autenticacao_falhou", "login_recusado", "credencial_recusada"];
const INCERTO = ["rascunho_incerto", "acao_incerta", "falha_interna", "falha_inesperada", "confirmacao_ausente"];
const RE_EXT = /^[A-Za-z0-9_=+-]{8,200}$/;
const isoSemMs = (d: Date) => d.toISOString().replace(/\.\d{3}Z$/, "Z");
const detalheDe = (e: unknown): string => { const m = e instanceof Error ? e.message : ""; return /^(canal_falhou|resposta_invalida|resposta_grande_demais|http_\d{3})$/.test(m) ? m : "servico_indisponivel"; };

export async function rascunhoPuro(a: EntradaRascunho): Promise<ResultadoRascunho> {
  const { p, dono, conta, credencial, worker, banco } = a;
  const falha = (codigo: string, detalhe?: string): ResultadoRascunho => ({ tipo: "falha", codigo, detalhe });
  if (!banco || !banco.contaEndereco || !banco.pastaPorUso || !banco.mensagemRef) return falha("banco_indisponivel");

  /* ---- 1. o que o BANCO sabe: o endereço da conta e a pasta Rascunhos que o servidor identificou ---- */
  let de: string | null, pasta: { id: string; nome_externo: string } | null;
  try { de = await banco.contaEndereco(dono, conta); pasta = await banco.pastaPorUso(dono, conta, "rascunhos"); } catch (_) { return falha("banco_indisponivel"); }
  if (!de) return falha("conta_inexistente");
  if (!pasta) return falha("destino_ausente");
  if (p.substituir_pasta_id !== undefined && p.substituir_pasta_id !== pasta.id) return falha("origem_invalida");   // só se substitui o que está na pasta Rascunhos
  de = de.toLowerCase();
  const messageId = "<" + p.rascunho_id + "@" + de.slice(de.lastIndexOf("@") + 1) + ">";

  /* ---- 2. gravar o rascunho NOVO: UMA tentativa ---- */
  let r;
  try { r = await worker.executar("salvar_rascunho", { conta_id: conta, pasta: pasta.nome_externo, de, para: p.para, cc: p.cc, cco: p.cco, assunto: p.assunto, texto: p.texto, message_id: messageId, data: isoSemMs(a.agora()) }, credencial); }
  catch (e) { return falha("rascunho_incerto", detalheDe(e)); }   // a chamada pode ter chegado: não se sabe se gravou
  if (!r.ok) {
    if (AUTENTICACAO_RECUSADA.includes(r.erro)) { await a.credencialRecusada(); return falha("credencial_invalida"); }
    if (r.erro === "operacao_divergente") return falha("rascunhos_indisponiveis", r.erro);   // Worker do iCloud anterior à p9.5: recusou ANTES de tocar na caixa
    if (CANAL_RECUSADO.includes(r.erro)) return falha("canal_recusado", r.erro);
    if (INCERTO.includes(r.erro)) return falha("rascunho_incerto", r.erro);
    return falha(r.erro === "mensagem_grande_demais" || r.erro === "texto_grande_demais" ? "texto_grande_demais" : "rascunho_recusado", r.erro);
  }
  if (r.dados.resultado !== "salvo") return falha("rascunho_incerto", "resposta_invalida");   // sem confirmação clara, nunca se diz "salvo"
  await a.marcarAtiva();
  const ext = typeof r.dados.ext === "string" && RE_EXT.test(r.dados.ext) ? r.dados.ext : null;
  const du = r.dados.destino as { uidvalidity?: unknown; uid?: unknown } | undefined;
  const uidImap = du && Number.isInteger(du.uid) && (du.uid as number) >= 1 ? (du.uid as number) : null;

  /* ---- 3. o ANTERIOR vai para a Lixeira (o mesmo "excluir" do gerenciamento; melhor esforço: o novo já está salvo) ---- */
  let anterior: "nenhum" | "na_lixeira" | "ficou" = "nenhum";
  if (p.substituir_uid !== undefined) {
    try {
      const o = await organizarPuro({ p: { operacao: "organizar_mensagem", conta_id: conta, pasta_id: pasta.id, uid: p.substituir_uid, acao: "excluir" }, dono, conta, credencial, worker, banco, marcarAtiva: async () => {}, credencialRecusada: a.credencialRecusada });
      anterior = o.tipo === "sucesso" ? "na_lixeira" : "ficou";
    } catch (_) { anterior = "ficou"; }
  }

  /* ---- 4. a pasta Rascunhos em dia e o UID do rascunho novo (para o próximo Salvar substituí-lo) ---- */
  let uid: number | null = null;
  try {
    if (await banco.travar(conta)) {
      try {
        const s = await sincronizarPasta({ dono, conta, pastaId: pasta.id, worker, banco, credencial });
        if (s.ok) {
          if (ext && banco.idsExternos) uid = (await banco.idsExternos(dono, conta, pasta.id, [ext])).get(ext) ?? null;
          else if (uidImap !== null && (await banco.mensagemRef(dono, conta, pasta.id, uidImap))) uid = uidImap;
          if (uid === null && banco.uidPorMessageId) uid = await banco.uidPorMessageId(dono, conta, pasta.id, messageId);
        }
      } finally { try { await banco.destravar(conta); } catch (_) { /* a conexão se fecha no fim */ } }
    }
  } catch (_) { /* melhor esforço: o rascunho já está salvo */ }
  return { tipo: "sucesso", corpo: { resultado: "salvo", pasta_id: pasta.id, uid, anterior } };
}
