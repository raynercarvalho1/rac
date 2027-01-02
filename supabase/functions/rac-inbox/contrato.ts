// RAC Inbox · I1: contrato da função "rac-inbox" (docs/inbox.md). Lógica pura (sem Deno, sem banco, sem rede), testada em tests/inbox_cofre_servico.test.mjs.
// A credencial (login + senha específica de app da Apple) só existe aqui como valor em memória durante UMA chamada; nunca é devolvida, registrada ou guardada fora do Vault.
// Toda falha vira um CÓDIGO FECHADO de ERROS: nunca texto do banco, do Worker ou do provedor (e nunca o valor recebido).

export const OPERACOES_CREDENCIAL = ["credencial_guardar", "credencial_remover", "credencial_estado"] as const;
export const VERSAO_FUNCAO = "rac-inbox@i4.15";   // carimbo do código publicado (vem na resposta de testar_canal); mudar a cada alteração publicável
export const OPERACOES_OAUTH = ["oauth_iniciar", "oauth_concluir"] as const;   // I4: conexão OAuth do Gmail/Outlook (oauth.ts); o token vai ao Vault, nunca ao navegador
export const OAUTH_CORPO_MAX = 6144;   // o código do provedor pode ter mais de 2 KiB (Microsoft)
export const OPERACOES_SAIDA = ["smtp_prova", "enviar_mensagem"] as const;   // SMTP (I3): as ÚNICAS operações que escrevem no mundo; só o dono, só com a ação explícita do navegador
export const OPERACOES_GESTAO = ["organizar_mensagem"] as const;   // I3.2: alteram a CAIXA (lida/não lida, arquivar, mover, Lixeira, Spam); só o dono, só com a ação explícita do navegador, uma mensagem por vez
export const OPERACOES_REGRAS = ["aplicar_regras", "criar_pasta"] as const;   // 123 (02/01/2027): aplicar agora as regras do dono numa conta (a rotina faz o mesmo a cada 2 min) e criar UMA pasta na conta
export const OPERACOES_RASCUNHO = ["salvar_rascunho"] as const;   // Lote 7: grava (ou substitui) UM rascunho na pasta Rascunhos da própria conta; só o dono, só com o clique em Salvar rascunho
export const ACOES_ORGANIZAR = ["marcar_lida", "marcar_nao_lida", "sinalizar", "remover_sinal", "arquivar", "excluir", "spam", "nao_spam", "mover"] as const;   // sinalizar/remover_sinal: estrela (Lote 4, 06/12/2026)
export type AcaoOrganizar = typeof ACOES_ORGANIZAR[number];
export const OPERACOES_LEITURA = ["testar_canal", "testar_conta", "listar_pastas", "estado_pasta", "sincronizar_pasta", "ler_mensagem", "baixar_anexo", "buscar_mensagens", "baixar_eml"] as const;   // "buscar_mensagens" (Evolução Lote 2): busca no provedor e grava só o CACHE de cabeçalhos dos achados; só LEITURA no provedor (nenhuma escrita na caixa existe aqui); "sincronizar_pasta" grava só o CACHE de cabeçalhos no banco

