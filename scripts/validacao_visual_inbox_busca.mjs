// Validação visual · Evolução do Inbox, Lote 2 (19/12/2026): busca nas contas (estado da busca e pasta na linha), duplicada ("Também em"), histórico por contato e a folha do PDF.
// iPhone 16 Pro Max (440 × 956) e computador (1440), claro e escuro. Mede rolagem lateral, texto cortado e alvos < 34 px. TUDO FICTÍCIO.
// Uso: bash scripts/nuvem_testes.sh --node scripts/validacao_visual_inbox_busca.mjs <saida>
import fs from "node:fs";
import { abrir, pular } from "../tests/_timeline_comum.mjs";

if (pular) { console.log(pular); process.exit(0); }
const SAIDA = process.argv[2] || "inbox-busca-visual"; fs.mkdirSync(SAIDA, { recursive: true });
const C = ["11111111-1111-4111-8111-111111111111", "22222222-2222-4222-8222-222222222222", "33333333-3333-4333-8333-333333333333", "44444444-4444-4444-8444-444444444444"];
const P = (n) => "aaaaaaaa-0000-4000-8000-0000000000" + n;
const contas = [["Profissional", "icloud", "profissional@icloud.example"], ["Pessoal", "gmail", "pessoal.nome.sobrenome@gmail.example"], ["Outlook", "outlook", "dono@outlook.example"], ["Antigo", "gmail", "antigo@gmail.example"]]
  .map(([apelido, provedor, endereco], i) => ({ id: C[i], apelido, provedor, endereco, estado: "conectada", criado_em: "2026-11-0" + (i + 1), notificar: true, sync_auto: true }));
const pastas = C.flatMap((c, i) => [{ id: P("a" + i), conta_id: c, nome_externo: "INBOX", nome_exibicao: "Caixa de entrada", uso: "entrada", total: 20, nao_lidas: [3, 12, 0, 1][i] },
  { id: P("b" + i), conta_id: c, nome_externo: "Archive", nome_exibicao: "Arquivo", uso: "arquivo", total: 5, nao_lidas: 0 }, { id: P("c" + i), conta_id: c, nome_externo: "Trash", nome_exibicao: "Lixeira", uso: "lixo", total: 1, nao_lidas: 0 }]);
const nomes = ["Banco Exemplo", "Maria Oliveira", "Loja Fictícia", "Escola da Olivia", "Condomínio Residencial Jardim das Flores", "Carlos Souza", "Companhia Aérea Exemplo", "Farmácia"];
const msgs = nomes.map((n, k) => ({ id: "dddddddd-0000-4000-8000-0000000000" + String(10 + k), conta_id: C[k % 4], pasta_id: P("a" + (k % 4)), uid: k + 1, uidvalidity: 7, recebida_em: new Date(Date.now() - k * 4 * 3600e3).toISOString(),
  assunto: "Assunto de exemplo número " + (k + 1) + " com um texto razoavelmente longo", remetente_nome: n, remetente_endereco: "contato" + k + "@exemplo.com", destinatarios: [], lida: k > 2, sinalizada: k === 1, respondida: false, tamanho: 2000, anexo_provavel: k === 2, message_id: "<m" + k + "@exemplo.com>" }));
msgs[1].message_id = "<dup@exemplo>"; msgs.push({ ...msgs[1], id: "dddddddd-0000-4000-8000-000000000099", conta_id: C[0], pasta_id: P("a0"), uid: 99 });   /* a mesma mensagem em duas contas */
msgs.push({ ...msgs[2], id: "dddddddd-0000-4000-8000-000000000098", pasta_id: P("b" + (2 % 4)), uid: 98, assunto: "Assunto arquivado de exemplo número 3", remetente_endereco: "contato1@exemplo.com" });
const TAB = { inbox_contas: contas, inbox_pastas: pastas, inbox_credenciais: C.map((c) => ({ conta_id: c, estado: "ativa" })), inbox_mensagens_ref: msgs, inbox_sincronizacao: [] };
let falhas = 0;
const medir = (pag) => pag.evaluate(() => {
  const d = document.documentElement, r = { lateral: d.scrollWidth > d.clientWidth + 1, cortado: [], pequeno: [] };
  document.querySelectorAll(".inb-busca-estado, .inb-contato-txt b, .inb-contato-end, .inb-contato-resumo span, .inb-pdf-dica, .inb-pdf-doc h1").forEach((e) => { if (e.scrollWidth > e.clientWidth + 1) r.cortado.push(e.textContent.slice(0, 30)); });
  document.querySelectorAll(".inb-contato-fechar, .inb-de-nome, .inb-contato-acoes button, .inb-pdf-barra button, .inb-desfazer button").forEach((b) => { const q = b.getBoundingClientRect(); if (q.width && q.height && (q.height < 34 || q.width < 34)) r.pequeno.push((b.textContent || b.className).slice(0, 20) + " " + Math.round(q.width) + "x" + Math.round(q.height)); });
  return r; });
