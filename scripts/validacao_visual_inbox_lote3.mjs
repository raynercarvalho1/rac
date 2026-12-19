// Validação visual · Evolução do Inbox, Lote 3 (19/12/2026): Contatos (lista, edição, duplicados), Modelos (lista, formulário, escolha no escrever), IA na leitura (resumo, extração com conferência, resposta) e Gerenciar (assinatura por conta, IA).
// iPhone 16 Pro Max (440 × 956) e computador (1440), claro e escuro. Mede rolagem lateral, texto cortado e alvos < 34 px. TUDO FICTÍCIO (a IA é simulada: nenhuma chamada paga).
// Uso: bash scripts/nuvem_testes.sh --node scripts/validacao_visual_inbox_lote3.mjs <saida>
import fs from "node:fs";
import { abrir, pular } from "../tests/_timeline_comum.mjs";

if (pular) { console.log(pular); process.exit(0); }
const SAIDA = process.argv[2] || "inbox-lote3-visual"; fs.mkdirSync(SAIDA, { recursive: true });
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
msgs.push({ ...msgs[1], id: "dddddddd-0000-4000-8000-000000000097", message_id: null, conta_id: C[1], pasta_id: P("a1"), uid: 97, remetente_endereco: "maria.oliveira@outro.example", assunto: "Outro assunto de exemplo" });   /* Maria Oliveira com dois endereços: possível duplicado */
let falhas = 0;
const medir = (pag) => pag.evaluate(() => {
  const d = document.documentElement, r = { lateral: d.scrollWidth > d.clientWidth + 1, cortado: [], pequeno: [] };
  document.querySelectorAll(".inb-ct-nome b, .inb-ct-end, .inb-ct-meta, .inb-md-txt b, .inb-md-previa, .inb-ia-painel p, .inb-ia-painel li, .inb-ferr .inb-item-nome, .inb-titulo").forEach((e) => { if (e.scrollWidth > e.clientWidth + 1) r.cortado.push(e.className + ":" + e.textContent.slice(0, 30)); });
  document.querySelectorAll(".inb-ct-linha, .inb-ia-btn, .inb-chip-filtro, .inb-md-opc, .inb-sw, .inb-ct-editor button, .inb-ia-painel button, .inb-md button, .inb-ferr").forEach((b) => { const q = b.getBoundingClientRect(); if (q.width && q.height && (q.height < 34 || q.width < 34)) r.pequeno.push((b.textContent || b.className).slice(0, 24) + " " + Math.round(q.width) + "x" + Math.round(q.height)); });
  return r; });
