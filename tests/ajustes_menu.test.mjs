/* Ajustes · Etapa B (18/12/2026; docs/ajustes.md): menu lateral personalizável, módulos pausados e barra do celular.
   Regras puras (NUCLEO.mnu*, modNormalizar, barNormalizar) e o app no Chromium: dono no computador e no iPhone 16 Pro Max (440 × 956, escuro), e a casa (Fernanda) sem mudança nenhuma. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
globalThis.window = globalThis; require("../nucleo.js"); const N = globalThis.RACnucleo;
const raiz = new URL("..", import.meta.url).pathname, ler = (a) => fs.readFileSync(raiz + a, "utf8");

const ITENS = [{ id: "a", amb: "casa", ambNome: "Minha Casa", o: 1 }, { id: "b", amb: "casa", ambNome: "Minha Casa", o: 2 }, { id: "c", amb: "vida", ambNome: "Minha Vida", o: 401 }, { id: "d", amb: "vida", ambNome: "Minha Vida", o: 402 }];

test("mnuPadrao e mnuNormalizar: o padrão segue os ambientes; o salvo é conferido e módulo novo entra no grupo de origem", () => {
  const p = N.mnuPadrao(ITENS);
  assert.deepEqual(p, { grupos: [{ id: "amb-casa", nome: "Minha Casa", aberto: true, itens: ["a", "b"] }, { id: "amb-vida", nome: "Minha Vida", aberto: true, itens: ["c", "d"] }], ocultos: [] });
  assert.deepEqual(N.mnuNormalizar(null, ITENS), p); assert.deepEqual(N.mnuNormalizar({}, ITENS), p, "{} salvo = o original");
  const salvo = { grupos: [{ id: "g-1", nome: "  Trabalho  ", aberto: false, itens: ["d", "x", "d"] }, { id: "amb-casa", nome: "Casa", itens: ["b"] }, { id: "BAD ID", nome: "x", itens: ["a"] }, { id: "g-2", nome: "", itens: [] }], ocultos: ["b", "zz", "b"] };
  const n = N.mnuNormalizar(salvo, ITENS);
  assert.deepEqual(n.grupos.map((g) => g.id), ["g-1", "amb-casa", "amb-vida"], "id inválido e nome vazio saem; o grupo de origem que faltava volta para os módulos novos");
  assert.equal(n.grupos[0].nome, "Trabalho"); assert.equal(n.grupos[0].aberto, false);
  assert.deepEqual(n.grupos[0].itens, ["d"], "id desconhecido e repetido saem");
  assert.deepEqual(n.grupos[1].itens, ["b", "a"], "a (não estava em grupo válido) volta ao grupo de origem");
  assert.deepEqual(n.grupos[2].itens, ["c"]); assert.deepEqual(n.ocultos, ["b"]);
  assert.equal(N.mnuNome("x".repeat(41)), ""); assert.equal(N.mnuNome(" a  b "), "a b");
});

test("mover, passo, grupos (novo, renomear, apagar, ordem), ocultar, aberto e a ordem do CSS", () => {
  const p = N.mnuPadrao(ITENS);
  let l = N.mnuMover(p, "a", "amb-vida", 1);
  assert.deepEqual(l.grupos[0].itens, ["b"]); assert.deepEqual(l.grupos[1].itens, ["c", "a", "d"]); assert.deepEqual(p.grupos[0].itens, ["a", "b"], "não muda o original");
  assert.deepEqual(N.mnuMover(p, "a", "amb-casa", 1).grupos[0].itens, ["b", "a"], "dentro do grupo");
  assert.deepEqual(N.mnuPasso(p, "b", 1).grupos[1].itens, ["b", "c", "d"], "na ponta, passa para o grupo vizinho");
  assert.deepEqual(N.mnuPasso(p, "a", -1), p, "no topo do primeiro grupo, nada muda");
  const r = N.mnuGrupoNovo(p, "Trabalho", "g-1"); assert.equal(r.erro, null); assert.equal(r.layout.grupos.length, 3);
  assert.ok(N.mnuGrupoNovo(p, "", "g-2").erro, "sem nome"); assert.ok(N.mnuGrupoNovo(p, "ok", "ID RUIM").erro);
  assert.equal(N.mnuGrupoRenomear(p, "amb-casa", "Casa").layout.grupos[0].nome, "Casa"); assert.ok(N.mnuGrupoRenomear(p, "amb-casa", " ").erro);
  l = N.mnuMover(r.layout, "c", "g-1"); l = N.mnuMover(l, "a", "g-1");
  const ex = N.mnuGrupoExcluir(l, "g-1", ITENS);
  assert.deepEqual(ex.layout.grupos.map((g) => g.itens), [["b", "a"], ["d", "c"]], "os módulos do grupo apagado voltam ao grupo de origem");
  const um = { grupos: [{ id: "g", nome: "Tudo", aberto: true, itens: ["a"] }], ocultos: [] }; assert.ok(N.mnuGrupoExcluir(um, "g", ITENS).erro, "o último grupo não sai");
  assert.deepEqual(N.mnuGrupoPasso(p, "amb-vida", -1).grupos.map((g) => g.id), ["amb-vida", "amb-casa"]);
  assert.deepEqual(N.mnuOcultar(N.mnuOcultar(p, "c", true), "c", false).ocultos, []); assert.deepEqual(N.mnuOcultar(p, "c", true).ocultos, ["c"]);
  assert.equal(N.mnuAberto(p, "amb-vida", false).grupos[1].aberto, false);
  assert.deepEqual(N.mnuOrdem(p), { a: { o: 1, grupo: "amb-casa" }, b: { o: 2, grupo: "amb-casa" }, c: { o: 101, grupo: "amb-vida" }, d: { o: 102, grupo: "amb-vida" } });
  assert.ok(N.mnuIgual(p, N.mnuPadrao(ITENS)));
});

test("módulos pausados e barra do celular: só valores válidos; fora disso, o padrão", () => {
  assert.deepEqual(N.modNormalizar(undefined, ["vagas", "x"], ["vagas"]), { pausados: ["vagas"] }, "sem nada salvo: Vagas pausada como antes");
  assert.deepEqual(N.modNormalizar({ pausados: [] }, ["vagas"], ["vagas"]), { pausados: [] }, "retomar Vagas vale");
  assert.deepEqual(N.modNormalizar({ pausados: ["x", "zz", "x"] }, ["x"], []), { pausados: ["x"] });
  const op = ["+", "a", "b", "c", "d"], pad = ["a", "b", "+", "c"];
  assert.deepEqual(N.barNormalizar(["d", "c", "b", "a"], op, pad), ["d", "c", "b", "a"]);
  assert.deepEqual(N.barNormalizar(["d", "d", "b", "a"], op, pad), pad, "repetido");
  assert.deepEqual(N.barNormalizar(["d", "c", "b"], op, pad), pad, "menos de 4");
  assert.deepEqual(N.barNormalizar(["zz", "c", "b", "a"], op, pad), pad, "desconhecido");
  assert.deepEqual(N.barNormalizar([], op, pad), pad, "[] salvo = o padrão");
});

test("código: só o dono personaliza; a casa nunca; o + da barra é sempre o mesmo botão; Vagas pausa pelos Ajustes; a Busca acha páginas", () => {
  const r = ler("js/rotas.js"), a = ler("js/app.js"), aj = ler("js/ajustes.js");
  assert.match(r, /function rotasDono\(\)\{return typeof isOwner==="function"&&isOwner\(\)&&!document\.documentElement\.classList\.contains\("casa"\)\}/);
  assert.match(r, /function rotasPersonalizar\(lay,mods\)\{var nav=document\.getElementById\("navgrp"\);if\(!nav\|\|!rotasDono\(\)\)return;/);
  assert.match(r, /function rotasBarraAplicar\(v,mods\)\{[^\n]*if\(!bar\|\|!rotasDono\(\)\)return;/);
  assert.match(r, /if\(k==="\+"\)\{if\(cap\)\{cap\.hidden=false;bar\.insertBefore\(cap,ref\)\}return\}/, "o + é movido, nunca recriado (o ouvinte de app.js continua valendo)");
  assert.match(r, /abrir:function\(\)\{if\(!modPausado\("vagas"\)\)vgAlertas\(\);/);
  assert.match(a, /if\(PAPEL!=="casa"&&typeof rotasAjustesAplicar==="function"\)rotasAjustesAplicar\(\);/);
  assert.match(a, /busca:\["timeline","prov-conteudo","prov-biblioteca","prov-captura","prov-paginas",/);
  assert.match(ler("sw.js"), /"\.\/js\/prov-paginas\.js"/);
  const pv = ler("js/prov-paginas.js"); assert.match(pv, /exige:\{dono:true\}/); assert.match(pv, /compartilhavel:false/); assert.doesNotMatch(pv, /SB\./, "sem banco");
  for (const k of ["menu", "modulos", "barra"]) { assert.ok(!/PESSOAL_CASA=\[[^\]]*"/.exec(a)[0].includes('"' + k + '"'), k + " não é chave da casa"); assert.match(a, new RegExp("NOMES_CHAVE=\\{[^}]*\\b" + k + ":")); }
  assert.match(aj, /pessoalGravar\("menu",/); assert.match(aj, /pessoalGravar\("modulos",/); assert.match(aj, /pessoalGravar\("barra",/);
});

/* ---------- no navegador ---------- */
const { pular: semNavegador, abrirApp } = await import("./_app_simulado.mjs");
const P = (chave, valor) => ({ chave, valor, atualizado: "2026-12-18T10:00:00Z" });
const visiveis = (pag) => pag.evaluate(() => [...document.querySelectorAll("#navgrp a.it")].filter((a) => a.offsetParent).sort((x, y) => +getComputedStyle(x).order - +getComputedStyle(y).order).map((a) => a.dataset.k));
const titulos = (pag) => pag.evaluate(() => [...document.querySelectorAll("#navgrp h4.areat")].filter((a) => a.offsetParent).sort((x, y) => +getComputedStyle(x).order - +getComputedStyle(y).order).map((a) => a.textContent.trim()));

