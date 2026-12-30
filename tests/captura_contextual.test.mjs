// Central de Ações do botão + (Captura contextual, 21/12/2026; docs/captura-acoes.md). Substitui o Lote 3 (campo acoes nas rotas) e a folha fixa da Fernanda.
// O catálogo mora em js/acoes.js (cada módulo declara as suas ações); a escolha é pura (NUCLEO.acEscolher); js/app.js só desenha e executa; os módulos leem o pedido (capTomar) e avisam o registro aberto (capContexto).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const ler = (a) => fs.readFileSync(new URL("../" + a, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const app = ler("js/app.js"), rotasSrc = ler("js/rotas.js"), acoesSrc = ler("js/acoes.js");
const js = (x) => JSON.parse(JSON.stringify(x));   // os objetos do vm têm outro protótipo
function carregar() {
  const ctx = { console, Object, Array, JSON, String, Math, Date, encodeURIComponent, document: { getElementById: () => null, body: null } };
  ctx.window = ctx; ctx.globalThis = ctx; vm.createContext(ctx);
  vm.runInContext(ler("nucleo.js"), ctx, { filename: "nucleo.js" });
  vm.runInContext(rotasSrc, ctx, { filename: "js/rotas.js" });
  vm.runInContext(acoesSrc, ctx, { filename: "js/acoes.js" });
  return ctx;
}
const R = carregar(), N = R.RACnucleo, CAT = R.RAC_ACOES, MODS = R.RAC_ACOES_MODS;
/* os formulários rápidos que a folha tem (js/app.js, form()) */
const formFn = app.slice(app.indexOf("    function form(tipo,pf){"), app.indexOf("    if(inicial)form(inicial,pre);else menu()}"));
const FORMS = [...new Set([...formFn.matchAll(/tipo==="([a-z]+)"/g)].map((m) => m[1]))];
const ROTAS_DONO = js(R.RAC_ROTAS.filter((r) => !r.casa).map((r) => r.id));
function escolher(tela, o = {}) { return js(N.acEscolher(CAT, { tela, dono: o.dono !== false, ctx: o.ctx || null, rotasCasa: R.DA_CASA, pausados: o.pausados || [], uso: o.uso || {}, mods: MODS })); }
const ids = (l) => l.map((x) => x.id);

test("catálogo: válido (ids únicos, páginas e formulários que existem, casa só em página da casa, {alvo} só com registro)", () => {
  assert.ok(FORMS.length >= 6, "achou os formulários da folha: " + FORMS);
  assert.deepEqual(FORMS.sort(), ["compra", "gasto", "km", "lembrete", "link", "peso", "tarefa"], "os formulários rápidos de sempre (a 'ideia' saiu: o Novo projeto de Conexões é o fluxo completo)");
  const erros = N.acValidar(CAT, { rotas: js(R.tabs), rotasCasa: js(R.DA_CASA), forms: FORMS });
  assert.deepEqual(js(erros), []);
  assert.ok(CAT.length >= 40, "o catálogo cobre os módulos: " + CAT.length);
  for (const m of MODS) assert.ok(CAT.some((a) => a.mod === m.mod), "módulo sem ação: " + m.mod);
  /* a validação reprova o que quebra: id repetido, rota inexistente, casa em página do dono, clique fora de registro aberto */
  const ruim = [{ id: "x", mod: "m", rot: "X", rota: "nada", ir: "#nada" }, { id: "x", mod: "m", rot: "Y", rota: "minhas-financas", casa: true, ir: "form:compra" }, { id: "z", mod: "m", rot: "Z", rota: "inbox", ir: "clique:#a" }, { id: "w", mod: "m", rot: "W", rota: "agenda", ir: "form:voar" }];
  const e = js(N.acValidar(ruim, { rotas: js(R.tabs), rotasCasa: js(R.DA_CASA), forms: FORMS })).join(" | ");
  for (const t of ["rota nada não existe", "id repetido", "casa em página que não é da casa", "clique só em ação de registro aberto", "formulário voar não existe"]) assert.match(e, new RegExp(t));
});

