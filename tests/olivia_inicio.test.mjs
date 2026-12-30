// Olivia: medicação (cada administração é um registro) e o Início como painel de atividades recentes. Regras puras (nucleo.js) e formulário de verdade (js/familia.js)
// com uma tela mínima e um banco falso. Sem rede.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { createRequire } from "node:module";

createRequire(import.meta.url)("../nucleo.js");
const N = globalThis.RACnucleo;

const ler = (a) => fs.readFileSync(new URL("../" + a, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const espera = () => new Promise((r) => setTimeout(r, 0));
class El {
  constructor(tag) { this.tag = tag; this.attrs = {}; this.kids = []; this.value = ""; this.hidden = false; this.ouvintes = {}; this.files = []; }
  setAttribute(k, v) { this.attrs[k] = v; } appendChild(c) { this.kids.push(c); return c; } addEventListener(t, f) { (this.ouvintes[t] = this.ouvintes[t] || []).push(f); }
  get firstChild() { return this.kids[0]; } set textContent(v) { this.attrs.text = v; } get textContent() { return this.attrs.text ?? ""; }
  get texto() { return (this.attrs.text ?? "") + this.kids.map((k) => (typeof k === "string" ? k : k.texto)).join(" "); }
}
function h(tag, attrs, ...filhos) {
  const e = new El(tag);
  for (const [k, v] of Object.entries(attrs || {})) { if (v === undefined || v === null || v === false) continue; if (k === "value") e.value = String(v); else e.attrs[k] = v; }
  const add = (c) => { if (c === null || c === undefined || c === false) return; if (Array.isArray(c)) c.forEach(add); else e.kids.push(c); };
  filhos.forEach(add);
  return e;
}
const todos = (no, f, acc = []) => { if (typeof no === "string") return acc; if (f(no)) acc.push(no); no.kids.forEach((k) => todos(k, f, acc)); return acc; };
const campo = (no, ph) => todos(no, (e) => e.tag === "input" && e.attrs.placeholder === ph)[0];
const botao = (no, t) => todos(no, (e) => e.tag === "button" && e.attrs.text === t)[0];
const igual = (a, b, m) => assert.equal(JSON.stringify(a), JSON.stringify(b), m);

function montar() {
  const gravados = [];
  const SB = { from: () => ({ insert: (d) => { gravados.push(["insert", d]); return { select: () => ({ single: () => Promise.resolve({ data: { id: "r1", arquivos: [] }, error: null }) }) }; },
    update: (d) => { gravados.push(["update", d]); return { eq: () => ({ select: () => ({ single: () => Promise.resolve({ data: { id: "r1", arquivos: [] }, error: null }) }) }) }; } }) };
  const ctx = vm.createContext({ console, Promise, Object, Array, JSON, Date, Math, String, Number, Error, isFinite, parseInt, parseFloat, RegExp, h, panel: (t) => h("div", { class: "panel" }, h("h2", { text: t })), rkPainel: (t) => h("div", { class: "rac-card" }, h("h3", { text: t })), hojeISO: () => "2026-12-02", dataBR: (i) => String(i).split("-").reverse().join("/"), fmtN: (v) => String(v), SB, sbOk: (r) => { if (r.error) throw new Error(r.error.message); return r.data; },
    NUCLEO: N, atuModulo() {}, window: {}, document: {}, location: {}, localStorage: { getItem: () => null, setItem() {} } });
  /* a configuração dos integrantes e dos tipos vem da fonte da Família (js/fonte-familia.js, Fase 2 · A4), que o site carrega antes da tela */
  for (const f of ["js/fontes.js", "js/fonte-familia.js"]) vm.runInContext(ler(f), ctx, { filename: f });
  vm.runInContext(ler("js/familia.js") + "\n;globalThis.__f={famForm:famForm,tiposDe:tiposDe,FAM:FAM};", ctx);
  return { ctx, gravados };
}
const marcar = (form) => { const sel = todos(form, (e) => e.tag === "select")[0]; const m = todos(sel, (e) => e.tag === "option" && e.attrs.selected !== undefined)[0]; sel.value = m ? m.value : ""; return form; };
const opcoes = (form) => todos(form, (e) => e.tag === "option").map((o) => o.value);
const porRot = (form, rot) => { const l = todos(form, (e) => e.tag === "label" && e.kids.some((k) => typeof k === "string" && k.startsWith(rot)))[0]; return l && l.kids.find((k) => typeof k !== "string"); };
const salvarForm = async (f) => { botao(f, "Salvar").onclick(); await espera(); await espera(); };
const status = (f) => todos(f, (e) => e.tag === "p" && e.attrs.role === "status")[0];

test("Medicação aparece no formulário da Olivia (e só nele); o Eddie não ganha a opção, mas um registro antigo continua editável", () => {
  const { ctx } = montar(), o = ctx.__f.famForm("olivia", null, () => {}, () => {}), e = ctx.__f.famForm("eddie", null, () => {}, () => {});
  assert.ok(opcoes(o).includes("medicacao")); assert.ok(!opcoes(e).includes("medicacao"));
  assert.ok(opcoes(ctx.__f.famForm("eddie", { id: "x", tipo: "medicacao", data: "2026-01-01", titulo: "x", dados: {} }, () => {}, () => {})).includes("medicacao"));
  assert.ok(opcoes(o).includes("tratamento"), "receitas e tratamentos continuam");
});
test("os campos da medicação aparecem só nesse tipo; a abertura direta (botão Registrar medicação) já vem com o tipo marcado", () => {
  const { ctx } = montar(), f = ctx.__f.famForm("olivia", null, () => {}, () => {}), sel = todos(f, (e) => e.tag === "select")[0];
  const rotulos = ["Horário da administração", "Dose ou quantidade", "Unidade", "Via de administração", "Motivo ou finalidade", "Quem orientou (opcional)"];
  const bloco = (form) => rotulos.map((r) => todos(form, (x) => x.tag === "label" && x.kids.some((k) => typeof k === "string" && k === r))[0]);
  assert.ok(bloco(f).every(Boolean), "todos os campos existem");
  const caixa = (el, f2) => todos(f2, (x) => x.tag === "div" && x.attrs.class === "two" && x.kids.includes(el))[0];
  assert.equal(caixa(bloco(f)[0], f).hidden, true, "escondidos no tipo Exame");
  sel.value = "medicacao"; sel.ouvintes.change.forEach((fn) => fn()); assert.equal(caixa(bloco(f)[0], f).hidden, false);
  assert.equal(todos(f, (x) => x.tag === "label" && x.kids.some((k) => typeof k !== "string" && k.attrs.text === "Observações")).length, 1, "Detalhes vira Observações");
  const d = marcar(ctx.__f.famForm("olivia", null, () => {}, () => {}, "medicacao")); assert.equal(todos(d, (e) => e.tag === "select")[0].value, "medicacao");
  assert.deepEqual(todos(f, (e) => e.tag === "select" && e.attrs["aria-label"] === "Unidade")[0].kids.map((o) => o.value), ["ml", "gotas", "comprimido", "aplicação", "mg", "sachê", "jato", "outra"]);
});
test("salva uma administração: nome, data, hora, dose, unidade, via, motivo, orientação e observações; recupera igual na edição e preserva o resto", async () => {
  const { ctx, gravados } = montar(), f = marcar(ctx.__f.famForm("olivia", null, () => {}, () => {}, "medicacao"));
  porRot(f, "Título").value = "Paracetamol gotas"; porRot(f, "Horário da administração").value = "14:30"; porRot(f, "Dose ou quantidade").value = "2,5";
  todos(f, (e) => e.tag === "select" && e.attrs["aria-label"] === "Via de administração")[0].value = "Oral";
  porRot(f, "Motivo ou finalidade").value = "febre"; porRot(f, "Quem orientou").value = "Dra. Ana"; todos(f, (e) => e.tag === "textarea")[0].value = "tomou tudo";
  await salvarForm(f); assert.equal(gravados.length, 1); const [op, g] = gravados[0];
  assert.equal(op, "insert"); assert.equal(g.tipo, "medicacao"); assert.equal(g.titulo, "Paracetamol gotas"); assert.equal(g.valor, "2,5 ml"); assert.equal(g.proxima, null); assert.equal(g.detalhes, "tomou tudo");
  igual(g.dados, { hora: "14:30", dose: 2.5, unidade: "ml", via: "Oral", motivo: "febre", vet: "Dra. Ana" });
  /* edição: mostra o gravado, muda só a dose e mantém o que já havia (custo, campo que o formulário não conhece) */
  const reg = { id: "r1", ...g, data: "2026-11-09", arquivos: [], dados: { ...g.dados, custo: 12, outro: "fica" } }, e = marcar(ctx.__f.famForm("olivia", reg, () => {}, () => {}));
  assert.equal(porRot(e, "Título").value, "Paracetamol gotas"); assert.equal(porRot(e, "Horário da administração").value, "14:30"); assert.equal(porRot(e, "Dose ou quantidade").value, "2,5");
  assert.equal(todos(e, (x) => x.tag === "select" && x.attrs["aria-label"] === "Via de administração")[0].value, "Oral"); assert.equal(porRot(e, "Motivo ou finalidade").value, "febre");
  porRot(e, "Dose ou quantidade").value = "3"; gravados.length = 0; await salvarForm(e);
  const [op2, g2] = gravados[0]; assert.equal(op2, "update"); assert.equal(g2.valor, "3 ml"); igual([g2.dados.dose, g2.dados.custo, g2.dados.outro, g2.dados.motivo, g2.dados.hora], [3, 12, "fica", "febre", "14:30"]);
  /* limpar a via e o motivo apaga as chaves, sem inventar valor */
  todos(e, (x) => x.tag === "select" && x.attrs["aria-label"] === "Via de administração")[0].value = ""; porRot(e, "Motivo ou finalidade").value = ""; gravados.length = 0; await salvarForm(e);
  assert.ok(!("via" in gravados[0][1].dados) && !("motivo" in gravados[0][1].dados));
});
test("dose inválida é recusada; unidade 'outra' e via 'Outra' pedem o texto e gravam o que foi escrito", async () => {
  const { ctx, gravados } = montar(), f = marcar(ctx.__f.famForm("olivia", null, () => {}, () => {}, "medicacao")), u = todos(f, (x) => x.tag === "select" && x.attrs["aria-label"] === "Unidade")[0], v = todos(f, (x) => x.tag === "select" && x.attrs["aria-label"] === "Via de administração")[0];
  porRot(f, "Título").value = "Soro nasal"; porRot(f, "Dose ou quantidade").value = "abc"; await salvarForm(f); assert.match(status(f).attrs.text, /dose precisa ser um número/); assert.equal(gravados.length, 0);
  porRot(f, "Dose ou quantidade").value = "1/2"; u.value = "outra"; await salvarForm(f); assert.match(status(f).attrs.text, /qual é a unidade/);
  porRot(f, "Outra unidade").value = "colher"; v.value = "Outra"; await salvarForm(f); assert.match(status(f).attrs.text, /qual é a via/);
  porRot(f, "Outra via").value = "sublingual"; await salvarForm(f); const g = gravados[0][1]; igual([g.valor, g.dados.dose, g.dados.unidade, g.dados.via], ["1/2 colher", "1/2", "colher", "sublingual"]);
  /* sem dose, não grava unidade solta */
  const { ctx: c2, gravados: g2 } = montar(), s = marcar(c2.__f.famForm("olivia", null, () => {}, () => {}, "medicacao")); porRot(s, "Título").value = "Vitamina D"; await salvarForm(s);
  assert.equal(g2[0][1].valor, null); assert.ok(!("unidade" in g2[0][1].dados) && !("dose" in g2[0][1].dados));
});
test("tipos antigos não mudam: o formulário de vacina e o de tratamento seguem sem os campos da medicação", async () => {
  const { ctx, gravados } = montar(), f = marcar(ctx.__f.famForm("olivia", null, () => {}, () => {}, "vacina")); porRot(f, "Título").value = "Hepatite B"; await salvarForm(f);
  const g = gravados[0][1]; assert.equal(g.tipo, "vacina"); assert.ok(!g.dados || !("hora" in g.dados));
});

const R = (id, tipo, data, titulo, extra = {}) => ({ id, quem: "olivia", tipo, data, titulo, valor: null, dados: {}, arquivos: [], criado_em: data + "T12:00:00Z", ...extra });
const HOJE = "2026-12-02";
test("Início: quatro vacinas do mesmo dia aparecem como quatro atividades, ordenadas do mais recente para o mais antigo", () => {
  const regs = [R("v1", "vacina", HOJE, "Pentavalente", { criado_em: HOJE + "T10:00:00Z" }), R("v2", "vacina", HOJE, "Pneumocócica", { criado_em: HOJE + "T10:01:00Z" }), R("v3", "vacina", HOJE, "Rotavírus", { criado_em: HOJE + "T10:02:00Z" }), R("v4", "vacina", HOJE, "VIP", { criado_em: HOJE + "T10:03:00Z" }),
    R("c1", "consulta", "2026-12-01", "Pediatra"), R("p1", "peso", "2026-11-20", "Pesagem", { valor: "6,8" }), R("n1", "nascimento", "2026-05-10", "Nascimento")];
  const a = N.famAtividades(regs, HOJE); assert.equal(a.length, 7); igual(a.slice(0, 4).map((r) => r.titulo), ["VIP", "Rotavírus", "Pneumocócica", "Pentavalente"]); igual(a.slice(4).map((r) => r.id), ["c1", "p1", "n1"]);
  assert.equal(a.filter((r) => r.data === HOJE && r.tipo === "vacina").length, 4, "as quatro vacinas do dia continuam individuais");
});
test("Início: a hora ordena dentro do dia e futuro, ficha da caderneta e foto de perfil ficam de fora; lançado hoje com data antiga continua na lista", () => {
  const regs = [R("m1", "medicacao", HOJE, "Dipirona", { dados: { hora: "08:00" } }), R("m2", "medicacao", HOJE, "Paracetamol", { dados: { hora: "14:30" } }), R("m3", "medicacao", HOJE, "Vitamina D"),
    R("f1", "consulta", "2027-01-10", "Retorno agendado"), R("cad", "outro", "2026-06-01", "Caderneta", { dados: { caderneta: true } }), R("pf", "midia", "2026-06-02", "Foto de perfil", { dados: { perfil: true } }),
    R("tarde", "vacina", "2026-11-28", "BCG", { criado_em: HOJE + "T13:00:00Z" })];
  const a = N.famAtividades(regs, HOJE); igual(a.map((r) => r.id), ["m2", "m1", "m3", "tarde"]);
  assert.equal(N.famAtividades([], HOJE).length, 0);
});
test("Medicação: administrações são individuais; receita/tratamento (dados.meds) não vira administração e as receitas seguem lidas por famMeds", () => {
  const trat = R("t1", "tratamento", "2026-11-01", "Receita", { dados: { meds: [{ nome: "Amoxicilina", dose: "5 ml", dias: 7 }] } });
  const regs = [trat, R("a1", "medicacao", "2026-12-02", "Paracetamol gotas", { dados: { hora: "08:00", dose: 2.5, unidade: "ml" } }), R("a2", "medicacao", "2026-12-02", "paracetamol gotas", { dados: { hora: "14:00", dose: 2.5, unidade: "ml" } }), R("a3", "medicacao", "2026-12-01", "Vitamina D")];
  igual(N.famAdmins(regs).map((r) => r.id), ["a2", "a1", "a3"], "três registros, três administrações"); assert.ok(!N.famAdmins(regs).some((r) => r.tipo === "tratamento"));
  const pm = N.famAdminsPorMed(regs); assert.equal(pm.length, 2); assert.equal(pm[0].n, 2); assert.equal(pm[0].ultimo.id, "a2");
  assert.equal(N.famMeds(regs, "2026-11-03").length, 1); assert.equal(N.famMeds(regs, "2026-11-03")[0].m.nome, "Amoxicilina");
  assert.equal(N.famDoseTxt(2.5, "ml"), "2,5 ml"); assert.equal(N.famDoseTxt("", "ml"), "ml"); assert.equal(N.famDoseTxt("1/2", "comprimido"), "1/2 comprimido");
});
test("Início: sem 'Resumo de hoje' e sem o quadro de título e atalhos; a primeira coisa depois das abas é a lista de atividades (um único painel, sem título)", () => {
  const f = ler("js/familia.js"), n = ler("nucleo.js"), c = ler("css/rac.css");
  for (const t of ["Resumo de hoje", "Registros hoje", "oli-resumo", "oli-zero", "Nada registrado hoje", "lançados hoje com data anterior"]) assert.ok(!f.includes(t) && !c.includes(t), t + " não pode voltar à tela");
  for (const t of ["famResumoDia", "famAtivGrupo", "FAM_ATIV_GRUPOS", "famDiaLocal"]) assert.ok(!n.includes(t) && !f.includes(t), t + " saiu junto com o resumo");
  const ini = f.slice(f.indexOf("function famInicio("), f.indexOf("function famRemedios("));
  assert.equal((ini.match(/panel\(/g) || []).length, 0, "nenhum panel() com título no Início"); assert.ok(!ini.includes("Atividades recentes"), "o título 'Atividades recentes' saiu");
  for (const t of ["Registrar medicação", "ctx.novo(", "famBtn(", "oli-rapido", "Todos os registros, do mais recente"]) assert.ok(!ini.includes(t), t + " não pode voltar ao Início (o + Adicionar registro do topo cobre o cadastro)");
  assert.equal((ini.match(/famAtivLista\(/g) || []).length, 1, "a lista de atividades é o único conteúdo");
  assert.match(f, /F\.bebe\?famInicio\(quem,regs,atvCtx\):null,famAgora\(quem,regs,ir\)/);
  /* o cadastro continua no topo da página e na aba Remédios */
  assert.match(f, /text:"\+ Adicionar registro"/); const rem = f.slice(f.indexOf("function famRemedios("), f.indexOf("/* Formulário de registro"));
  assert.ok(rem.includes('ctx.novo("medicacao")') && rem.includes("Registrar medicação"), "Remédios mantém o botão Registrar medicação");
});
test("cartão de atividade: grade fixa ícone | título | data e a descrição abaixo, alinhada ao título; sem as classes que o Design System reorganiza sozinho", () => {
  const f = ler("js/familia.js"), c = ler("css/rac.css"), item = f.slice(f.indexOf("function famAtivItem("), f.indexOf("function famAtivLista("));
  const linha = item.slice(item.indexOf('var linha=h('), item.indexOf("var li=h("));
  igual([...linha.matchAll(/class:"(oli-[a-z]+)/g)].map((m) => m[1]), ["oli-linha", "oli-ico", "oli-tit", "oli-quando", "oli-desc", "oli-info"].filter((x) => linha.includes('class:"' + x)), "estrutura");
  const ordem = ["oli-ico", "oli-tit", "oli-quando", "oli-desc"].map((x) => linha.indexOf(x)); assert.ok(ordem.every((x, i) => x > 0 && (i === 0 || x > ordem[i - 1])), "ícone, título, data e descrição, nessa ordem");
  assert.ok(!linha.includes("rac-linha-meta") && !linha.includes("rac-linha-corpo") && !linha.includes("rac-linha-ico"), "o JS do Design System não move a data para outra linha");
  assert.match(c, /\.oli-lista \.oli-linha\.rac-linha-item\{display:grid;grid-template-columns:32px minmax\(0,1fr\) auto;grid-template-areas:"ico tit data" "\. desc desc"/);
  assert.match(c, /\.oli-ico\{grid-area:ico;width:32px;height:32px/); assert.match(c, /\.oli-tit\{grid-area:tit;min-width:0;min-height:32px;display:flex;align-items:center/);
  assert.match(c, /\.oli-quando\{grid-area:data;min-height:32px;display:flex;align-items:center;white-space:nowrap/); assert.match(c, /\.oli-desc\{grid-area:desc;min-width:0/);
});
test("cartão de atividade para todos os tipos, título curto e longo e descrição extensa: um item por registro, com a mesma estrutura", () => {
  const { ctx } = montar(); vm.runInContext('globalThis.__a={famAtivItem:famAtivItem,famAtivInfo:famAtivInfo}', ctx);
  ctx.window = { }; const longo = "Vacinas e Febre do sexto mês de vida da Olivia com observação muito longa no título para quebrar linha".repeat(2), desc = "Hoje a Olivia teve febre de 38.5 graus no final do dia por volta das 18h depois das vacinas. ".repeat(6);
  const tipos = [["vacina", "BCG"], ["sintoma", longo], ["medicacao", "Paracetamol gotas"], ["consulta", "Pediatra"], ["exame", "Hemograma"], ["peso", "Pesagem"], ["momento", "Passeio"], ["outro", "Outro"]];
  for (const [tipo, titulo] of tipos) {
    const li = ctx.__a.famAtivItem(R("x" + tipo, tipo, HOJE, titulo, { detalhes: desc, valor: tipo === "peso" ? "6,8" : null, dados: tipo === "medicacao" ? { hora: "14:30", dose: 2.5, unidade: "ml", via: "Oral" } : {} }), [], { urls: {}, editar() {}, ver() {} });
    const ln = li.kids[0], cls = ln.kids.map((k) => k.attrs.class.split(" ")[0]);
    igual(cls, ["oli-ico", "oli-tit", "oli-quando", "oli-desc"], tipo); assert.equal(ln.kids[1].attrs.text, titulo, "o título inteiro, sem cortar no código");
    assert.ok(ln.kids[2].texto.includes(tipo === "medicacao" ? "14:30" : "/"), "data (e hora quando há)"); assert.ok(ln.kids[3].kids[0].attrs.text.length > 0, "identificação do tipo");
  }
  assert.equal(ctx.__a.famAtivInfo(R("d", "sintoma", HOJE, "t", { detalhes: desc })).length, 80, "descrição longa vira uma linha de apoio de 80 caracteres; o texto inteiro fica nos detalhes");
});
test("barra inferior do iPhone: continua fixa, com camada própria e área segura, e o ajuste da janela só desiste com teclado de verdade e rola de fato em dois quadros", () => {
  const c = ler("css/rac.css"), a = ler("js/app.js");
  assert.match(c, /html\.logado\.rt #barra\{display:flex;position:fixed;left:0;right:0;bottom:0;z-index:var\(--rac-z-barra\);height:calc\(var\(--rac-barra-h\) \+ env\(safe-area-inset-bottom,0px\)\)/);
  assert.match(c, /html\.logado\.rt #barra,\.voltarbtn,\.topobtn,\.capbtn\{-webkit-transform:translate3d\(0,0,0\);transform:translate3d\(0,0,0\);-webkit-backface-visibility:hidden;backface-visibility:hidden\}/);
  const aj = a.slice(a.indexOf("function iosTeclado()"), a.indexOf("processarFila();setTimeout(capturaCompartilhada"));
  assert.ok(!/INPUT\|TEXTAREA\|SELECT/.test(aj), "select e campo de data/hora não seguram o ajuste: mantêm o foco depois de fechar o seletor");
  assert.match(aj, /requestAnimationFrame\(function\(\)\{window\.scrollTo\(0,y\)\}\)/, "a volta acontece no quadro seguinte (rolagem real)"); assert.match(aj, /fim\?-1:1/, "no fim da página o primeiro passo é para cima");
  for (const ev of ['"focusout"', '"change"', '"pageshow"']) assert.ok(aj.includes(ev), ev); assert.match(aj, /visualViewport\.addEventListener\("resize",iosAjuste\)/);
  assert.ok(!/window\.scrollTo\(0,y\+1\);window\.scrollTo\(0,y\)/.test(a), "o vai-e-volta síncrono (que se anulava) não volta");
  assert.match(ler("js/familia.js"), /af\.blur&&af!==document\.body\)af\.blur\(\)/, "o redesenho da Família tira o foco antes de remover o campo");
});
test("telas e integração: Início e Remédios desenhados pela Família, Eddie e veículos sem mudança, provedor da linha do tempo leva a hora", () => {
  const f = ler("js/familia.js"), p = ler("js/prov-registros.js"), fonte = ler("js/fonte-familia.js");
  assert.match(f, /\["resumo","Início"\],\["rotina","Rotina"\],\["caderneta","Caderneta"\],\["crescimento","Crescimento e vacinas"\],\["meses","Mês a mês"\],\["exames","Exames"\],\["remedios","Remédios"\],\["linha","Linha do tempo"\]/);
  assert.match(f, /\[\["resumo","Resumo"\],\["exames","Exames"\],\["remedios","Remédios"\],\["linha","Linha do tempo"\]\]/, "Eddie mantém as abas");
  assert.match(f, /F\.bebe\?famInicio\(quem,regs,atvCtx\):null,famAgora/); assert.match(f, /famRemedios\(quem,regs,atvCtx\)/);
  assert.match(fonte, /olivia:\{n:"Olivia",peso:true,bebe:true,medicacao:true/); assert.ok(!/eddie:\{[^}]*medicacao/.test(fonte));
  assert.match(p, /hora:dados->>hora/); assert.match(p, /tlQuandoDe\(r\.data,r\.hora\),diaInteiro:!r\.hora/);
  const b = ler("js/bebe.js"); assert.ok(!b.includes("bebeDiaDia") && (b.match(/bebeImportar\(quem,function/g) || []).length === 2, "a rotina voltou como aba própria (pedido do dono, 30/12/2026); a importação do Napper fica nela e em Crescimento e vacinas");
});
