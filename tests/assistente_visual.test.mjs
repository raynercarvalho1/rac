// Entrega 2 do assistente (docs/planejamento/26) no navegador (Chromium) com o Supabase SIMULADO e o login real do app: o cartão "Sua semana" do RAC Hoje (dono) e
// "Possivelmente acabando" da Lista (dono e Fernanda), no computador (1280) e no iPhone 16 Pro Max (440 × 956), tema claro e escuro.
// Mede: sem rolagem lateral, nenhum texto cortado dentro dos cartões, links para o original, "Ainda tem" só para o dono, sem erro de página.
// Simulação de navegador: NÃO é validação física no iPhone. Sem Playwright o teste é pulado; roda no GitHub.
import { test } from "node:test";
import assert from "node:assert/strict";
import { pular, abrirApp } from "./_app_simulado.mjs";

const iso = (d) => { const t = new Date(Date.now() - 3 * 3600e3 + d * 864e5); return t.toISOString().slice(0, 10); };
/* compras que dão sugestão: comprados a cada ~7 dias, a última há 7 dias */
const comprasRitmo = () => { const l = []; let id = 1; for (const p of ["Leite integral 1 L", "Pão de forma integral", "Banana prata", "Café torrado e moído extraforte 500 g"]) for (const d of [-35, -28, -21, -14, -7])
  l.push({ id: id++, data: iso(d), mes: iso(d).slice(0, 7), mercado: "Mercado Alfa", numero: "N" + d, categoria: "Mercearia", descricao: p.toUpperCase(), produto: p, quantidade: 1, unidade: "UN", valor_unitario: 9.9, valor_total: 9.9 });
  for (const d of [-40, -35, -15, -8]) l.push({ id: id++, data: iso(d), mes: iso(d).slice(0, 7), mercado: "Mercado Alfa", numero: "D" + d, categoria: "Limpeza", descricao: "DETERGENTE", produto: "Detergente neutro", quantidade: 1, unidade: "UN", valor_unitario: 2.9, valor_total: 2.9 });   // irregular: continua sugestão (Lote 5)
  return l; };
const TAB = () => ({
  compras: comprasRitmo(),
  lista: [{ id: "i1", tipo: "compra", item: "Banana prata", qtd: null, feito: false, criado: new Date().toISOString() }],
  garmin_ativ: [{ user_id: "u-dono", id: 11, inicio: iso(-1) + "T07:10:00", tipo: "running", dados: { distancia: 5200, duracao: 1750, nome: "Corrida longa no parque da cidade com subidas" } }, { user_id: "u-dono", id: 12, inicio: iso(-3) + "T18:30:00", tipo: "cycling", dados: { distancia: 20000, duracao: 3600 } }],
  registros: [{ id: "r1", quem: "olivia", tipo: "vacina", data: iso(-2), titulo: "Vacina pentavalente, segunda dose, no posto do bairro", valor: null, dados: {}, arquivos: [], criado_em: new Date().toISOString() }],
  notas: [{ id: "mn1", data: iso(-1), numero: "555", total: 120.5, created_at: new Date().toISOString(), mercados: { nome: "Supermercado Com Um Nome Bem Comprido Filial Centro" } }],
  mem_momentos: [{ id: "m1", titulo: "Primeiro passo da Olivia na sala", data: iso(-3), pessoas: ["Olivia", "Fernanda", "Rayner"], cidade: "Sorocaba", atualizado_em: new Date().toISOString() }],
  arquivos: [{ id: "a1", criado_em: new Date(Date.now() - 864e5).toISOString(), excluido_em: null }], mem_midias: [{ arquivo_id: "a1" }],
  pessoal: [{ chave: "lembretes", valor: [{ id: "l1", data: iso(-1), t: "Pagar o IPVA da moto antes do vencimento", feito: false }, { id: "l2", data: iso(2), t: "Reunião da escola", feito: false }], atualizado: new Date().toISOString() }] });

const medir = (sel) => (s) => { const root = document.querySelector(s); if (!root) return null; const doc = document.documentElement;
  const cortados = [...root.querySelectorAll("b,span,a,p,button")].filter((e) => e.offsetParent && e.children.length === 0 && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== "visible").map((e) => e.textContent.slice(0, 40));
  const fora = [...root.querySelectorAll("*")].filter((e) => { const r = e.getBoundingClientRect(); return e.offsetParent && r.width && (r.right > innerWidth + 1 || r.left < -1); }).map((e) => e.className || e.tagName);
  return { over: doc.scrollWidth > doc.clientWidth + 1, cortados, fora, texto: root.innerText, links: [...root.querySelectorAll("a[href]")].map((a) => a.getAttribute("href")), ainda: [...root.querySelectorAll("button")].filter((b) => /Ainda tem/.test(b.textContent)).length };
};

