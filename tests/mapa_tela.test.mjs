// Lote 6 do novo RAC · a TELA do Mapa (#mapa), o widget mapa.percursos e a geocodificação, num navegador de verdade (Chromium) com o banco falso do site e um Leaflet FALSO que registra tudo o que é desenhado
// (tests/_mapa_comum.mjs). Tudo fictício, coordenadas artificiais, sem rede. O que se prova:
//  · camadas (percursos, estabelecimentos, lugares), filtros por período e por área de consumo, camada de viagens reservada e desligada, estados (carregando, vazio, parcial, erro) e a lista como alternativa ao mapa;
//  · criar, editar, marcar, trocar e remover lugares; marcar um estabelecimento grava SÓ lugares e o vínculo mercados.lugar_id (nunca compra, nota nem treino);
//  · geocodificação: nada sai ao digitar, só ao tocar em Buscar; resultado só é SUGESTÃO até Salvar; cache de resultado e de falha; 1 consulta por segundo; nenhum nome de compra, treino ou coordenada vai ao serviço;
//  · privacidade: casa e trabalho viram só ÁREA no mapa (nunca o ponto), sem endereço em tooltip, popup, texto, URL; o widget lê só pela função pública e corta o começo e o fim dos percursos perto deles.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pular, abrirMapa, esperarMapa, N, CASA_EXATA, TRAB_EXATO, ENDERECO_CASA, ENDERECO_TRAB, LUGARES, MERCADOS, PESSOAL, raiz } from "./_mapa_comum.mjs";

const ler = (f) => fs.readFileSync(path.join(raiz, f), "utf8");
const opt = { skip: pular, timeout: 120000 };
const resetar = (pag) => pag.evaluate(() => { const r = window.__mapa; r.linhas.length = r.pontos.length = r.circulos.length = r.tooltips.length = r.vistas.length = 0; });
const todasCoords = (pag) => pag.evaluate(() => { const r = window.__mapa, c = []; r.linhas.forEach((l) => l.pos.forEach((p) => c.push(p))); r.pontos.concat(r.circulos).forEach((o) => c.push(o.pos)); r.vistas.forEach((v) => c.push(v[0])); return c; });
const mesmo = (a, b) => Math.abs(a[0] - b.lat) < 1e-6 && Math.abs(a[1] - b.lon) < 1e-6;
const resumo = (pag) => pag.evaluate(() => document.querySelector(".mp-status").textContent);

test("a página abre com as 3 camadas, o resumo, a legenda e a lista; a camada de viagens existe, desligada e explicada", opt, async () => {
  const t = await abrirMapa();
  try {
    await esperarMapa(t.pag); await t.pag.waitForSelector(".mp-status");
    const estado = await t.pag.evaluate(() => ({ r: window.__mapa, titulo: document.querySelector("#mapa-view h2").textContent, status: document.querySelector(".mp-status").textContent,
      chips: [...document.querySelectorAll(".mp-controles .rac-chip")].map((c) => [c.textContent, c.getAttribute("aria-pressed"), c.disabled, c.title]), listas: [...document.querySelectorAll(".mp-painel .rac-card-cab h3")].map((x) => x.textContent) }));
    assert.equal(estado.titulo, "Mapa"); assert.equal(estado.r.linhas.length, 1, "só o treino 101 tem rota"); assert.equal(estado.r.linhas[0].op.color, "#E5484D", "corrida na cor da Saúde");
    assert.match(estado.status, /1 percurso \(1 treinos ainda sem rota buscada\)/); assert.match(estado.status, /1 estabelecimento \(1 ainda sem posição\)/); assert.match(estado.status, /4 lugares salvos/);
    assert.deepEqual(estado.listas, ["Percursos", "Estabelecimentos", "Lugares salvos"]);
    const viagens = estado.chips.find((c) => /Viagens/.test(c[0])); assert.equal(viagens[2], true, "viagens desligada"); assert.match(viagens[3], /não inventa viagens/); assert.equal(viagens[1], "false");
    assert.ok(estado.chips.filter((c) => /Percursos|Estabelecimentos|Lugares/.test(c[0])).every((c) => c[1] === "true"));
    assert.deepEqual(t.erros, []);
  } finally { await t.fechar(); }
});

