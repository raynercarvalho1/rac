// RAC Inbox · regras de e-mail (123): a TELA num navegador de verdade (iPhone 16 Pro Max, 440 × 956) com banco e serviço simulados, mais as funções puras do formulário. Tudo fictício.
// Com RAC_FOTOS=<pasta> guarda as capturas (claro e escuro) usadas na validação visual.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import { abrir, pular } from "./_timeline_comum.mjs";

createRequire(import.meta.url)("../nucleo.js");
const N = globalThis.RACnucleo, FOTOS = process.env.RAC_FOTOS; if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
const C = ["11111111-1111-4111-8111-111111111111", "22222222-2222-4222-8222-222222222222"], P = (n) => "aaaaaaaa-0000-4000-8000-0000000000" + n, RID = (n) => "cccccccc-0000-4000-8000-0000000000" + n, NOVA = P("f9");
const m = (k, conta, de, assunto, extra = {}) => ({ id: "dddddddd-0000-4000-8000-0000000000" + (10 + k), conta_id: C[conta], pasta_id: P("a" + conta), uid: k + 1, uidvalidity: 7, recebida_em: new Date(Date.now() - k * 36e5).toISOString(), assunto, remetente_nome: de.split("@")[1], remetente_endereco: de, destinatarios: [], lida: k > 3, sinalizada: false, respondida: false, tamanho: 900, anexo_provavel: false, message_id: "<m" + k + "@x>", ...extra });
const tabelas = () => ({
  inbox_contas: [["Profissional", "icloud", "trabalho@icloud.example"], ["Pessoal", "gmail", "pessoa.nome.sobrenome@gmail.example"]].map(([apelido, provedor, endereco], i) => ({ id: C[i], apelido, provedor, endereco, estado: "conectada", criado_em: "2026-11-0" + (i + 1), notificar: true, sync_auto: true })),
  inbox_credenciais: C.map((c) => ({ conta_id: c, estado: "ativa" })), inbox_sincronizacao: [],
  inbox_pastas: C.flatMap((c, i) => [["a", "INBOX", "Caixa de entrada", "entrada"], ["b", "Archive", "Arquivo", "arquivo"], ["c", "Trash", "Lixeira", "lixo"], ["d", "Avisos", "Avisos de sistemas", "outra"]].map(([l, e, n, u]) => ({ id: P(l + i), conta_id: c, nome_externo: e, nome_exibicao: n, uso: u, total: 5, nao_lidas: 0, ativa: true }))),
  inbox_mensagens_ref: [m(0, 0, "avisos@sistema.example", "Execução falhou"), m(1, 0, "avisos@sistema.example", "Execução concluída"), m(2, 0, "robo@mail.sistema.example", "Resumo do dia"), m(3, 1, "ana@amiga.example", "Fotos"), m(4, 0, "avisos@sistema.example", "Arquivada", { pasta_id: P("b0") })],
  inbox_regras: [], inbox_regras_feitas: [] });
const REGRA = (n, x) => ({ id: RID(n), dono: "u-dono", conta_id: C[0], ativa: true, ordem: n - 10, tipo: "dominio", remetente: "sistema.example", assunto: null, lida: false, estrela: false, categoria: null, destino: null, pasta_id: null, avisar: false, aplicadas: 0, ultimo_erro: null, criado_em: "2027-01-02T10:00:00Z", ...x });

