// RAC Inbox · sincronização automática e aviso de e-mail novo (docs/inbox.md, "Automático"). Lógica PURA e testada (tests/inbox_automatico.test.mjs): o cofre, o Worker, o banco, o Web Push e o relógio entram como
// dependências, então os testes provam com versões de mentira: nada depende de navegador aberto, só uma sincronização por conta ao mesmo tempo, falha de uma conta não derruba as outras, recuperação na rodada seguinte,
// credencial recusada vira estado (e a conta sai da rotina), a primeira leitura nunca avisa, nada é avisado duas vezes, a prévia do aviso nunca é guardada e a credencial nunca sai.
// A rotina é chamada pelo pg_cron (supabase/propostas/055_inbox_agendamento.sql) a cada 10 min com a senha da rotina; o Worker continua SÓ LEITURA (EXAMINE/FETCH BODY.PEEK): nada muda na caixa original.
import { desempacotar } from "./contrato.ts";
import { AUTENTICACAO_RECUSADA, CANAL_RECUSADO, REPASSA, detalheDe, type Banco, type Cofre, type ResultadoOauth, type Worker } from "./servico.ts";
import { sincronizarPasta } from "./sync.ts";
import type { Entrega, Msg } from "./push.ts";
import { aplicarRegras, planejar, type BancoRegras, type Plano } from "./regras.ts";

/* o que o aviso precisa de uma mensagem, do cache já gravado pela sincronização (só a prévia é lida no provedor, ver lerPrevias); o id é o da linha em inbox_mensagens_ref */
export interface Pendente { id: string; pasta_id: string; assunto: string | null; nome: string | null; endereco: string | null; uid?: number | null }   // uid: para ler a prévia (ler_mensagem)
export interface ContaAuto { conta: string; dono: string; provedor: string; apelido: string; notificar: boolean; pasta_id: string; falhas: number; ultima_tentativa_em: string | null; endereco?: string }
export interface BancoRotina {
  contasAutomaticas(): Promise<ContaAuto[]>;
  pendentes(dono: string, conta: string): Promise<Pendente[]>;                       // mensagens não lidas ainda não tratadas pelo aviso, da mais nova para a mais antiga (as lidas e as antigas já saem marcadas)
  marcarNotificadas(dono: string, conta: string, ids: string[]): Promise<void>;
  naoLidasEntrada(dono: string): Promise<number>;
  rotinaAutorizada(segredo: string): Promise<boolean>;
  /* Lote 10 (migration 082): a assinatura de aviso instantâneo de cada conta Gmail/Outlook; opcionais (sem elas, nada de aviso instantâneo: só a rotina de 2 min) */
  assinatura?(dono: string, conta: string): Promise<Assinatura | null>;
  salvarAssinatura?(dono: string, conta: string, a: { provedor: string; endereco: string; externo_id: string | null; segredo_hash: string | null; expira_em: string }): Promise<void>;
  falhaAssinatura?(dono: string, conta: string, a: { provedor: string; endereco: string; erro: string }): Promise<void>;
}
export interface Assinatura { externo_id: string | null; expira_em: string | null; renovada_em: string | null; renovar: boolean; tentativa_em: string | null; erro: string | null }
/* Lote 10: o aviso instantâneo. url = o endereço da função rac-inbox-aviso; topicoGmail = o tópico do Pub/Sub (sem ele, o Gmail fica só com a rotina de 2 min) */
export interface AvisoInstantaneo { url: string; topicoGmail: string | null }
export const AVISO_RENOVAR_MS = 20 * 3600_000, AVISO_FOLGA_MS = 12 * 3600_000, AVISO_ESPERA_ERRO_MS = 3600_000, AVISO_OUTLOOK_MIN = 2880;   // renova ~1 vez por dia; Outlook vale 2 dias
/* renovar agora? (pedida pelo aviso de ciclo de vida, nunca feita, vencendo em menos de 12 h ou renovada há mais de 20 h); depois de um erro, espera 1 h */
export function precisaRenovar(a: Assinatura | null, agora: number): boolean {
  if (!a) return true;
  const t = (v: string | null) => (v ? Date.parse(v) : NaN);
  if (a.erro && agora - t(a.tentativa_em) < AVISO_ESPERA_ERRO_MS) return false;
  if (a.renovar) return true;
  const exp = t(a.expira_em), ren = t(a.renovada_em);
  return !(exp - agora >= AVISO_FOLGA_MS) || !(agora - ren < AVISO_RENOVAR_MS);
}
const novoSegredoAviso = (): string => { const b = crypto.getRandomValues(new Uint8Array(32)); let s = ""; for (const x of b) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const hashAviso = async (s: string): Promise<string> => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))).map((x) => x.toString(16).padStart(2, "0")).join("");
/* ligado(dono): a Central de Notificações (096) permite o aviso de e-mail (push ou sino)? desligado = trata sem avisar, como notificar=false */
export interface Aviso { enviar(dono: string, msg: Msg): Promise<Entrega>; ligado?(dono: string): Promise<boolean> }
export interface Resumo { contas: number; sincronizadas: number; sem_mudanca: number; novas: number; avisos: number; falhas: number; ignoradas: number; em_andamento: number; regras?: number }   // regras: mensagens tratadas pelas regras do dono (123)
/* TEMPO (tests/inbox_automatico.test.mjs confere estes números com a 055 e a documentação):
   ORCAMENTO_MS  = 45 s: depois disso não começa conta nova e a leitura por páginas para (o cursor só avança até onde leu);
   CHAMADA_MAX_MS = 40 s: limite de UMA chamada ao Worker (o Worker faz no máximo 25 s por sessão IMAP);
   PRAZO_DURO_MS = 90 s: nenhuma chamada ao Worker termina depois disso (cada chamada recebe min(40 s, o que resta) e é recusada com "prazo_esgotado" se restarem menos de CHAMADA_MIN_MS);
   REGRAS_ORCAMENTO_MS = 70 s: as regras do dono (123) rodam DEPOIS dos avisos de todas as contas e nenhuma ação nova começa passado esse tempo (o resto fica para a rodada seguinte);
   margem de 10 s para gravar no banco e responder = a rodada acaba em ≤ 100 s, abaixo do timeout do pg_net (120 s) e do limite da função (150 s). */
