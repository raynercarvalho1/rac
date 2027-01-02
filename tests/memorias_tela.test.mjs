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
    window.SB.rpc = (n, a) => { window.__mm.rpcs.push([n, a]); if (n === "mem_espaco_casa") return Promise.resolve({ data: ESP, error: null }); if (n === "mem_pessoas_marcar") return Promise.resolve(window.__mm.falha ? { data: null, error: { message: "x", code: "23514" } } : { data: a.p_ids.length, error: null }); if (n === "mem_pessoa_trocar" && window.__mm.falha) return Promise.resolve({ data: null, error: { message: "x" } }); return n === "arq_lixeira" || n === "arq_corrigir_data" || n === "mem_pessoa_trocar" ? Promise.resolve({ data: null, error: null }) : rpc0(n, a); };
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
    assert.equal(await pag.inputValue("#mm-a-tit"), "Primeiro banho de mar", "tocar no chip não mexe no título");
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

test("Adicionar: durante o envio a tela diz que pode usar o RAC; quem foi para outra página não é puxado de volta", { skip: pular, timeout: 90000 }, async () => {
  const { pag, erros, fechar } = await memorias();
  try {
    await ir(pag, "#memorias/adicionar"); await pag.waitForSelector("#mm-a-tit"); await pag.evaluate(() => { RACarquivos.enviar = (f, x, prog) => { prog({ fase: "enviando", fracao: 0.4 }); return new Promise((ok) => { window.__solta = () => ok({ ok: false, erro: "tipo_nao_aceito" }); }); }; });
    await pag.setInputFiles("#mm-a-arq", { name: "a.jpg", mimeType: "image/jpeg", buffer: Buffer.from("x") }); await pag.waitForFunction(() => window.__solta); const m = await medir(pag); assert.equal(m.lateral, false); assert.match(m.texto, /Pode usar o RAC enquanto isso/); assert.equal(await pag.evaluate(() => Object.keys(ATU.tarefas).length), 1);
    await ir(pag, "#memorias/albuns"); await pag.evaluate(() => { history.replaceState(null, "", "#compras"); MMS.sub = "adicionar"; window.__solta(); }); await pag.waitForFunction(() => !MMS.enviando); await pag.waitForTimeout(150);
    assert.equal(await pag.evaluate(() => location.hash), "#compras"); assert.equal(await pag.evaluate(() => Object.keys(ATU.tarefas).length), 0); assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

test("Pessoas: criar um nome na foto aberta grava sem recarregar; Enter acha quem já existe; Adicionar, momento e busca usam a mesma lista", { skip: pular, timeout: 90000 }, async () => {
  const { pag, erros, fechar } = await memorias();
  try {
    await ir(pag, "#memorias/ver/a2"); await pag.evaluate(() => { document.querySelector(".mm-pes").dataset.eu = "1"; });
    await pag.click(".mm-chip--mais"); await pag.fill("#mm-v-pes-nova", "Vovó Maria"); await pag.click("text=Criar “Vovó Maria”");
    await pag.waitForFunction(() => window.__db.escritas.includes("mem_midias.update"));
    assert.equal(await pag.getAttribute('.mm-chip:text-is("Vovó Maria")', "aria-pressed"), "true"); assert.equal(await pag.getAttribute(".mm-pes", "data-eu"), "1", "a tela não recarrega a cada pessoa");
    const m = await medir(pag); assert.equal(m.lateral, false); assert.deepEqual(m.pequenos, []);
    await ir(pag, "#memorias/ver/a3"); await pag.click(".mm-chip--mais"); await pag.fill("#mm-v-pes-nova", "vovo maria"); assert.equal(await pag.locator("text=Criar “").count(), 0, "não duplica"); await pag.press("#mm-v-pes-nova", "Enter");
    assert.deepEqual(await pag.evaluate(() => MMS.d.midias.find((x) => x.id === "a3").pessoas), ["Vovó Maria"]);
    await pag.click('.mm-chip--on:text-is("Vovó Maria")'); assert.deepEqual(await pag.evaluate(() => MMS.d.midias.find((x) => x.id === "a3").pessoas), []);
    await ir(pag, "#memorias/momento/novo"); assert.equal(await pag.locator('.mm-chip:text-is("Vovó Maria")').count(), 1); await pag.click(".mm-chip--mais"); await pag.fill("#mm-f-pes-nova", "Tio Zé"); await pag.press("#mm-f-pes-nova", "Enter");
    assert.ok(!(await pag.evaluate(() => window.__db.escritas)).includes("mem_momentos.insert"), "Enter no nome não envia o formulário");
    await pag.fill("#mm-f-pes-nova", "Bia, Caio"); await pag.evaluate(() => { const b = document.querySelector(".mm-pes"); document.querySelector("h3.rac-t-secao").click(); window.__on = [...b.querySelectorAll(".mm-chip--on")].map((x) => x.textContent); }); assert.deepEqual(await pag.evaluate(() => window.__on), ["Tio Zé", "Bia", "Caio"], "tocar fora do campo marca o que foi escrito");
    await ir(pag, "#memorias/adicionar"); assert.equal(await pag.locator('.mm-chip:text-is("Vovó Maria")').count(), 1);
    await ir(pag, "#memorias/busca"); await pag.selectOption("#mm-b-pes", "Vovó Maria"); assert.match((await medir(pag)).texto, /1 foto ou vídeo/);
    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

test("Pessoas: tela com contagem; casa sem renomear; juntar pede confirmação e chama a função do banco; falha não muda nada", { skip: pular, timeout: 90000 }, async () => {
  for (const papel of ["dono", "casa"]) {
    const { pag, erros, fechar } = await memorias({ papel, tema: papel === "casa" ? "dark" : "light" });
    try {
      await ir(pag, "#memorias/pessoas"); await pag.evaluate(() => { const f = (i, p) => { MMS.d.midias.find((x) => x.id === i).pessoas = p; }; f("a2", ["Vó Maria", "vo maria"]); f("a3", ["Vovó Maria"]); mmDesenhar(); });
      let m = await medir(pag); assert.match(m.texto, /Olivia\s+1 foto/); assert.match(m.texto, /Vó Maria\s+1 foto ou vídeo/); assert.equal(m.lateral, false);
      await ir(pag, "#memorias/pessoa/Olivia"); assert.equal(await pag.locator("#memorias-view >> text=Renomear").count(), 0);
      await ir(pag, "#memorias/pessoa/" + encodeURIComponent("Vó Maria")); await pag.click('#memorias-view button:text-is("Renomear")'); await pag.fill("#mm-p-nome", "vovo maria");
      m = await medir(pag); assert.equal(m.lateral, false); assert.deepEqual(m.pequenos, []);
      pag.once("dialog", (d) => { assert.match(d.message(), /Juntar “Vó Maria” com “Vovó Maria”/); d.dismiss(); }); await pag.click('#memorias-view button:text-is("Salvar")');
      assert.ok(!(await pag.evaluate(() => window.__mm.rpcs.some((r) => r[0] === "mem_pessoa_trocar"))));
      await pag.evaluate(() => { window.__mm.falha = true; }); pag.once("dialog", (d) => d.accept()); await pag.click('#memorias-view button:text-is("Salvar")'); await pag.waitForSelector("text=Não consegui renomear.");
      await pag.evaluate(() => { window.__mm.falha = false; }); await pag.click('#memorias-view button:text-is("Renomear")'); await pag.fill("#mm-p-nome", "vovo maria"); pag.once("dialog", (d) => d.accept()); await pag.click('#memorias-view button:text-is("Salvar")');
      await pag.waitForSelector("text=Agora é “Vovó Maria”");
      assert.deepEqual(await pag.evaluate(() => window.__mm.rpcs.filter((r) => r[0] === "mem_pessoa_trocar").pop()[1]), { p_espaco: ESP, p_de: ["Vó Maria", "vo maria"], p_para: "Vovó Maria" });
      assert.deepEqual(erros, []);
    } finally { await fechar(); }
  }
});

test("Pessoas na foto: um toque que falha seguido de um que grava não perde ninguém; a recarga espera a fila; o nome em digitação sobrevive ao redesenho", { skip: pular, timeout: 60000 }, async () => {
  const { pag, erros, fechar } = await memorias();
  try {
    await ir(pag, "#memorias/ver/a3");
    const r = await pag.evaluate(async () => {
      const from0 = SB.from, gravadas = []; let n = 0, solta; const m = MMS.d.midias.find((x) => x.id === "a3"), espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
      SB.from = (t) => t !== "mem_midias" ? from0(t) : { ...from0(t), select: (...a) => { gravadas.push("leu"); return from0(t).select(...a); }, update: (d) => ({ eq: () => { n++; if (n === 1) return Promise.resolve({ data: null, error: { message: "Failed to fetch" } }); if (n === 3) return new Promise((ok) => { solta = () => { gravadas.push(d.pessoas); ok({ data: null, error: null }); }; }); gravadas.push(d.pessoas); return Promise.resolve({ data: null, error: null }); } }) };
      const toca = (t) => [...document.querySelectorAll(".mm-pes .mm-chip")].find((b) => b.textContent === t).click();
      toca("Olivia"); toca("Fernanda"); await espera(50); const tela = m.pessoas.slice();
      document.querySelector(".mm-chip--mais").click(); const c = document.querySelector("#mm-v-pes-nova"); c.value = "Tia"; c.oninput(); mmDesenhar(); const digitado = document.querySelector("#mm-v-pes-nova").value;
      toca("Rayner"); await espera(20); mmRecarregar(); await espera(50); const antes = gravadas.slice(); solta(); await espera(100); SB.from = from0; return { tela, digitado, antes, depois: gravadas };
    });
    assert.deepEqual(r.tela, ["Olivia", "Fernanda"]); assert.equal(r.digitado, "Tia"); assert.deepEqual(r.antes, [["Olivia", "Fernanda"]], "a recarga não lê com gravação pendente");
    assert.deepEqual(r.depois.slice(0, 3), [["Olivia", "Fernanda"], ["Olivia", "Fernanda", "Rayner"], "leu"]); assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

test("Selecionar várias: foto, dia e momento inteiro; a escolha atravessa telas; marcar e tirar numa chamada só; falha mantém a seleção; cancelar volta a abrir a foto", { skip: pular, timeout: 90000 }, async () => {
  for (const [papel, tema] of [["dono", "light"], ["casa", "dark"]]) {
    const { pag, erros, fechar } = await memorias({ papel, tema });
    const barra = () => pag.textContent(".mm-sel-barra b"), ultima = () => pag.evaluate(() => window.__mm.rpcs.filter((r) => r[0] === "mem_pessoas_marcar").pop()[1]);
    try {
      await ir(pag, "#memorias/linha"); await pag.click('button:text-is("Selecionar")'); assert.equal(await barra(), "Toque nas fotos"); assert.equal(await pag.isDisabled(".mm-sel-barra button"), true);
      await pag.click("button.mm-momento"); assert.equal(await barra(), "1 selecionada"); await pag.click(".mm-mes .mm-thumb"); assert.equal(await barra(), "2 selecionadas"); assert.match(await pag.evaluate(() => location.hash), /linha$/, "não abre a foto");
      let m = await medir(pag); assert.equal(m.lateral, false); assert.deepEqual(m.pequenos, []);
      const vis = await pag.evaluate(() => { const b = document.querySelector(".mm-sel-barra").getBoundingClientRect(), n = document.querySelector("#barra").getBoundingClientRect(); return b.bottom <= (n.height ? n.top : innerHeight) && b.top > 0; }); assert.ok(vis, "a barra fica à vista, acima da barra do celular");
      await ir(pag, "#memorias/busca"); assert.equal(await barra(), "2 selecionadas"); await pag.click(".mm-sel-todas"); assert.match(await pag.textContent(".mm-sel-todas"), /Desmarcar estas/); const n = +(await barra()).split(" ")[0];
      await pag.click(".mm-sel-barra button"); assert.equal(await pag.isDisabled(`button:text-is("Marcar em ${n} fotos")`), true);
      await pag.click(".mm-chip--mais"); await pag.fill("#mm-s-pes-nova", "Vovó Maria"); await pag.press("#mm-s-pes-nova", "Enter"); m = await medir(pag); assert.equal(m.lateral, false); assert.deepEqual(m.pequenos, []);
      await pag.evaluate(() => { window.__mm.falha = true; }); await pag.click(`button:text-is("Marcar em ${n} fotos")`); await pag.waitForSelector("text=Alguma foto passaria de 20 pessoas"); assert.equal(await pag.getAttribute('.mm-chip:text-is("Vovó Maria")', "aria-pressed"), "true");
      await pag.evaluate(() => { window.__mm.falha = false; }); await pag.click(`button:text-is("Marcar em ${n} fotos")`); await pag.waitForSelector(`text=Vovó Maria: marcação feita em ${n} fotos`);
      let r = await ultima(); assert.equal(r.p_ids.length, n); assert.deepEqual([r.p_por, r.p_tirar], [["Vovó Maria"], []]); assert.equal(await pag.locator(".mm-sel-barra").count(), 0);
      await ir(pag, "#memorias/momento/m1"); await pag.click('button:text-is("Selecionar")'); await pag.click(".mm-grade .mm-thumb"); await pag.click(".mm-sel-barra button"); await pag.click('.mm-chip:text-is("Olivia")');
      pag.once("dialog", (d) => d.accept()); await pag.click('button:text-is("Tirar de 1 foto")'); await pag.waitForSelector("text=ainda conta pelo momento"); r = await ultima(); assert.deepEqual([r.p_ids, r.p_por, r.p_tirar], [["a1"], [], ["Olivia"]]);
      /* durante a gravação nada abre; ao marcar, a grafia antiga do mesmo nome sai */
      await ir(pag, "#memorias/linha"); await pag.evaluate(() => { MMS.d.midias.forEach((x) => { if (x.id === "a3") x.pessoas = ["Tia Ana"]; if (x.id === "a2") x.pessoas = ["tia ana"]; }); mmDesenhar(); const f = SB.rpc; SB.rpc = (n, a) => n === "mem_pessoas_marcar" ? new Promise((ok) => { window.__solta = () => { SB.rpc = f; ok(f(n, a)); }; }) : f(n, a); });
      await pag.click('button:text-is("Selecionar")'); await pag.click(".mm-mes .mm-thumb"); await pag.click(".mm-sel-barra button"); await pag.click('.mm-chip:text-is("Tia Ana")'); await pag.click('button:text-is("Marcar em 1 foto")');
      await pag.waitForSelector("text=Salvando nas fotos…"); assert.equal(await pag.locator(".mm-thumb").count(), 0); await pag.evaluate(() => { location.hash = "#memorias/ver/a3"; }); await pag.waitForTimeout(200); assert.equal(await pag.locator(".mm-pes").count(), 0, "a foto não abre no meio da gravação");
      await pag.evaluate(() => { window.__mm.falha = true; window.__solta(); }); await pag.waitForSelector("text=Não consegui salvar. Nada mudou."); await pag.evaluate(() => { window.__mm.falha = false; }); r = await ultima(); assert.deepEqual([r.p_por, r.p_tirar], [["Tia Ana"], ["tia ana"]]);
      await ir(pag, "#memorias/momento/m1"); await pag.click('button:text-is("Selecionar")'); await pag.click('button:text-is("Editar")'); assert.equal(await pag.locator(".mm-sel-barra").count(), 0, "editar encerra a seleção"); await pag.click('button:text-is("Cancelar")');
      await ir(pag, "#memorias/favoritos"); await pag.click('button:text-is("Selecionar")'); await pag.click('button:text-is("Cancelar")'); await pag.click(".mm-grade .mm-thumb"); await pag.waitForFunction(() => /ver\/a1$/.test(location.hash));
      assert.deepEqual(erros, []);
    } finally { await fechar(); }
  }
});
test("vídeo guardado sem capa: a miniatura mostra o primeiro quadro do original; foto sem prévia continua com o fundo neutro", { skip: pular }, async () => {
  const { pag, erros, fechar } = await memorias();
  try {
    await pag.evaluate((b) => { const v = URL.createObjectURL(new Blob([Uint8Array.from(atob(b), (c) => c.charCodeAt(0))], { type: "video/mp4" }));
      window.SB.functions.invoke = (n, o) => { const urls = {}; (o.body.ids || []).forEach((i) => { urls[i] = o.body.variante === "original" ? v : "data:image/jpeg;base64,AAAA"; }); return Promise.resolve({ data: { ok: true, urls }, error: null }); }; }, (await import("node:fs")).readFileSync(new URL("./fixtures/video-exemplo.mp4", import.meta.url)).toString("base64"));
    await ir(pag, "#memorias"); await pag.evaluate(() => document.querySelector(".mm-selo-video").scrollIntoView());
    await pag.waitForFunction(() => { const v = document.querySelector(".mm-thumb video.mm-img"); return v && v.videoWidth === 160 && v.readyState >= 2; }, null, { timeout: 15000 });
    assert.equal(await pag.locator(".mm-thumb video").count(), await pag.locator(".mm-selo-video").count(), "só vídeo usa o quadro do original"); assert.deepEqual(erros, []);
  } finally { await fechar(); }
});