async function tela(tab, opc = {}) {
  const a = await abrir({ tabelas: tab }, { hash: "#inbox", largura: 440, altura: 956, ...opc }); await a.pag.waitForSelector(".inb-linha", { timeout: 15000 });
  await a.pag.evaluate((nova) => {
    const T = window.__cfg.tabelas, de = SB.from.bind(SB); window.CH = []; window.GRAV = []; window.SEQ = 50; window.confirm = (t) => { window.CONF = t; return true; }; window.PESSOAL_GRAV = []; window.pessoalGravar = (k, v, f) => { PESSOAL[k] = v; PESSOAL_GRAV.push(k); if (f) f(""); };
    SB.from = (t) => { const q = de(t); if (!/^inbox_regras/.test(t)) return q; let op = null, pay = null; const fil = [];
      for (const k of ["insert", "update", "delete"]) q[k] = (p) => { op = k; pay = p; return q; }; for (const k of ["eq", "in"]) { const o = q[k]; q[k] = (c, v) => { fil.push([c, v]); return o(c, v); }; }
      const th = q.then; q.then = (ok, no) => { if (!op) return th(ok, no); GRAV.push([t, op, pay]); const bate = (r) => fil.every(([c, v]) => (Array.isArray(v) ? v.includes(r[c]) : r[c] === v));
        if (window.FALHAR) return Promise.resolve({ data: null, error: { message: "x" } }).then(ok, no);
        if (op === "insert") T[t].push({ id: "cccccccc-0000-4000-8000-0000000000" + (SEQ++), ativa: true, aplicadas: 0, criado_em: new Date().toISOString(), ...pay }); else if (op === "update") T[t].filter(bate).forEach((r) => Object.assign(r, pay)); else T[t] = T[t].filter((r) => !bate(r));
        return Promise.resolve({ data: null, error: null }).then(ok, no); }; return q; };
    let faltam = 3; SB.functions.invoke = (fn, o) => { const b = o.body; CH.push(b); let d = { ok: true };
      if (b.operacao === "aplicar_regras") { const t = Math.min(2, faltam); faltam -= t; d = { ok: true, tratadas: t, falhas: 0, restam: faltam }; }
      if (b.operacao === "criar_pasta") { T.inbox_pastas.push({ id: nova, conta_id: b.conta_id, nome_externo: b.nome, nome_exibicao: b.nome, uso: "outra", ativa: true, total: 0, nao_lidas: 0 }); d = { ok: true, pasta: { id: nova, nome: b.nome, uso: "outra" }, ja_existia: false }; }
      return Promise.resolve({ data: d, error: null }); };
  }, NOVA);
  return a;
}
const toque = (pag, t, esc = "#inbox-view") => pag.evaluate(([t, esc]) => { const b = [...document.querySelectorAll(esc + " button")].find((x) => x.offsetParent && (x.getAttribute("aria-label") || x.textContent).replace(/\s+/g, " ").trim().startsWith(t)); if (!b) throw new Error("sem o botão " + t + ": " + [...document.querySelectorAll(esc + " button")].map((x) => x.textContent).join("|")); b.click(); }, [t, esc]);
const escolher = (pag, id, v) => pag.evaluate(([id, v]) => { const s = document.getElementById(id); s.value = v; s.onchange(); }, [id, v]);
const medir = (pag) => pag.evaluate(() => { const d = document.documentElement, r = []; if (d.scrollWidth > d.clientWidth + 1) r.push("rolagem lateral " + d.scrollWidth);
  document.querySelectorAll(".inb-rg *, .inb-rg-form *, .inb-selbar *").forEach((e) => { const q = e.getBoundingClientRect(); if (!q.width) return; if (q.right > d.clientWidth + 1 && !e.closest(".inb-selbar-acoes")) r.push("fora: " + e.className); if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth && !/^(INPUT|SELECT|svg|path)$/i.test(e.tagName) && !e.classList.contains("inb-sr") && getComputedStyle(e).overflowX === "hidden") r.push("cortado: " + e.textContent.slice(0, 40)); });
  document.querySelectorAll(".inb-rg button, .inb-rg-form button, .inb-rg-form select, .inb-rg-form input").forEach((e) => { const q = e.getBoundingClientRect(); if (q.width && q.height < 40) r.push("baixo: " + e.textContent.slice(0, 20) + " " + Math.round(q.height)); }); return r; });
const foto = async (a, nome) => { assert.deepEqual(await medir(a.pag), [], nome); if (FOTOS) { await a.pag.waitForTimeout(250); await a.pag.screenshot({ path: `${FOTOS}/${nome}.png` }); } };