export const ORCAMENTO_MS = 45_000, CHAMADA_MAX_MS = 40_000, CHAMADA_MIN_MS = 5_000, PRAZO_DURO_MS = 90_000, MARGEM_GRAVACAO_MS = 10_000, INTERVALO_MIN = 10, REGRAS_ORCAMENTO_MS = 70_000;

/* depois de falhas seguidas a conta espera mais (10 min por rodada vira 20, 40, 80 e no máximo 120); uma rodada que dá certo zera a contagem. Autenticação recusada não entra: a conta sai da rotina. */
export const esperaMin = (falhas: number): number => (falhas < 3 ? 0 : Math.min(INTERVALO_MIN * 2 ** (falhas - 2), 120));

/* código fechado a partir do que o Worker respondeu (a mesma tabela da sincronização manual) */
export function codigoDoErro(erro: string): string {
  if (AUTENTICACAO_RECUSADA.includes(erro)) return "credencial_invalida";
  if (REPASSA.includes(erro)) return erro;
  if (CANAL_RECUSADO.includes(erro)) return "canal_recusado";
  return "servico_indisponivel";
}

/* ---- o aviso (decisões do dono: 15/11/2026 assunto e remetente; 07/12/2026 layout do Spark ou melhor, com PRÉVIA do texto) ----
   Título = remetente (uma linha na tela bloqueada, cabe inteiro). Texto = assunto inteiro na 1ª linha + prévia (começo do texto) embaixo. Sem a conta.
   A prévia é lida no provedor SÓ na hora de avisar (ler_mensagem, a mesma leitura da abertura: Gmail/Outlook só leem, IMAP usa BODY.PEEK e não marca como lida),
   vai só na notificação e é descartada: nunca entra no banco nem no registro. Sem tempo ou com falha, o aviso sai sem prévia (nunca atrasa nem deixa de sair).
   Uma notificação por mensagem, até MAX_INDIVIDUAIS; passando disso, as 3 mais novas vão individuais e UMA notificação-resumo cobre as demais.
   Cada notificação individual leva o assunto e o remetente DA MESMA mensagem (montados de uma só linha do cache) e abre essa mensagem: o destino é o id estável da linha. */