test("Menu (dono, computador): prévia ao vivo, cancelar, ocultar, mover, novo grupo, arrastar com o mouse e salvar; sair sem salvar desfaz", { skip: semNavegador, timeout: 150000 }, async () => {
  const { pag, erros, fechar } = await abrirApp({ hash: "#ajustes/menu", tabelas: { pessoal: [] } });
  try {
    await pag.waitForSelector("#ajustes-view .aj-mn-grupo");
    const antes = await visiveis(pag), antesT = await titulos(pag);
    assert.ok(antes.includes("mercado") && !antes.includes("vagas"), "Vagas pausada por padrão (fora do menu)");
    await pag.getByRole("button", { name: "Ocultar Central de Compras no menu" }).click();
    assert.ok(!(await visiveis(pag)).includes("mercado"), "a prévia some com o Mercado na hora");
    assert.equal(await pag.getByRole("button", { name: "Salvar o menu" }).isDisabled(), false);
    await pag.getByRole("button", { name: "Cancelar" }).click();
    assert.deepEqual(await visiveis(pag), antes, "cancelar volta tudo");
    /* mover pelo select: o Mercado vai para o fim do segundo grupo */
    const g2 = await pag.evaluate(() => document.querySelectorAll("#ajustes-view .aj-mn-grupo")[1].dataset.g);
    await pag.selectOption('#ajustes-view .aj-mn-item[data-id="mercado"] select', g2);
    const depois = await visiveis(pag); assert.notDeepEqual(depois, antes); assert.ok(depois.indexOf("mercado") > antes.indexOf("mercado"));
    /* novo grupo e arrastar com o mouse o 1º módulo do grupo vizinho para ele */
    await pag.fill('#ajustes-view input[aria-label="Nome do novo grupo"]', "Favoritos"); await pag.getByRole("button", { name: "Criar grupo" }).click();
    assert.ok((await titulos(pag)).every((t) => t !== "Favoritos"), "grupo vazio não aparece no menu");
    const alvoId = await pag.evaluate(() => { const g = document.querySelectorAll("#ajustes-view .aj-mn-grupo"); return g[g.length - 2].querySelector(".aj-mn-item").dataset.id; });
    const al = pag.locator(`#ajustes-view .aj-mn-item[data-id="${alvoId}"] .aj-mn-alca`), vazio = pag.locator("#ajustes-view .aj-mn-grupo").last().locator(".aj-mn-vazio");
    await vazio.evaluate((e) => e.scrollIntoView({ block: "center" }));
    const a = await al.boundingBox(), v = await vazio.boundingBox(); assert.ok(a.y > 60 && a.y + a.height < 800 && v.y > 60 && v.y + v.height < 800, "os dois à vista");
    await pag.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await pag.mouse.down();
    await pag.mouse.move(v.x + v.width / 2, v.y + v.height / 2, { steps: 12 }); await pag.mouse.up();
    await pag.waitForFunction((id) => document.querySelector(`#ajustes-view .aj-mn-grupo:last-child .aj-mn-item[data-id='${id}']`), alvoId);
    assert.ok((await titulos(pag)).includes("Favoritos"), "com um módulo, o grupo novo aparece no menu");
    assert.equal((await visiveis(pag)).slice(-1)[0], alvoId, "o módulo arrastado fica no fim (o grupo novo é o último)");
    /* teclado: seta para cima na alça sobe o RAC Hoje? (já é o 1º: passa a nada); seta para baixo desce uma posição */
    const ord0 = await visiveis(pag); await pag.focus('#ajustes-view .aj-mn-item[data-id="rachoje"] .aj-mn-alca'); await pag.keyboard.press("ArrowDown");
    const ord1 = await visiveis(pag); assert.equal(ord1.indexOf("rachoje"), ord0.indexOf("rachoje") + 1, "desceu uma posição pelo teclado");
    assert.equal(await pag.evaluate(() => document.activeElement.closest(".aj-mn-item").dataset.id), "rachoje", "o foco continua na alça");
    await pag.getByRole("button", { name: "Salvar o menu" }).click();
    const salvo = await pag.evaluate(() => PESSOAL.menu);
    assert.equal(salvo.grupos.slice(-1)[0].nome, "Favoritos"); assert.deepEqual(salvo.grupos.slice(-1)[0].itens, [alvoId]);
    /* uma prévia não salva some ao sair da página */
    await pag.getByRole("button", { name: "Ocultar Agenda no menu" }).click(); assert.ok(!(await visiveis(pag)).includes("agenda"));
    await pag.evaluate(() => { location.hash = "#agenda"; }); await pag.waitForTimeout(400);
    assert.ok((await visiveis(pag)).includes("agenda"), "saiu sem salvar: a Agenda volta");
    assert.deepEqual(erros, [], "console limpo");
  } finally { await fechar(); }
});

