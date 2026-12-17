// Validação visual · RAC Inbox, Lotes 1 e 3 (seleção múltipla, barra de ações em lote, busca e o aviso de conta sem autorização): abre o Inbox do dono sobre o banco e a função simulados e captura iPhone 16 Pro Max (440 × 956) e desktop (1440),
// claro e escuro, na lista normal, no modo de seleção (3 marcadas) e com uma busca. Mede rolagem lateral, texto cortado na barra de seleção e alvos menores que 34 px. TUDO FICTÍCIO.
// Uso: bash scripts/nuvem_testes.sh --node scripts/validacao_visual_inbox.mjs <saida>
import fs from "node:fs";
import { abrir, pular } from "../tests/_timeline_comum.mjs";

if (pular) { console.log(pular); process.exit(0); }
const SAIDA = process.argv[2] || "inbox-visual"; fs.mkdirSync(SAIDA, { recursive: true });
const C1 = "11111111-1111-4111-8111-111111111111", C2 = "22222222-2222-4222-8222-222222222222";
const P = (n) => "aaaaaaaa-0000-4000-8000-0000000000" + n;
const pastas = [[P("a1"), C1, "INBOX", "entrada"], [P("a2"), C1, "Archive", "arquivo"], [P("a3"), C1, "Deleted Messages", "lixo"], [P("a4"), C1, "Junk", "spam"], [P("a5"), C1, "Projetos", "outra"],
  [P("b1"), C2, "INBOX", "entrada"], [P("b2"), C2, "Arquivo", "arquivo"], [P("b3"), C2, "Lixeira", "lixo"]].map(([id, conta_id, nome, uso]) => ({ id, conta_id, nome_externo: nome, nome_exibicao: nome, uso, total: 10, nao_lidas: uso === "entrada" ? 3 : 0, ativa: true }));
const nomes = ["Banco Exemplo", "Maria Oliveira", "Loja Fictícia", "Escola da Olivia", "Condomínio", "Newsletter Semanal", "Carlos Souza", "Companhia Aérea Exemplo", "Farmácia", "Equipe RAC"];
const assuntos = ["Sua fatura de dezembro chegou", "Almoço no sábado?", "Pedido enviado: acompanhe a entrega", "Reunião de pais na próxima semana", "Assembleia extraordinária", "As notícias da semana em 5 minutos", "Proposta revisada em anexo", "Seu cartão de embarque", "Receita pronta para retirada", "Resumo do mês"];
const msgs = nomes.map((n, k) => ({ id: "dddddddd-0000-4000-8000-0000000000" + String(10 + k), conta_id: k % 2 ? C2 : C1, pasta_id: k % 2 ? P("b1") : P("a1"), uid: k + 1, uidvalidity: 7, recebida_em: new Date(Date.now() - k * 5 * 3600e3).toISOString(),
  assunto: assuntos[k], remetente_nome: n, remetente_endereco: "contato" + k + "@exemplo.com", destinatarios: [], lida: k > 2, sinalizada: false, respondida: false, tamanho: 2000, anexo_provavel: k === 6 }));
const TAB = { inbox_contas: [{ id: C1, apelido: "iCloud", endereco: "dono@icloud.example", provedor: "icloud", estado: "conectada", criado_em: "2026-11-01" }, { id: C2, apelido: "Gmail", endereco: "dono@gmail.example", provedor: "gmail", estado: "conectada", criado_em: "2026-11-02" }],
  inbox_pastas: pastas, inbox_credenciais: [{ conta_id: C1, estado: "ativa" }, { conta_id: C2, estado: "ativa" }], inbox_mensagens_ref: msgs, inbox_sincronizacao: [] };