export const MAX_INDIVIDUAIS = 4, INDIVIDUAIS_NO_LOTE = 3, TITULO_MAX = 100, ASSUNTO_MAX = 100, PREVIA_MAX = 180, CORPO_MAX = ASSUNTO_MAX + 1 + PREVIA_MAX, PREVIA_MS = 8_000;
/* sem controles, sem caracteres de direção (a tela de bloqueio não pode ser enganada por texto invertido), espaços normalizados */
/* controles e caracteres invisíveis (inclui U+2028, U+2029 e U+FEFF) saem do texto do aviso; a classe é montada por código (faixas em decimal), sem escape no fonte */
const INVISIVEIS = new RegExp("[" + [[0, 31], [127, 159], [8203, 8207], [8232, 8238], [8288, 8303], [65279, 65279]].map((f) => String.fromCharCode(f[0]) + "-" + String.fromCharCode(f[1])).join("") + "]+", "g");
const limpa = (s: string | null | undefined): string => (s ?? "").replace(INVISIVEIS, " ").replace(/\s+/g, " ").trim();
const cortar = (s: string, max: number): string => { const l = [...s]; return l.length > max ? l.slice(0, max - 1).join("").trimEnd() + "…" : s; };   // por caractere (não parte um emoji ao meio)
/* título: o nome do remetente; sem nome (ou nome igual ao endereço), o endereço */
export function tituloDoAviso(nome: string | null, endereco: string | null): string {
  const n = limpa(nome), e = limpa(endereco);
  return cortar(n || e || "Remetente desconhecido", TITULO_MAX);
}
/* texto: assunto (ou "(Sem assunto)") e, se houver, a prévia na linha de baixo (a única quebra de linha é a nossa; a do texto vira espaço) */
export function corpoDoAviso(assunto: string | null, previa?: string | null): string {
  const a = cortar(limpa(assunto), ASSUNTO_MAX) || "(Sem assunto)", p = previaDoTexto(previa);
  return p ? a + "\n" + p : a;
}
/* prévia: começo do texto da mensagem, limpo e cortado; texto vazio = sem prévia */
export const previaDoTexto = (texto: string | null | undefined): string => cortar(limpa(typeof texto === "string" ? texto.slice(0, 4000) : ""), PREVIA_MAX);
export const destinoDaMensagem = (conta: string, p: { id: string; pasta_id: string }): string => "./#inbox/" + conta + "/" + p.pasta_id + "/" + p.id;
export function montarAviso(conta: string, p: Pendente, naoLidas: number, previa?: string | null): Msg {
  return { titulo: tituloDoAviso(p.nome, p.endereco), corpo: corpoDoAviso(p.assunto, previa), url: destinoDaMensagem(conta, p), tag: "inbox-msg-" + p.id, badge: Math.max(0, naoLidas), renotificar: true };
}
export function montarResumo(conta: string, novas: number, naoLidas: number): Msg {
  return { titulo: "RAC Inbox", corpo: novas === 1 ? "Mais 1 nova mensagem" : "Mais " + novas + " novas mensagens", url: "./#inbox", tag: "inbox-" + conta, badge: Math.max(0, naoLidas), renotificar: true };
}
/* as mensagens que ganham notificação própria (as demais vão no resumo) */
export const individuais = (lista: Pendente[]): Pendente[] => (lista.length <= MAX_INDIVIDUAIS ? lista : lista.slice(0, INDIVIDUAIS_NO_LOTE));
/* o que enviar: [aviso, ids que ele cobre]; do mais antigo ao mais novo, para o mais novo ficar por cima na tela de bloqueio */
export function planejarAvisos(conta: string, lista: Pendente[], naoLidas: number, previas?: Map<string, string>): Array<{ msg: Msg; ids: string[] }> {
  const ind = individuais(lista), resto = lista.slice(ind.length);
  const envios = ind.map((p) => ({ msg: montarAviso(conta, p, naoLidas, previas?.get(p.id)), ids: [p.id] }));
  if (resto.length) envios.push({ msg: montarResumo(conta, resto.length, naoLidas), ids: resto.map((p) => p.id) });
  return envios.reverse();
}

