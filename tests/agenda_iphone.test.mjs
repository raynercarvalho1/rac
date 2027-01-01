// Agenda no iPhone (440 × 956, uma coluna): ordem da página, grupos que recolhem, lembrete pela folha do +, Desfazer das ações rápidas, linha sem marca escondida
// nem botão caindo de linha, abertura direta em #agenda no topo e leitura parcial sem "nada atrasado". App completo no Chromium, com dados fictícios.
import { test } from "node:test";
import assert from "node:assert/strict";
import { pular, abrirApp } from "./_app_simulado.mjs";

const FUSO = "America/Sao_Paulo", iso = (d) => new Date(Date.now() + d * 864e5).toLocaleDateString("en-CA", { timeZone: FUSO });
const lem = (id, d, t) => ({ id, data: iso(d), t });
const cand = (id, d, t) => ({ id, t, e: "Empresa Fictícia", coluna: "candidatei", datas: { candidatei: iso(d - 5) }, followupEm: iso(d) });
const DADOS = () => ({ registros: [], pessoal: [
  { chave: "lembretes", valor: [lem("l1", -3, "Ligar para o seguro"), lem("l2", 0, "Pagar a internet"), lem("l3", 2, "Comprar fraldas"), lem("l4", 18, "Renovar o domínio")] },
  { chave: "candidaturas", valor: [cand("c1", 0, "Analista de Dados Jr"), cand("c2", 4, "Assistente de BI"), cand("c3", -25, "Suporte N1")] }, { chave: "ultimoBackup", valor: iso(0) }] });
const abrir = async (extra = {}) => { const a = await abrirApp({ papel: "dono", tema: "dark", largura: 440, altura: 956, hash: "#agenda", tabelas: DADOS(), contexto: { hasTouch: true, isMobile: true, timezoneId: FUSO }, ...extra });
  await a.pag.waitForSelector("#agenda-view .ag-grupo", { timeout: 15000 }); await a.pag.waitForSelector("#agenda-view .ag-prox .ag-item, #agenda-view .ag-destaque"); await a.pag.waitForTimeout(700); return a; };

test("Agenda no iPhone: abre no topo, a próxima ação vem antes do calendário, os grupos recolhem e a linha cabe", { skip: pular }, async () => {
  for (const tema of ["dark", "light"]) {
    const { pag, erros, fechar } = await abrir({ tema });
    try {
      const m = await pag.evaluate(() => { const v = document.querySelector("#agenda-view"), y = (s) => v.querySelector(s).getBoundingClientRect().top + scrollY;
        const ac = [...v.querySelectorAll(".ag-grupo--sete .ag-acoes")].find((a) => a.children.length === 3), marca = v.querySelector(".ag-grupo--atrasados .rac-marca"), ico = marca.parentElement.querySelector(".rac-cat-ico,.ag-ico");
        return { rolou: scrollY, prox: y(".ag-prox"), cal: y(".ag-cal-card"), dia: y(".ag-dia-card"), lista: y(".ag-corpo"), form: !!v.querySelector("#agd-lem-t"), lateral: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          abertos: [...v.querySelectorAll("details.ag-grupo")].map((d) => [d.className.match(/ag-grupo--(\w+)/)[1], d.open]), botoes: new Set([...ac.children].map((b) => Math.round(b.getBoundingClientRect().top))).size, minBt: Math.min(...[...ac.children].map((b) => b.getBoundingClientRect().height)),
          marca: marca.getBoundingClientRect().right <= ico.getBoundingClientRect().left + 1 && marca.getBoundingClientRect().width > 1 && getComputedStyle(marca).backgroundColor !== getComputedStyle(v.querySelector(".ag-grupo--sete .rac-marca--media")).backgroundColor, titulos: Math.min(...[...v.querySelectorAll(".ag-rec>summary")].map((s) => s.getBoundingClientRect().height)) }; });
      assert.equal(m.rolou, 0, "abrir direto em #agenda começa no topo"); assert.ok(m.prox < m.cal && m.cal < m.dia && m.dia < m.lista, "ordem: " + JSON.stringify(m)); assert.equal(m.form, false, "o formulário é o da folha do +");
      assert.deepEqual(m.abertos, [["atrasados", true], ["hoje", false], ["sete", true], ["trinta", false], ["semretorno", false]]);
      assert.equal(m.botoes, 1, "as três ações numa linha"); assert.ok(m.minBt >= 44 && m.titulos >= 44, "toque de 44 px"); assert.ok(m.marca, "a marca de prioridade não fica atrás do ícone"); assert.equal(m.lateral, 0);
      /* o quadro abre o grupo recolhido e leva a ele */
      await pag.locator(".rh-kpis .rac-kpi", { hasText: "Até 30 dias" }).tap(); await pag.waitForFunction(() => document.querySelector(".ag-grupo--trinta").open);
      assert.deepEqual(erros, []);
    } finally { await fechar(); }
  }
});

