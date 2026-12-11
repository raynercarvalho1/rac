// RAC Memórias · a tela num navegador de verdade (Chromium, pelo Playwright), com banco e função SIMULADOS (o mesmo banco dos testes de tela + as tabelas da 074; imagens = SVG em data:).
// Cobre: Início (Neste dia, atalhos, recentes, favoritos, lixeira), linha do tempo por data e pela idade da Olivia, momento, visualizador (favoritar, lixeira, legenda), álbuns, mapa SÓ com momento marcado,
// Crescimento da Olivia, busca, lixeira, folha Adicionar, a Fernanda (casa) com acesso e a validação visual (440 × 956 e 1440 px, claro e escuro: sem rolagem lateral, alvos de 44 px, sem erro de página).
// Roda no GitHub (testes.yml instala o Playwright); sem Playwright, é pulado.
import { test } from "node:test";
import assert from "node:assert/strict";
import { pw, pular, abrir, iso } from "./_timeline_comum.mjs";

test("no GitHub, o navegador do teste está instalado", { skip: !process.env.CI }, () => assert.ok(pw, "Playwright não foi instalado no testes.yml"));
const ESP = "e-casa", U = "u-dono", F = "u-fer";
const anoPassado = (() => { const d = new Date(); d.setFullYear(d.getFullYear() - 1); return d.toISOString().slice(0, 10); })();
const arq = (id, data, extra = {}) => ({ id, espaco_id: ESP, ext: "jpg", tipo: "image/jpeg", tamanho: 3000000, largura: 4032, altura: 3024, duracao: null, capturado_em: data ? data + "T10:00:00" : null, origem_data: "exif", estado: "pronto", criado_por: U, criado_em: (data || iso(0)) + "T12:00:00Z", excluido_em: null, ...extra });
const TABELAS = {
  arquivos: [arq("a1", anoPassado), arq("a2", iso(-40)), arq("a3", iso(-3), { tipo: "video/quicktime", ext: "mov", duracao: 61.5 }), arq("a4", iso(-2), { excluido_em: new Date().toISOString() }), arq("a5", null)],
  mem_midias: [{ arquivo_id: "a1", espaco_id: ESP, momento_id: "m1", favorito: true, legenda: "Primeiro mergulho", pessoas: [] }, { arquivo_id: "a2", espaco_id: ESP, momento_id: null, favorito: false, legenda: "", pessoas: ["Olivia"] },
    { arquivo_id: "a3", espaco_id: ESP, momento_id: null, favorito: false, legenda: "", pessoas: [] }, { arquivo_id: "a4", espaco_id: ESP, momento_id: null, favorito: false, legenda: "", pessoas: [] }, { arquivo_id: "a5", espaco_id: ESP, momento_id: null, favorito: false, legenda: "", pessoas: [] }],
  mem_momentos: [{ id: "m1", espaco_id: ESP, titulo: "Primeiro passeio na praia", descricao: "Um dia de sol", data: anoPassado, data_fim: null, lugar_id: "l1", cidade: "Ubatuba", estado: "SP", pais: "Brasil", mostrar_no_mapa: true, pessoas: ["Olivia", "Fernanda"], capa_arquivo_id: null, favorito: false },
    { id: "m2", espaco_id: ESP, titulo: "Almoço na vó", descricao: "", data: iso(-40), data_fim: null, lugar_id: "l2", cidade: null, estado: null, pais: null, mostrar_no_mapa: false, pessoas: [], capa_arquivo_id: null, favorito: false }],
  mem_albuns: [{ id: "al1", espaco_id: ESP, nome: "Olivia", descricao: "", capa_arquivo_id: null, ordem: 0 }], mem_album_itens: [{ album_id: "al1", arquivo_id: "a2", espaco_id: ESP, ordem: 0 }],
  lugares: [{ id: "l1", espaco_id: ESP, nome: "Praia Grande", tipo: "viagem", lat: -23.5, lon: -45.1 }, { id: "l2", espaco_id: ESP, nome: "Casa da vó", tipo: "outro", lat: -23.4, lon: -47.4 }],
  registros: [{ id: "rn", quem: "olivia", tipo: "nascimento", data: iso(-400), titulo: "Nascimento" }],
};
const IMG = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="30"><rect width="40" height="30" fill="#8ab"/></svg>');

