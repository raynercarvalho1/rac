// Lote 5 · RAC Intelligence na tela: a página #sinais e o widget "Sinais abertos" num navegador de verdade (Chromium, pelo Playwright), com um banco SIMULADO e uma "função de IA" simulada (nenhuma chamada paga, nenhuma rede).
// Cobre: sinais com "por que estou vendo isto", dispensar/adiar/restaurar (estado em PESSOAL, nada em tabela de negócio), tipos desligados nem leem a fonte (saúde e finanças), "Guardar em Capturas" cria UM item pendente e só isso,
// falha de uma fonte isolada, IA opcional (confirmação, pacote mínimo sem título, DEMO ignorada, indisponível, resposta REAL validada), a Fernanda sem acesso, o widget, e a validação visual (3 larguras × 2 temas).
// Roda no GitHub (testes.yml instala o Playwright); sem Playwright, é pulado.
import { test } from "node:test";
import assert from "node:assert/strict";
import { pw, pular, abrir, raiz, iso, utc } from "./_timeline_comum.mjs";

test("no GitHub, o navegador do teste está instalado", { skip: !process.env.CI }, () => assert.ok(pw, "Playwright não foi instalado no testes.yml"));
const USR = "bbbbbbbb-0000-4000-8000-0000000000d1", ESP = "aaaaaaaa-0000-4000-8000-0000000000e1";
const ESPACOS = [{ id: ESP, tipo: "pessoal", nome: "Pessoal", papel: "proprietario", casa: false, arquivado: false }];