export async function rodarRotina(d: {
  banco: Banco & BancoRotina & Partial<BancoRegras>; cofre: Cofre; worker: Worker; aviso: Aviso | null;
  /* I4: o Worker de uma conta Gmail/Outlook (token de acesso pedido agora, só nesta rodada); ausente = essas contas respondem oauth_nao_configurado */
  workerDaConta?: (c: ContaAuto, bruto: string) => Promise<ResultadoOauth>;
  registrar: (e: { operacao: string; codigo: string; status: number; detalhe?: string }) => void; agora?: () => number; orcamentoMs?: number;
  avisoInstantaneo?: AvisoInstantaneo | null;
  previas?: boolean;   // 07/12/2026: lê a prévia do texto das notificações individuais (produção liga em index.ts)
}): Promise<Resumo> {
  const agora = d.agora ?? Date.now, inicio = agora(), limite = d.orcamentoMs ?? ORCAMENTO_MS, duro = inicio + PRAZO_DURO_MS;
  /* toda chamada ao Worker passa por aqui: recebe só o tempo que resta até o prazo duro; sem tempo, nem é feita */
  const comPrazo = (w: Worker): Worker => ({ async executar(op, ped, cred, o) {
    const resta = duro - agora();
    if (resta < CHAMADA_MIN_MS) return { ok: false, erro: "prazo_esgotado" };
    return await w.executar(op, ped, cred, { timeoutMs: Math.min(CHAMADA_MAX_MS, resta, o?.timeoutMs ?? CHAMADA_MAX_MS) });
  } });
  /* prévias das notificações individuais: uma leitura por mensagem, no máximo PREVIA_MS cada, só dentro do orçamento; falha ou demora = sem prévia (o texto nunca vai ao registro) */
  const lerPrevias = async (c: ContaAuto, wk: Worker, cred: { usuario: string; senha: string }, lista: Pendente[]): Promise<Map<string, string>> => {
    const mapa = new Map<string, string>(), nomes = new Map<string, { pasta: string; uidvalidity?: number } | null>();
    if (!d.previas) return mapa;
    for (const p of individuais(lista)) {
      if (agora() - inicio > limite || typeof p.uid !== "number") continue;
      try {
        if (!nomes.has(p.pasta_id)) {   // o nome da pasta no provedor e a "geração" dela (uidvalidity): a prévia nunca vem de outra mensagem
          const pa = await d.banco.pasta(c.dono, c.conta, p.pasta_id), est = pa ? await d.banco.estadoSync(c.dono, c.conta, p.pasta_id) : null;
          nomes.set(p.pasta_id, pa ? { pasta: pa.nome_externo, ...(typeof est?.uidvalidity === "number" ? { uidvalidity: est.uidvalidity } : {}) } : null);
        }
        const alvo = nomes.get(p.pasta_id); if (!alvo) continue;
        let timer: ReturnType<typeof setTimeout> | undefined;
        const espera = new Promise<null>((ok) => { timer = setTimeout(() => ok(null), PREVIA_MS); });
        const r = await Promise.race([wk.executar("ler_mensagem", { conta_id: c.conta, pasta: alvo.pasta, uid: p.uid, ...(alvo.uidvalidity !== undefined ? { uidvalidity_esperado: alvo.uidvalidity } : {}) }, cred, { timeoutMs: PREVIA_MS }), espera]).finally(() => clearTimeout(timer));
        const m = r && r.ok ? (r.dados?.mensagem as { texto?: unknown } | undefined) : undefined;
        const t = previaDoTexto(typeof m?.texto === "string" ? m.texto : "");
        if (t) mapa.set(p.id, t);
      } catch (_) { /* sem prévia: o aviso sai só com o assunto */ }
    }
    return mapa;
  };
  const worker = comPrazo(d.worker);
  const res: Resumo = { contas: 0, sincronizadas: 0, sem_mudanca: 0, novas: 0, avisos: 0, falhas: 0, ignoradas: 0, em_andamento: 0 };
  const reg = (codigo: string, detalhe?: string) => { try { d.registrar({ operacao: "rotina_sync", codigo, status: codigo === "ok" ? 200 : 502, ...(detalhe ? { detalhe } : {}) }); } catch (_) { /* o registro nunca derruba a rotina */ } };
  /* Lote 10: cria ou renova a assinatura de aviso instantâneo desta conta (Gmail: users.watch no Pub/Sub; Outlook: assinatura da Graph). Nunca derruba a rodada. */
  const manterAviso = async (c: ContaAuto, wk: Worker): Promise<void> => {
    const ai = d.avisoInstantaneo, b = d.banco, endereco = (c.endereco ?? "").toLowerCase();
    if (!ai || !b.assinatura || !b.salvarAssinatura || !b.falhaAssinatura || !endereco || agora() - inicio > limite) return;
    if (c.provedor === "gmail" && !ai.topicoGmail) return;
    try {
      const a = await b.assinatura(c.dono, c.conta);
      if (!precisaRenovar(a, agora())) return;
      const segredo = novoSegredoAviso();
      const r = await wk.executar("assinar_aviso", { conta_id: c.conta, topico: ai.topicoGmail, url: ai.url, externo_id: a?.externo_id ?? null, segredo, minutos: AVISO_OUTLOOK_MIN }, { usuario: "", senha: "" });
      const dd = r.ok ? r.dados : null, exp = typeof dd?.expira_em === "string" && Number.isFinite(Date.parse(dd.expira_em)) ? dd.expira_em : null;
      if (!r.ok || !exp) { const e = r.ok ? "resposta_invalida" : /^[a-z][a-z0-9_]{1,40}$/.test(r.erro) ? r.erro : "aviso_indisponivel"; await b.falhaAssinatura(c.dono, c.conta, { provedor: c.provedor, endereco, erro: e }); reg("aviso_assinatura_falhou", e); return; }
      const criada = dd!.criada === true, ext = typeof dd!.externo_id === "string" && /^[A-Za-z0-9_.-]{1,200}$/.test(dd!.externo_id) ? dd!.externo_id : null;
      await b.salvarAssinatura(c.dono, c.conta, { provedor: c.provedor, endereco, externo_id: c.provedor === "outlook" ? ext : null, segredo_hash: c.provedor === "outlook" && criada ? await hashAviso(segredo) : null, expira_em: exp });
    } catch (_) { reg("aviso_assinatura_falhou"); }
  };
  let contas: ContaAuto[] = [];
  const comRegras: Array<{ c: ContaAuto; wk: Worker; cred: { usuario: string; senha: string } }> = [];   // contas com mensagem para as regras tratarem: a credencial só sobrevive até o fim desta rodada
  try { contas = await d.banco.contasAutomaticas(); } catch (_) { reg("banco_indisponivel"); res.falhas++; return res; }
  res.contas = contas.length;
  for (const c of contas) {
    if (agora() - inicio > limite) { res.ignoradas++; continue; }   // o tempo da função acabou: as demais ficam para a próxima rodada
    const t = c.ultima_tentativa_em ? Date.parse(c.ultima_tentativa_em) : NaN;
    if (!Number.isNaN(t) && agora() - t < esperaMin(c.falhas) * 60_000) { res.ignoradas++; continue; }   // recuperação progressiva
    let travada = false;
    try {
      if (!(await d.banco.travar(c.conta))) { res.em_andamento++; continue; }   // já há uma sincronização desta conta (manual ou da rodada anterior)
      travada = true;
      let bruto: string | null = null;
      try { bruto = await d.cofre.ler(c.dono, c.conta); } catch (_) { res.falhas++; reg("cofre_indisponivel"); continue; }
      const ausente = bruto === null;
      let cred: { usuario: string; senha: string } | null = null, wk = worker;
      if (!ausente && (c.provedor === "gmail" || c.provedor === "outlook")) {   // Gmail/Outlook: o segredo é o refresh token; o token de acesso nasce agora e morre com o Worker (abrirWorkerOauth marca a credencial inválida se o provedor recusar)
        const o: ResultadoOauth = d.workerDaConta ? await d.workerDaConta(c, bruto as string) : { ok: false, erro: "oauth_nao_configurado" };
        bruto = null;
        if (!o.ok) {
          res.falhas++; reg(o.erro);
          if (o.erro === "servico_indisponivel") { try { await d.banco.falhaSync(c.dono, c.conta, c.pasta_id, "servico_indisponivel"); await d.banco.estadoConta(c.dono, c.conta, "atrasada", "servico_indisponivel"); } catch (_) { /* a próxima rodada tenta de novo */ } }
          continue;   // credencial_invalida: a conta já foi marcada e sai da rotina até o dono reconectar
        }
        wk = comPrazo(o.worker); cred = { usuario: "", senha: "" };
      } else { cred = bruto === null ? null : desempacotar(bruto); bruto = null; }
      if (!cred) { res.falhas++; reg(ausente ? "credencial_ausente" : "credencial_corrompida"); continue; }
      let r;
      try { r = await sincronizarPasta({ dono: c.dono, conta: c.conta, pastaId: c.pasta_id, worker: wk, banco: d.banco, credencial: cred, modo: "agenda", agora, prazo: inicio + limite }); }
      catch (e) { cred = null; res.falhas++; reg("servico_indisponivel", detalheDe(e)); try { await d.banco.falhaSync(c.dono, c.conta, c.pasta_id, "servico_indisponivel"); } catch (_) { /* a próxima rodada tenta de novo */ } continue; }
      let credDepois: { usuario: string; senha: string } | null = cred;   // a credencial só sobrevive à sincronização para ler a prévia e para as regras
      cred = null;
      if (!r.ok && r.erro === "prazo_esgotado") { res.ignoradas++; reg("prazo_esgotado"); continue; }   // o tempo da rodada acabou no meio: não é falha da conta; nada foi gravado e a próxima rodada refaz
      if (!r.ok) {
        const cod = codigoDoErro(r.erro);
        res.falhas++; reg(cod, /^[a-z][a-z0-9_]{1,40}$/.test(r.erro) ? r.erro : undefined);
        if (cod === "credencial_invalida") {   // login recusado: a credencial vira "inválida" e a conta sai da rotina até o dono substituir a senha
          try { await d.cofre.marcar(c.dono, c.conta, "invalida"); } catch (_) { /* o estado fica como está */ }
          try { await d.banco.estadoConta(c.dono, c.conta, "erro_autenticacao", "credencial_invalida"); } catch (_) { /* idem */ }
        } else {
          try { await d.banco.falhaSync(c.dono, c.conta, c.pasta_id, cod); await d.banco.estadoConta(c.dono, c.conta, "atrasada", cod); } catch (_) { /* idem */ }
        }
        continue;
      }
      try { await d.banco.estadoConta(c.dono, c.conta, "conectada", null); } catch (_) { /* idem */ }
      if (c.provedor === "gmail" || c.provedor === "outlook") await manterAviso(c, wk);   // Lote 10: melhor esforço, ~1 chamada por dia por conta
      const s = (r.dados.sincronizacao ?? {}) as { tipo?: string; novas?: number };
      if (s.tipo === "sem_mudanca") res.sem_mudanca++; else res.sincronizadas++;
      res.novas += typeof s.novas === "number" ? s.novas : 0;
      // ---- aviso (uma notificação por mensagem, ver planejarAvisos): só o que a rotina encontrou de novo e ainda não foi tratado ----
      /* 123 · as regras do dono: aqui só se decide quem não avisa; as ações ficam para depois dos avisos de todas as contas. Falha ao ler as regras nunca tira o aviso. */
      let planos: Plano[] = [];
      if (d.banco.regrasPendentes) { try { planos = (await d.banco.regrasPendentes(c.dono, c.conta)).map(planejar); } catch (_) { reg("regras_indisponiveis"); } }
      if (planos.length && credDepois) comRegras.push({ c, wk, cred: credDepois });
      const calados = new Set(planos.filter((p) => p.silenciosa).map((p) => p.m.id)), saem = new Set(planos.filter((p) => p.destino).map((p) => p.m.id));
      let lista = await d.banco.pendentes(c.dono, c.conta);
      lista = lista.filter((p) => !calados.has(p.id));   // continuam pendentes: feita a ação, ela fica lida ou sai da entrada; se a ação falhar, a próxima rodada avisa
      const credPrevia = d.previas ? credDepois : null; credDepois = null;
      if (lista.length === 0) continue;
      if (!c.notificar || !d.aviso || (d.aviso.ligado && !(await d.aviso.ligado(c.dono)))) { await d.banco.marcarNotificadas(c.dono, c.conta, lista.map((p) => p.id)); continue; }   // preferência desligada: trata sem avisar (ao ligar, não vem enxurrada)
      const naoLidas = Math.max(0, await d.banco.naoLidasEntrada(c.dono) - planos.filter((p) => !p.m.lida && (p.lida || p.destino)).length);   // as que a regra vai ler ou tirar da entrada não contam no selo
      const previas = credPrevia ? await lerPrevias(c, wk, credPrevia, lista) : undefined;
      for (const { msg, ids } of planejarAvisos(c.conta, lista, naoLidas, previas)) {
        if (ids.length === 1 && saem.has(ids[0])) msg.url = "./#inbox/" + c.conta;   // a regra vai tirá-la da entrada: o endereço da mensagem deixaria de existir
        let ent: Entrega;
        try { ent = await d.aviso.enviar(c.dono, msg); } catch (_) { reg("aviso_falhou"); continue; }   // não marca ESTAS mensagens: a próxima rodada tenta de novo (dentro de 24 h); as demais seguem
        if (ent.aparelhos === 0 || ent.enviados > 0) { await d.banco.marcarNotificadas(c.dono, c.conta, ids); if (ent.enviados > 0) res.avisos++; }
        else reg("aviso_falhou");   // havia aparelho e nenhum aceitou (ou faltam as chaves): ficam pendentes
      }
    } catch (_) {
      res.falhas++; reg("interno");
    } finally {
      if (travada) { try { await d.banco.destravar(c.conta); } catch (_) { /* some com a conexão */ } }
    }
  }
  for (let i = 0; i < comRegras.length; i++) {   // 123: as ações das regras, dividindo o tempo que resta entre as contas (uma fila grande não para as outras)
    const resta = inicio + REGRAS_ORCAMENTO_MS - agora(); if (resta <= 0) break;
    const { c, wk, cred } = comRegras[i];
    const x = await aplicarRegras({ dono: c.dono, conta: c.conta, credencial: cred, worker: wk, banco: d.banco, agora, prazo: agora() + resta / (comRegras.length - i), conferirPasta: c.provedor !== "icloud", pausa: 400, credencialRecusada: async () => {
      try { await d.cofre.marcar(c.dono, c.conta, "invalida"); } catch (_) { /* o estado fica como está */ }
      try { await d.banco.estadoConta(c.dono, c.conta, "erro_autenticacao", "credencial_invalida"); } catch (_) { /* idem */ }
    } });
    res.regras = (res.regras ?? 0) + x.tratadas;
    if (x.falhas) reg("regras_com_falha"); if (x.parou && x.parou !== "prazo" && x.parou !== "acao_em_andamento") reg("regras_paradas", x.parou);
  }
  comRegras.length = 0;
  reg("ok");
  return res;
}
