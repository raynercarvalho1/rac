// Busca os dados do relógio na Garmin (API pessoal oficial) e guarda no Supabase, em nome de quem chamou.
// A chave fica só no segredo GARMIN_PERSONAL_API_KEY do projeto (Edge Functions → Secrets); nunca vai para o site.
// O site chama com { tipo: "dias" } e { tipo: "ativ" } até a resposta trazer mais: false.
import { createClient } from "npm:@supabase/supabase-js@2";
import { resumoAlertasPreco } from "./alertas_preco.ts";
import { cuCanaisValidos, cuDeNotas, cuDeOnline, cuDeDelivery, cuUnificar, cuSemanaAviso, coDeBanco } from "./nucleo_compras.js";
import { agendaAviso, agendaCalendario, lembAvisoCorpo } from "./nucleo_agenda.js";
import { notaFalta, notaLista } from "./nucleo_lista.js";
import { napperArquivo } from "./nucleo_napper.js";
import { lembreteTentaDeNovo, diaDeMercado, fraseChuva, montarBriefing, montarManha, montarNoite, filtrarResumo, secoesDoResumo, naHoraDaSemana, servicoDePush, resumoConfig, resumosDevidos, agoraBrasilia, type DadosResumo, type Evento, type ResumoTipo, type Secoes } from "./resumos.ts";
import { simplificarRota } from "./rotas.ts";
import { seriesParaGuardar, TIPOS_FORCA } from "./series.ts";
import { chaveDia, chaveTreino, fatosDia, fatosTreino, linhaManha, type LinhaSeries } from "./saude_ia.ts";
import { baixarR2, chaveValida, cifrar as cifrarCopia, cifrarArquivo, configR2, copiar, listarR2, NOME_COPIA } from "./copia.ts";
import { configDrive, enviarArquivo, enviarDrive, ErroDrive, ESCOPO_DRIVE, idsDaPasta, novoPedido, pastaArquivos, pastaRac, RE_STATE_DRIVE, TEXTO_DRIVE, urlDrive } from "./drive.ts";
import { assinarUrl as assinarMemoria } from "../rac-arquivos/r2.ts";
import { r2DoAmbiente } from "../rac-arquivos/servico.ts";
import { hashDoEstado, httpReal, identidade, RE_CODIGO, renovarAcesso, trocarCodigo } from "../rac-inbox/oauth.ts";
import { type ArquivoLido, arquivoAtalho, avisoGuardado, CAP_ARQ_MSG, descartar, fraseGuardado, fraseRepetido, fraseVarios, hashArquivo, type JaGuardado, leituraFoto, lerPedido, nomeSeguro, nomesDe } from "./captura.ts";
import { memExif } from "./nucleo_exif.js";
import { CAMINHOS, INDISPONIVEIS, JANELA_DIAS, formato, lerBodyBatteryIntervalo, lerEstresseIntervalo, lerFcDia, lerPeso, lerSonoIntervalo, lerSpo2Dia } from "./extras.ts";

const BASE = "https://personal.connectapi.garmin.com";
/* CORS: só o site (e o teste local) podem chamar pelo navegador. Atalhos do iPhone e a rotina do banco não são navegador
   e não mandam Origin, então não são afetados. A origem certa é posta em cada resposta no Deno.serve, lá embaixo. */
const ORIGENS = ["https://raynercarvalho.com.br", "https://www.raynercarvalho.com.br", "https://raynercarvalho1.github.io"];
const origemPermitida = (o: string | null) =>
  o && (ORIGENS.includes(o) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o)) ? o : ORIGENS[0];
const CORS = {
  "Access-Control-Allow-Origin": ORIGENS[0],
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-rac-atalho",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
/* chaves do próprio Supabase: o formato novo é um JSON por nome ({"default": "sb_..."}); o antigo, um texto só */
const chaveSb = (nova: string, antiga: string) => {
  try { const j = JSON.parse(Deno.env.get(nova) ?? ""); if (j?.default) return j.default as string; } catch (_) { /* formato antigo */ }
  return Deno.env.get(antiga) ?? "";
};
const chaveServidor = () => chaveSb("SUPABASE_SECRET_KEYS", "SUPABASE_SERVICE_ROLE_KEY");
const chavePublica = () => chaveSb("SUPABASE_PUBLISHABLE_KEYS", "SUPABASE_ANON_KEY") || (Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ?? "");
const responder = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { ...CORS, "Content-Type": "application/json" } });

/* TOKEN DA GARMIN. Desde 30/11/2026 o endpoint de token responde HTTP 500 à chave do dono quando o pedido SAI DO SUPABASE (chave falsa recebe 401, então o endpoint está no ar);
   o mesmo pedido feito a partir da Cloudflare devolve 200 (prova de 05/12/2026, docs/garmin-token-worker.md). Por isso o token vem PRIMEIRO do Worker rac-garmin-token, com pedido
   assinado (ECDSA P-256; a privada fica em rac_segredos, chave "garmin_relay"); a chave da Garmin vai só no cabeçalho x-garmin-key, nunca em URL, log ou resposta.
   Se o Worker não existir, não responder ou a Garmin recusar por ele, cai no pedido direto de antes (até 4 tentativas em 5xx/429; 401 e outros 4xx não repetem). */
let caminhoDoToken = "";   // "worker" ou "direto": só para a rotina registrar por onde o token veio (nunca o token em si)
/* URL do Worker: GARMIN_TOKEN_WORKER_URL, ou o mesmo subdomínio da conta do Worker do Inbox (RAC_INBOX_WORKER_URL) com o nome rac-garmin-token. Nunca vai a log. */
function urlDoWorker(): string | null {
  const dir = (Deno.env.get("GARMIN_TOKEN_WORKER_URL") ?? "").trim(); if (dir) return dir.replace(/\/$/, "");
  const ib = (Deno.env.get("RAC_INBOX_WORKER_URL") ?? "").trim(); if (!ib) return null;
  try { const h = new URL(ib).hostname.split("."); if (h.length < 3) return null; h[0] = "rac-garmin-token"; return "https://" + h.join("."); } catch (_) { return null; }
}
async function tokenPeloWorker(key: string): Promise<{ token?: string; erro: string }> {
  const base = urlDoWorker(); if (!base) return { erro: "sem URL do Worker" };
  try {
    const { data } = await admin().from("rac_segredos").select("valor").eq("chave", "garmin_relay").maybeSingle();
    if (!data?.valor?.privada) return { erro: "sem chave de assinatura do Worker" };
    const priv = await crypto.subtle.importKey("jwk", data.valor.privada, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
    const ts = String(Math.floor(Date.now() / 1000));
    const sig = b64u(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, priv, txt("POST /token " + ts)));
    const r = await fetch(base + "/token", { method: "POST", headers: { "x-rac-ts": ts, "x-rac-sig": sig, "x-garmin-key": key }, signal: AbortSignal.timeout(20000) });
    if (!r.ok) return { erro: "Worker respondeu " + r.status };
    const o = await r.json().catch(() => null) as { ok?: boolean; status?: number; token?: string } | null;
    if (o?.ok && typeof o.token === "string" && o.token.trim()) return { token: o.token.trim(), erro: "" };
    return { erro: "Garmin respondeu " + (o?.status ?? "?") + " pelo Worker" };
  } catch (e) { return { erro: "Worker indisponível (" + String((e as Error).message ?? e).slice(0, 80) + ")" }; }
}
async function token(): Promise<string> {
  const key = (Deno.env.get("GARMIN_PERSONAL_API_KEY") ?? "").trim();
  if (!key) throw new Error("falta o segredo GARMIN_PERSONAL_API_KEY");
  const w = await tokenPeloWorker(key);
  if (w.token) { caminhoDoToken = "worker"; return w.token; }
  const pausas = [0, 2000, 5000, 9000];
  let ultimo = "";
  for (let i = 0; i < pausas.length; i++) {
    if (pausas[i]) await new Promise((ok) => setTimeout(ok, pausas[i]));
    try {
      const r = await fetch(BASE + "/personalapitoken-service/personal-api/personal-api-key/token", {
        method: "POST", headers: { Accept: "*/*", Authorization: "ApiKey " + key },
      });
      if (r.status === 401) throw new Error("a Garmin recusou a chave (expirou ou foi apagada?)");
      if (r.ok) { caminhoDoToken = "direto"; return (await r.text()).trim(); }
      ultimo = "Garmin respondeu " + r.status + " ao pedir o token";
      if (r.status < 500 && r.status !== 429) throw new Error(ultimo);
    } catch (e) {
      const m = (e as Error).message ?? String(e);
      if (/recusou a chave|^Garmin respondeu 4(?!29)/.test(m)) throw e;
      ultimo = /^Garmin respondeu/.test(m) ? m : "falha de rede ao pedir o token da Garmin (" + m + ")";
    }
  }
  throw new Error(ultimo + " (direto, após " + pausas.length + " tentativas; Worker: " + w.erro + ")");
}
async function garmin(tok: string, path: string) {
  const r = await fetch(BASE + path, { headers: { Accept: "application/json", Authorization: "Bearer " + tok } });
  if (!r.ok) throw new Error("Garmin respondeu " + r.status + " em " + path.split("?")[0]);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}