test("menu salvo ao entrar: grupos próprios, ocultos fora, grupo fechado abre no toque; Restaurar original volta ao padrão", { skip: semNavegador, timeout: 120000 }, async () => {
  const menu = { grupos: [{ id: "g-fav", nome: "Favoritos", aberto: true, itens: ["mercado", "agenda"] }, { id: "g-resto", nome: "Outros", aberto: false, itens: ["fiscal"] }], ocultos: ["agenda"] };
  const { pag, erros, fechar } = await abrirApp({ hash: "#rachoje", tabelas: { pessoal: [P("menu", menu)] } });
  try {
    await pag.waitForSelector("#navgrp.mp-ativo");
    const t = await titulos(pag); assert.deepEqual(t.slice(0, 2), ["Favoritos", "Outros"]);
    const v = await visiveis(pag); assert.equal(v[0], "mercado"); assert.ok(!v.includes("agenda"), "oculto"); assert.ok(!v.includes("fiscal"), "grupo fechado");
    assert.ok(v.includes("rachoje"), "o que não estava no salvo entra no grupo de origem");
    await pag.click('#navgrp h4[data-mp="g-resto"] button'); assert.ok((await visiveis(pag)).includes("fiscal"), "abriu o grupo");
    assert.equal(await pag.getAttribute('#navgrp h4[data-mp="g-resto"] button', "aria-expanded"), "true");
    await pag.evaluate(() => { location.hash = "#ajustes/menu"; }); await pag.waitForSelector("#ajustes-view .aj-mn-grupo");
    await pag.getByRole("button", { name: "Restaurar original" }).click(); await pag.getByRole("button", { name: "Salvar o menu" }).click();
    assert.deepEqual(await pag.evaluate(() => PESSOAL.menu), {}, "o original é guardado como {}");
    assert.equal(await pag.locator("#navgrp.mp-ativo").count(), 0); assert.equal(await pag.locator("#navgrp h4[data-mp]").count(), 0);
    assert.deepEqual(erros, [], "console limpo");
  } finally { await fechar(); }
});