/* código → HTTP */
export const ERROS: Record<string, number> = {
  metodo: 405, muito_grande: 413, corpo_invalido: 400, operacao_invalida: 400, campos_inesperados: 400, campo_ausente: 400, id_invalido: 400,
  usuario_invalido: 400, senha_formato_invalido: 400, sem_login: 401, mfa_requerido: 403, sem_permissao: 403, conta_inexistente: 404,
  credencial_ausente: 409, credencial_invalida: 422, credencial_corrompida: 500, cofre_indisponivel: 503, worker_nao_configurado: 503,
  servico_indisponivel: 502, interno: 500,
  /* I2 (leitura e sincronização) */
  pasta_inexistente: 404, mensagem_inexistente: 404, parte_inexistente: 404, anexo_grande_demais: 413, uidvalidity_mudou: 409, sincronizacao_em_andamento: 409,
  canal_recusado: 502, banco_indisponivel: 503,
  /* I3 (envio): falha confirmada = 4xx/422; resultado incerto = 202 (a mensagem PODE ter sido aceita: nunca se repete sozinho) */
  envio_recusado: 422, destinatario_recusado: 422, remetente_recusado: 422, smtp_autenticacao_recusada: 422, smtp_indisponivel: 502, envio_incerto: 202, envio_em_andamento: 409,
  /* I3.2 (gerenciamento): falha confirmada = 4xx; "acao_incerta" = 202 (a caixa PODE ter mudado: nunca se repete sozinho e se consulta o estado antes de decidir) */
  acao_invalida: 400, destino_invalido: 422, destino_ausente: 422, acao_indisponivel: 422, identidade_divergente: 409, acao_recusada: 422, acao_nao_aplicada: 422, acao_incerta: 202, acao_parcial: 409, acao_em_andamento: 409,
  pasta_somente_leitura: 422, confirmacao_ausente: 502,
  /* I4 (OAuth) */ oauth_nao_configurado: 503, oauth_estado_invalido: 409, oauth_recusado: 422, oauth_conta_divergente: 409, oauth_indisponivel: 502, provedor_invalido: 422, provedor_sem_leitura: 422, provedor_sem_operacao: 422, limite: 429,
  /* Lote 5 (anexos no envio) */ anexo_invalido: 400, anexos_demais: 400, anexos_grandes_demais: 413, anexos_indisponiveis: 422,
  /* Lote 7 (rascunhos) */ rascunho_recusado: 422, rascunho_incerto: 202, rascunhos_indisponiveis: 422,
  /* Evolução Lote 2 (busca) */ termo_invalido: 400,
  /* Evolução Lote 4 (EML original e assinatura em HTML) */ eml_grande_demais: 413, html_invalido: 400,
  /* Regras e pastas (123) */ nome_pasta_invalido: 400, pasta_recusada: 422, criar_pasta_indisponivel: 422,
  registro_envio_indisponivel: 503, origem_invalida: 400, destinatario_invalido: 400, destinatarios_demais: 400, assunto_invalido: 400, texto_grande_demais: 413, mensagem_grande_demais: 413, modo_invalido: 400,
};

const RE_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const RE_USUARIO = /^[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9.-]{1,185}\.[A-Za-z]{2,24}$/;   // o mesmo formato que o Worker aceita
const RE_SENHA_APP = /^[a-z]{4}-[a-z]{4}-[a-z]{4}-[a-z]{4}$/;
const RE_PARTE = /^[1-9]\d{0,2}(?:\.[1-9]\d{0,2}){0,5}$/;   // caminho IMAP da parte MIME ("2", "1.2")
export const UID_MAX = 4294967295;
export const BUSCA_TERMO = { min: 2, max: 100 } as const, BUSCA_MAX = 20;   // Evolução Lote 2: o termo da busca no provedor e quantos achados por conta
const RE_STATE_OAUTH = /^[A-Za-z0-9_-]{43}$/, RE_CODIGO_OAUTH = /^[\x21-\x7e]{10,4096}$/;
const uidOk = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v >= 1 && v <= UID_MAX;                          // SÓ a senha específica de app da Apple (xxxx-xxxx-xxxx-xxxx); a senha principal nunca bate