const iso = (d: Date) => d.toISOString().slice(0, 10);
const somaDias = (s: string, n: number) => { const d = new Date(s + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
const limpa = (o: Record<string, unknown>) => { for (const k of Object.keys(o)) if (o[k] == null || (typeof o[k] === "object" && !Object.keys(o[k] as object).length)) delete o[k]; return o; };
const n = (v: unknown) => (typeof v === "number" && isFinite(v) ? Math.round(v * 100) / 100 : undefined);

/* um bloco de até 28 dias (limite da Garmin): resumo do dia + sono + VFC, num objeto compacto por data */
async function bloco(tok: string, ini: string, fim: string) {
  const [res, sono, vfc] = await Promise.all([
    garmin(tok, `/usersummary-service/v2/dailysummaries?startDate=${ini}&endDate=${fim}`),
    garmin(tok, `/sleep-service/sleep/dailySleepSummariesByDate?startDate=${ini}&endDate=${fim}`),
    garmin(tok, `/hrv-service/hrv/daily/${ini}/${fim}`),
  ]);
  const dias: Record<string, Record<string, unknown>> = {};
  const dia = (d: string) => (dias[d] = dias[d] || {});
  for (const r of (res?.data ?? [])) {
    const m = r.movement ?? {}, s = m.steps ?? {}, st = r.stress ?? {}, bb = r.bodyBattery ?? {}, hr = r.heartRate ?? {}, im = r.intensityMinutes ?? {}, cal = r.calories ?? {};
    Object.assign(dia(r.calendarDate), limpa({
      passos: n(s.value), metaPassos: n(s.goal), distancia: n(s.distanceInMeters), andares: n(m.floorsAscended?.value),
      fcRepouso: n(hr.restingValue), fcMin: n(hr.minValue), fcMax: n(hr.maxValue),
      estresse: n(st.avgLevel), estresseMax: n(st.maxLevel), estresseAlto: n(st.highStressProportion), descanso: n(st.restProportion),
      bbMin: n(bb.minValue), bbMax: n(bb.maxValue), bbCarga: n(bb.chargedValue), bbGasto: n(bb.drainedValue),
      minModerados: n(im.moderate), minVigorosos: n(im.vigorous), metaMinutos: n(im.goal),
      calorias: n(cal.burnedTotal), caloriasAtivas: n(cal.burnedActive),
      respiracao: n(r.respiration?.avgValue), spo2: n(r.pulseOx?.avgValue),
    }));
  }
  for (const s of (Array.isArray(sono) ? sono : [])) {
    if (s.sleepTimeSeconds == null) continue;
    const sc = s.sleepScores ?? {};
    dia(s.calendarDate).sono = limpa({
      total: n(s.sleepTimeSeconds), profundo: n(s.deepSleepSeconds), leve: n(s.lightSleepSeconds), rem: n(s.remSleepSeconds), acordado: n(s.awakeSleepSeconds),
      nota: n(sc.overall?.value), qualidade: sc.overall?.qualifierKey, despertares: n(s.awakeCount), estresse: n(s.avgSleepStress),
      respiracao: n(s.averageRespirationValue), spo2: n(s.averageSpO2Value),
      inicio: s.sleepStartTimestampLocal ? new Date(s.sleepStartTimestampLocal).toISOString().slice(11, 16) : undefined,
      fim: s.sleepEndTimestampLocal ? new Date(s.sleepEndTimestampLocal).toISOString().slice(11, 16) : undefined,
    });
  }
  for (const v of (vfc?.hrvSummaries ?? [])) {
    dia(v.calendarDate).vfc = limpa({
      noite: n(v.lastNightAvg), semana: n(v.weeklyAvg), pico: n(v.lastNight5MinHigh), status: v.status,
      faixaMin: n(v.baseline?.balancedLow), faixaMax: n(v.baseline?.balancedUpper),
    });
  }
  return dias;
}

const CAMPOS_ATIV: Record<string, string> = {
  distance: "distancia", duration: "duracao", movingDuration: "emMovimento", averageSpeed: "velocidade", maxSpeed: "velocidadeMax",
  averageHR: "fc", maxHR: "fcMax", calories: "calorias", elevationGain: "subida", steps: "passos", lapCount: "voltas",
  activityTrainingLoad: "carga", aerobicTrainingEffect: "efeitoAerobico", anaerobicTrainingEffect: "efeitoAnaerobico",
  vO2MaxValue: "vo2max", averageRunningCadenceInStepsPerMinute: "cadencia", avgStrideLength: "passada", avgPower: "potencia",
  poolLength: "piscina", averageSwolf: "swolf", totalSets: "series", totalReps: "repeticoes",
  moderateIntensityMinutes: "minModerados", vigorousIntensityMinutes: "minVigorosos",
};
function ativ(a: Record<string, any>) {
  const d: Record<string, unknown> = { nome: a.activityName, local: a.locationName, efeito: a.trainingEffectLabel };
  for (const [k, v] of Object.entries(CAMPOS_ATIV)) { const x = n(a[k]); if (x != null) d[v] = x; }
  const z = [1, 2, 3, 4, 5].map((i) => Math.round(a["hrTimeInZone_" + i] ?? 0));
  if (z.some(Boolean)) d.zonas = z;
  if (a.pr) d.recorde = true;
  return { id: a.activityId, inicio: String(a.startTimeLocal).replace(" ", "T"), tipo: a.activityType?.typeKey ?? "outro", dados: limpa(d) };
}

/* ---------- leitor do arquivo .FIT (o formato que o relógio grava), sem dependências ---------- */

/* o .zip que a Garmin entrega tem um único .fit dentro (deflate) */
async function unzipFit(zip: Uint8Array): Promise<Uint8Array> {
  const dv = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
  let eocd = zip.length - 22;
  while (eocd >= 0 && dv.getUint32(eocd, true) !== 0x06054b50) eocd--;
  if (eocd < 0) throw new Error("zip inválido");
  const cd = dv.getUint32(eocd + 16, true);
  const metodo = dv.getUint16(cd + 10, true), tamanho = dv.getUint32(cd + 20, true), local = dv.getUint32(cd + 42, true);
  const ini = local + 30 + dv.getUint16(local + 26, true) + dv.getUint16(local + 28, true);
  const dados = zip.subarray(ini, ini + tamanho);
  if (metodo === 0) return dados;
  const ds = new Blob([dados]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(ds).arrayBuffer());
}

type Campo = { num: number; size: number; base: number };
type Def = { global: number; le: boolean; campos: Campo[]; dev: number };
const INVALIDO: Record<number, number> = { 0x00: 0xff, 0x01: 0x7f, 0x02: 0xff, 0x83: 0x7fff, 0x84: 0xffff, 0x85: 0x7fffffff, 0x86: 0xffffffff, 0x0a: 0, 0x8b: 0, 0x8c: 0, 0x07: 0, 0x0d: 0xff };

function ler(dv: DataView, p: number, c: Campo, le: boolean): number | number[] | null {
  const b = c.base & 0x1f, tam = [1, 1, 1, 2, 2, 4, 4, 1, 4, 8, 1, 2, 4, 1, 8, 8, 8][b] ?? 1;
  const um = (q: number): number | null => {
    let v: number;
    switch (b) {
      case 1: v = dv.getInt8(q); break;
      case 3: v = dv.getInt16(q, le); break;
      case 4: case 11: v = dv.getUint16(q, le); break;
      case 5: v = dv.getInt32(q, le); break;
      case 6: case 12: v = dv.getUint32(q, le); break;
      case 8: v = dv.getFloat32(q, le); return isFinite(v) ? v : null;
      default: if (tam === 1) v = dv.getUint8(q); else return null;
    }
    return v === INVALIDO[c.base] ? null : v;
  };
  if (c.size <= tam) return um(p);
  const l: number[] = [];
  for (let q = 0; q + tam <= c.size; q += tam) { const v = um(p + q); if (v != null) l.push(v); }
  return l;
}

function lerFit(buf: Uint8Array) {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const hl = buf[0], fim = hl + dv.getUint32(4, true);
  const defs: Record<number, Def> = {};
  const msgs: Record<number, Record<number, unknown>[]> = {};
  let p = hl, ultimoTs = 0;
  while (p < fim && p < buf.length) {
    const h = buf[p++];
    if (h & 0x80) { // timestamp comprimido
      const def = defs[(h >> 5) & 3]; if (!def) break;
      const off = h & 0x1f, ts = (ultimoTs & ~0x1f) + off + ((off < (ultimoTs & 0x1f)) ? 0x20 : 0); ultimoTs = ts;
      const m: Record<number, unknown> = { 253: ts };
      for (const c of def.campos) { m[c.num] = ler(dv, p, c, def.le); p += c.size; }
      p += def.dev; (msgs[def.global] ||= []).push(m); continue;
    }
    const local = h & 0x0f;
    if (h & 0x40) { // definição
      const le = buf[p + 1] === 0, global = dv.getUint16(p + 2, le), n = buf[p + 4];
      const campos: Campo[] = []; let q = p + 5;
      for (let i = 0; i < n; i++, q += 3) campos.push({ num: buf[q], size: buf[q + 1], base: buf[q + 2] });
      let dev = 0;
      if (h & 0x20) { const nd = buf[q++]; for (let i = 0; i < nd; i++, q += 3) dev += buf[q + 1]; }
      defs[local] = { global, le, campos, dev }; p = q; continue;
    }
    const def = defs[local]; if (!def) break;
    const m: Record<number, unknown> = {};
    for (const c of def.campos) { m[c.num] = ler(dv, p, c, def.le); p += c.size; }
    p += def.dev;
    if (typeof m[253] === "number") ultimoTs = m[253] as number;
    (msgs[def.global] ||= []).push(m);
  }
  return msgs;
}

const SEMI = 180 / 2 ** 31, EPOCA = 631065600; // FIT conta os segundos a partir de 31/12/1989
const num = (v: unknown) => (typeof v === "number" ? v : null);
const r2 = (v: number | null, d = 1) => (v == null ? undefined : Math.round(v * d) / d);
const EXERC: Record<number, string> = { 0: "Supino", 1: "Panturrilha", 2: "Cardio", 3: "Carregamento", 4: "Chop", 5: "Core", 6: "Abdominal", 7: "Rosca", 8: "Levantamento terra", 9: "Crucifixo",
  10: "Elevação de quadril", 11: "Estabilidade de quadril", 12: "Swing", 13: "Hiperextensão", 14: "Elevação lateral", 15: "Flexora", 16: "Elevação de pernas", 17: "Avanço",
  18: "Levantamento olímpico", 19: "Prancha", 20: "Pliometria", 21: "Barra fixa", 22: "Flexão", 23: "Remada", 24: "Desenvolvimento", 25: "Estabilidade de ombro", 26: "Encolhimento",
  27: "Abdominal (sit-up)", 28: "Agachamento", 29: "Corpo inteiro", 30: "Tríceps", 31: "Aquecimento", 32: "Corrida", 65534: "Musculação" };

/* o que a página do treino mostra: série reduzida (até ~600 pontos), rota (até ~1500), voltas, séries e piscinas */
function resumirFit(msgs: Record<number, Record<number, unknown>[]>) {
  const rec = msgs[20] ?? [];
  const t0 = num(rec[0]?.[253]) ?? 0;
  const pts = rec.map((m) => {
    const vel = num(m[73]) ?? num(m[6]), alt = num(m[78]) ?? num(m[2]);
    return {
      t: (num(m[253]) ?? t0) - t0,
      lat: num(m[0]) != null ? num(m[0])! * SEMI : null, lon: num(m[1]) != null ? num(m[1])! * SEMI : null,
      fc: num(m[3]), vel: vel != null ? vel / 1000 : null, alt: alt != null ? alt / 5 - 500 : null,
      cad: num(m[4]), dist: num(m[5]) != null ? num(m[5])! / 100 : null, temp: num(m[13]),
    };
  });
  const passoS = Math.max(1, Math.ceil(pts.length / 600));
  const serie = pts.filter((_, i) => i % passoS === 0 || i === pts.length - 1).map((x) => {
    const o: Record<string, number | undefined> = { t: x.t, fc: r2(x.fc), vel: r2(x.vel, 100), alt: r2(x.alt, 10), cad: r2(x.cad), dist: r2(x.dist), temp: r2(x.temp) };
    for (const k of Object.keys(o)) if (o[k] == null) delete o[k];
    return o;
  });
  const geo = pts.filter((x) => x.lat != null && x.lon != null && Math.abs(x.lat!) > 0.0001);
  const passoR = Math.max(1, Math.ceil(geo.length / 1500));
  const rota = geo.filter((_, i) => i % passoR === 0 || i === geo.length - 1).map((x) => [r2(x.lat, 1e6), r2(x.lon, 1e6), r2(x.vel, 100) ?? null]);
  const voltas = (msgs[19] ?? []).map((m) => {
    const vel = num(m[110]) ?? num(m[13]);
    return { tempo: r2(num(m[8]) != null ? num(m[8])! / 1000 : null), total: r2(num(m[7]) != null ? num(m[7])! / 1000 : null), dist: r2(num(m[9]) != null ? num(m[9])! / 100 : null),
      vel: r2(vel != null ? vel / 1000 : null, 100), fc: num(m[15]) ?? undefined, fcMax: num(m[16]) ?? undefined, cal: num(m[11]) ?? undefined, subida: num(m[21]) ?? undefined };
  });
  const series = (msgs[225] ?? []).filter((m) => m[5] === 1).map((m) => {
    const cat = Array.isArray(m[7]) ? (m[7] as number[])[0] : num(m[7]);
    return { exercicio: cat != null ? EXERC[cat] ?? "Musculação" : "Musculação", cat: cat ?? undefined, reps: num(m[3]) ?? undefined, peso: num(m[4]) != null ? r2(num(m[4])! / 16, 10) : undefined,
      tempo: r2(num(m[0]) != null ? num(m[0])! / 1000 : null) };
  });
  const piscinas = (msgs[101] ?? []).filter((m) => m[12] === 1).length || undefined;
  return { inicio: t0 ? new Date((t0 + EPOCA) * 1000).toISOString() : undefined, serie, rota, voltas, series, piscinas };
}

/* ---------- sincronização (usada pelo site e pela rotina diária) ---------- */
type Sb = ReturnType<typeof createClient>;
/* DS-4.2: NENHUM corte por data e NENHUMA exclusão. A função guarda tudo o que a Garmin devolve e nunca apaga linhas do relógio
   (garmin_dia e garmin_ativ). De quem é cada registro (marco de propriedade, 01/01/2026, pela data do evento) é decidido só na leitura
   (NUCLEO.sauClassificar, no site); o legado continua no banco e no backup.
   Dois modos opcionais, usados na recuperação do histórico e sempre pedidos pelo dono pelo site:
     somenteNovos: true  só insere o que ainda não existe (ignora duplicados); NUNCA sobrescreve uma linha que já está no banco
     apenasContar: true  não grava nada: só conta, por mês, o que a Garmin devolve e quanto já está no banco */
type PorMes = Record<string, { garmin: number; novos: number }>;
const mesDe = (s: unknown) => String(s).slice(0, 7);
const contaMes = (m: PorMes, k: string, novo: boolean) => { const o = (m[k] ||= { garmin: 0, novos: 0 }); o.garmin++; if (novo) o.novos++; };
/* atividades em páginas de 100, da mais nova para a mais antiga; para quando acha uma página toda conhecida (a menos que "completo") */
async function sincAtiv(sb: Sb, tok: string, uid: string | null, corpo: Record<string, unknown>) {
  let inicio = Number(corpo.inicio ?? 0), salvas = 0, mais = false;
  const somenteNovos = corpo.somenteNovos === true, contar = corpo.apenasContar === true, porMes: PorMes = {};
  for (let i = 0; i < 6; i++) {
    const l = await garmin(tok, `/activitylist-service/activities/search/activities?start=${inicio}&limit=100`);
    if (!Array.isArray(l) || !l.length) { mais = false; break; }
    const ids = l.map((a: any) => a.activityId);
    let q = sb.from("garmin_ativ").select("id").in("id", ids); if (uid) q = q.eq("user_id", uid);
    const { data: ja } = await q;
    const conhecidos = new Set((ja ?? []).map((x: any) => Number(x.id)));
    const todas = l.map((a: any) => (uid ? { user_id: uid, ...ativ(a) } : ativ(a)));
    for (const a of todas) contaMes(porMes, mesDe(a.inicio), !conhecidos.has(Number(a.id)));
    const linhas = somenteNovos ? todas.filter((a: any) => !conhecidos.has(Number(a.id))) : todas;
    if (!contar && linhas.length) {
      const { error } = await sb.from("garmin_ativ").upsert(linhas, somenteNovos ? { onConflict: "user_id,id", ignoreDuplicates: true } : undefined);
      if (error) throw error;
    }
    salvas += contar ? 0 : linhas.length; inicio += l.length;
    mais = l.length === 100 && !(corpo.completo !== true && conhecidos.size === ids.length);
    if (!mais) break;
  }
  return { salvas, mais, inicio, ...(contar || somenteNovos ? { porMes } : {}) };
}
/* dias: continua de onde parou (refaz os 2 últimos dias, que ainda mudam); a 1ª vez volta um ano. "desde" e "ate" limitam a janela */
async function sincDias(sb: Sb, tok: string, uid: string | null, corpo: Record<string, unknown>, hoje: string, blocos = 4) {
  const somenteNovos = corpo.somenteNovos === true, contar = corpo.apenasContar === true, limite = (corpo.ate as string) ?? hoje, porMes: PorMes = {};
  let ini = corpo.desde as string | undefined;
  if (!ini) {
    let q = sb.from("garmin_dia").select("data").order("data", { ascending: false }).limit(1); if (uid) q = q.eq("user_id", uid);
    const { data: ult } = await q;
    ini = ult?.[0]?.data ? somaDias(ult[0].data, -2) : somaDias(hoje, -364);
  }
  let salvos = 0;
  for (let i = 0; i < blocos && ini <= limite; i++) {
    let fim = somaDias(ini, 27); if (fim > limite) fim = limite;
    const dias = await bloco(tok, ini, fim);
    if (fim === hoje) {
      const f = await garmin(tok, `/fitnessage-service/fitnessage/v2/${hoje}`).catch(() => null);
      if (f?.fitnessAge) (dias[hoje] = dias[hoje] || {}).idadeFitness = limpa({ fitness: n(f.fitnessAge), real: n(f.chronologicalAge), possivel: n(f.achievableFitnessAge) });
    }
    let linhas = Object.entries(dias).filter(([, d]) => Object.keys(d).length)
      .map(([data, dados]) => ({ ...(uid ? { user_id: uid } : {}), data, dados, atualizado: new Date().toISOString() }));
    if (somenteNovos || contar) {
      let e = sb.from("garmin_dia").select("data").gte("data", ini).lte("data", fim); if (uid) e = e.eq("user_id", uid);
      const { data: ex } = await e;
      const existentes = new Set((ex ?? []).map((x: any) => x.data));
      for (const l of linhas) contaMes(porMes, mesDe(l.data), !existentes.has(l.data));
      if (somenteNovos) linhas = linhas.filter((l) => !existentes.has(l.data));
    }
    if (!contar && linhas.length) {
      const { error } = await sb.from("garmin_dia").upsert(linhas, somenteNovos ? { onConflict: "user_id,data", ignoreDuplicates: true } : undefined);
      if (error) throw error;
    }
    salvos += contar ? 0 : linhas.length; ini = somaDias(fim, 1);
  }
  return { salvos, mais: ini <= limite, desde: ini, ...(contar || somenteNovos ? { porMes } : {}) };
}

/* Extras do dia (Lote 2, endpoints oficiais da Personal API): batimentos e SpO₂ por data; estresse, Body Battery e peso por intervalo (uma consulta por janela
   de até 28 dias, nunca uma por dia). Só ACRESCENTA chaves em garmin_dia.dados.extras (fc, estresse, bb, spo2, peso); nunca apaga nem troca o que já existe, nunca
   grava resposta vazia e só mexe em dias que já têm linha. Training Status e Training Readiness NÃO são chamados (a API pessoal não os documenta). Cada consulta é
   isolada: a que falha vira "estado" e não derruba as outras. HTTP 204 e corpo vazio = "sem dado", diferente de erro.
   corpo: desde (padrão: ontem), ate (padrão: hoje), refazer (relê dias que já têm extras), sondar (não grava nada; devolve estado e estrutura, só nomes e tipos) */
type Consulta = { estado: string; dados: unknown };
async function consultar(tok: string, path: string): Promise<Consulta> {
  try {
    const r = await fetch(BASE + path, { headers: { Accept: "application/json", Authorization: "Bearer " + tok } });
    if (r.status === 204) return { estado: "sem dado", dados: undefined };
    if (!r.ok) return { estado: "erro " + r.status, dados: undefined };
    const t = await r.text();
    if (!t.trim()) return { estado: "sem dado", dados: undefined };
    const dados = JSON.parse(t);
    return { estado: dados == null || (Array.isArray(dados) && !dados.length) ? "sem dado" : "ok", dados };
  } catch (_) { return { estado: "falha de rede", dados: undefined }; }
}
async function sincExtras(sb: Sb, tok: string, uid: string | null, corpo: Record<string, unknown>, hoje: string) {
  const sondar = corpo.sondar === true, refazer = corpo.refazer === true;
  const estado: Record<string, Record<string, number>> = {}, forma: Record<string, unknown> = {};
  const conta = (k: string, r: string) => { const o = (estado[k] ||= {}); o[r] = (o[r] ?? 0) + 1; };
  const tenta = async (k: string, path: string) => { const c = await consultar(tok, path); conta(k, c.estado); if (sondar && !forma[k]) forma[k] = formato(c.dados); return c.dados; };
  const indisponiveis = [...INDISPONIVEIS];
  if (sondar) {
    /* sondagem: só endpoints documentados, 1 dia e 1 intervalo curto; os 3 conjuntos que o RAC já coleta entram só para mostrar os campos que existem */
    const dia = somaDias(hoje, -1), ini = somaDias(hoje, -3);
    await Promise.all([
      tenta("fc", CAMINHOS.fc(dia)), tenta("spo2", CAMINHOS.spo2(dia)), tenta("estresse", CAMINHOS.estresse(ini, dia)), tenta("bb", CAMINHOS.bb(ini, dia)),
      tenta("peso", CAMINHOS.peso(somaDias(hoje, -30), dia)), tenta("vo2max_so_sondagem", CAMINHOS.vo2(ini, dia)),
      tenta("ja_coletado_resumo_diario", `/usersummary-service/v2/dailysummaries?startDate=${ini}&endDate=${dia}`),
      tenta("ja_coletado_sono", `/sleep-service/sleep/dailySleepSummariesByDate?startDate=${ini}&endDate=${dia}`),
      tenta("ja_coletado_vfc", `/hrv-service/hrv/daily/${ini}/${dia}`),
    ]);
    return { salvos: 0, mais: false, desde: somaDias(hoje, 1), estado, indisponiveis, formato: forma };
  }
  const ini = (corpo.desde as string) ?? somaDias(hoje, -1), limite = (corpo.ate as string) ?? hoje;
  let fim = somaDias(ini, JANELA_DIAS - 1); if (fim > limite) fim = limite;
  let q = sb.from("garmin_dia").select("data,dados").gte("data", ini).lte("data", fim).order("data"); if (uid) q = q.eq("user_id", uid);
  const { data: linhas, error } = await q; if (error) throw error;
  const dias = ((linhas ?? []) as { data: string; dados: Record<string, any> }[])
    .filter((l) => refazer || l.data >= somaDias(hoje, -2) || !l.dados?.extras);
  let salvos = 0;
  if (dias.length) {
    const a = dias[0].data, b = dias[dias.length - 1].data;
    const [es, bb, ps, sn] = await Promise.all([tenta("estresse", CAMINHOS.estresse(a, b)), tenta("bb", CAMINHOS.bb(a, b)), tenta("peso", CAMINHOS.peso(a, b)), tenta("sono", CAMINHOS.sono(a, b))]);
    const estresse = lerEstresseIntervalo(es), bateria = lerBodyBatteryIntervalo(bb), peso = lerPeso(ps), sonoDet = lerSonoIntervalo(sn);
    for (let i = 0; i < dias.length; i += 4) {          // as consultas por data, 4 por vez, com pausa (a Garmin limita pedidos seguidos)
      if (i) await new Promise((ok) => setTimeout(ok, 500));
      await Promise.all(dias.slice(i, i + 4).map(async (l) => {
        const [fc, sp] = await Promise.all([tenta("fc", CAMINHOS.fc(l.data)), tenta("spo2", CAMINHOS.spo2(l.data))]);
        const ex: Record<string, unknown> = {};
        const poe = (k: string, v: unknown) => { if (v !== undefined) ex[k] = v; };
        poe("fc", fc ? lerFcDia(fc, l.data) : undefined); poe("spo2", sp ? lerSpo2Dia(sp) : undefined);
        poe("estresse", estresse[l.data]); poe("bb", bateria[l.data]); poe("peso", peso[l.data]); poe("sono", sonoDet[l.data]);
        if (!Object.keys(ex).length) return;
        const dados = { ...l.dados, extras: { ...(l.dados?.extras ?? {}), ...ex, atualizado: hoje } };
        let u = sb.from("garmin_dia").update({ dados, atualizado: new Date().toISOString() }).eq("data", l.data); if (uid) u = u.eq("user_id", uid);
        const { error: e2 } = await u; if (e2) throw e2;
        salvos++;
      }));
    }
  }
  const mais = fim < limite, limitado = Object.values(estado).some((o) => (o["erro 429"] ?? 0) > 0);
  return { salvos, mais, limitado, desde: mais ? somaDias(fim, 1) : somaDias(limite, 1), estado, indisponiveis };
}

/* Rotas simplificadas (Lote 3, mapa geral): para os treinos que ainda não têm linha em garmin_rotas, baixa o arquivo .FIT, tira a rota, reduz a até 150 pontos
   e grava. Treino sem GPS grava a linha com pontos [] (não é pedido de novo). Só ACRESCENTA em garmin_rotas; nunca mexe em garmin_ativ.
   corpo: max (treinos por chamada, padrão 6, no máximo 10). Devolve { salvas, restantes, mais }; o site chama de novo enquanto mais for verdadeiro. */
async function sincRotas(sb: Sb, tok: string, uid: string | null, corpo: Record<string, unknown>) {
  const max = Math.min(Math.max(Number(corpo.max) || 4, 1), 10);   // blocos pequenos: a Garmin limita pedidos seguidos (HTTP 429 em 23/11/2026)
  let qa = sb.from("garmin_ativ").select("id").order("inicio", { ascending: false }).limit(2000); if (uid) qa = qa.eq("user_id", uid);
  let qr = sb.from("garmin_rotas").select("id").limit(5000); if (uid) qr = qr.eq("user_id", uid);
  const [{ data: ativs, error: e1 }, { data: feitas, error: e2 }] = await Promise.all([qa, qr]);
  if (e1) throw e1; if (e2) throw e2;
  const tem = new Set((feitas ?? []).map((x: any) => Number(x.id)));
  const falta = (ativs ?? []).map((x: any) => Number(x.id)).filter((id) => !tem.has(id));
  let salvas = 0, limitado = false; const falhas: string[] = [];
  for (const id of falta.slice(0, max)) {
    try {
      if (salvas) await new Promise((ok) => setTimeout(ok, 900));   // pausa entre downloads
      const r = await fetch(BASE + `/download-service/files/activity/${id}`, { headers: { Authorization: "Bearer " + tok } });
      if (r.status === 429) { limitado = true; falhas.push(id + ": HTTP 429"); break; }
      if (!r.ok) { falhas.push(id + ": HTTP " + r.status); continue; }
      const fit = resumirFit(lerFit(await unzipFit(new Uint8Array(await r.arrayBuffer()))));
      const pontos = simplificarRota(fit.rota);
      const { error } = await sb.from("garmin_rotas").upsert({ ...(uid ? { user_id: uid } : {}), id, pontos, qtd: pontos.length }, { onConflict: "user_id,id" });
      if (error) throw error;
      salvas++;
    } catch (e) { falhas.push(id + ": " + String((e as Error).message ?? e)); }
  }
  const restantes = Math.max(falta.length - salvas, 0);
  return { salvas, restantes, mais: restantes > 0 && salvas > 0 && !limitado, limitado, ...(falhas.length ? { falhas: falhas.slice(0, 5) } : {}) };
}

/* Séries de força (Saúde, Lote 2): para os treinos de força que ainda não têm linha em garmin_series, baixa o .FIT, tira as séries ativas e grava.
   Treino sem série grava series [] (não é pedido de novo). Só ACRESCENTA (nunca sobrescreve: a coluna "ajustes" é do dono). Mesmo ritmo das rotas.
   corpo: max (treinos por chamada, padrão 4, no máximo 10). Devolve { salvas, restantes, mais, limitado }. */
async function sincSeries(sb: Sb, tok: string, uid: string | null, corpo: Record<string, unknown>) {
  const max = Math.min(Math.max(Number(corpo.max) || 4, 1), 10);
  let qa = sb.from("garmin_ativ").select("id").in("tipo", TIPOS_FORCA).order("inicio", { ascending: false }).limit(2000); if (uid) qa = qa.eq("user_id", uid);
  let qs = sb.from("garmin_series").select("id").limit(5000); if (uid) qs = qs.eq("user_id", uid);
  const [{ data: ativs, error: e1 }, { data: feitas, error: e2 }] = await Promise.all([qa, qs]);
  if (e1) throw e1; if (e2) throw e2;
  const tem = new Set((feitas ?? []).map((x: any) => Number(x.id)));
  const falta = (ativs ?? []).map((x: any) => Number(x.id)).filter((id) => !tem.has(id));
  let salvas = 0, limitado = false; const falhas: string[] = [];
  for (const id of falta.slice(0, max)) {
    try {
      if (salvas) await new Promise((ok) => setTimeout(ok, 900));
      const r = await fetch(BASE + `/download-service/files/activity/${id}`, { headers: { Authorization: "Bearer " + tok } });
      if (r.status === 429) { limitado = true; falhas.push(id + ": HTTP 429"); break; }
      if (!r.ok) { falhas.push(id + ": HTTP " + r.status); continue; }
      const series = seriesParaGuardar(resumirFit(lerFit(await unzipFit(new Uint8Array(await r.arrayBuffer())))).series);
      const { error } = await sb.from("garmin_series").upsert({ ...(uid ? { user_id: uid } : {}), id, series, qtd: series.length }, { onConflict: "user_id,id", ignoreDuplicates: true });
      if (error) throw error;
      salvas++;
    } catch (e) { falhas.push(id + ": " + String((e as Error).message ?? e)); }
  }
  const restantes = Math.max(falta.length - salvas, 0);
  return { salvas, restantes, mais: restantes > 0 && salvas > 0 && !limitado, limitado, ...(falhas.length ? { falhas: falhas.slice(0, 5) } : {}) };
}

/* ---------- notificações push (Web Push: VAPID + aes128gcm, RFC 8291/8292), só com WebCrypto ---------- */
const b64u = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const deB64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
const junta = (...l: Uint8Array[]) => { const o = new Uint8Array(l.reduce((s, x) => s + x.length, 0)); let i = 0; for (const x of l) { o.set(x, i); i += x.length; } return o; };
const txt = (s: string) => new TextEncoder().encode(s);
async function hmac(chave: Uint8Array, dados: Uint8Array) {
  const k = await crypto.subtle.importKey("raw", chave, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, dados));
}
/* corpo cifrado para uma inscrição {p256dh, auth} */
async function cifrar(texto: string, p256dh: string, auth: string) {
  const ua = deB64u(p256dh), seg = deB64u(auth);
  const par = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const as = new Uint8Array(await crypto.subtle.exportKey("raw", par.publicKey));
  const uaK = await crypto.subtle.importKey("raw", ua, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaK }, par.privateKey, 256));
  const ikm = await hmac(await hmac(seg, ecdh), junta(txt("WebPush: info\0"), ua, as, new Uint8Array([1])));
  const sal = crypto.getRandomValues(new Uint8Array(16)), prk = await hmac(sal, ikm);
  const cek = (await hmac(prk, txt("Content-Encoding: aes128gcm\0\x01"))).slice(0, 16);
  const nonce = (await hmac(prk, txt("Content-Encoding: nonce\0\x01"))).slice(0, 12);
  const k = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const cif = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, k, junta(txt(texto), new Uint8Array([2]))));
  return junta(sal, new Uint8Array([0, 0, 16, 0, 65]), as, cif);
}
/* chaves VAPID: {publica (base64url, 65 bytes), jwk (privada)} */
async function novasChavesVapid(): Promise<Vapid> {
  const par = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  return { publica: b64u(await crypto.subtle.exportKey("raw", par.publicKey)), jwk: await crypto.subtle.exportKey("jwk", par.privateKey) as JsonWebKey };
}
type Vapid = { publica: string; jwk: JsonWebKey };
async function vapid(endpoint: string, ch: Vapid) {
  const aud = new URL(endpoint).origin, agora = Math.floor(Date.now() / 1000);
  const corpo = b64u(txt(JSON.stringify({ typ: "JWT", alg: "ES256" }))) + "." + b64u(txt(JSON.stringify({ aud, exp: agora + 12 * 3600, sub: "https://raynercarvalho.com.br" })));
  const k = await crypto.subtle.importKey("jwk", ch.jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const ass = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, k, txt(corpo));
  return `vapid t=${corpo}.${b64u(ass)}, k=${ch.publica}`;
}
/* manda para uma inscrição; devolve o status (404/410 = inscrição morta) */
async function enviarPush(insc: { endpoint: string; p256dh: string; auth: string }, msg: unknown, ch: Vapid) {
  if (!servicoDePush(insc.endpoint)) return 0;   /* o endereço vem do aparelho: só vale o dos serviços de push */
  const corpo = await cifrar(JSON.stringify(msg), insc.p256dh, insc.auth);
  const r = await fetch(insc.endpoint, { method: "POST", body: corpo, headers: {
    Authorization: await vapid(insc.endpoint, ch), "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", TTL: "86400", Urgency: "normal" }, redirect: "manual", signal: AbortSignal.timeout(15000) });
  return r.status;
}
/* as chaves VAPID são criadas na primeira vez e ficam na tabela privada rac_segredos (só o servidor lê) */
async function chavesVapid(adm: Sb): Promise<Vapid> {
  const { data } = await adm.from("rac_segredos").select("valor").eq("chave", "vapid").maybeSingle();
  if (data?.valor) return data.valor as Vapid;
  const ch = await novasChavesVapid();
  const { error } = await adm.from("rac_segredos").insert({ chave: "vapid", valor: ch });
  if (error) { const { data: d2 } = await adm.from("rac_segredos").select("valor").eq("chave", "vapid").single(); if (d2?.valor) return d2.valor as Vapid; throw error; }
  return ch;
}
/* manda para os aparelhos inscritos de uma pessoa, SEMPRE pelo carteiro (notif_destinos, 096: preferência da Central de Notificações, registro no sino e casa bloqueada);
   apaga os que o serviço de push diz que não existem mais. "só no RAC" e "bloqueado" = tratado na origem (não repetir). */