test("as rotas não guardam mais ações (uma fonte só: js/acoes.js)", () => {
  assert.ok(!/\bacoes:\[/.test(rotasSrc) && !/CAP_COMPRA|CAP_NOTA/.test(rotasSrc), "sem campo acoes nem CAP_* em js/rotas.js");
  assert.ok(!/function capOpcoes|function capAcoes/.test(app), "a lista fixa da folha e a lista por rota saíram de js/app.js");
  const idx = ler("index.html"), sw = ler("sw.js");
  assert.ok(idx.indexOf('src="js/rotas.js"') < idx.indexOf('src="js/acoes.js"') && idx.indexOf('src="js/acoes.js"') < idx.indexOf('src="js/app.js"'), "acoes.js carrega entre rotas.js e app.js");
  assert.match(sw, /"\.\/js\/acoes\.js"/, "acoes.js no cache do app (funciona sem internet)");
});

test("cada tela do dono mostra as próprias ações em destaque (até 4) e o resto em 'Mais nesta tela'", () => {
  const esperado = {
    mercado: ["nota-fiscal", "pedido-importar"], compras: ["pedido-importar", "pedido-manual"], fiscal: ["pedido-importar", "delivery-novo"], alimentacao: ["delivery-novo"], radar: ["radar-produto"],
    lista: ["lista-item", "lista-tarefa"], workspace: ["lista-item", "lista-tarefa"], agenda: ["lembrete"], veiculos: ["veic-abastecer", "veic-km", "veic-manutencao"],
    documentos: ["doc-novo", "doc-garantia"], remedios: ["remedio-novo"], memorias: ["mem-fotos", "mem-momento"], "minhas-financas": ["mfi-lancamento", "mfi-importar"], financas: ["fnc-conta"],
    inbox: ["inb-nova"], saude: ["saude-diario"], biblioteca: ["bbl-link", "bbl-nota"], conexoes: ["projeto-novo", "link-guardar"], carreira: ["vaga-fora"], mba: ["mba-avaliacao"],
    mapa: ["mapa-lugar"], rede: ["rede-contato"], conhecimento: ["kc-novo", "kc-erro"], aniversarios: ["aniversario"] };
  for (const [tela, d] of Object.entries(esperado)) {
    const e = escolher(tela); assert.equal(e.global, false, tela + " tem ações próprias"); assert.deepEqual(ids(e.destaque), d, tela);
    assert.ok(e.destaque.length <= N.AC_MAX_TELA, tela + ": no máximo " + N.AC_MAX_TELA + " em destaque");
  }
  assert.deepEqual(ids(escolher("mercado").mais), ["lista-item", "nota-arquivo", "pedido-manual", "delivery-novo", "radar-produto"], "o resto da Central de Compras fica em 'Mais nesta tela'");
  assert.deepEqual(ids(escolher("olivia").destaque), ["fam-peso"], "Olivia sem registro aberto: as ações 'de quem' só aparecem com a pessoa da tela");
});

test("captura global (Hoje e telas sem ação): as 6 mais úteis, reordenadas pelo uso neste aparelho, sem página pausada; o catálogo inteiro em 'Todas as ações'", () => {
  for (const tela of ["rachoje", "timeline", "caixa", "esportes", "newsletter", "", "sistema"]) {
    const e = escolher(tela); assert.equal(e.global, true, tela);
    assert.deepEqual(ids(e.destaque), ["nota-fiscal", "lista-item", "lembrete", "veic-abastecer", "mfi-lancamento", "inb-nova"], tela + ": a ordem declarada sem uso");
  }
  const usado = escolher("rachoje", { uso: { "inb-nova": 5, "veic-abastecer": 2 } });
  assert.deepEqual(ids(usado.destaque).slice(0, 3), ["inb-nova", "veic-abastecer", "nota-fiscal"], "o mais usado sobe; empate segue a ordem declarada");
  const paus = escolher("rachoje", { pausados: ["inbox"] });
  assert.ok(!ids(paus.destaque).includes("inb-nova"), "página pausada sai do destaque global");
  assert.ok(!paus.grupos.some((g) => g.mod === "inbox"), "e de 'Todas as ações'");
  assert.deepEqual(ids(escolher("inbox", { pausados: ["inbox"] }).destaque), ["inb-nova"], "mas na própria página (aberta pelo endereço) as ações dela continuam");
  const todas = escolher("rachoje").grupos; assert.ok(todas.length >= 10, "Todas as ações por módulo");
  assert.ok(todas.every((g) => g.acoes.every((a) => !CAT.find((c) => c.id === a.id).soCtx)), "Todas as ações não traz ação de registro aberto");
  /* o uso guardado é limitado e ignora lixo */
  const u = js(N.acUsar({ a: 3, b: "x", c: -1 }, "a")); assert.deepEqual(u, { a: 4 });
  let big = {}; for (let i = 0; i < 120; i++) big = js(N.acUsar(big, "id" + i)); assert.ok(Object.keys(big).length <= 80 && big.id119 === 1);
});

test("registro aberto: o veículo, a pessoa, o pedido, o momento e a mensagem viram destino; sem registro não há destino escondido", () => {
  const civic = escolher("veiculos", { ctx: { tipo: "veiculo", id: "civic", nome: "Civic" } });
  assert.equal(civic.destaque[0].rot, "Abastecimento · Civic"); assert.equal(civic.destaque[0].ir, "pedir:#veiculos/civic:abastecer");
  assert.equal(civic.mais.find((a) => a.id === "veic-gasto").quem, "civic", "o gasto já vem com o veículo escolhido no formulário");
  const sem = escolher("veiculos"); assert.equal(sem.destaque[0].rot, "Abastecimento"); assert.equal(sem.destaque[0].ir, "pedir:#veiculos:abastecer", "sem veículo: a página abre no último usado, como sempre");
  const olivia = escolher("olivia", { ctx: { tipo: "pessoa", id: "olivia", nome: "Olivia" } });
  assert.deepEqual(ids(olivia.destaque), ["fam-peso", "fam-consulta"]); assert.equal(olivia.destaque[1].ir, "pedir:#olivia:tipo=consulta"); assert.equal(olivia.destaque[0].quem, "olivia");
  assert.ok(ids(olivia.mais).includes("fam-medicacao") && !ids(escolher("eddie", { ctx: { tipo: "pessoa", id: "eddie", nome: "Eddie" } }).mais).includes("fam-medicacao"), "medicação é só da Olivia");
  const ped = escolher("compras", { ctx: { tipo: "pedido-online", id: "p1", nome: "Amazon 123" } });
  assert.equal(ped.destaque[0].id, "pedido-anexar", "a ação do registro aberto vem primeiro"); assert.equal(ped.destaque[0].rot, "Anexar documento · Amazon 123");
  assert.equal(escolher("alimentacao", { ctx: { tipo: "delivery", id: "d-9", nome: "Pizzaria" } }).destaque[0].ir, "#alimentacao/editar/d-9");
  assert.equal(escolher("memorias", { ctx: { tipo: "momento", id: "m1", nome: "Praia" } }).destaque[0].rot, "Fotos em · Praia");
  const msg = escolher("inbox", { ctx: { tipo: "mensagem", id: "u1", nome: "Boleto de dezembro" } });
  assert.deepEqual(ids(msg.destaque), ["inb-responder", "inb-caixa", "inb-nova"]);
  /* contexto de outro tipo, ou sem id, não vale */
  assert.ok(!ids(escolher("compras", { ctx: { tipo: "mensagem", id: "u1" } }).destaque).includes("pedido-anexar"));
  assert.ok(!ids(escolher("compras", { ctx: { tipo: "pedido-online", id: "" } }).destaque).includes("pedido-anexar"));
  assert.equal(N.acRotulo({ rot: "A", rotCtx: "A · {nome}", ctx: "t" }, { tipo: "t", id: "1", nome: "x".repeat(60) }).length <= 40, true, "nome longo é encurtado (sem rolagem lateral)");
});

test("Fernanda (papel casa): só ações da casa; nunca finanças, Inbox, Agenda, Caixa ou Biblioteca", () => {
  const casa = (tela, ctx) => escolher(tela, { dono: false, ctx });
  for (const a of CAT.filter((x) => x.casa)) assert.ok(R.DA_CASA.includes(a.rota), a.id + " é de página da casa");
  for (const tela of [...R.DA_CASA, "rachoje", ""]) {
    const e = casa(tela), todas = [...e.destaque, ...e.mais, ...e.grupos.flatMap((g) => g.acoes)];
    for (const a of todas) { const c = CAT.find((x) => x.id === a.id); assert.ok(c.casa, `${tela}: ${a.id} não é da casa`); assert.ok(!/^(minhas-financas|financas|inbox|agenda|biblioteca|caixa|saude)$/.test(c.rota), `${tela}: ${a.id}`); }
  }
  assert.deepEqual(ids(casa("mercado").destaque), ["nota-fiscal", "pedido-importar"], "Compras: nota fiscal em destaque, como para o dono");
  assert.deepEqual(ids(casa("rachoje").destaque), ["nota-fiscal", "lista-item", "veic-abastecer"], "a captura global dela: sem lembrete, sem lançamento, sem e-mail");
  assert.equal(casa("veiculos", { tipo: "veiculo", id: "moto", nome: "Moto" }).destaque[0].rot, "Abastecimento · Moto");
});

test("execução: cada pedido tem quem o leia, cada foco e cada clique acham o elemento no módulo", () => {
  const mods = js(R.ROTA_MODS);
  const fonte = (rota) => (mods[rota] || []).map((m) => ler("js/" + m + ".js")).join("\n") + (rota === "aniversarios" ? ler("index.html") : "");
  for (const a of CAT) {
    const ir = js(N.acIr(a.ir));
    assert.notEqual(ir.tipo, "invalido", a.id);
    if (ir.tipo === "pedir") {
      const rota = ir.rota.charAt(0) === "{" ? "olivia" : ir.rota, src = fonte(ir.rota === "veiculos" || rota === "olivia" || ir.rota === "documentos" ? "olivia" : rota);
      assert.match(src, /capTomar\(/, `${a.id}: a página ${rota} lê o pedido`);
      const acao = ir.acao.startsWith("tipo=") ? "tipo=" : ir.acao; assert.ok(src.includes('"' + acao) || src.includes(acao + '"') || src.includes("^tipo="), `${a.id}: ${rota} trata "${ir.acao}"`);
    }
  }
  assert.match(ler("js/familia.js"), /capTomar\(rotaCap\)[\s\S]{0,400}capContexto\(F\.docs\?null:ehVeic\(quem\)\?"veiculo":"pessoa",quem,F\.n,rotaCap\)/, "Família e Veículos: o registro da tela é o destino");
  assert.match(ler("js/familia.js"), /ped==="abastecer"&&abf\)abrirAb\(null\);else if\(ped==="km"&&akm\)akm\.onclick\(\);else if\(ped==="novo"\)abrirForm\(null\);else if\(\/\^tipo=\[a-z\]\+\$\/\.test\(ped\)\)abrirForm\(null,ped\.slice\(5\)\)/);
  assert.match(ler("js/remedios.js"), /capTomar\("remedios"\):null\)==="novo"/); assert.match(ler("js/biblioteca.js"), /capTomar\("biblioteca"\)/); assert.match(ler("js/financas.js"), /capTomar\("financas"\):null\)==="conta"/);
  assert.match(ler("js/minhas-financas.js"), /MFI\.pedido=\(typeof capTomar==="function"\?capTomar\("minhas-financas"\)/); assert.match(ler("js/minhas-financas.js"), /mfiAuto\(\);mfiPedido\(\)/, "o lançamento abre quando os dados chegam");
  assert.match(ler("js/mapa.js"), /MAPA\.pedido=\(typeof capTomar==="function"\?capTomar\("mapa"\):null\)==="lugar"/); assert.match(ler("js/inbox.js"), /if\(ped==="nova"\)inboxCompor\("novo"\)/, "Nova mensagem espera as contas (antes não fazia nada com o Inbox fechado)");
  /* foco: o formulário que já fica na página */
  assert.match(ler("index.html"), /id="f-nome"/); assert.match(ler("js/saude-hub.js"), /class:"rac-pilha sh-diario"/); assert.match(ler("js/mba.js"), /h\("details",\{class:"famvals"\}/); assert.match(ler("js/rede.js"), /f=h\("div",\{class:"wform"\}\)/);
  /* clique: o botão do próprio módulo, no registro aberto, e o módulo avisa esse registro */
  assert.match(ler("js/compras.js"), /class:"rac-btn rac-btn--sec ccadd"/); assert.match(ler("js/compras.js"), /capContexto\("pedido-online",c\.id/); assert.match(ler("js/compras.js"), /function draw\(\)\{[^\n]*capContexto\(null,null,null,"compras"\)/);
  assert.match(ler("js/memorias.js"), /"data-acao":"fotos-aqui"/); assert.match(ler("js/memorias.js"), /capContexto\("momento",mo\.id/);
  assert.match(ler("js/inbox.js"), /\["responder","Responder","responder"\]/); assert.match(ler("js/inbox.js"), /"data-acao":"guardar_caixa"/); assert.match(ler("js/inbox.js"), /capContexto\(m&&!ehRascunho&&!INBX\.demo\?"mensagem":null/);
  assert.match(ler("js/alimentacao.js"), /capContexto\("delivery",p\.id/);
});

/* o trecho de app.js entre os marcadores roda num ambiente falso: o botão +, o papel e a tela aberta (data-sec) */
const trecho = app.slice(app.indexOf("/* [cap-ctx:ini] */"), app.indexOf("/* [cap-ctx:fim] */"));
function ambiente(papel, sec) {
  const cls = new Set(), b = { attrs: {}, classList: { toggle: (c, on) => { on ? cls.add(c) : cls.delete(c); }, contains: (c) => cls.has(c) }, setAttribute(k, v) { this.attrs[k] = v; }, title: "" };
  const doc = { sec, documentElement: { getAttribute: () => doc.sec } };
  const ctx = { NUCLEO: N, RAC_ACOES: CAT, RAC_ACOES_MODS: MODS, DA_CASA: R.DA_CASA, ROTAS: R.ROTAS, isOwner: () => papel === "dono", modPausados: () => [], $: (s) => (s === ".capbtn" ? b : null), document: doc, localStorage: { getItem: () => null }, JSON };
  vm.createContext(ctx); vm.runInContext(trecho, ctx, { filename: "js/app.js (central de ações)" }); return { ctx, b, doc };
}
test("o botão +: existe em toda tela, para os dois papéis; o nome diz se há ações da tela; o registro aberto vale só na página que o avisou", () => {
  assert.ok(trecho.length > 100, "os marcadores existem em app.js");
  for (const papel of ["dono", "casa"]) for (const sec of ["mercado", "veiculos", "saude", "rachoje", ""]) {
    const a = ambiente(papel, sec); a.ctx.capAtualizar(); assert.ok(!a.b.classList.contains("capoculto"), papel + " em " + sec);
  }
  const m = ambiente("dono", "mercado"); m.ctx.capAtualizar(); assert.equal(m.b.attrs["aria-label"], "Capturar ou adicionar nesta tela"); assert.match(m.b.title, /fotografar nota/i);
  const h = ambiente("dono", "rachoje"); h.ctx.capAtualizar(); assert.equal(h.b.attrs["aria-label"], "Capturar");
  const v = ambiente("casa", "veiculos"); v.ctx.capContexto("veiculo", "civic", "Civic", "veiculos"); assert.equal(v.ctx.capCtxAtual().id, "civic");
  v.ctx.capContexto("veiculo", "moto", "Moto", "olivia"); assert.equal(v.ctx.capCtxAtual().id, "civic", "um desenho atrasado de outra página não troca o destino");
  v.doc.sec = "mercado"; assert.equal(v.ctx.capCtxAtual(), null, "trocou de página: o registro anterior não vale");
  assert.match(app, /if\(!ROTA_REFRESH\)CAP_CTX=null;/, "route() apaga o registro aberto ao trocar de página (a atualização automática não)");
  assert.match(app, /new MutationObserver\(capAtualizar\)/); assert.match(app, /cb\.onclick=function\(\)\{capClicar\(\)\}/);
});

test("a folha: ações primeiro, depois a Captura universal (só o dono) e 'Todas as ações' recolhida; executa sem lógica própria", () => {
  const f = app.slice(app.indexOf("  function abrirCaptura(inicial,pre){"), app.indexOf("  var FAM_NOMES="));
  const iD = f.indexOf("grade(esc.destaque)"), iU = f.indexOf("capCompositor(uni"), iT = f.indexOf("Todas as ações");
  assert.ok(iD > 0 && iU > iD && iT > iU, "ordem: destaque → captura universal → todas");
  assert.match(f, /if\(dono\)\{corpo\.appendChild\(h\("p",\{class:"cap-sep",text:"Anotar, fotografar ou anexar para Capturas"\}\)\)/, "a Captura universal (Capturas) é só do dono");
  assert.match(f, /box=h\("div",\{class:"cap-grupos",hidden:""\}\)/, "Todas as ações começa recolhida");
  assert.match(f, /if\(ir\.tipo==="form"\)\{form\(ir\.form,it\.quem\?\{quem:it\.quem\}:null\);return\}/);
  assert.match(f, /if\(ir\.tipo==="clique"\)\{capClique\(ir\.sel\);return\}/); assert.match(f, /if\(ir\.tipo==="pedir"\)\{capPedir\(ir\.hash,ir\.rota,ir\.acao\);return\}/);
  assert.match(f, /if\(pf\.quem&&l\.some\(function\(x\)\{return x\[0\]===pf\.quem\}\)\)sel\.value=pf\.quem/, "o registro aberto já vem escolhido no formulário rápido");
  assert.match(app, /function capTomar\(rota,tudo\)\{var p=CAP_PEDIDO;if\(!p\|\|p\.rota!==rota\)return null;CAP_PEDIDO=null;if\(Date\.now\(\)-p\.t>=30000\)return null;/, "pedido de uso único, vence em 30 s");
  assert.match(app, /if\(!el\|\|el\.disabled\|\|el\.getAttribute\("aria-disabled"\)==="true"\)\{atuAviso\(/, "botão indisponível: avisa em vez de fingir que fez");
});

test("Caixa de entrada → Central Fiscal leva o arquivo junto; Delivery, Família e Remédios guardam rascunho antes da câmera", () => {
  const cx = ler("js/captura.js"), fx = ler("js/fiscal.js");
  assert.match(cx, /if\(plano\.fiscal\)\{cxParaFiscal\(it,plano\.fiscal\.rota\);return\}/);
  assert.match(cx, /capArqGet\(a\.path\)[\s\S]*storage\.from\("captura"\)\.download\(a\.path\)[\s\S]*capPedir\(rota,"fiscal","arquivos",\{arquivos:fs\}\)/);
  assert.match(fx, /daCaixa=\(typeof capTomar==="function"\?capTomar\("fiscal",true\)/); assert.match(fx, /function arquivos\(\)\{var a=caixa\.slice\(\);/);
  assert.match(fx, /caixa\.every\(function\(f\)\{return fxExtTipo\(f\)==="xml"\}\)\)ler\(\);\s*else st\.textContent/, "foto e PDF esperam o toque em Ler (a IA usa o orçamento da casa)");
  assert.match(ler("js/familia.js"), /RACrascunho\.ligar\("fam:novo:"\+quem/); assert.match(ler("js/familia.js"), /then\(function\(\)\{if\(rasc\)rasc\.limpar\(\);pronto\(\)\}\)/);
  assert.match(ler("js/remedios.js"), /RACrascunho\.ligar\("rmd:novo"/); assert.match(ler("js/remedios.js"), /if\(!m\.id&&RMD\.rasc\)\{RMD\.rasc\.limpar\(\)/);
  assert.match(ler("js/alimentacao.js"), /RACrascunho\.ligar\("ali:novo"/); assert.match(ler("js/alimentacao.js"), /extra:function\(\)\{var l=coletar\(\)\.itens/);
  assert.match(ler("mercado.js"), /href: "#fiscal", text: "Registrar compra \(adicionar nota\)"/, "o atalho 'Registrar compra' leva à Central Fiscal, não à importação de planilha");
});