export type Pedido =
  | { operacao: "credencial_guardar"; conta_id: string; usuario: string; senha_app: string }
  | { operacao: "oauth_iniciar"; conta_id: string }
  | { operacao: "oauth_concluir"; state: string; code: string }
  | { operacao: "testar_canal" }   // prova o canal com o Worker: sem conta, sem Vault, sem credencial
  | { operacao: "credencial_remover" | "credencial_estado" | "testar_conta" | "listar_pastas"; conta_id: string }
  | { operacao: "aplicar_regras"; conta_id: string }
  | { operacao: "criar_pasta"; conta_id: string; nome: string }
  | { operacao: "estado_pasta" | "sincronizar_pasta"; conta_id: string; pasta_id: string }
  | { operacao: "ler_mensagem"; conta_id: string; pasta_id: string; uid: number }
  | { operacao: "buscar_mensagens"; conta_id: string; termo: string }
  | { operacao: "baixar_anexo"; conta_id: string; pasta_id: string; uid: number; parte: string }
  | { operacao: "baixar_eml"; conta_id: string; pasta_id: string; uid: number }   // Evolução Lote 4: a mensagem ORIGINAL (RFC 822) como arquivo .eml; só leitura no provedor; nada é guardado
  | { operacao: "organizar_mensagem"; conta_id: string; pasta_id: string; uid: number; acao: AcaoOrganizar; destino_pasta_id?: string }
  | { operacao: "smtp_prova"; conta_id: string; enviar_teste: boolean }
  | { operacao: "salvar_rascunho"; conta_id: string; rascunho_id: string; para: string[]; cc: string[]; cco: string[]; assunto: string; texto: string; substituir_pasta_id?: string; substituir_uid?: number }
  | { operacao: "enviar_mensagem"; conta_id: string; envio_id: string; modo: ModoEnvio; pasta_id?: string; uid?: number; para: string[]; cc: string[]; cco: string[]; assunto: string; texto: string; anexos?: Anexo[]; html?: string };
export interface Anexo { nome: string; tipo: string; base64: string }
export type ModoEnvio = "novo" | "responder" | "responder_todos" | "encaminhar";
export const MODOS_ENVIO: readonly string[] = ["novo", "responder", "responder_todos", "encaminhar"];
export const LIMITES_ENVIO = { destinatarios: 20, assunto: 300, texto: 100000 } as const;
/* anexos: o MAIOR limite entre os provedores (Lote 9, 06/12/2026): até 10 arquivos e 10 MB no total; o limite de cada provedor é conferido depois (LIMITES_ANEXOS_PROVEDOR) */
export const LIMITES_ANEXOS = { quantidade: 10, bytes: 10485760, nome: 200 } as const;
/* por provedor (decisão do dono, 06/12/2026): Gmail e Outlook 10 MB; o iCloud fica em 2,5 MB e 5 arquivos (o Worker roda no plano gratuito da Cloudflare, com pouca CPU por pedido) */
export const LIMITES_ANEXOS_PROVEDOR: Record<string, { quantidade: number; bytes: number }> = { icloud: { quantidade: 5, bytes: 2621440 }, gmail: { quantidade: 10, bytes: 10485760 }, outlook: { quantidade: 10, bytes: 10485760 } };
export function anexosForaDoLimite(provedor: string, anexos: Anexo[] | undefined): string | null {
  const l = LIMITES_ANEXOS_PROVEDOR[provedor] ?? LIMITES_ANEXOS_PROVEDOR.icloud, lista = anexos ?? [];
  if (lista.length > l.quantidade) return "anexos_demais";
  return lista.reduce((s, a) => s + bytesDoBase64(a.base64), 0) > l.bytes ? "anexos_grandes_demais" : null;
}
export const ENVIO_CORPO_MAX_CARACTERES = 14500000;   // o pedido de envio carrega o texto e os anexos em base64 (10 MB viram ~13,4 milhões de caracteres); o limite das demais operações continua 2 KiB

const CAMPOS: Record<string, string[]> = {
  credencial_guardar: ["conta_id", "usuario", "senha_app"], credencial_remover: ["conta_id"], credencial_estado: ["conta_id"],
  oauth_iniciar: ["conta_id"], oauth_concluir: ["state", "code"],
  testar_canal: [], testar_conta: ["conta_id"], listar_pastas: ["conta_id"], estado_pasta: ["conta_id", "pasta_id"],
  smtp_prova: ["conta_id", "enviar_teste"], enviar_mensagem: ["conta_id", "envio_id", "modo", "pasta_id", "uid", "para", "cc", "cco", "assunto", "texto", "anexos", "html"],
  organizar_mensagem: ["conta_id", "pasta_id", "uid", "acao", "destino_pasta_id"], aplicar_regras: ["conta_id"], criar_pasta: ["conta_id", "nome"],
  salvar_rascunho: ["conta_id", "rascunho_id", "para", "cc", "cco", "assunto", "texto", "substituir_pasta_id", "substituir_uid"],
  sincronizar_pasta: ["conta_id", "pasta_id"], ler_mensagem: ["conta_id", "pasta_id", "uid"], buscar_mensagens: ["conta_id", "termo"], baixar_anexo: ["conta_id", "pasta_id", "uid", "parte"], baixar_eml: ["conta_id", "pasta_id", "uid"],
};

