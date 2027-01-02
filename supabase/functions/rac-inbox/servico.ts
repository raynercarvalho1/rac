// RAC Inbox: o serviço da função "rac-inbox" (docs/inbox.md). Puro e testado (tests/inbox_cofre_servico.test.mjs e tests/inbox_sync_servico.test.mjs): o cofre (Vault), o banco, o Worker e o registro entram como
// dependências, então os testes usam versões de mentira e provam: a credencial nunca sai em resposta, erro ou registro; conta sem credencial nunca chega ao Worker; falha do cofre
// interrompe a operação sem alternativa; só uma sincronização por conta ao mesmo tempo. SEM estado global: nada é guardado entre chamadas, e o segredo descriptografado vive só em variáveis locais de uma chamada.
import { aalOk as _aalOk, anexosForaDoLimite, BUSCA_MAX, desempacotar, empacotar, ERROS, erroDoCofre, validarPedido, VERSAO_FUNCAO } from "./contrato.ts";
import { envioPuro } from "./envio.ts";
import { organizarPuro } from "./organizar.ts";
import { rascunhoPuro } from "./rascunho.ts";
import { aplicarRegras, type BancoRegras } from "./regras.ts";
import { desempacotarOauth, empacotarOauth, hashDoEstado, identidade, novoPkce, renovarAcesso as _renovar, revogar, trocarCodigo, urlAutorizacao, type AmbienteOauth, type Http, type ProvedorOauth } from "./oauth.ts";
import { criarWorkerGmail, type BancoGmail } from "./gmail.ts";
import { criarWorkerOutlook } from "./outlook.ts";
import { filtrarAnexo, filtrarEml, filtrarLeitura, filtrarPastas, filtrarResumos, sincronizarPasta, type AplicacaoSync, type Resumo } from "./sync.ts";

export type EstadoCredencial = "ausente" | "ativa" | "invalida";
export interface Cofre {
  guardar(dono: string, conta: string, segredo: string): Promise<void>;
  ler(dono: string, conta: string): Promise<string | null>;
  remover(dono: string, conta: string): Promise<boolean>;
  estado(dono: string, conta: string): Promise<EstadoCredencial>;
  marcar(dono: string, conta: string, estado: "ativa" | "invalida"): Promise<void>;
  /* I4 · OAuth (migration 063): o state de uso único e o verificador PKCE ficam no schema privado; opcionais para os contextos antigos */
  oauthAbrir?(dono: string, conta: string, estadoHash: string, verificador: string): Promise<string>;
  oauthConsumir?(dono: string, estadoHash: string): Promise<{ conta_id: string; provedor: string; verificador: string } | null>;
}
export type ResultadoWorker = { ok: true; dados: Record<string, unknown> } | { ok: false; erro: string };
export interface Worker {
  executar(operacao: string, pedido: Record<string, unknown>, credencial: { usuario: string; senha: string } | null, opcoes?: { timeoutMs?: number }): Promise<ResultadoWorker>;   // opcoes.timeoutMs só ENCURTA o limite do canal (a rotina usa para respeitar o prazo)
}
/* o cache de cabeçalhos e o cursor (tabelas da 051/053); a implementação SQL é de repositorio.ts */
export interface PastaSalva { id: string; nome_externo: string; nome_exibicao: string; uso: string }
export interface Banco {
  pasta(dono: string, conta: string, pastaId: string): Promise<{ id: string; nome_externo: string } | null>;
  salvarPastas(dono: string, conta: string, pastas: Array<{ nome: string; nome_exibicao: string; uso: string; selecionavel: boolean }>): Promise<PastaSalva[]>;
  estadoSync(dono: string, conta: string, pastaId: string): Promise<{ uidvalidity: number | null; uidnext: number | null; reconciliada_em?: string | null } | null>;
  semMudanca?(dono: string, conta: string, pastaId: string, a: { uidvalidity: number; uidnext: number; total: number; duracao_ms: number | null }): Promise<void>;   // só a rotina (modo agenda)
  travar(conta: string): Promise<boolean>;
  destravar(conta: string): Promise<void>;
  aplicarSync(dono: string, conta: string, pastaId: string, a: AplicacaoSync): Promise<{ novas: number; atualizadas: number; removidas: number }>;
  falhaSync(dono: string, conta: string, pastaId: string, erro: string): Promise<void>;
  estadoConta(dono: string, conta: string, estado: "conectada" | "erro_autenticacao" | "atrasada", erro: string | null): Promise<void>;
  /* I3 · envio (migration 056). Opcionais para que os contextos antigos (rotina, testes de leitura) continuem válidos; sem elas o envio responde "registro_envio_indisponivel" */
  contaEndereco?(dono: string, conta: string): Promise<string | null>;
  /* I4 lote 2 (Gmail): uid sintético por pasta (BancoGmail, em gmail.ts); a mesma conexão do banco */
  pastaIdPorNome?: BancoGmail["pastaIdPorNome"]; idsExternos?: BancoGmail["idsExternos"]; maiorUid?: BancoGmail["maiorUid"]; idExterno?: BancoGmail["idExterno"];
  contaProvedor?(dono: string, conta: string): Promise<{ provedor: string; endereco: string } | null>;   // I4: o provedor da conta (icloud, gmail, outlook)
  driveUsa?(dono: string, endereco: string): Promise<boolean>;   // a cópia do backup no Google Drive está ligada nesta mesma conta (121)
  pastaPorUso?(dono: string, conta: string, uso: string): Promise<{ id: string; nome_externo: string } | null>;
  envioIniciar?(dono: string, conta: string, envioId: string, a: { message_id: string; modo: string; destinatarios: number }): Promise<{ novo: boolean; estado: "pendente" | "enviado" | "falha" | "incerto"; message_id: string } | null>;
  envioFinalizar?(dono: string, conta: string, envioId: string, estado: "enviado" | "falha" | "incerto", codigo: string | null): Promise<void>;
  /* I3.2 · gerenciamento (sem migration: usa as tabelas 051/053). Opcionais pelo mesmo motivo do envio: sem elas, "organizar_mensagem" responde "banco_indisponivel" */
  pastaDetalhe?(dono: string, conta: string, pastaId: string): Promise<{ id: string; nome_externo: string; uso: string } | null>;
  mensagemRef?(dono: string, conta: string, pastaId: string, uid: number): Promise<{ id: string; uid: number; uidvalidity: number | null; message_id: string | null; tamanho: number | null; lida: boolean } | null>;
  aplicarOrganizacao?(dono: string, conta: string, a: AplicacaoOrganizacao): Promise<void>;
  /* 123 · regras de e-mail (regras.ts) */ regrasPendentes?: BancoRegras["regrasPendentes"]; registrarRegras?: BancoRegras["registrarRegras"]; esquecerMensagem?: BancoRegras["esquecerMensagem"];
  uidPorMessageId?(dono: string, conta: string, pastaId: string, messageId: string): Promise<number | null>;
  guardarBusca?(dono: string, conta: string, pastaId: string, uidvalidity: number, mensagens: Resumo[]): Promise<string[]>;   /* Evolução Lote 2: achados da busca no provedor, em silêncio */   /* Lote 7: achar o rascunho recém-salvo no cache */
}
export type AplicacaoOrganizacao =
  | { tipo: "lida"; mensagemId: string; pastaId: string; lida: boolean }
  | { tipo: "sinal"; mensagemId: string; sinalizada: boolean }   /* estrela: não muda contagem de não lidas */
  | { tipo: "mover"; mensagemId: string; pastaId: string; destinoPastaId: string; destinoUidvalidity?: number; destinoUid?: number };