type CatNotif = "resumos" | "agenda" | "casa" | "compras" | "sistema";
async function pushPara(adm: Sb, uid: string, msg: { titulo: string; corpo: string; url?: string; tag?: string }, cat: CatNotif, tipo: string) {
  const { data: d, error } = await adm.rpc("notif_destinos", { p_uid: uid, p_cat: cat, p_tipo: tipo, p_titulo: msg.titulo, p_corpo: msg.corpo, p_url: msg.url ?? null });
  if (error) throw error;
  const r = (d ?? {}) as { registro?: number | null; status?: string; motivo?: string; aparelhos?: { id: number; endpoint: string; p256dh: string; auth: string }[] };
  if (r.status === "so_interno") return "só no RAC (" + (r.motivo ?? "push desligado") + ")";
  if (r.status === "bloqueado") return "bloqueado (" + (r.motivo ?? "desligado na Central de Notificações") + ")";
  const l = r.aparelhos ?? [];
  if (!l.length) return "nenhum aparelho com notificações ativas";
  const ch = await chavesVapid(adm), res: number[] = [];
  for (const x of l) {
    const st = await enviarPush(x, msg, ch).catch(() => 0);
    res.push(st);
    if (st === 404 || st === 410) await adm.from("push_inscricoes").delete().eq("id", x.id);
  }
  const ok = res.filter((c) => c >= 200 && c < 300).length;
  if (r.registro != null) await adm.rpc("notif_entregue", { p_registro: r.registro, p_entregues: ok });
  return `${ok} de ${l.length} aparelhos`;
}
/* a origem pergunta antes de montar o aviso: nem push nem sino = nem calcula (desligar na Central impede o processamento) */
async function notifPermitido(adm: Sb, uid: string, cat: CatNotif, tipo: string): Promise<boolean> {
  const { data, error } = await adm.rpc("notif_permitido", { p_uid: uid, p_cat: cat, p_tipo: tipo });
  if (error) throw error;
  const d = (data ?? {}) as { push?: boolean; interno?: boolean };
  return !!(d.push || d.interno);
}
const admin = () => createClient(Deno.env.get("SUPABASE_URL")!, chaveServidor(), { auth: { persistSession: false } });

/* ---------- chuva em Sorocaba hoje (Open-Meteo, previsão por hora, das 6h em diante) ---------- */
async function chuvaDia(dia: string, rotulo: string) {
  const r = await fetch("https://api.open-meteo.com/v1/forecast?latitude=-23.50&longitude=-47.46&hourly=precipitation_probability,precipitation&timezone=America%2FSao_Paulo&forecast_days=2");
  if (!r.ok) throw new Error("Open-Meteo respondeu " + r.status);
  return fraseChuva((await r.json()).hourly as { time: string[]; precipitation_probability: number[]; precipitation: number[] }, dia, rotulo);
}
const chuvaHoje = (hoje: string) => chuvaDia(hoje, "hoje");

/* ---------- resumo da semana (vai no domingo) ---------- */
const hm = (seg: number) => `${Math.floor(seg / 3600)}h${String(Math.round(seg % 3600 / 60)).padStart(2, "0")}`;
async function resumoSemana(adm: Sb, uid: string, hoje: string) {
  const ini = somaDias(hoje, -6), l: string[] = [];
  const { data: at } = await adm.from("garmin_ativ").select("tipo,inicio,dados").eq("user_id", uid).gte("inicio", ini);
  if (at?.length) {
    const km = at.reduce((s, a: any) => s + (a.dados?.distancia ?? 0), 0) / 1000, seg = at.reduce((s, a: any) => s + (a.dados?.duracao ?? 0), 0);
    l.push(`🏃 ${at.length} treino${at.length > 1 ? "s" : ""}${km >= 1 ? ", " + km.toFixed(1).replace(".", ",") + " km" : ""}, ${hm(seg)}`);
  } else l.push("🏃 nenhum treino na semana");
  const { data: dias } = await adm.from("garmin_dia").select("dados").eq("user_id", uid).gte("data", ini).lte("data", hoje);
  const med = (f: (d: any) => number | undefined) => { const v = (dias ?? []).map((x: any) => f(x.dados ?? {})).filter((x): x is number => typeof x === "number"); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  const sono = med((d) => d.sono?.total), passos = med((d) => d.passos), vfc = med((d) => d.vfc?.noite);
  if (sono) l.push(`😴 sono médio ${hm(sono)}${vfc ? " · variabilidade cardíaca " + Math.round(vfc) + " ms" : ""}`);
  if (passos) l.push(`👟 ${Math.round(passos).toLocaleString("pt-BR")} passos por dia`);
  const { data: nt } = await adm.from("notas").select("total").eq("user_id", uid).gte("data", ini).lte("data", hoje);
  if (nt?.length) l.push(`🛒 mercado: R$ ${nt.reduce((s, x: any) => s + Number(x.total || 0), 0).toFixed(2).replace(".", ",")} em ${nt.length} compra${nt.length > 1 ? "s" : ""}`);
  return l;
}

/* ---------- lista de compras: atalhos do iPhone (Siri e a nota compartilhada) e o que deve estar acabando ----------
   Mesmas regras de nucleo.js (previsaoCompras, dividirItens, chaveProduto); a leitura da nota é a cópia gerada nucleo_lista.js, em TypeScript. */
const semAcento = (t: string) => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const chaveProduto = (t: string) => semAcento(t).replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
const mediana = (l: number[]) => { const a = [...l].sort((x, y) => x - y), n = a.length; return n ? (n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2) : 0; };
const diasEntre = (a: string, b: string) => Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 864e5);
type Linha = { data: string; produto: string; quantidade: number };
function previsaoCompras(linhas: Linha[], hoje: string, adiados: Record<string, string>) {
  const por: Record<string, { produto: string; dias: Record<string, number> }> = {}, out: { chave: string; produto: string; r: number; vezes: number; status: string }[] = [];
  for (const x of linhas) { if (!x.produto || !x.data) continue; const k = chaveProduto(x.produto), p = (por[k] ??= { produto: x.produto, dias: {} }); p.dias[x.data] = (p.dias[x.data] ?? 0) + (Number(x.quantidade) || 1); }
  for (const [k, p] of Object.entries(por)) {
    const ds = Object.keys(p.dias).sort(); if (ds.length < 3) continue;
    const iv = ds.slice(1).map((d, i) => diasEntre(ds[i], d));
    const med = Math.max(3, mediana(iv)), qMed = mediana(ds.map((d) => p.dias[d])) || 1, ult = ds[ds.length - 1];
    const esp = med * Math.max(0.5, Math.min(3, p.dias[ult] / qMed)), desde = diasEntre(ult, hoje), r = desde / esp;
    if (desde > Math.max(21, esp * 2.5)) continue;
    if (adiados[k] && adiados[k] > hoje) continue;
    out.push({ chave: k, produto: p.produto, r, vezes: ds.length, status: r >= 0.9 ? "acabando" : r >= 0.7 ? "logo" : "ok" });
  }
  return out.sort((a, b) => Number(b.status === "acabando") - Number(a.status === "acabando") || b.vezes - a.vezes || b.r - a.r);
}
const itemBate = (item: string, produto: string) => {
  const w = chaveProduto(item).split(" ").filter((x) => x.length >= 3 && !/^(de|da|do|das|dos|com|para)$/.test(x)), alvo = " " + chaveProduto(produto) + " ";
  return !!w.length && w.every((x) => alvo.includes(" " + x));
};
const dividirItens = (texto: string) => String(texto ?? "").split(/\s*(?:\n|;|,|\s+e\s+(?=\S))\s*/i)
  .map((x) => x.replace(/^(?:- )?(?:\[[ xX]?\]|[-*•·◦○◯⚪☐])\s*/, "").replace(/[.!]+$/, "").trim()).filter(Boolean)
  .map((x) => x.charAt(0).toUpperCase() + x.slice(1));
