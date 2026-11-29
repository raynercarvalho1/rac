// Validação visual · tipografia (docs/validacao-visual.md): lista os maiores tamanhos de fonte por rota, com a classe responsável, para achar a escala exagerada. Uso: bash scripts/nuvem_testes.sh --node scripts/validacao_visual_tipografia.mjs
const RAIZ = (process.env.RAC_RAIZ || new URL("../", import.meta.url).pathname).replace(/\/?$/, "/");   // RAC_RAIZ = outra cópia do site (ex.: a main limpa, para o "antes")
const { abrirApp, REGISTROS } = await import(RAIZ + "tests/_app_simulado.mjs");
const ROTAS = ["rachoje", "mercado/central", "mercado/painel", "mercado/notas", "saude", "agenda", "lista", "sistema", "mercado/categoria/Bebidas"];
const { pag, fechar } = await abrirApp({ papel: "dono", tema: "light", largura: 1440, altura: 900, tabelas: { registros: REGISTROS() } });
const tot = {};
try { for (const r of ROTAS) { await pag.evaluate((x) => { location.hash = "#" + x; }, r); await pag.waitForTimeout(1800);
  const m = await pag.evaluate(() => { const out = {}; document.querySelectorAll("main *").forEach((e) => { if (!e.offsetParent) return; const t = [...e.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()).map((n) => n.textContent.trim()).join(" "); if (!t) return; const fs = Math.round(parseFloat(getComputedStyle(e).fontSize) * 10) / 10; const k = e.tagName.toLowerCase() + "." + String(e.className).split(" ").slice(0, 2).join("."); (out[fs] = out[fs] || new Set()).add(k + ":" + t.slice(0, 18)); }); return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, [...v].slice(0, 4)])); });
  console.log("==", r); for (const [fs, l] of Object.entries(m).sort((a, b) => b[0] - a[0]).slice(0, 7)) console.log(fs, l.join(" | ")); } } finally { await fechar(); }