test("Módulos: retomar Vagas põe no menu; pausar o Mercado tira do menu e da barra e a página avisa", { skip: semNavegador, timeout: 120000 }, async () => {
  const { pag, erros, fechar } = await abrirApp({ hash: "#ajustes/modulos", tabelas: { pessoal: [] }, largura: 440, altura: 956, contexto: { isMobile: true, hasTouch: true } });
  try {
    await pag.waitForSelector("#ajustes-view .aj-mod-grupo");
    assert.equal(await pag.isChecked("#aj-ch-mod-vagas"), false, "Vagas pausada");
    await pag.click('label[for="aj-ch-mod-vagas"]');
    assert.equal(await pag.locator('#navgrp a.it[data-k="vagas"]').count(), 1, "Vagas entrou no menu");
    assert.deepEqual(await pag.evaluate(() => PESSOAL.modulos), { pausados: [] });
    await pag.click('label[for="aj-ch-mod-mercado"]');
    assert.ok(!(await visiveis(pag)).includes("mercado"));
    assert.equal(await pag.locator('#barra a[data-p="dono"][data-k="mercado"]').count(), 0, "fora da barra");
    assert.equal(await pag.locator('#barra a[data-p="dono"]').count(), 2, "rachoje e inbox ficam; o + continua");
    assert.equal(await pag.locator("#barracap:visible").count(), 1);
    await pag.evaluate(() => { location.hash = "#mercado"; }); await pag.waitForSelector("#mod-pausa:not([hidden])");
    assert.match(await pag.textContent("#mod-pausa"), /Central de Compras está pausado/);
    await pag.evaluate(() => { location.hash = "#agenda"; }); await pag.waitForTimeout(300); assert.equal(await pag.locator("#mod-pausa:not([hidden])").count(), 0);
    assert.deepEqual(erros, [], "console limpo");
  } finally { await fechar(); }
});