/* histórico do Mercado (último ano) direto das tabelas */
async function historicoCompras(adm: Sb, uid: string, hoje: string) {
  const ini = somaDias(hoje, -365);
  const { data: notas } = await adm.from("notas").select("id,data").eq("user_id", uid).gte("data", ini);
  const dataDe: Record<string, string> = {}; for (const n of notas ?? []) dataDe[(n as any).id] = (n as any).data;
  const { data: prods } = await adm.from("produtos").select("id,nome").eq("user_id", uid);
  const nomeDe: Record<string, string> = {}; for (const p of prods ?? []) nomeDe[(p as any).id] = (p as any).nome;
  const linhas: Linha[] = [];
  for (let de = 0; ; de += 1000) {
    const { data, error } = await adm.from("itens").select("nota_id,produto_id,descricao,quantidade").eq("user_id", uid).range(de, de + 999);
    if (error) throw error;
    for (const x of (data ?? []) as any[]) if (dataDe[x.nota_id]) linhas.push({ data: dataDe[x.nota_id], produto: nomeDe[x.produto_id] ?? x.descricao, quantidade: Number(x.quantidade) || 1 });
    if ((data ?? []).length < 1000) break;
  }
  return { linhas, notas: (notas ?? []) as { data: string }[] };
}
async function acabando(adm: Sb, uid: string, hoje: string) {
  const [{ linhas }, { data: abertos }, { data: ad }] = await Promise.all([historicoCompras(adm, uid, hoje),
    adm.from("lista").select("item").eq("user_id", uid).eq("tipo", "compra").eq("feito", false),
    adm.from("pessoal").select("valor").eq("user_id", uid).eq("chave", "acabandoAdiado").maybeSingle()]);
  const ab = (abertos ?? []).map((x: any) => x.item as string);
  return previsaoCompras(linhas, hoje, ((ad as any)?.valor ?? {}) as Record<string, string>)
    .filter((x) => x.status !== "ok" && !ab.some((i) => itemBate(i, x.produto) || chaveProduto(i) === x.chave)).map((x) => x.produto);
}
/* Lote 9: briefing pela Siri. Mesmas fontes do resumo da manhã (a Central de Notificações decide as seções), sem contas nem boletos (montarBriefing) */
async function briefing(adm: Sb, uid: string, hoje: string) {
  const { data: pn } = await adm.from("pessoal").select("valor").eq("user_id", uid).eq("chave", "notificacoes").maybeSingle();
  const sec = secoesDoResumo((pn as any)?.valor);
  const tentar = async <T>(nome: string, f: () => Promise<T>, padrao: T): Promise<T> => {
    try { return await f(); } catch (e) { await adm.from("erros").insert({ user_id: uid, origem: "briefing: " + nome, mensagem: (e as Error).message ?? String(e), aparelho: "servidor" }); return padrao; }
  };
  const [agenda, chuva, acab, capturas, sinais, treino, ia] = await Promise.all([
    sec.compromissos || sec.casa ? tentar("agenda", () => agendaServidor(adm, uid, hoje), [] as Evento[]) : Promise.resolve([] as Evento[]),
    sec.chuva ? tentar("previsao", () => chuvaDia(hoje, "hoje"), null as string | null) : Promise.resolve(null),
    sec.acabando ? tentar("acabando", async () => (await acabando(adm, uid, hoje)).slice(0, 6), [] as string[]) : Promise.resolve([] as string[]),
    sec.caixa ? tentar("caixa", async () => { const { data, error } = await adm.rpc("cap_pendentes", { p_user: uid }); if (error) throw error; return Number(data) || 0; }, 0) : Promise.resolve(0),
    sec.sinais ? tentar("sinais", async () => {
      const { data, error } = await adm.from("sinais").select("entidade").eq("dono", uid).eq("estado", "aberto").in("severidade", ["atencao", "urgente"]).limit(5);
      if (error) throw error; return (data ?? []).map((s: any) => "Monitor: " + s.entidade);
    }, [] as string[]) : Promise.resolve([] as string[]),
    sec.treino ? tentar("treino", async () => {
      const { data } = await adm.from("garmin_ativ").select("tipo,inicio").eq("user_id", uid).gte("inicio", somaDias(hoje, -30)).order("inicio", { ascending: false }).limit(30);
      const t = (data ?? []).find((a: any) => !/^(walking|casual_walking|speed_walking)$/.test(String(a.tipo ?? "")));
      return t ? diasEntre(String((t as any).inicio).slice(0, 10), hoje) : null;
    }, null as number | null) : Promise.resolve(null),
    sec.saudeia ? tentar("saude", async () => {
      const { data } = await adm.from("saude_ia").select("resultado").eq("user_id", uid).eq("tipo", "dia").eq("ref", hoje).maybeSingle();
      return data ? linhaManha((data as any).resultado) : null;
    }, null as string | null) : Promise.resolve(null),
  ]);
  return montarBriefing(filtrarResumo({ dia: hoje, chuva, agenda, acabando: acab, capturas, sinais, diasSemTreino: treino, saudeIA: ia }, sec));
}
/* o que veio do Napper: registros em "bebe" (a chave evita duplicar) e medidas como registro "peso" da Olivia. Dia que já tem uma medida guardada não é tocado: o que a pessoa digitou vale mais */
/* medidas só entram sozinhas quando o arquivo tem cara de bebê (dois tipos de medida) e todas as datas ficam entre o nascimento e hoje; senão, Caixa, e a pessoa importa na tela da Olivia */
/* o arquivo é um CSV do Napper? devolve o que ele traz, ou null */
async function napperLido(a: { tipo: string; pedacos: unknown[] }): Promise<any> {
  if (a.tipo !== "text/csv" && a.tipo !== "text/plain") return null;
  try { return napperArquivo(await new Blob(a.pedacos as BlobPart[]).text()); } catch (_) { return null; }
}
async function napperConfere(adm: Sb, uid: string, nap: { tipo: string; medidas?: any[]; certo?: boolean }): Promise<boolean> {
  if (nap.tipo === "registros") return true;
  if (!nap.certo) return false;
  const { data } = await adm.from("registros").select("data").eq("user_id", uid).eq("quem", "olivia").eq("tipo", "nascimento").order("data").limit(1).maybeSingle();
  const nasc = data ? String((data as any).data).slice(0, 10) : null, hoje = agoraBrasilia(new Date()).dia;
  return !!nasc && (nap.medidas ?? []).every((m) => m.data >= nasc && m.data <= hoje);
}
async function napperGuardar(adm: Sb, uid: string, nap: { tipo: string; eventos?: any[]; medidas?: any[] }): Promise<string> {
  if (nap.tipo === "registros") {
    const ev = (nap.eventos ?? []).map((e) => ({ user_id: uid, quem: "olivia", tipo: e.tipo, inicio: e.inicio, fim: e.fim, dados: e.dados, origem: "napper", chave: e.chave }));
    const unicos = [...new Map(ev.map((e) => [e.chave, e])).values()]; let novos = 0;
    for (let i = 0; i < unicos.length; i += 500) {
      const { data, error } = await adm.from("bebe").upsert(unicos.slice(i, i + 500), { onConflict: "user_id,chave", ignoreDuplicates: true }).select("id");
      if (error) throw error; novos += (data ?? []).length;
    }
    return novos ? `Napper: ${novos} registro${novos > 1 ? "s novos guardados" : " novo guardado"} na Olivia.` : "Napper: nada novo, tudo já estava no RAC.";
  }
  const med = nap.medidas ?? [];
  const { data: ja, error } = await adm.from("registros").select("data").eq("user_id", uid).eq("quem", "olivia").eq("tipo", "peso").in("data", med.map((m) => m.data));
  if (error) throw error;
  const tem = new Set((ja ?? []).map((x: any) => String(x.data).slice(0, 10))), novas = med.filter((m) => !tem.has(m.data));
  if (!novas.length) return "Napper: nenhuma medida nova, todas já estavam no RAC.";
  const { error: e2 } = await adm.from("registros").insert(novas.map((m) => ({ user_id: uid, criado_por: uid, quem: "olivia", tipo: "peso", data: m.data, titulo: "Peso e medidas",
    valor: m.peso ? String(m.peso).replace(".", ",") : null, dados: { ...(m.altura ? { altura: m.altura } : {}), ...(m.cabeca ? { cabeca: m.cabeca } : {}), origem: "napper" } })));
  if (e2) throw e2;
  const u = novas[novas.length - 1], br = (v: number, s: string) => String(v).replace(".", ",") + " " + s;
  return `Napper: ${novas.length} medida${novas.length > 1 ? "s novas" : " nova"} da Olivia. A mais recente, de ${dBR(u.data)}: ${[u.peso && br(u.peso, "kg"), u.altura && br(u.altura, "cm"), u.cabeca && "cabeça " + br(u.cabeca, "cm")].filter(Boolean).join(", ")}.`;
}
/* a confirmação que o iPhone não mostra (dono, 22/12/2026): um aviso no celular, sem os números na tela bloqueada, e o resultado do último arquivo na tela da Olivia
   (pessoal.napperUltimo). O arquivo já foi guardado: falhar aqui só vai para o registro de erros. */
async function napperAvisar(adm: Sb, uid: string, texto: string, ok: boolean) {
  try {
    const { error } = await adm.from("pessoal").upsert({ user_id: uid, chave: "napperUltimo", valor: { quando: new Date().toISOString(), texto, ok }, atualizado: new Date().toISOString() }, { onConflict: "user_id,chave" });
    if (error) throw error;
    await pushPara(adm, uid, { titulo: ok ? "Napper: arquivo recebido" : "Napper: confira o arquivo", corpo: texto.replace(/^Napper: /, "").replace(/ A mais recente, de .*$/, ""), url: ok ? "./#olivia" : "./#captura", tag: "napper" }, "casa", "napper");
  } catch (e) { await adm.from("erros").insert({ user_id: uid, origem: "atalho: aviso do Napper", mensagem: (e as Error).message ?? String(e), aparelho: "servidor" }); }
}
/* lembretes com hora (107): o job rac-lembretes só chama quando há algum devido. A marca vem depois do envio. */
const TIPOS_ROTINA = ["rotina", "garmin_repescagem", "backup", "backup_drive", "backup_drive_arquivos", "lembretes", "resumo", "garmin_series"];
async function lembretesComHora(adm: Sb, uid: string): Promise<string[]> {
  const { data, error } = await adm.rpc("lembretes_devidos", { p_uid: uid });
  if (error) throw error;
  const devidos = (data ?? []) as { chave: string; t: string; data: string; hora: string }[], res: string[] = [];
  if (!devidos.length) return res;
  const { data: m, error: e1 } = await adm.from("pessoal").select("valor").eq("user_id", uid).eq("chave", "lembretesAvisados").maybeSingle();
  if (e1) throw e1;
  const limite = iso(new Date(Date.now() - 7 * 864e5)), feitos: Record<string, string> = {};
  for (const [k, v] of Object.entries(((m as any)?.valor?.feitos ?? {}) as Record<string, string>)) if (String(v) >= limite) feitos[k] = v;   /* a marca só precisa durar mais que a janela */
  const tentativas: Record<string, number> = { ...((m as any)?.valor?.tentativas ?? {}) };
  for (const k of Object.keys(tentativas)) if (!devidos.some((l) => l.chave === k)) delete tentativas[k];
  for (const l of devidos) {
    let r = "falhou";
    try { r = await pushPara(adm, uid, { titulo: l.t, corpo: lembAvisoCorpo(l, agoraBrasilia(new Date()).dia), url: "./#agenda", tag: "lembrete-" + l.chave }, "agenda", "lembrete"); } catch (e) {   /* um que falha não segura os outros */
      await adm.from("erros").insert({ user_id: uid, origem: "rotina: lembrete com hora", mensagem: (e as Error).message ?? String(e), aparelho: "servidor" });
    }
    res.push(r);
    /* não chegou a nenhum aparelho: tenta de novo nas próximas voltas, até 3 vezes no total */
    if (lembreteTentaDeNovo(r, tentativas[l.chave] ?? 0)) tentativas[l.chave] = (tentativas[l.chave] ?? 0) + 1;
    else { feitos[l.chave] = new Date().toISOString(); delete tentativas[l.chave]; }
    const { error: e2 } = await adm.from("pessoal").upsert({ user_id: uid, chave: "lembretesAvisados", valor: { feitos, tentativas }, atualizado: new Date().toISOString() }, { onConflict: "user_id,chave" });
    if (e2) throw e2;
  }
  return res;
}
/* Calendário do iPhone (Lote 7 da excelência): GET ?cal=<segredo>, sem login, porque o app Calendário só sabe abrir um endereço. O segredo tem 256 bits, é comparado pela impressão
   digital guardada em pessoal.calendario e o código nunca o põe em log nem na resposta (o registro de acessos da plataforma guarda a URL: não compartilhe esse registro; trocar o endereço invalida o antigo). Só leitura; contas e boletos não saem (agendaCalendario). Segredo errado ou desligado: 404 igual para todos. */
