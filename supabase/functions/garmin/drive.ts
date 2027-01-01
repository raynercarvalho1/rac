/* Cópia cifrada no Google Drive do dono a cada 3 dias (pedido dele, 01/01/2027; docs/seguranca.md). Aqui só a conversa com o Google: sem tela, sem banco e sem ler segredo.
   Autorização própria, separada da do Gmail: o escopo drive.file só enxerga o que o próprio RAC criou, nunca o resto do Drive. O arquivo é o mesmo .racbkp do R2 (copia.ts).
   O corpo de erro do Google nunca é repetido: toda falha vira um código fechado. */
import { type ConfigOauth, ENDPOINTS, hashDoEstado, novoPkce } from "../rac-inbox/oauth.ts";
import { sha256 } from "./copia.ts";

export const ESCOPO_DRIVE = "https://www.googleapis.com/auth/drive.file";
export const COPIAS_NO_DRIVE = 30;   /* 30 cópias = três meses */
export const NOME_DRIVE = /^rac-backup-\d{4}-\d{2}-\d{2}-\d{6}\.racbkp$/;
const PASTA = "RAC Backup", MIME_PASTA = "application/vnd.google-apps.folder", RE_ID = /^[A-Za-z0-9_-]{10,128}$/;
const API = "https://www.googleapis.com/drive/v3/files", SUBIR = "https://www.googleapis.com/upload/drive/v3/files";

export type CodigoDrive = "api_desligada" | "sem_permissao" | "sem_espaco" | "autorizacao" | "indisponivel" | "nao_bateu" | "recusado";
export class ErroDrive extends Error { codigo: CodigoDrive; constructor(codigo: CodigoDrive) { super(codigo); this.codigo = codigo; } }
export const TEXTO_DRIVE: Record<CodigoDrive, string> = {
  api_desligada: "a Google Drive API está desligada no projeto do Google Cloud",
  sem_permissao: "a permissão do Drive não foi marcada na tela do Google",
  sem_espaco: "o Google Drive está sem espaço",
  autorizacao: "o Google não aceita mais a autorização; conecte de novo em Segurança",
  indisponivel: "o Google Drive não respondeu",
  nao_bateu: "a cópia no Drive não bateu com a enviada",
  recusado: "o Google Drive recusou o pedido",
};

export function configDrive(env: (k: string) => string | undefined): ConfigOauth | null {
  const v = (k: string) => (env(k) ?? "").trim(), c = { clientId: v("GOOGLE_OAUTH_CLIENT_ID"), clientSecret: v("GOOGLE_OAUTH_CLIENT_SECRET"), redirectUri: v("RAC_OAUTH_REDIRECT_URI") };
  return c.clientId && c.clientSecret && /^https:\/\//.test(c.redirectUri) ? c : null;
}
/* o começo fixo diz ao site que o retorno é daqui e não do Inbox; sobram 37 caracteres aleatórios (222 bits) */
export const RE_STATE_DRIVE = /^drive_[A-Za-z0-9_-]{37}$/;
export async function novoPedido(): Promise<{ estado: string; estadoHash: string; verificador: string; desafio: string }> {
  const p = await novoPkce(), estado = "drive_" + p.estado.slice(0, 37);
  return { ...p, estado, estadoHash: await hashDoEstado(estado) };
}
export function urlDrive(cfg: ConfigOauth, a: { estado: string; desafio: string }): string {
  return ENDPOINTS.gmail.autorizar + "?" + new URLSearchParams({ client_id: cfg.clientId, redirect_uri: cfg.redirectUri, response_type: "code", scope: "openid email " + ESCOPO_DRIVE, state: a.estado,
    code_challenge: a.desafio, code_challenge_method: "S256", access_type: "offline", prompt: "consent select_account", include_granted_scopes: "false" }).toString();
}

