// Registro de rotas e do menu (Fase 2 · A3, docs/planejamento/02-auditoria-arquitetural.md, seção 9). As páginas, o menu lateral, quem vê cada
// página (dono e casa) e os módulos de cada rota saem de uma tabela só (js/rotas.js). Este teste compara com a cópia de ANTES
// (tests/fixtures/fase2/, tirada da main 95940e4): o mesmo menu (HTML igual), as mesmas listas e o mesmo comportamento do route() —
// o código antigo e o novo rodam lado a lado no mesmo ambiente falso, para todas as páginas e subpáginas, como dono e como casa.
import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { lerArq, registro } from "./_rotas.mjs";

const R = registro(), ANTES_JS = lerArq("tests/fixtures/fase2/rotas-antes.js"), ANTES_MENU = lerArq("tests/fixtures/fase2/menu-antes.html");
const app = lerArq("js/app.js"), html = lerArq("index.html");
const antes = (() => { const c = {}; vm.createContext(c); vm.runInContext(ANTES_JS.replace(/function route\(\)\{[\s\S]*$/, ""), c); return JSON.parse(JSON.stringify({ tabs: c.tabs, DA_CASA: c.DA_CASA, ROTA_MODS: c.ROTA_MODS })); })();
const ordenado = (l) => [...l].sort();
/* Fase 3 · DS-1: a rota nova "componentes" (só do dono, sem item no menu) e, desde o RAC Inbox I1, o "inbox" e, com o RAC Knowledge, o "conhecimento" (só do dono, com item no menu); o resto tem de ser igual */
const NOVAS = ["ajustes", "componentes", "inbox", "conhecimento", "monitor", "workspace", "timeline", "caixa", "biblioteca", "sinais", "mapa", "memorias", "financas", "remedios", "minhas-financas", "radar", "pergunte", "viagens", "assinaturas"], semNovas = (l) => l.filter((x) => !NOVAS.includes(x));

test("as mesmas páginas, a mesma lista da casa e os mesmos módulos por rota (antes × depois)", () => {
  assert.equal(R.tabs.length, 49);   // + assinaturas (30/12/2026: só do dono, com item no menu); + viagens (27/12/2026: dono e casa, com item no menu); + pergunte (Pergunte ao RAC, Lote 8 da auditoria, 20/12/2026: só do dono, sem item no menu, aberta pela paleta);+ ajustes (Central de Notificações, 17/12/2026: só do dono, com item no menu); + radar (Radar de Preços, Entrega 1, 14/12/2026: dono e casa, com item no menu logo depois de Compras); + minhas-financas (Minhas Finanças, 13/12/2026: só do dono, com item no menu, independente do Financeiro antigo); + remedios (Remédios em casa, 12/12/2026: dono e casa, a Fernanda vê e cadastra, com item no menu); + financas (Finanças, 12/12/2026: só do dono, com item no menu); + memorias (RAC Memórias, 02/12/2026: dono e casa, com item no menu); + mapa (Lote 6 do novo RAC, 28/11/2026: só do dono, com item no menu); + sinais (Lote 5 do novo RAC, 28/11/2026); + caixa e biblioteca (Lote 4 do novo RAC, 28/11/2026); + timeline (Lote 3 do novo RAC, 27/11/2026)
     // + workspace (Lote 1 do novo RAC, 27/11/2026: só do dono, com item no menu) assert.deepEqual(ordenado(semNovas(R.tabs)), ordenado(antes.tabs), "todas as rotas de antes, só a página de componentes a mais");
  assert.ok(R.tabs.includes("componentes") && !R.DA_CASA.includes("componentes"), "a página de componentes existe e a casa não a vê");
  assert.ok(R.tabs.includes("inbox") && !R.DA_CASA.includes("inbox"), "o Inbox existe e a Fernanda (casa) não o vê"); assert.deepEqual(R.ROTA_MODS.inbox, ["inbox"]);
  assert.ok(R.tabs.includes("conhecimento") && !R.DA_CASA.includes("conhecimento"), "o RAC Knowledge existe e a Fernanda (casa) não o vê"); assert.deepEqual(R.ROTA_MODS.conhecimento, ["conhecimento"]);
  assert.deepEqual(ordenado(R.DA_CASA.filter((x) => x !== "memorias" && x !== "remedios" && x !== "radar" && x !== "viagens")), ordenado(antes.DA_CASA), "a Fernanda vê as mesmas páginas de antes, mais as Memórias (decisão do dono, 02/12/2026) e os Remédios em casa (decisão do dono, 12/12/2026) e o Radar de Preços (decisão do dono, 14/12/2026)");
  assert.deepEqual(ordenado(R.DA_CASA), ["alimentacao", "compras", "documentos", "eddie", "fiscal", "lista", "memorias", "mercado", "olivia", "radar", "rede", "remedios", "seguranca", "veiculos", "viagens"]);
  assert.deepEqual(R.ROTA_MODS.componentes, ["componentes"]); const { componentes: _c, inbox: _i, conhecimento: _k, monitor: _mo, workspace: _ws, timeline: _tl, caixa: _cx, biblioteca: _bb, sinais: _sg, mapa: _mp, memorias: _mm, financas: _fn, remedios: _rm, "minhas-financas": _mf, radar: _rz, pergunte: _pg, viagens: _vi, assinaturas: _as, ajustes: _aj, agenda: _a, saude: _s, ...modsSemNova } = R.ROTA_MODS; const { agenda: _b, saude: _s2, ...modsAntesSemAgenda } = antes.ROTA_MODS;
  assert.deepEqual(modsSemNova, modsAntesSemAgenda, "cada rota carrega os mesmos módulos sob demanda");
  /* DS-4.1: a Agenda saiu do Sistema para o próprio módulo (js/agenda.js); ele depende do Sistema, então abrir a Agenda continua carregando o que carregava */
  assert.deepEqual(antes.ROTA_MODS.agenda, ["sistema"]); assert.deepEqual(R.ROTA_MODS.agenda, ["agenda"]);
  /* DS-4.3: a Saúde é o hub com abas (js/saude-hub.js); a página do treino continua em js/saude.js */
  assert.deepEqual(antes.ROTA_MODS.saude, ["saude"]); assert.deepEqual(R.ROTA_MODS.saude, ["saude", "saude-hub"]);
  assert.match(app, /agenda:\["sistema","kit","graficos"\]/, "o módulo da Agenda declara o Sistema (régua e ações), o kit e os gráficos");
  for (const r of R.rotas) assert.ok(!r.mods || r.mods.every((m) => lerArq("js/" + m + ".js")), r.id);
  for (const id of R.tabs) assert.match(html, new RegExp(`<section id="${id}" hidden>`), id + " tem a sua <section>");
  assert.ok(!/var tabs=|var DA_CASA=|var ROTA_MODS=|var sports=/.test(app), "as listas não são mais mantidas à mão em js/app.js");
});

test("o menu lateral gerado é o mesmo HTML de antes, item por item e na mesma ordem; a regra da casa vem da mesma tabela", () => {
  /* Reestruturação visual, Lote 1: o Início saiu do menu do dono (a rota #inicio continua existindo); o resto é o HTML de antes */
  const velho = [...ANTES_MENU.matchAll(/<a class="it"[\s\S]*?<\/a>/g)].map((m) => m[0]).filter((a) => !/data-k="inicio"|data-k="vagas"/.test(a));
  const novoTodos = [...R.menu.matchAll(/<a class="it"[\s\S]*?<\/a>/g)].map((m) => m[0]);
  /* RAC Inbox I1: o item do Inbox é o único a mais; sem data-casa (a casa não o vê) */
  assert.equal(novoTodos.filter((a) => /data-k="inbox"/.test(a) && !/data-casa/.test(a)).length, 1, "o Inbox está no menu e fora do menu da casa");
  assert.equal(novoTodos.filter((a) => /data-k="conhecimento"/.test(a) && !/data-casa/.test(a)).length, 1, "o RAC Knowledge está no menu do dono e fora do menu da casa");
  assert.equal(novoTodos.filter((a) => /data-k="workspace"/.test(a) && !/data-casa/.test(a)).length, 1, "o Workspace (Lote 1 do novo RAC) está no menu do dono e fora do menu da casa");
  const novo = novoTodos.filter((a) => !/data-k="viagens"/.test(a) && !/data-k="assinaturas"/.test(a) && !/data-k="ajustes"/.test(a) && !/data-k="inbox"/.test(a) && !/data-k="conhecimento"/.test(a) && !/data-k="workspace"/.test(a) && !/data-k="timeline"/.test(a) && !/data-k="caixa"/.test(a) && !/data-k="biblioteca"/.test(a) && !/data-k="sinais"/.test(a) && !/data-k="mapa"/.test(a) && !/data-k="memorias"/.test(a) && !/data-k="financas"/.test(a) && !/data-k="remedios"/.test(a) && !/data-k="minhas-financas"/.test(a) && !/data-k="radar"/.test(a));
  assert.equal(velho.length, 25, "29 menos Alimentação (lote B), Compras online (lote C), Início e Vagas (pausa temporária de emprego)"); assert.equal(R.menu, R.html, "o menu inserido na página é o do registro");
  assert.ok(R.tabs.includes("vagas"), "a rota Vagas continua registrada durante a pausa");
  assert.ok(!R.menu.includes("data-k=\"vagas\""), "Vagas fica fora do menu lateral durante a pausa");
  assert.match(lerArq("js/rotas.js"), /var RAC_EMPREGOS_PAUSADOS=true/);
  assert.match(app, /var cntVagasInicio=\$\("#cnt-vagas"\);if\(cntVagasInicio\)cntVagasInicio\.textContent="";/,
    "o início tolera a ausência do contador quando Vagas está fora do menu");
  assert.match(app, /function vgCont\(n\)\{var e=\$\("#cnt-vagas"\);if\(e\)e\.textContent=n\}/, "o contador da lista de Vagas tolera o menu sem o item (#vagas por endereço direto)");
  assert.doesNotMatch(app, /\$\("#cnt-vagas"\)\.textContent=/, "nenhuma escrita sem guarda em #cnt-vagas");
  assert.doesNotMatch(app, /wAniv\(\),wVagas\(\),wEstudos\(\)/, "o cartão de vagas não aparece no Início");
  assert.doesNotMatch(app, /vaga nova|vagas novas/, "o briefing não anuncia novas vagas");
  /* Fase 3: cada item ganhou data-area e --o (o menu do dono é agrupado por CSS); fora isso o HTML é o de antes */
  const semFase3 = (x) => x.replace(' data-casa="1"', "").replace(/ data-area="[a-z]+"( data-amb="[a-z]+")? style="--o:\d+"/, "");
  assert.deepEqual(novo.map(semFase3), velho, "mesmo HTML (ícone, cor, nome, contador), na mesma ordem");
  /* antes: uma regra de CSS listava as páginas da casa; agora o item traz data-casa e a regra só olha para ele */
  const naCss = [...ANTES_MENU.matchAll(/:not\(\[data-k="([a-z-]+)"\]\)/g)].map((m) => m[1]);
  assert.deepEqual(ordenado(novo.filter((a) => / data-casa="1"/.test(a)).map((a) => /data-k="([^"]+)"/.exec(a)[1])), ordenado(naCss));
  assert.match(html, /html\.logado\.rt\.casa #navgrp a\.it:not\(\[data-casa\]\)/); assert.ok(!/html\.logado\.rt\.casa #navgrp a\.it:not\(\[data-k=/.test(html));
  const resto = ANTES_MENU.match(/<style>\n([^\n]*)\n/)[1].replace(/html\.casa #navgrp a\.it(:not\(\[data-k="[a-z-]+"\]\))+/, "html.casa #navgrp a.it:not([data-casa])").replace(/html\.casa /g, "html.logado.rt.casa ");   /* RAC Tech para os dois papéis (05/12/2026): a regra ganhou o mesmo peso do shell (html.logado.rt.casa) e esconde também a busca e o sino do topo */
  assert.ok(html.includes(resto.replace(/^html\.logado\.rt\.casa \.side \.search/, "html.logado.rt.casa .hd-busca,html.logado.rt.casa .hd-sinais,html.logado.rt.casa .side .search")), "o resto da regra de CSS da casa ficou igual (mais a busca e o sino do topo)");
  assert.match(html, /<nav class="grp" id="navgrp" aria-label="Seções">\n      <h4>Painel<\/h4>/, "o título do grupo continua");
  assert.ok(!/<a class="it" href="#inicio"/.test(html), "o menu não é mais HTML fixo");
  assert.ok(R.rotas.filter((r) => r.grupo).every((r) => r.grupo === "Painel"), "o grupo do registro continua um só (\"Painel\"); as áreas da Fase 3 são o campo area, aplicado por CSS só para o dono");
  assert.deepEqual(R.rotas.filter((r) => !r.grupo).map((r) => r.id).sort(), ["alimentacao", "busca", "componentes", "compras", "inicio", "monitor", "pergunte"], "só a Busca (como antes), o Monitor de integrações (subpágina do Sistema, 26/11/2026), a página de componentes (Fase 3) as entradas de pedido (Alimentação, lote B; Pedidos online, lote C) e o Início (Lote 1 da reestruturação visual) ficam sem item no menu");
  const idx = ["js/dados.js", "mercado.js", "js/rotas.js", "js/app.js"].map((s) => html.indexOf(`<script src="${s}"></script>`));
  assert.ok(idx.every((x, i) => x > 0 && (!i || x > idx[i - 1])), "o registro carrega antes do app (a busca lateral lê o menu ao abrir)");
  assert.match(lerArq("sw.js"), /"\.\/js\/rotas\.js"/);
});

/* ---------- route(): o código de antes e o de agora no mesmo ambiente falso, registrando tudo o que cada um faz ---------- */
const RENDER = ["renderX", "renderInicio", "renderEstudos", "renderMba", "renderFamilia", "renderRede", "renderCarreira", "renderLista", "renderAgenda", "renderResumo", "renderPainel",
  "renderAlimentacao", "renderCompras", "renderFiscal", "renderHoje", "renderWorkspace", "renderCustosIa", "renderConhecimento", "renderBusca", "renderSistema", "renderSeguranca", "renderConexoes", "renderNewsletter", "renderSaude",
  "renderVeiculos", "renderCentral", "renderMlb", "renderEspn", "vgAlertas", "abrirCaptura", "sideMark", "mark", "atuBotao", "atuAviso", "fundoPagina", "marcarProfundidade", "setSide", "logErro"];
const TODOS_MODS = ["esportes", "esportes-central", "familia", "mba", "saude", "saude-hub", "conexoes", "newsletter", "sistema", "agenda", "lista", "carreira", "resumo", "rede", "seguranca", "painel", "alimentacao", "compras", "fiscal", "hoje", "iacustos", "workspace"];
function rodar(codigo, { papel, hash, carregados, cru }) {
  const log = [], el = (nome) => new Proxy({}, { set(_, k, v) { log.push(["set", nome, k, v]); return true; }, get(_, k) { if (k === "insertAdjacentHTML") return () => {}; if (k === "insertBefore") return () => log.push(["erro na tela", nome]); return undefined; } });
  const ctx = { console, Promise, Object, Array, JSON, String, decodeURIComponent, PAPEL: papel, ROTA_REFRESH: false, VOLTA_Y: null,   /* RAC Mobile Lote 2: sem rolagem guardada (não é volta de página) */ PROF: 0, VOLTAR_PAI: "", ATU: { rodando: false },
    location: { hash }, history: { state: null, replaceState: (s, t, u) => log.push(["replaceState", u]) }, isOwner: () => papel === "dono",
    setTimeout: (f, ms) => log.push(["setTimeout", ms]), scrollTo: (x, y) => log.push(["scrollTo", x, y]), xCats: () => [{ k: "jornalistas" }, { k: "tech" }],
    MOD_OK: Object.fromEntries((carregados ? TODOS_MODS : []).map((m) => [m, 1])), precisa: (l) => { log.push(["precisa", l.join(",")]); return { then: (ok) => { if (l.join(",") === "busca" && ok) ok(); } }; },   // a Busca global do dono (Lote 3) carrega o módulo "busca" e então desenha
    h: () => ({}), $: (s) => el(s), RACmercado: { render: (...a) => log.push(["RACmercado.render", ...a]) },
    document: { getElementById: (id) => el("#" + id), querySelector: (s) => el(s), documentElement: { setAttribute: (k, v) => log.push(["attr", k, v]) } } };
  for (const n of RENDER) ctx[n] = (...a) => { log.push([n, ...a]); };
  ctx.renderBuscaGlobal = (...a) => { log.push(["renderBusca", ...a]); };   // para o dono, a página #busca é a Busca global; para o teste de equivalência conta como a busca de antes
  ctx.voltarFlutuante = () => { el(".voltarbtn").hidden = log.filter((x) => x[0] === "set" && x[1] === "#voltarbtn").pop()[3]; };   // desde 30/12/2026 o ← flutuante é ajustado por esta função (que também olha a rolagem); aqui vale a regra de antes: o mesmo estado do voltar do cabeçalho
  ctx.usoTela = () => {};   // o medidor de uso das telas (22/12/2026) só conta a abertura: não muda o que a página faz (tests/hoje_personalizar.test.mjs)
  ctx.window = ctx; vm.createContext(ctx); vm.runInContext(codigo, ctx); ctx.route();
  const saida = juntarSecoes(log, cru); Object.defineProperty(saida, "estado", { value: ctx }); return saida;   // o ambiente fica à parte: não entra no deepEqual
}
/* a única diferença aceita: a ORDEM em que as <section> são escondidas dentro do mesmo laço (tabs.forEach), que antes seguia a lista
   escrita à mão e agora segue o registro. É um laço síncrono, sem desenho no meio: o resultado na tela é o mesmo. Cada sequência de
   "esconde/mostra seção" vira um bloco ordenado; todo o resto (o que é chamado, com que argumentos e em que ordem) é comparado como veio */
function juntarSecoes(log, cru) {
  const out = []; let bloco = null;
  for (let x of log) {
    /* DS-4.1: abrir a Agenda carrega o módulo "agenda" (que traz o "sistema" como dependência) em vez de só o "sistema"; fora do modo cru, é comparado como o mesmo pedido de antes */
    if (!cru && x[0] === "precisa" && x[1] === "agenda") x = ["precisa", "sistema"];
    if (x[0] === "precisa" && x[1] === "busca") continue;   // o carregamento do módulo da Busca global (Lote 3 do novo RAC) não existia na cópia de antes
    if (x[0] === "set" && (x[1] === "#ajustes" || x[1] === "#viagens" || x[1] === "#assinaturas" || x[1] === "#componentes" || x[1] === "#inbox" || x[1] === "#conhecimento" || x[1] === "#monitor" || x[1] === "#workspace" || x[1] === "#timeline" || x[1] === "#caixa" || x[1] === "#biblioteca" || x[1] === "#sinais" || x[1] === "#mapa" || x[1] === "#memorias" || x[1] === "#financas" || x[1] === "#remedios" || x[1] === "#minhas-financas" || x[1] === "#radar" || x[1] === "#pergunte" || x[1] === "#buscabtn")) continue;   // a seção nova (Fase 3) não existia na cópia de antes
    if (x[0] === "set" && x[2] === "hidden" && /^#[a-z-]+$/.test(x[1]) && !/^#(sp-|homebtn|voltarbtn)/.test(x[1])) { if (!bloco) { bloco = []; out.push(["seções", bloco]); } bloco.push(x[1] + "=" + x[3]); continue; }
    if (bloco) bloco.sort(); bloco = null; out.push(x);
  }
  if (bloco) bloco.sort();
  return out;
}
const NOVO = lerArq("js/rotas.js") + "\n" + app.slice(app.indexOf("  function route(){"), app.indexOf("  window.addEventListener(\"hashchange\",route);"));
const HASHES = ["", "#", "#inexistente", "#captura", "#x/jornalistas", "#x/nada", "#mercado/central", "#mercado/categoria/Pet", "#mercado/produto/Leite%20integral", "#mercado/estabelecimento/Mercado%20A", "#mercado/radar",
  "#esportes/beisebol", "#esportes/beisebol/dodgers", "#esportes/beisebol/time-119", "#esportes/beisebol/jogo-849805", "#esportes/basquete/jogo-1", "#esportes/futebol-americano", "#esportes/futebol", "#esportes/giro", "#esportes/central",
  "#busca/leite%20integral", "#busca/a/b", "#newsletter/semana", "#newsletter/busca/x%2Fy", "#conexoes/x/a%20b", "#saude/treino/123", "#saude/sono", "#compras/loja/amazon/x", "#carreira/editar/1", "#mba/aulas",
  "#resumo/2026/treinos", "#seguranca/restaurar", "#veiculos/civic", "#lista/x", "#alimentacao/a/b", "#painel/x", "#documentos/x", "#sistema", "#rachoje", "#iacustos", "#agenda"];

const ABERTURA_MUDOU = new Set(["", "#", "#inexistente", "#captura", "#inicio", "#rachoje"]);
test("route() faz exatamente o mesmo de antes em todas as páginas e subpáginas, para o dono e para a casa, com e sem os módulos carregados", () => {
  const casos = [...new Set([...HASHES, ...semNovas(R.tabs).map((t) => "#" + t)])];
  let n = 0;
  for (const papel of ["dono", "casa"]) for (const carregados of [true, false]) for (const hash of casos) {
    /* DS-4.3: para o DONO a Saúde é o hub com abas (módulo a mais e a aba como 2º argumento), conferido logo abaixo; para a casa (Fernanda) tudo é idêntico, inclusive #saude */
    if (papel === "dono" && /^#saude/.test(hash)) continue;
    /* Reestruturação visual, Lote 1 (22/11/2026): a abertura do dono passou do Início para o Hoje; estes endereços mudam de propósito e são conferidos no teste próprio */
    if (papel === "dono" && ABERTURA_MUDOU.has(hash)) continue;
    /* Pausa de emprego: #vagas continua acessível, mas não dispara vgAlertas() enquanto RAC_EMPREGOS_PAUSADOS estiver ativo */
    if (hash === "#vagas") continue;
    const a = rodar(ANTES_JS, { papel, hash, carregados }), d = rodar(NOVO, { papel, hash, carregados });
    assert.deepEqual(d, a, `${papel} ${carregados ? "com" : "sem"} módulos em "${hash}"`); n++;
  }
  const casaSaude = ["#saude", "#saude/sono", "#saude/treino/123", "#saude/atividades"]; assert.ok(casaSaude.every((hash) => JSON.stringify(rodar(NOVO, { papel: "casa", hash, carregados: true })) === JSON.stringify(rodar(ANTES_JS, { papel: "casa", hash, carregados: true }))), "a Fernanda: as páginas da Saúde se comportam exatamente como antes");
  const rs = (hash, c = true) => rodar(NOVO, { papel: "dono", hash, carregados: c }).filter((x) => x[0] === "renderSaude");
  assert.deepEqual(rs("#saude"), [["renderSaude", null, undefined]]); assert.deepEqual(rs("#saude/sono"), [["renderSaude", null, "sono"]]); assert.deepEqual(rs("#saude/treino/123"), [["renderSaude", "123", "treino"]], "o detalhe do treino continua em #saude/treino/ID");
  assert.deepEqual(rodar(NOVO, { papel: "dono", hash: "#saude/sono", carregados: false }).filter((x) => x[0] === "precisa"), [["precisa", "saude,saude-hub"]], "a Saúde carrega o módulo antigo e o hub");
  assert.ok(n > 240, n + " casos");
  /* e o que se espera de alguns, para o teste não comparar dois "nada" */
  const dono = rodar(NOVO, { papel: "dono", hash: "#saude/treino/123", carregados: true }), casa = rodar(NOVO, { papel: "casa", hash: "#rachoje", carregados: true });
  assert.ok(dono.some((x) => x[0] === "renderSaude" && x[1] === "123")); assert.ok(casa.some((x) => x[0] === "RACmercado.render"), "a casa num endereço do dono vai para a Central de Compras");
  assert.deepEqual(rodar(NOVO, { papel: "dono", hash: "#agenda", carregados: false }).filter((x) => x[0] === "precisa"), [["precisa", "sistema"]], "carrega o módulo antes de abrir (comparado como antes)");
  assert.deepEqual(rodar(NOVO, { papel: "dono", hash: "#agenda", carregados: false, cru: true }).filter((x) => x[0] === "precisa"), [["precisa", "agenda"]], "de fato pede o módulo da Agenda");
  assert.ok(rodar(NOVO, { papel: "dono", hash: "#agenda", carregados: true }).some((x) => x[0] === "renderAgenda"), "com o módulo carregado, abre a página da Agenda");
});

test("destinos das notificações (Agenda, Resumo, Lista e outros do site) abrem a mesma página de antes", () => {
  for (const hash of ["#agenda", "#resumo", "#lista", "#sistema", "#newsletter/semana", "#mercado/radar"]) for (const papel of ["dono", "casa"])
    assert.deepEqual(rodar(NOVO, { papel, hash, carregados: true }), rodar(ANTES_JS, { papel, hash, carregados: true }), papel + " " + hash);
});

test("Reestruturação visual (Lote 1): o dono abre no RAC Hoje (volta em 05/12/2026; de 27/11 a 05/12 abria na Minha Casa); a casa nunca cai nele; #inicio e #workspace continuam abrindo", () => {
  const ver = (papel, hash) => rodar(NOVO, { papel, hash, carregados: true });
  const abre = (l, n) => l.some((x) => x[0] === n);
  for (const h of ["", "#", "#inexistente"]) { const l = ver("dono", h); assert.ok(abre(l, "renderHoje") && !abre(l, "renderInicio") && !abre(l, "renderWorkspace"), `dono em "${h}" abre o RAC Hoje`); assert.equal(l.estado.VOLTAR_PAI, "", "no RAC Hoje não há para onde subir"); }
  const cap = ver("dono", "#captura"); assert.deepEqual(cap.filter((x) => x[0] === "replaceState"), [["replaceState", "#rachoje"]], "a captura rápida volta ao RAC Hoje"); assert.ok(abre(cap, "renderHoje"));
  for (const h of ["", "#", "#inexistente", "#rachoje", "#inicio", "#workspace"]) { const l = ver("casa", h); assert.ok(abre(l, "RACmercado.render") && !abre(l, "renderHoje") && !abre(l, "renderInicio") && !abre(l, "renderWorkspace"), `a casa em "${h}" vai ao Mercado`); }
  const capCasa = ver("casa", "#captura"); assert.ok(abre(capCasa, "renderLista") && !abre(capCasa, "renderHoje") && !abre(capCasa, "renderInicio"), "a captura da casa continua indo à Lista (o teste de equivalência acima prova que é igual a antes)");
  const ini = ver("dono", "#inicio"); assert.ok(abre(ini, "renderInicio"), "o Início ainda abre pelo endereço"); assert.equal(ini.estado.VOLTAR_PAI, "#rachoje", "do Início se volta ao RAC Hoje");
  assert.ok(ini.some((x) => x[0] === "set" && x[1] === "#homebtn" && x[2] === "hidden" && x[3] === false), "no Início o botão de casa aparece");
  assert.ok(ver("dono", "#rachoje").some((x) => x[0] === "set" && x[1] === "#homebtn" && x[2] === "hidden" && x[3] === true), "no RAC Hoje o botão de casa some");
  const wk = ver("dono", "#workspace"); assert.ok(abre(wk, "renderWorkspace"), "a Minha Casa continua abrindo pelo endereço e pelo menu"); assert.ok(wk.some((x) => x[0] === "set" && x[1] === "#homebtn" && x[2] === "hidden" && x[3] === false), "na Minha Casa o botão Início aparece e leva ao RAC Hoje");
  assert.equal(ver("dono", "#agenda").estado.VOLTAR_PAI, "#rachoje", "as outras páginas sobem para o RAC Hoje");
  assert.equal(ver("casa", "#mercado").estado.VOLTAR_PAI, "", "a casa continua sem botão de subir ao Início");
  assert.match(html, /<a class="logo" href="#rachoje"/); assert.match(html, /id="homebtn" href="#rachoje"/); assert.match(html, /class="hd-marca" href="#rachoje"/);
});

/* Menu em cinco lugares (22/12/2026): só o --o muda; o DOM (ordem do registro, que a casa usa) fica como estava */
test("menu do dono: Hoje, Casa, Família, Eu e Mais, na ordem pedida; o menu da casa segue o registro", () => {
  const ordem = { hoje: ["rachoje", "agenda", "inbox", "caixa"], casa: ["mercado", "lista", "fiscal", "veiculos", "documentos", "radar", "mapa", "workspace"], familia: ["olivia", "eddie", "memorias", "viagens", "aniversarios", "remedios"] };
  const itens = [...R.menu.matchAll(/<a class="it" href="#(\S+)" data-k="[^"]+"[^>]*? data-amb="([a-z]+)" style="--o:(\d+)">/g)].map((m) => ({ id: m[1], amb: m[2], o: Number(m[3]) }));
  for (const [amb, l] of Object.entries(ordem)) assert.deepEqual(itens.filter((i) => i.amb === amb).sort((a, b) => a.o - b.o).map((i) => i.id), l, amb);
  assert.deepEqual([...new Set([...itens].sort((a, b) => a.o - b.o).map((i) => i.amb))], ["hoje", "casa", "familia", "eu", "mais"]);
  const ids = itens.map((i) => i.id); assert.equal(new Set(ids).size, ids.length, "nenhum item duplicado");
  assert.deepEqual(ids, R.rotas.filter((r) => r.grupo && r.menu !== false).map((r) => r.id), "o DOM segue a ordem do registro");
});