async function calendario(tok: string): Promise<Response> {
  const nao = () => new Response("não encontrado", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
  if (!/^[A-Za-z0-9_-]{43}$/.test(tok)) return nao();
  const adm = admin(), hash = await sha256hex(tok);
  const { data, error } = await adm.from("pessoal").select("user_id").eq("chave", "calendario").eq("valor->>hash", hash).limit(2);
  if (error) { console.error("calendario: leitura da chave falhou"); return new Response("indisponível", { status: 503, headers: { "Cache-Control": "no-store" } }); }
  if (!data || data.length !== 1) return nao();
  try {
    const agora = new Date(), base = await agendaBase(adm, (data[0] as any).user_id);
    return new Response(agendaCalendario({ hoje: agoraBrasilia(agora).dia, agora: agora.getTime(), ...base }), { status: 200, headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'inline; filename="rac.ics"', "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex", "Referrer-Policy": "no-referrer" } });
  } catch (_) { console.error("calendario: leitura da agenda falhou"); return new Response("indisponível", { status: 503, headers: { "Cache-Control": "no-store", "Retry-After": "900" } }); }   /* 503: o iPhone mantém o que já tinha, em vez de esvaziar */
}
/* pedidos dos atalhos: cabeçalho x-rac-atalho com a chave criada no site (Lista → Siri e a nota do iPhone) */
async function sha256hex(t: string) { return [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map((x) => x.toString(16).padStart(2, "0")).join(""); }
/* ---------- arquivos do atalho "RAC guarda": sobe ao bucket privado, depois cria o item (088/113) ---------- */
const CAP_SEM_ESPACO = "A área de Capturas desta conta ainda não existe: abra o RAC uma vez e tente de novo.";
type ArquivoOk = Extract<ReturnType<typeof arquivoAtalho>, { ok: true }>;
type CapSubido = { id: string; path: string; tipo: string; tamanho: number; hash: string; leitura: Record<string, unknown> | null };
async function capEspaco(adm: Sb, uid: string): Promise<string | null> { const { data, error } = await adm.rpc("cap_atalho_espaco", { p_user: uid }); if (error) throw error; return data as string | null; }
async function capSubir(adm: Sb, uid: string, esp: string, f: ArquivoOk): Promise<CapSubido> {
  const id = crypto.randomUUID(), path = `${esp}/${uid}/${id}/${f.nome}`, hash = await hashArquivo(f.pedacos), leitura = leituraFoto(f.tipo, f.pedacos[0], memExif);
  const up = await adm.storage.from("captura").upload(path, f.pedacos.length === 1 ? f.pedacos[0] : new Blob(f.pedacos as BlobPart[], { type: f.tipo }), { contentType: f.tipo, upsert: false });
  if (up.error) throw up.error;
  return { id, path, tipo: f.tipo, tamanho: f.tamanho, hash, leitura };
}
async function capCriarItem(adm: Sb, uid: string, s: CapSubido, nome: string, texto: string) {
  const { data: r, error } = await adm.rpc("cap_atalho_arquivo", { p_user: uid, p_id: s.id, p_texto: texto, p_anexo: { path: s.path, nome, tipo: s.tipo, tamanho: s.tamanho, hash: s.hash, leitura: s.leitura } });
  const x = (r ?? {}) as { ok?: boolean; erro?: string; recentes?: number; ja_guardado?: JaGuardado };
  if (error || !x.ok || x.ja_guardado) {   /* o mesmo conteúdo já está no RAC (113): a cópia que acabou de subir sai */
    await adm.storage.from("captura").remove([s.path]); if (error) throw error; }
  return { id: s.id, leitura: s.leitura, ok: !!x.ok, erro: x.erro ?? "erro", recentes: x.recentes ?? 1, ja: x.ja_guardado ?? null };
}
/* o aviso que abre no item (categoria casa, tipo guarda); falhar aqui não desfaz nada: o arquivo já está guardado */
async function capAvisar(adm: Sb, uid: string, g: { id: string; leitura: Record<string, unknown> | null; recentes: number }) {
  try { await pushPara(adm, uid, avisoGuardado(g.id, !!g.leitura, g.recentes), "casa", "guarda"); } catch (e) { await adm.from("erros").insert({ user_id: uid, origem: "atalho: aviso da Caixa", mensagem: (e as Error).message ?? String(e), aparelho: "servidor" }); }
}
/* vários de uma vez: até 3 sobem juntos (e no máximo 20 MB, pela memória); um arquivo com problema não derruba os outros */
function envioDeArquivos(adm: Sb, uid: string) {
  /* arquivo do Napper no meio dos outros (os dois CSVs numa vez só): espera o fim do envio na memória e entra direto na Olivia, como no envio de um arquivo; não gravou, segue para a Caixa */
  const doNapper: { f: Parameters<typeof capSubir>[3]; nap: any; ordem: number }[] = [];
  const subidos: (CapSubido & { ordem: number })[] = [], falhas: string[] = [], indo = new Map<Promise<void>, number>(); let n = 0, esp: Promise<string | null> | null = null;
  const errou = async (e: unknown) => { falhas.push("não consegui guardar."); await adm.from("erros").insert({ user_id: uid, origem: "atalho: vários arquivos", mensagem: (e as Error).message ?? String(e), aparelho: "servidor" }); };
  const peso = () => [...indo.values()].reduce((s, x) => s + x, 0);
  return {
    receber: async (l: ArquivoLido) => {
      const ordem = n++, f = arquivoAtalho(l, "arquivo-" + (ordem + 1)); if (!f.ok) { falhas.push(CAP_ARQ_MSG[f.erro]); return; }
      const nap = f.tamanho <= 5 * 1024 * 1024 && doNapper.length < 4 ? await napperLido(f) : null; if (nap) { doNapper.push({ f, nap, ordem }); return; }
      while (indo.size && (indo.size >= 3 || peso() + f.tamanho > 20 * 1024 * 1024)) await Promise.race(indo.keys());
      const p: Promise<void> = (async () => { const e = await (esp ??= capEspaco(adm, uid)); if (!e) { falhas.push(CAP_SEM_ESPACO); return; } subidos.push({ ...await capSubir(adm, uid, e, f), ordem }); })().catch(errou).finally(() => { indo.delete(p); });
      indo.set(p, f.tamanho);
    },
    desfazer: async () => { await Promise.all(indo.keys()); if (subidos.length) await adm.storage.from("captura").remove(subidos.map((s) => s.path)); },
    concluir: async (corpo: Record<string, unknown>) => {
      await Promise.all(indo.keys());
      const napper: string[] = [];
      for (const { f, nap, ordem } of doNapper) {
        try { if (await napperConfere(adm, uid, nap)) { napper.push(await napperGuardar(adm, uid, nap)); continue; } } catch (e) { await adm.from("erros").insert({ user_id: uid, origem: "atalho: Napper", mensagem: (e as Error).message ?? String(e), aparelho: "servidor" }); }
        try { const e = await (esp ??= capEspaco(adm, uid)); if (e) subidos.push({ ...await capSubir(adm, uid, e, f), ordem }); else falhas.push(CAP_SEM_ESPACO); } catch (e) { await errou(e); }
      }
      if (napper.length) await napperAvisar(adm, uid, napper.join(" ").replace(/ Napper: /g, " "), true);
      const nomes = nomesDe((corpo.arquivo as Record<string, unknown> | undefined)?.nome), texto = String(corpo.texto ?? "").slice(0, 2000), feitos: Awaited<ReturnType<typeof capCriarItem>>[] = []; let repetidos = 0;
      subidos.sort((a, b) => a.ordem - b.ordem);
      for (let i = 0; i < subidos.length; i += 5) await Promise.all(subidos.slice(i, i + 5).map(async (s) => {
        try { const g = await capCriarItem(adm, uid, s, nomeSeguro(nomes[s.ordem] ?? "arquivo-" + (s.ordem + 1), s.tipo), texto); if (g.ja) repetidos++; else if (g.ok) feitos.push(g); else falhas.push("não consegui guardar (" + g.erro + ")."); } catch (e) { await errou(e); }
      }));
      if (feitos.length) await capAvisar(adm, uid, feitos.reduce((a, b) => b.recentes > a.recentes ? b : a));
      return { leituras: feitos.map((g) => g.leitura), falhas, repetidos, texto, napper };
    },
  };
}
async function atalho(req: Request) {
  const adm = admin(); let corpo: Record<string, unknown> = {};
  const resp = (m: string, st = 200) => corpo.formato === "json" ? responder({ ok: st < 300, mensagem: m }, st)
    : new Response(m, { status: st, headers: { ...CORS, "Content-Type": "text/plain; charset=utf-8" } });
  const tok = (req.headers.get("x-rac-atalho") ?? "").trim(), hash = await sha256hex(tok);
  const { data: ps } = await adm.from("pessoal").select("user_id,valor").eq("chave", "atalho");
  const dono = tok.length >= 20 ? (ps ?? []).find((x: any) => x.valor?.hash === hash) as { user_id: string } | undefined : undefined;
  if (!dono) { await descartar(req.body); return resp("Chave do atalho inválida. Crie outra no site: Lista → Siri e a nota do iPhone.", 401); }
  const uid = dono.user_id, hoje = iso(new Date(Date.now() - 3 * 3600e3));
  /* a chave é conferida antes de ler o corpo. Com vários arquivos, cada um sobe ao bucket enquanto os seguintes ainda chegam; o item só nasce no fim, quando se sabe o nome e a observação */
  const envio = envioDeArquivos(adm, uid), lido = await lerPedido(req.body, envio.receber);
  corpo = lido.corpo;
  if (lido.varios > 1 || (lido.varios && lido.incompleto)) {
    if (!lido.incompleto && corpo.tipo !== "captura") { await envio.desfazer(); return resp("Pedido desconhecido.", 400); }
    const x = await envio.concluir(corpo); return resp([...x.napper, fraseVarios(x.leituras, x.falhas, x.repetidos, x.texto, lido.incompleto ? lido.varios : 0)].filter(Boolean).join(" "), x.leituras.length || x.repetidos || x.napper.length ? 200 : 400);
  }
  if (lido.incompleto) return resp("O envio não chegou inteiro. Tente de novo; cada arquivo pode ter até 25 MB.", 400);
  const { data: abertos } = await adm.from("lista").select("item").eq("user_id", uid).eq("tipo", "compra").eq("feito", false);
  const ja = new Set((abertos ?? []).map((x: any) => chaveProduto(x.item)));
  const inserir = async (itens: string[]) => {
    const novos: string[] = [];
    for (const i of itens) { const k = chaveProduto(i); if (k && !ja.has(k)) { ja.add(k); novos.push(i.slice(0, 200)); } }
    if (novos.length) { const { error } = await adm.from("lista").insert(novos.map((item) => ({ user_id: uid, criado_por: uid, tipo: "compra", item }))); if (error) throw error; }
    return novos;
  };
  if (corpo.tipo === "lista_add") {
    const n = await inserir(dividirItens(String(corpo.texto ?? "")));
    return resp(n.length ? "Na lista: " + n.join(", ") + "." : "Já estava tudo na lista.");
  }
  if (corpo.tipo === "lista_notas") {
    /* a nota manda (111): entra, marca, desmarca e sai conforme ela. Texto vazio, de outra nota ou grande demais não muda nada */
    const texto = String(corpo.texto ?? ""), nota = notaLista(texto) as { valida: boolean; itens: { chave: string; item: string; secao: string; feito: boolean; ordem: number }[] };
    if (!nota.valida || texto.length > 60000 || nota.itens.length > 500) return resp(nota.valida ? "A nota é grande demais para eu ler. A Lista do RAC ficou como estava." : "Não achei a lista nessa nota. A Lista do RAC ficou como estava.", 400);
    const { data: soltos, error: eS } = await adm.from("lista").select("id,item,qtd").eq("user_id", uid).eq("tipo", "compra").eq("feito", false).is("nota_chave", null);
    if (eS) throw eS;
    /* o mesmo item posto pelo RAC vira o da nota; "Leite" com quantidade 2 volta da nota como "Leite 2" (Copiar para colar) */
    const adota = new Map<string, { adota: string; sem_qtd?: boolean }>();
    for (const x of (soltos ?? []) as any[]) { adota.set(chaveProduto(x.item), { adota: x.id }); if (x.qtd) adota.set(chaveProduto(x.item + " " + x.qtd), { adota: x.id, sem_qtd: true }); }
    const { data: r, error } = await adm.rpc("lista_nota_sincronizar", { p_user: uid, p_itens: nota.itens.map((i) => ({ ...i, ...(adota.get(i.chave) ?? {}) })) });
    if (error) throw error;
    const x = r as { novos: number; mudaram: number; sairam: number; abertos: number }, quando = new Date().toISOString();
    const { error: eP } = await adm.from("pessoal").upsert({ user_id: uid, chave: "notaLista", valor: { quando, itens: nota.itens.length, abertos: x.abertos }, atualizado: quando }, { onConflict: "user_id,chave" });
    if (eP) throw eP;
    const p = [x.novos ? `${x.novos} novo${x.novos > 1 ? "s" : ""}` : "", x.mudaram ? `${x.mudaram} com a marca trocada` : "", x.sairam ? `${x.sairam} fora da nota` : ""].filter(Boolean);
    return resp(`Lista do RAC igual à nota: ${x.abertos} a comprar${p.length ? " (" + p.join(", ") + ")" : ", nada mudou"}.`);
  }
  if (corpo.tipo === "lista_para_nota") {
    /* o caminho de volta (30/12/2026): recebe o texto da nota e devolve o que falta nela. Só lê a Lista; quem escreve na nota é o iPhone, e a baixa vem na próxima leitura (lista_notas) */
    const texto = String(corpo.texto ?? ""), vazio = (mensagem: string) => responder({ ok: false, itens: [], mensagem });
    if (texto.length > 60000) return vazio("A nota é grande demais para eu ler. Nada foi acrescentado.");
    const [l, p] = await Promise.all([
      adm.from("lista").select("id,item,qtd").eq("user_id", uid).eq("tipo", "compra").eq("feito", false).is("nota_chave", null).order("criado", { ascending: true }).limit(200),
      adm.from("pessoal").select("chave,valor").eq("user_id", uid).in("chave", ["estoqueAuto", "notaEstoque"])]);
    if (l.error) throw l.error; if (p.error) throw p.error;
    const v = (c: string) => (p.data ?? []).find((x: any) => x.chave === c)?.valor, r = notaFalta(texto, l.data ?? [], v("estoqueAuto") ?? {}, v("notaEstoque")?.ids ?? []) as { valida: boolean; itens: string[] };
    if (!r.valida) return vazio("Não achei a lista nessa nota. Nada foi acrescentado.");
    /* a tela só oferece o envio depois que o atalho rodou uma vez */
    const quando = new Date().toISOString(), { error } = await adm.from("pessoal").upsert({ user_id: uid, chave: "notaEnvio", valor: { quando, itens: r.itens.length }, atualizado: quando }, { onConflict: "user_id,chave" });
    if (error) throw error;
    return responder({ ok: true, itens: r.itens, mensagem: r.itens.length ? "Para a nota: " + r.itens.join(", ") + "." : "A nota já tem tudo." });
  }
  if (corpo.tipo === "acabando") return resp((await acabando(adm, uid, hoje)).join("\n"));
  /* briefing por voz (Lote 9): o resumo da manhã sem contas, montado na hora; só leitura, nada gravado. Fontes que falham ficam de fora em silêncio para a Siri (vão para erros) */
  if (corpo.tipo === "briefing") return resp(await briefing(adm, uid, hoje));
  /* captura por voz ("E aí Siri, RAC anota"): o texto vai para a Caixa de entrada de quem criou a chave, como item pendente (085, cap_atalho_criar) */
  /* arquivo ou foto pela folha de compartilhar ("RAC guarda", Entrega 5): grava no bucket privado "captura" na pasta do espaço pessoal e cria o item (088, cap_atalho_arquivo) */
  if (corpo.tipo === "captura" && corpo.arquivo) {
    const arq = corpo.arquivo as Record<string, unknown>, texto = String(corpo.texto ?? "").slice(0, 2000), nomes = nomesDe(arq.nome), a = arquivoAtalho(lido.unico, nomes[0], arq.tipo);
    if (!a.ok) return resp(CAP_ARQ_MSG[a.erro], a.erro === "grande" ? 413 : 400);
    const esp = await capEspaco(adm, uid);
    if (!esp) return resp(CAP_SEM_ESPACO, 400);
    /* arquivo do Napper (Conta → Exportar → Registros ou Medidas): entra direto na Olivia, sem passar pela Caixa. Formato que não dá para ler com certeza segue para a Caixa, como qualquer outro */
    const nap = await napperLido(a), eraNapper = !!nap;
    if (nap && await napperConfere(adm, uid, nap)) {
      try { const m = await napperGuardar(adm, uid, nap); await napperAvisar(adm, uid, m, true); return resp(m); } catch (e) {   /* não gravou: o arquivo não se perde, segue para a Caixa */
        await adm.from("erros").insert({ user_id: uid, origem: "atalho: Napper", mensagem: (e as Error).message ?? String(e), aparelho: "servidor" });
      }
    }
    const g = await capCriarItem(adm, uid, await capSubir(adm, uid, esp, a), a.nome, texto);
    if (!g.ok) return resp("Não consegui guardar o arquivo (" + g.erro + ").", 400);
    if (g.ja) return resp(fraseRepetido(a.tipo.startsWith("image/"), g.ja, texto));   /* sem aviso no celular: nada novo chegou */
    if (eraNapper) await napperAvisar(adm, uid, "Napper: não consegui ler o arquivo com certeza. Ele ficou em Capturas para você conferir.", false);
    else await capAvisar(adm, uid, g);
    return resp(fraseGuardado(a.nome, g.leitura));
  }
  if (corpo.tipo === "captura") {
    const { data: r, error } = await adm.rpc("cap_atalho_criar", { p_user: uid, p_texto: String(corpo.texto ?? "").slice(0, 2000) });
    if (error) throw error;
    const x = (r ?? {}) as { ok?: boolean; erro?: string; repetido?: boolean };
    if (!x.ok) return resp(x.erro === "vazio" ? "Não ouvi nada para anotar." : "A área de Capturas desta conta ainda não existe: abra o RAC uma vez e tente de novo.", 400);
    return resp(x.repetido ? "Já estava anotado em Capturas." : "Anotado em Capturas do RAC.");
  }
  return resp("Pedido desconhecido.", 400);
}

/* ---------- rotina diária (chamada pelo agendamento do banco, sem ninguém com o site aberto) ---------- */
const dBR = (s: string) => s.slice(8, 10) + "/" + s.slice(5, 7);
/* o que vence (ou passou) perto de hoje, nas mesmas fontes da página Agenda */
/* leitura em páginas de 1000 (o limite do banco por resposta): sem isso, o que passasse da primeira página sumiria em silêncio. A ordem precisa terminar numa coluna única */
async function todasAsLinhas(ler: (de: number, ate: number) => PromiseLike<{ data: any[] | null; error: { message: string } | null }>): Promise<any[]> {
  const out: any[] = [];
  for (let de = 0; ; de += 1000) {
    const { data, error } = await ler(de, de + 999);
    if (error) throw new Error(error.message);
    out.push(...(data ?? [])); if ((data ?? []).length < 1000) return out;
  }
}
/* a regra é a do site: NUCLEO.agendaAviso, na cópia gerada nucleo_agenda.js (scripts/nucleo_servidor.mjs). Aqui só a leitura; falha de leitura estoura, nunca vira agenda vazia */
async function agendaBase(adm: Sb, uid: string) {
  const regs = await todasAsLinhas((de, ate) => adm.from("registros").select("id,quem,tipo,data,titulo,valor,proxima,dados").eq("user_id", uid).order("data", { ascending: false }).order("id").range(de, ate));
  const { data: meds, error: eMed } = await adm.from("medicamentos").select("id,nome,quem,validade,situacao").eq("user_id", uid).in("situacao", ["guardado", "em_uso"]).not("validade", "is", null);
  if (eMed) throw new Error(eMed.message);
  const { data: pes, error: ePes } = await adm.from("pessoal").select("chave,valor").eq("user_id", uid).in("chave", ["mba", "mbaLinks", "mbaFeito", "contas", "assinaturas", "aniversarios", "lembretes", "candidaturas", "ultimoBackup"]);
  if (ePes) throw new Error(ePes.message);
  const pessoal: Record<string, any> = {}; for (const x of pes ?? []) pessoal[x.chave] = x.valor;
  return { regs, meds: meds ?? [], pessoal };
}
async function agendaServidor(adm: Sb, uid: string, hoje: string): Promise<Evento[]> { return agendaAviso({ hoje, ...(await agendaBase(adm, uid)) }) as Evento[]; }
async function telegram(texto: string) {
  const bot = Deno.env.get("TELEGRAM_BOT_TOKEN"), chat = Deno.env.get("TELEGRAM_CHAT_ID");
  if (!bot || !chat) return "sem Telegram configurado";
  const r = await fetch(`https://api.telegram.org/bot${bot}/sendMessage`, { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chat, text: texto, disable_web_page_preview: true }) });
  return r.ok ? "enviado" : "Telegram respondeu " + r.status;
}
/* backup semanal (domingo): as tabelas pessoais num JSON, no cofre privado "backups"; ficam os 8 mais novos.
   A lista vem do catálogo de segurança (seguranca_catalogo.backup, 105), então tabela nova entra sozinha; antes era uma lista fixa de 11. Quem lê é rac_backup_ler, que só
   responde com a senha da rotina: a função garmin continua sem acesso direto às tabelas fechadas para o servidor, e Minhas Finanças e Inbox nem por aqui saem (091 e 051). */
/* Cópia cifrada no Cloudflare R2 (copia.ts). Sem os segredos COPIA_R2_* ou sem a chave do dono: não faz nada e diz por quê */
async function copiaExterna(adm: Sb, uid: string, dia: string, texto: string, falhas: string[]) {
  const c = configR2((k) => Deno.env.get(k));
  const { data, error } = await adm.from("pessoal").select("valor").eq("user_id", uid).eq("chave", "backupChave").maybeSingle(); if (error) throw new Error("leitura da chave da cópia: " + error.message);
  const ch = await chaveValida((data as any)?.valor); if (!ch) { if ((data as any)?.valor) throw new Error("a chave da cópia guardada não é válida; crie outra em Segurança"); return { feita: false, motivo: "chave de recuperação ainda não criada" }; }
  /* com a chave criada, o dono conta com a cópia: não sair é falha, e aparece em Sistema */
  if (!c) throw new Error("faltam os segredos COPIA_R2_* ou estão errados");
  if (falhas.length) throw new Error("o backup de hoje saiu incompleto e não foi copiado");
  return { feita: true, ...(await copiar(c, ch, uid, dia, texto)) };
}
/* pedidos do site (Segurança → Cópia fora do RAC). A porta é o RLS: só passa quem lê a própria linha "backupChave" (o dono; a casa não lê) e cada conta só alcança a própria pasta */
async function copiaPedido(sb: Sb, uid: string, corpo: Record<string, unknown>): Promise<Response> {
  const { data, error } = await sb.from("pessoal").select("valor").eq("user_id", uid).eq("chave", "backupChave").maybeSingle();
  if (error) return responder({ erro: "não consegui conferir a chave da cópia" }, 503);
  const c = configR2((k) => Deno.env.get(k)), ch = await chaveValida((data as any)?.valor);
  if (!ch) return responder({ ok: false, erro: "crie a chave de recuperação primeiro" }, 409);
  if (!c) return corpo.tipo === "copia_estado" ? responder({ ok: true, configurado: false, copias: [] }) : responder({ ok: false, erro: "o R2 ainda não está configurado" }, 409);
  try {
    if (corpo.tipo === "copia_estado") return responder({ ok: true, configurado: true, copias: await listarR2(c, uid) });
    if (corpo.tipo === "copia_baixar") {
      const nome = String(corpo.nome ?? ""); if (!NOME_COPIA.test(nome)) return responder({ ok: false, erro: "nome de cópia inválido" }, 400);
      return new Response(await baixarR2(c, uid, nome) as BodyInit, { status: 200, headers: { ...CORS, "Content-Type": "application/octet-stream", "Cache-Control": "no-store" } });
    }
    /* copia_agora: o backup de domingo mais novo que já está no cofre */
    const adm = admin(), { data: l, error: eL } = await adm.storage.from("backups").list(uid, { sortBy: { column: "name", order: "desc" }, limit: 5 }); if (eL) throw eL;
    const arq = (l ?? []).find((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f.name)); if (!arq) return responder({ ok: false, erro: "ainda não há backup no servidor" }, 409);
    const { data: b, error: eB } = await adm.storage.from("backups").download(`${uid}/${arq.name}`); if (eB || !b) throw new Error("não consegui ler o backup do servidor");
    const texto = await b.text(); if (JSON.parse(texto).falhas?.length) return responder({ ok: false, erro: "o último backup do servidor está incompleto; espere o de domingo" }, 409);
    return responder({ ok: true, copia: await copiar(c, ch, uid, arq.name.slice(0, 10), texto) });
  } catch (e) { return responder({ ok: false, erro: (e as Error).message ?? "falha na cópia" }, 502); }
}
/* ---- cópia no Google Drive do dono, a cada 3 dias (drive.ts, migration 121; docs/seguranca.md) ---- */
/* pedidos do site (Segurança → Cópia no Google Drive). A porta é o RLS, como na cópia do R2: conectar exige ler a própria "backupChave"; desligar, a própria linha de drive_backup
   (assim uma chave de cifra perdida não prende a autorização). A casa não passa em nenhuma das duas, e as funções do banco a recusam de novo */