/* caractere de controle (inclui quebra de linha, tabulação e DEL): feito por código, sem escape no fonte (o fonte é publicado por uma ferramenta que estraga escapes; ver tests/inbox_fonte_deploy) */
const temControle = (t: string): boolean => { for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); if (c < 32 || c === 127) return true; } return false; };

/* nome de pasta nova: o que os três provedores aceitam sem criar subpasta (sem barras), sem aspas, curingas do IMAP nem controles */
export const NOME_PASTA_MAX = 60;
export const nomePastaOk = (t: unknown): t is string => typeof t === "string" && t.length >= 1 && t.length <= NOME_PASTA_MAX && t === t.trim() && !temControle(t) && !["/", String.fromCharCode(92), String.fromCharCode(34), "%", "*"].some((x) => t.includes(x));

export function validarPedido(corpo: unknown): { ok: true; pedido: Pedido } | { ok: false; erro: string } {
  if (corpo === null || typeof corpo !== "object" || Array.isArray(corpo)) return { ok: false, erro: "corpo_invalido" };
  const c = corpo as Record<string, unknown>, op = c.operacao;
  if (typeof op !== "string" || !Object.prototype.hasOwnProperty.call(CAMPOS, op)) return { ok: false, erro: "operacao_invalida" };
  const permitidos = ["operacao", ...CAMPOS[op]];
  if (Object.keys(c).some((k) => !permitidos.includes(k))) return { ok: false, erro: "campos_inesperados" };
  if (op === "smtp_prova") {
    if (typeof c.conta_id !== "string" || !RE_UUID.test(c.conta_id)) return { ok: false, erro: "id_invalido" };
    if (c.enviar_teste !== undefined && typeof c.enviar_teste !== "boolean") return { ok: false, erro: "campo_ausente" };
    return { ok: true, pedido: { operacao: "smtp_prova", conta_id: c.conta_id, enviar_teste: c.enviar_teste === true } };
  }
  if (op === "oauth_concluir") {
    if (typeof c.state !== "string" || !RE_STATE_OAUTH.test(c.state) || typeof c.code !== "string" || !RE_CODIGO_OAUTH.test(c.code)) return { ok: false, erro: "campo_ausente" };
    return { ok: true, pedido: { operacao: "oauth_concluir", state: c.state, code: c.code } };
  }
  if (op === "enviar_mensagem") return validarEnvio(c);
  if (op === "salvar_rascunho") return validarRascunho(c);
  if (op === "organizar_mensagem") return validarOrganizar(c);
  for (const k of CAMPOS[op]) if (c[k] === undefined) return { ok: false, erro: "campo_ausente" };
  for (const k of CAMPOS[op]) if ((k === "conta_id" || k === "pasta_id") && (typeof c[k] !== "string" || !RE_UUID.test(c[k] as string))) return { ok: false, erro: "id_invalido" };
  if ((op === "ler_mensagem" || op === "baixar_anexo" || op === "baixar_eml") && !uidOk(c.uid)) return { ok: false, erro: "id_invalido" };
  if (op === "buscar_mensagens") { const t = typeof c.termo === "string" ? c.termo.trim() : ""; if (t.length < BUSCA_TERMO.min || t.length > BUSCA_TERMO.max || temControle(t)) return { ok: false, erro: "termo_invalido" }; return { ok: true, pedido: { operacao: "buscar_mensagens", conta_id: c.conta_id as string, termo: t } }; }
  if (op === "criar_pasta" && !nomePastaOk(c.nome)) return { ok: false, erro: "nome_pasta_invalido" };
  if (op === "baixar_anexo" && (typeof c.parte !== "string" || !RE_PARTE.test(c.parte))) return { ok: false, erro: "id_invalido" };
  if (op === "credencial_guardar") {
    if (typeof c.usuario !== "string" || (c.usuario as string).length > 254 || !RE_USUARIO.test(c.usuario as string)) return { ok: false, erro: "usuario_invalido" };
    if (typeof c.senha_app !== "string" || !RE_SENHA_APP.test(c.senha_app as string)) return { ok: false, erro: "senha_formato_invalido" };
  }
  const p: Record<string, unknown> = { operacao: op };
  for (const k of CAMPOS[op]) p[k] = c[k];
  return { ok: true, pedido: p as Pedido };
}