test("núcleo: a regra sai do remetente da seleção; vários do mesmo domínio viram domínio; remetentes diferentes ou domínio público não viram uma regra só", () => {
  const L = (e, c = C[0]) => ({ endereco: e, conta_id: c });
  assert.deepEqual((({ tipo, remetente, conta_id }) => [tipo, remetente, conta_id])(N.inbRegraDe([L("Ana@Loja.example"), L("ana@loja.example")]).form), ["endereco", "ana@loja.example", C[0]]);
  assert.deepEqual((({ tipo, remetente, conta_id }) => [tipo, remetente, conta_id])(N.inbRegraDe([L("a@loja.example"), L("b@loja.example", C[1])]).form), ["dominio", "loja.example", null]);
  for (const ms of [[L("a@gmail.com"), L("b@gmail.com")], [L("a@x.example"), L("a@y.example")], [L("")], []]) assert.equal(N.inbRegraDe(ms).ok, false);
});
test("núcleo: o formulário só passa com quem, o que fazer e, para mover, a conta e uma pasta dela; 'avisar' só existe quando há o que silenciar; o texto diz o problema", () => {
  const ps = tabelas().inbox_pastas, V = (x) => N.inbRegraValidar({ ...N.inbRegraVazia(C[0]), remetente: "ana@loja.example", lida: true, ...x }, ps);
  assert.deepEqual(V({}).linha, { conta_id: C[0], tipo: "endereco", remetente: "ana@loja.example", assunto: null, lida: true, estrela: false, categoria: null, destino: null, pasta_id: null, avisar: false });
  assert.equal(V({ tipo: "dominio", remetente: " @Loja.Example " }).linha.remetente, "loja.example"); assert.equal(V({ lida: false, estrela: true, avisar: true }).linha.avisar, false);
  for (const [x, k] of [[{ remetente: "loja" }, "remetente"], [{ tipo: "dominio", remetente: "loja" }, "remetente"], [{ tipo: "qualquer", assunto: "ab" }, "assunto"], [{ lida: false }, "fazer"], [{ destino: "mover", conta_id: null, pasta_id: P("d0") }, "conta"], [{ destino: "mover", pasta_id: P("d1") }, "pasta"], [{ destino: "mover", pasta_id: P("a0") }, "pasta"]]) { const r = V(x); assert.equal(r.ok, false); assert.ok(r.erros[k], k); assert.equal(r.linha, null); }
  assert.equal(V({ destino: "mover", pasta_id: P("d0") }).linha.pasta_id, P("d0"));
  const t = N.inbRegraTexto(REGRA(11, { assunto: "falhou", lida: true, destino: "mover", pasta_id: P("zz") }), ps, [], tabelas().inbox_contas); assert.match(t.quem, /^Todos de sistema\.example com “falhou”/); assert.match(t.erro, /não existe mais/);
});