for (const tema of ["light", "dark"]) for (const [nome, w, h] of [["iphone", 440, 956], ["pc", 1440, 900]]) {
  const { pag, erros, fechar } = await abrir({ tabelas: TAB }, { hash: "#inbox", largura: w, altura: h, tema, papel: "dono" });
  try {
    await pag.waitForSelector(".inb-linha", { timeout: 15000 });
    await pag.evaluate(() => { SB.functions.invoke = (fn, o) => { const b = o.body;
        if (b.operacao === "buscar_mensagens") return new Promise((r) => setTimeout(() => r({ data: { ok: true, ids: [] }, error: null }), 300));
        if (b.operacao === "ler_mensagem") return Promise.resolve({ data: { ok: true, mensagem: { texto: "Olá,\n\nSegue o texto de exemplo da mensagem " + b.uid + ", com um parágrafo razoavelmente longo para ver a quebra de linha na folha do PDF.\n\nAbraço", formato: "texto", html: '<table><tr><td style="font-size:22px"><div style="min-width:640px"><b>Faça upgrade e continue descobrindo</b><p>Com o fim da sua avaliação se aproximando, considere mudar para uma assinatura paga conforme o uso.</p></div></td></tr></table>', truncado: false, anexos: [{ parte: "2", nome: "documento-de-exemplo.pdf", tipo: "application/pdf", tamanho: 1200, inline: false }], de: { nome: "Maria Oliveira", endereco: "contato1@exemplo.com" }, para: [{ nome: "Eu", endereco: "pessoal@exemplo.com" }], cc: [] } }, error: null });
        return Promise.resolve({ data: { ok: true }, error: null }); }; inboxDesenhar(); });
    const foto = async (etapa) => { const m = await medir(pag); if (m.lateral || m.cortado.length || m.pequeno.length || erros.length) { falhas++; console.log("FALHA", tema, nome, etapa, JSON.stringify(m), erros); } await pag.screenshot({ path: `${SAIDA}/${tema}-${nome}-${etapa}.png` }); };
    await foto("lista-duplicada");
    await pag.fill("#inb-busca-campo", "assunto");
    await pag.waitForSelector(".inb-busca-estado", { timeout: 5000 }); await pag.waitForTimeout(1400);
    await foto("busca");
    await pag.evaluate(() => { INBX.busca = ""; INBX.buscaProv = null; inboxAbrirMsg("dddddddd-0000-4000-8000-000000000011"); });
    await pag.waitForSelector(".inb-de-nome", { timeout: 5000 });
    await pag.waitForTimeout(1200);
    const larg = await pag.evaluate(() => { const f = document.querySelector("iframe.inb-html"), d = f && f.contentDocument; const cx = d && d.getElementById("rac-caixa"), co = d && d.getElementById("rac-corpo"); return d ? { dentro: co ? Math.round(co.getBoundingClientRect().width - cx.clientWidth) : 99, sw: co && co.scrollWidth, cw: cx && cx.clientWidth, escala: (d.getElementById("rac-corpo") || {}).style ? d.getElementById("rac-corpo").style.transform : "", altura: f.getBoundingClientRect().height } : null; });
    if (!larg || larg.dentro > 1 || (w < 700 && !/scale/.test(larg.escala)) || larg.altura < 60) { falhas++; console.log("FALHA e-mail largo", tema, nome, JSON.stringify(larg)); } else console.log("e-mail largo", tema, nome, JSON.stringify(larg));
    await foto("leitura-remetente");
    await pag.click(".inb-de-nome");
    await pag.waitForSelector(".inb-contato", { timeout: 5000 }); await pag.waitForTimeout(500);
    await foto("contato");
    await pag.evaluate(() => { const ms = inboxMensagens().slice(0, 2); inboxPdfIniciar(ms, "Conversas com Maria Oliveira"); });
    await pag.waitForSelector("#impressao .inb-pdf-msg", { timeout: 5000 });
    await foto("pdf");
    
    const atras = await pag.evaluate(() => [...document.querySelectorAll(".inb-janela, .inb-acoes")].filter((e) => e.getClientRects().length).length);
    if (atras) { falhas++; console.log("FALHA tela de trás visível sob a folha do PDF", tema, nome); }
    const [baixado] = await Promise.all([pag.waitForEvent("download", { timeout: 5000 }), pag.click(".inb-pdf-botoes button:first-child")]);
    const cab = fs.readFileSync(await baixado.path()).subarray(0, 5).toString();
    if (cab !== "%PDF-" || !/\.pdf$/.test(baixado.suggestedFilename())) { falhas++; console.log("FALHA arquivo PDF", cab, baixado.suggestedFilename()); } else console.log("PDF baixado", tema, nome, baixado.suggestedFilename());
  } finally { await fechar(); }
}
console.log(falhas ? "FALHAS: " + falhas : "OK: sem rolagem lateral, sem texto cortado, alvos ≥ 34 px");
process.exit(falhas ? 1 : 0);