test("Barra do celular salva: os 4 atalhos escolhidos e, sem o Capturar, o + flutua", { skip: semNavegador, timeout: 120000 }, async () => {
  const { pag, erros, fechar } = await abrirApp({ hash: "#rachoje", tabelas: { pessoal: [P("barra", ["rachoje", "agenda", "inbox", "mercado"])] }, largura: 440, altura: 956, contexto: { isMobile: true, hasTouch: true } });
  try {
    await pag.waitForSelector('#barra a[data-k="agenda"]');
    assert.deepEqual(await pag.evaluate(() => [...document.querySelectorAll("#barra a[data-p=dono]")].map((a) => a.dataset.k)), ["rachoje", "agenda", "inbox", "mercado"]);
    assert.equal(await pag.locator("#barracap:visible").count(), 0); assert.equal(await pag.locator(".capbtn:visible").count(), 1, "o + flutuante volta");
    assert.equal(await pag.locator("#cntbarrainbox").count(), 1, "o contador do Inbox continua");
    await pag.evaluate(() => { location.hash = "#ajustes/barra"; }); await pag.waitForSelector("#ajustes-view .aj-bar-prev");
    await pag.selectOption("#aj-bar-1", "+");
    assert.equal(await pag.getByRole("button", { name: "Salvar a barra" }).isDisabled(), false);
    await pag.selectOption("#aj-bar-2", "+"); assert.equal(await pag.getByRole("button", { name: "Salvar a barra" }).isDisabled(), true, "repetido não salva");
    await pag.getByRole("button", { name: "Restaurar padrão" }).click(); await pag.getByRole("button", { name: "Salvar a barra" }).click();
    assert.deepEqual(await pag.evaluate(() => PESSOAL.barra), [], "o padrão é guardado como []");
    assert.equal(await pag.locator("#barracap:visible").count(), 1); assert.equal(await pag.locator(".capbtn:visible").count(), 0);
    await pag.locator("#barracap").click(); await pag.waitForTimeout(300);
    assert.deepEqual(erros, [], "console limpo (o + da barra continua com o ouvinte)");
  } finally { await fechar(); }
});