async function drivePedido(sb: Sb, uid: string, corpo: Record<string, unknown>): Promise<Response> {
  const nao = (erro: string, status = 409) => responder({ ok: false, erro }, status);
  try {
    const adm = admin();
    if (corpo.tipo === "drive_desligar") {
      const { data, error } = await sb.from("drive_backup").select("dono").eq("dono", uid).maybeSingle(); if (error) return nao("não consegui conferir o acesso", 503); if (!data) return nao("o Drive não está conectado");
      const { error: e } = await adm.rpc("drive_remover", { p_dono: uid }); return e ? nao("não consegui desligar agora", 503) : responder({ ok: true });
    }
    const { data, error } = await sb.from("pessoal").select("valor").eq("user_id", uid).eq("chave", "backupChave").maybeSingle(); if (error) return nao("não consegui conferir a chave da cópia", 503);
    if (!(await chaveValida((data as any)?.valor))) return nao("crie a chave de recuperação primeiro, em Cópia fora do RAC");
    const cfg = configDrive((k) => Deno.env.get(k)); if (!cfg) return nao("o Google ainda não está configurado no servidor");
    if (corpo.tipo === "drive_iniciar") {
      const p = await novoPedido(), { error: e } = await adm.rpc("drive_oauth_abrir", { p_dono: uid, p_estado_hash: p.estadoHash, p_verificador: p.verificador });
      return e ? nao("não consegui começar a conexão agora", 503) : responder({ ok: true, url: urlDrive(cfg, p) });
    }
    /* drive_concluir: o código volta uma vez só; nada é guardado sem a permissão do Drive e o refresh token. Token que não serve é descartado, nunca revogado: o Google derrubaria também o Gmail do Inbox */
    const state = String(corpo.state ?? ""), code = String(corpo.code ?? ""); if (!RE_STATE_DRIVE.test(state) || !RE_CODIGO.test(code)) return nao("retorno do Google inválido", 400);
    const { data: verificador, error: eV } = await adm.rpc("drive_oauth_consumir", { p_dono: uid, p_estado_hash: await hashDoEstado(state) }); if (eV || typeof verificador !== "string") return nao("o pedido de conexão expirou; toque em Conectar de novo");
    const t = await trocarCodigo("gmail", cfg, { codigo: code, verificador }, httpReal); if (!t.ok) return nao(t.erro === "oauth_recusado" ? "o Google recusou a conexão; tente de novo" : TEXTO_DRIVE.indisponivel, 502);
    if (!t.escopos.includes(ESCOPO_DRIVE)) return nao(TEXTO_DRIVE.sem_permissao + "; conecte de novo e marque a caixa do Google Drive");
    if (!t.refresh) return nao("o Google não entregou a autorização permanente; tente de novo");
    const conta = await identidade("gmail", t.acesso, httpReal); if (!conta) return nao(TEXTO_DRIVE.indisponivel, 502);
    const OUTRA = "essa é outra conta do Google; para trocar, desligue a atual antes", { data: atual } = await sb.from("drive_backup").select("conta").eq("dono", uid).maybeSingle(); if ((atual as any)?.conta && (atual as any).conta !== conta) return nao(OUTRA, 409);   // antes de criar pasta na conta errada; drive_guardar confere de novo
    /* a pasta já nasce aqui, para a tela dizer na hora se falta ligar a API; só esse caso guarda a conexão sem pasta (a cópia cria depois) */
    let pasta: string | null = null, falta: string | null = null;
    try { pasta = await pastaRac(t.acesso, null); } catch (e) { falta = e instanceof ErroDrive ? e.codigo : "indisponivel"; if (falta !== "api_desligada" && falta !== "indisponivel") return nao(TEXTO_DRIVE[falta as keyof typeof TEXTO_DRIVE], 502); }
    const { error: eG } = await adm.rpc("drive_guardar", { p_dono: uid, p_refresh: t.refresh, p_conta: conta, p_pasta: pasta, p_erro: falta });
    if (eG) return nao(/outra_conta/.test(eG.message) ? OUTRA : "não consegui guardar a autorização agora", 409);
    return responder({ ok: true, conta, falta, projeto: cfg.clientId.split("-")[0] });
  } catch (_) { return nao("não deu certo agora; tente de novo", 500); }   /* sem repetir a exceção: ela pode trazer endereço ou código do Google */
}
/* a rodada: reserva a vez no banco, monta um backup novo (sem tocar no cofre "backups": as 8 cópias de domingo continuam), cifra com a chave pública do dono e envia. Só códigos fechados em "erros" */
async function backupDrive(adm: Sb, uid: string, hoje: string, senha: string): Promise<Response> {
  const { data: vez, error } = await adm.rpc("drive_reservar", { p_segredo: senha, p_uid: uid, p_hoje: hoje }); if (error) { await erroDrive(adm, uid, "não consegui ler a conexão do Drive no banco"); return responder({ ok: false, erro: "banco" }, 500); }
  if (!vez) return responder({ ok: true, drive: "nada a fazer" });
  const v = vez as { refresh: string; pasta: string | null; conectado_em: string };
  const marcar = async (r: Record<string, unknown>) => { const { error: e } = await adm.rpc("drive_marcar", { p_segredo: senha, p_uid: uid, p_conectado: v.conectado_em, p_erro: null, p_pasta: null, p_dia: null, p_nome: null, p_tamanho: null, p_guardadas: null, ...r }); if (e) await erroDrive(adm, uid, "não consegui registrar o resultado da cópia"); };
  let codigo = "interno", texto = "falha inesperada", etapa = "conectar", pasta: string | null = null;
  const parar = (c: string, t: string): never => { codigo = c; texto = t; throw new Error(c); };
  try {
    const cfg = configDrive((k) => Deno.env.get(k)) ?? parar("sem_segredos", "faltam os segredos GOOGLE_OAUTH_*");
    const { data: pc } = await adm.from("pessoal").select("valor").eq("user_id", uid).eq("chave", "backupChave").maybeSingle(), ch = (await chaveValida((pc as any)?.valor)) ?? parar("sem_chave", "falta a chave de recuperação (Segurança, Cópia fora do RAC)");
    const t = await renovarAcesso("gmail", cfg, v.refresh, httpReal); if (!t.ok) throw new ErroDrive(t.erro === "autenticacao_recusada" ? "autorizacao" : "indisponivel");
    pasta = await pastaRac(t.acesso, v.pasta);
    etapa = "montar"; const b = await montarBackup(adm, uid, senha, true); if (b.falhas.length) parar("incompleto", "o backup saiu incompleto e não foi copiado: " + b.falhas.join("; ").slice(0, 300));
    b.out = {};   // o texto já tem tudo: solta as tabelas antes de cifrar (memória)
    etapa = "cifrar"; const arq = await cifrarCopia(b.texto, ch, new Date().toISOString());
    etapa = "enviar"; const r = await enviarDrive(t.acesso, pasta, hoje, arq);
    await marcar({ p_pasta: pasta, p_dia: hoje, p_nome: r.nome, p_tamanho: r.tamanho, p_guardadas: r.guardadas });
    return responder({ ok: true, drive: r });
  } catch (e) {
    if (e instanceof ErroDrive) { codigo = e.codigo; texto = TEXTO_DRIVE[e.codigo]; } else if (codigo === "interno") texto += ` ao ${etapa} (${e instanceof Error ? e.name.slice(0, 40) : "erro"})`;   // só a etapa e o tipo do erro: a mensagem pode trazer endereço
    await marcar({ p_erro: codigo, p_pasta: pasta }); await erroDrive(adm, uid, texto);
    return responder({ ok: false, erro: codigo }, 502);
  }
}
/* fotos, PDFs e vídeos (122): cada parte de até 16 MB vai uma vez só. A rodada para aos 60 segundos ou 50 MB e chama a próxima enquanto a fila andar; o que falhou 3 vezes espera o dia seguinte */
type ParteDrive = { id: string; origem: string; caminho: string; tamanho: number; versao: string | null; parte: number; partes: number; antigo: string | null };
const PARTE_DRIVE = 16777216, RODADA_DRIVE = 50e6;   /* a função tem 150 s de relógio e pouco processador: rodadas curtas */
async function baixarParte(adm: Sb, a: ParteDrive): Promise<Uint8Array> {
  let url = ""; if (a.caminho.split("/").some((x) => x === "" || x === "." || x === "..")) throw new Error("origem");   // o caminho vira endereço com a chave do servidor
  if (a.origem === "memorias") { const c = r2DoAmbiente((k) => Deno.env.get(k)); if (c) url = await assinarMemoria({ metodo: "GET", ...c, chave: a.caminho, expiraS: 300, agora: new Date() }); }
  else url = (await adm.storage.from(a.origem).createSignedUrl(a.caminho, 300)).data?.signedUrl ?? "";
  if (!url) throw new Error("origem");
  const ini = a.parte * PARTE_DRIVE, fim = Math.min(ini + PARTE_DRIVE, a.tamanho), r = await fetch(url, { headers: a.partes > 1 ? { Range: `bytes=${ini}-${fim - 1}` } : {}, redirect: "error", signal: AbortSignal.timeout(60_000) });
  if (r.status !== (a.partes > 1 ? 206 : 200)) { await r.body?.cancel(); throw new Error("origem"); }
  const b = new Uint8Array(await r.arrayBuffer()); if (b.length !== fim - ini) throw new Error("origem");   // pela metade não vira cópia
  return b;
}
async function arquivosDrive(adm: Sb, uid: string, senha: string, limite = 60_000): Promise<Response> {
  const quem = { p_segredo: senha, p_uid: uid }, { data: vez, error } = await adm.rpc("drive_arquivos_reservar", quem); if (error) return responder({ ok: false, erro: "banco" }, 500);
  if (!vez) return responder({ ok: true, arquivos: "nada a fazer" });
  const v = vez as { refresh: string; pasta: string | null }, comeco = Date.now(); let codigo: string | null = null, pasta: string | null = null, chave: string | null = null, feitos = 0, falhas = 0, lidos = 0;
  const parar = (c: string): never => { codigo = c; throw new Error(c); };
  try {
    const cfg = configDrive((k) => Deno.env.get(k)) ?? parar("sem_segredos");
    const { data: pc } = await adm.from("pessoal").select("valor").eq("user_id", uid).eq("chave", "backupChave").maybeSingle(), ch = (await chaveValida((pc as any)?.valor)) ?? parar("sem_chave");
    const t = await renovarAcesso("gmail", cfg, v.refresh, httpReal); if (!t.ok) throw new ErroDrive(t.erro === "autenticacao_recusada" ? "autorizacao" : "indisponivel");
    const sub = await pastaArquivos(t.acesso, await pastaRac(t.acesso, v.pasta)), vivos = await idsDaPasta(t.acesso, sub);
    const { data: fila, error: eF } = await adm.rpc("drive_arquivos_fila", { ...quem, p_pasta: sub, p_chave: ch.id, p_vivos: vivos }); if (eF || !Array.isArray(fila)) parar("banco");
    pasta = sub; chave = ch.id;
    for (const a of fila as ParteDrive[]) {
      if (Date.now() - comeco > limite || lidos >= RODADA_DRIVE) break;
      const marcar = async (drive: string | null) => { const { error: e } = await adm.rpc("drive_arquivos_marcar", { ...quem, p_id: a.id, p_drive: drive, p_pasta: sub, p_chave: ch.id, p_versao: a.versao }); if (e) parar("banco"); };
      await marcar(null);
      try { const dados = await baixarParte(adm, a); lidos += dados.length; const arq = await cifrarArquivo(dados, a, ch, new Date().toISOString()); await marcar(await enviarArquivo(t.acesso, sub, a.id, arq, a.antigo)); feitos++; }
      catch (e) { if (codigo || (e instanceof ErroDrive && e.codigo !== "nao_bateu" && e.codigo !== "recusado")) throw e; falhas++; }   // problema de um arquivo não para os outros; problema do Drive para a rodada
    }
  } catch (e) { codigo = e instanceof ErroDrive ? e.codigo : codigo ?? "interno"; }
  const { data: faltam } = await adm.rpc("drive_arquivos_fechar", { ...quem, p_pasta: pasta, p_chave: chave, p_erro: codigo ?? (falhas ? "arquivo" : null) });
  if (codigo) await erroDrive(adm, uid, "as fotos e os PDFs pararam de ir: " + (TEXTO_DRIVE[codigo as keyof typeof TEXTO_DRIVE] ?? codigo)); else if (falhas) await erroDrive(adm, uid, `${falhas} ${falhas === 1 ? "arquivo não foi" : "arquivos não foram"} para o Drive; tento de novo`);
  const segue = !codigo && feitos > 0 && Number(faltam) > 0; if (segue) await adm.rpc("drive_arquivos_seguir", quem);
  return responder({ ok: !codigo, erro: codigo, arquivos: { feitos, falhas, faltam: faltam ?? null, segue } }, codigo ? 502 : 200);
}
const erroDrive = async (adm: Sb, uid: string, mensagem: string) => { await adm.from("erros").insert({ user_id: uid, origem: "rotina: cópia no Google Drive", mensagem, aparelho: "servidor" }); };
/* na rotina das 6h, antes do horário da cópia (6h40): em dia normal são no máximo 3 dias; do 4º em diante ela parou, e o aviso sai e se repete de 3 em 3 dias */
async function vigiaDrive(adm: Sb, uid: string, hoje: string, senha: string) {
  const { data, error } = await adm.rpc("drive_vigia", { p_segredo: senha, p_uid: uid, p_hoje: hoje }); if (error) throw new Error("vigia do Drive: " + error.message);
  const d = data as { dias: number; erro: string | null } | null; if (!d) return "não conectado"; if (d.dias < 4) return "em dia"; if ((d.dias - 4) % 3) return "atrasada, já avisado";
  const porque = d.erro ? TEXTO_DRIVE[d.erro as keyof typeof TEXTO_DRIVE] : null;
  return await pushPara(adm, uid, { titulo: "Backup no Google Drive parado", corpo: `Sem cópia nova há ${d.dias} dias${porque ? ": " + porque : ""}.`, url: "./#seguranca", tag: "backup-drive" }, "sistema", "monitor");
}
/* lê todas as tabelas do catálogo; quem chama decide para onde vai. tudo = com Minhas Finanças e Inbox: só a cópia cifrada do Drive (122) */
async function montarBackup(adm: Sb, uid: string, senha: string, tudo = false) {
  const out: Record<string, unknown[]> = {};
  const falhas: string[] = [];
  const { data: lista, error: eLista } = await adm.rpc("rac_backup_tabelas", { p_segredo: senha, p_tudo: tudo });
  if (eLista) throw new Error("lista de tabelas do backup: " + eLista.message);
  const tabelas = (lista ?? []) as string[];
  if (!tabelas.length) throw new Error("lista de tabelas do backup vazia");
  for (const t of tabelas) {
    const { data, error } = await adm.rpc("rac_backup_ler", { p_segredo: senha, p_uid: uid, p_tabela: t, p_tudo: tudo });
    if (error || !Array.isArray(data)) { falhas.push(t + ": " + (error?.message ?? "resposta inesperada")); continue; }
    out[t] = data;
  }
  return { out, falhas, texto: JSON.stringify({ versao: 1, criado: new Date().toISOString(), dono: uid, tabelas: out, falhas }) };
}
async function backupSemanal(adm: Sb, uid: string, hoje: string, senha: string) {
  const { out, falhas, texto } = await montarBackup(adm, uid, senha);
  /* uma tabela que não abriu não pode passar em silêncio: o backup sai, mas a rotina fica marcada com falha */
  if (falhas.length) await adm.from("erros").insert({ user_id: uid, origem: "rotina: backup", mensagem: "Tabelas fora do backup: " + falhas.join("; "), aparelho: "servidor" });
  /* um backup com falha não toma o lugar do que já saiu hoje */
  if (falhas.length) {
    const { data: jaHoje } = await adm.storage.from("backups").list(uid, { search: `${hoje}.json` });
    if ((jaHoje ?? []).some((f) => f.name === `${hoje}.json`)) throw new Error("backup incompleto; o de hoje, já guardado, ficou como estava");
  }
  const corpo = new Blob([texto], { type: "application/json" });
  const { error } = await adm.storage.from("backups").upload(`${uid}/${hoje}.json`, corpo, { upsert: true, contentType: "application/json" });
  if (error) throw error;
  /* confere o que acabou de gravar: baixa de volta e compara tabela por tabela */
  let verificado = false;
  try {
    const { data: volta } = await adm.storage.from("backups").download(`${uid}/${hoje}.json`);
    const j = JSON.parse(await volta!.text());
    verificado = Object.keys(out).every((t) => Array.isArray(j.tabelas?.[t]) && j.tabelas[t].length === out[t].length);
  } catch (_) { verificado = false; }
  if (!verificado) await adm.from("erros").insert({ user_id: uid, origem: "rotina: backup", mensagem: "O backup gravado não bateu ao ler de volta", aparelho: "servidor" });
  const { data: l } = await adm.storage.from("backups").list(uid, { sortBy: { column: "name", order: "desc" } });
  const velhos = (l ?? []).slice(8).map((f) => `${uid}/${f.name}`);
  if (velhos.length) await adm.storage.from("backups").remove(velhos);
  const linhas = Object.values(out).reduce((s, v) => s + v.length, 0);
  /* a cópia de fora só sai de um backup inteiro e conferido; falhar aqui não derruba o backup, mas aparece em Sistema */
  let copia: Record<string, unknown> = { feita: false, motivo: "backup não conferido" };
  if (verificado) try { copia = await copiaExterna(adm, uid, hoje, texto, falhas); } catch (e) {
    copia = { feita: false, motivo: "falha" };
    await adm.from("erros").insert({ user_id: uid, origem: "rotina: cópia externa", mensagem: (e as Error).message ?? String(e), aparelho: "servidor" });
  }
  return { tabelas: Object.keys(out).length, linhas, falhas: falhas.length, verificado, copia };
}
async function rotina(req: Request) {
  const url = Deno.env.get("SUPABASE_URL")!, chave = chaveServidor();
  const adm = createClient(url, chave, { auth: { persistSession: false } });
  const { data: autorizado } = await adm.rpc("rac_rotina_ok", { segredo: req.headers.get("x-rac-rotina") ?? "" });
  if (autorizado !== true) return responder({ erro: "rotina não autorizada" }, 401);
  /* de quem é o site: quem tem dados pessoais e não é membro da casa */
  const { data: membros } = await adm.from("membros").select("membro");
  const naoDono = new Set((membros ?? []).map((m: any) => m.membro));
  const { data: pes } = await adm.from("pessoal").select("user_id").limit(50);
  const uid = (pes ?? []).map((x: any) => x.user_id).find((u: string) => !naoDono.has(u));
  if (!uid) return responder({ erro: "dono não encontrado" }, 404);
  const hoje = iso(new Date(Date.now() - 3 * 3600e3)), res: Record<string, unknown> = {};
  const corpoRotina = await req.json().catch(() => ({})) as { tipo?: string };
  /* tipo que esta versão não conhece é recusado: antes caía na rotina das 6h inteira */
  if (corpoRotina?.tipo && !TIPOS_ROTINA.includes(corpoRotina.tipo)) return responder({ ok: false, erro: "tipo desconhecido" }, 400);
  if (corpoRotina?.tipo === "garmin_repescagem") return await repescagemGarmin(adm, uid, hoje);
  if (corpoRotina?.tipo === "backup_drive") { const s = req.headers.get("x-rac-rotina") ?? "", r = await backupDrive(adm, uid, hoje, s); await adm.rpc("drive_arquivos_seguir", { p_segredo: s, p_uid: uid }); return r; }   // todo dia: os arquivos novos não esperam os 3 dias
  if (corpoRotina?.tipo === "backup_drive_arquivos") return await arquivosDrive(adm, uid, req.headers.get("x-rac-rotina") ?? "");
  /* só o backup, sem o resto da rotina (conferência depois de publicar ou recuperação de um domingo que falhou) */
  if (corpoRotina?.tipo === "backup") {
    try { return responder({ ok: true, backup: await backupSemanal(adm, uid, hoje, req.headers.get("x-rac-rotina") ?? "") }); } catch (e) {
      await adm.from("erros").insert({ user_id: uid, origem: "rotina: backup (avulso)", mensagem: (e as Error).message ?? String(e), aparelho: "servidor" });
      return responder({ ok: false, erro: (e as Error).message ?? String(e) }, 500);
    }
  }
  if (corpoRotina?.tipo === "lembretes") {
    try { return responder({ ok: true, avisos: await lembretesComHora(adm, uid) }); } catch (e) {
      await adm.from("erros").insert({ user_id: uid, origem: "rotina: lembrete com hora", mensagem: (e as Error).message ?? String(e), aparelho: "servidor" });
      return responder({ ok: false, erro: "lembretes" }, 500);
    }
  }
  if (corpoRotina?.tipo === "resumo") {
    /* Saúde Lote 3: de hora em hora, antes do resumo, o resumo do dia com IA (uma vez por dia, quando o sono de hoje chegou) e a análise dos treinos de força novos */
    let linhaIA: string | null = null;
    try {
      const r = await saudeIA(adm, uid, req.headers.get("x-rac-rotina") ?? ""); linhaIA = r.linha;
      /* resposta recusada pela validação fica registrada (sem texto da IA, só o código): antes ela sumia em silêncio */
      const falhas = [r.dia ?? "", ...(r.treinos ?? [])].filter((x) => x.includes("sem resposta REAL"));
      if (falhas.length) await adm.from("erros").insert({ user_id: uid, origem: "rotina: saude_ia", mensagem: falhas.join("; ").slice(0, 400), aparelho: "servidor" });
    } catch (e) {
      await adm.from("erros").insert({ user_id: uid, origem: "rotina: saude_ia", mensagem: (e as Error).message ?? String(e), aparelho: "servidor" });
    }
    try { const c = await semanaDaCasa(adm, uid); if (c) console.log("semana da casa: " + c); } catch (e) {
      await adm.from("erros").insert({ user_id: uid, origem: "rotina: aviso semanal da casa", mensagem: (e as Error).message ?? String(e), aparelho: "servidor" });
    }
    return await resumosAgendados(adm, uid, linhaIA);
  }
  /* recuperação das séries de força já existentes, chamada à parte pelo banco (blocos pequenos, como as rotas) */
  if (corpoRotina?.tipo === "garmin_series") return responder({ ok: true, ...(await sincSeries(adm, await token(), uid, corpoRotina as Record<string, unknown>)) });
  let tudoOk = true;
  const passo = async (nome: string, f: () => Promise<unknown>) => {
    try { res[nome] = await f(); } catch (e) {
      tudoOk = false; res[nome] = { erro: (e as Error).message ?? String(e) };
      await adm.from("erros").insert({ user_id: uid, origem: "rotina: " + nome, mensagem: (e as Error).message ?? String(e), aparelho: "servidor" });
    }
  };
  let tok: string | null = null;
  await passo("garmin_token", async () => { tok = await token(); return "ok"; });
  if (tok) res["garmin_token_via"] = caminhoDoToken;
  if (tok) {
    await passo("garmin_dias", () => sincDias(adm, tok!, uid, {}, hoje, 13));
    await passo("garmin_treinos", () => sincAtiv(adm, tok!, uid, {}));
    await passo("garmin_extras", () => sincExtras(adm, tok!, uid, {}, hoje));
    await passo("garmin_rotas", () => sincRotas(adm, tok!, uid, { max: 4 }));
    await passo("garmin_series", () => sincSeries(adm, tok!, uid, { max: 4 }));
  }
  const domingo = new Date(hoje + "T12:00:00Z").getUTCDay() === 0;
  /* Telegram da manhã (canal antigo, sem push): só roda com o bot configurado e obedece à Central de Notificações como o resumo da manhã
     (revisão independente de 18/12/2026): seção desligada nem é lida; tudo desligado = nada processado nem enviado */
  const comTelegram = !!(Deno.env.get("TELEGRAM_BOT_TOKEN") && Deno.env.get("TELEGRAM_CHAT_ID"));
  let sec: Secoes | null = null;
  if (comTelegram) await passo("telegram_central", async () => {
    /* sem conseguir ler a Central, nada sai (falha fechada): o passo registra o erro e sec fica nulo */
    const { data: pn, error } = await adm.from("pessoal").select("valor").eq("user_id", uid).eq("chave", "notificacoes").maybeSingle();
    if (error) throw error;
    sec = secoesDoResumo((pn as any)?.valor); return Object.values(sec).some(Boolean) ? "ok" : "tudo desligado na Central";
  });
  const s = sec as Secoes | null, algumaSecao = !!s && Object.values(s).some(Boolean);
  let chuva: string | null = null, semana: string[] = [];
  if (s?.chuva) await passo("chuva", async () => { chuva = await chuvaHoje(hoje); return chuva ?? "sem chuva"; });
  if (domingo && (s?.treino || s?.garmin || s?.acabando)) await passo("resumo_semana", async () => { semana = await resumoSemana(adm, uid, hoje); return semana.length; });
  let faltando: string[] = [];
  if (s?.acabando) await passo("acabando", async () => {
    const { notas } = await historicoCompras(adm, uid, hoje);
    if (!diaDeMercado(notas.map((n) => n.data), hoje)) return "não é dia de mercado";
    faltando = (await acabando(adm, uid, hoje)).slice(0, 8);
    return faltando.length;
  });
  await passo("alertas", async () => {
    if (!comTelegram) return { telegram: "sem Telegram configurado", push: "no resumo da manhã" };
    if (!s || !algumaSecao) return { telegram: "desligado na Central de Notificações", push: "no resumo da manhã" };
    const ev = s.compromissos || s.casa ? (await agendaServidor(adm, uid, hoje)).filter((e) => (e.casa === true ? s.casa : s.compromissos)) : [];
    const linhas = ev.map((e) => (e.data < hoje ? "⚠ atrasado: " : e.data === hoje ? "• hoje: " : "• " + dBR(e.data) + ": ") + e.t);
    const compra = faltando.length ? "🛒 Dia de mercado. Deve estar acabando: " + faltando.join(", ") + "." : null;
    const partes = [chuva, compra, semana.length ? "Sua semana\n" + semana.join("\n") : null, linhas.length ? "Próximos dias\n" + linhas.join("\n") : null].filter(Boolean) as string[];
    if (!partes.length) return { itens: 0 };
    /* o push da manhã saiu daqui em 11/12/2026: é o resumo da manhã (tipo "resumo", job rac-resumos), na hora escolhida em Ajustes → Notificações */
    return { itens: ev.length, telegram: await telegram("Dia a Dia RAC\n\n" + partes.join("\n\n")), push: "no resumo da manhã" };
  });
  /* resumo diário dos alertas de preço do Mercado: só para o dono (uid acima), em passo próprio; não mexe em nada do relógio (alertas_preco.ts) */
  await passo("alertas_preco", async () => (await notifPermitido(adm, uid, "compras", "precos")) ? resumoAlertasPreco(adm, uid, hoje, (msg) => pushPara(adm, uid, msg, "compras", "precos")) : { enviado: false, motivo: "desligado na Central de Notificações" });
  /* a foto que virou memória sai da Caixa 30 dias depois (112): primeiro o arquivo, depois o item; o banco só devolve o que tem a memória intacta */
  await passo("caixa_limpeza", async () => {
    const { data, error } = await adm.rpc("cap_memorias_vencidas", { p_user: uid });
    if (error) throw error;
    const l = (data ?? []) as { id: string; caminhos: string[] }[];
    if (!l.length) return { apagadas: 0 };
    const cam = l.flatMap((x) => x.caminhos), rm = cam.length ? await adm.storage.from("captura").remove(cam) : { error: null };
    if (rm.error) throw rm.error;
    const { data: n, error: e2 } = await adm.rpc("cap_memorias_apagar", { p_user: uid, p_ids: l.map((x) => x.id) });
    if (e2) throw e2;
    return { apagadas: n };
  });
  await passo("drive", () => vigiaDrive(adm, uid, hoje, req.headers.get("x-rac-rotina") ?? ""));
  if (domingo) await passo("backup", () => backupSemanal(adm, uid, hoje, req.headers.get("x-rac-rotina") ?? ""));
  await adm.from("rotina_log").insert({ user_id: uid, ok: tudoOk, resumo: res });
  return responder({ ok: tudoOk, ...res });
}