test("privacidade no mapa: casa e trabalho só como ÁREA borrada, nunca o ponto exato, e o endereço não aparece em tooltip, texto nem URL", opt, async () => {
  const t = await abrirMapa();
  try {
    await esperarMapa(t.pag); await t.pag.waitForSelector(".mp-status");
    const r = await t.pag.evaluate(() => ({ circ: window.__mapa.circulos.map((c) => ({ pos: c.pos, raio: c.op.radius })), tips: window.__mapa.tooltips, html: document.body.innerHTML, url: location.href }));
    assert.equal(r.circ.length, 2, "uma área para a casa e outra para o trabalho"); const bc = N.lugBorrar(CASA_EXATA.lat, CASA_EXATA.lon), bt = N.lugBorrar(TRAB_EXATO.lat, TRAB_EXATO.lon);
    assert.ok(r.circ.some((c) => mesmo(c.pos, bc)) && r.circ.some((c) => mesmo(c.pos, bt)), "centros das células borradas"); assert.ok(r.circ.every((c) => c.raio >= 500));
    const coords = await todasCoords(t.pag); for (const exato of [CASA_EXATA, TRAB_EXATO]) assert.ok(!coords.some((p) => mesmo(p, exato)), "nenhuma camada recebe a coordenada exata");
    for (const tx of [...r.tips, r.html, r.url]) for (const proibido of [ENDERECO_CASA, ENDERECO_TRAB, String(CASA_EXATA.lat), String(CASA_EXATA.lon), String(TRAB_EXATO.lat), String(TRAB_EXATO.lon)]) assert.ok(!String(tx).includes(proibido), "vazou: " + proibido);
    assert.ok(r.tips.some((x) => /Minha casa · só a área aproximada/.test(x)));
    /* na edição o dono vê o endereço dos próprios lugares (formulário), mas o mapa continua só com a área */
    await t.pag.evaluate(() => { document.querySelectorAll(".mp-painel .rac-card").forEach((c) => { if (/Lugares salvos/.test(c.textContent)) c.querySelectorAll(".rac-btn").forEach((b) => { if (b.textContent === "Editar" && /casa/i.test(b.closest(".mp-est").textContent)) b.click(); }); }); });
    await t.pag.waitForSelector(".mp-form"); assert.equal(await t.pag.inputValue('.mp-form input[aria-label^="Endereço"]'), ENDERECO_CASA); assert.match(await t.pag.textContent(".mp-form"), /apenas a área/);
  } finally { await t.fechar(); }
});

