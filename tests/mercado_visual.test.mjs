// Metis 3.6.0 · Etapa 5 · Mercado e Central de Compras no navegador (Chromium) com o Supabase SIMULADO e o fluxo de login real do app: o DONO e, desde 05/12/2026 (decisão do dono), a FERNANDA (papel casa) têm o mesmo visual RAC Tech; o menu dela continua sem os grupos do dono.
// Protege o que a Etapa 5 já quebrou uma vez: uma regra @media sem fechamento mostrou, no menu da Fernanda, os títulos de grupo do dono. Sem Playwright o teste é pulado; roda no GitHub.
import { test } from "node:test";
import assert from "node:assert/strict";
import { pular, abrirApp } from "./_app_simulado.mjs";

const abrir = (papel, tema, largura, altura) => abrirApp({ papel, tema, largura, altura });
const ir = async (pag, hash) => { await pag.evaluate((h) => { location.hash = "#" + h; }, hash); await pag.waitForFunction(() => document.querySelector("#mercado-view .mk-nav"), null, { timeout: 15000 }); await pag.waitForTimeout(500); await pag.evaluate(() => window.scrollTo(0, 0)); };
const VISTAS = ["mercado/central", "mercado/area/mercado", "mercado/precos", "mercado/notas"];

for (const tema of ["light", "dark"]) for (const [nome, w, h] of [["computador 1440", 1440, 900], ["celular 390", 390, 844]]) {
  test(`Mercado do DONO · ${nome} · tema ${tema}: visual do Metis (azul, título duplicado oculto), sem rolagem lateral, sem erro e, no escuro, sem bloco branco fixo`, { skip: pular, timeout: 120000 }, async () => {
    const { pag, erros, fechar } = await abrir("dono", tema, w, h);
    try {
      for (const v of VISTAS) {
        await ir(pag, v);
        const m = await pag.evaluate(() => ({ over: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1, casa: document.documentElement.classList.contains("casa"),
          h1: getComputedStyle(document.querySelector("#mercado .mk-tit h1")).display, bt: getComputedStyle(document.querySelector("#mercado .mkadd")).backgroundColor, raio: getComputedStyle(document.querySelector("#mercado .mkadd")).borderRadius,
          brancos: [...document.querySelectorAll("#mercado *")].filter((e) => e.offsetParent && getComputedStyle(e).backgroundColor === "rgb(255, 255, 255)" && e.getBoundingClientRect().width > 40 && e.tagName !== "IMG").length }));
        assert.equal(m.casa, false, v + ": é o dono"); assert.equal(m.over, false, v + ": sem rolagem lateral"); assert.equal(m.h1, "none", v + ": o título repetido do Mercado fica oculto para o dono");
        assert.equal(m.bt, "rgb(37, 99, 235)", v + ": o botão primário é o azul do Metis (não o verde antigo)"); assert.equal(m.raio, "8px", v + ": botão com raio de 8 px (RAC Tech: controles compactos em 8 px; antes Metis 6 px)");
        if (tema === "dark") assert.equal(m.brancos, 0, v + ": nenhum fundo branco fixo no tema escuro");
      }
      assert.deepEqual(erros, [], "sem erro de página");
    } finally { await fechar(); }
  });
  test(`Mercado da FERNANDA (papel casa) · ${nome} · tema ${tema}: mesmo visual RAC Tech do dono desde 05/12/2026 (título repetido oculto, botão azul de 8 px, cabeçalho), menu sem os grupos do dono, sem rolagem lateral nem erro`, { skip: pular, timeout: 120000 }, async () => {
    const { pag, erros, fechar } = await abrir("casa", tema, w, h);
    try {
      for (const v of VISTAS) {
        await ir(pag, v);
        const m = await pag.evaluate(() => ({ casa: document.documentElement.classList.contains("casa"), h1: getComputedStyle(document.querySelector("#mercado .mk-tit h1")).display, bt: getComputedStyle(document.querySelector("#mercado .mkadd")).backgroundColor, raio: getComputedStyle(document.querySelector("#mercado .mkadd")).borderRadius,
          grupos: [...document.querySelectorAll("#navgrp h4.areat")].filter((e) => getComputedStyle(e).display !== "none").length, cab: getComputedStyle(document.querySelector(".admin-header")).display, over: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 }));
        assert.equal(m.casa, true, v + ": é a casa"); assert.equal(m.h1, "none", v + ": o título repetido do Mercado fica oculto (como para o dono)"); assert.equal(m.bt, "rgb(37, 99, 235)", v + ": o botão primário é o azul RAC Tech (antes verde)");
        assert.equal(m.raio, "8px", v + ": botão com raio de 8 px"); assert.equal(m.grupos, 0, v + ": o menu da Fernanda não mostra os títulos de grupo do dono"); assert.notEqual(m.cab, "none", v + ": o cabeçalho RAC Tech aparece também para ela"); assert.equal(m.over, false, v + ": sem rolagem lateral");
      }
      assert.deepEqual(erros, [], "sem erro de página");
    } finally { await fechar(); }
  });
}
