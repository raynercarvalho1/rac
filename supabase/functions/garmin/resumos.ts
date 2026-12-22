/* Resumos da manhã e da noite (Assistente, Entrega 1, 11/12/2026). Regras PURAS (sem banco nem rede), testadas em tests/resumos.test.mjs.
   Quem chama é a rotina "resumo" do index.ts (pg_cron rac-resumos, de hora em hora): ela junta os dados e estas funções decidem SE e O QUE mandar.
   Um aviso só sai quando há algo útil (nada a dizer = nada enviado); cada tipo sai no máximo uma vez por dia (marca em pessoal.resumosEnviados). */

export type ResumoTipo = "manha" | "noite";
export type ResumoCfg = { manha: { ativo: boolean; hora: number }; noite: { ativo: boolean; hora: number } };
export const RESUMO_PADRAO: ResumoCfg = { manha: { ativo: true, hora: 6 }, noite: { ativo: true, hora: 21 } };
/* faixas de hora aceitas (Brasília): manhã das 5h às 11h, noite das 17h às 23h */
export const RESUMO_FAIXA: Record<ResumoTipo, [number, number]> = { manha: [5, 11], noite: [17, 23] };
/* se o agendamento atrasar ou falhar numa hora, a hora seguinte ainda manda (até 2 h depois); depois disso o dia passou */
export const RESUMO_TOLERANCIA_H = 2;

export function resumoConfig(v: unknown): ResumoCfg {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, any>, out = {} as ResumoCfg;
  for (const k of ["manha", "noite"] as ResumoTipo[]) {
    const x = (o[k] && typeof o[k] === "object" ? o[k] : {}) as Record<string, unknown>, [a, b] = RESUMO_FAIXA[k];
    const h = Math.round(Number(x.hora));
    out[k] = { ativo: typeof x.ativo === "boolean" ? x.ativo : RESUMO_PADRAO[k].ativo, hora: Number.isFinite(h) && h >= a && h <= b ? h : RESUMO_PADRAO[k].hora };
  }
  return out;
}

/* Brasília não tem horário de verão desde 2019: UTC-3 fixo (mesma regra do resto da função) */
export function agoraBrasilia(agora: Date): { dia: string; hora: number } {
  const d = new Date(agora.getTime() - 3 * 3600e3);
  return { dia: d.toISOString().slice(0, 10), hora: d.getUTCHours() };
}

/* quais resumos estão na hora: ativo, hora atual entre a escolhida e a tolerância, e ainda não enviado hoje */
export function resumosDevidos(cfg: ResumoCfg, enviados: unknown, agora: Date): ResumoTipo[] {
  const { dia, hora } = agoraBrasilia(agora), env = (enviados && typeof enviados === "object" ? enviados : {}) as Record<string, any>;
  return (["manha", "noite"] as ResumoTipo[]).filter((k) => {
    const c = cfg[k]; if (!c.ativo) return false;
    if (hora < c.hora || hora > c.hora + RESUMO_TOLERANCIA_H) return false;
    return (env[k]?.dia ?? env[k]) !== dia;
  });
}

/* os serviços de push dos navegadores (Apple, Google, Mozilla, Microsoft): nenhum outro endereço recebe envio */
export function servicoDePush(e: string): boolean {
  try { const u = new URL(e); return u.protocol === "https:" && !u.port && !u.username && /^(fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*notify\.windows\.com)$/.test(u.hostname); } catch (_) { return false; }
}
/* o aviso semanal da casa: domingo, das 19h às 21h de Brasília (a hora certa e a tolerância do agendamento de hora em hora) */
export function naHoraDaSemana(dia: string, hora: number): boolean {
  return new Date(dia + "T12:00:00Z").getUTCDay() === 0 && hora >= 19 && hora <= 19 + RESUMO_TOLERANCIA_H;
}

/* registro finalizado ou arquivado na tela da família (dados.cicloVida): não gera mais aviso */
export function registroFechado(dados: unknown): boolean {
  const e = (dados as any)?.cicloVida?.estado;
  return e === "resolvido" || e === "arquivado";
}

