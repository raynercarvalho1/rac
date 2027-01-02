/* Validação de design, Lotes 2 e 3 (30/12/2026; docs/design-system.md): um desenho só de aba, 16 px entre blocos, indicadores com o mesmo fundo, ícone de linha no lugar de emoji,
   a paisagem do RAC Hoje com a saudação dentro, "Capturas", "Como funciona", voltar flutuante só rolado e o MBA começando pelo curso. */
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
globalThis.window = globalThis; createRequire(import.meta.url)("../nucleo.js"); const N = globalThis.RACnucleo, ler = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const { pular, abrirApp, REGISTROS } = await import("./_app_simulado.mjs");
const ir = async (pag, rota, espera) => { await pag.evaluate((r) => { location.hash = "#" + r; }, rota); await pag.waitForSelector(espera, { timeout: 20000 }); await pag.waitForTimeout(400); };
const lum = (r, g, b) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };

/* contraste medido no desenho: esconde o texto e lê a cor atrás dele, em cada cena */
const contraste = async (pag, tema, seletor) => {
  await pag.addStyleTag({ content: "*{animation:none!important;transition:none!important}" });
  for (const cena of ["amanhecer", "dia", "tarde", "noite", "chuva"]) {
    const alvo = await pag.evaluate(({ c, sel }) => { const p = document.querySelector("#rachoje-view .rt-horizonte"); p.removeAttribute("data-chuva"); if (c === "chuva") p.setAttribute("data-chuva", "sim"); else p.dataset.momento = c;
      const l = [...p.querySelectorAll(sel)].map((e) => { const g = document.createRange(); g.selectNodeContents(e); const b = g.getBoundingClientRect(); return { cor: getComputedStyle(e).color.match(/\d+/g).slice(0, 3).map(Number), x: b.left, y: b.top, w: b.width, h: b.height }; });
      p.firstElementChild.style.visibility = "hidden"; return l; }, { c: cena, sel: seletor });
    const png = (await pag.screenshot()).toString("base64");
    const pior = await pag.evaluate(async ({ png, alvo }) => { const i = new Image(); i.src = "data:image/png;base64," + png; await i.decode(); const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const x = c.getContext("2d"); x.drawImage(i, 0, 0); const k = i.width / innerWidth;
      document.querySelector("#rachoje-view .rt-horizonte").firstElementChild.style.visibility = "";
      return alvo.map((a) => { const d = x.getImageData(a.x * k, a.y * k, a.w * k, a.h * k).data, s = []; for (let j = 0; j < d.length; j += 28) s.push([d[j], d[j + 1], d[j + 2]]); return s; }); }, { png, alvo });
    alvo.forEach((a, n) => { const lt = lum(...a.cor), min = Math.min(...pior[n].map((p) => { const lf = lum(...p); return (Math.max(lt, lf) + 0.05) / (Math.min(lt, lf) + 0.05); })); assert.ok(min >= 4.5, `${tema}, ${cena}, texto ${n}: contraste ${min.toFixed(2)}`); });
  }
};

test("núcleo: a hora escolhe a cena, a chuva vem só da frase do tempo e a etiqueta encurta sem perder número", () => {
  assert.deepEqual([0, 4, 5, 7, 8, 16, 17, 18, 19, 23].map(N.hojeMomento), ["noite", "noite", "amanhecer", "amanhecer", "dia", "dia", "tarde", "tarde", "noite", "noite"]);
  assert.equal(N.hojeChove("Em Sorocaba: 24 graus agora; sem chuva prevista nas próximas horas."), false); assert.equal(N.hojeChove("Em Sorocaba: 20 graus agora; chuva a partir das 15h."), true);
  assert.equal(N.hojeChove(null), false, "sem a frase, não adivinha");
  assert.equal(N.hojeTempoCurto("Em Sorocaba: 24 graus agora, máxima 29, mínima 18; sem chuva prevista nas próximas horas."), "Sorocaba: 24° agora, máx. 29°, mín. 18°, sem chuva");
  assert.equal(N.hojeTempoCurto("Tempo indisponível."), "Tempo indisponível");
});