for (const tema of ["light", "dark"]) for (const [nome, w, h] of [["iphone", 440, 956], ["pc", 1440, 900]]) {
  const { pag, erros, fechar } = await abrir({ tabelas: TAB }, { hash: "#inbox", largura: w, altura: h, tema, papel: "dono" });
  try {
    await pag.waitForSelector(".inb-linha", { timeout: 15000 });
    await pag.evaluate(() => {
      SB.functions.invoke = (fn, o) => { const b = o.body;
        if (b.operacao === "buscar_mensagens") return Promise.resolve({ data: { ok: true, ids: [] }, error: null });
        if (b.operacao === "ler_mensagem") return Promise.resolve({ data: { ok: true, mensagem: { texto: "Olá,\n\nO boleto de R$ 350,00 do condomínio vence em 20/12. Protocolo 998877. Pode confirmar o recebimento?\n\nAbraço", formato: "texto", truncado: false, anexos: [] } }, error: null });
        return Promise.resolve({ data: { ok: true }, error: null }); };
      PESSOAL.inboxModelos = [{ id: "m1exemplo", titulo: "Confirmação de recebimento", categoria: "Trabalho", texto: "Olá {primeiro_nome}, recebi, obrigado. Respondo até {data}." }, { id: "m2exemplo", titulo: "Pedido de segunda via com um título bem longo para medir a quebra", categoria: "", texto: "Poderia enviar a segunda via do documento, por favor?" }];
      PESSOAL.inboxAssinatura = "Abraço,\nRayner";
      racIA = (m, acao) => Promise.resolve(acao === "inbox.resumo" ? { ok: true, modo: "REAL", id: "99999999-9999-4999-8999-999999999999", resultado: { resumo: "O condomínio avisa que o boleto de R$ 350,00 vence em 20/12 e pede confirmação de recebimento.", pontos: ["Boleto de R$ 350,00", "Protocolo 998877"], decisoes: [], pendencias: ["Confirmar o recebimento", "Pagar até 20/12"], perguntas: ["Pode confirmar o recebimento?"] }, consumo: { modelo: "claude-haiku-5-5", estimado_rac_usd: 0.0018 }, avisos: [] }
        : acao === "inbox.extrair" ? { ok: true, modo: "REAL", id: "99999999-9999-4999-8999-999999999998", resultado: { itens: [{ tipo: "conta", titulo: "Boleto do condomínio", data: "2026-12-20", hora: null, valor: 350, codigo: null, trecho: "O boleto de R$ 350,00 do condomínio vence em 20/12.", conferido: true }, { tipo: "protocolo", titulo: "Protocolo do condomínio", data: null, hora: null, valor: null, codigo: "998877", trecho: "Protocolo 998877", conferido: true }, { tipo: "tarefa", titulo: "Confirmar o recebimento", data: null, hora: null, valor: null, codigo: null, trecho: "confirme hoje", conferido: false }] }, consumo: { modelo: "claude-haiku-5-5", estimado_rac_usd: 0.002 }, avisos: [] }
        : { ok: true, modo: "REAL", id: "99999999-9999-4999-8999-999999999997", resultado: { resposta: "Olá! Recebi o aviso do boleto de R$ 350,00 e confirmo o recebimento. Faço o pagamento até [confirmar data].", conferir: ["Data do pagamento"] }, consumo: { modelo: "claude-haiku-5-5", estimado_rac_usd: 0.0019 }, avisos: [] });
      inboxDesenhar(); });
    const foto = async (etapa) => { await pag.waitForTimeout(250); const m = await medir(pag); if (m.lateral || m.cortado.length || m.pequeno.length || erros.length) { falhas++; console.log("FALHA", tema, nome, etapa, JSON.stringify(m), erros); } await pag.screenshot({ path: `${SAIDA}/${tema}-${nome}-${etapa}.png`, fullPage: false }); };
    await pag.evaluate(() => inboxAbrirVista("contatos")); await pag.waitForSelector(".inb-ct-linha", { timeout: 5000 });
    await foto("contatos");
    await pag.click(".inb-ct-linha"); await pag.waitForSelector(".inb-ct-editor", { timeout: 5000 });
    await pag.evaluate(() => document.querySelector(".inb-ct-editor").scrollIntoView({ block: "start" }));
    await foto("contato-editar");
    await pag.evaluate(() => inboxAbrirVista("modelos")); await pag.waitForSelector(".inb-md", { timeout: 5000 });
    await foto("modelos");
    await pag.evaluate(() => { INBX.mdForm = { id: null, titulo: "", categoria: "", texto: "", erros: { titulo: "Dê um título ao modelo." } }; inboxDesenhar(); });
    await foto("modelo-form");
    await pag.evaluate(() => { inboxFecharVista(); inboxAbrirMsg("dddddddd-0000-4000-8000-000000000014"); }); await pag.waitForSelector(".inb-ia-barra", { timeout: 5000 });
    await pag.click('[data-ia="resumo"]'); await pag.waitForSelector(".inb-ia-resumo", { timeout: 5000 });
    await pag.evaluate(() => document.querySelector(".inb-ia").scrollIntoView({ block: "start" }));
    await foto("ia-resumo");
    await pag.click('[data-ia="extrair"]'); await pag.waitForSelector(".inb-ia-item", { timeout: 5000 });
    await pag.evaluate(() => { INBX.iaRev = { k: INBX.iaVer.k + "#0" }; inboxDesenhar(); document.querySelector(".inb-ia").scrollIntoView({ block: "start" }); });
    await foto("ia-extrair");
    await pag.click('[data-ia="resposta"]'); await pag.click(".inb-ia-painel .rac-btn, .inb-ia-painel .rk-btn"); await pag.waitForSelector(".inb-ia-rascunho", { timeout: 5000 });
    await pag.evaluate(() => document.querySelector(".inb-ia").scrollIntoView({ block: "start" }));
    await foto("ia-resposta");
    await pag.evaluate(() => { INBX.iaVer = null; inboxCompor("novo"); INBX.compor.para = "contato4@exemplo.com"; INBX.compor.modelos = true; inboxDesenhar(); document.querySelector(".inb-md-escolha").scrollIntoView({ block: "start" }); });
    await foto("compor-modelos");
    await pag.evaluate(() => { INBX.compor = null; inboxAbrirGerenciar(); document.querySelector(".inb-gc-assinatura").scrollIntoView({ block: "start" }); });
    await foto("gerenciar-assinaturas");
    await pag.evaluate(() => document.querySelector(".inb-gc-ia").scrollIntoView({ block: "start" }));
    await foto("gerenciar-ia");
  } finally { await fechar(); }
}
console.log(falhas ? "FALHAS: " + falhas : "OK: sem rolagem lateral, sem texto cortado, alvos ≥ 34 px");
process.exit(falhas ? 1 : 0);
