#!/usr/bin/env node
// RAC Knowledge · ferramenta dos agentes (docs/conhecimento.md). Lê e grava os registros que moram no repositório (docs/conhecimento/registros/<tipo>/<nome>.md)
// e mantém o índice docs/conhecimento/indice.json, que o site importa para o banco com um toque do dono. Não usa rede, banco, chave nem dependência: só arquivos.
//   node scripts/conhecimento.mjs antes "o que vou fazer" [--completo]   COMPACTO (ANTES de implementar): regras em uma linha, estado vigente, decisões/erros/procedimentos pertinentes (erros primeiro), linhas do mapa e seções de documentos da tarefa; --completo traz os registros inteiros
//   node scripts/conhecimento.mjs mapa termos               só as linhas de docs/mapa.md que casam com os termos (não leia o mapa inteiro)
//   node scripts/conhecimento.mjs buscar termos [--tipo erro] [--tag x] [--categoria y] [--estado ativo]
//   node scripts/conhecimento.mjs ver <tipo/nome>           um registro inteiro
//   node scripts/conhecimento.mjs novo --tipo erro --titulo "..." [--categoria c] [--tags a,b] [--origem "PR #1"] [--conteudo "..."] [--motivo|--causa|--solucao|--prevencao "..."] [--relacionados tipo/nome,...] [--estado ativo] [--nome slug]
//   node scripts/conhecimento.mjs indice                    refaz o índice (depois de criar ou editar um .md à mão)
//   node scripts/conhecimento.mjs verificar                 confere os arquivos e se o índice está em dia (o teste do CI faz o mesmo)
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
createRequire(import.meta.url)(path.join(RAIZ, "nucleo.js"));
export const N = globalThis.RACnucleo;
export const DIR = path.join(RAIZ, "docs/conhecimento/registros"), INDICE = path.join(RAIZ, "docs/conhecimento/indice.json");

const hash = (t) => createHash("sha256").update(t.replace(/\r\n/g, "\n")).digest("hex");

const QUEM = 'diga em "origem" quem decidiu ("dono, <pedido>" ou "agente, recomendação")';
export const semDono = (i) => i.data_ref >= "2026-12-31" && (i.tipo === "regra" || (i.tipo === "decisao" && i.categoria === "produto")) && !/\b(dono|agente)\b/i.test(i.origem || "");
const doAgente = (i) => /^agente\b/i.test(i.origem || "") ? " (recomendação do agente: pode ser revista)" : "";
/* lê todos os .md; devolve { itens (com hash), problemas } */
export function lerTudo(dir = DIR) {
  const itens = [], problemas = [];
  if (!fs.existsSync(dir)) return { itens, problemas };
  for (const t of fs.readdirSync(dir).sort()) {
    const pasta = path.join(dir, t);
    if (!fs.statSync(pasta).isDirectory()) continue;
    for (const f of fs.readdirSync(pasta).sort()) {
      if (!f.endsWith(".md")) continue;
      const rel = `${t}/${f}`, texto = fs.readFileSync(path.join(pasta, f), "utf8"), r = N.knLerArquivo(texto, f.slice(0, -3));
      if (r.erro) { problemas.push(`${rel}: ${r.erro}`); continue; }
      if (r.reg.tipo !== t) { problemas.push(`${rel}: o tipo do cabeçalho (${r.reg.tipo}) não é o da pasta (${t})`); continue; }
      itens.push({ ...r.reg, hash: hash(texto) });
    }
  }
  /* governança (dono, 31/12/2026): regra e decisão de produto dizem quem decidiu, para recomendação do agente não virar regra do dono */
  for (const i of itens) if (semDono(i)) problemas.push(`${i.ref}: ${QUEM}`);
  const refs = new Set(itens.map((i) => i.ref));
  for (const i of itens) for (const x of i.relacionados) if (!refs.has(x)) problemas.push(`${i.ref}: relacionado inexistente (${x})`);
  itens.sort((a, b) => a.ref.localeCompare(b.ref));
  return { itens, problemas };
}
export const textoIndice = (itens) => `{"versao":1,"registros":[\n${itens.map((i) => "  " + JSON.stringify(i)).join(",\n")}\n]}\n`;
export function indiceEmDia(dir = DIR, arq = INDICE) {
  const { itens, problemas } = lerTudo(dir), atual = fs.existsSync(arq) ? fs.readFileSync(arq, "utf8") : "";
  return { itens, problemas, emDia: atual === textoIndice(itens) };
}