for (const tema of ["light", "dark"]) for (const [nome, w, h] of [["computador 1280", 1280, 800], ["iPhone 440", 440, 956]]) {
  test(`RAC Hoje do DONO · ${nome} · ${tema}: cartão "Sua semana" com destaques, seções e links ao original, sem rolagem lateral nem texto cortado`, { skip: pular, timeout: 120000 }, async () => {
    const { pag, erros, fechar } = await abrirApp({ papel: "dono", tema, largura: w, altura: h, hash: "#rachoje", tabelas: TAB() });
    try {
      await pag.waitForFunction(() => { const c = document.querySelector("#rh-semana"); return c && !c.querySelector("[aria-busy=true]"); }, null, { timeout: 20000 });
      await pag.evaluate(() => document.querySelector("#rh-semana").scrollIntoView());
      const m = await pag.evaluate(medir(), "#rh-semana");
      assert.ok(m, "o cartão existe"); assert.equal(m.over, false, "sem rolagem lateral"); assert.deepEqual(m.cortados, [], "nenhum texto cortado"); assert.deepEqual(m.fora, [], "nada fora da tela");
      assert.match(m.texto, /Sua semana/); assert.match(m.texto, /treino/); assert.match(m.texto, /Memórias/);
      for (const l of ["#saude/treino/11", "#memorias/momento/m1", "#mercado", "#olivia", "#timeline"]) assert.ok(m.links.includes(l), "link " + l);
      if (process.env.RAC_CAPTURA) await pag.locator("#rh-semana").screenshot({ path: `${process.env.RAC_CAPTURA}/semana-${tema}-${w}.png` });
      assert.deepEqual(erros, [], "sem erro de página");
    } finally { await fechar(); }
  });
  for (const papel of ["dono", "casa"]) test(`Lista · ${papel === "dono" ? "DONO" : "FERNANDA"} · ${nome} · ${tema}: "Possivelmente acabando" sem o que já está na Lista, "+ Lista" ${papel === "dono" ? "e \"Ainda tem\"" : "sem \"Ainda tem\""}, sem rolagem lateral nem texto cortado`, { skip: pular, timeout: 120000 }, async () => {
    const { pag, erros, fechar } = await abrirApp({ papel, tema, largura: w, altura: h, hash: "#lista", tabelas: TAB() });
    try {
      await pag.waitForFunction(() => document.querySelector("#listaprev .acab-card"), null, { timeout: 20000 });
      const m = await pag.evaluate(medir(), "#listaprev .acab-card");
      assert.equal(m.over, false, "sem rolagem lateral"); assert.deepEqual(m.cortados, [], "nenhum texto cortado"); assert.deepEqual(m.fora, [], "nada fora da tela");
      assert.match(m.texto, /Possivelmente acabando/); assert.ok(!/Banana prata/.test(m.texto), "o que já está na Lista não é sugerido");
      if (papel === "dono") {   // Lote 5 da auditoria (20/12/2026): o Leite é compra regular e passou do intervalo, então o RAC põe sozinho na Lista (com Desfazer e a marca "pelo RAC")
        assert.ok(!/Leite integral/.test(m.texto), "não fica como sugestão: já foi para a Lista"); assert.match(m.texto, /Detergente neutro/, "o irregular continua sugestão");
        assert.match(await pag.locator("#listaauto").innerText(), /O RAC pôs na Lista: Leite integral[\s\S]*Desfazer/);
        assert.match(await pag.locator("#listabox").innerText(), /Leite integral[^\n]*\n?pelo RAC/);
      } else assert.match(m.texto, /Leite integral/, "na sessão da Fernanda continua sugestão (as marcas são do dono)");
      assert.match(m.texto, /Não é estoque/); assert.equal(m.ainda > 0, papel === "dono", "Ainda tem só para o dono");
      if (process.env.RAC_CAPTURA) await pag.locator("#listaprev .acab-card").screenshot({ path: `${process.env.RAC_CAPTURA}/acabando-${papel}-${tema}-${w}.png` });
      assert.deepEqual(erros, [], "sem erro de página");
    } finally { await fechar(); }
  });
}