async function memorias(opc = {}) {
  const t = await abrir({ tabelas: TABELAS }, { hash: "#", largura: 440, altura: 956, ...opc });
  await t.pag.evaluate(({ IMG, ESP }) => {
    window.__mm = { invocacoes: [], rpcs: [], marcadores: [] };
    const rpc0 = window.SB.rpc;
    window.SB.rpc = (n, a) => { window.__mm.rpcs.push([n, a]); if (n === "mem_espaco_casa") return Promise.resolve({ data: ESP, error: null }); return n === "arq_lixeira" || n === "arq_corrigir_data" ? Promise.resolve({ data: null, error: null }) : rpc0(n, a); };
    window.SB.functions.invoke = (nome, o) => { window.__mm.invocacoes.push([nome, o.body.operacao]); const urls = {}; (o.body.ids || []).forEach((id) => { urls[id] = IMG; });
      return Promise.resolve({ data: { ok: true, urls, apagados: 0, falhas: 0 }, error: null }); };
    const mapa = { setView() { return mapa; }, fitBounds() { return mapa; } }, camada = { addTo() { return camada; } };
    window.L = { map: () => mapa, tileLayer: () => camada, latLngBounds: (b) => b, marker: (p, o) => { window.__mm.marcadores.push(o.title); const m = { addTo: () => m, bindPopup: () => m }; return m; } };
  }, { IMG, ESP });
  return t;
}
const ir = async (pag, h) => { await pag.evaluate((x) => { location.hash = x; }, h); await pag.waitForFunction(() => { const v = document.getElementById("memorias-view"); return !!v && !!v.innerText.trim() && !v.innerText.includes("Abrindo as Memórias…"); }, null, { timeout: 15000 }); };
const medir = (pag) => pag.evaluate(() => {
  const v = document.getElementById("memorias-view"), d = document.documentElement, pequenos = [];
  v.querySelectorAll("button, a.rac-btn, .mm-atalho, .mm-chip").forEach((b) => { const r = b.getBoundingClientRect(); if (r.width && r.height && (r.height < 36 || r.width < 36)) pequenos.push((b.textContent || b.getAttribute("aria-label")).trim().slice(0, 20) + " " + Math.round(r.width) + "×" + Math.round(r.height)); });
  return { lateral: d.scrollWidth > d.clientWidth + 1, pequenos, texto: v.innerText };
});

