// Viagens: adaptador da SerpApi (google_flights, google_flights_calendar e google_hotels; docs/viagens.md). Puro e testado (tests/viagens_servidor.test.mjs): o fetch vem injetado e nada aqui lê segredo sozinho.
// Só fala com https://serpapi.com/search.json e https://serpapi.com/account.json, só com os parâmetros da lista, nunca registra a chave nem a URL.
// Regra de cobrança (a mesma da função radar): só busca bem-sucedida conta, mesmo vazia; 401/403, 429 e status "Error" não contam; o que não dá para saber fica como incerto e segura o crédito.

export type Params = Record<string, string | number | boolean | undefined | null>;
/* cada busca só aceita os próprios parâmetros; sem "engine", é a de voos */
export const PERMITIDOS: Record<string, string[]> = {
  google_flights: ["departure_id", "arrival_id", "outbound_date", "return_date", "type", "adults", "children", "infants_on_lap", "currency", "gl", "hl", "deep_search", "departure_token", "booking_token"],
  google_flights_calendar: ["departure_id", "arrival_id", "type", "date_range_start", "date_range_end", "round_trip_days", "adults", "children", "infants_on_lap", "currency", "gl", "hl"],
  google_hotels: ["q", "check_in_date", "check_out_date", "adults", "children", "children_ages", "currency", "gl", "hl"],
};
export type Resposta = { ok: true; json: any; cobradas: 1 } | { ok: false; codigo: string; mensagem: string; cobradas: 0 | 1 };
export type Fetch = (url: string, init?: RequestInit) => Promise<Response>;
const SEM = /hasn't returned any results|no results|did not return any results/i;

export function limparSegredo(t: unknown, chave: string): string {
  let s = String(t ?? ""); if (chave) s = s.split(chave).join("[chave]").split(encodeURIComponent(chave)).join("[chave]");
  return s.replace(/api_key=[^&\s"']+/gi, "api_key=[chave]").replace(/[\u0000-\u001f]/g, " ").slice(0, 180);
}
export function montarUrl(p: Params, chave: string): string {
  const { engine: motor = "google_flights", ...resto } = p, lista = Object.hasOwn(PERMITIDOS, String(motor)) ? PERMITIDOS[String(motor)] : null; if (!lista) throw new Error("busca não permitida");
  const u = new URL("https://serpapi.com/search.json"); u.searchParams.set("engine", String(motor));
  for (const [k, v] of Object.entries(resto)) {
    if (v === undefined || v === null || v === "") continue;
    if (!lista.includes(k)) throw new Error("parâmetro não permitido: " + k);
    const s = String(v); if (s.length > 4500) throw new Error("parâmetro grande demais: " + k);
    u.searchParams.set(k, s);
  }
  u.searchParams.set("api_key", chave); return u.toString();
}
async function pedir(url: string, chave: string, f: Fetch, ms: number): Promise<Resposta> {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await f(url, { method: "GET", signal: ctl.signal, headers: { "User-Agent": "RAC-Viagens/1.0", Accept: "application/json" } });
    const txt = await r.text(); let j: any = null; try { j = JSON.parse(txt); } catch (_) { /* tratado abaixo */ }
    if (r.status === 401 || r.status === 403) return { ok: false, codigo: "chave_recusada", mensagem: "a SerpApi recusou a chave", cobradas: 0 };
    if (r.status === 429) return { ok: false, codigo: "sem_cota", mensagem: "limite de buscas da SerpApi", cobradas: 0 };
    if (!j || typeof j !== "object") return { ok: false, codigo: "resposta_invalida", mensagem: "resposta ilegível (HTTP " + r.status + ")", cobradas: 1 };
    const st = j.search_metadata?.status, erro = j.error == null ? "" : String(j.error);
    if (r.ok && (SEM.test(erro) || (st === "Success" || st === undefined) && !erro)) return { ok: true, json: j, cobradas: 1 };
    return { ok: false, codigo: "erro_provedor", mensagem: limparSegredo(erro || "HTTP " + r.status, chave), cobradas: st === "Error" ? 0 : 1 };
  } catch (e) {
    return { ok: false, codigo: (e as Error)?.name === "AbortError" ? "tempo_esgotado" : "rede", mensagem: "a SerpApi não respondeu", cobradas: 1 };
  } finally { clearTimeout(t); }
}
export const buscarVoos = (p: Params, chave: string, f: Fetch, ms = 70_000): Promise<Resposta> =>
  chave ? pedir(montarUrl(p, chave), chave, f, ms) : Promise.resolve({ ok: false, codigo: "sem_chave", mensagem: "a chave da SerpApi não está configurada", cobradas: 0 });
/* a cota real da conta (endpoint gratuito); só números saem daqui */
export async function cota(chave: string, f: Fetch): Promise<{ mes: number; restam: number } | null> {
  if (!chave) return null;
  const r = await pedir("https://serpapi.com/account.json?api_key=" + encodeURIComponent(chave), chave, f, 20_000);
  if (!r.ok || typeof r.json.total_searches_left !== "number") return null;
  return { mes: Number(r.json.searches_per_month) || 0, restam: r.json.total_searches_left };
}