/* casa = evento da família e da casa (registros: Olivia, Eddie, veículos, documentos), que a Fernanda também vê; href = a tela do site que mostra o evento */
export type Evento = { data: string; t: string; casa?: boolean; href?: string; financeiro?: boolean };   /* financeiro: contas e boletos (o briefing da Siri não fala deles) */
export type DadosResumo = {
  dia: string;                 /* hoje (AAAA-MM-DD, Brasília) */
  chuva?: string | null;       /* frase pronta da previsão (hoje na manhã, amanhã na noite) */
  agenda: Evento[];            /* mesmas fontes da Agenda (agendaServidor), janela de -7 a +3 dias */
  acabando?: string[];         /* só preenchido quando o dia (de hoje ou de amanhã) é dia de mercado */
  semana?: string[];           /* domingo de manhã: o resumo da semana que já existia */
  diasSemTreino?: number | null; /* dias desde o último treino (sem caminhada); null = sem dado */
  garminDesde?: string | null; /* última gravação da Garmin (ISO) quando está atrasada; null = em dia */
  capturas?: number;           /* itens pendentes na Caixa de entrada */
  sinais?: string[];           /* ocorrências abertas do Monitor (títulos) */
  saudeIA?: string | null;     /* Saúde Lote 3: a linha do resumo do dia escrito pela IA (só de manhã) */
};