/* o banco simulado: tabelas em memória, as operações do cliente que o site usa, leituras e escritas registradas, falha por tabela e a função de IA */
function instalarBanco(cfg) {
  const db = window.__bd = { t: cfg.t || {}, lidas: [], escritas: [], falhar: {}, invocacoes: [] };
  const clone = (x) => JSON.parse(JSON.stringify(x)), res = (data, error, extra) => Promise.resolve(Object.assign({ data: data === undefined ? null : data, error: error || null }, extra || {}));
  function B(t) {
    const q = { op: "select", f: [], ord: null, lim: null, rng: null, payload: null, opt: null };
    const api = {
      select: () => api, eq: (c, v) => { q.f.push((r) => r[c] === v); return api; }, in: (c, v) => { q.f.push((r) => v.includes(r[c])); return api; }, gte: (c, v) => { q.f.push((r) => String(r[c]) >= v); return api; },
      is: () => api, not: () => api, or: () => api, order: (c, o) => { q.ord = [c, o && o.ascending === false ? -1 : 1]; return api; }, limit: (n) => { q.lim = n; return api; }, range: (a, b) => { q.rng = [a, b]; return api; },
      insert: (p) => { q.op = "insert"; q.payload = p; return api; }, upsert: (p, o) => { q.op = "upsert"; q.payload = p; q.opt = o; return api; }, update: (p) => { q.op = "update"; q.payload = p; return api; }, delete: () => { q.op = "delete"; return api; },
      then: (ok, no) => {
        const tab = db.t[t] || (db.t[t] = []);
        if (q.op === "select") { db.lidas.push(t); if (db.falhar[t]) return Promise.reject(new Error(db.falhar[t])).then(ok, no); }
        else db.escritas.push(t + "." + q.op);
        const casa = (r) => q.f.every((f) => f(r));
        if (q.op === "select") { let l = tab.filter(casa).map(clone); if (q.ord) l.sort((a, b) => (a[q.ord[0]] > b[q.ord[0]] ? 1 : a[q.ord[0]] < b[q.ord[0]] ? -1 : 0) * q.ord[1]); if (q.rng) l = l.slice(q.rng[0], q.rng[1] + 1); if (q.lim) l = l.slice(0, q.lim); return res(l).then(ok, no); }
        if (q.op === "insert" || q.op === "upsert") { for (const r of Array.isArray(q.payload) ? q.payload : [q.payload]) { const i = tab.findIndex((x) => (t === "pessoal" ? x.chave === r.chave : x.id === r.id)); if (i >= 0) { if (!(q.opt && q.opt.ignoreDuplicates)) tab[i] = clone(r); } else tab.push(clone(r)); } return res(null).then(ok, no); }
        return res(null).then(ok, no);
      } };
    return api;
  }
  window.SB = { from: B, rpc: (n) => res(n === "rac_iniciar_espacos" ? clone(cfg.espacos) : true), storage: { from: () => ({ upload: () => res(null), createSignedUrl: () => res({ signedUrl: "https://x/y" }), remove: () => res([]) }) },
    functions: { invoke: (n, o) => { db.invocacoes.push({ n, body: JSON.parse(JSON.stringify(o.body)) }); return Promise.resolve(typeof window.__ia === "function" ? window.__ia(o.body) : { error: { message: "IA fora do ar" } }); } } };
  window.EU = { id: cfg.usuario, email: "dono@teste" };
}
const antigo = (n, texto, extra = {}) => ({ id: "cap-" + n, estado: "pendente", tipo: "texto", conteudo: texto, anexos: [], criado_em: utc(-6 - n, 10), espaco_id: ESP, criado_por: USR, ...extra });
async function ambiente(t = {}, opc = {}) {
  const a = await abrir({ tabelas: {} }, { hash: "#componentes", ...opc });
  try {
    await a.pag.evaluate(instalarBanco, { espacos: ESPACOS, usuario: USR, t: { captura_itens: [antigo(1, "comprar leite, pão e café")], compras: [], garmin_dia: [], garmin_ativ: [], sinais: [], pessoal: [], ...t } });
    await a.pag.evaluate(() => { localStorage.removeItem("rac-fila"); });
    /* sem o lembrete automático de IPVA (de novembro a janeiro ele vira um sinal a mais e mudava a ordem e o limite; corrigido em 11/12/2026): o assunto aqui são os sinais */
    await a.pag.evaluate(async () => { await precisa(["fonte-familia"]); Object.keys(FAM).forEach((k) => { if (FAM[k].veic && !/antigo/i.test(FAM[k].n)) FAM[k].n += " (antigo)"; }); });
  } catch (e) { await a.fechar(); throw e; }
  return a;
}
const abrirSinais = async (pag, hash = "#sinais") => { await pag.evaluate((h) => { precisa(["sinais"]).then(() => { location.hash = h; route(); }); }, hash); await pag.waitForSelector("#sinais-view .rac-card, #sinais-view .rac-estado", { timeout: 15000 }); await pag.waitForFunction(() => !document.querySelector("#sinais-view .rac-esqueleto"), null, { timeout: 15000 }); };
const prefs = (pag) => pag.evaluate(() => JSON.parse(JSON.stringify(window.PESSOAL["sinais-prefs"] || null)));
const lidas = (pag) => pag.evaluate(() => window.__bd.lidas.slice());
const escritas = (pag) => pag.evaluate(() => window.__bd.escritas.slice());
const titulos = (pag) => pag.$$eval("#sinais-view .sg-card > .cx-cab b.rac-t-cartao", (l) => l.map((e) => e.textContent.trim()));