export interface Contexto {
  usuario: { id: string; mfaOk: boolean } | null;   // já autenticado pelo index.ts (JWT validado)
  cofre: Cofre;
  banco?: Banco | null;                             // cache e cursor; ausente = operações que dependem dele respondem "banco_indisponivel"
  oauth?: AmbienteOauth;                            // I4: client id/secret e redirect de cada provedor (Secrets da função); ausente = "oauth_nao_configurado"
  http?: Http;                                      // I4: a rede do OAuth (os testes passam uma de mentira)
  worker: Worker | null;                            // null se o canal assinado não está configurado (sem URL ou sem chave)
  agora?: () => Date;                               // relógio (só os testes trocam)
  esperaTrava?: number;                             // quanto o toque do dono espera a conta ficar livre (só os testes trocam)
  registrar: (e: { operacao: string; codigo: string; status: number; detalhe?: string }) => void;   // SÓ operação, código fechado, status e, se houver, o código FECHADO do Worker (nunca texto)
}
export type Resposta = { status: number; corpo: Record<string, unknown> };

/* códigos do Worker (lista fechada) e o que a função faz com cada um */
export const AUTENTICACAO_RECUSADA = ["autenticacao_recusada", "autenticacao_falhou", "login_recusado", "credencial_recusada"];
export const REPASSA = ["termo_invalido", "pasta_inexistente", "mensagem_inexistente", "parte_inexistente", "anexo_grande_demais", "eml_grande_demais", "uidvalidity_mudou"];   // informativos e seguros: o navegador sabe lidar
export const CANAL_RECUSADO = ["assinatura_invalida", "chave_desconhecida", "timestamp_fora_da_janela", "cabecalhos_invalidos", "replay", "canal_nao_configurado", "operacao_divergente"];
const UID_MAX = 4294967295, RE_COD = /^[a-z][a-z0-9_]{1,40}$/, RE_DETALHE = /^(?:[a-z][a-z0-9_]{1,40}|http_\d{3})$/, RE_VERSAO = /^[a-z0-9@._-]{1,60}$/;   // detalhe = código fechado do Worker ou "http_NNN"
const uidOk = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v >= 1 && v <= UID_MAX;
const inteiroOuNulo = (v: unknown): number | null => (typeof v === "number" && Number.isInteger(v) && v >= 0 ? v : null);