let falhas = 0;
const medir = (pag) => pag.evaluate(() => {
  const d = document.documentElement, r = { lateral: d.scrollWidth > d.clientWidth + 1, cortado: [], pequeno: [] };
  document.querySelectorAll(".inb-selbar button, .inb-selbar b, .inb-sel-acao span, .inb-busca input").forEach((e) => { if (e.scrollWidth > e.clientWidth + 1) r.cortado.push(e.className + ":" + e.textContent.slice(0, 20)); });
  document.querySelectorAll(".inb-sel-acao, .inb-selbar .inb-link, .inb-pilula").forEach((b) => { const q = b.getBoundingClientRect(); if (q.width && (q.height < 34 || q.width < 34)) r.pequeno.push(b.textContent.slice(0, 20) + " " + Math.round(q.width) + "x" + Math.round(q.height)); });
  const s = document.querySelector(".inb-pilula--sel"); if (s) { const q = s.getBoundingClientRect(); if (q.right > d.clientWidth + 1) r.cortado.push("Selecionar fora da tela (" + Math.round(q.right) + " > " + d.clientWidth + ")"); }   /* Lote 4: o botão Selecionar à vista */
  return r; });
for (const tema of ["light", "dark"]) for (const [nome, w, h] of [["iphone", 440, 956], ["pc", 1440, 900]]) {
  const { pag, erros, fechar } = await abrir({ tabelas: TAB }, { hash: "#inbox", largura: w, altura: h, tema, papel: "dono" });
  try {
    await pag.waitForSelector(".inb-linha", { timeout: 15000 });
    const foto = async (etapa) => { const m = await medir(pag); if (m.lateral || m.cortado.length || m.pequeno.length || erros.length) { falhas++; console.log("FALHA", tema, nome, etapa, JSON.stringify(m), erros); } await pag.screenshot({ path: `${SAIDA}/${tema}-${nome}-${etapa}.png` }); };
    await foto("lista");
    await pag.click(".inb-pilula--sel"); await pag.waitForSelector(".inb-selbar");
    for (const k of [0, 1, 3]) await pag.locator(".inb-linha").nth(k).click();
    await foto("selecao");
    await pag.locator(".inb-selbar .inb-link").first().click(); await pag.fill("#inb-busca-campo", "fatura"); await pag.waitForTimeout(400);
    await foto("busca");
  } finally { await fechar(); }
}
/* Lote 3: o Gmail com a autorização expirada → aviso no topo da lista com Reconectar (texto inteiro, botão ≥ 34 px, sem rolagem lateral) */
const TAB_AUT = { ...TAB, inbox_contas: TAB.inbox_contas.map((c) => (c.id === C2 ? { ...c, apelido: "Gmail pessoal", estado: "erro_autenticacao" } : c)), inbox_credenciais: [{ conta_id: C1, estado: "ativa" }, { conta_id: C2, estado: "invalida" }] };
for (const tema of ["light", "dark"]) for (const [nome, w, h] of [["iphone", 440, 956], ["pc", 1440, 900]]) {
  const { pag, erros, fechar } = await abrir({ tabelas: TAB_AUT }, { hash: "#inbox", largura: w, altura: h, tema, papel: "dono" });
  try {
    await pag.waitForSelector(".inb-aut", { timeout: 15000 });
    const m = await pag.evaluate(() => { const d = document.documentElement, r = { lateral: d.scrollWidth > d.clientWidth + 1, cortado: [], pequeno: [] };
      document.querySelectorAll(".inb-aut .rac-t-texto, .inb-aut button").forEach((e) => { if (e.scrollWidth > e.clientWidth + 1) r.cortado.push(e.textContent.slice(0, 30)); });
      document.querySelectorAll(".inb-aut button").forEach((b) => { const q = b.getBoundingClientRect(); if (q.height < 34 || q.width < 34) r.pequeno.push(Math.round(q.width) + "x" + Math.round(q.height)); });
      return r; });
    if (m.lateral || m.cortado.length || m.pequeno.length || erros.length) { falhas++; console.log("FALHA", tema, nome, "aviso", JSON.stringify(m), erros); }
    await pag.screenshot({ path: `${SAIDA}/${tema}-${nome}-aviso-autorizacao.png` });
  } finally { await fechar(); }
}
/* Lote 5: a composição com anexos (nome longo quebra, tamanho e Remover à vista, sem rolagem lateral) */
for (const tema of ["light", "dark"]) for (const [nome, w, h] of [["iphone", 440, 956], ["pc", 1440, 900]]) {
  const { pag, erros, fechar } = await abrir({ tabelas: TAB }, { hash: "#inbox", largura: w, altura: h, tema, papel: "dono" });
  try {
    await pag.waitForSelector(".inb-linha", { timeout: 15000 });
    await pag.evaluate(() => { inboxCompor("novo"); const C = INBX.compor; C.para = "contato@exemplo.com"; C.assunto = "Documentos";
      C.anexos = [{ nome: "Contrato de prestação de serviços 2026 - versão final assinada pelas duas partes.pdf", tipo: "application/pdf", base64: "QUJD".repeat(40000) }, { nome: "foto.jpg", tipo: "image/jpeg", base64: "QUJD".repeat(9000) }];
      inboxDesenhar(); });
    await pag.waitForSelector(".inb-anexo-item");
    const m = await pag.evaluate(() => { const d = document.documentElement, r = { lateral: d.scrollWidth > d.clientWidth + 1, cortado: [], pequeno: [] };
      document.querySelectorAll(".inb-anexo-item").forEach((e) => { if (e.scrollWidth > e.clientWidth + 1) r.cortado.push(e.textContent.slice(0, 30)); });
      document.querySelectorAll(".inb-anexo-rm, .inb-anexar").forEach((b) => { const q = b.getBoundingClientRect(); if (q.height < 44 || q.width < 44) r.pequeno.push(b.className + " " + Math.round(q.width) + "x" + Math.round(q.height)); });
      return r; });
    if (m.lateral || m.cortado.length || m.pequeno.length || erros.length) { falhas++; console.log("FALHA", tema, nome, "anexos", JSON.stringify(m), erros); }
    await pag.locator(".inb-anexos-compor").scrollIntoViewIfNeeded();
    await pag.screenshot({ path: `${SAIDA}/${tema}-${nome}-compor-anexos.png` });
  } finally { await fechar(); }
}
/* Lote 7: a composição com o rascunho salvo (três botões: no celular Revisar e enviar na linha de baixo; aviso de salvo à vista, sem rolagem lateral nem texto cortado) */
for (const tema of ["light", "dark"]) for (const [nome, w, h] of [["iphone", 440, 956], ["pc", 1440, 900]]) {
  const { pag, erros, fechar } = await abrir({ tabelas: TAB }, { hash: "#inbox", largura: w, altura: h, tema, papel: "dono" });
  try {
    await pag.waitForSelector(".inb-linha", { timeout: 15000 });
    await pag.evaluate(() => { inboxCompor("novo"); const C = INBX.compor; C.assunto = "Ideia para a viagem"; C.texto = "Começo do texto";
      C.rascunho = { pasta_id: "x", uid: 3 }; C.salvo = inboxComporFoto(C); C.nota = { tipo: "ok", t: NUCLEO.inbFraseRascunho({ anterior: "na_lixeira" }, new Date(), false) }; inboxDesenhar(); });
    await pag.waitForSelector(".inb-compor-acoes--3");
    const m = await pag.evaluate(() => { const d = document.documentElement, r = { lateral: d.scrollWidth > d.clientWidth + 1, cortado: [], pequeno: [], botoes: [] };
      document.querySelectorAll(".inb-compor-acoes--3 .rac-btn").forEach((b) => { const q = b.getBoundingClientRect(); r.botoes.push(b.textContent + " " + Math.round(q.width) + "x" + Math.round(q.height) + "@" + Math.round(q.top));
        if (b.scrollWidth > b.clientWidth + 1) r.cortado.push(b.textContent); if (q.height < 44) r.pequeno.push(b.textContent + " " + Math.round(q.height)); if (q.right > d.clientWidth + 1) r.cortado.push(b.textContent + " fora da tela"); });
      return r; });
    if (m.lateral || m.cortado.length || m.pequeno.length || erros.length) { falhas++; console.log("FALHA", tema, nome, "rascunho", JSON.stringify(m), erros); } else console.log("rascunho", tema, nome, m.botoes.join(" | "));
    const nota = await pag.evaluate(() => { const n = document.querySelector(".inb-compor-nota"); if (!n) return "sem aviso";
      const q = n.getBoundingClientRect(); return q.top >= 0 && q.bottom <= innerHeight + 1 && n.scrollHeight <= n.clientHeight + 1 ? "" : "aviso fora da tela ou cortado"; });
    if (nota) { falhas++; console.log("FALHA", tema, nome, "rascunho", nota); }
    await pag.screenshot({ path: `${SAIDA}/${tema}-${nome}-compor-rascunho.png` });
  } finally { await fechar(); }
}
/* Lote 11: desfazer envio (contagem e botão à vista) e o cartão Assinatura em Gerenciar contas */
for (const tema of ["light", "dark"]) for (const [nome, w, h] of [["iphone", 440, 956], ["pc", 1440, 900]]) {
  const { pag, erros, fechar } = await abrir({ tabelas: TAB }, { hash: "#inbox", largura: w, altura: h, tema, papel: "dono" });
  try {
    await pag.waitForSelector(".inb-linha", { timeout: 15000 });
    await pag.evaluate(() => { inboxCompor("novo"); const C = INBX.compor; C.para = "contato@exemplo.com"; C.texto = "Oi"; C.entrada = { para: ["contato@exemplo.com"], cc: [], cco: [], assunto: "", texto: "Oi" }; C.etapa = "aguardando"; C.falta = 4; inboxDesenhar(); });
    await pag.waitForSelector(".inb-compor .rac-btn");
    const medirTudo = () => pag.evaluate(() => { const d = document.documentElement, r = { lateral: d.scrollWidth > d.clientWidth + 1, cortado: [], pequeno: [] };
      document.querySelectorAll(".inb-compor .rac-btn, .inb-gc-assinatura .rac-btn").forEach((b) => { const q = b.getBoundingClientRect(); if (b.scrollWidth > b.clientWidth + 1) r.cortado.push(b.textContent); if (q.height < 44) r.pequeno.push(b.textContent + " " + Math.round(q.height)); });
      return r; });
    let m = await medirTudo();
    if (m.lateral || m.cortado.length || m.pequeno.length || erros.length) { falhas++; console.log("FALHA", tema, nome, "desfazer", JSON.stringify(m), erros); }
    await pag.screenshot({ path: `${SAIDA}/${tema}-${nome}-desfazer.png` });
    await pag.evaluate(() => { INBX.compor = null; INBX.painel = "lista"; INBX.gerenciar = true; inboxDesenhar(); });
    await pag.waitForSelector(".inb-gc-assinatura");
    await pag.locator(".inb-gc-assinatura").scrollIntoViewIfNeeded();
    m = await medirTudo();
    if (m.lateral || m.cortado.length || m.pequeno.length || erros.length) { falhas++; console.log("FALHA", tema, nome, "assinatura", JSON.stringify(m), erros); }
    await pag.screenshot({ path: `${SAIDA}/${tema}-${nome}-assinatura.png` });
  } finally { await fechar(); }
}
/* Lote 11: categorias (etiquetas na linha, escolha do filtro, cartão em Gerenciar contas) */
for (const tema of ["light", "dark"]) for (const [nome, w, h] of [["iphone", 440, 956], ["pc", 1440, 900]]) {
  const { pag, erros, fechar } = await abrir({ tabelas: TAB }, { hash: "#inbox", largura: w, altura: h, tema, papel: "dono" });
  try {
    await pag.waitForSelector(".inb-linha", { timeout: 15000 });
    await pag.evaluate(() => { const l = inboxMensagens(), m = {}; l.slice(0, 3).forEach((x, i) => { m["id:" + x.id] = i === 0 ? ["trabalho", "financeiro", "compras"] : ["notificacoes"]; });
      PESSOAL.inboxCategorias = { m }; INBX.escolherCat = true; inboxDesenhar(); });
    await pag.waitForSelector(".inb-cats");
    const medirTudo = () => pag.evaluate(() => { const d = document.documentElement, r = { lateral: d.scrollWidth > d.clientWidth + 1, cortado: [], pequeno: [] };
      document.querySelectorAll(".inb-cat-opc, .inb-busca-cat, .inb-cat-rm, .inb-gc-categorias .rac-btn").forEach((b) => { const q = b.getBoundingClientRect(); if (q.height < 44) r.pequeno.push(b.className + " " + Math.round(q.height)); });
      document.querySelectorAll(".inb-linha").forEach((e) => { if (e.scrollWidth > e.clientWidth + 1) r.cortado.push("linha"); });
      return r; });
    let m = await medirTudo();
    if (m.lateral || m.cortado.length || m.pequeno.length || erros.length) { falhas++; console.log("FALHA", tema, nome, "categorias", JSON.stringify(m), erros); }
    await pag.screenshot({ path: `${SAIDA}/${tema}-${nome}-categorias.png` });
    await pag.evaluate(() => { INBX.escolherCat = false; INBX.gerenciar = true; inboxDesenhar(); });
    await pag.waitForSelector(".inb-gc-categorias"); await pag.locator(".inb-gc-categorias").scrollIntoViewIfNeeded();
    m = await medirTudo();
    if (m.lateral || m.cortado.length || m.pequeno.length || erros.length) { falhas++; console.log("FALHA", tema, nome, "categorias-ger", JSON.stringify(m), erros); }
    await pag.screenshot({ path: `${SAIDA}/${tema}-${nome}-categorias-ger.png` });
  } finally { await fechar(); }
}
/* Lote 12: e-mail formatado no navegador REAL: nenhum script do e-mail roda, as imagens da internet carregam sozinhas (decisão do dono, 17/12/2026), sem rolagem lateral na página e a moldura acompanha a altura */
for (const tema of ["light", "dark"]) for (const [nome, w, h] of [["iphone", 440, 956], ["pc", 1440, 900]]) {
  const { pag, erros, fechar } = await abrir({ tabelas: TAB }, { hash: "#inbox", largura: w, altura: h, tema, papel: "dono" });
  try {
    await pag.route(/lento\.example/, () => {}); /* imagem que nunca termina: o "load" da moldura não chega, e a altura tem de acompanhar mesmo assim */
    const pedidos = []; await pag.route(/rastreio\.example/, (r) => { pedidos.push(r.request().url()); r.fulfill({ status: 200, contentType: "image/gif", body: Buffer.from("R0lGODlhAQABAAAAACw=", "base64") }); });
    await pag.waitForSelector(".inb-linha", { timeout: 15000 });
    await pag.evaluate(() => { const m = inboxMensagens()[0]; INBX.msg = m.id; INBX.painel = "leitura";
      const html = '<table width="600" style="background:#f4f4f4"><tr><td style="padding:20px"><h1 style="color:#0b5">Sua fatura chegou</h1><p>Olá <b>Rayner</b>, o valor é <span style="font-size:22px">R$ 120,00</span>.</p>' +
        '<img src="https://rastreio.example/pixel.gif" width="1" height="1"><img src="https://lento.example/banner.png" width="600" height="200"><img src="x" onerror="parent.__hack=2"><a href="javascript:parent.__hack=3">pagar</a> <a href="https://exemplo.com/pagar">Pagar agora</a><script>parent.__hack=1</script>' +
        '<p>' + "Linha de texto longa do e-mail para medir a altura da moldura. ".repeat(30) + '</p></td></tr></table>';
      INBX.leit = { id: m.id, estado: "ok", dados: { texto: "Sua fatura chegou", formato: "html_convertido", truncado: false, anexos: [], de: null, para: [], cc: [], recebida: null, html } }; inboxDesenhar(); });
    await pag.waitForSelector("iframe.inb-html"); await pag.waitForTimeout(700);
    const m = await pag.evaluate(() => { const d = document.documentElement, f = document.querySelector("iframe.inb-html"); return { lateral: d.scrollWidth > d.clientWidth + 1, hack: window.__hack || null, altura: f.getBoundingClientRect().height, sandbox: f.getAttribute("sandbox") }; });
    const botaoImg = await pag.getByRole("button", { name: "Mostrar imagens" }).count();
    if (m.lateral || m.hack || m.altura < 300 || /allow-scripts/.test(m.sandbox) || !pedidos.length || botaoImg || erros.length) { falhas++; console.log("FALHA", tema, nome, "html", JSON.stringify(m), pedidos, botaoImg, erros); } else console.log("html", tema, nome, "altura", Math.round(m.altura), "sem script, imagens carregadas sozinhas");
    await pag.screenshot({ path: `${SAIDA}/${tema}-${nome}-html.png` });
  } finally { await fechar(); }
}
console.log(falhas ? falhas + " falha(s)" : "ok: sem rolagem lateral, sem texto cortado, sem alvo pequeno, sem erro de página");
process.exit(falhas ? 1 : 0);