test("Agenda no iPhone: Feito e Sem retorno mostram o aviso e o Desfazer devolve o item como era", { skip: pular }, async () => {
  const { pag, erros, fechar } = await abrir();
  try {
    const ler = () => pag.evaluate(() => JSON.stringify([PESSOAL.lembretes, PESSOAL.candidaturas])), antes = await ler();
    for (const [linha, botao, diz] of [["Comprar fraldas", "Feito", /Feito: Comprar fraldas/], ["Assistente de BI", "Adiar", /Adiado para \d{2}\/\d{2}\/\d{4}: Assistente de BI/], ["Assistente de BI", "Sem retorno", /Encerrado sem retorno: Assistente de BI/]]) {
      await pag.locator(".ag-grupo--sete .ag-item", { hasText: linha }).getByRole("button", { name: botao }).tap();
      if (botao === "Adiar") { assert.equal(await ler(), antes, "abrir o calendário não muda nada"); await pag.locator(`.pd-folha [data-dia="${await pag.evaluate(() => maisDias(hojeISO(), 5))}"]`).tap(); }
      const av = pag.locator(".ag-aviso"); await av.waitFor(); assert.match(await av.innerText(), diz); assert.notEqual(await ler(), antes, botao + " mudou o dado");
      await av.getByRole("button", { name: /Desfazer/ }).tap(); await pag.waitForFunction((t) => [...document.querySelectorAll(".ag-grupo--sete .ag-item")].some((li) => li.textContent.includes(t)), linha);
      assert.equal(await ler(), antes, "Desfazer de " + botao + " volta ao que era"); await pag.waitForTimeout(300);
    }
    await pag.locator(".ag-grupo--sete .ag-item", { hasText: "Comprar fraldas" }).getByRole("button", { name: "Feito" }).tap(); await pag.locator(".ag-aviso").waitFor();
    /* a página foi redesenhada com o aviso aberto (atualização automática): Desfazer atualiza a página nova */
    await pag.evaluate(() => route()); await pag.locator(".ag-aviso").getByRole("button", { name: /Desfazer/ }).tap();
    await pag.waitForFunction(() => [...document.querySelectorAll(".ag-grupo--sete .ag-item")].some((li) => li.textContent.includes("Comprar fraldas")), null, { timeout: 5000 }); await pag.waitForTimeout(300);
    /* a folha do + fecha o aviso, que ficaria por cima dela */
    await pag.locator(".ag-grupo--sete .ag-item", { hasText: "Comprar fraldas" }).getByRole("button", { name: "Feito" }).tap(); await pag.locator(".ag-aviso").waitFor();
    await pag.getByRole("button", { name: "+ Novo compromisso", exact: true }).evaluate((b) => b.click()); await pag.waitForFunction(() => document.getElementById("capfundo") && !document.querySelector(".ag-aviso")); await pag.waitForSelector("#capfundo .comp-campos input");   /* a folha cresce quando o formulário chega e o Fechar sobe: antes disso o toque erra o botão */
    await pag.locator("#capfundo .caph button").tap(); await pag.waitForFunction(() => !document.getElementById("capfundo")); await pag.waitForTimeout(300);
    await pag.locator(".ag-grupo--sete .ag-item", { hasText: "Assistente de BI" }).getByRole("button", { name: "Feito" }).tap(); await pag.locator(".ag-aviso").waitFor();
    await pag.evaluate(() => { location.hash = "#lista"; }); await pag.waitForFunction(() => !document.querySelector(".ag-aviso"));
    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

test("Agenda no iPhone: o lembrete abre na folha do + com a data do dia escolhido e aparece na página ao salvar", { skip: pular }, async () => {
  const { pag, erros, fechar } = await abrir();
  try {
    await pag.getByRole("button", { name: "+ Novo compromisso", exact: true }).tap(); assert.equal(await pag.locator("#capfundo input[type=date]").inputValue(), iso(0)); await pag.locator("#capfundo .caph button").tap();
    await pag.waitForFunction(() => !document.getElementById("capfundo")); await pag.waitForTimeout(300);
    const [, mm, dd] = iso(1).split("-"); await pag.locator(`.ag-cal-dia[aria-label^="${dd}/${mm}"]`).tap();
    assert.ok(await pag.evaluate(() => document.activeElement.matches('.ag-cal-dia[aria-pressed="true"]')), "o foco continua no dia tocado");
    await pag.locator(".ag-cal-novo button").tap(); assert.equal(await pag.locator("#capfundo input[type=date]").inputValue(), iso(1));
    await pag.locator("#capfundo input[type=text]").first().fill("Buscar a encomenda"); await pag.locator("#capfundo .wform button", { hasText: "Salvar" }).tap();
    await pag.waitForFunction(() => /Buscar a encomenda/.test(document.querySelector(".ag-dia-card").textContent), null, { timeout: 5000 });
    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});