test("Capturas: a página das capturas não divide mais o nome com a caixa de entrada do e-mail", () => {
  assert.match(ler("js/rotas.js"), /titulo:"Capturas"/); assert.ok(!/Caixa de entrada/.test(ler("js/rotas.js").replace(/\/\*[\s\S]*?\*\//g, "")));
  assert.match(ler("js/inbox.js"), /"Caixa de entrada"/, "a do e-mail continua com o nome dela");
});

for (const tema of ["dark", "light"]) test(`RAC Hoje no iPhone (${tema}): saudação, tempo e atualizar dentro da paisagem; indicadores antes da nota; texto legível em qualquer hora e com chuva`, { skip: pular, timeout: 120000 }, async () => {
  const { pag, erros, fechar } = await abrirApp({ hash: "#rachoje", papel: "dono", tema, largura: 440, altura: 956, tabelas: { registros: REGISTROS() } });
  try {
    await pag.waitForSelector("#rachoje-view .rh-faixa-it", { timeout: 20000 });
    const m = await pag.evaluate(() => {
      HOJE.coleta.fontes.tempo = { ok: true, v: "Em Sorocaba: 24 graus agora, máxima 29, mínima 18; sem chuva prevista nas próximas horas." }; hjDesenhar();
      const q = (s) => document.querySelector(s), R = (e) => e.getBoundingClientRect(), p = q("#rachoje-view .rt-horizonte"), a = q("#atubtn"), t = q("#rachoje-view .rh-hero h2"), filhos = [...p.parentNode.children];
      return { dentro: p.contains(t) && p.contains(q("#rachoje-view .rh-chip")), umaLinha: R(t).height < 45, chip: R(q("#rachoje-view .rh-chip")).height, atu: R(a).top >= R(p).top && R(a).bottom <= R(p).bottom && R(a).left > R(t).right - 60, alt: R(p).height,
        momento: p.dataset.momento, ordem: [".rh-faixa", ".rh-nota-slot"].map((s) => filhos.findIndex((e) => e.matches(s) || e.querySelector(s))), nota: R(q(".rh-nota-slot")).height, notaCartao: !!q(".rh-nota-slot .rac-card"), topoFaixa: R(q(".rh-faixa")).top, lateral: document.documentElement.scrollWidth - innerWidth };
    });
    assert.ok(m.dentro, "saudação e tempo dentro da paisagem"); assert.ok(m.umaLinha, "a saudação cabe em uma linha"); assert.ok(m.chip < 40, "o tempo cabe em uma linha: " + m.chip); assert.ok(m.atu, "atualizar no canto da paisagem");
    assert.ok(m.alt <= 240, "paisagem compacta: " + m.alt); assert.ok(m.topoFaixa < 340, "os indicadores começam no alto da tela: " + m.topoFaixa); assert.match(m.momento, /^(amanhecer|dia|tarde|noite)$/);
    assert.ok(m.ordem[0] > 0 && m.ordem[1] === m.ordem[0] + 1, "indicadores e, logo depois, a nota: " + m.ordem); assert.ok(m.nota <= 48 && !m.notaCartao, "nota vazia ocupa só uma linha"); assert.equal(m.lateral, 0);
    await contraste(pag, tema, ".rh-hero-data,h2,.rh-hero-resumo");
    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

test("iPhone: aba e filtro escolhidos têm um desenho só, blocos a 16 px e indicadores com o mesmo fundo", { skip: pular, timeout: 150000 }, async () => {
  const { pag, erros, fechar } = await abrirApp({ papel: "dono", tema: "dark", largura: 440, altura: 956, tabelas: { registros: REGISTROS() } });
  try {
    const abas = {};
    await ir(pag, "esportes", "#esportes .pills a"); await pag.evaluate(() => { const d = document.createElement("div"); d.className = "chips nlchips"; d.innerHTML = '<button type="button" class="chipb on" id="chip-teste">Todos</button>'; document.querySelector("#esportes").appendChild(d); });   /* o filtro real só aparece com dados de fora */
    for (const [rota, sel] of [["esportes", "#chip-teste"], ["conhecimento", "#conhecimento-view .kn-pill.on"], ["mercado", "#mercado .mk-nav a[aria-current=page]"], ["aniversarios", ".bdmodo [aria-pressed=true]"], ["eddie", "#eddie-view .famseg [aria-pressed=true]"], ["viagens", ".vj-nav [aria-current=page]"], ["radar", ".rpz-abas [aria-current=page]"]]) {
      await ir(pag, rota, sel); abas[rota] = await pag.evaluate((s) => { const e = document.querySelector(s), c = getComputedStyle(e); return c.backgroundColor + " " + (parseFloat(c.borderTopLeftRadius) >= 20 ? "pílula" : c.borderTopLeftRadius); }, sel);
    }
    assert.deepEqual([...new Set(Object.values(abas))], ["rgb(20, 39, 77) pílula"], JSON.stringify(abas));
    for (const rota of ["eddie", "olivia", "documentos", "sistema"]) {
      await ir(pag, rota, `#${rota} .rac-card, #${rota} .panel`);
      const v = await pag.evaluate(() => [...document.querySelectorAll("main .stack")].filter((e) => e.checkVisibility()).flatMap((s) => { const f = [...s.children].filter((e) => e.checkVisibility()); return f.slice(1).map((e, i) => Math.round(e.getBoundingClientRect().top - f[i].getBoundingClientRect().bottom)); }));
      assert.ok(v.length && v.every((x) => x >= 12 && x <= 24), rota + ": vãos entre 12 e 24 px: " + v);
    }
    await ir(pag, "financas", "main .rac-kpi--sec >> visible=true"); const k = await pag.evaluate(() => [...new Set([...document.querySelectorAll("main .rac-kpi")].filter((e) => e.checkVisibility()).map((e) => getComputedStyle(e).backgroundColor))]);
    assert.equal(k.length, 1, "um fundo só nos indicadores: " + k); assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

test("iPhone: emoji vira ícone de linha só na tela; explicação longa recolhida; MBA pede só curso e próxima aula; voltar flutuante só rolado", { skip: pular, timeout: 150000 }, async () => {
  const { pag, erros, fechar } = await abrirApp({ papel: "dono", tema: "light", largura: 440, altura: 956, tabelas: { registros: REGISTROS() } });
  try {
    await ir(pag, "sinais", "#sinais-view .rac-como");
    const s = await pag.evaluate(() => { const d = document.querySelector("#sinais-view .rac-como"), aj = [...document.querySelectorAll("#sinais-view .rac-btn")].find((b) => /Ajustes/.test(b.textContent)); return { aberto: d.open, resumo: d.querySelector("summary").textContent, svg: !!aj.querySelector(".rac-ico-txt svg"), txt: aj.textContent, oculto: aj.querySelector(".rac-ico-txt").getAttribute("aria-hidden") }; });
    assert.deepEqual(s, { aberto: false, resumo: "Como funciona", svg: true, txt: "Ajustes", oculto: "true" });
    const h = await pag.evaluate(() => { const d = document.createElement("div"); d.innerHTML = "<button>😞</button><button>★ 4</button><button>🎉 Festa</button><button>⚠ Atenção</button>"; RACcat.textos(d); RACcat.textos(d); return [...d.children].map((b) => b.textContent + b.querySelectorAll("svg").length); });
    assert.deepEqual(h, ["😞0", "★ 40", "🎉 Festa0", "Atenção1"], "carinhas e estrelas ficam; repetir não duplica o ícone");
    await ir(pag, "mba", "#mba-view .mba-resto, .mba-resto");
    const f = await pag.evaluate(() => { const r = document.querySelector(".mba-resto"), form = r.parentNode; return { aberto: r.open, total: form.querySelectorAll("input").length, vistos: [...form.querySelectorAll("input")].filter((e) => e.checkVisibility()).length }; });
    assert.equal(f.aberto, false); assert.equal(f.vistos, 3, "curso, data e tema"); assert.ok(f.total >= 10, "os outros campos continuam no formulário: " + f.total);
    await ir(pag, "sistema", "#sistema-view .panel"); const vis = () => pag.evaluate(() => { const v = document.querySelector(".voltarbtn"); return !!v && !v.hidden; });
    assert.equal(await vis(), false, "no topo, o voltar é só o do cabeçalho"); await pag.evaluate(() => scrollTo(0, 700)); await pag.waitForTimeout(200); assert.equal(await vis(), true, "rolou: aparece"); await pag.evaluate(() => scrollTo(0, 0)); await pag.waitForTimeout(200); assert.equal(await vis(), false);
    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

for (const tema of ["dark", "light"]) test(`RAC Hoje (${tema}): o resumo da IA mostra uma informação por linha, com data em dia/mês, sem cortar texto`, { skip: pular, timeout: 120000 }, async () => {
  const { pag, erros, fechar } = await abrirApp({ hash: "#rachoje", papel: "dono", tema, largura: 440, altura: 956, tabelas: { registros: REGISTROS() } });
  try {
    await pag.waitForSelector("#rachoje-view .rh-faixa-it", { timeout: 20000 });
    for (const [caso, resumo] of [["lista", "Vacina do pet atrasada há 4 dias\nAniversário de Fulano Beltrano\nRelógio indica dia de recuperação, prontidão 38\nChuva a partir das 15h\nIPVA do carro e da moto vence em 09/01\nMensalidade do curso de R$ 626,85 vence em 11/01"], ["antigo", "Hoje, 2027-01-02, a vacina do pet está atrasada há 4 dias, é aniversário de Fulano, e o relógio indica recuperação. IPVA em 2027-01-09."]]) {
      const m = await pag.evaluate((resumo) => { hojeHistorico = () => [{ id: "1", chave: "k", quando: new Date().toISOString(), hoje: hojeISO(), fatos: [], resultado: { resumo, atencao: [], relacoes: [], recomendacoes: [], incertezas: [] } }]; hjDesenhar();
        const u = document.querySelector("#rachoje-view .rh-hero-resumo .rh-linhas"); return { l: [...u.children].map((e) => e.textContent), sobra: document.documentElement.scrollWidth - innerWidth, corta: [...u.children].some((e) => e.scrollWidth > e.clientWidth + 1), pontos: getComputedStyle(u).listStyleType }; }, resumo);
      assert.equal(m.l.length, caso === "lista" ? 6 : 4, m.l.join(" | ")); assert.ok(!m.l.some((t) => /\d{4}-\d{2}-\d{2}|…/.test(t)), m.l.join(" | ")); assert.equal(m.sobra, 0); assert.equal(m.corta, false);
      if (process.env.RAC_FOTOS) await pag.screenshot({ path: `${process.env.RAC_FOTOS}/hoje-${caso}-${tema}.png` });
      if (caso === "lista") await contraste(pag, tema, ".rh-hero-data,h2,.rh-linhas li,.rh-link");
    }
    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});