/* a 2ª etapa (MFA): quem tem fator verificado só opera com a sessão em aal2 (o mesmo critério do banco, rac_aal_ok) */
export function aalOk(fatores: Array<{ status?: string }> | null | undefined, aal: string | null | undefined): boolean {
  const comFator = (fatores ?? []).some((f) => f?.status === "verified");
  return !comFator || aal === "aal2";
}

/* o que se guarda no Vault: um JSON curto com o login e a senha de app */
export const empacotar = (usuario: string, senha: string): string => JSON.stringify({ u: usuario, s: senha });
export function desempacotar(bruto: string): { usuario: string; senha: string } | null {
  try {
    const j = JSON.parse(bruto);
    if (j && typeof j.u === "string" && typeof j.s === "string" && RE_USUARIO.test(j.u) && RE_SENHA_APP.test(j.s)) return { usuario: j.u, senha: j.s };
  } catch (_) { /* corrompido */ }
  return null;
}

/* erro do banco (código do Postgres) → código fechado; nunca a mensagem */
export function erroDoCofre(codigoPg: string | undefined): string {
  switch (codigoPg) {
    case "P0002": return "conta_inexistente";
    case "42501": return "sem_permissao";
    case "22023": return "campo_ausente";
    case "54000": return "limite";
    default: return "cofre_indisponivel";
  }
}

/* Evolução Lote 4 · a versão em HTML da mensagem (o texto escapado + a assinatura formatada, montados no site). É sempre acompanhada do texto (multipart/alternative) e nunca
   leva script, moldura, formulário, objeto, metadado, evento "on…" nem URL "javascript:"/"vbscript:"; até 200 mil caracteres */