/* ---------- IA da Saúde (Lote 3, decisão do dono de 18/12/2026) ----------
   Roda de hora em hora pelo job rac-resumos, antes do resumo (o resumo da manhã leva a linha do dia). Só para o dono e só com as ações liberadas em ia_config.
   - Resumo do dia (saude.dia): uma vez por dia, das 6h às 12h de Brasília, quando o sono da noite já chegou da Garmin (normalmente às 6h20, logo depois da rotina das 6h).
   - Análise do treino (saude.treino): cada treino de força dos últimos 3 dias com séries guardadas e sem análise, no máximo 2 por hora e 4 por dia.
   Uma chamada por chave (saude-dia-<dia>, saude-treino-<id>): já existe em ia_uso = nunca repete, nem depois de erro. A rac-ia faz reserva, teto do módulo (US$ 5/mês, 099) e
   validação; esta função só guarda resposta REAL validada, e o banco confere a chamada antes de aceitar (gatilho saude_ia_conferir). */
async function chamarIA(senha: string, dono: string, pedido: Record<string, unknown>): Promise<any> {
  const r = await fetch(Deno.env.get("SUPABASE_URL") + "/functions/v1/rac-ia", {
    method: "POST", headers: { "Content-Type": "application/json", "x-rac-rotina": senha }, body: JSON.stringify({ dono, pedido }), signal: AbortSignal.timeout(90_000) });
  return await r.json().catch(() => ({ ok: false, erro: { codigo: "resposta_ilegivel_" + r.status } }));
}
async function jaChamou(adm: Sb, uid: string, chave: string): Promise<boolean> {
  const { data, error } = await adm.from("ia_uso").select("id").eq("user_id", uid).eq("idempotencia", chave).limit(1);
  if (error) throw error; return !!data?.length;
}
async function guardarIA(adm: Sb, uid: string, tipo: "dia" | "treino", ref: string, chave: string, r: any): Promise<string> {
  if (!r?.ok || r.modo !== "REAL" || !r.resultado || !r.id) return "sem resposta REAL: " + String(r?.erro?.codigo ?? "?");
  const { error } = await adm.from("saude_ia").insert({ user_id: uid, tipo, ref, resultado: r.resultado, modelo: r.consumo?.modelo ?? "claude-haiku-5-5", ia_uso_id: r.id, chave });
  if (error) throw error; return "guardado";
}
async function saudeIA(adm: Sb, uid: string, senha: string): Promise<{ linha: string | null; dia?: string; treinos?: string[] }> {
  const agora = new Date(), { dia: hoje, hora } = agoraBrasilia(agora);
  const { data: cfg } = await adm.from("ia_config").select("acoes_reais").eq("dono", uid).maybeSingle();
  const lib = new Set(((cfg as any)?.acoes_reais ?? []) as string[]);
  const out: { linha: string | null; dia?: string; treinos?: string[] } = { linha: null };
  const lerDia = async () => {
    const { data } = await adm.from("saude_ia").select("resultado").eq("user_id", uid).eq("tipo", "dia").eq("ref", hoje).maybeSingle();
    return data ? linhaManha((data as any).resultado) ?? "" : null;
  };
  /* 1. resumo do dia */
  let ja = await lerDia();
  if (ja == null && lib.has("saude.dia") && hora >= 6 && hora <= 12 && !(await jaChamou(adm, uid, chaveDia(hoje)))) {
    const [{ data: dias, error: e1 }, { data: ativs, error: e2 }] = await Promise.all([
      adm.from("garmin_dia").select("data,dados").eq("user_id", uid).gte("data", somaDias(hoje, -8)).lte("data", hoje),
      adm.from("garmin_ativ").select("id,inicio,tipo,dados").eq("user_id", uid).gte("inicio", somaDias(hoje, -30)).order("inicio", { ascending: false }).limit(200),
    ]);
    if (e1) throw e1; if (e2) throw e2;
    const fatos = fatosDia(hoje, (dias ?? []) as any, (ativs ?? []) as any);
    if (!fatos) out.dia = "sono de hoje ainda não chegou";
    else {
      out.dia = await guardarIA(adm, uid, "dia", hoje, chaveDia(hoje), await chamarIA(senha, uid, {
        versao: 1, modulo: "saude", acao: "saude.dia", idempotencia: chaveDia(hoje), entrada: { texto: fatos, imagens: [] }, contexto: { data: hoje } }));
      ja = await lerDia();
    }
  }
  out.linha = ja || null;
  /* 2. análise dos treinos de força novos */
  if (lib.has("saude.treino")) {
    const { count: feitasHoje } = await adm.from("ia_uso").select("id", { count: "exact", head: true }).eq("user_id", uid).eq("acao", "saude.treino").gte("criado_em", hoje + "T03:00:00Z");
    let vagas = Math.min(2, 4 - (feitasHoje ?? 0));
    if (vagas > 0) {
      const { data: recentes, error } = await adm.from("garmin_ativ").select("id,inicio,tipo,dados").eq("user_id", uid).in("tipo", TIPOS_FORCA).gte("inicio", somaDias(hoje, -3)).order("inicio");
      if (error) throw error;
      const ids = (recentes ?? []).map((a: any) => Number(a.id));
      if (ids.length) {
        const [{ data: feitas }, { data: comSeries }] = await Promise.all([
          adm.from("saude_ia").select("ref").eq("user_id", uid).eq("tipo", "treino").in("ref", ids.map(String)),
          adm.from("garmin_series").select("id").eq("user_id", uid).in("id", ids),
        ]);
        const analisadas = new Set((feitas ?? []).map((x: any) => String(x.ref))), temSeries = new Set((comSeries ?? []).map((x: any) => Number(x.id)));
        /* treino recente ainda sem séries: busca o .FIT agora (no máximo 2), para não esperar a rotina do dia seguinte */
        if (ids.some((id) => !temSeries.has(id))) {
          try { await sincSeries(adm, await token(), uid, { max: 2 }); } catch (_) { /* a Garmin fora do ar não impede o resto */ }
          const { data: de2 } = await adm.from("garmin_series").select("id").eq("user_id", uid).in("id", ids);
          for (const x of de2 ?? []) temSeries.add(Number((x as any).id));
        }
        out.treinos = [];
        for (const a of (recentes ?? []) as any[]) {
          if (vagas <= 0) break;
          const id = Number(a.id), chave = chaveTreino(id);
          if (analisadas.has(String(id)) || !temSeries.has(id) || await jaChamou(adm, uid, chave)) continue;
          const { data: linhas } = await adm.from("garmin_series").select("id,series,ajustes").eq("user_id", uid).lte("id", id).order("id", { ascending: false }).limit(40);
          const { data: datas } = await adm.from("garmin_ativ").select("id,inicio").eq("user_id", uid).in("id", (linhas ?? []).map((x: any) => x.id));
          const dataDe = new Map((datas ?? []).map((x: any) => [Number(x.id), String(x.inicio).slice(0, 10)]));
          const esta = (linhas ?? []).find((x: any) => Number(x.id) === id) as LinhaSeries | undefined;
          const anteriores = (linhas ?? []).filter((x: any) => Number(x.id) !== id && dataDe.has(Number(x.id))).map((x: any) => ({ data: dataDe.get(Number(x.id))!, linha: x as LinhaSeries }));
          const fatos = fatosTreino(a, esta ?? null, anteriores);
          if (!fatos) { out.treinos.push(id + ": sem séries"); continue; }
          vagas--;
          out.treinos.push(id + ": " + await guardarIA(adm, uid, "treino", String(id), chave, await chamarIA(senha, uid, {
            versao: 1, modulo: "saude", acao: "saude.treino", idempotencia: chave, entrada: { texto: fatos, imagens: [] }, contexto: { treino: id } })));
        }
      }
    }
  }
  return out;
}