/* só copia o que conhece (esquema fechado): o que o Worker responder além disso nunca chega ao navegador */
export function filtrarResposta(operacao: string, dados: Record<string, unknown>): Record<string, unknown> | null {
  if (operacao === "estado_pasta") {
    const ex = dados.exame as Record<string, unknown> | undefined;
    if (!ex || !uidOk(ex.uidvalidity) || !uidOk(ex.uidnext)) return null;
    return { exame: { uidvalidity: ex.uidvalidity, uidnext: ex.uidnext }, mensagens_na_pasta: inteiroOuNulo(dados.mensagens_na_pasta), duracao_ms: inteiroOuNulo(dados.duracao_ms) };
  }
  if (operacao === "ler_mensagem") return filtrarLeitura(dados);
  if (operacao === "baixar_anexo") return filtrarAnexo(dados);
  if (operacao === "baixar_eml") return filtrarEml(dados);
  return {};   // testar_conta: só o "ok"
}

/* ---- I4: o Worker de uma conta Gmail/Outlook. Compartilhado por atender() e pela rotina automática (rotina.ts): o segredo (refresh token) é aberto, o token de ACESSO é pedido na hora
   e vive só neste Worker; a Microsoft devolve um refresh token novo a cada renovação e ele é regravado (melhor esforço). Refresh recusado marca a credencial inválida e a conta em erro de autenticação. ---- */
export type ResultadoOauth = { ok: true; worker: Worker } | { ok: false; erro: "credencial_corrompida" | "banco_indisponivel" | "oauth_nao_configurado" | "credencial_invalida" | "servico_indisponivel" };
export async function abrirWorkerOauth(a: { cofre: Cofre; oauth?: AmbienteOauth; http?: Http; agora?: () => Date; banco: Banco | null; dono: string; conta: string; prov: ProvedorOauth; bruto: string }): Promise<ResultadoOauth> {
  const { cofre, banco, dono, conta, prov } = a;
  const o = desempacotarOauth(a.bruto);
  if (!o) return { ok: false, erro: "credencial_corrompida" };
  const cfg = a.oauth?.[prov], bg = banco?.pastaIdPorNome && banco.idsExternos && banco.maiorUid && banco.idExterno ? (banco as unknown as BancoGmail) : null;
  if (!cfg || !a.http || !bg) return { ok: false, erro: !bg ? "banco_indisponivel" : "oauth_nao_configurado" };
  const t = await _renovar(prov, cfg, o.refresh, a.http, (a.agora ?? (() => new Date()))().getTime());
  if (!t.ok) {
    if (t.erro === "autenticacao_recusada") {
      try { await cofre.marcar(dono, conta, "invalida"); } catch (_) { /* o estado fica como está */ }
      try { await banco!.estadoConta(dono, conta, "erro_autenticacao", "credencial_invalida"); } catch (_) { /* idem */ }
      return { ok: false, erro: "credencial_invalida" };
    }
    return { ok: false, erro: "servico_indisponivel" };
  }
  if (t.refreshNovo) { try { await cofre.guardar(dono, conta, empacotarOauth(t.refreshNovo)); } catch (_) { /* a Microsoft renova o refresh token a cada uso; se não gravar, o anterior segue valendo e a próxima operação tenta de novo */ } }
  const fabrica = prov === "outlook" ? criarWorkerOutlook : criarWorkerGmail;
  return { ok: true, worker: fabrica({ acesso: t.acesso, http: a.http, banco: bg, dono, conta, agora: a.agora ? () => a.agora!().getTime() : undefined }) };
}

/* interruptor por provedor: false → enviar e gerenciar respondem "provedor_sem_operacao" (como antes do lote 4), sem mexer no resto */
export const ESCRITA_OAUTH: Record<"gmail" | "outlook", boolean> = { gmail: true, outlook: true };

export const ESPERA_TRAVA_MS = 8_000;      // arquivar ou mover enquanto as regras trabalham na mesma conta: espera a mensagem em curso terminar em vez de recusar
export const APLICAR_REGRAS_MS = 40_000;   // uma chamada do site aplica regras por até 40 s (mais a ação em curso); o que restar fica para a próxima chamada ou para a rotina