export const HTML_ENVIO_MAX = 200000;
export function htmlEnvioOk(v: unknown): v is string {
  if (typeof v !== "string" || !v.trim() || v.length > HTML_ENVIO_MAX) return false;
  return !/<[\s/]*(script|iframe|frame|frameset|object|embed|form|input|button|textarea|select|meta|link|base|style|svg|math)\b/i.test(v) && !/[\s"'/]on[a-z]+[\s]*=/i.test(v) && !/(javascript|vbscript|livescript)[\s]*:/i.test(v) && !/expression[\s]*\(/i.test(v);
}
const RE_END_ENVIO = /^[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9.-]{1,185}\.[A-Za-z]{2,24}$/;
/* o pedido de envio: esquema FECHADO. Endereços em minúsculas, sem duplicidade (a ordem de precedência é Para, Cc, Cco). O texto é só texto: nenhum HTML é montado nem aceito como tal. */
function validarEnvio(c: Record<string, unknown>): { ok: true; pedido: Pedido } | { ok: false; erro: string } {
  for (const k of ["conta_id", "envio_id"]) if (typeof c[k] !== "string" || !RE_UUID.test(c[k] as string)) return { ok: false, erro: "id_invalido" };
  if (typeof c.modo !== "string" || !MODOS_ENVIO.includes(c.modo)) return { ok: false, erro: "modo_invalido" };
  const resp = c.modo !== "novo";
  if (resp) { if (typeof c.pasta_id !== "string" || !RE_UUID.test(c.pasta_id) || !uidOk(c.uid)) return { ok: false, erro: "origem_invalida" }; }
  else if (c.pasta_id !== undefined || c.uid !== undefined) return { ok: false, erro: "origem_invalida" };
  if (!Array.isArray(c.para) || c.para.length > LIMITES_ENVIO.destinatarios) return { ok: false, erro: c.para === undefined ? "campo_ausente" : "destinatarios_demais" };
  const d = destinatariosETexto(c, true);
  if (!d.ok) return d;
  const { p2, c2, o2 } = d;
  const pedido: Record<string, unknown> = { operacao: "enviar_mensagem", conta_id: c.conta_id, envio_id: c.envio_id, modo: c.modo, para: p2, cc: c2, cco: o2, assunto: c.assunto, texto: c.texto };
  if (resp) { pedido.pasta_id = c.pasta_id; pedido.uid = c.uid; }
  if (c.anexos !== undefined) { const a = validarAnexos(c.anexos); if (!a.ok) return a; if (a.anexos.length) pedido.anexos = a.anexos; }
  if (c.html !== undefined) { if (!htmlEnvioOk(c.html)) return { ok: false, erro: "html_invalido" }; pedido.html = c.html; }
  return { ok: true, pedido: pedido as Pedido };
}

/* Para, Cc e Cco (minúsculas, sem duplicidade; precedência Para, Cc, Cco), assunto e texto: a MESMA regra do envio e do rascunho (no rascunho o Para pode ficar vazio) */
function destinatariosETexto(c: Record<string, unknown>, paraObrigatorio: boolean): { ok: true; p2: string[]; c2: string[]; o2: string[] } | { ok: false; erro: string } {
  const lista = (v: unknown, obrigatoria: boolean): string[] | null => {
    if (v === undefined) return obrigatoria ? null : [];
    if (!Array.isArray(v) || v.length > LIMITES_ENVIO.destinatarios) return null;
    const r: string[] = [];
    for (const e of v) { if (typeof e !== "string" || e.length > 254 || !RE_END_ENVIO.test(e)) return null; r.push(e.toLowerCase()); }
    return r;
  };
  const para = lista(c.para, paraObrigatorio), cc = lista(c.cc, false), cco = lista(c.cco, false);
  if (!para || !cc || !cco) return { ok: false, erro: "destinatario_invalido" };
  const vistos: Record<string, boolean> = {}, unico = (l: string[]) => l.filter((e) => (vistos[e] ? false : (vistos[e] = true)));
  const p2 = unico(para), c2 = unico(cc), o2 = unico(cco);
  if (paraObrigatorio && p2.length === 0) return { ok: false, erro: "destinatario_invalido" };
  if (p2.length + c2.length + o2.length > LIMITES_ENVIO.destinatarios) return { ok: false, erro: "destinatarios_demais" };
  if (typeof c.assunto !== "string" || c.assunto.length > LIMITES_ENVIO.assunto || temControle(c.assunto)) return { ok: false, erro: "assunto_invalido" };
  if (typeof c.texto !== "string") return { ok: false, erro: "campo_ausente" };
  if (c.texto.length > LIMITES_ENVIO.texto) return { ok: false, erro: "texto_grande_demais" };
  return { ok: true, p2, c2, o2 };
}

/* Lote 7: o pedido de rascunho, esquema FECHADO. Sem anexos (ficam só no envio). Substituir = o rascunho anterior (pasta Rascunhos + UID do cache), que vai para a Lixeira depois que o novo foi salvo */
function validarRascunho(c: Record<string, unknown>): { ok: true; pedido: Pedido } | { ok: false; erro: string } {
  for (const k of ["conta_id", "rascunho_id"]) if (typeof c[k] !== "string" || !RE_UUID.test(c[k] as string)) return { ok: false, erro: "id_invalido" };
  const temPasta = c.substituir_pasta_id !== undefined, temUid = c.substituir_uid !== undefined;
  if (temPasta !== temUid || (temPasta && (typeof c.substituir_pasta_id !== "string" || !RE_UUID.test(c.substituir_pasta_id) || !uidOk(c.substituir_uid)))) return { ok: false, erro: "origem_invalida" };
  if (c.para !== undefined && (!Array.isArray(c.para) || c.para.length > LIMITES_ENVIO.destinatarios)) return { ok: false, erro: "destinatarios_demais" };
  const d = destinatariosETexto(c, false);
  if (!d.ok) return d;
  const pedido: Record<string, unknown> = { operacao: "salvar_rascunho", conta_id: c.conta_id, rascunho_id: c.rascunho_id, para: d.p2, cc: d.c2, cco: d.o2, assunto: c.assunto, texto: c.texto };
  if (temPasta) { pedido.substituir_pasta_id = c.substituir_pasta_id; pedido.substituir_uid = c.substituir_uid; }
  return { ok: true, pedido: pedido as Pedido };
}

/* I3.2: o pedido de gerenciamento, esquema FECHADO: uma ação da lista, uma mensagem (pasta + UID) e, só em "mover", a pasta de destino (UUID do banco; o NOME da pasta nunca vem do navegador) */
function validarOrganizar(c: Record<string, unknown>): { ok: true; pedido: Pedido } | { ok: false; erro: string } {
  for (const k of ["conta_id", "pasta_id"]) if (typeof c[k] !== "string" || !RE_UUID.test(c[k] as string)) return { ok: false, erro: "id_invalido" };
  if (!uidOk(c.uid)) return { ok: false, erro: "id_invalido" };
  if (typeof c.acao !== "string" || !(ACOES_ORGANIZAR as readonly string[]).includes(c.acao)) return { ok: false, erro: "acao_invalida" };
  if (c.acao === "mover") { if (typeof c.destino_pasta_id !== "string" || !RE_UUID.test(c.destino_pasta_id)) return { ok: false, erro: "destino_invalido" }; }
  else if (c.destino_pasta_id !== undefined) return { ok: false, erro: "campos_inesperados" };   // o destino das ações especiais é o que o servidor identificou, nunca o que o navegador disser
  const p: Record<string, unknown> = { operacao: "organizar_mensagem", conta_id: c.conta_id, pasta_id: c.pasta_id, uid: c.uid, acao: c.acao };
  if (c.acao === "mover") p.destino_pasta_id = c.destino_pasta_id;
  return { ok: true, pedido: p as Pedido };
}

/* anexos do envio: esquema FECHADO. Nome sem caractere de controle e sem barra (só o nome do arquivo), tipo MIME simples, base64 válido; quantidade e soma dos tamanhos REAIS (decodificados) limitadas */
const RE_TIPO_ANEXO = /^[a-z0-9][a-z0-9.+-]{0,60}[/][a-z0-9][a-z0-9.+-]{0,80}$/, RE_B64_ANEXO = /^[A-Za-z0-9+/]*={0,2}$/;
export const bytesDoBase64 = (b: string): number => Math.floor((b.length * 3) / 4) - (b.endsWith("==") ? 2 : b.endsWith("=") ? 1 : 0);
export function validarAnexos(v: unknown): { ok: true; anexos: Anexo[] } | { ok: false; erro: string } {
  if (!Array.isArray(v)) return { ok: false, erro: "anexo_invalido" };
  if (v.length > LIMITES_ANEXOS.quantidade) return { ok: false, erro: "anexos_demais" };
  const saida: Anexo[] = []; let total = 0;
  for (const a of v) {
    const o = a && typeof a === "object" && !Array.isArray(a) ? (a as Record<string, unknown>) : null;
    if (!o || Object.keys(o).some((k) => k !== "nome" && k !== "tipo" && k !== "base64")) return { ok: false, erro: "anexo_invalido" };
    const nome = typeof o.nome === "string" ? o.nome.trim() : "", tipo = typeof o.tipo === "string" ? o.tipo.toLowerCase() : "", b = typeof o.base64 === "string" ? o.base64 : "";
    if (!nome || nome.length > LIMITES_ANEXOS.nome || temControle(nome) || /[\\/]/.test(nome) || !RE_TIPO_ANEXO.test(tipo)) return { ok: false, erro: "anexo_invalido" };
    if (!b || b.length % 4 !== 0 || !RE_B64_ANEXO.test(b)) return { ok: false, erro: "anexo_invalido" };
    total += bytesDoBase64(b);
    if (total > LIMITES_ANEXOS.bytes) return { ok: false, erro: "anexos_grandes_demais" };
    saida.push({ nome, tipo, base64: b });
  }
  return { ok: true, anexos: saida };
}