const dBR = (s: string) => s.slice(8, 10) + "/" + s.slice(5, 7);
const somaDias = (d: string, n: number) => new Date(Date.parse(d + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);
const lista = (l: string[], max: number) => l.slice(0, max).join("; ") + (l.length > max ? ` e mais ${l.length - max}` : "");
const plural = (n: number, um: string, varios: string) => n + " " + (n === 1 ? um : varios);

/* linhas comuns às duas: pendências do próprio RAC (só quando existem) */
function pendencias(d: DadosResumo): string[] {
  const l: string[] = [];
  if (d.garminDesde) l.push(`⌚ Garmin sem sincronizar desde ${dBR(d.garminDesde.slice(0, 10))}; o RAC tenta de novo sozinho ao longo do dia.`);
  if (d.sinais?.length) l.push(`⚠ ${plural(d.sinais.length, "alerta aberto", "alertas abertos")}: ${lista(d.sinais, 2)}.`);
  if (d.capturas) l.push(`📥 ${plural(d.capturas, "item", "itens")} na Caixa de entrada para organizar.`);
  return l;
}

export type Aviso = { titulo: string; corpo: string; url: string; tag: string; linhas: number };

export function montarManha(d: DadosResumo): Aviso | null {
  const hoje = d.dia, l: string[] = [];
  const atrasados = d.agenda.filter((e) => e.data < hoje), deHoje = d.agenda.filter((e) => e.data === hoje);
  if (d.chuva) l.push(d.chuva);
  if (deHoje.length) l.push(`📅 Hoje: ${lista(deHoje.map((e) => e.t), 2)}.`);
  if (atrasados.length) l.push(`⏰ ${plural(atrasados.length, "item atrasado", "itens atrasados")}: ${lista(atrasados.map((e) => e.t), 1)}.`);
  if (d.acabando?.length) l.push(`🛒 Dia de mercado. Possivelmente acabando: ${lista(d.acabando, 5)}.`);
  if (d.saudeIA) l.push("🧠 " + d.saudeIA);
  if (d.diasSemTreino != null && d.diasSemTreino >= 3) l.push(`🏃 Último treino há ${d.diasSemTreino} dias.`);
  l.push(...pendencias(d));
  if (d.semana?.length) l.push("Sua semana: " + d.semana.join(" · "));
  if (!l.length) return null;
  const domingo = new Date(hoje + "T12:00:00Z").getUTCDay() === 0 && !!d.semana?.length;
  /* o toque abre o conteúdo que gerou o aviso (D-05, decidido em 11/12/2026): Resumo no domingo, Agenda, Lista, Caixa de entrada; sem nada disso, o RAC Hoje */
  const url = domingo ? "./#resumo" : deHoje.length || atrasados.length ? "./#agenda" : d.acabando?.length ? "./#lista" : d.capturas ? "./#caixa" : d.saudeIA ? "./#saude" : "./#rachoje";
  return { titulo: domingo ? "Bom dia · resumo da semana" : "Bom dia · seu dia no RAC", corpo: l.join("\n"), url, tag: "resumo-manha", linhas: l.length };
}

export function montarNoite(d: DadosResumo): Aviso | null {
  const amanha = somaDias(d.dia, 1), l: string[] = [];
  const deAmanha = d.agenda.filter((e) => e.data === amanha), atrasados = d.agenda.filter((e) => e.data < d.dia), deHoje = d.agenda.filter((e) => e.data === d.dia);
  if (deAmanha.length) l.push(`📅 Amanhã: ${lista(deAmanha.map((e) => e.t), 3)}.`);
  if (d.chuva) l.push(d.chuva);
  if (d.acabando?.length) l.push(`🛒 Amanhã costuma ser dia de mercado. Possivelmente acabando: ${lista(d.acabando, 5)}.`);
  const abertos = atrasados.length + deHoje.length;
  if (abertos) l.push(`⏰ Ainda em aberto: ${plural(abertos, "item", "itens")} (${lista(atrasados.concat(deHoje).map((e) => e.t), 1)}).`);
  l.push(...pendencias(d).filter((x) => !x.startsWith("⌚")));   /* o atraso da Garmin já vai de manhã; à noite seria repetição */
  if (!l.length) return null;
  return { titulo: "Prévia de amanhã · " + dBR(amanha), corpo: l.join("\n"), url: deAmanha.length || abertos ? "./#agenda" : d.acabando?.length ? "./#lista" : d.capturas ? "./#caixa" : "./#rachoje", tag: "resumo-noite", linhas: l.length };
}

/* ---------- briefing pela Siri (Lote 9, 20/12/2026) ----------
   "E aí Siri, briefing do RAC": o mesmo conteúdo do resumo da manhã, em frases para ouvir (sem emoji), e SEM a parte de contas
   (decisão do dono: contas, boletos e finanças ficam de fora). Sempre responde alguma coisa: dia vazio vira "nada pendente". */
const semEmoji = (t: string) => t.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}]/gu, "").replace(/\s+/g, " ").trim();
export function montarBriefing(d: DadosResumo): string {
  const hoje = d.dia, ag = d.agenda.filter((e) => !e.financeiro), l: string[] = [];
  const deHoje = ag.filter((e) => e.data === hoje), atrasados = ag.filter((e) => e.data < hoje), amanha = ag.filter((e) => e.data === somaDias(hoje, 1));
  if (d.chuva) l.push(semEmoji(d.chuva));
  l.push(deHoje.length ? `Hoje: ${lista(deHoje.map((e) => e.t), 3)}.` : "Nada na agenda para hoje.");
  if (atrasados.length) l.push(`${plural(atrasados.length, "item atrasado", "itens atrasados")}: ${lista(atrasados.map((e) => e.t), 2)}.`);
  if (amanha.length) l.push(`Amanhã: ${lista(amanha.map((e) => e.t), 2)}.`);
  if (d.acabando?.length) l.push(`Possivelmente acabando: ${lista(d.acabando, 4)}.`);
  if (d.saudeIA) l.push(semEmoji(d.saudeIA));
  if (d.diasSemTreino != null && d.diasSemTreino >= 3) l.push(`Último treino há ${d.diasSemTreino} dias.`);
  if (d.capturas) l.push(`${plural(d.capturas, "item", "itens")} na Caixa de entrada para organizar.`);
  if (d.sinais?.length) l.push(`${plural(d.sinais.length, "alerta aberto", "alertas abertos")}: ${lista(d.sinais, 2)}.`);
  return "Bom dia. " + l.join(" ");
}

/* dia de mercado: o dia da semana com mais notas nos últimos 120 dias (mesma regra que a rotina das 6h já usava) */
export function diaDeMercado(datasNotas: string[], dia: string): boolean {
  const sem = [0, 0, 0, 0, 0, 0, 0];
  for (const n of datasNotas) if (n >= somaDias(dia, -120) && n <= dia) sem[new Date(n + "T12:00:00Z").getUTCDay()]++;
  const max = Math.max(...sem); if (!max) return false;
  return new Date(dia + "T12:00:00Z").getUTCDay() === sem.indexOf(max);
}