export async function atender(corpo: unknown, ctx: Contexto): Promise<Resposta> {
  let operacao = "desconhecida";
  const falha = (codigo: string, detalhe?: string): Resposta => {
    const status = ERROS[codigo] ?? 500;
    try { ctx.registrar(detalhe && RE_DETALHE.test(detalhe) ? { operacao, codigo, status, detalhe } : { operacao, codigo, status }); } catch (_) { /* o registro nunca derruba a resposta */ }
    return { status, corpo: { ok: false, erro: codigo } };
  };
  const sucesso = (extra: Record<string, unknown>): Resposta => {
    try { ctx.registrar({ operacao, codigo: "ok", status: 200 }); } catch (_) { /* idem */ }
    return { status: 200, corpo: { ok: true, ...extra } };
  };
  let travada: string | null = null;
  try {
    if (!ctx.usuario) return falha("sem_login");
    const v = validarPedido(corpo);
    if (typeof (corpo as Record<string, unknown> | null)?.operacao === "string" && /^[a-z_]{1,40}$/.test((corpo as Record<string, string>).operacao)) operacao = (corpo as Record<string, string>).operacao;
    if (!v.ok) return falha(v.erro);
    const p = v.pedido, dono = ctx.usuario.id;
    if (!ctx.usuario.mfaOk) return falha("mfa_requerido");

    /* ---- prova do CANAL com o Worker: não lê o Vault, não toca no banco, não leva credencial e não abre o IMAP ---- */
    if (p.operacao === "testar_canal") {
      if (!ctx.worker) return falha("worker_nao_configurado");
      let r: ResultadoWorker;
      try { r = await ctx.worker.executar("ping", {}, null); } catch (e) { return falha("servico_indisponivel", detalheDe(e)); }
      if (!r.ok) return falha(CANAL_RECUSADO.includes(r.erro) ? "canal_recusado" : "servico_indisponivel", r.erro);
      const d = r.dados, w = typeof d.worker === "string" && RE_VERSAO.test(d.worker) ? d.worker : null;
      if (d.canal !== "ok" || !w) return falha("servico_indisponivel", "resposta_invalida");
      return sucesso({ canal: "ok", funcao: VERSAO_FUNCAO, worker: w });
    }

    /* ---- I4 · conexão OAuth do Gmail e do Outlook: o código volta ao site, que o entrega aqui (JWT + MFA); a troca usa o client secret dos Secrets; só o refresh token vai ao Vault ---- */
    if (p.operacao === "oauth_iniciar" || p.operacao === "oauth_concluir") {
      const http = ctx.http, banco = ctx.banco;
      if (!banco?.contaProvedor || !ctx.cofre.oauthAbrir || !ctx.cofre.oauthConsumir) return falha("banco_indisponivel");
      if (!http) return falha("oauth_nao_configurado");
      if (p.operacao === "oauth_iniciar") {
        let c; try { c = await banco.contaProvedor(dono, p.conta_id); } catch (_) { return falha("banco_indisponivel"); }
        if (!c) return falha("conta_inexistente");
        if (c.provedor !== "gmail" && c.provedor !== "outlook") return falha("provedor_invalido");
        const cfg = ctx.oauth?.[c.provedor as ProvedorOauth];
        if (!cfg) return falha("oauth_nao_configurado");
        const k = await novoPkce();
        try { await ctx.cofre.oauthAbrir(dono, p.conta_id, k.estadoHash, k.verificador); } catch (e) { return falha(codigoDe(e)); }
        return sucesso({ provedor: c.provedor, url: urlAutorizacao(c.provedor as ProvedorOauth, cfg, { estado: k.estado, desafio: k.desafio, loginHint: c.endereco }) });
      }
      let est; try { est = await ctx.cofre.oauthConsumir(dono, await hashDoEstado(p.state)); } catch (e) { return (e as { codigo?: string })?.codigo === "P0002" ? falha("oauth_estado_invalido") : falha(codigoDe(e)); }
      if (!est) return falha("oauth_estado_invalido");
      const prov = est.provedor as ProvedorOauth, cfg = ctx.oauth?.[prov];
      if (!cfg) return falha("oauth_nao_configurado");
      const t = await trocarCodigo(prov, cfg, { codigo: p.code, verificador: est.verificador }, http, (ctx.agora ?? (() => new Date()))().getTime());
      if (!t.ok) return falha(t.erro);
      /* token que não serve é só descartado: o /revoke do Google derruba TODAS as autorizações da conta neste projeto (o outro Gmail do Inbox, a cópia no Drive) */
      if (!t.refresh) return falha("oauth_recusado");   // sem refresh token a conta não ficaria conectada
      let c; try { c = await banco.contaProvedor(dono, est.conta_id); } catch (_) { return falha("banco_indisponivel"); }
      if (!c) return falha("conta_inexistente");
      const quem = await identidade(prov, t.acesso, http);
      if (!quem) return falha("oauth_indisponivel");
      if (quem !== c.endereco.toLowerCase()) return falha("oauth_conta_divergente");   // outra conta foi autorizada: nada é guardado
      try { await ctx.cofre.guardar(dono, est.conta_id, empacotarOauth(t.refresh)); } catch (e) { return falha(codigoDe(e)); }
      try { await ctx.cofre.marcar(dono, est.conta_id, "ativa"); } catch (_) { /* o estado fica como está */ }
      try { await banco.estadoConta(dono, est.conta_id, "conectada", null); } catch (_) { /* idem */ }
      return sucesso({ conectada: true, provedor: prov });   // nunca devolve token
    }

    /* contas Gmail/Outlook não aceitam senha de app. Gmail e Outlook leem (conta, pastas, sincronização, mensagem, anexo) e, desde o lote 4, enviam e gerenciam pelos MESMOS verbos do iCloud
       (ESCRITA_OAUTH é o interruptor); o teste SMTP não existe para eles. Respostas honestas, antes de ler o Vault ou chamar o Worker */
    let provedorConta = "icloud";
    const LEITURA_GMAIL = ["testar_conta", "listar_pastas", "estado_pasta", "sincronizar_pasta", "ler_mensagem", "baixar_anexo", "buscar_mensagens", "baixar_eml"];
    if (ctx.banco?.contaProvedor && p.operacao !== "credencial_estado" && p.operacao !== "credencial_remover") {
      let c; try { c = await ctx.banco.contaProvedor(dono, (p as { conta_id: string }).conta_id); } catch (_) { return falha("banco_indisponivel"); }
      if (!c) return falha("conta_inexistente");
      provedorConta = c.provedor;
      if (c.provedor !== "icloud") {
        if (p.operacao === "credencial_guardar") return falha("provedor_invalido");
        const oauthProv = c.provedor === "gmail" || c.provedor === "outlook";
        if (oauthProv && LEITURA_GMAIL.includes(p.operacao)) { /* segue: adaptador do Gmail ou do Outlook */ }
        else if (oauthProv && (["enviar_mensagem", "organizar_mensagem", "salvar_rascunho", "aplicar_regras", "criar_pasta"].includes(p.operacao)) && ESCRITA_OAUTH[c.provedor as "gmail" | "outlook"]) { /* segue: mesmos verbos do Worker do iCloud (envio.ts e organizar.ts) */ }
        else if (["enviar_mensagem", "smtp_prova", "organizar_mensagem", "salvar_rascunho", "aplicar_regras", "criar_pasta"].includes(p.operacao)) return falha("provedor_sem_operacao");
        else return falha("provedor_sem_leitura");
      }
    }

    /* Lote 9: o limite de anexos de CADA provedor (o contrato só confere o maior) */
    if (p.operacao === "enviar_mensagem") { const e = anexosForaDoLimite(provedorConta, p.anexos); if (e) return falha(e); }

    /* ---- ciclo da credencial ---- */
    if (p.operacao === "credencial_guardar") {
      try { await ctx.cofre.guardar(dono, p.conta_id, empacotar(p.usuario, p.senha_app)); } catch (e) { return falha(codigoDe(e)); }
      return sucesso({ credencial: "guardada" });   // nunca devolve a credencial
    }
    if (p.operacao === "credencial_remover") {
      if (ctx.http && ctx.banco?.contaProvedor) {   // OAuth: revoga o token no Google (melhor esforço; a Microsoft não tem endpoint: ver docs) antes de apagar o segredo.
        // Se a cópia do backup no Drive usa a mesma conta, não revoga: o Google derrubaria as duas. O token do Gmail some do cofre de qualquer jeito
        try {
          const c = await ctx.banco.contaProvedor(dono, p.conta_id);
          if (c?.provedor === "gmail" && !(await ctx.banco.driveUsa?.(dono, c.endereco))) { const b = await ctx.cofre.ler(dono, p.conta_id), o = b ? desempacotarOauth(b) : null; if (o) await revogar("gmail", o.refresh, ctx.http); }
        } catch (_) { /* a remoção local acontece de qualquer jeito */ }
      }
      try { return sucesso({ removida: await ctx.cofre.remover(dono, p.conta_id) }); } catch (e) { return falha(codigoDe(e)); }
    }
    if (p.operacao === "credencial_estado") {
      try { return sucesso({ credencial: await ctx.cofre.estado(dono, p.conta_id) }); } catch (e) { return falha(codigoDe(e)); }
    }

    /* ---- operações no provedor (leitura; e, desde a I3.2, o gerenciamento de UMA mensagem por vez): precisam do Worker, da credencial guardada e (as de pasta) do banco ---- */
    const oauthLeitura = provedorConta === "gmail" || provedorConta === "outlook";
    if (!ctx.worker && !oauthLeitura) return falha("worker_nao_configurado");   // antes de abrir o cofre: sem canal para o Worker, o segredo nem é lido
    let worker = ctx.worker as Worker, banco = ctx.banco ?? null, conta = p.conta_id;
    const precisaBanco = p.operacao !== "testar_conta" && p.operacao !== "smtp_prova";   // (a prova só precisa do endereço da conta quando manda o teste: o envio.ts pede ao banco)
    if (precisaBanco && !banco) return falha("banco_indisponivel");
    if (p.operacao === "buscar_mensagens" && !oauthLeitura) return falha("provedor_sem_operacao");   // iCloud: a busca no provedor depende do Worker (ainda não tem); o site busca no cache
    if (p.operacao === "buscar_mensagens" && !banco!.guardarBusca) return falha("banco_indisponivel");
    if (p.operacao === "baixar_eml" && !oauthLeitura) return falha("provedor_sem_operacao");   // Evolução Lote 4: iCloud ainda não entrega o original (comando novo no Worker); Gmail e Outlook sim
    if (p.operacao === "sincronizar_pasta" || p.operacao === "buscar_mensagens") {
      // só uma sincronização (ou busca, que também dá uids) por conta ao mesmo tempo por conta ao mesmo tempo (as duas esperam o mesmo cursor)
      try { if (!(await banco!.travar(conta))) return falha("sincronizacao_em_andamento"); travada = conta; } catch (_) { return falha("banco_indisponivel"); }
    }
    let bruto: string | null;
    try { bruto = await ctx.cofre.ler(dono, conta); } catch (e) { return falha(codigoDe(e)); }
    if (bruto === null) return falha("credencial_ausente");    // conta sem credencial não inicia operação
    let cred: { usuario: string; senha: string } | null;
    if (oauthLeitura) {
      /* Gmail e Outlook: o segredo é o refresh token; o token de ACESSO é pedido agora, vive só nesta chamada e nunca é guardado (abrirWorkerOauth) */
      const o = await abrirWorkerOauth({ cofre: ctx.cofre, oauth: ctx.oauth, http: ctx.http, agora: ctx.agora, banco, dono, conta, prov: provedorConta as ProvedorOauth, bruto }); bruto = null;
      if (!o.ok) return falha(o.erro);
      worker = o.worker;
      cred = { usuario: "", senha: "" };   // o adaptador não usa login e senha
    } else {
      cred = desempacotar(bruto);
      bruto = null;
      if (!cred) return falha("credencial_corrompida");
    }
    const credencial = cred;

    /* traduz o resultado do Worker: recusa de login marca a credencial; o resto vira código fechado */
    const traduzir = async (r: Extract<ResultadoWorker, { ok: false }>): Promise<Resposta> => {
      if (AUTENTICACAO_RECUSADA.includes(r.erro)) {
        try { await ctx.cofre.marcar(dono, conta, "invalida"); } catch (_) { /* o estado fica como está */ }
        try { await banco?.estadoConta(dono, conta, "erro_autenticacao", "credencial_invalida"); } catch (_) { /* idem */ }
        return falha("credencial_invalida");
      }
      if (REPASSA.includes(r.erro)) return falha(r.erro, r.erro);
      if (CANAL_RECUSADO.includes(r.erro)) return falha("canal_recusado", r.erro);
      return falha("servico_indisponivel", r.erro);
    };
    const marcarAtiva = async () => { try { await ctx.cofre.marcar(dono, conta, "ativa"); } catch (_) { /* a resposta continua controlada */ } };
    const chamar = async (op: string, ped: Record<string, unknown>): Promise<ResultadoWorker> => {
      try { return await worker.executar(op, { conta_id: conta, ...ped }, credencial); } catch (e) { return { ok: false, erro: detalheDe(e) }; }   // a mensagem do erro (que poderia conter o segredo) é descartada
    };
    const pastaDe = async (pastaId: string) => { try { return await banco!.pasta(dono, conta, pastaId); } catch (_) { return undefined; } };

    if (p.operacao === "smtp_prova" || p.operacao === "enviar_mensagem") {
      const rr = await envioPuro({ p, dono, conta, credencial, worker, banco, agora: ctx.agora ?? (() => new Date()), marcarAtiva, provedor: provedorConta });
      cred = null;
      if (rr.tipo === "sucesso") return sucesso(rr.corpo);
      return falha(rr.codigo, rr.detalhe);
    }

    if (p.operacao === "salvar_rascunho") {   // Lote 7: grava o rascunho na pasta Rascunhos da própria conta (rascunho.ts); a credencial só vive nesta chamada
      const rr = await rascunhoPuro({ p, dono, conta, credencial, worker, banco, agora: ctx.agora ?? (() => new Date()), marcarAtiva,
        credencialRecusada: async () => { try { await ctx.cofre.marcar(dono, conta, "invalida"); } catch (_) { /* o estado fica como está */ } try { await banco?.estadoConta(dono, conta, "erro_autenticacao", "credencial_invalida"); } catch (_) { /* idem */ } } });
      cred = null;
      if (rr.tipo === "sucesso") return sucesso(rr.corpo);
      return falha(rr.codigo, rr.detalhe);
    }

    if (p.operacao === "organizar_mensagem") {   // I3.2: lida/não lida, arquivar, mover, Lixeira, Spam (organizar.ts); a credencial só vive nesta chamada
      const rr = await organizarPuro({ p, dono, conta, credencial, worker, banco, marcarAtiva, esperaTrava: ctx.esperaTrava ?? ESPERA_TRAVA_MS,
        credencialRecusada: async () => { try { await ctx.cofre.marcar(dono, conta, "invalida"); } catch (_) { /* o estado fica como está */ } try { await banco?.estadoConta(dono, conta, "erro_autenticacao", "credencial_invalida"); } catch (_) { /* idem */ } } });
      cred = null;
      if (rr.tipo === "sucesso") return sucesso(rr.corpo);
      return falha(rr.codigo, rr.detalhe);
    }

    if (p.operacao === "aplicar_regras") {   // 123: o mesmo que a rotina faz; o site chama ao salvar uma regra que vale para o que já está na entrada, e repete enquanto restar
      const relogio = () => (ctx.agora ?? (() => new Date()))().getTime();
      const rr = await aplicarRegras({ dono, conta, credencial, worker, banco: banco!, agora: relogio, prazo: relogio() + APLICAR_REGRAS_MS, conferirPasta: provedorConta !== "icloud", pausa: 400,
        credencialRecusada: async () => { try { await ctx.cofre.marcar(dono, conta, "invalida"); } catch (_) { /* o estado fica como está */ } try { await banco?.estadoConta(dono, conta, "erro_autenticacao", "credencial_invalida"); } catch (_) { /* idem */ } } });
      cred = null;
      if (rr.parou && rr.tratadas === 0 && rr.parou !== "prazo") return falha(rr.parou);
      return sucesso({ tratadas: rr.tratadas, falhas: rr.falhas, restam: rr.restam });
    }

    if (p.operacao === "criar_pasta") {   // 123: cria e confere pela LISTAGEM: só se diz "criada" o que o provedor mostra (serve também para resposta incerta e para pasta que já existia)
      const r = await chamar("criar_pasta", { nome: p.nome });
      if (!r.ok && AUTENTICACAO_RECUSADA.includes(r.erro)) { cred = null; return await traduzir(r); }
      if (!r.ok && r.erro === "operacao_divergente") { cred = null; return falha("criar_pasta_indisponivel", "worker_sem_criar_pasta"); }   // Worker do iCloud anterior à p9.7
      const l = await chamar("listar_pastas", {});
      cred = null;
      if (!l.ok) return await traduzir(l);
      const lista = filtrarPastas(l.dados.pastas), igual = (x: string) => x.toLowerCase() === p.nome.toLowerCase();
      if (!lista) return falha("servico_indisponivel");
      let salvas;
      try { salvas = await banco!.salvarPastas(dono, conta, lista); } catch (_) { return falha("banco_indisponivel"); }
      const nova = salvas.find((s) => igual(s.nome_exibicao) && s.uso === "outra");   // nunca devolve a Lixeira ou o Arquivo no lugar da pasta pedida
      if (!nova && salvas.some((s) => igual(s.nome_exibicao))) return falha("pasta_recusada", "nome_do_sistema");
      if (!nova) return r.ok ? falha("servico_indisponivel", "resposta_invalida") : falha(r.erro === "acao_recusada" ? "pasta_recusada" : "servico_indisponivel", r.erro);
      await marcarAtiva();
      return sucesso({ pasta: { id: nova.id, nome: nova.nome_exibicao, uso: nova.uso }, ja_existia: !r.ok || r.dados.resultado === "ja_existia" });
    }

    if (p.operacao === "testar_conta") {
      const r = await chamar("testar_conta", {});
      cred = null;
      if (!r.ok) return await traduzir(r);
      await marcarAtiva();
      return sucesso({});
    }

    if (p.operacao === "listar_pastas") {
      const r = await chamar("listar_pastas", {});
      if (!r.ok) { cred = null; return await traduzir(r); }
      const lista = filtrarPastas(r.dados.pastas);
      cred = null;
      if (!lista) return falha("servico_indisponivel");
      let salvas;
      try { salvas = await banco!.salvarPastas(dono, conta, lista); } catch (_) { return falha("banco_indisponivel"); }
      await marcarAtiva();
      return sucesso({ pastas: salvas.map((s) => ({ id: s.id, nome: s.nome_exibicao, uso: s.uso })) });
    }

    if (p.operacao === "buscar_mensagens") {   // Evolução Lote 2: o adaptador acha e dá os uids; aqui só se grava o cache (em silêncio) e se devolve o id das linhas
      const r = await chamar("buscar", { termo: p.termo, limite: BUSCA_MAX });
      cred = null;
      if (!r.ok) return await traduzir(r);
      const grupos = Array.isArray(r.dados.grupos) ? r.dados.grupos.slice(0, 10) : null;
      if (!grupos) return falha("servico_indisponivel");
      const ids: string[] = [];
      for (const g of grupos) {
        const o = g && typeof g === "object" ? g as Record<string, unknown> : null, ms = o ? filtrarResumos(o.mensagens) : null;
        if (!o || typeof o.pasta !== "string" || !ms || typeof o.uidvalidity !== "number") return falha("servico_indisponivel");
        let pid: string | null; try { pid = await banco!.pastaIdPorNome!(dono, conta, o.pasta); } catch (_) { return falha("banco_indisponivel"); }
        if (!pid) continue;
        try { ids.push(...(await banco!.guardarBusca!(dono, conta, pid, o.uidvalidity, ms.slice(0, BUSCA_MAX)))); } catch (_) { return falha("banco_indisponivel"); }
      }
      await marcarAtiva();
      return sucesso({ ids: ids.slice(0, BUSCA_MAX) });
    }

    // as demais operações são de UMA pasta (já validada como UUID); o nome da pasta no provedor vem do banco, nunca do navegador
    const pastaId = (p as { pasta_id: string }).pasta_id, pasta = await pastaDe(pastaId);
    if (pasta === undefined) return falha("banco_indisponivel");
    if (pasta === null) return falha("pasta_inexistente");

    if (p.operacao === "sincronizar_pasta") {
      let r;
      try { r = await sincronizarPasta({ dono, conta, pastaId, worker: { executar: (op, ped, c) => worker.executar(op, ped, c) }, banco: banco!, credencial }); }
      catch (e) { cred = null; try { await banco!.falhaSync(dono, conta, pastaId, "servico_indisponivel"); } catch (_e) { /* idem */ } return falha("servico_indisponivel", detalheDe(e)); }
      cred = null;
      if (!r.ok) {
        const resp = await traduzir(r);
        const cod = (resp.corpo as { erro?: string }).erro;
        if (cod && RE_COD.test(cod) && cod !== "credencial_invalida") { try { await banco!.falhaSync(dono, conta, pastaId, cod); await banco!.estadoConta(dono, conta, "atrasada", cod); } catch (_) { /* idem */ } }
        return resp;
      }
      await marcarAtiva();
      try { await banco!.estadoConta(dono, conta, "conectada", null); } catch (_) { /* idem */ }
      return sucesso(r.dados);
    }

    // estado_pasta, ler_mensagem e baixar_anexo: uma chamada ao Worker; o UIDVALIDITY esperado é o do cursor (mensagem de outra "geração" da pasta não é lida)
    let est;
    try { est = await banco!.estadoSync(dono, conta, pastaId); } catch (_) { return falha("banco_indisponivel"); }
    const extra: Record<string, unknown> = { pasta: pasta.nome_externo };
    if (est && est.uidvalidity !== null && p.operacao !== "estado_pasta") extra.uidvalidity_esperado = est.uidvalidity;
    if (p.operacao === "ler_mensagem" || p.operacao === "baixar_anexo" || p.operacao === "baixar_eml") extra.uid = p.uid;
    if (p.operacao === "baixar_anexo") extra.parte = p.parte;
    const r = await chamar(p.operacao, extra);
    cred = null;
    if (!r.ok) return await traduzir(r);
    const dados = filtrarResposta(p.operacao, r.dados ?? {});
    if (!dados) return falha("servico_indisponivel");
    await marcarAtiva();
    return sucesso(dados);
  } catch (_) {
    return falha("interno");   // qualquer imprevisto: código fixo, sem mensagem
  } finally {
    if (travada) { try { await ctx.banco?.destravar(travada); } catch (_) { /* a conexão se fecha no fim da chamada e o travamento some com ela */ } }
  }
}

/* a falha de rede do canal (canal.ts) tem mensagem FIXA: "canal_falhou", "resposta_invalida", "resposta_grande_demais" ou "http_NNN". Só isso vai para o registro; qualquer outra coisa vira "servico_indisponivel". */
export function detalheDe(e: unknown): string {
  const m = e instanceof Error ? e.message : "";
  return /^(canal_falhou|resposta_invalida|resposta_grande_demais|http_\d{3})$/.test(m) ? m : "servico_indisponivel";
}

/* erro vindo do cofre → código fechado (só o campo "codigo" do ErroCofre; a mensagem nunca é usada) */
function codigoDe(e: unknown): string {
  const c = e && typeof e === "object" ? (e as { codigo?: unknown }).codigo : undefined;
  return erroDoCofre(typeof c === "string" ? c : undefined);
}
export const aalOk = _aalOk;