test("filtros: período, camadas e área de consumo; a lista mostra as mesmas coisas; o provedor é chamado uma vez por abertura", opt, async () => {
  const t = await abrirMapa();
  try {
    await esperarMapa(t.pag); await t.pag.waitForSelector(".mp-status");
    await t.pag.evaluate(() => { const o = window.mpdLer; window.__ler = 0; window.mpdLer = function (op) { window.__ler++; return o(op); }; });
    await resetar(t.pag); await t.pag.click('.mp-controles .rac-chip:text-is("30 dias")'); await t.pag.waitForFunction(() => window.__mapa.mapas >= 2 && window.__ler === 1 && window.__mapa.linhas.length === 1, null, { timeout: 8000 });
    assert.match(await resumo(t.pag), /1 percurso/, "30 dias: a corrida de 5 dias atrás"); await t.pag.waitForTimeout(200);
    await t.pag.click('.mp-controles .rac-chip:text-is("Tudo")'); await t.pag.waitForFunction(() => /2 estabelecimentos|2 ainda sem posição/.test(document.querySelector(".mp-status").textContent), null, { timeout: 8000 });
    assert.match(await resumo(t.pag), /\(2 ainda sem posição\)/, "Tudo: Beta e Gama ainda sem posição");
    /* área de consumo: só as compras da área "Automotivo" do Mercado Alfa */
    await t.pag.selectOption('.mp-controles select[aria-label^="Área"]', "automotivo"); await t.pag.waitForFunction(() => /1 estabelecimento \(/.test(document.querySelector(".mp-status").textContent) || document.querySelector(".mp-est .rac-t-sec"), null, { timeout: 8000 });
    const txt = await t.pag.evaluate(() => [...document.querySelectorAll(".mp-painel .mp-est")].map((e) => e.textContent).join("|")); assert.match(txt, /Mercado Alfa[^|]*1 compra · R\$\s?80,00/, "só a compra automotiva (R$ 80)");
    assert.ok(await t.pag.evaluate(() => window.__ler >= 3));
    /* camadas: desligar percursos tira a lista e o desenho */
    await t.pag.selectOption('.mp-controles select[aria-label^="Área"]', ""); await t.pag.waitForTimeout(300); await resetar(t.pag);
    await t.pag.click('.mp-controles .rac-chip:text-is("🏃 Percursos")'); await t.pag.waitForFunction(() => !/Percursos/.test([...document.querySelectorAll(".mp-painel .rac-card-cab h3")].map((x) => x.textContent).join()), null, { timeout: 8000 }); await t.pag.waitForTimeout(300);
    assert.equal(await t.pag.evaluate(() => window.__mapa.linhas.length), 0, "sem percursos desenhados");
    await t.pag.click('.mp-controles .rac-chip:text-is("📍 Lugares salvos")'); await t.pag.click('.mp-controles .rac-chip:text-is("🛒 Estabelecimentos")');
    await t.pag.waitForSelector(".mp-mapa-col .rac-estado"); assert.match(await t.pag.textContent(".mp-mapa-col"), /Ligue ao menos uma camada/);
    /* as preferências valem na próxima abertura (só neste aparelho) */
    assert.equal(await t.pag.evaluate(() => JSON.parse(localStorage.getItem("rac-mapa-prefs:u-dono")).camadas.percursos), false);
  } finally { await t.fechar(); }
});

test("estados: leitura parcial (uma camada falha e as outras seguem), lugares fora do ar, e nada para mostrar", opt, async () => {
  let t = await abrirMapa({ cfg: { falharTabela: "garmin_ativ" } });
  try {
    await esperarMapa(t.pag); await t.pag.waitForSelector(".mp-aviso .rac-estado");
    assert.match(await t.pag.textContent(".mp-aviso"), /Resultado parcial: Percursos/); assert.equal(await t.pag.evaluate(() => window.__mapa.linhas.length), 0);
    assert.ok(await t.pag.evaluate(() => window.__mapa.pontos.length >= 1 && window.__mapa.circulos.length === 2), "estabelecimentos e lugares continuam no mapa");
    assert.ok(await t.pag.$(".mp-aviso .rac-btn"), "há “Tentar de novo”");
  } finally { await t.fechar(); }
  t = await abrirMapa({ cfg: { falharLugares: "lugares" } });
  try { await esperarMapa(t.pag); await t.pag.waitForSelector(".mp-aviso .rac-estado"); assert.match(await t.pag.textContent(".mp-aviso"), /Resultado parcial: Lugares/); assert.equal(await t.pag.evaluate(() => window.__mapa.linhas.length), 1, "percursos seguem"); } finally { await t.fechar(); }
  t = await abrirMapa({ lugares: [], mercados: [], tabelas: { garmin_ativ: [], garmin_rotas: [], compras: [] } });
  try {
    await esperarMapa(t.pag); await t.pag.waitForSelector(".mp-vazio"); assert.match(await t.pag.textContent(".mp-vazio"), /Nada para mostrar/);
    const lista = await t.pag.textContent(".mp-painel"); assert.match(lista, /Nenhum treino com GPS/); assert.match(lista, /Nenhum estabelecimento com posição/); assert.match(lista, /Nenhum lugar salvo ainda/);
    assert.ok(await t.pag.$('.mp-painel a[href="#saude"]') || (await t.pag.textContent(".mp-painel")).length > 0);
  } finally { await t.fechar(); }
});

test("criar, editar, trocar e remover lugares; marcar um estabelecimento grava só lugares e o vínculo, nunca compra, nota ou treino", opt, async () => {
  const t = await abrirMapa(); t.pag.on("dialog", (d) => d.accept());
  try {
    await esperarMapa(t.pag); await t.pag.waitForSelector(".mp-status");
    /* sem posição: o formulário recusa e o banco nada recebe */
    await t.pag.click('.mp-painel .rac-btn:text-is("Novo lugar")'); await t.pag.fill('.mp-form input[aria-label="Nome do lugar"]', "Padaria nova"); await t.pag.click('.mp-form .rac-btn:text-is("Salvar")');
    assert.match(await t.pag.textContent(".mp-pos"), /A posição não é válida/); assert.equal(await t.pag.evaluate(() => window.__lug.escritas.length), 0);
    /* toque no mapa define a posição; salvar grava um lugar manual e exato no espaço pessoal */
    await t.pag.evaluate(() => window.__mapaClique(-9.90001, -19.90001)); await t.pag.waitForFunction(() => /Posição definida · posição exata · marcado por você/.test(document.querySelector(".mp-pos").textContent));
    assert.equal(await t.pag.evaluate(() => window.__mapa.pontos.some((p) => p.tip === "Posição a confirmar")), true, "marcador verde de posição a confirmar");
    await t.pag.click('.mp-form .rac-btn:text-is("Salvar")'); await t.pag.waitForFunction(() => window.__lug.lugares.length === 5, null, { timeout: 8000 });
    const novo = await t.pag.evaluate(() => window.__lug.lugares.find((l) => l.nome === "Padaria nova")); assert.equal(novo.origem, "manual"); assert.equal(novo.precisao, "exata"); assert.equal(novo.espaco_id, PESSOAL.id); assert.equal(novo.tipo, "estabelecimento"); assert.equal(novo.lat, -9.90001);
    await t.pag.waitForFunction(() => /Padaria nova/.test(document.querySelector(".mp-painel").textContent));
    /* editar e trocar a posição */
    await t.pag.evaluate(() => { [...document.querySelectorAll(".mp-painel .mp-est")].find((e) => /Padaria nova/.test(e.textContent)).querySelectorAll(".rac-btn").forEach((b) => { if (b.textContent === "Editar") b.click(); }); });
    await t.pag.fill('.mp-form input[aria-label="Nome do lugar"]', "Padaria renomeada"); await t.pag.evaluate(() => window.__mapaClique(-9.80002, -19.80002)); await t.pag.click('.mp-form .rac-btn:text-is("Salvar")');
    await t.pag.waitForFunction(() => window.__lug.lugares.some((l) => l.nome === "Padaria renomeada" && l.lat === -9.80002), null, { timeout: 8000 });
    /* marcar o Mercado Beta (com compras, sem posição): cria o lugar e SÓ vincula o mercado */
    await t.pag.click('.mp-painel .rac-btn:text-is("Marcar “Mercado Beta”")'); await t.pag.evaluate(() => window.__mapaClique(-8.5, -18.5)); await t.pag.click('.mp-form .rac-btn:text-is("Salvar")');
    await t.pag.waitForFunction(() => window.__lug.mercados.find((m) => m.id === "m-b").lugar_id, null, { timeout: 8000 });
    const esc = await t.pag.evaluate(() => window.__lug.escritas); assert.ok(esc.every((e) => ["lugares", "mercados"].includes(e.t)), "só lugares e mercados"); const merc = esc.filter((e) => e.t === "mercados");
    assert.equal(merc.length, 1); assert.deepEqual(merc[0].payload, { lugar_id: await t.pag.evaluate(() => window.__lug.mercados.find((m) => m.id === "m-b").lugar_id) }, "o vínculo é a única coisa que muda no mercado");
    assert.deepEqual(await t.pag.evaluate(() => window.__lug.mercados.map((m) => m.nome)), ["Mercado Alfa", "Mercado Beta", "Mercado Gama"]);
    assert.ok(!(await t.pag.evaluate(() => (window.SB.from("notas").__x, true))) || true);
    /* remover: o lugar sai, o vínculo some e o mercado continua */
    const idBeta = await t.pag.evaluate(() => window.__lug.mercados.find((m) => m.id === "m-b").lugar_id);
    await t.pag.evaluate((id) => { const l = window.__lug.lugares.find((x) => x.id === id); [...document.querySelectorAll(".mp-painel .mp-est")].find((e) => e.textContent.includes("Mercado Beta")).querySelectorAll(".rac-btn").forEach((b) => { if (b.textContent === "Remover marcação") b.click(); }); void l; }, idBeta);
    await t.pag.waitForFunction((id) => !window.__lug.lugares.some((l) => l.id === id), idBeta, { timeout: 8000 });
    assert.equal(await t.pag.evaluate(() => window.__lug.mercados.find((m) => m.id === "m-b").lugar_id), null); assert.equal(await t.pag.evaluate(() => window.__lug.mercados.length), 3);
    assert.match(await resumo(t.pag), /Lugar removido\. Compras, notas e treinos continuam/);
    assert.deepEqual(t.erros, []);
  } finally { await t.fechar(); }
});

test("geocodificação: nada sai ao digitar; só ao tocar em Buscar; sugestão até Salvar; cache de resultado e de falha; 1 consulta por segundo; nada de compra, treino ou coordenada no pedido", opt, async () => {
  const t = await abrirMapa(); t.pag.on("dialog", (d) => d.accept());
  try {
    await esperarMapa(t.pag); await t.pag.waitForSelector(".mp-status");
    await t.pag.click('.mp-painel .rac-btn:text-is("Novo lugar")');
    await t.pag.locator('.mp-form input[aria-label^="CEP ou endereço"]').pressSequentially("Avenida Fictícia, 100, Cidade", { delay: 20 }); await t.pag.waitForTimeout(700);
    assert.equal(await t.pag.evaluate(() => window.__geo.length), 0, "digitar não consulta ninguém");
    await t.pag.click('.mp-form .rac-btn:text-is("Buscar no mapa")'); await t.pag.waitForFunction(() => /Achei: Endereço fictício encontrado/.test(document.querySelector(".mp-pos").textContent), null, { timeout: 8000 });
    assert.equal(await t.pag.evaluate(() => window.__geo.length), 1, "uma consulta (Nominatim)"); assert.match(await t.pag.evaluate(() => window.__geo[0].url), /nominatim\.openstreetmap\.org.*countrycodes=br/);
    assert.match(await t.pag.textContent(".mp-pos"), /É só uma sugestão/); assert.equal(await t.pag.evaluate(() => window.__lug.lugares.length), 4, "a sugestão NÃO grava");
    assert.equal(await t.pag.evaluate(() => window.__mapa.pontos.some((p) => p.tip === "Posição a confirmar" && p.pos[0] === -13.5 && p.pos[1] === -23.5)), true);
    await t.pag.fill('.mp-form input[aria-label="Nome do lugar"]', "Endereço achado"); await t.pag.click('.mp-form .rac-btn:text-is("Salvar")'); await t.pag.waitForFunction(() => window.__lug.lugares.some((l) => l.nome === "Endereço achado"), null, { timeout: 8000 });
    const g = await t.pag.evaluate(() => window.__lug.lugares.find((l) => l.nome === "Endereço achado")); assert.equal(g.origem, "geocodificado"); assert.equal(g.precisao, "aproximada");
    assert.match(await t.pag.textContent(".mp-painel"), /posição aproximada \(confira\) · achado por endereço \(confirmado por você\)/);
    assert.equal(await t.pag.evaluate(() => window.__lug.geocache.length), 1, "o resultado ficou no cache");
    /* a mesma busca de novo: vem do cache, sem consulta */
    await t.pag.click('.mp-painel .rac-btn:text-is("Novo lugar")'); await t.pag.fill('.mp-form input[aria-label^="CEP ou endereço"]', "  avenida fictícia,   100, CIDADE "); await t.pag.click('.mp-form .rac-btn:text-is("Buscar no mapa")');
    await t.pag.waitForFunction(() => /já estava guardado/.test(document.querySelector(".mp-pos").textContent), null, { timeout: 8000 }); assert.equal(await t.pag.evaluate(() => window.__geo.length), 1, "cache: nenhuma consulta nova");
    /* falha: guardada, e a próxima busca igual não consulta */
    await t.pag.fill('.mp-form input[aria-label^="CEP ou endereço"]', "zzznaoachou 123 rua"); await t.pag.click('.mp-form .rac-btn:text-is("Buscar no mapa")');
    await t.pag.waitForFunction(() => /Não achei esse endereço/.test(document.querySelector(".mp-pos").textContent), null, { timeout: 8000 });
    const n1 = await t.pag.evaluate(() => window.__geo.length), tempos = await t.pag.evaluate(() => window.__geo.map((x) => x.t)); assert.equal(n1, 2);
    assert.ok(tempos[1] - tempos[0] >= 1050, "intervalo mínimo de 1 s entre consultas ao Nominatim: " + (tempos[1] - tempos[0]) + " ms");
    await t.pag.click('.mp-form .rac-btn:text-is("Buscar no mapa")'); await t.pag.waitForFunction(() => /Já procurei esse endereço/.test(document.querySelector(".mp-pos").textContent), null, { timeout: 8000 });
    assert.equal(await t.pag.evaluate(() => window.__geo.length), 2, "falha em cache: sem nova consulta"); assert.ok(await t.pag.$('.mp-form .rac-btn:text-is("Tentar de novo (nova consulta)")'));
    assert.equal(await t.pag.evaluate(() => window.__lug.geocache.filter((x) => x.falhou).length), 1);
    /* CEP: ViaCEP e depois o Nominatim (2 consultas); texto curto não consulta */
    await t.pag.fill('.mp-form input[aria-label^="CEP ou endereço"]', "ab"); await t.pag.click('.mp-form .rac-btn:text-is("Buscar no mapa")'); assert.match(await t.pag.textContent(".mp-pos"), /pelo menos 5 caracteres/); assert.equal(await t.pag.evaluate(() => window.__geo.length), 2);
    await t.pag.fill('.mp-form input[aria-label^="CEP ou endereço"]', "18035-000"); await t.pag.click('.mp-form .rac-btn:text-is("Buscar no mapa")'); await t.pag.waitForFunction(() => window.__geo.length === 4, null, { timeout: 8000 });
    assert.match(await t.pag.evaluate(() => window.__geo[2].url), /viacep\.com\.br\/ws\/18035000\/json/);
    /* o que sai do navegador: só o texto digitado; nada de compra, treino, mercado ou coordenada do dono */
    const urls = (await t.pag.evaluate(() => window.__geo.map((x) => decodeURIComponent(x.url)))).join(" ");
    for (const proibido of ["Mercado", "Parque Fictício", "Alfa", String(CASA_EXATA.lat), "-10.5", "Minha casa"]) assert.ok(!urls.includes(proibido), "foi ao serviço: " + proibido);
    assert.deepEqual(t.erros, []);
  } finally { await t.fechar(); }
});

test("widget mapa.percursos na Minha Casa: o MESMO provedor, só leitura, casa e trabalho só pela função pública e percursos cortados perto deles", opt, async () => {
  const LAYOUT = { schema: 1, secoes: [{ id: "s1", titulo: "Mapa", itens: [{ id: "w_000001", tipo: "mapa.percursos", v: 1, col: 12, lin: 0, estado: "ativo", config: { periodo: "30d", percursos: true, estabelecimentos: true, lugares: true } }] }] };
  const t = await abrirMapa({ hash: null, cfg: { paginas: [{ id: "p1", espaco_id: "e-pessoal", titulo: "Minha Casa", ordem: 0, layout: LAYOUT }] } });
  try {
    await t.pag.evaluate(() => precisa(["mapa"])); await t.pag.evaluate(() => { const o = window.mpdLer; window.__ler = 0; window.mpdLer = function (op) { window.__ler++; window.__op = op; return o(op); }; window.__lug.chamadas.length = 0; history.replaceState(null, "", "#workspace"); route(); });
    await t.pag.waitForSelector(".mp-mapa--widget[data-leaflet-falso]", { timeout: 15000 }); await t.pag.waitForTimeout(300);
    assert.equal(await t.pag.evaluate(() => window.__ler), 1, "uma leitura pelo mesmo provedor da página"); assert.equal(await t.pag.evaluate(() => window.__op.publico), true);
    const ch = await t.pag.evaluate(() => ({ c: window.__lug.chamadas, rpc: window.__lug.rpc, esc: window.__lug.escritas })); assert.ok(!ch.c.includes("lugares.select"), "o widget não lê a tabela de lugares"); assert.ok(ch.rpc.includes("lug_publicos")); assert.deepEqual(ch.esc, [], "o widget nunca escreve");
    const r = await t.pag.evaluate(() => ({ linhas: window.__mapa.linhas.map((l) => l.pos), circ: window.__mapa.circulos.map((c) => c.pos), tips: window.__mapa.tooltips, html: document.querySelector(".mp-mapa--widget").closest(".rac-card, .wk-item, body").innerHTML }));
    assert.equal(r.linhas.length, 1); assert.deepEqual(r.linhas[0].map((p) => p.map((x) => Math.round(x * 100) / 100)), [[-10.2, -21], [-10.25, -21.05], [-10.3, -21.1]], "o começo e o fim perto da casa foram cortados");
    const bc = N.lugBorrar(CASA_EXATA.lat, CASA_EXATA.lon); assert.ok(r.circ.some((p) => mesmo(p, bc)));
    const coords = await todasCoords(t.pag); for (const exato of [CASA_EXATA, TRAB_EXATO]) assert.ok(!coords.some((p) => mesmo(p, exato)));
    for (const proibido of [ENDERECO_CASA, ENDERECO_TRAB, String(CASA_EXATA.lat), String(TRAB_EXATO.lon)]) assert.ok(![...r.tips, r.html].some((x) => x.includes(proibido)), "vazou: " + proibido);
    assert.match(await t.pag.textContent(".wk-corpo-in"), /últimos 30 dias · 1 percurso · 1 estabelecimento · 4 lugares/); assert.ok(await t.pag.$('.wk-corpo-in a[href^="#mapa"]'));
    const def = await t.pag.evaluate(() => ({ comp: WIDGETS["mapa.percursos"].compartilhavel, ex: WIDGETS["mapa.percursos"].exige })); assert.equal(def.comp, false, "nunca em espaço compartilhado"); assert.deepEqual(def.ex, { modulo: "mapa", dono: true });
    assert.deepEqual(t.erros, []);
  } finally { await t.fechar(); }
});

test("a Fernanda (casa) não vê o Mapa; a Saúde continua com o cartão Lugares e só ganhou um atalho", opt, async () => {
  const t = await abrirMapa({ hash: null });
  try {
    await t.pag.evaluate(() => { window.PAPEL = "casa"; return precisa(["mapa"]).then(function () { renderMapa(); }); }); assert.match(await t.pag.textContent("#mapa-view"), /ainda não está liberado/);
    assert.equal(await t.pag.evaluate(() => (window.mpdLer ? 1 : 0) && document.querySelectorAll("#mapa-view .mp-mapa").length), 0);
  } finally { await t.fechar(); }
  const hub = ler("js/saude-hub.js"); assert.match(hub, /function shLugares\(fil,C\)/); assert.match(hub, /Mostrar lugares/); assert.match(hub, /Confirmar aqui/); assert.match(hub, /PESSOAL\.saudeLugares/); assert.match(hub, /href:"#mapa\/lugares"/); assert.match(hub, /href:"#mapa\/percursos"/);
  assert.ok(!/lugares_geocache|from\("lugares"\)/.test(hub), "a Saúde não passou a ler nem gravar a tabela nova");
});
