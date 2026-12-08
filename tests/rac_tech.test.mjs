// RAC Tech · identidade visual do site, dono e Fernanda desde 05/12/2026 (docs/rac-tech-identidade-visual.md). Trava: (1) css/rac-tech.css só vale para html.logado.rt e só escreve cor nos tokens;
// (2) paleta dos dois temas com contraste WCAG 2.2 AA medido par a par; (3) carregamento, cache offline e versão; (4) protótipos em ES5, sem banco nem IA, com as 10 áreas;
// (5) Chromium: a Fernanda (papel casa) recebe a identidade com o menu e o topo só do que ela acessa; RAC Hoje, Agenda e protótipos sem erro e sem rolagem lateral.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { pular, abrirApp, REGISTROS } from "./_app_simulado.mjs";

const ler = (f) => fs.readFileSync(new URL("../" + f, import.meta.url), "utf8");
const css = ler("css/rac-tech.css"), html = ler("index.html"), sw = ler("sw.js"), js = ler("js/rac-tech.js");
const FIM_TOKENS = "/* ---------- fim dos tokens";
const semComentario = (t) => t.replace(/\/\*[\s\S]*?\*\//g, "");

test("escopo: toda regra de css/rac-tech.css começa por html.logado.rt (logado; os dois papéis, decisão do dono de 05/12/2026)", () => {
  const corpo = semComentario(css).replace(/@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, "");
  const seletores = [];
  const re = /([^{}]+)\{/g; let m;
  while ((m = re.exec(corpo))) { const s = m[1].trim(); if (!s || /^@(media|supports)/.test(s)) continue; seletores.push(s); }
  assert.ok(seletores.length > 150, "o arquivo tem as regras do shell, componentes, Hoje e protótipos: " + seletores.length);
  for (const s of seletores) for (const parte of s.split(/,(?![^(]*\))/)) assert.match(parte.trim(), /^html\.logado\.rt/, "regra fora do escopo (html.logado.rt): " + parte.trim().slice(0, 90));
});

test("cores: hexadecimal e rgba só na camada de tokens; o resto usa var(--rt-*) / var(--rac-*)", () => {
  const i = css.indexOf(FIM_TOKENS); assert.ok(i > 0, "o marcador do fim dos tokens existe");
  const resto = semComentario(css.slice(i));
  assert.deepEqual(resto.match(/#[0-9A-Fa-f]{3,8}\b/g) || [], [], "cor escrita fora dos tokens");
  const rgba = (resto.match(/[a-z-]+:[^;{}]*rgba\(/g) || []).filter((x) => !/^box-shadow/.test(x));
  assert.deepEqual(rgba, [], "rgba fora dos tokens só em sombra");
  assert.ok(!/\b(?:hsl)a?\(/.test(resto), "sem hsl()");
});

/* contraste WCAG */
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ctr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
function bloco(inicio) { const i = css.indexOf(inicio); assert.ok(i >= 0, "bloco " + inicio); const j = css.indexOf("}", i); const t = {}; for (const m of css.slice(i, j).matchAll(/--(rt-[a-z0-9-]+):(#[0-9A-Fa-f]{6})/g)) t[m[1]] = m[2]; return t; }
const CLARO = bloco("html.logado.rt{"), ESCURO_MQ = bloco('@media (prefers-color-scheme: dark){html.logado.rt:not([data-theme="light"]){'), ESCURO = bloco('html.logado.rt[data-theme="dark"]{');

test("tokens: os dois blocos do escuro (escolhido e Auto no sistema escuro) são iguais; o claro tem os mesmos nomes", () => {
  assert.deepEqual(ESCURO_MQ, ESCURO);
  for (const k of Object.keys(ESCURO)) assert.ok(CLARO[k], "o claro também define --" + k);
  for (const k of ["rt-bg", "rt-surface-1", "rt-surface-2", "rt-surface-3", "rt-border", "rt-border-strong", "rt-text", "rt-text-muted", "rt-text-subtle", "rt-accent", "rt-accent-fill", "rt-accent-soft", "rt-success", "rt-warning", "rt-danger"]) assert.ok(ESCURO[k], "--" + k);
  assert.match(css, /--rt-horizonte:url\("\.\.\/icons\/rac-tech-horizonte-escuro\.svg"\)/); assert.match(css, /--rt-horizonte:url\("\.\.\/icons\/rac-tech-horizonte-claro\.svg"\)/);
  for (const f of ["icons/rac-tech-horizonte-escuro.svg", "icons/rac-tech-horizonte-claro.svg"]) assert.match(ler(f), /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/, f + " é um SVG próprio");
});

for (const [nome, T] of [["claro", CLARO], ["escuro", ESCURO]]) test(`contraste WCAG 2.2 AA no tema ${nome}: texto ≥ 4,5:1 em cada superfície, borda de campo ≥ 3:1, branco sobre o azul cheio, estados sobre a tinta`, () => {
  for (const s of ["rt-bg", "rt-surface-1", "rt-surface-2", "rt-surface-3"]) {
    for (const t of ["rt-text", "rt-text-muted", "rt-text-subtle", "rt-accent", "rt-success", "rt-warning", "rt-danger"]) assert.ok(ctr(T[t], T[s]) >= 4.5, `${t} sobre ${s}: ${ctr(T[t], T[s]).toFixed(2)}`);
  }
  for (const s of ["rt-surface-1", "rt-surface-2"]) assert.ok(ctr(T["rt-border-strong"], T[s]) >= 3, `borda de campo sobre ${s}: ${ctr(T["rt-border-strong"], T[s]).toFixed(2)}`);
  assert.ok(ctr(T["rt-on-accent"] || "#FFFFFF", T["rt-accent-fill"]) >= 4.5, "texto sobre o botão primário");
  assert.ok(ctr(T["rt-on-accent"] || "#FFFFFF", T["rt-accent-fill-hover"]) >= 4.5, "texto sobre o botão primário em foco/hover");
  assert.ok(ctr(T["rt-text"], T["rt-accent-soft"]) >= 4.5 && ctr(T["rt-accent"], T["rt-accent-soft"]) >= 4.5, "item ativo do menu e chip selecionado");
  for (const [f, b] of [["rt-success", "rt-success-soft"], ["rt-warning", "rt-warning-soft"], ["rt-danger", "rt-danger-soft"], ["rt-violet", "rt-violet-soft"], ["rt-green", "rt-green-soft"], ["rt-orange", "rt-orange-soft"], ["rt-pink", "rt-pink-soft"], ["rt-cyan", "rt-cyan-soft"]]) assert.ok(ctr(T[f], T[b]) >= 4.5, `${f} sobre ${b}: ${ctr(T[f], T[b]).toFixed(2)}`);
  /* calendário da Agenda (Etapa D, 05/12/2026): número azul no dia com 1–2 itens, texto no dia cheio, dia de fora com itens em texto secundário */
  for (const [f, b] of [["rt-accent", "rt-accent-soft"], ["rt-text", "rt-accent-soft-2"], ["rt-text-muted", "rt-accent-soft"], ["rt-text-muted", "rt-accent-soft-2"]]) assert.ok(ctr(T[f], T[b]) >= 4.5, `calendário: ${f} sobre ${b}: ${ctr(T[f], T[b]).toFixed(2)}`);
});

test("carregamento e cache: rac-tech.css vem depois de rac.css com a mesma versão; CSS, módulo e ilustrações no cache offline; marca rac. no cabeçalho do dono", () => {
  const v = /VERSAO = "([^"]+)"/.exec(sw)[1];
  const a = html.indexOf(`href="css/rac.css?v=${v}"`), b = html.indexOf(`href="css/rac-tech.css?v=${v}"`);
  assert.ok(a > 0 && b > a, "rac-tech.css carregado logo depois de rac.css, com ?v= da versão");
  for (const f of ["./css/rac-tech.css", "./js/rac-tech.js", "./icons/rac-tech-horizonte-escuro.svg", "./icons/rac-tech-horizonte-claro.svg"]) assert.ok(sw.includes(`"${f}"`), f + " no cache");
  const cab = html.slice(html.indexOf('<header class="admin-header"'), html.indexOf("</header>"));
  assert.match(cab, /class="rt-sinal"/); assert.match(cab, /<span class="rt-nome">rac<i>\.<\/i><\/span>/);
  assert.match(cab, /href="#sinais"[^>]*aria-label="Sinais e avisos"/); assert.match(cab, /href="#seguranca"[^>]*aria-label="Conta e segurança"/); assert.match(cab, /id="hdtema"/, "o botão de tema continua");
});

test("protótipos (js/rac-tech.js): ES5, sem banco, sem IA, sem armazenamento; as 10 áreas da prancha; marcados como demonstração; gráficos com racDica", () => {
  const limpo = js.replace(/\/\*[\s\S]*?\*\//g, "").replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, '""');
  assert.ok(!/\b(let|const)\s|=>|`|\bclass\s+\w|\.\.\.|\basync\b|\bawait\b/.test(limpo), "sintaxe além do ES5");
  assert.ok(!/\bSB\b|\.from\(|supabase|fetch\(|localStorage|racIA|XMLHttp/.test(js.replace(/\/\*[\s\S]*?\*\//g, "")), "o protótipo não lê nem grava nada");
  for (const a of ["hoje", "agenda", "compras", "financas", "saude", "casa", "memorias", "inbox", "noticias", "menu"]) assert.match(js, new RegExp(a + ":rtp"), "área " + a);
  assert.match(js, /dados de demonstração/); assert.ok((js.match(/racDica\.ligar\(/g) || []).length >= 2, "os gráficos usam a dica do site");
  const outros = fs.readdirSync(new URL("../js/", import.meta.url)).filter((f) => f.endsWith(".js") && f !== "rac-tech.js").map((f) => ler("js/" + f)).join("\n") + ler("nucleo.js");
  for (const n of [...js.matchAll(/^\s{2}(?:function|var) (\w+)/gm)].map((m) => m[1])) assert.ok(!new RegExp("(?:function|var)\\s+" + n + "\\b").test(outros), "nome global repetido: " + n);
});

/* ---------- navegador ---------- */
for (const tema of ["light", "dark"]) for (const [tela, w, h] of [["computador 1440", 1440, 900], ["iPhone 16 Pro Max 440", 440, 956]]) {
  test(`Fernanda (casa) · ${tela} · ${tema}: mesma identidade RAC Tech do dono (fundo, marca, avatar F), menu e topo só com o que ela acessa, sem rolagem lateral nem erro`, { skip: pular, timeout: 120000 }, async () => {
    const { pag, erros, fechar } = await abrirApp({ papel: "casa", tema, largura: w, altura: h, hash: "#mercado", tabelas: { registros: REGISTROS() } });
    try {
      await pag.waitForTimeout(1500);
      const m = await pag.evaluate(() => { const vis = (e) => !!e && getComputedStyle(e).display !== "none" && e.getClientRects().length > 0;
        const itens = [...document.querySelectorAll("#navgrp a.it")].filter((a) => getComputedStyle(a).display !== "none");
        return { casa: document.documentElement.classList.contains("casa"), bg: getComputedStyle(document.body).backgroundColor, marca: vis(document.querySelector(".hd-marca .rt-nome")),
          avatar: document.querySelector(".hd-perfil .rt-avatar").textContent, sino: vis(document.querySelector(".hd-sinais")), busca: vis(document.querySelector(".hd-busca")),
          itens: itens.length, soCasa: itens.every((a) => a.hasAttribute("data-casa")), titulosArea: [...document.querySelectorAll("#navgrp h4.areat")].filter(vis).length, barra: vis(document.querySelector("#barra")),
          fundoFoto: vis(document.querySelector(".bgpick")), over: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 }; });
      assert.ok(m.casa, "entrou como casa");
      const dono = await abrirApp({ papel: "dono", tema, largura: w, altura: h, hash: "#mercado", tabelas: { registros: REGISTROS() } });
      let bgDono; try { await dono.pag.waitForTimeout(1200); bgDono = await dono.pag.evaluate(() => getComputedStyle(document.body).backgroundColor); } finally { await dono.fechar(); }
      assert.equal(m.bg, bgDono, "o mesmo fundo do dono na mesma tela");
      assert.ok(m.marca, "marca rac. visível"); assert.equal(m.avatar, "F");
      assert.equal(m.sino, false, "sem o sino (Sinais é só do dono)"); assert.equal(m.busca, false, "sem a busca (a casa nunca teve busca)");
      assert.ok(m.itens >= 8 && m.soCasa, "menu só com as páginas da casa: " + m.itens); assert.equal(m.titulosArea, 0, "sem os títulos de área do dono"); assert.equal(m.barra, w <= 860, "RAC Mobile Lote 3 (08/12/2026): no celular a Fernanda tem a barra dela (Compras, Lista, Olivia, Memórias, Mais)");
      assert.equal(m.fundoFoto, false, "a foto de fundo antiga sai com a identidade nova"); assert.equal(m.over, false, "sem rolagem lateral");
      assert.deepEqual(erros, []);
    } finally { await fechar(); }
  });
  test(`dono · ${tela} · ${tema}: RAC Hoje com a identidade RAC Tech (fundo do token, marca rac., horizonte, acessos rápidos com ícone), sem rolagem lateral nem erro`, { skip: pular, timeout: 120000 }, async () => {
    const { pag, erros, fechar } = await abrirApp({ papel: "dono", tema, largura: w, altura: h, tabelas: { registros: REGISTROS() } });
    try {
      await pag.waitForSelector(".rh-faixa .rh-faixa-ico", { timeout: 15000 });
      const m = await pag.evaluate(() => { const bg = getComputedStyle(document.body).backgroundColor, hz = document.querySelector(".rt-horizonte"), it = [...document.querySelectorAll(".rh-faixa .rh-faixa-it")];
        return { bg, marca: (function () { var n = document.querySelector(".hd-marca .rt-nome"), r = n.getBoundingClientRect(); return getComputedStyle(n).display !== "none" && r.width > 10 && r.height > 10; })(), hz: hz && getComputedStyle(hz).backgroundImage, hzAlt: hz && hz.getBoundingClientRect().height, n: it.length, alvos: it.filter((e) => e.tagName === "A").every((e) => e.getBoundingClientRect().height >= 44),
          saud: document.querySelector(".rh-hero h2").textContent, dataAntes: (() => { const d = document.querySelector(".rh-hero .rh-hero-data").getBoundingClientRect(), t = document.querySelector(".rh-hero h2").getBoundingClientRect(); return d.top < t.top; })(),
          fonteMin: Math.min(...[...document.querySelectorAll("#rachoje *")].filter((e) => e.offsetParent && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())).map((e) => parseFloat(getComputedStyle(e).fontSize))),
          over: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 }; });
      assert.equal(m.bg, tema === "dark" ? "rgb(7, 11, 20)" : "rgb(243, 246, 251)", "fundo do token --rt-bg");
      assert.ok(m.marca, "marca rac. visível"); assert.match(m.hz, /rac-tech-horizonte-(escuro|claro)\.svg/); assert.match(m.hz, new RegExp(tema === "dark" ? "escuro" : "claro"));
      assert.ok(m.hzAlt >= 120, "faixa de horizonte com altura: " + m.hzAlt); assert.ok(m.n >= 2, "acessos rápidos"); assert.ok(m.alvos, "cada acesso tem alvo ≥ 44 px");
      assert.match(m.saud, /^(Bom dia|Boa tarde|Boa noite|Boa madrugada), Rayner\.$/); assert.ok(m.dataAntes, "a data fica em sobrelinha, acima da saudação");
      assert.ok(m.fonteMin >= 12, "nenhum texto abaixo de 12 px: " + m.fonteMin); assert.equal(m.over, false, "sem rolagem lateral");
      assert.deepEqual(erros, []);
    } finally { await fechar(); }
  });
}
test("protótipos: as 10 áreas abrem no shell real, sem erro nem rolagem lateral, e as interações mudam a tela (abas, calendário, filtros, busca do menu)", { skip: pular, timeout: 180000 }, async () => {
  const { pag, erros, fechar } = await abrirApp({ papel: "dono", tema: "dark", largura: 440, altura: 956 });
  try {
    for (const a of ["hoje", "agenda", "compras", "financas", "saude", "casa", "memorias", "inbox", "noticias", "menu"]) {
      await pag.evaluate((a) => { location.hash = "#componentes/rac-tech/" + a; }, a); await pag.waitForSelector(".rtp-tela", { timeout: 15000 });
      const m = await pag.evaluate(() => ({ demo: /dados de demonstração/.test(document.querySelector(".rtp-aviso").textContent), over: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1, ativo: document.querySelector('.rtp-nav [aria-current="page"]').textContent }));
      assert.ok(m.demo, a + ": marcado como demonstração"); assert.equal(m.over, false, a + ": sem rolagem lateral"); assert.match(m.ativo, /\d\d · /);
    }
    await pag.evaluate(() => { location.hash = "#componentes/rac-tech/agenda"; }); await pag.waitForSelector(".rtp-dia");
    await pag.click('.rtp-dia[aria-label^="11 de Dezembro"]'); assert.match(await pag.textContent(".rtp-tela .rtp-c7 h3"), /11 de dezembro/);
    await pag.evaluate(() => { location.hash = "#componentes/rac-tech/saude"; }); await pag.waitForSelector(".rtp-seg");
    await pag.click('.rtp-seg button:has-text("Ano")'); assert.match(await pag.textContent(".rtp-tela .rtp-cartao h3"), /Atividade do ano/);
    await pag.evaluate(() => { location.hash = "#componentes/rac-tech/menu"; }); await pag.waitForSelector(".rtp-menu a");
    await pag.fill(".rtp-celular input", "memo"); const itens = await pag.$$eval(".rtp-menu a", (l) => l.map((a) => a.getAttribute("href")));
    assert.deepEqual(itens, ["#memorias"], "a busca filtra as rotas reais");
    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

/* Etapa D (05/12/2026): a Agenda real com o calendário do mês da prancha. Alvos de 44 px até no celular de 390, texto ≥ 12 px, sem rolagem lateral; tocar num dia troca o painel ao lado */
for (const [w, alt] of [[390, 844], [440, 956], [1440, 900]]) for (const tema of ["dark", "light"]) {
  test(`Agenda RAC Tech · ${w} · ${tema}: calendário do mês com alvos de 44 px, texto ≥ 12 px, sem rolagem lateral; o dia escolhido muda o painel`, { skip: pular, timeout: 120000 }, async () => {
    const { pag, erros, fechar } = await abrirApp({ papel: "dono", tema, largura: w, altura: alt, hash: "#agenda", tabelas: { registros: REGISTROS() } });
    try {
      await pag.waitForSelector(".ag-cal-dia"); await pag.waitForTimeout(300);
      const m = await pag.evaluate(() => { const caixas = (s) => [...document.querySelectorAll(s)].map((e) => e.getBoundingClientRect()).filter((x) => x.width);
        const dias = caixas(".ag-cal-dia"), nav = caixas(".ag-cal-nav");
        return { n: dias.length, min: Math.min(...dias.concat(nav).map((x) => Math.min(x.width, x.height))), over: document.documentElement.scrollWidth > innerWidth + 1,
          fonte: Math.min(...[...document.querySelectorAll(".ag-mes *")].filter((e) => e.offsetParent && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())).map((e) => parseFloat(getComputedStyle(e).fontSize))),
          sel: document.querySelectorAll('.ag-cal-dia[aria-pressed="true"]').length };});
      assert.ok(m.n >= 28 && m.n % 7 === 0, "semanas completas: " + m.n); assert.ok(m.min >= 44, "alvos ≥ 44 px: " + m.min); assert.equal(m.over, false, "sem rolagem lateral"); assert.ok(m.fonte >= 12, "texto ≥ 12 px: " + m.fonte); assert.equal(m.sel, 1, "um dia escolhido (hoje)");
      const antes = await pag.textContent(".ag-dia-card .rac-t-cartao");
      await pag.click('.ag-cal-dia:not([aria-pressed="true"]):not(.ag-cal-dia--fora)'); const depois = await pag.textContent(".ag-dia-card .rac-t-cartao");
      assert.notEqual(depois, antes, "o painel mostra o dia tocado"); assert.deepEqual(erros, []);
    } finally { await fechar(); }
  });
}

/* Etapa D · Lote B (05/12/2026, decisão do dono: protótipo "Finanças" na aba Central, para os dois papéis; protótipo "Compras" na Lista de compras) */
for (const papel of ["dono", "casa"]) for (const [w, hgt] of [[440, 956], [1440, 900]]) for (const tema of ["dark", "light"]) {
  test(`Finanças RAC Tech na Central · ${papel} · ${w} · ${tema}: mês com ‹ ›, gasto do mês com o acumulado (pontos de 44 px, dica), categorias que somam 100%, sem rolagem lateral`, { skip: pular, timeout: 120000 }, async () => {
    const { pag, erros, fechar } = await abrirApp({ papel, tema, largura: w, altura: hgt, hash: "#mercado/central", tabelas: { registros: REGISTROS() } });
    try {
      await pag.waitForSelector("#mercado .fin .rtp-area .rtp-ponto", { timeout: 15000 });
      const m = await pag.evaluate(() => { const f = document.querySelector("#mercado .fin"), r = (e) => e.getBoundingClientRect();
        return { mes: f.querySelector(".fin-mes b").textContent, ant: f.querySelector('.fin-mes [aria-label="Mês anterior"]').disabled, prox: f.querySelector('.fin-mes [aria-label="Próximo mês"]').disabled,
          total: f.querySelector(".rtp-num").textContent, pontos: [...f.querySelectorAll(".rtp-ponto")].map((b) => Math.round(Math.min(r(b).width, r(b).height))), eixo: f.querySelectorAll(".rtp-eixo span").length,
          pcts: [...f.querySelectorAll(".rtp-cat-cab span:last-child")].map((s) => parseInt(s.textContent, 10)), setas: [...f.querySelectorAll(".fin-mes .rtp-icobtn")].map((b) => Math.round(r(b).height)),
          fonteMin: Math.min(...[...f.querySelectorAll("*")].filter((e) => e.offsetParent && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())).map((e) => parseFloat(getComputedStyle(e).fontSize))),
          alvos: [...f.querySelectorAll(".fin-tot,.fin-mini,.fin-cat")].map((b) => Math.round(r(b).height)), gastos: (document.querySelector("#mercado").innerText.match(/Gasto em novembro 2026/g) || []).length,
          over: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 }; });
      assert.ok(m.alvos.length >= 4 && m.alvos.every((x) => x >= 44), "gasto, compras, itens e categorias tocáveis com 44 px: " + m.alvos); assert.equal(m.gastos, 1, "o gasto do mês aparece uma vez só (sem duplicidade)");
      assert.match(m.mes, /^Novembro 2026$/); assert.equal(m.prox, true, "o último mês com compras não avança"); assert.equal(m.ant, false);
      assert.match(m.total, /^R\$\s?981,49$/, "o mesmo total da Central"); assert.ok(m.pontos.length >= 2 && m.pontos.length <= 9 && m.pontos.every((x) => x >= 44), JSON.stringify(m.pontos)); assert.equal(m.eixo, 4);
      assert.ok(m.pcts.length >= 1 && Math.abs(m.pcts.reduce((a, b) => a + b, 0) - 100) <= 2, "as categorias somam 100%: " + m.pcts); assert.ok(m.setas.every((x) => x >= 44));
      assert.ok(m.fonteMin >= 12, "texto ≥ 12 px: " + m.fonteMin); assert.equal(m.over, false, "sem rolagem lateral");
      await pag.hover("#mercado .fin .rtp-ponto.fim"); await pag.waitForTimeout(250);
      assert.match(await pag.evaluate(() => (document.querySelector(".racdica") || {}).textContent || ""), /acumulado/, "a dica mostra o acumulado");
      await pag.click('#mercado .fin-mes [aria-label="Mês anterior"]'); await pag.waitForTimeout(600);
      assert.match(await pag.evaluate(() => document.querySelector("#mercado .fin .fin-mes b").textContent), /^Outubro 2026$/, "‹ volta um mês");
      assert.deepEqual(erros, []);
    } finally { await fechar(); }
  });
}
test("Lista de compras RAC Tech (celular 440, dono e casa): abas em pílula e cada item como linha-cartão com alvos de 44 px, sem rolagem lateral", { skip: pular, timeout: 120000 }, async () => {
  for (const papel of ["dono", "casa"]) {
    const { pag, erros, fechar } = await abrirApp({ papel, tema: "dark", largura: 440, altura: 956, hash: "#lista", tabelas: { registros: REGISTROS(), lista: [{ id: "l1", tipo: "compra", item: "Leite", qtd: "2", feito: false, criado: "2026-12-01T10:00:00Z" }, { id: "l2", tipo: "compra", item: "Pão", qtd: null, feito: true, criado: "2026-12-01T10:01:00Z" }] } });
    try {
      await pag.waitForSelector("#lista .listaul li", { timeout: 15000 });
      const m = await pag.evaluate(() => { const r = (e) => e.getBoundingClientRect(), seg = document.querySelector("#lista .seg.famseg");
        return { raioSeg: parseFloat(getComputedStyle(seg).borderTopLeftRadius), abas: [...seg.children].map((a) => Math.round(r(a).height)), linhas: [...document.querySelectorAll("#lista .listaul li")].map((li) => Math.round(r(li).height)),
          tirar: [...document.querySelectorAll("#lista .listarm")].map((b) => Math.round(Math.min(r(b).width, r(b).height))), over: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 }; });
      assert.ok(m.raioSeg >= 20, papel + ": abas em pílula: " + m.raioSeg); assert.ok(m.abas.every((x) => x >= 44), papel + ": abas com 44 px");
      assert.equal(m.linhas.length, 2); assert.ok(m.linhas.every((x) => x >= 56), papel + ": linhas-cartão: " + m.linhas); assert.ok(m.tirar.every((x) => x >= 44), papel + ": tirar com 44 px: " + m.tirar);
      assert.equal(m.over, false); assert.deepEqual(erros, []);
    } finally { await fechar(); }
  }
});

/* Etapa D · Lote C (05/12/2026, pedido do dono: "aplique a todas as telas"): Saúde ganha a "Atividade da semana" (colunas do protótipo), Notícias ganha as abas em pílula e o destaque grande,
   o Inbox deixa o degradê antigo e o Veículo tem um só botão cheio no cartão (os dois papéis: a Fernanda também vê Veículos) */
test("Etapa D nas telas (celular 440, escuro e claro): Saúde, Notícias e Inbox do dono; Veículos dos dois papéis; alvos de 44 px, texto ≥ 12 px, sem rolagem lateral", { skip: pular, timeout: 240000 }, async () => {
  const S = await import("./_saude_ambiente.mjs"), hoje = new Date().toISOString().slice(0, 10);
  for (const tema of ["dark", "light"]) {
    const { pag, erros, fechar } = await abrirApp({ papel: "dono", tema, largura: 440, altura: 956, hash: "#saude", tabelas: { registros: REGISTROS(), garmin_dia: S.gerarDias(20, hoje), garmin_ativ: S.gerarAtivs(10, hoje) } });
    try {
      await pag.waitForSelector(".sh-ativsem .vb", { timeout: 15000 });
      const s = await pag.evaluate(() => { const g = document.querySelector(".sh-ativsem"), c = g.closest(".rac-card") || g.parentElement;
        return { n: g.querySelectorAll(".vb").length, tit: c.textContent.includes("Atividade da semana"), fonte: Math.min(...[...g.querySelectorAll(".vbv,.vbl b,.vbl small")].map((e) => parseFloat(getComputedStyle(e).fontSize))),
          valor: [...g.querySelectorAll(".vbv")].every((e) => /\d/.test(e.textContent)), over: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 }; });
      assert.equal(s.n, 7, "7 dias"); assert.ok(s.tit); assert.ok(s.fonte >= 12, "valor e dia com 12 px: " + s.fonte); assert.ok(s.valor, "valor fixo em cada coluna"); assert.equal(s.over, false);
      await pag.hover(".sh-ativsem .vb:last-child"); await pag.waitForTimeout(250);
      assert.match(await pag.evaluate(() => (document.querySelector(".racdica") || {}).textContent || ""), /min/, "a dica mostra os minutos");
      await pag.evaluate(() => { location.hash = "#newsletter"; }); await pag.waitForSelector(".nltabs a", { timeout: 15000 }); await pag.waitForTimeout(800);
      const n = await pag.evaluate(() => { const t = document.querySelector(".nltabs"), a = [...t.querySelectorAll("a")], d = document.querySelector(".nldest .nlcard");
        return { raio: parseFloat(getComputedStyle(t).borderRadius), alvos: a.map((x) => Math.round(x.getBoundingClientRect().height)), hero: d ? parseFloat(getComputedStyle(d.querySelector(".nltit")).fontSize) : null, heroFundo: d ? getComputedStyle(d).backgroundImage : "" }; });
      assert.ok(n.raio >= 20, "abas em pílula: " + n.raio); assert.ok(n.alvos.every((x) => x >= 44), "abas com 44 px: " + n.alvos);
      if (n.hero != null) { assert.ok(n.hero >= 20, "o primeiro destaque é o cartão grande: " + n.hero); assert.match(n.heroFundo, /gradient/); }
      await pag.evaluate(() => { location.hash = "#inbox"; }); await pag.waitForSelector(".inb-exemplo", { state: "attached", timeout: 15000 }); await pag.evaluate(() => document.querySelector(".inb-exemplo").click());
      await pag.waitForSelector(".inb-barra", { state: "attached", timeout: 15000 });
      assert.equal(await pag.evaluate(() => getComputedStyle(document.querySelector(".inb-barra")).backgroundImage), "none", "sem o degradê antigo no cabeçalho da caixa");
      assert.deepEqual(erros, []);
    } finally { await fechar(); }
  }
  for (const papel of ["dono", "casa"]) {
    const { pag, erros, fechar } = await abrirApp({ papel, tema: "dark", largura: 440, altura: 956, hash: "#veiculos", tabelas: { registros: REGISTROS() } });
    try {
      await pag.waitForSelector(".famhead", { timeout: 15000 }); await pag.waitForTimeout(500);
      const v = await pag.evaluate(() => { const c = document.querySelector(".famhead"); return { cheios: [...c.querySelectorAll("button.mkadd")].map((b) => b.textContent), over: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 }; });
      assert.deepEqual(v.cheios, ["⛽ Novo abastecimento"], papel + ": um só botão cheio no cartão do veículo"); assert.equal(v.over, false);
      assert.deepEqual(erros, []);
    } finally { await fechar(); }
  }
});
