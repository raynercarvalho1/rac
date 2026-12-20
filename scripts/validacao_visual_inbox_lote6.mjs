// Validação visual · Evolução do Inbox, Lote 6 (20/12/2026): cartão "No RAC" (contexto de outros módulos) na leitura, com a busca dos provedores simulada.
// iPhone 16 Pro Max (440 × 956) e computador (1440), claro e escuro. Mede rolagem lateral, texto cortado e alvos < 34 px. TUDO FICTÍCIO.
// Uso: bash scripts/nuvem_testes.sh --node scripts/validacao_visual_inbox_lote6.mjs <saida>
import fs from "node:fs";
import { abrir, pular } from "../tests/_timeline_comum.mjs";

if (pular) { console.log(pular); process.exit(0); }
const SAIDA = process.argv[2] || "inbox-lote6-visual"; fs.mkdirSync(SAIDA, { recursive: true });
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
pastas.push({ id: P("d1"), conta_id: C[1], nome_externo: "Label_1", nome_exibicao: "Clientes e fornecedores", uso: "outra", total: 3, nao_lidas: 0 });
msgs.forEach((m, k) => { if (m.conta_id === C[1]) { m.marcadores = ["Label_1", "CATEGORY_UPDATES"]; m.importante = k % 2 === 1; } if (m.conta_id === C[2]) { m.marcadores = ["Projeto com nome comprido de exemplo", "Financeiro"]; m.importante = true; } if (k % 3 === 0) m.anexo_provavel = true; });
msgs[0].assunto = "Seu boleto vence amanhã: pague até o fim do dia"; msgs[4].assunto = "Fatura do condomínio de novembro com vencimento próximo"; msgs[6].remetente_endereco = "noreply@aerea.example";
msgs[0].assunto = "Seu pedido #2000012345678 foi enviado e chega na segunda-feira"; msgs[0].remetente_nome = "Loja Fictícia de Eletrodomésticos"; msgs[0].remetente_endereco = "vendas@lojaficticia.example";
const medir = (pag) => pag.evaluate(() => {
  const d = document.documentElement, r = { lateral: d.scrollWidth > d.clientWidth + 1, cortado: [], pequeno: [] };
  document.querySelectorAll(".inb-ctx-topo, .inb-ctx-txt b, .inb-ctx-mot, .inb-ctx-meta").forEach((e) => { if (e.scrollWidth > e.clientWidth + 1) r.cortado.push(e.className + ": " + e.textContent.slice(0, 40)); });
  document.querySelectorAll(".inb-ctx-item").forEach((b) => { const q = b.getBoundingClientRect(); if (q.width && q.height && q.height < 44) r.pequeno.push(b.className + " " + Math.round(q.width) + "x" + Math.round(q.height)); });
  if (!document.querySelector(".inb-ctx")) r.cortado.push("sem o cartão No RAC");
  return r; });
let falhas = 0;
for (const tema of ["light", "dark"]) for (const [nome, w, h] of [["iphone", 440, 956], ["pc", 1440, 900]]) {
  const { pag, erros, fechar } = await abrir({ tabelas: TAB }, { hash: "#inbox", largura: w, altura: h, tema, papel: "dono" });
  try {
    await pag.waitForSelector(".inb-linha", { timeout: 15000 });
    await pag.evaluate(() => {
      SB.functions.invoke = (fn, o) => { const b = o.body;
        if (b.operacao === "buscar_mensagens") return Promise.resolve({ data: { ok: true, ids: [] }, error: null });
        if (b.operacao === "ler_mensagem") return Promise.resolve({ data: { ok: true, mensagem: { texto: "Olá! Seu pedido foi enviado.", formato: "texto", truncado: false, anexos: [] } }, error: null });
        return Promise.resolve({ data: { ok: true }, error: null }); };
      const it = (id, dominio, origem, titulo, resumo, link, categoria) => ({ id, dominio, origem, titulo, resumo, link, quando: "2026-12-12", tipo: dominio + ".item", categoria, espaco: "pessoal", externo: false });
      window.precisa = () => Promise.resolve(); SB.rpc = () => Promise.resolve({ data: [{ id: "e1", tipo: "pessoal" }], error: null });
      window.provBuscar = (op) => Promise.resolve({ parcial: false, itens: /2000012345678/.test(op.texto) ? [it("n1", "fiscal", "Central Fiscal", "Nota fiscal da Loja Fictícia de Eletrodomésticos com um nome comprido", "R$ 1.299,90 · 3 itens", "#fiscal", "compras")]
        : /loja/.test(op.texto) ? [it("n1", "fiscal", "Central Fiscal", "Nota fiscal da Loja Fictícia de Eletrodomésticos com um nome comprido", "R$ 1.299,90 · 3 itens", "#fiscal", "compras"), it("a1", "agenda", "Agenda", "Entrega da geladeira", "Segunda-feira, 9h às 18h", "#agenda", "agenda"), it("l1", "lembretes", "Lembretes", "Conferir a garantia", "", "#lembretes", "lembretes")] : [] });
      inboxDesenhar(); });
    const foto = async (etapa) => { await pag.waitForTimeout(300); const m = await medir(pag); if (m.lateral || m.cortado.length || m.pequeno.length || erros.length) { falhas++; console.log("FALHA", tema, nome, etapa, JSON.stringify(m), erros); } await pag.screenshot({ path: `${SAIDA}/${tema}-${nome}-${etapa}.png` }); };
    await pag.evaluate(() => inboxAbrirMsg("dddddddd-0000-4000-8000-000000000010")); await pag.waitForSelector(".inb-ctx", { timeout: 5000 });
    await pag.evaluate(() => document.querySelector(".inb-ctx").scrollIntoView({ block: "center" }));
    await foto("leitura-no-rac");
  } finally { await fechar(); }
}
console.log(falhas ? "FALHAS: " + falhas : "OK: sem rolagem lateral, sem texto cortado, itens ≥ 44 px");
process.exit(falhas ? 1 : 0);