/* cria o arquivo de um registro novo (args no formato da linha de comando) e refaz o índice; devolve { ok, msg } */
export function criar(a, dir = DIR, arq = INDICE) {
  const reg = { tipo: a.tipo, titulo: a.titulo, categoria: a.categoria || "", tags: N.knTags(a.tags), estado: a.estado || "ativo", origem: a.origem || "", data_ref: a.data || new Date().toISOString().slice(0, 10),
    relacionados: String(a.relacionados || "").split(",").map((x) => x.trim()).filter(Boolean), conteudo: a.conteudo || "", motivo: a.motivo || "", causa: a.causa || "", solucao: a.solucao || "", prevencao: a.prevencao || "" };
  const slug = a.nome || N.knSlug(reg.titulo || ""), p = N.knValidar(reg);
  if (!/^[a-z0-9][a-z0-9._-]{2,100}$/.test(slug) || slug.includes("..")) p.push("nome do arquivo inválido (minúsculas, números, ponto, hífen e sublinhado; sem barra)");   // o comando é liberado em .claude/settings.json: nunca escreve fora de docs/conhecimento
  if (semDono(reg)) p.push(QUEM);
  if (p.length) return { ok: false, msg: "Não criei: " + p.join("; ") };
  const f = path.join(dir, String(reg.tipo), slug + ".md");
  if (fs.existsSync(f)) return { ok: false, msg: `Já existe ${reg.tipo}/${slug}: edite o arquivo (e rode "indice") ou use --nome` };
  fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, N.knParaArquivo(reg));
  const r = lerTudo(dir); if (r.problemas.length) { fs.unlinkSync(f); return { ok: false, msg: "Não criei: " + r.problemas.join("; ") }; }
  fs.writeFileSync(arq, textoIndice(r.itens)); return { ok: true, msg: `criado ${reg.tipo}/${slug} e índice refeito (${r.itens.length} registros)` };
}

function args(v) { const o = { _: [] }; for (let i = 0; i < v.length; i++) { if (v[i].startsWith("--")) o[v[i].slice(2)] = v[i + 1] && !v[i + 1].startsWith("--") ? v[++i] : "1"; else o._.push(v[i]); } return o; }
const linha = (i) => `- [${i.ref}] ${i.titulo}${i.estado !== "ativo" ? " (" + i.estado + ")" : ""}${i.categoria ? " · " + i.categoria : ""}`;
const completo = (i) => `### ${i.titulo}  [${i.ref}${i.estado !== "ativo" ? ", " + i.estado : ""}]\n` + N.knParaArquivo(i).replace(/^---[\s\S]*?---\n/, "").trim();