async function falha(r: Response): Promise<ErroDrive> {
  let t = ""; try { t = (await r.text()).slice(0, 4000); } catch (_) { /* sem corpo */ }
  if (r.status === 401) return new ErroDrive("autorizacao");
  if (/accessNotConfigured|SERVICE_DISABLED/.test(t)) return new ErroDrive("api_desligada");
  if (/insufficientPermissions|ACCESS_TOKEN_SCOPE_INSUFFICIENT/.test(t)) return new ErroDrive("sem_permissao");
  if (/storageQuotaExceeded/.test(t)) return new ErroDrive("sem_espaco");
  return new ErroDrive(r.status >= 500 || r.status === 429 || /rateLimitExceeded/i.test(t) ? "indisponivel" : "recusado");
}
async function pedir(acesso: string, url: string, op: { method?: string; headers?: Record<string, string>; body?: BodyInit } = {}, espera = 30_000): Promise<Response> {
  return await fetch(url, { ...op, headers: { ...op.headers, Authorization: "Bearer " + acesso }, redirect: "error", signal: AbortSignal.timeout(espera) }).catch(() => { throw new ErroDrive("indisponivel"); });
}
const consulta = (o: Record<string, string>) => "?" + new URLSearchParams(o).toString();

/* a pasta "RAC Backup": a guardada, se ainda existir fora da lixeira; senão, a que o RAC já criou nesta conta (reconectar não pode deixar duas: as 30 cópias contam numa pasta só);
   senão, cria. Procurar também prova que a permissão e a API valem; o escopo só mostra o que o RAC criou */
