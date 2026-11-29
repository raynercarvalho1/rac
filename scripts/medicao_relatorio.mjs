// Medição de desempenho (docs/medicao-desempenho.md) · monta o relatório em Markdown das execuções de LABORATÓRIO (SIMULAÇÃO) de uma pasta.
// Uso: node scripts/medicao_relatorio.mjs <pasta com laboratorio-*.json> > relatorio.md
import fs from "node:fs";
import path from "node:path";

const pasta = process.argv[2]; if (!pasta) { console.error("uso: medicao_relatorio.mjs <pasta>"); process.exit(2); }
const arqs = fs.readdirSync(pasta).filter((f) => /^laboratorio-.*\.json$/.test(f)).sort(); if (!arqs.length) { console.error("nenhum laboratorio-*.json em " + pasta); process.exit(1); }
const ordem = ["sem-limite", "wifi", "lte", "3g"], res = arqs.map((f) => JSON.parse(fs.readFileSync(path.join(pasta, f), "utf8")).resumo).sort((a, b) => ordem.indexOf(a.perfil) - ordem.indexOf(b.perfil));
const kb = (n) => (n == null ? "—" : (n / 1024).toFixed(0)), ms = (n) => (n == null ? "—" : String(Math.round(n))), L = [];
L.push(`**${res[0].tipo}** · versão ${res[0].versao} · medianas de ${res[0].repeticoes} execuções por perfil. Perfil = rede (Mbit/s e latência) e fator de CPU; ver o cabeçalho de \`scripts/medicao_laboratorio.mjs\` para tudo o que é simulado.`, "");
L.push("| Perfil | CPU | FCP ms | LCP ms | RAC Hoje pronto ms | Hoje pronto (quente) ms | Bloqueio TBT ms | Página: req / KB | Service worker: req / KB | Quente: req / KB |", "|---|---|---|---|---|---|---|---|---|---|");
for (const r of res) { const m = r.medianas; L.push(`| ${r.perfil} | ${r.cpu}x | ${ms(m.fcpMs)} | ${ms(m.lcpMs)} | ${ms(m.hojeProntoMs)} | ${ms(m.hojeProntoQuenteMs)} | ${ms(m.tbtMs)} | ${ms(m.reqFrio)} / ${kb(m.bytesFrio)} | ${ms(m.reqSwFrio)} / ${kb(m.bytesSwFrio)} | ${ms(m.reqQuente)} / ${kb(m.bytesQuente)} |`); }
L.push("", "| Perfil | Rolagem p95 de quadro ms | Quadros lentos % | Mercado ms | Saúde ms | Agenda ms | Timeline ms | Volta ao Hoje ms |", "|---|---|---|---|---|---|---|---|");
for (const r of res) { const m = r.medianas, n = m.navegacaoMs; L.push(`| ${r.perfil} | ${ms(m.rolagemP95ms)} | ${ms(m.rolagemPctLentos)} | ${ms(n.mercado)} | ${ms(n.saude)} | ${ms(n.agenda)} | ${ms(n.timeline)} | ${ms(n.rachoje)} |`); }
const f = res[0], so = f.sobreposicaoPaginaServiceWorker; if (so) L.push("", `**Página × service worker na carga fria (execução 1, perfil ${f.perfil}):** ${so.arquivosEmAmbos} arquivos foram buscados pela página **e** pelo service worker (${kb(so.bytesSwEmArquivosDaPagina)} KB repetidos); ${kb(so.bytesSwSoDoSw)} KB só do service worker.`);
const f2 = f; L.push("", `**Scripts do site na carga fria da página (${f.scriptsCargaFria.length}):** ${f.scriptsCargaFria.join(", ")}.`, "");
for (const [t, s] of Object.entries(f.scriptsPorTela)) L.push(`- Ao abrir **${t}** pela primeira vez nesta sessão, chegaram: ${s.length ? s.join(", ") : "nenhum script novo"}.`);
L.push("", `**Outros hosts pedidos pela página:** ${f.outrosHosts.join(", ") || "nenhum"} (neste laboratório não respondem; no aparelho respondem).`, `**Estabilidade (execuções):** ${f.estabilidade.map((e) => `${e.navegacoesDoDocumento} mudança(s) de endereço (inclui o #), ${e.eventosLoad} load(s), ${e.quedas} queda(s), ${e.errosDePagina} erro(s) de página`).join(" | ")}.`);
console.log(L.join("\n"));