/* ---------- o gasto da semana para a Fernanda (106, decisão do dono de 22/12/2026) ----------
   Um aviso por semana, no domingo às 19h (com tolerância até as 21h), com o gasto da Central de Compras. É a mesma regra da tela: nucleo_compras.js é gerado do núcleo do site
   (scripts/nucleo_servidor.mjs), com notas do Mercado, pedidos online e delivery, sem contar duas vezes. Uma leitura que falha = nenhum aviso (nunca um total pela metade). */
async function semanaDaCasa(adm: Sb, uid: string): Promise<string | null> {
  const { dia: hoje, hora } = agoraBrasilia(new Date());
  if (!naHoraDaSemana(hoje, hora)) return null;
  const { data: casa, error: e0 } = await adm.from("membros").select("membro").eq("dono", uid);
  if (e0) throw e0;
  const { data: marca, error: e1 } = await adm.from("pessoal").select("chave,valor").eq("user_id", uid).in("chave", ["semanaCasaEnviada", "mercado-canais"]);
  if (e1) throw e1;
  const P: Record<string, any> = {}; for (const x of marca ?? []) P[(x as any).chave] = (x as any).valor;
  if (P.semanaCasaEnviada?.dia === hoje) return "já enviado";
  const para: string[] = [];
  for (const m of casa ?? []) if (await notifPermitido(adm, (m as any).membro, "compras", "semana_casa")) para.push((m as any).membro);
  if (!para.length) return "ninguém para avisar";
  /* 45 dias cobrem as duas semanas e o mês até hoje */
  const de = somaDias(hoje, -45);
  const [linhas, online, pedidos] = await Promise.all([
    todasAsLinhas((a, b) => adm.from("compras").select("id,data,mercado,numero,forma_pagamento,categoria,descricao,produto,quantidade,unidade,valor_unitario,valor_total,desconto,nota_id").eq("user_id", uid).gte("data", de).lte("data", hoje).order("id").range(a, b)),
    todasAsLinhas((a, b) => adm.from("compras_online").select("*,compras_online_itens(*)").eq("user_id", uid).gte("data", de).lte("data", hoje).order("id").range(a, b)),
    todasAsLinhas((a, b) => adm.from("pedidos").select("*,pedido_itens(*)").eq("user_id", uid).gte("data", de).lte("data", hoje).order("id").range(a, b)),
  ]);
  const on = cuDeOnline(online.map((x) => coDeBanco(x))), dl = cuDeDelivery(pedidos.map((p) => ({ ...p, itens: p.pedido_itens ?? [] })));
  const aviso = cuSemanaAviso(cuUnificar(cuDeNotas(linhas, cuCanaisValidos(P["mercado-canais"])), { compras: on.compras.concat(dl.compras), fora: on.fora }).compras, hoje);
  let res = "sem compras na semana";
  if (aviso) { const r: string[] = []; for (const u of para) r.push(await pushPara(adm, u, { titulo: aviso.titulo, corpo: aviso.corpo, url: "./#mercado", tag: "semana-casa" }, "compras", "semana_casa")); res = r.join("; "); }
  const { error } = await adm.from("pessoal").upsert({ user_id: uid, chave: "semanaCasaEnviada", valor: { dia: hoje, resultado: res }, atualizado: new Date().toISOString() }, { onConflict: "user_id,chave" });
  if (error) throw error;
  return res;
}

/* ---------- resumos da manhã e da noite (Assistente, Entrega 1, 11/12/2026) ----------
   O job rac-resumos chama de hora em hora com {tipo:"resumo"}. Preferência do dono em pessoal.resumos ({manha:{ativo,hora}, noite:{ativo,hora}},
   padrão 6h e 21h, editada em Ajustes → Notificações; as seções e a Central em pessoal.notificacoes, 096); a marca do que já saiu hoje em pessoal.resumosEnviados (no máximo um de cada por dia).
   Só leitura das fontes que a rotina já lia (registros, pessoal, notas/itens, garmin_*, lista) + Capturas (cap_pendentes, 085) e sinais.
   Nada a dizer = nada enviado. Uma fonte que falha não derruba o resumo: vai para erros e o resto segue. */
async function resumosAgendados(adm: Sb, uid: string, saudeLinha: string | null = null) {
  const agora = new Date(), { dia: hoje } = agoraBrasilia(agora), amanha = somaDias(hoje, 1);
  const { data: pref, error: erroPref } = await adm.from("pessoal").select("chave,valor").eq("user_id", uid).in("chave", ["resumos", "resumosEnviados", "notificacoes"]);
  /* sem conseguir ler as preferências, nada sai (falha fechada; o job tenta de novo na hora seguinte) */
  if (erroPref) { await adm.from("erros").insert({ user_id: uid, origem: "resumo: preferências", mensagem: erroPref.message, aparelho: "servidor" }); return responder({ ok: false, erro: "preferências ilegíveis" }, 500); }
  const P: Record<string, unknown> = {}; for (const x of pref ?? []) P[(x as any).chave] = (x as any).valor;
  /* Central de Notificações (096): o resumo desligado lá nem é montado; a casa (Fernanda) não recebe resumo desde 17/12/2026 */
  const devidos: ResumoTipo[] = [];
  for (const t of resumosDevidos(resumoConfig(P.resumos), P.resumosEnviados, agora)) if (await notifPermitido(adm, uid, "resumos", t)) devidos.push(t);
  if (!devidos.length) return responder({ ok: true, resumo: "nada na hora" });
  const secoes = secoesDoResumo(P.notificacoes);
  const falhas: string[] = [];
  const tentar = async <T>(nome: string, f: () => Promise<T>, padrao: T): Promise<T> => {
    try { return await f(); } catch (e) {
      falhas.push(nome); await adm.from("erros").insert({ user_id: uid, origem: "resumo: " + nome, mensagem: (e as Error).message ?? String(e), aparelho: "servidor" }); return padrao;
    }
  };
  /* cada fonte só é lida quando a seção dela está ligada na Central */
  const agenda = secoes.compromissos || secoes.casa ? await tentar("agenda", () => agendaServidor(adm, uid, hoje), [] as Evento[]) : [];
  const notas = secoes.acabando ? await tentar("compras", async () => (await historicoCompras(adm, uid, hoje)).notas.map((n) => n.data), [] as string[]) : [];
  const capturas = secoes.caixa ? await tentar("caixa", async () => { const { data, error } = await adm.rpc("cap_pendentes", { p_user: uid }); if (error) throw error; return Number(data) || 0; }, 0) : 0;
  const sinais = secoes.sinais ? await tentar("sinais", async () => {
    const { data, error } = await adm.from("sinais").select("entidade,severidade").eq("dono", uid).eq("estado", "aberto").in("severidade", ["atencao", "urgente"]).limit(5);
    if (error) throw error; return (data ?? []).map((s: any) => "Monitor: " + s.entidade);
  }, [] as string[]) : [];
  const garminDesde = secoes.garmin ? await tentar("garmin", async () => {
    const { data } = await adm.from("garmin_dia").select("atualizado").eq("user_id", uid).order("atualizado", { ascending: false }).limit(1);
    const ult = (data ?? [])[0]?.atualizado as string | undefined;
    return ult && Date.now() - Date.parse(ult) > 30 * 3600e3 ? ult : null;   /* mais de 30 h sem gravar = atrasada */
  }, null as string | null) : null;
  const diasSemTreino = secoes.treino ? await tentar("treino", async () => {
    const { data } = await adm.from("garmin_ativ").select("tipo,inicio").eq("user_id", uid).gte("inicio", somaDias(hoje, -30)).order("inicio", { ascending: false }).limit(30);
    const t = (data ?? []).find((a: any) => !/^(walking|casual_walking|speed_walking)$/.test(String(a.tipo ?? "")));   /* caminhada não conta (decisão de 23/11/2026) */
    return t ? diasEntre(String((t as any).inicio).slice(0, 10), hoje) : null;
  }, null as number | null) : null;
  const enviados = { ...((P.resumosEnviados ?? {}) as Record<string, unknown>) }, res: Record<string, unknown> = {};
  for (const tipo of devidos) {
    const diaAlvo = tipo === "manha" ? hoje : amanha;
    const chuva = secoes.chuva ? await tentar("chuva", () => chuvaDia(diaAlvo, tipo === "manha" ? "hoje" : "amanhã"), null as string | null) : null;
    const acabandoL = secoes.acabando && diaDeMercado(notas, diaAlvo) ? await tentar("acabando", async () => (await acabando(adm, uid, hoje)).slice(0, 8), [] as string[]) : [];
    const domingo = new Date(hoje + "T12:00:00Z").getUTCDay() === 0;
    const semana = tipo === "manha" && domingo ? await tentar("semana", () => resumoSemana(adm, uid, hoje), [] as string[]) : [];
    const d = filtrarResumo({ dia: hoje, chuva, agenda, acabando: acabandoL, semana, diasSemTreino, garminDesde, capturas, sinais, saudeIA: tipo === "manha" ? saudeLinha : null }, secoes);
    const aviso = tipo === "manha" ? montarManha(d) : montarNoite(d);
    const push = aviso ? await pushPara(adm, uid, { titulo: aviso.titulo, corpo: aviso.corpo, url: aviso.url, tag: aviso.tag }, "resumos", tipo) : null;
    const st = push ?? "nada a dizer";
    res[tipo] = { linhas: aviso?.linhas ?? 0, push: st };
    /* marca o dia mesmo sem aviso (nada a dizer); com push recusado por todos os aparelhos (sem inscrição), também, para não insistir de hora em hora */
    enviados[tipo] = { dia: hoje, quando: agora.toISOString(), linhas: aviso?.linhas ?? 0, push: st };
  }
  if (falhas.length) res.falhas = falhas;
  const { error } = await adm.from("pessoal").upsert({ user_id: uid, chave: "resumosEnviados", valor: enviados, atualizado: agora.toISOString() }, { onConflict: "user_id,chave" });
  if (error) throw error;
  return responder({ ok: true, resumo: res });
}

/* Repescagem da Garmin (faxina 11/12/2026): a Garmin às vezes responde 500/504 ao token por horas (06 a 08/12/2026, pelos dois caminhos) e a rotina
   das 6h perdia o dia. O pg_cron "garmin-repescagem" chama de novo à tarde: se a Garmin ainda não gravou nada hoje (garmin_dia.atualizado), roda SÓ os
   passos da Garmin (sem chuva, agenda, push nem backup, que já rodaram). Não escreve no rotina_log (o Monitor continua vendo a rotina das 6h como ela foi,
   e a 068 deixa a função sem leitura do resumo); falha vai para erros com "(repescagem)". Se já sincronizou hoje, não faz nada. */
async function repescagemGarmin(adm: any, uid: string, hoje: string) {
  const inicioDia = new Date(hoje + "T03:00:00Z").toISOString();   /* meia-noite em America/Sao_Paulo */
  const { data: feito } = await adm.from("garmin_dia").select("data").eq("user_id", uid).gte("atualizado", inicioDia).limit(1);
  if ((feito ?? []).length) {
    /* Saúde Lote 3 (19/12/2026): sincronizou, mas o relógio ainda não tinha mandado o sono da noite (o resumo do dia com IA depende dele);
       busca de novo só o bloco mais recente (a partir de 2 dias antes do último dia guardado) até o sono aparecer */
    const { data: dHoje } = await adm.from("garmin_dia").select("dados").eq("user_id", uid).eq("data", hoje).maybeSingle();
    if ((dHoje as any)?.dados?.sono?.total) return responder({ ok: true, repescagem: "nada a fazer: a Garmin já sincronizou hoje" });
    try { return responder({ ok: true, repescagem: "sono de hoje", garmin_dias: await sincDias(adm, await token(), uid, {}, hoje, 1) }); } catch (e) {
      await adm.from("erros").insert({ user_id: uid, origem: "rotina: garmin_dias (repescagem do sono)", mensagem: (e as Error).message ?? String(e), aparelho: "servidor" });
      return responder({ ok: false, repescagem: "sono de hoje", erro: (e as Error).message ?? String(e) });
    }
  }
  const res: Record<string, unknown> = {};
  let falhou = false;
  const passo = async (nome: string, f: () => Promise<unknown>) => {
    try { res[nome] = await f(); } catch (e) {
      falhou = true; res[nome] = { erro: (e as Error).message ?? String(e) };
      await adm.from("erros").insert({ user_id: uid, origem: "rotina: " + nome + " (repescagem)", mensagem: (e as Error).message ?? String(e), aparelho: "servidor" });
    }
  };
  let tok: string | null = null;
  await passo("garmin_token", async () => { tok = await token(); return "ok"; });
  if (tok) {
    res["garmin_token_via"] = caminhoDoToken;
    await passo("garmin_dias", () => sincDias(adm, tok!, uid, {}, hoje, 13));
    await passo("garmin_treinos", () => sincAtiv(adm, tok!, uid, {}));
    await passo("garmin_extras", () => sincExtras(adm, tok!, uid, {}, hoje));
    await passo("garmin_rotas", () => sincRotas(adm, tok!, uid, { max: 4 }));
    await passo("garmin_series", () => sincSeries(adm, tok!, uid, { max: 4 }));
  }
  return responder({ ok: !falhou, repescagem: true, ...res });
}

Deno.serve(async (req) => {
  const r = await atender(req);
  r.headers.set("Access-Control-Allow-Origin", origemPermitida(req.headers.get("Origin")));
  r.headers.append("Vary", "Origin");
  return r;
});

async function atender(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    if (req.method === "GET") { const cal = new URL(req.url).searchParams.get("cal"); return cal === null ? responder({ erro: "método não aceito" }, 405) : await calendario(cal); }
    if (req.headers.get("x-rac-rotina")) return await rotina(req);
    if (req.headers.get("x-rac-atalho")) return await atalho(req);
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, chavePublica(), {
      global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
    });
    const { data: u } = await sb.auth.getUser();
    if (!u?.user) return responder({ erro: "faça login no site" }, 401);
    const corpo = await req.json().catch(() => ({}));
    if (typeof corpo.tipo === "string" && ["copia_estado", "copia_agora", "copia_baixar"].includes(corpo.tipo)) return await copiaPedido(sb, u.user.id, corpo);
    if (typeof corpo.tipo === "string" && ["drive_iniciar", "drive_concluir", "drive_desligar"].includes(corpo.tipo)) return await drivePedido(sb, u.user.id, corpo);
    /* notificações: a chave pública para o aparelho se inscrever, e um teste para os aparelhos de quem chamou */
    if (corpo.tipo === "push_chave") return responder({ ok: true, publica: (await chavesVapid(admin())).publica });
    if (corpo.tipo === "push_teste") {
      /* o teste passa pelo carteiro como "sistema.teste": sai mesmo com a Central desligada (pedido na hora), nunca para a casa (096) */
      return responder({ ok: true, resultado: await pushPara(admin(), u.user.id, { titulo: "Dia a Dia RAC", corpo: "Notificações funcionando neste aparelho ✓", url: "./#ajustes/notificacoes", tag: "teste" }, "sistema", "teste") });
    }
    /* o token Garmin é do dono: quem é membro da casa (membros) não sincroniza nem lê treinos (saúde não é compartilhável; auditoria 20/12/2026) */
    const { data: mb, error: mbErr } = await admin().from("membros").select("dono").eq("membro", u.user.id).maybeSingle();
    if (mbErr) return responder({ erro: "não deu para conferir o acesso" }, 500);
    if (mb) return responder({ erro: "a Saúde é só do dono" }, 403);
    const tok = await token();
    const hoje = iso(new Date(Date.now() - 3 * 3600e3)); // horário de Brasília

    if (corpo.tipo === "detalhe") {
      /* um treino aberto no site: resumo completo, gráficos (FC, ritmo, altitude, cadência, temperatura) e a rota */
      const id = Number(corpo.id);
      if (!id) return responder({ erro: "falta o id do treino" }, 400);
      const { data: meu } = await sb.from("garmin_ativ").select("id").eq("id", id).limit(1);
      if (!meu?.length) return responder({ erro: "treino não encontrado" }, 404);
      /* o resumo vem da Garmin; gráficos, rota, voltas e séries vêm do arquivo original do relógio (.FIT), que existe para todos os treinos */
      const [a, zip] = await Promise.all([
        garmin(tok, `/activity-service/activity/${id}`),
        fetch(BASE + `/download-service/files/activity/${id}`, { headers: { Authorization: "Bearer " + tok } }).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null),
      ]);
      const resumo: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(a?.summaryDTO ?? {})) if (typeof v === "number" || typeof v === "string") resumo[k] = typeof v === "number" ? n(v) : v;
      let fit: ReturnType<typeof resumirFit> | null = null;
      try { if (zip) fit = resumirFit(lerFit(await unzipFit(new Uint8Array(zip)))); } catch (_) { fit = null; }
      return responder({ ok: true, nome: a?.activityName, local: a?.locationName, tipo: a?.activityTypeDTO?.typeKey, resumo, ...(fit ?? { serie: [], rota: [], voltas: [], series: [] }) });
    }

    if (corpo.tipo === "rotas") return responder({ ok: true, ...(await sincRotas(sb, tok, null, corpo)) });
    if (corpo.tipo === "series") return responder({ ok: true, ...(await sincSeries(sb, tok, null, corpo)) });
    if (corpo.tipo === "extras") return responder({ ok: true, ...(await sincExtras(sb, tok, null, corpo, hoje)) });
    if (corpo.tipo === "ativ") return responder({ ok: true, ...(await sincAtiv(sb, tok, null, corpo)) });
    return responder({ ok: true, ...(await sincDias(sb, tok, null, corpo, hoje)) });
  } catch (e) {
    return responder({ erro: (e as Error).message ?? String(e) }, 500);
  }
}