test("tela: do e-mail à regra; pasta nova criada no caminho; aplica nos que já estão na entrada em pedidos sucessivos e mostra o resultado", { skip: pular }, async () => {
  const a = await tela(tabelas()), { pag } = a;
  try {
    await pag.evaluate((id) => inboxSelAlternar(id), "dddddddd-0000-4000-8000-000000000010"); await foto(a, "light-selecao"); await toque(pag, "Criar regra", ".inb-selbar"); await pag.waitForSelector("#inb-rg-rem");
    assert.equal(await pag.inputValue("#inb-rg-rem"), "avisos@sistema.example"); assert.match(await pag.textContent(".inb-rg-previa"), /2 e-mails que já estão/, "a arquivada não conta"); await foto(a, "light-form");
    await toque(pag, "Salvar regra"); assert.match(await pag.textContent(".inb-rg-form"), /Escolha ao menos uma ação/); assert.equal(await pag.evaluate(() => GRAV.length), 0);
    await toque(pag, "Um domínio"); assert.equal(await pag.inputValue("#inb-rg-rem"), "sistema.example"); assert.match(await pag.textContent(".inb-rg-previa"), /3 e-mails/, "domínio inclui subdomínios");
    await toque(pag, "Marcar como lida"); await pag.evaluate(() => document.querySelector(".inb-rg-previa").scrollIntoView({ block: "center" })); const y = await pag.evaluate(() => [scrollY, document.querySelector(".inb-gc-lista").scrollTop, document.querySelector(".inb-janela").scrollTop].join()); await toque(pag, "Pasta");
    assert.equal(await pag.evaluate(() => [scrollY, document.querySelector(".inb-gc-lista").scrollTop, document.querySelector(".inb-janela").scrollTop].join()), y, "tocar numa opção não joga a tela para o topo");
    await toque(pag, "Nova pasta"); await pag.fill("#inb-pn-nome", "a/b"); await toque(pag, "Criar", ".inb-pn"); assert.match(await pag.textContent(".inb-pn"), /até 60 caracteres/); await pag.fill("#inb-pn-nome", "Robôs"); await foto(a, "light-pasta-nova"); await toque(pag, "Criar", ".inb-pn");
    await pag.waitForFunction((n) => (document.getElementById("inb-rg-pasta") || {}).value === n, NOVA); assert.deepEqual(await pag.evaluate(() => CH.filter((x) => x.operacao === "criar_pasta")), [{ operacao: "criar_pasta", conta_id: C[0], nome: "Robôs" }]);
    await toque(pag, "Aplicar também nesses 3"); await pag.evaluate(() => document.querySelector(".inb-rg-previa").scrollIntoView({ block: "center" })); await foto(a, "light-form-cheio"); await toque(pag, "Salvar regra");
    await pag.waitForFunction(() => /3 e-mails tratados agora/.test(document.getElementById("inbox-view").textContent));
    const g = await pag.evaluate(() => GRAV); assert.equal(g.length, 1); assert.deepEqual([g[0][0], g[0][1]], ["inbox_regras", "insert"]); const { reaplicar_em, ...resto } = g[0][2]; assert.ok(Date.parse(reaplicar_em) > 0);
    assert.deepEqual(resto, { conta_id: C[0], tipo: "dominio", remetente: "sistema.example", assunto: null, lida: true, estrela: false, categoria: null, destino: "mover", pasta_id: NOVA, avisar: false, ordem: 1 });
    assert.deepEqual(await pag.evaluate(() => CH.filter((x) => x.operacao === "aplicar_regras")), [{ operacao: "aplicar_regras", conta_id: C[0] }, { operacao: "aplicar_regras", conta_id: C[0] }]); assert.match(await pag.textContent(".inb-rg"), /Todos de sistema\.example.*Marca como lida · move para Robôs/); assert.deepEqual(a.erros, []);
  } finally { await a.fechar(); }
});