test("Busca acha páginas pelo nome, inclusive a pausada", { skip: semNavegador, timeout: 120000 }, async () => {
  const { pag, erros, fechar } = await abrirApp({ hash: "#busca", tabelas: { pessoal: [] } });
  try {
    await pag.waitForFunction(() => typeof provBuscar === "function" && typeof PROV !== "undefined" && PROV.defs.paginas);
    const r = await pag.evaluate(() => provBuscar({ texto: "vagas", limite: 5, filtros: { dominios: ["paginas"] } }));
    assert.equal(r.itens[0].link, "#vagas"); assert.match(r.itens[0].resumo, /pausado/);
    const f = await pag.evaluate(() => provBuscar({ texto: "financas", limite: 5, filtros: { dominios: ["paginas"] } }));
    assert.ok(f.itens.some((x) => x.link === "#minhas-financas"), "sem acento também acha");
    assert.deepEqual(erros, [], "console limpo");
  } finally { await fechar(); }
});

test("a casa (Fernanda): menu e barra exatamente como antes, mesmo com algo salvo na conta", { skip: semNavegador, timeout: 120000 }, async () => {
  const menu = { grupos: [{ id: "g", nome: "Tudo", aberto: false, itens: ["mercado"] }], ocultos: ["mercado"] };
  const { pag, erros, fechar } = await abrirApp({ papel: "casa", hash: "#mercado", tabelas: { pessoal: [P("menu", menu), P("modulos", { pausados: ["mercado"] }), P("barra", ["agenda", "inbox", "rachoje", "+"])] }, largura: 440, altura: 956, contexto: { isMobile: true, hasTouch: true } });
  try {
    await pag.waitForTimeout(900);
    assert.equal(await pag.locator("#navgrp.mp-ativo, #navgrp h4[data-mp], #navgrp a.mp-oculto, #navgrp a.mp-fechado").count(), 0);
    assert.equal(await pag.locator("#mod-pausa:not([hidden])").count(), 0);
    assert.ok((await visiveis(pag)).includes("mercado"));
    assert.equal(await pag.locator('#barra a[data-p="casa"]:visible').count() > 0, true); assert.equal(await pag.locator('#barra [data-p="dono"]:visible').count(), 0);
    assert.equal(await pag.evaluate(() => document.documentElement.classList.contains("barra-sem-cap")), false);
    assert.deepEqual(erros, [], "console limpo");
  } finally { await fechar(); }
});