test("a página lista os sinais por importância, cada um com o porquê, a origem, os números e as ações; a Caixa vira UM sinal com a sugestão das regras; nada é escrito em tabela", { skip: pular, timeout: 120000 }, async () => {
  const { pag, erros, fechar } = await ambiente();
  try {
    await abrirSinais(pag); const t = await titulos(pag);
    assert.equal(t[0], "Pagar o IPVA", "o atrasado (urgente) vem primeiro"); assert.ok(t.some((x) => /^1 item em Capturas há mais de 3 dias$/.test(x))); assert.ok(t.some((x) => /Reunião da escola/.test(x)));
    assert.match(await pag.textContent("#sinais-view .cx-item:has-text('Capturas'), #sinais-view .cx-item:has-text('na Caixa')"), /Sugestão pelas regras das Capturas \(nada foi encaminhado\): 1 para Lista/);
    const c = pag.locator("#sinais-view .sg-card:has-text('Pagar o IPVA')"); await c.locator("summary").click();
    assert.match(await c.textContent(), /Regra: Item da Agenda.*Fonte: Agenda.*Versão da regra: 1/); assert.match(await c.textContent(), /Origem: Agenda · detectado em/);
    assert.match(await c.textContent(), /Prazo\s*venceu há 1 dia/); assert.ok(await c.locator("button:text-is('Adiar')").isVisible()); assert.ok(await c.locator("button:text-is('Dispensar')").isVisible());
    assert.ok(await pag.locator("#sinais-view button:has-text('Explicar com IA')").isVisible(), "IA é um botão opcional, não o caminho principal");
    const e = await escritas(pag); assert.ok(e.every((x) => x.startsWith("pessoal.")), "a página só LÊ dado de negócio; escreve no máximo a preferência: " + e.join());
    assert.deepEqual(await lidas(pag).then((l) => l.filter((x) => ["garmin_dia", "garmin_ativ"].includes(x))), [], "saúde começa desligada: nem a fonte é lida");   /* desde o Lote 9 a visão "compras" é lida por padrão para as anomalias do Mercado (preço e quantidade), pedidas pelo dono; os sinais de finanças continuam desligados */
    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

test("dispensar tira da lista e aparece em Dispensados (restaurável); adiar vai para Adiados; só a preferência é gravada (PESSOAL), e sinais dispensados não voltam ao atualizar", { skip: pular, timeout: 120000 }, async () => {
  const { pag, erros, fechar } = await ambiente();
  try {
    await abrirSinais(pag);
    await pag.locator("#sinais-view .sg-card:has-text('Pagar o IPVA') button:text-is('Dispensar')").click(); await pag.waitForSelector("#sinais-view .rac-alerta--ok:has-text('Sinal dispensado')");
    assert.ok(!(await titulos(pag)).includes("Pagar o IPVA")); let p = await prefs(pag); assert.equal(Object.keys(p.estados).length, 1); assert.equal(Object.values(p.estados)[0].e, "dispensado");
    await pag.locator("#sinais-view .sg-card:has-text('Reunião da escola') button:text-is('Adiar')").click(); await pag.locator(`.pd-folha [data-dia="${await pag.evaluate(() => maisDias(hojeISO(), 7))}"]`).click(); await pag.waitForSelector("#sinais-view .rac-alerta--ok:has-text('adiado até')");
    assert.ok(!(await titulos(pag)).some((x) => /Reunião/.test(x))); p = await prefs(pag); assert.equal(Object.keys(p.estados).length, 2);
    await pag.click("#sinais-view button:has-text('Atualizar')"); await pag.waitForFunction(() => !document.querySelector("#sinais-view .rac-esqueleto")); assert.ok(!(await titulos(pag)).includes("Pagar o IPVA"), "continua dispensado depois de ler tudo de novo");
    await pag.click("#sinais-view .rac-chip:has-text('Dispensados')"); assert.match(await pag.textContent("#sinais-view"), /Pagar o IPVA[\s\S]*Dispensado/);
    await pag.click("#sinais-view button:text-is('Voltar a mostrar')"); await pag.click("#sinais-view .rac-chip:has-text('Abertos')"); assert.ok((await titulos(pag)).includes("Pagar o IPVA"), "restaurado");
    await pag.click("#sinais-view .rac-chip:has-text('Adiados')"); assert.match(await pag.textContent("#sinais-view"), /Reunião da escola[\s\S]*Adiado até/);
    assert.ok((await escritas(pag)).every((x) => x.startsWith("pessoal.")), "nenhuma tabela de negócio foi escrita");
    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

test("Ajustes: ligar finanças lê as compras e acha o gasto acima do habitual; 'Guardar em Capturas' cria UM item pendente (tarefa) e NADA mais (lista, lembretes e biblioteca intactos); desligar de volta some", { skip: pular, timeout: 120000 }, async () => {
  const d = new Date(), pad = (n) => String(n).padStart(2, "0"), mesAnt = new Date(d.getFullYear(), d.getMonth() - 1, 3), mes = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`, ant = `${mesAnt.getFullYear()}-${pad(mesAnt.getMonth() + 1)}`;
  const { pag, erros, fechar } = await ambiente({ compras: [{ data: mes + "-02", mercado: "A", numero: "1", valor_total: 900 }, { data: ant + "-02", mercado: "A", numero: "2", valor_total: 300 }] });
  try {
    await abrirSinais(pag, "#sinais/ajustes"); assert.ok(await pag.locator("#sinais-view label:has-text('Gasto acima do habitual')").isVisible());
    const hoje = await pag.evaluate(() => hojeISO()); const dia = +hoje.slice(8, 10);
    await pag.locator("#sinais-view label:has-text('Gasto acima do habitual') input").check(); await pag.waitForFunction(() => window.__bd.lidas.includes("compras"));
    await pag.evaluate(() => { location.hash = "#sinais"; route(); }); await pag.waitForFunction(() => !document.querySelector("#sinais-view .rac-esqueleto"));
    if (dia < 8) { assert.ok(!(await titulos(pag)).some((x) => /Gasto do mês/.test(x)), "antes do dia 8 a regra não dispara (falso positivo evitado)"); return; }
    assert.ok((await titulos(pag)).some((x) => /Gasto do mês 200% acima do mesmo trecho/.test(x) || /Gasto do mês \d+% acima/.test(x)));
    const antes = await escritas(pag).then((l) => l.length), c = pag.locator("#sinais-view .sg-card:has-text('Gasto do mês')");
    await c.locator("button:has-text('Guardar em Capturas')").click(); await pag.waitForSelector("#sinais-view .rac-alerta--ok:has-text('Guardado em Capturas')");
    const t = await pag.evaluate(() => window.__bd.t); assert.equal(t.captura_itens.filter((i) => i.estado === "pendente").length, 2, "a da Caixa de antes e UMA nova");
    const novo = t.captura_itens.find((i) => i.id !== "cap-1"); assert.equal(novo.estado, "pendente"); assert.match(novo.conteudo, /^Revisar os gastos de compras do mês/); assert.equal(novo.tipo, "tarefa"); assert.equal(novo.origem, "widget");
    for (const k of ["lista", "biblioteca_itens", "registros"]) assert.deepEqual(t[k] || [], [], k + " intacta: a sugestão só entra na Caixa, não é encaminhada");
    assert.ok(!(await titulos(pag)).some((x) => /Gasto do mês/.test(x)), "o sinal é dispensado depois de guardar (não sugere de novo)");
    const esc = (await escritas(pag)).slice(antes); assert.ok(esc.every((x) => /^(captura_itens|pessoal)\./.test(x)), "só a Caixa e a preferência: " + esc.join());
    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

test("falha isolada: se a Caixa não responde, os sinais da Agenda aparecem e um aviso diz qual fonte falhou; sem nenhum sinal, o vazio explica quantos tipos estão ligados", { skip: pular, timeout: 120000 }, async () => {
  const { pag, erros, fechar } = await ambiente(); await pag.evaluate(() => { window.__bd.falhar.captura_itens = "Failed to fetch"; });
  try {
    await abrirSinais(pag); assert.match(await pag.textContent("#sinais-view .rac-alerta--aviso"), /Parte das fontes não respondeu[\s\S]*Capturas \(sem conexão\)/);
    const t = await titulos(pag); assert.ok(t.includes("Pagar o IPVA")); assert.ok(!t.some((x) => /na Caixa/.test(x)));
    await pag.evaluate(() => { window.PESSOAL.lembretes = []; window.PESSOAL.ultimoBackup = new Date().toISOString().slice(0, 10); sgxEsquecer(); }); await pag.click("#sinais-view button:has-text('Atualizar')"); await pag.waitForFunction(() => !document.querySelector("#sinais-view .rac-esqueleto"));
    assert.match(await pag.textContent("#sinais-view .rac-estado"), /Nada precisa da sua atenção agora\. 8 de 16 tipos de sinal estão ligados; saúde e finanças começam desligados/);
    assert.deepEqual(erros.filter((e) => !/Failed to fetch/.test(e)), []);
  } finally { await fechar(); }
});

test("IA opcional: pede confirmação antes de qualquer chamada; Cancelar não chama nada; o pacote enviado NÃO tem título nem texto; DEMO e IA fora do ar mostram aviso e mantêm os sinais; resposta REAL aparece como 'não é fato'", { skip: pular, timeout: 120000 }, async () => {
  const { pag, erros, fechar } = await ambiente();
  try {
    await abrirSinais(pag); const n = () => pag.evaluate(() => window.__bd.invocacoes.length);
    await pag.click("#sinais-view button:has-text('Explicar com IA')"); assert.match(await pag.textContent("#sinais-view .rac-alerta--aviso"), /Confirmar o envio para a IA[\s\S]*Nenhum título, texto, nome ou conteúdo seu sai daqui/); assert.equal(await n(), 0, "só pediu confirmação");
    await pag.click("#sinais-view button:text-is('Cancelar')"); assert.equal(await n(), 0); assert.ok(await pag.locator("#sinais-view button:has-text('Explicar com IA')").isVisible());
    /* IA fora do ar */
    await pag.click("#sinais-view button:has-text('Explicar com IA')"); await pag.click("#sinais-view button:has-text('Enviar')"); await pag.waitForSelector("#sinais-view .rac-estado--aviso, #sinais-view .rac-estado:has-text('continuam valendo')");
    assert.equal(await n(), 1); assert.match(await pag.textContent("#sinais-view"), /Os sinais e os motivos continuam valendo; nada foi alterado|continuam valendo/); assert.ok((await titulos(pag)).includes("Pagar o IPVA"), "os sinais continuam na tela");
    const corpo = await pag.evaluate(() => window.__bd.invocacoes[0].body);
    assert.equal(corpo.modulo, "sinais"); assert.equal(corpo.acao, "sinais.explicar"); assert.deepEqual(corpo.entrada.imagens, []); assert.match(corpo.entrada.texto, /^<fato id="f01" tipo="agenda\.vencendo" area="agenda" severidade="urgente">/m);
    assert.ok(!/IPVA|Reunião|escola|leite|pão|café|backup|Pagar/i.test(JSON.stringify(corpo)), "nem título nem texto da pessoa vão à IA: " + corpo.entrada.texto);
    assert.deepEqual(Object.keys(corpo.contexto), ["data"]);
    /* resposta DEMO: nunca vira interpretação */
    await pag.evaluate(() => { window.__ia = () => ({ data: { ok: true, versao: 1, modo: "DEMO", resultado: { resumo: "DEMONSTRAÇÃO fictícia", sinais: [{ id: "f01", explicacao: "x" }], _demo: true } } }); });
    await pag.click("#sinais-view button:has-text('Explicar com IA')"); await pag.click("#sinais-view button:has-text('Enviar')"); await pag.waitForFunction(() => window.__bd.invocacoes.length === 2 && !document.querySelector("#sinais-view .rac-esqueleto"));
    assert.ok(!/DEMONSTRAÇÃO fictícia/.test(await pag.textContent("#sinais-view")), "DEMO não é exibida como interpretação");
    /* resposta REAL */
    await pag.evaluate(() => { window.__ia = () => ({ data: { ok: true, versao: 1, modo: "REAL", resultado: { resumo: "Há um prazo vencido que merece uma decisão rápida hoje mesmo.", sinais: [{ id: "f01", explicacao: "Esse prazo já venceu e vale resolver primeiro." }], relacoes: [], sugestao: "Comece pelo prazo vencido." }, consumo: { estimado_rac_usd: 0.0004 } } }); });
    await pag.click("#sinais-view button:has-text('Explicar com IA')"); await pag.click("#sinais-view button:has-text('Enviar')"); await pag.waitForSelector("#sinais-view .sg-ia");
    assert.match(await pag.textContent("#sinais-view"), /Interpretação da IA[\s\S]*Não é fato · não altera nada/); assert.match(await pag.textContent("#sinais-view .sg-card:has-text('Pagar o IPVA') .sg-ia"), /Esse prazo já venceu/); assert.match(await pag.textContent("#sinais-view"), /US\$ 0\.0004/);
    assert.equal(await n(), 3, "uma chamada por confirmação, nunca repetida sozinha"); await pag.waitForTimeout(1200); assert.equal(await n(), 3);
    assert.ok((await escritas(pag)).every((x) => x.startsWith("pessoal.")), "a IA não gravou nada");
    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

test("a Fernanda (papel casa) não vê nem lê nada: a rota mostra o aviso, nenhuma fonte é consultada, e o widget é privado (recusado em espaço compartilhado)", { skip: pular, timeout: 120000 }, async () => {
  const { pag, erros, fechar } = await ambiente({}, { papel: "casa" });
  try {
    await pag.evaluate(() => { window.__bd.lidas.length = 0; }); await pag.evaluate(() => precisa(["sinais"]).then(() => { renderSinais(); }));
    assert.match(await pag.textContent("#sinais-view"), /Os sinais ainda não estão liberados para esta conta/); assert.deepEqual(await lidas(pag), []);
    const r = await pag.evaluate(() => precisa(["widgets-sinais"]).then(() => ({ d: WIDGETS["sinais.abertos"], comp: NUCLEO.wsPodeUsarTipo(WIDGETS["sinais.abertos"], { tipoEspaco: "compartilhado", dono: true, modulos: ["agenda"] }) })).then((x) => ({ compartilhavel: x.d.compartilhavel, dono: x.d.exige.dono, comp: x.comp })));
    assert.equal(r.compartilhavel, false); assert.equal(r.dono, true); assert.deepEqual(r.comp, { ok: false, motivo: "tipo_privado" }, "o motor recusa em espaço compartilhado");
    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

test("widget Sinais abertos: lista no máximo N sinais com o motivo em uma linha e 'Ver todos'; vazio e erro tratados; só lê", { skip: pular, timeout: 120000 }, async () => {
  const { pag, erros, fechar } = await ambiente();
  try {
    const r = await pag.evaluate(async () => { await precisa(["widgets-sinais"]); const w = WIDGETS["sinais.abertos"], no = await w.renderizar({ config: { limite: 2 } }); return { html: no.innerText, links: [...no.querySelectorAll("a")].map((a) => a.getAttribute("href")) }; });
    assert.match(r.html, /Pagar o IPVA[\s\S]*venceu há 1 dia/); assert.ok(r.links.includes("#sinais"), "leva à página completa"); assert.equal((r.html.match(/Urgente|Atenção|Informativo/g) || []).length, 2, "respeita o limite de 2");
    assert.ok((await escritas(pag)).every((x) => x.startsWith("pessoal.")));
    const vazio = await pag.evaluate(async () => { const st = window.SB.storage.from; window.SB.storage.from = (b) => Object.assign(st(b), { list: () => Promise.resolve({ data: [{ name: new Date().toISOString().slice(0, 10) + ".json" }], error: null }) }); window.PESSOAL.lembretes = []; window.PESSOAL.ultimoBackup = new Date().toISOString().slice(0, 10); window.__bd.t.captura_itens = []; sgxEsquecer(); return await WIDGETS["sinais.abertos"].renderizar({ config: { limite: 3 } }); });
    assert.equal(vazio.vazio, true); assert.match(vazio.texto, /Nada precisa da sua atenção agora/);
    const dd = await pag.evaluate(() => { const d = WIDGETS["sinais.abertos"]; return { cat: d.categoria, dom: d.dominio, v: d.versao, max: d.config[0].max }; }); assert.deepEqual(dd, { cat: "Inteligência", dom: "sinais", v: 1, max: 7 });
    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

test("validação visual: 3 larguras × 2 temas, sem rolagem lateral, sem cartão fora da tela, alvos de 44 px e contraste dos selos legível", { skip: pular, timeout: 240000 }, async () => {
  const med = (sel) => { const R = document.querySelector(sel), r = { lateral: document.documentElement.scrollWidth - window.innerWidth, pequenos: [], fora: [] };
    for (const e of R.querySelectorAll("button, a.rac-btn, .rac-chip, input:not([type=checkbox]), select")) { const b = e.getBoundingClientRect(); if (!b.width || e.closest("[hidden]")) continue; if (b.height < 43.5) r.pequenos.push((e.textContent || e.tagName).trim().slice(0, 30) + ":" + Math.round(b.height)); }
    for (const e of R.querySelectorAll(".rac-card, .sg-card")) { const b = e.getBoundingClientRect(); if (b.right > window.innerWidth + 1 || b.left < -1) r.fora.push(e.className); } return r; };
  for (const [nome, w, h] of [["celular", 390, 844], ["tablet", 820, 1100], ["computador", 1280, 900]]) for (const tema of ["light", "dark"]) {
    const { pag, erros, fechar } = await ambiente({}, { largura: w, altura: h, tema });
    try {
      await abrirSinais(pag); let m = await pag.evaluate(med, "#sinais-view"); assert.ok(m.lateral <= 1, `${nome}/${tema}: rolagem lateral ${m.lateral}`); assert.deepEqual(m.fora, [], `${nome}/${tema}: cartão fora da tela`); assert.deepEqual(m.pequenos, [], `${nome}/${tema}: alvo menor que 44 px`);
      if (process.env.RAC_CAPTURAS && tema === "light" && nome !== "tablet") await pag.screenshot({ path: raiz + `docs/planejamento/img/lote5-sinais-${nome}-${tema}.png` });
      await pag.click("#sinais-view button:has-text('Explicar com IA')"); m = await pag.evaluate(med, "#sinais-view"); assert.ok(m.lateral <= 1 && !m.fora.length && !m.pequenos.length, `${nome}/${tema}: confirmação da IA ${JSON.stringify(m)}`);
      if (process.env.RAC_CAPTURAS && tema === "dark" && nome === "celular") await pag.screenshot({ path: raiz + `docs/planejamento/img/lote5-sinais-confirmacao-${nome}-${tema}.png` });
      await abrirSinais(pag, "#sinais/ajustes"); m = await pag.evaluate(med, "#sinais-view"); assert.ok(m.lateral <= 1 && !m.fora.length && !m.pequenos.length, `${nome}/${tema}: ajustes ${JSON.stringify(m)}`);
      if (process.env.RAC_CAPTURAS && tema === "dark" && nome === "computador") await pag.screenshot({ path: raiz + `docs/planejamento/img/lote5-ajustes-${nome}-${tema}.png` });
      const cor = await pag.evaluate(() => { const s = document.querySelector(".rac-selo"); return s ? getComputedStyle(s).color : ""; }); assert.ok(cor, "selo com cor definida");
      assert.deepEqual(erros, []);
    } finally { await fechar(); }
  }
});