/* chuva por hora (Open-Meteo, já em America/Sao_Paulo) para um dia, das 6h em diante; null = sem chuva relevante */
export function fraseChuva(h: { time: string[]; precipitation_probability: number[]; precipitation: number[] }, dia: string, rotulo: string): string | null {
  let ini = -1, fim = -1, max = 0, mm = 0;
  for (let i = 0; i < h.time.length; i++) {
    const hr = +h.time[i].slice(11, 13); if (h.time[i].slice(0, 10) !== dia || hr < 6) continue;
    const p = h.precipitation_probability[i] ?? 0, m = h.precipitation[i] ?? 0;
    if (p >= 60 || (p >= 40 && m >= 1)) { if (ini < 0) ini = hr; fim = hr; }
    max = Math.max(max, p); mm += m;
  }
  return ini < 0 ? null : `☔ Chuva em Sorocaba ${rotulo}, das ${ini}h às ${fim + 1}h (até ${max}%${mm >= 1 ? ", ~" + Math.round(mm) + " mm" : ""}).`;
}

/* ---------- seções do resumo pela Central de Notificações (096, 17/12/2026) ----------
   pessoal.notificacoes = {ativo, cats:{<cat>:{ativo, push, interno, tipos:{<tipo>:bool}}}}: cada linha do resumo pertence a uma categoria e a um tipo
   (mesmo catálogo de NUCLEO.NTF_CATALOGO, conferido em tests/notificacoes.test.mjs). Desligar a categoria ou o tipo tira a linha e a rotina nem lê a fonte.
   A casa (Fernanda) não recebe resumo desde 17/12/2026 (decisão do dono): os resumos da casa da Entrega 5 saíram daqui. */
export const SECOES_RESUMO = {
  compromissos: ["agenda", "compromissos"], chuva: ["agenda", "chuva"], casa: ["casa", "eventos"], acabando: ["compras", "acabando"],
  treino: ["saude", "treino"], garmin: ["saude", "garmin"], saudeia: ["saude", "ia"], sinais: ["ia", "sinais"], caixa: ["ia", "caixa"],
} as const;
export type Secoes = Record<keyof typeof SECOES_RESUMO, boolean>;
export function secoesDoResumo(v: unknown): Secoes {
  const p = (v && typeof v === "object" ? v : {}) as Record<string, any>, cats = (p.cats && typeof p.cats === "object" ? p.cats : {}) as Record<string, any>;
  const out = {} as Secoes;
  for (const k of Object.keys(SECOES_RESUMO) as (keyof Secoes)[]) {
    const [cat, tipo] = SECOES_RESUMO[k], c = (cats[cat] && typeof cats[cat] === "object" ? cats[cat] : {}) as Record<string, any>;
    out[k] = p.ativo !== false && c.ativo !== false && !(c.tipos && c.tipos[tipo] === false);
  }
  return out;
}
/* tira do resumo o que a Central desligou (eventos da casa = marcados casa; os demais são compromissos do dono) */
export function filtrarResumo(d: DadosResumo, s: Secoes): DadosResumo {
  return {
    ...d,
    chuva: s.chuva ? d.chuva ?? null : null,
    agenda: d.agenda.filter((e) => (e.casa === true ? s.casa : s.compromissos)),
    acabando: s.acabando ? d.acabando ?? [] : [],
    diasSemTreino: s.treino ? d.diasSemTreino ?? null : null,
    garminDesde: s.garmin ? d.garminDesde ?? null : null,
    sinais: s.sinais ? d.sinais ?? [] : [],
    saudeIA: s.saudeia ? d.saudeIA ?? null : null,
    capturas: s.caixa ? d.capturas ?? 0 : 0,
  };
}
/* de quem é cada registro → a tela da casa que o mostra */
export function rotaDoRegistro(quem: string): string | undefined {
  return quem === "olivia" ? "./#olivia" : quem === "eddie" ? "./#eddie" : quem === "docs" ? "./#documentos" : /^(civic|moto|c3)$/.test(quem) ? "./#veiculos" : undefined;
}
/* lembrete com hora: repete só quando havia aparelho e nenhum recebeu (ou o envio deu erro), no máximo 3 vezes; desligado ou sem aparelho não repete */
export const lembreteTentaDeNovo = (resultado: string, feitas: number) => feitas < 2 && (resultado === "falhou" || /^0 de [1-9]/.test(resultado));
