/* Ajustes · Hoje e Início (18/12/2026; docs/ajustes.md): a tela de abertura e os cartões do RAC Hoje e do Início (escolher, ordenar, ocultar).
   Regras puras (NUCLEO.crt*), o código (o RAC Hoje e o Início seguem a lista; oculto não é montado; a análise automática não roda oculta) e o app no Chromium:
   dono no computador e no iPhone 16 Pro Max (440 × 956, claro e escuro) e a casa (Fernanda) sem mudança. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
globalThis.window = globalThis; require("../nucleo.js"); const N = globalThis.RACnucleo;
const raiz = new URL("..", import.meta.url).pathname, ler = (a) => fs.readFileSync(raiz + a, "utf8");
const CAT = [{ id: "a" }, { id: "b", bloco: true }, { id: "c", bloco: true }, { id: "d" }, { id: "e", bloco: true }];

test("crtNormalizar: sem nada salvo é o padrão; o salvo é conferido e cartão novo entra logo depois do vizinho de cima do padrão", () => {
  assert.deepEqual(N.crtNormalizar(null, CAT), { ordem: ["a", "b", "c", "d", "e"], ocultos: [] });
  assert.deepEqual(N.crtNormalizar([], CAT), N.crtPadrao(CAT), "lista no lugar do objeto = padrão");
  const n = N.crtNormalizar({ ordem: ["d", "zz", "a", "d"], ocultos: ["e", "x", "a", "e"] }, CAT);
  /* d e a vieram do salvo; os que faltam entram depois do vizinho de cima do padrão: b depois de a, c depois de b, e depois de d */
  assert.deepEqual(n.ordem, ["d", "e", "a", "b", "c"]);
  assert.deepEqual(n.ocultos, ["e", "a"], "desconhecido e repetido saem; os ocultos seguem a ordem da lista");
});

test("mover, passo, ocultar (sem mudar o original), trechos de meia largura, o que gravar e a tela de abertura", () => {
  const p = N.crtPadrao(CAT);
  assert.deepEqual(N.crtPasso(p, "a", 1).ordem, ["b", "a", "c", "d", "e"]); assert.deepEqual(p.ordem, ["a", "b", "c", "d", "e"], "não muda o original");
  assert.equal(N.crtPasso(p, "a", -1), p, "no topo, nada muda"); assert.equal(N.crtPasso(p, "e", 1), p, "no fim, nada muda");
  assert.deepEqual(N.crtPara(p, "e", 0).ordem, ["e", "a", "b", "c", "d"]); assert.deepEqual(N.crtPara(p, "a", 99).ordem, ["b", "c", "d", "e", "a"]);
  let o = N.crtOcultar(p, "d", true); o = N.crtOcultar(o, "b", true);
  assert.deepEqual(o.ocultos, ["b", "d"], "na ordem da lista, qualquer que seja a ordem dos cliques");
  assert.deepEqual(N.crtVisiveis(o), ["a", "c", "e"]); assert.deepEqual(N.crtOcultar(o, "b", false).ocultos, ["d"]);
  assert.ok(N.crtIgual(N.crtOcultar(N.crtOcultar(p, "b", true), "b", false), p), "ocultar e mostrar volta ao igual (não fica 'sujo')");
  assert.deepEqual(N.crtTrechos(["a", "b", "c", "d", "e"], CAT), [{ id: "a" }, { blocos: ["b", "c"] }, { id: "d" }, { blocos: ["e"] }]);
  assert.deepEqual(N.crtTrechos(["b", "zz", "a", "c"], CAT), [{ blocos: ["b"] }, { id: "a" }, { blocos: ["c"] }], "id desconhecido é ignorado");
  /* o que gravar: só as telas fora do padrão */
  const ler0 = N.crtLer(null); assert.deepEqual(N.crtGravavel(ler0), {}, "tudo padrão = {}");
  const mud = N.crtLer({ inicio: { ordem: [], ocultos: ["x"] } });
  assert.deepEqual(Object.keys(N.crtGravavel(mud)), ["inicio"]); assert.deepEqual(N.crtGravavel(mud).inicio.ocultos, ["x"]);
  assert.deepEqual(N.crtIds(N.CRT_HOJE).slice(0, 4), ["nota", "indicadores", "itens", "mudou"], "o RAC Hoje abre com a nota, os acessos rápidos, itens e o que mudou");
  assert.equal(new Set(N.crtIds(N.CRT_HOJE)).size, N.CRT_HOJE.length); assert.equal(new Set(N.crtIds(N.CRT_INICIO)).size, N.CRT_INICIO.length);
  /* tela de abertura */
  assert.equal(N.crtAbertura("agenda", ["rachoje", "agenda"], "rachoje"), "agenda");
  for (const ruim of ["vagas", "", null, 7, { a: 1 }]) assert.equal(N.crtAbertura(ruim, ["rachoje", "agenda"], "rachoje"), "rachoje", String(ruim));
});