test("Ajustes no iPhone 16 Pro Max (440 × 956), claro e escuro: Menu, Módulos e Barra sem rolagem lateral, sem texto cortado, alvos de 44 px", { skip: semNavegador, timeout: 180000 }, async () => {
  for (const tema of ["dark", "light"]) {
    const { pag, erros, fechar } = await abrirApp({ hash: "#ajustes/menu", tabelas: { pessoal: [] }, tema, largura: 440, altura: 956, contexto: { isMobile: true, hasTouch: true } });
    try {
      for (const [aba, sel] of [["menu", ".aj-mn-grupo"], ["modulos", ".aj-mod-grupo"], ["barra", ".aj-bar-prev"]]) {
        await pag.evaluate((a) => { location.hash = "#ajustes/" + a; }, aba); await pag.waitForSelector("#ajustes-view " + sel);
        const med = await pag.evaluate(() => {
          const vis = (s) => [...document.querySelectorAll(s)].filter((e) => e.offsetParent);
          return { lateral: document.documentElement.scrollWidth - innerWidth,
            cortados: vis("#ajustes-view .rac-btn:not(.aj-ib), #ajustes-view .rac-selo, #ajustes-view .rac-chip, #ajustes-view h2, #ajustes-view h3, #ajustes-view .aj-mn-nome b").filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent),
            pequenos: vis("#ajustes-view .rac-btn, #ajustes-view .rac-chip, #ajustes-view .aj-chave, #ajustes-view select, #ajustes-view .aj-mn-alca").filter((e) => e.getBoundingClientRect().height < 43.5).map((e) => e.getAttribute("aria-label") || e.textContent || e.className),
            fora: vis("#ajustes-view *").filter((e) => e.getBoundingClientRect().right > innerWidth + 0.5).map((e) => e.className).slice(0, 5) };
        });
        assert.equal(med.lateral, 0, tema + " " + aba + ": sem rolagem lateral"); assert.deepEqual(med.cortados, [], tema + " " + aba + ": sem texto cortado");
        assert.deepEqual(med.pequenos, [], tema + " " + aba + ": alvos de 44 px"); assert.deepEqual(med.fora, [], tema + " " + aba + ": nada passa da tela");
      }
      assert.deepEqual(erros, [], "console limpo");
    } finally { await fechar(); }
  }
});

test("arrastar com o dedo (toque no iPhone 440 × 956): a linha desce uma posição e a prévia acompanha", { skip: semNavegador, timeout: 120000 }, async () => {
  const { pag, erros, fechar } = await abrirApp({ hash: "#ajustes/menu", tabelas: { pessoal: [] }, largura: 440, altura: 956, contexto: { isMobile: true, hasTouch: true } });
  try {
    await pag.waitForSelector("#ajustes-view .aj-mn-grupo");
    const ids = await pag.evaluate(() => [...document.querySelectorAll("#ajustes-view .aj-mn-grupo:first-child .aj-mn-item")].slice(0, 3).map((e) => e.dataset.id));
    const al = pag.locator(`#ajustes-view .aj-mn-item[data-id="${ids[0]}"] .aj-mn-alca`); await al.evaluate((e) => e.scrollIntoView({ block: "center" }));
    const a = await al.boundingBox(), c = await pag.locator(`#ajustes-view .aj-mn-item[data-id="${ids[1]}"]`).boundingBox();
    const cdp = await pag.context().newCDPSession(pag), x = a.x + a.width / 2, y0 = a.y + a.height / 2, y1 = c.y + c.height * 0.8;
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y: y0 }] });
    for (let i = 1; i <= 8; i++) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: y0 + (y1 - y0) * i / 8 }] });
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await pag.waitForFunction((id) => AJ.mnu.grupos[0].itens[1] === id, ids[0]);
    assert.deepEqual((await pag.evaluate(() => AJ.mnu.grupos[0].itens.slice(0, 2))), [ids[1], ids[0]]);
    const v = await visiveis(pag); assert.ok(v.indexOf(ids[0]) > v.indexOf(ids[1]), "a prévia no menu acompanha");
    assert.deepEqual(erros, [], "console limpo");
  } finally { await fechar(); }
});