export async function pastaRac(acesso: string, guardada: string | null): Promise<string> {
  if (guardada && RE_ID.test(guardada)) {
    const r = await pedir(acesso, `${API}/${guardada}${consulta({ fields: "id,trashed" })}`);
    if (r.ok) { if ((await r.json()).trashed === false) return guardada; } else if (r.status === 404) await r.body?.cancel(); else throw await falha(r);
  }
  return await acharOuCriar(acesso, PASTA, null, "Cópias cifradas do Dia a Dia RAC. Para abrir: Segurança, Cópia fora do RAC, Abrir uma cópia baixada, com o arquivo da chave de recuperação. Sem o site, use o abridor (rac-abrir-copia.html).");
}
async function acharOuCriar(acesso: string, nome: string, pai: string | null, description: string): Promise<string> {
  const q = await pedir(acesso, API + consulta({ q: `name='${nome}' and mimeType='${MIME_PASTA}' and trashed=false${pai ? ` and '${pai}' in parents` : ""}`, orderBy: "createdTime", pageSize: "1", fields: "files(id)" })); if (!q.ok) throw await falha(q);
  const achada = String(((await q.json()).files ?? [])[0]?.id ?? ""); if (RE_ID.test(achada)) return achada;
  const r = await pedir(acesso, API + consulta({ fields: "id" }), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: nome, mimeType: MIME_PASTA, description, ...(pai ? { parents: [pai] } : {}) }) });
  if (!r.ok) throw await falha(r);
  const id = String((await r.json()).id ?? ""); if (!RE_ID.test(id)) throw new ErroDrive("recusado");
  return id;
}
/* fotos, PDFs e vídeos (122): uma subpasta própria, com cada arquivo uma vez só */
export const pastaArquivos = async (acesso: string, raiz: string): Promise<string> => { if (!RE_ID.test(raiz)) throw new ErroDrive("recusado"); return await acharOuCriar(acesso, "Arquivos", raiz, "Fotos, PDFs e vídeos do Dia a Dia RAC, cifrados. Abrem com o abridor e a chave de recuperação."); };
/* todos os ids que estão mesmo na pasta; página que falha interrompe (lista pela metade mandaria tudo de novo) */
export async function idsDaPasta(acesso: string, pasta: string): Promise<string[]> {
  if (!RE_ID.test(pasta)) throw new ErroDrive("recusado");
  const ids: string[] = []; let pagina = "";
  for (let i = 0; i < 50; i++) {
    const r = await pedir(acesso, API + consulta({ q: `'${pasta}' in parents and trashed=false`, pageSize: "1000", fields: "nextPageToken,files(id)", ...(pagina ? { pageToken: pagina } : {}) })); if (!r.ok) throw await falha(r);
    const j = await r.json(); for (const f of (j.files ?? []) as { id?: string }[]) if (RE_ID.test(f.id ?? "")) ids.push(f.id!);
    pagina = String(j.nextPageToken ?? ""); if (!pagina) return ids;
  }
  throw new ErroDrive("recusado");
}
export async function listarDrive(acesso: string, pasta: string): Promise<{ id: string; nome: string }[]> {
  if (!RE_ID.test(pasta)) throw new ErroDrive("recusado");
  const r = await pedir(acesso, API + consulta({ q: `'${pasta}' in parents and trashed=false`, orderBy: "name desc", pageSize: "200", fields: "files(id,name)" })); if (!r.ok) throw await falha(r);
  return (((await r.json()).files ?? []) as { id?: string; name?: string }[]).filter((f) => RE_ID.test(f.id ?? "") && NOME_DRIVE.test(f.name ?? "")).map((f) => ({ id: f.id!, nome: f.name! })).sort((a, b) => (a.nome < b.nome ? 1 : -1));
}
/* a URL de envio vem do Google e leva o conteúdo: só vale no endereço de sempre */
export const sessaoDriveOk = (u: string): boolean => { try { const x = new URL(u); return x.origin === "https://www.googleapis.com" && !x.username && !x.password && x.pathname === "/upload/drive/v3/files"; } catch (_) { return false; } };
/* o que sai por ter sido substituído vai para a lixeira do Drive (30 dias para recuperar); apagar de vez, só o envio que chegou estragado */
const descartar = async (acesso: string, id: string) => { const r = await pedir(acesso, `${API}/${id}${consulta({ fields: "id" })}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ trashed: true }) }); await r.body?.cancel(); };
const apagar = async (acesso: string, id: string) => { await (await pedir(acesso, `${API}/${id}`, { method: "DELETE" })).body?.cancel(); };

/* envia e confere tamanho e SHA-256 com o que o Drive diz ter guardado; o que não bate é apagado */
async function subir(acesso: string, pasta: string, nome: string, arq: Uint8Array): Promise<string> {
  if (!RE_ID.test(pasta)) throw new ErroDrive("recusado");
  const s = await pedir(acesso, SUBIR + consulta({ uploadType: "resumable", fields: "id" }), { method: "POST", headers: { "Content-Type": "application/json; charset=UTF-8", "X-Upload-Content-Type": "application/octet-stream", "X-Upload-Content-Length": String(arq.length) },
    body: JSON.stringify({ name: nome, parents: [pasta], mimeType: "application/octet-stream" }) }); if (!s.ok) throw await falha(s);
  await s.body?.cancel(); const sessao = s.headers.get("location") ?? ""; if (!sessaoDriveOk(sessao)) throw new ErroDrive("recusado");
  const e = await pedir(acesso, sessao, { method: "PUT", headers: { "Content-Type": "application/octet-stream" }, body: arq as BodyInit }, 90_000); if (!e.ok) throw await falha(e);
  const id = String((await e.json()).id ?? ""); if (!RE_ID.test(id)) throw new ErroDrive("recusado");
  const c = await pedir(acesso, `${API}/${id}${consulta({ fields: "size,sha256Checksum" })}`); if (!c.ok) throw await falha(c);
  const g = await c.json(); if (Number(g.size) !== arq.length || g.sha256Checksum !== await sha256(arq)) { try { await apagar(acesso, id); } catch (_) { /* fica marcada como falha do mesmo jeito */ } throw new ErroDrive("nao_bateu"); }
  return id;
}
/* a cópia dos dados: só depois de conferida saem as que passaram do limite. Cópia que não bate é apagada e as antigas ficam */
export async function enviarDrive(acesso: string, pasta: string, dia: string, arq: Uint8Array): Promise<{ nome: string; tamanho: number; guardadas: number }> {
  const nome = `rac-backup-${dia}-${new Date().toISOString().slice(11, 19).replace(/:/g, "")}.racbkp`; if (!NOME_DRIVE.test(nome)) throw new ErroDrive("recusado");
  await subir(acesso, pasta, nome, arq);
  let guardadas = 1;
  try { const l = await listarDrive(acesso, pasta); for (const v of l.slice(COPIAS_NO_DRIVE)) await descartar(acesso, v.id); guardadas = Math.min(l.length, COPIAS_NO_DRIVE); } catch (_) { /* sobra uma cópia antiga: sem prejuízo */ }
  return { nome, tamanho: arq.length, guardadas };
}
/* uma parte de arquivo. O nome é só o id da fila; a versão antiga do mesmo arquivo sai depois que a nova foi conferida */
export async function enviarArquivo(acesso: string, pasta: string, id: string, arq: Uint8Array, antigo: string | null): Promise<string> {
  if (!/^[0-9a-f-]{36}$/.test(id)) throw new ErroDrive("recusado");
  const novo = await subir(acesso, pasta, id + ".racarq", arq);
  if (antigo && RE_ID.test(antigo)) try { await descartar(acesso, antigo); } catch (_) { /* sobra a versão antiga: sem prejuízo */ }
  return novo;
}