for (const tema of ["light", "dark"]) test(`tela (${tema}): lista com ordem, pausa, erro e exclusão; a categoria anotada pelo servidor chega às categorias do RAC uma vez só`, { skip: pular }, async () => {
  const t = tabelas(); t.inbox_regras = [REGRA(11, { lida: true, destino: "mover", pasta_id: P("d0"), aplicadas: 147, categoria: "cat-x" }), REGRA(12, { conta_id: null, tipo: "endereco", remetente: "promocoes.da.loja.com.nome.comprido@newsletter.lojaficticia.example", destino: "arquivar", ultimo_erro: "acao_recusada" }), REGRA(13, { tipo: "qualquer", remetente: null, assunto: "nota fiscal eletrônica", estrela: true, ativa: false })];
  const a = await tela(t, { tema }), { pag } = a;
  try {
    const cat = await pag.evaluate(() => { const r = NUCLEO.inbCatNova(PESSOAL.inboxCategorias, "Robôs"); PESSOAL.inboxCategorias = r.salvo; const id = NUCLEO.inbCatDefs(r.salvo).slice(-1)[0].id; __cfg.tabelas.inbox_regras[0].categoria = id; __cfg.tabelas.inbox_regras_feitas = [{ regra_id: __cfg.tabelas.inbox_regras[0].id, chave: __cfg.tabelas.inbox_contas[0].id + "|<m0@x>", categoria: id }]; return id; });
    await pag.evaluate(() => inboxCarregar()); await pag.waitForFunction(() => GRAV.some((g) => g[0] === "inbox_regras_feitas")); assert.ok(await pag.evaluate((c) => NUCLEO.inbCatBase ? true : JSON.stringify(PESSOAL.inboxCategorias).includes("<m0@x>"), cat)); assert.deepEqual(await pag.evaluate(() => [PESSOAL_GRAV, GRAV[0][2]]), [["inboxCategorias"], { categoria: null }]);
    await pag.evaluate(() => inboxCarregar()); await pag.waitForTimeout(100); assert.equal(await pag.evaluate(() => PESSOAL_GRAV.length), 1, "não regrava"); await pag.evaluate(() => { GRAV.length = 0; });
    await pag.evaluate(() => inboxAbrirGerenciar()); assert.match(await pag.textContent(".inb-gc-regras"), /2 regras ligadas e 1 pausada/); await toque(pag, "Ver regras");
    await pag.waitForSelector(".inb-rg"); await foto(a, tema + "-lista"); assert.match(await pag.textContent(".inb-rg"), /147 e-mails tratados/); assert.match(await pag.textContent(".inb-rg:nth-child(2)"), /Última tentativa/);
    await toque(pag, "Descer: Todos de sistema.example"); await pag.waitForFunction(() => /promocoes/.test(document.querySelector(".inb-rg").textContent)); assert.deepEqual(await pag.evaluate(() => GRAV.map((g) => g[2])), [{ ordem: 1 }, { ordem: 2 }]);
    await toque(pag, "Ligar: Qualquer remetente"); await pag.waitForFunction(() => !document.querySelector(".inb-rg--pausada")); assert.deepEqual((await pag.evaluate(() => GRAV)).at(-1)[2], { ativa: true, reaplicar_em: null });
    await toque(pag, "Editar: Todos de sistema.example"); await toque(pag, "Pôr estrela"); await foto(a, tema + "-editar"); await toque(pag, "Salvar regra"); await pag.waitForSelector(".inb-rg"); const u = (await pag.evaluate(() => GRAV)).at(-1); assert.equal(u[1], "update"); assert.ok(!("reaplicar_em" in u[2]), "mudar só a ação não interrompe o que está sendo aplicado"); assert.ok(!("ordem" in u[2]));
    await pag.evaluate(() => { window.FALHAR = true; }); await toque(pag, "Excluir: Qualquer remetente"); await pag.waitForFunction(() => /Não consegui salvar/.test(document.getElementById("inbox-view").textContent)); await pag.evaluate(() => { window.FALHAR = false; });
    await toque(pag, "Excluir: Qualquer remetente"); await pag.waitForFunction(() => document.querySelectorAll(".inb-rg").length === 2); assert.match(await pag.evaluate(() => CONF), /ficam onde estão/); assert.deepEqual(a.erros, []);
  } finally { await a.fechar(); }
});

test("tela: com a lista do Inbox no limite de 1.000, a prévia conta a entrada inteira direto do banco", { skip: pular }, async () => {
  const a = await tela(tabelas()), { pag } = a;
  try {
    await pag.evaluate(() => { INBX.msgs = Array.from({ length: 1000 }, (_, i) => ({ id: "x" + i, pasta_id: "outra", remetente_endereco: "a@b.example" })); inboxAbrirVista("regras"); INBX.rgForm = Object.assign(NUCLEO.inbRegraVazia(null), { tipo: "dominio", remetente: "sistema.example" }); inboxDesenhar(); });
    await pag.waitForFunction(() => /3 e-mails que já estão/.test(document.querySelector(".inb-rg-previa").textContent)); assert.deepEqual(a.erros, []);
  } finally { await a.fechar(); }
});

test("tela: sem a 123 aplicada o Inbox segue normal; 'Criar regra' avisa e nada é gravado", { skip: pular }, async () => {
  const a = await tela(tabelas()), { pag } = a;
  try {
    await pag.evaluate(() => { window.__cfg.falharTabela = ["inbox_regras"]; return inboxCarregar(); }); assert.ok(await pag.evaluate(() => document.querySelectorAll(".inb-linha").length) >= 4);
    await pag.evaluate((id) => { inboxSelAlternar(id); }, "dddddddd-0000-4000-8000-000000000010"); await toque(pag, "Criar regra", ".inb-selbar"); assert.match(await pag.textContent("#inbox-view"), /Não consegui ler as regras/); assert.equal(await pag.evaluate(() => GRAV.length), 0);
  } finally { await a.fechar(); }
});