/* ---------- consulta contextual (Doctor RAC, 28/11/2026): só o que a tarefa pede ---------- */
const PARADAS = new Set(["lote", "novo", "nova", "para", "como", "fazer", "corrigir", "implementar", "criar", "ajustar", "sobre", "quando", "onde", "tarefa", "evolucao", "arquitetural", "transversal", "projeto", "sistema", "modulo", "pagina", "tela"]);
const norm = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const casa = (n, p) => n.includes(p.length >= 8 ? p.slice(0, 7) : p);   // 'compartilhados' casa com 'compartilhamento'
export const palavrasDe = (tarefa) => [...new Set(norm(tarefa).split(/[^a-z0-9]+/).filter((p) => p.length >= 4 && !PARADAS.has(p)))];
/* "supera <tipo>/<nome>" no texto de um registro marca o citado como SUBSTITUÍDO (continua guardado; só deixa de ocupar o contexto) */
export function superados(itens) {
  const refs = new Set(itens.map((i) => i.ref)), mapa = new Map();
  for (const i of itens) for (const m of String(i.conteudo || "").matchAll(/[Ss]upera (?:o registro |a decisão |o texto antigo de )?((?:estado|decisao|erro|regra|procedimento|diario)\/[a-z0-9._-]+)/g)) {
    const alvo = m[1].replace(/[.]+$/, ""); if (refs.has(alvo) && alvo !== i.ref) mapa.set(alvo, i.ref);
  }
  return mapa;
}
const primeiraFrase = (t, max) => { const x = String(t || "").replace(/\s+/g, " ").trim(), m = /^(.{40,}?[.!?])(\s|$)/.exec(x); const f = m ? m[1] : x; return f.length > max ? f.slice(0, max - 1).trimEnd() + "…" : f; };
const resumo = (i, max) => { const corpo = [i.conteudo, i.causa && "Causa: " + i.causa, i.solucao && "Solução: " + i.solucao, i.prevencao && "Prevenção: " + i.prevencao, i.motivo && "Motivo: " + i.motivo].filter(Boolean).join(" "); const x = corpo.replace(/\s+/g, " ").replace(/#+ /g, "").trim(); return x.length > max ? x.slice(0, max - 1).trimEnd() + "…" : x; };
/* pontua os registros pelas palavras da tarefa; palavra que aparece em quase tudo vale pouco */
function pontuar(lista, palavras) {
  const pont = new Map(), n = Math.max(lista.length, 1);
  for (const p of palavras) { const achados = N.knBusca(lista, { q: p }); const peso = Math.log(n / (1 + achados.length)) + 1; for (const i of achados) { const noTitulo = norm(i.titulo + " " + (i.tags || []).join(" ")).includes(p); pont.set(i, (pont.get(i) || 0) + Math.max(peso, 0.2) * (noTitulo ? 3 : 1)); } }
  return [...pont.entries()].sort((a, b) => b[1] - a[1] || String(b[0].data_ref).localeCompare(String(a[0].data_ref)));
}
/* linhas de docs/mapa.md que casam com os termos (cada linha de tabela é um módulo) */
export function linhasDoMapa(palavras, max = 4, arq = path.join(RAIZ, "docs/mapa.md")) {
  if (!fs.existsSync(arq) || !palavras.length) return [];
  const linhas = fs.readFileSync(arq, "utf8").split("\n"), out = [];
  linhas.forEach((l, k) => { if (!/^\|/.test(l) || /^\|[-| ]+\|$/.test(l) || /^\| (Módulo|Item)/.test(l)) return; const n = norm(l); const pts = palavras.filter((p) => casa(n, p)).length; if (pts) out.push({ pts, k: k + 1, l }); });
  return out.sort((a, b) => b.pts - a.pts || a.k - b.k).slice(0, max);
}
/* títulos de seção dos documentos (planejamento e docs/*.md) que casam com os termos: dá o arquivo e a linha para ler só a seção */
export function secoesDeDocs(palavras, max = 6, raiz = RAIZ) {
  if (!palavras.length) return [];
  const arqs = []; const varre = (d) => { if (!fs.existsSync(d)) return; for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) { if (!["conhecimento", "img"].includes(f.name)) varre(p); } else if (f.name.endsWith(".md") && f.name !== "historico-diario.md" && f.name !== "mapa.md") arqs.push(p); } };
  varre(path.join(raiz, "docs"));
  const out = [];
  for (const a of arqs) fs.readFileSync(a, "utf8").split("\n").forEach((l, k) => { if (!/^#{1,3} /.test(l)) return; const n = norm(l) + " " + norm(path.basename(a)); const pts = palavras.filter((p) => casa(n, p)).length; if (pts) out.push({ pts, arq: path.relative(raiz, a).replace(/\\/g, "/"), k: k + 1, t: l.replace(/^#+ /, "").slice(0, 110) }); });
  return out.sort((a, b) => b.pts - a.pts || a.arq.localeCompare(b.arq) || a.k - b.k).slice(0, max);
}
/* registros parecidos (mesmo tipo, títulos com muitas palavras em comum): aviso para corrigir em vez de duplicar */
export function parecidos(itens, reg, limite = 0.5) {
  const tk = (s) => new Set(norm(s).split(/[^a-z0-9]+/).filter((x) => x.length > 3)), a = tk(reg.titulo), out = [];
  for (const i of itens) { if (i.tipo !== reg.tipo) continue; const b = tk(i.titulo), inter = [...a].filter((x) => b.has(x)).length, uni = new Set([...a, ...b]).size; if (uni && inter / uni >= limite) out.push(i); }
  return out;
}

function antesCompleto(itens, tarefa) {
  const at = itens.filter((i) => i.estado === "ativo"), sai = [];
  sai.push("# RAC Knowledge · antes de implementar\n", "## Regras permanentes (valem sempre)\n" + (at.filter((i) => i.tipo === "regra").map(completo).join("\n\n") || "(nenhuma)"));
  sai.push("\n## Estado atual do projeto\n" + (at.filter((i) => i.tipo === "estado").map(completo).join("\n\n") || "(nenhum)"));
  const palavras = [...new Set(N.knSlug(tarefa || "").split("-").filter((p) => p.length >= 4))], pont = new Map();
  for (const p of palavras) for (const i of N.knBusca(itens.filter((x) => x.estado !== "arquivado" && ["decisao", "erro", "procedimento"].includes(x.tipo)), { q: p })) pont.set(i, (pont.get(i) || 0) + 1);
  const rel = [...pont.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map((e) => e[0]);
  sai.push("\n## Relacionados à tarefa (decisões, erros e procedimentos)\n" + (rel.length ? rel.map(completo).join("\n\n") : tarefa ? "(nada encontrado para: " + palavras.join(", ") + ")" : "(passe a tarefa entre aspas)"));
  sai.push("\nLeia os de tipo erro e decisão com atenção: repetir um erro registrado ou desfazer uma decisão aprovada é falha. Ao terminar, registre o que for novo (docs/conhecimento.md).");
  return sai.join("\n");
}

function antes(itens, tarefa, opc = {}) {
  if (opc.completo) return antesCompleto(itens, tarefa);
  const sup = superados(itens), at = itens.filter((i) => i.estado === "ativo" && !sup.has(i.ref)), palavras = palavrasDe(tarefa), sai = [];
  sai.push("# RAC Knowledge · antes de implementar (compacto: `ver <ref>` abre um registro inteiro; `--completo` traz tudo)\n");
  sai.push("## Regras permanentes (uma linha cada; o texto completo está no CLAUDE.md e em `ver regra/...`)\n" + (at.filter((i) => i.tipo === "regra").map((i) => `- [${i.ref}] ${i.titulo}${doAgente(i)}`).join("\n") || "(nenhuma)"));
  /* estado vigente: o mais pertinente à tarefa e o mais recente (o que foi substituído fica de fora) */
  const estados = at.filter((i) => i.tipo === "estado"), porTarefa = pontuar(estados, palavras).slice(0, 3).map((e) => e[0]), recentes = [...estados].sort((a, b) => String(b.data_ref).localeCompare(String(a.data_ref))).slice(0, 2), ve = [...new Set([...porTarefa, ...recentes])];
  sai.push("\n## Estado vigente (substituídos omitidos: " + [...sup.keys()].filter((r) => r.startsWith("estado/")).length + ")\n" + (ve.map((i) => `- [${i.ref}] ${i.titulo}\n  ${resumo(i, 420)}`).join("\n") || "(nenhum)"));
  const cand = itens.filter((x) => x.estado !== "arquivado" && !sup.has(x.ref) && ["decisao", "erro", "procedimento"].includes(x.tipo)), pont = pontuar(cand, palavras);
  /* erros e outros são ranqueados à parte (erro registrado não pode ficar escondido atrás de decisão); em cada grupo, só o que chega a 45% da melhor pontuação */
  const grupo = (l, max) => { const topo = l.length ? l[0][1] : 0; return l.filter((e) => e[1] >= topo * 0.45).slice(0, max).map((e) => e[0]); };
  const rel = [...grupo(pont.filter((e) => e[0].tipo === "erro"), 4), ...grupo(pont.filter((e) => e[0].tipo !== "erro"), 5)];
  sai.push("\n## Relacionados à tarefa: erros, depois decisões e procedimentos (" + rel.length + " de " + pont.length + " encontrados)\n" + (rel.length ? rel.map((i) => `- [${i.ref}] ${i.titulo}${doAgente(i)}\n  ${resumo(i, 380)}`).join("\n") : tarefa ? "(nada encontrado para: " + palavras.join(", ") + ")" : "(passe a tarefa entre aspas)"));
  const fontes = [...new Set([...rel, ...ve].flatMap((i) => [...resumo(i, 4000).matchAll(/\b(docs\/[A-Za-z0-9_./-]+\.md)/g)].map((m) => m[1])))].slice(0, 6);
  if (fontes.length) sai.push("\n## Documentos citados por esses registros\n" + fontes.map((f) => "- " + f).join("\n"));
  const mapa = linhasDoMapa(palavras); if (mapa.length) sai.push("\n## Mapa (docs/mapa.md, só as linhas pertinentes)\n" + mapa.map((m) => `- (linha ${m.k}) ` + m.l.replace(/\s+/g, " ").slice(0, 600)).join("\n"));
  const sec = secoesDeDocs(palavras); if (sec.length) sai.push("\n## Seções de documentos pertinentes (leia só a seção: Read com offset na linha)\n" + sec.map((x) => `- ${x.arq}:${x.k} · ${x.t}`).join("\n"));
  sai.push("\nLeia os de tipo erro e decisão com atenção: repetir um erro registrado ou desfazer uma decisão aprovada é falha. Ao terminar, registre o que for novo (docs/conhecimento.md).");
  return sai.join("\n");
}

export function principal(argv) {
  const [cmd, ...resto] = argv, a = args(resto);
  if (cmd === "indice") {
    const { itens, problemas } = lerTudo();
    if (problemas.length) { console.error("Problemas:\n- " + problemas.join("\n- ")); return 1; }
    fs.writeFileSync(INDICE, textoIndice(itens)); console.log(`índice refeito: ${itens.length} registros`); return 0;
  }
  if (cmd === "verificar") {
    const r = indiceEmDia();
    if (r.problemas.length) { console.error("Problemas:\n- " + r.problemas.join("\n- ")); return 1; }
    if (!r.emDia) { console.error("docs/conhecimento/indice.json está desatualizado: rode  node scripts/conhecimento.mjs indice"); return 1; }
    const refs = new Set(r.itens.map((i) => i.ref)), avisos = [];
    for (const i of r.itens) for (const m of String(i.conteudo || "").matchAll(/[Ss]upera (?:o registro |a decisão |o texto antigo de )?((?:estado|decisao|erro|regra|procedimento|diario)\/[a-z0-9._-]+)/g)) { const alvo = m[1].replace(/[.]+$/, ""); if (!refs.has(alvo)) avisos.push(`${i.ref}: "supera" cita registro inexistente (${alvo})`); }
    console.log(`ok: ${r.itens.length} registros, índice em dia` + (avisos.length ? `\naviso (não reprova): ${avisos.length} citação(ões) de "supera" sem registro:\n- ` + avisos.join("\n- ") : "")); return 0;
  }
  const { itens, problemas } = lerTudo();
  if (problemas.length) console.error("Aviso (arquivos com problema, ignorados):\n- " + problemas.join("\n- ") + "\n");
  if (cmd === "antes") { console.log(antes(itens, a._.join(" "), { completo: !!a.completo })); return 0; }
  if (cmd === "mapa") { const m = linhasDoMapa(palavrasDe(a._.join(" ")), 6); console.log(m.length ? m.map((x) => { const t = x.l.replace(/\s+/g, " "); return `(linha ${x.k}) ` + (t.length > 1100 ? t.slice(0, 1100) + " … (linha completa em docs/mapa.md)" : t); }).join("\n") : "nada encontrado no mapa"); return 0; }
  if (cmd === "buscar" || cmd === "listar") {
    const r = N.knBusca(itens, { q: a._.join(" "), tipo: a.tipo, tag: a.tag, categoria: a.categoria, estado: a.estado });
    const sup = superados(itens); console.log(r.length ? r.map((i) => linha(i) + (sup.has(i.ref) ? ` (superado por ${sup.get(i.ref)})` : "")).join("\n") : "nada encontrado"); return 0;
  }
  if (cmd === "ver") {
    const i = itens.find((x) => x.ref === a._[0]); if (!i) { console.error("não existe: " + a._[0]); return 1; }
    console.log(completo(i)); return 0;
  }
  if (cmd === "novo") {
    const pr = parecidos(itens, { tipo: a.tipo, titulo: a.titulo || "" }).filter((i) => i.estado === "ativo");
    const r = criar(a); (r.ok ? console.log : console.error)(r.msg);
    if (r.ok && pr.length) console.log(`Aviso: já existe(m) registro(s) parecido(s) do mesmo tipo. Se for o mesmo assunto, corrija o existente (ou cite "supera <ref>"):\n- ` + pr.map((i) => i.ref).join("\n- "));
    return r.ok ? 0 : 1; }
  console.error("uso: node scripts/conhecimento.mjs antes|mapa|buscar|listar|ver|novo|indice|verificar (veja o topo do arquivo)"); return 2;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(principal(process.argv.slice(2)));