test("código: o RAC Hoje e o Início seguem a lista do dono; oculto nem é montado; a análise automática não roda oculta; a casa não muda", () => {
  const hj = ler("js/hoje.js"), a = ler("js/app.js"), r = ler("js/rotas.js"), aj = ler("js/ajustes.js");
  const chaves = (txt, de) => { const t = txt.slice(txt.indexOf(de)), fim = t.indexOf("};"); return [...t.slice(0, fim).matchAll(/\n\s*([a-z]+):function\(/g)].map((m) => m[1]); };
  const largos = chaves(hj, "var HJ_LARGOS={");
  const blocosTodos = [...hj.slice(hj.indexOf("var HJ_BLOCOS={"), hj.indexOf("function hjBloco(")).matchAll(/(?:\{|\n)\s*([a-z]+):function\(/g)].map((m) => m[1]);
  const doCat = N.CRT_HOJE.map((c) => c.id).sort();
  assert.deepEqual([...largos, ...blocosTodos].sort(), doCat, "cada cartão do catálogo tem quem o monte (e nenhum a mais)");
  assert.deepEqual(blocosTodos.sort(), N.CRT_HOJE.filter((c) => c.bloco).map((c) => c.id).sort(), "os de meia largura são os blocos");
  assert.match(hj, /vis=NUCLEO\.crtVisiveis\(hjCartoes\(\)\)/); assert.match(hj, /NUCLEO\.crtTrechos\(vis,NUCLEO\.CRT_HOJE\)/);
  assert.match(hj, /function hjAutoTentar\(\)\{\n[^\n]*\n\s*if\(!hjCartaoVisivel\("analise"\)\)return;/, "Análise da IA oculta: a automática nem tenta");
  const ini = [...a.slice(a.indexOf("var INI_CARTOES={"), a.indexOf("function iniCartoes(")).matchAll(/(?:\{|,|\n)\s*([a-z]+):function\(/g)].map((m) => m[1]);
  assert.deepEqual(ini.sort(), N.CRT_INICIO.map((c) => c.id).sort(), "cada cartão do Início tem quem o monte");
  assert.match(a, /h\("div",\{class:"hgrid"\},iniCartoes\(\)\)/); assert.match(a, /var vis=NUCLEO\.crtVisiveis\(NUCLEO\.crtLer\(PESSOAL\.cartoes\)\.inicio\)/);
  assert.match(r, /function rotaInicial\(\)\{if\(!isOwner\(\)\)return "inicio";/, "a casa segue como antes (route() a leva ao Mercado)");
  assert.match(r, /return NUCLEO\.crtAbertura\(ab,rotasAberturaOpcoes\(\),"rachoje"\)/);
  for (const k of ["cartoes", "abertura"]) { assert.ok(!/PESSOAL_CASA=\[[^\]]*\]/.exec(a)[0].includes('"' + k + '"'), k + " não é chave da casa"); assert.match(a, new RegExp("NOMES_CHAVE=\\{[^}]*\\b" + k + ":")); }
  assert.match(aj, /pessoalGravar\("cartoes",NUCLEO\.crtGravavel\(AJ\.crt\)/); assert.match(aj, /pessoalGravar\("abertura",v==="rachoje"\?"":v/);
  assert.match(aj, /\["inicio","Hoje e Início"\]/);
});

/* ---------- no navegador ---------- */
const { pular: semNavegador, abrirApp } = await import("./_app_simulado.mjs");
const P = (chave, valor) => ({ chave, valor, atualizado: "2026-12-18T10:00:00Z" });
const lista = (pag, tela) => pag.evaluate((t) => [...document.querySelectorAll(`#ajustes-view .aj-cr-lista[data-tela="${t}"] .aj-mn-item`)].map((e) => e.dataset.id), tela);
/* os cartões do RAC Hoje na ordem da tela, depois da abertura (saudação, horizonte e o aviso de fonte que falhou não contam): id ou 1ª classe de cada um */
const cartoesHoje = (pag) => pag.evaluate(() => [...document.querySelectorAll("#rachoje-view .rh > *")].filter((e) => !/\b(rh-hero|rt-horizonte)\b/.test(e.className) && !e.querySelector(":scope > .rac-alerta"))
  .map((e) => e.id || (/Fontes de informação/.test(e.textContent.slice(0, 200)) ? "fontes" : (e.className || "").split(" ")[0])));

test("Hoje e Início (dono, computador): ocultar, subir pelo teclado, arrastar com o mouse, salvar; o RAC Hoje segue a lista; Restaurar original", { skip: semNavegador, timeout: 150000 }, async () => {
  const { pag, erros, fechar } = await abrirApp({ hash: "#ajustes/inicio", tabelas: { pessoal: [] }, altura: 1400 });
  try {
    await pag.waitForSelector('#ajustes-view .aj-cr-lista[data-tela="hoje"] .aj-mn-item');
    assert.deepEqual(await lista(pag, "hoje"), N.CRT_HOJE.map((c) => c.id), "a lista abre na ordem padrão");
    assert.deepEqual(await lista(pag, "inicio"), N.CRT_INICIO.map((c) => c.id));
    const hoje = pag.locator('#ajustes-view .aj-cr-lista[data-tela="hoje"]');
    assert.equal(await pag.getByRole("button", { name: "Salvar os cartões" }).isDisabled(), true, "nada mudou, nada a salvar");
    await hoje.getByRole("button", { name: "Ocultar Itens do dia" }).click();
    assert.equal(await hoje.locator('.aj-mn-item[data-id="itens"]').getAttribute("class"), "aj-mn-item aj-cr-item aj-mn-off");
    assert.equal(await pag.evaluate(() => document.activeElement.getAttribute("aria-label")), "Mostrar Itens do dia", "o foco fica no mesmo botão");
    /* teclado: a alça de "Fontes de informação" sobe 16 vezes até o topo */
    await pag.focus('#ajustes-view .aj-cr-lista[data-tela="hoje"] .aj-mn-item[data-id="fontes"] .aj-mn-alca');
    for (let i = 0; i < 16; i++) await pag.keyboard.press("ArrowUp");
    assert.equal((await lista(pag, "hoje"))[0], "fontes", "Fontes subiu para o topo pelo teclado");
    assert.equal(await pag.evaluate(() => document.activeElement.closest(".aj-mn-item").dataset.id), "fontes", "o foco continua na alça");
    /* mouse: arrasta "Notícias de Sorocaba" para cima de "Acessos rápidos" */
    const al = hoje.locator('.aj-mn-item[data-id="noticias"] .aj-mn-alca'), alvo = hoje.locator('.aj-mn-item[data-id="indicadores"]');
    await hoje.locator('.aj-mn-item[data-id="semana"]').evaluate((e) => e.scrollIntoView({ block: "center" }));
    const a = await al.boundingBox(), b = await alvo.boundingBox(); assert.ok(b.y > 160 && a.y + a.height < 1300, "os dois à vista, abaixo da barra de salvar: " + b.y + " " + a.y);
    await pag.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await pag.mouse.down();
    await pag.mouse.move(a.x + a.width / 2, b.y + 4, { steps: 14 }); await pag.mouse.up();
    await pag.waitForFunction(() => AJ.crt.hoje.ordem.indexOf("noticias") === AJ.crt.hoje.ordem.indexOf("indicadores") - 1);
    await pag.getByRole("button", { name: "Salvar os cartões" }).click();
    const salvo = await pag.evaluate(() => PESSOAL.cartoes);
    assert.deepEqual(Object.keys(salvo), ["hoje"], "só a tela que mudou é guardada"); assert.equal(salvo.hoje.ordem[0], "fontes"); assert.deepEqual(salvo.hoje.ocultos, ["itens"]);
    assert.equal(await pag.getByRole("button", { name: "Salvar os cartões" }).isDisabled(), true, "depois de salvar, nada pendente");
    /* o RAC Hoje segue a lista: Fontes primeiro, sem Itens do dia */
    await pag.evaluate(() => { location.hash = "#rachoje"; });
    await pag.waitForSelector("#rachoje-view .rh-faixa", { timeout: 20000 });
    assert.equal(await pag.locator("#rh-itens").count(), 0, "Itens do dia oculto: nem é montado");
    const ord = await cartoesHoje(pag);
    assert.deepEqual(ord.slice(0, 3), ["fontes", "rh-largo", "rh-blocos"], "Fontes primeiro, a Nota (que a lista leva junto ao topo) e Notícias (meia largura) antes da faixa: " + ord);
    assert.equal(ord[3], "rh-faixa", ord);
    /* Restaurar original volta à ordem de fábrica e guarda {} */
    await pag.evaluate(() => { location.hash = "#ajustes/inicio"; }); await pag.waitForSelector('#ajustes-view .aj-cr-lista[data-tela="hoje"] .aj-mn-item');
    await pag.getByRole("button", { name: "Restaurar original" }).click(); await pag.getByRole("button", { name: "Salvar os cartões" }).click();
    assert.deepEqual(await pag.evaluate(() => PESSOAL.cartoes), {}, "o original é guardado como {}");
    assert.deepEqual(erros, [], "console limpo");
  } finally { await fechar(); }
});

test("tela de abertura: escolher a Agenda abre o app nela; pausada, volta ao RAC Hoje; sair sem salvar desfaz o rascunho dos cartões", { skip: semNavegador, timeout: 120000 }, async () => {
  const { pag, erros, fechar } = await abrirApp({ hash: "#ajustes/inicio", tabelas: { pessoal: [] } });
  try {
    await pag.waitForSelector("#aj-abertura");
    assert.equal(await pag.inputValue("#aj-abertura"), "rachoje", "sem escolha, abre no RAC Hoje");
    const op = await pag.evaluate(() => [...document.querySelectorAll("#aj-abertura option")].map((o) => o.value));
    assert.ok(op.includes("inicio") && op.includes("agenda") && !op.includes("vagas") && !op.includes("ajustes"), "sem pausadas e sem Ajustes: " + op);
    await pag.selectOption("#aj-abertura", "agenda");
    assert.equal(await pag.evaluate(() => PESSOAL.abertura), "agenda");
    await pag.evaluate(() => { location.hash = ""; }); await pag.waitForFunction(() => document.documentElement.getAttribute("data-sec") === "agenda");
    assert.equal(await pag.evaluate(() => rotaInicial()), "agenda");
    /* pausar a Agenda: a abertura volta ao RAC Hoje sem apagar a escolha */
    await pag.evaluate(() => pessoalGravar("modulos", { pausados: ["vagas", "agenda"] }));
    assert.equal(await pag.evaluate(() => rotaInicial()), "rachoje");
    await pag.evaluate(() => pessoalGravar("modulos", { pausados: ["vagas"] }));
    /* rascunho dos cartões some ao sair da aba */
    await pag.evaluate(() => { location.hash = "#ajustes/inicio"; }); await pag.waitForSelector('#ajustes-view .aj-cr-lista[data-tela="inicio"] .aj-mn-item');
    await pag.locator('#ajustes-view .aj-cr-lista[data-tela="inicio"]').getByRole("button", { name: "Ocultar Perfis no X" }).click();
    assert.equal(await pag.evaluate(() => AJ.crt.inicio.ocultos.join()), "x");
    await pag.evaluate(() => { location.hash = "#ajustes/menu"; }); await pag.waitForTimeout(300);
    assert.equal(await pag.evaluate(() => AJ.crt), null, "saiu sem salvar: o rascunho foi descartado");
    assert.equal(await pag.evaluate(() => PESSOAL.cartoes), undefined, "nada foi gravado");
    assert.deepEqual(erros, [], "console limpo");
  } finally { await fechar(); }
});

test("Início salvo: só os cartões visíveis, na ordem escolhida; todos ocultos mostra o caminho para os Ajustes", { skip: semNavegador, timeout: 120000 }, async () => {
  const ordem = ["mba", "agenda", "proxima"], ocultos = N.CRT_INICIO.map((c) => c.id).filter((k) => !ordem.includes(k));
  const { pag, erros, fechar } = await abrirApp({ hash: "#inicio", tabelas: { pessoal: [P("cartoes", { inicio: { ordem, ocultos } })] } });
  try {
    await pag.waitForSelector("#inicio-view .hgrid > *");
    const t = await pag.evaluate(() => [...document.querySelectorAll("#inicio-view .hgrid > *")].map((e) => (e.querySelector("h2,h3") || e).textContent.trim().split("\n")[0]));
    assert.equal(t.length, 3, "só os 3 visíveis: " + t); assert.match(t[0], /MBA/); assert.match(t[1], /Agenda/); assert.match(t[2], /Próxima/);
    await pag.evaluate(() => { PESSOAL.cartoes = { inicio: { ordem: [], ocultos: RACnucleo.CRT_INICIO.map((c) => c.id) } }; renderInicio(); });
    assert.match(await pag.locator("#inicio-view .hgrid").textContent(), /Todos os cartões do Início estão ocultos\.\s*Escolher os cartões/);
    assert.equal(await pag.getAttribute('#inicio-view .hgrid a.ghostbtn', "href"), "#ajustes/inicio");
    assert.deepEqual(erros.filter((e) => !/open-meteo|Failed to load resource/.test(e)), [], "console limpo");
  } finally { await fechar(); }
});

test("a casa (Fernanda): abre no Mercado como antes, mesmo com abertura e cartões salvos", { skip: semNavegador, timeout: 120000 }, async () => {
  const { pag, erros, fechar } = await abrirApp({ papel: "casa", hash: "#", tabelas: { pessoal: [P("abertura", "agenda"), P("cartoes", { hoje: { ordem: ["fontes"], ocultos: [] } })] } });
  try {
    await pag.waitForFunction(() => document.documentElement.getAttribute("data-sec") === "mercado");
    assert.equal(await pag.evaluate(() => rotaInicial()), "inicio", "a regra da casa não mudou (route() a leva ao Mercado)");
    assert.deepEqual(erros, [], "console limpo");
  } finally { await fechar(); }
});

test("iPhone 16 Pro Max (440 × 956), claro e escuro: a aba Hoje e Início e o RAC Hoje reordenado sem rolagem lateral, sem texto cortado, alvos de 44 px", { skip: semNavegador, timeout: 180000 }, async () => {
  for (const tema of ["dark", "light"]) {
    const cartoes = { hoje: { ordem: ["semana", "mba", "indicadores", "email", "itens"], ocultos: ["historico", "nota"] } };
    const { pag, erros, fechar } = await abrirApp({ hash: "#ajustes/inicio", tabelas: { pessoal: [P("cartoes", cartoes)] }, tema, largura: 440, altura: 956, contexto: { isMobile: true, hasTouch: true } });
    try {
      await pag.waitForSelector('#ajustes-view .aj-cr-lista[data-tela="hoje"] .aj-mn-item');
      const med = await pag.evaluate(() => {
        const vis = (s) => [...document.querySelectorAll(s)].filter((e) => e.offsetParent);
        return { lateral: document.documentElement.scrollWidth - innerWidth,
          cortados: vis("#ajustes-view .rac-btn:not(.aj-ib), #ajustes-view .rac-selo, #ajustes-view .rac-chip, #ajustes-view h2, #ajustes-view h3, #ajustes-view .aj-mn-nome b, #ajustes-view select").filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent.slice(0, 40)),
          pequenos: vis("#ajustes-view .rac-btn, #ajustes-view .rac-chip, #ajustes-view select, #ajustes-view .aj-mn-alca").filter((e) => e.getBoundingClientRect().height < 43.5).map((e) => e.getAttribute("aria-label") || e.textContent || e.className),
          fora: vis("#ajustes-view *").filter((e) => e.getBoundingClientRect().right > innerWidth + 0.5).map((e) => e.className).slice(0, 5) };
      });
      assert.equal(med.lateral, 0, tema + ": sem rolagem lateral"); assert.deepEqual(med.cortados, [], tema + ": sem texto cortado");
      assert.deepEqual(med.pequenos, [], tema + ": alvos de 44 px"); assert.deepEqual(med.fora, [], tema + ": nada passa da tela");
      await pag.evaluate(() => { location.hash = "#rachoje"; }); await pag.waitForSelector("#rachoje-view .rh-faixa", { timeout: 20000 });
      assert.equal(await pag.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, tema + ": RAC Hoje reordenado sem rolagem lateral");
      const ord = await cartoesHoje(pag); assert.equal(ord[0], "rh-semana", tema + ": Sua semana em primeiro: " + ord); assert.equal(ord[1], "rh-blocos", tema + ": MBA logo depois: " + ord);
      if (tema === "dark") await pag.screenshot({ path: process.env.RAC_SHOT_DIR ? process.env.RAC_SHOT_DIR + "/cartoes-hoje-escuro.png" : "/dev/null" }).catch(() => {});
      assert.deepEqual(erros, [], "console limpo");
    } finally { await fechar(); }
  }
});

/* Nota do RAC Hoje (18/12/2026): a nota fixa saiu da Minha Casa e fica logo abaixo do tempo; escreve e grava em pessoal["nota-hoje"] */
test("Nota: primeiro cartão do RAC Hoje, logo depois da faixa do tempo; edita e grava em pessoal nota-hoje (iPhone 440 × 956, claro e escuro)", { skip: semNavegador, timeout: 120000 }, async () => {
  const hj = ler("js/hoje.js");
  assert.match(hj, /pessoalGravar\("nota-hoje",/, "grava pela pessoal (só do dono)");
  assert.ok(!/racIA\(/.test(hj.slice(hj.indexOf("function hjNotaLer"), hj.indexOf("/* os cartões largos"))), "a nota nunca chama a IA");
  for (const tema of ["dark", "light"]) {
    const { pag, erros, fechar } = await abrirApp({ hash: "#rachoje", tabelas: { pessoal: [P("nota-hoje", { titulo: "Memórias", texto: "Vacinas\nJogos" })] }, tema, largura: 440, altura: 956, contexto: { isMobile: true, hasTouch: true } });
    try {
      await pag.waitForSelector("#rachoje-view .rh-nota");
      const m = await pag.evaluate(() => { const h = document.querySelector("#rachoje-view .rt-horizonte"), n = document.querySelector("#rachoje-view .rh-nota-slot");
        const todos = [...document.querySelector("#rachoje-view .rt-horizonte").parentNode.children], f = document.querySelector("#rachoje-view .rh-faixa");
        /* entre a faixa do tempo e a nota só pode haver o aviso de fonte que falhou (no teste, a rede de fora é bloqueada) */
        const entre = todos.slice(todos.indexOf(h) + 1, todos.indexOf(n)).filter((e) => !e.querySelector(".rac-alerta, [role=alert], [role=status]"));
        return { depois: !!h && todos.indexOf(n) > todos.indexOf(h) && !entre.length && n.compareDocumentPosition(f) & 4, titulo: n.querySelector(".rac-t-cartao").textContent, texto: n.querySelector(".wk-nota").textContent, lateral: document.documentElement.scrollWidth - innerWidth,
          alvo: n.querySelector(".rac-btn").getBoundingClientRect().height };
      });
      assert.ok(m.depois, tema + ": a nota vem logo depois da faixa azul do tempo (antes dos acessos rápidos)"); assert.equal(m.titulo, "Memórias"); assert.equal(m.texto, "Vacinas\nJogos");
      assert.equal(m.lateral, 0, tema + ": sem rolagem lateral"); assert.ok(m.alvo >= 43.5, tema + ": botão de 44 px");
      if (tema === "light") await pag.screenshot({ path: (process.env.RAC_CAPTURAS || "/tmp") + "/nota-hoje-" + tema + ".png" }).catch(() => {});
      await pag.click("#rachoje-view .rh-nota .rac-btn"); await pag.fill("#rh-nota-txt", "Vacinas\nJogos\nPresente");
      await pag.click("#rachoje-view .rh-nota .rac-btn--pri");
      await pag.waitForFunction(() => /Presente/.test((document.querySelector("#rachoje-view .rh-nota .wk-nota") || {}).textContent || ""));
      assert.equal(await pag.evaluate(() => PESSOAL["nota-hoje"].texto), "Vacinas\nJogos\nPresente", "gravou na pessoal");
      assert.deepEqual(erros, [], tema + ": sem erro no console");
    } finally { await fechar(); }
  }
});
