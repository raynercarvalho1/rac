// Validação visual · Evolução do Inbox, Lote 1 (19/12/2026): pílulas de caixa e marca da conta na lista unificada, De com as contas, gesto de deslizar (fundo da ação),
// barra Desfazer e o cartão "Nomes, cores e conta de envio". iPhone 16 Pro Max (440 × 956) e computador (1440), claro e escuro. Mede rolagem lateral, texto cortado e alvos < 34 px. TUDO FICTÍCIO.
// Uso: bash scripts/nuvem_testes.sh --node scripts/validacao_visual_inbox_contas.mjs <saida>
import fs from "node:fs";
import { abrir, pular } from "../tests/_timeline_comum.mjs";

if (pular) { console.log(pular); process.exit(0); }
const SAIDA = process.argv[2] || "inbox-contas-visual"; fs.mkdirSync(SAIDA, { recursive: true });
const C = ["11111111-1111-4111-8111-111111111111", "22222222-2222-4222-8222-222222222222", "33333333-3333-4333-8333-333333333333", "44444444-4444-4444-8444-444444444444"];
const P = (n) => "aaaaaaaa-0000-4000-8000-0000000000" + n;
const contas = [["Profissional", "icloud", "profissional@icloud.example"], ["Pessoal", "gmail", "pessoal.nome.sobrenome@gmail.example"], ["Outlook", "outlook", "dono@outlook.example"], ["Antigo", "gmail", "antigo@gmail.example"]]
  .map(([apelido, provedor, endereco], i) => ({ id: C[i], apelido, provedor, endereco, estado: "conectada", criado_em: "2026-11-0" + (i + 1), notificar: true, sync_auto: true }));
const pastas = C.flatMap((c, i) => [{ id: P("a" + i), conta_id: c, nome_externo: "INBOX", nome_exibicao: "Caixa de entrada", uso: "entrada", total: 20, nao_lidas: [3, 12, 0, 1][i] },
  { id: P("b" + i), conta_id: c, nome_externo: "Archive", nome_exibicao: "Arquivo", uso: "arquivo", total: 5, nao_lidas: 0 }, { id: P("c" + i), conta_id: c, nome_externo: "Trash", nome_exibicao: "Lixeira", uso: "lixo", total: 1, nao_lidas: 0 }]);
const nomes = ["Banco Exemplo", "Maria Oliveira", "Loja Fictícia", "Escola da Olivia", "Condomínio Residencial Jardim das Flores", "Carlos Souza", "Companhia Aérea Exemplo", "Farmácia"];
const msgs = nomes.map((n, k) => ({ id: "dddddddd-0000-4000-8000-0000000000" + String(10 + k), conta_id: C[k % 4], pasta_id: P("a" + (k % 4)), uid: k + 1, uidvalidity: 7, recebida_em: new Date(Date.now() - k * 4 * 3600e3).toISOString(),
  assunto: "Assunto de exemplo número " + (k + 1) + " com um texto razoavelmente longo", remetente_nome: n, remetente_endereco: "contato" + k + "@exemplo.com", destinatarios: [], lida: k > 2, sinalizada: k === 1, respondida: false, tamanho: 2000, anexo_provavel: k === 2, message_id: "<m" + k + "@exemplo.com>" }));
const TAB = { inbox_contas: contas, inbox_pastas: pastas, inbox_credenciais: C.map((c) => ({ conta_id: c, estado: "ativa" })), inbox_mensagens_ref: msgs, inbox_sincronizacao: [] };
let falhas = 0;
const medir = (pag) => pag.evaluate(() => {
  const d = document.documentElement, r = { lateral: d.scrollWidth > d.clientWidth + 1, cortado: [], pequeno: [] };
  document.querySelectorAll(".inb-de-opc .inb-conta-marca-txt, .inb-desfazer-txt, .inb-sw-txt, .inb-gc-ident-tit .inb-conta-marca-txt").forEach((e) => { if (e.scrollWidth > e.clientWidth + 1) r.cortado.push(e.textContent.slice(0, 30)); });
  document.querySelectorAll(".inb-chip-conta, .inb-de-opc, .inb-desfazer button, .inb-gc-cor, .inb-sw").forEach((b) => { const q = b.getBoundingClientRect(); if (q.width && q.height && (q.height < 34 || q.width < 34)) r.pequeno.push((b.textContent || b.className).slice(0, 20) + " " + Math.round(q.width) + "x" + Math.round(q.height)); });
  return r; });
for (const tema of ["light", "dark"]) for (const [nome, w, h] of [["iphone", 440, 956], ["pc", 1440, 900]]) {
  const { pag, erros, fechar } = await abrir({ tabelas: TAB }, { hash: "#inbox", largura: w, altura: h, tema, papel: "dono" });
  try {
    await pag.waitForSelector(".inb-linha", { timeout: 15000 });
    await pag.evaluate((C) => { window.PESSOAL.inboxContas = { padrao: C[1], semSugestao: [C[3]] };
      SB.functions.invoke = (fn, o) => { const b = o.body; if (b.operacao === "organizar_mensagem") return Promise.resolve({ data: { ok: true, resultado: "aplicada", acao: b.acao, cache: "atualizado", destino_pasta_id: "aaaaaaaa-0000-4000-8000-0000000000b0" }, error: null }); return Promise.resolve({ data: { ok: true }, error: null }); };
      inboxDesenhar(); }, C);
    const foto = async (etapa) => { const m = await medir(pag); if (m.lateral || m.cortado.length || m.pequeno.length || erros.length) { falhas++; console.log("FALHA", tema, nome, etapa, JSON.stringify(m), erros); } await pag.screenshot({ path: `${SAIDA}/${tema}-${nome}-${etapa}.png` }); };
    await foto("lista-unificada");
    /* gesto em andamento: a linha anda e o fundo mostra Arquivar (o mesmo caminho dos eventos do dedo) */
    await pag.evaluate(() => { const b = document.querySelectorAll(".inb-gesto>.inb-linha")[1]; const r = b.getBoundingClientRect(), y = r.top + r.height / 2, x = r.right - 30;
      const ev = (t, cx) => b.dispatchEvent(new PointerEvent(t, { pointerId: 7, pointerType: "touch", clientX: cx, clientY: y, bubbles: true }));
      ev("pointerdown", x); ev("pointermove", x - 20); ev("pointermove", x - 110); });
    await foto("gesto-arquivar");
    await pag.evaluate(() => { const b = document.querySelectorAll(".inb-gesto>.inb-linha")[1]; const r = b.getBoundingClientRect(); b.dispatchEvent(new PointerEvent("pointerup", { pointerId: 7, pointerType: "touch", clientX: r.right - 140, clientY: r.top + 5, bubbles: true })); });
    await pag.waitForSelector(".inb-desfazer", { timeout: 5000 });
    await foto("desfazer");
    await pag.evaluate(() => { INBX.desfazer = null; inboxCompor("novo"); });
    await pag.waitForSelector(".inb-de-opc");
    await foto("compor-de");
    await pag.evaluate(() => { INBX.compor = null; inboxAbrirGerenciar(); });
    await pag.waitForSelector(".inb-gc-identidades");
    await pag.evaluate(() => document.querySelector(".inb-gc-identidades").scrollIntoView());
    await foto("gerenciar-identidade");
  } finally { await fechar(); }
}
console.log(falhas ? "FALHAS: " + falhas : "OK: sem rolagem lateral, sem texto cortado, alvos ≥ 34 px");
process.exit(falhas ? 1 : 0);