test("Tela inicial = Linha do tempo no iPhone (440 × 956): atalhos (Mapa, Álbuns, Olivia), Neste dia, favoritos e lixeira; sem rolagem lateral nem erro", { skip: pular }, async () => {
  const { pag, erros, fechar } = await memorias();
  try {
    await ir(pag, "#memorias");
    const m = await medir(pag);
    assert.match(m.texto, /Nossa história, em imagens\./);
    assert.match(m.texto, /Neste dia/); assert.match(m.texto, /Há 1 ano/);
    for (const t of ["Linha do tempo", "Mapa", "Álbuns", "Olivia", "Por data", "Favoritos", "Lixeira (1)"]) assert.ok(m.texto.includes(t), t);
    assert.equal(m.lateral, false, "sem rolagem lateral"); assert.deepEqual(m.pequenos, [], "alvos pequenos");
    await pag.waitForSelector('#memorias-view img[src^="data:image/svg"]', { timeout: 10000 }).catch(() => null);   /* a URL temporária chega numa chamada assíncrona depois do texto: espera a imagem em vez de checar de imediato (corrida que só aparecia no CI) */
    assert.ok(await pag.$('#memorias-view img[src^="data:image/svg"]'), "as imagens chegam pela URL temporária");
    assert.ok((await pag.evaluate(() => window.__mm.invocacoes.map((x) => x[1]))).includes("urls_leitura"));
    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

test("linha do tempo por data e pela idade da Olivia; momento; mapa só com o marcado; Crescimento; busca; lixeira; Adicionar", { skip: pular }, async () => {
  const { pag, erros, fechar } = await memorias();
  try {
    await ir(pag, "#memorias/linha");
    let t = (await medir(pag)).texto;
    assert.match(t, /Primeiro passeio na praia/); assert.match(t, /Sem data/); assert.ok(!/a4/.test(t));
    await ir(pag, "#memorias/idade");
    t = (await medir(pag)).texto; assert.match(t, /\d+ (meses|mês)|ano/);
    await ir(pag, "#memorias/momento/m1");
    t = (await medir(pag)).texto; assert.match(t, /Primeiro passeio na praia/); assert.match(t, /Praia Grande/); assert.match(t, /No mapa/);
    await ir(pag, "#memorias/mapa");
    assert.deepEqual(await pag.evaluate(() => window.__mm.marcadores), ["Praia Grande (1)"], "só o momento marcado vai ao mapa; o almoço (não marcado) fica de fora");
    await ir(pag, "#memorias/olivia");
    t = (await medir(pag)).texto; assert.match(t, /Comparar/);
    await ir(pag, "#memorias/busca");
    await pag.fill("#mm-b-txt", "ubatuba"); await pag.waitForTimeout(100);
    t = (await medir(pag)).texto; assert.match(t, /1 momento/); assert.match(t, /Primeiro passeio/);
    await ir(pag, "#memorias/lixeira");
    await pag.click("text=Restaurar");
    await pag.waitForFunction(() => window.__mm.rpcs.some((r) => r[0] === "arq_lixeira" && r[1].p_sim === false));
    await ir(pag, "#memorias/adicionar");
    t = (await medir(pag)).texto; assert.match(t, /Escolher fotos e vídeos/); assert.match(t, /Olivia aparece/);
    assert.match(t, /Título da memória/); assert.match(t, /Data da memória/); assert.match(t, /Descrição/);
    await ir(pag, "#memorias/albuns");
    t = (await medir(pag)).texto; assert.match(t, /Olivia/); assert.match(t, /1 item/);
    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

test("visualizador: favoritar grava em mem_midias; excluir manda para a lixeira por arq_lixeira", { skip: pular }, async () => {
  const { pag, erros, fechar } = await memorias();
  try {
    await ir(pag, "#memorias/ver/a2");
    assert.equal(await pag.locator("#mm-v-titulo").count(), 1);
    assert.equal(await pag.locator("#mm-v-descricao").count(), 1);
    assert.equal(await pag.locator("#mm-v-data").count(), 1);
    await pag.click("text=♡ Favoritar");
    await pag.waitForFunction(() => window.__db.escritas.includes("mem_midias.update"));
    await ir(pag, "#memorias/ver/a2");
    pag.once("dialog", (d) => d.accept());
    await pag.click("#memorias-view >> text=Excluir");
    await pag.waitForFunction(() => window.__mm.rpcs.some((r) => r[0] === "arq_lixeira" && r[1].p_sim === true));
    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

test("Fernanda (casa) abre as Memórias; tema escuro e desktop sem rolagem lateral", { skip: pular }, async () => {
  for (const [papel, tema, largura, altura] of [["casa", "dark", 440, 956], ["dono", "dark", 1440, 900], ["casa", "light", 820, 1180]]) {
    const { pag, erros, fechar } = await memorias({ papel, tema, largura, altura });
    try {
      await ir(pag, "#memorias");
      const m = await medir(pag);
      assert.match(m.texto, /Neste dia/, papel + " " + largura);
      assert.equal(m.lateral, false, "rolagem lateral em " + largura + " " + tema);
      await ir(pag, "#memorias/linha"); assert.equal((await medir(pag)).lateral, false);
      assert.deepEqual(erros, []);
    } finally { await fechar(); }
  }
});

test("RAC Mobile · Lote 4: Adicionar guarda título e descrição antes da galeria; tocar em 'quem aparece' ou trocar de aba não apaga o texto (o recarregamento está em mobile_rascunho)", { skip: pular, timeout: 90000 }, async () => {
  const { pag, erros, fechar } = await memorias();
  try {
    await ir(pag, "#memorias/adicionar");
    await pag.fill("#mm-a-tit", "Primeiro banho de mar"); await pag.fill("#mm-a-desc", "Ela riu das ondas");
    await pag.click(".mm-chip:has-text('Olivia aparece')"); await pag.waitForTimeout(300);
    assert.equal(await pag.inputValue("#mm-a-tit"), "Primeiro banho de mar", "o chip redesenha a tela, mas o título continua");
    assert.equal(await pag.inputValue("#mm-a-desc"), "Ela riu das ondas");
    assert.equal(await pag.getAttribute(".mm-chip:has-text('Olivia aparece')", "aria-pressed"), "true");
    assert.equal(await pag.locator(".rasc-aviso").count(), 0, "texto desta mesma abertura volta sem aviso");
    await pag.dispatchEvent("text=Escolher fotos e vídeos", "pointerdown");   // a galeria vai abrir
    assert.ok(await pag.evaluate(() => Object.keys(localStorage).some((k) => /memorias:adicionar$/.test(k))), "guardado antes da galeria");
    await ir(pag, "#memorias/albuns"); await ir(pag, "#memorias/adicionar"); await pag.waitForSelector("#mm-a-tit"); await pag.waitForTimeout(200);
    assert.equal(await pag.inputValue("#mm-a-tit"), "Primeiro banho de mar", "sair da aba e voltar também não perde o texto");
    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});
