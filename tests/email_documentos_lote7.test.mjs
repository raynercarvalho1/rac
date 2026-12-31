// Lote 7 da auditoria (20/12/2026): assinaturas e viagens pelo e-mail (cartão "Do seu e-mail" da Agenda, só o dono) e garantias pelas notas (Documentos, dono e casa).
// Regras puras do NUCLEO (assDetectar, assPreco, assSubiu, viaDetectar, viaDatas, garCandidatos) e travas de código: sem IA, sem cartão nem banco,
// e cada gravação só com o toque da pessoa e com Desfazer (lembrete na Agenda, álbum em Memórias, garantia nos Documentos).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";

createRequire(import.meta.url)("../nucleo.js");
const N = globalThis.RACnucleo;
const ler = (a) => fs.readFileSync(new URL("../" + a, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const J = (x) => JSON.parse(JSON.stringify(x));
const HOJE = "2026-12-20";
const M = (i, d, a, e, n) => ({ id: "m" + i, recebida_em: d + "T10:00:00Z", assunto: a, remetente_endereco: e, remetente_nome: n });

test("assDetectar: recibos por serviço, ritmo mensal e próxima renovação; banco, cartão e compra avulsa ficam de fora", () => {
  const ms = [M(1, "2026-10-31", "Your receipt from Anthropic, PBC #1", "invoice@mail.anthropic.com", "Anthropic, PBC"), M(2, "2026-11-30", "Your receipt from Anthropic, PBC #2", "invoice@mail.anthropic.com", "Anthropic, PBC"),
    M(3, "2026-11-09", "Sua assinatura está expirando", "no_reply@email.apple.com", "Apple"), M(4, "2026-11-21", "Seu recibo de pedido do Google Play", "googleplay-noreply@google.com", "Google Play"),
    M(5, "2026-12-15", "Pague seu cartão, a fatura vence em 17/dezembro", "a@mercadopago.com.br", "MP"), M(6, "2026-12-13", "Obrigado pela sua compra", "a@zara.com", "Zara"),
    M(7, "2026-12-09", "Pagamento confirmado da sua fatura", "a@meuneon.com.br", "Neon"), M(8, "2026-10-15", "Sua compra está a caminho", "a@mercadolivre.com.br", "ML")];
  const r = N.assDetectar(ms, [], HOJE);
  assert.deepEqual(J(r.map((x) => [x.nome, x.estado, x.ritmo, x.recibos, x.proxima])), [["Anthropic", "assinatura", "mensal", 2, "2026-12-30"], ["Apple", "assinatura", null, 0, null], ["Google Play", "possivel", null, 1, null]]);
  assert.equal(r[0].dominio, "anthropic.com", "prefixo de envio (mail.) sai do domínio");
  assert.deepEqual(J(N.assDetectar(ms, ["anthropic.com"], HOJE).map((x) => x.nome)), ["Apple", "Google Play"], "'Não é assinatura' tira o serviço");
  assert.equal(N.assDetectar([M(1, "2026-01-05", "Your receipt", "a@x.com", "X"), M(2, "2026-02-04", "Your receipt", "a@x.com", "X")], [], HOJE)[0].proxima, "2026-12-31", "renovação passada avança pelo ritmo até hoje ou depois");
});

test("assPreco e assSubiu: o valor do recibo (prefere a linha de total) e o aviso de preço que subiu na mesma moeda", () => {
  assert.deepEqual(J(N.assPreco("Subtotal US$ 18,00\nTax $2.00\nTotal charged: US$20.00")), { moeda: "USD", valor: 20 });
  assert.deepEqual(J(N.assPreco("Valor: R$ 1.234,56")), { moeda: "BRL", valor: 1234.56 });
  assert.equal(N.assPreco("sem valor nenhum"), null);
  assert.deepEqual(J(N.assSubiu([{ data: "2026-11-01", moeda: "BRL", valor: 21.9 }, { data: "2026-12-01", moeda: "BRL", valor: 23.9 }])), { de: 21.9, para: 23.9, moeda: "BRL" });
  assert.equal(N.assSubiu([{ data: "2026-11-01", moeda: "USD", valor: 20 }, { data: "2026-12-01", moeda: "BRL", valor: 100 }]), null, "moedas diferentes não comparam");
  assert.equal(N.assSubiu([{ data: "2026-11-01", moeda: "BRL", valor: 23.9 }, { data: "2026-12-01", moeda: "BRL", valor: 21.9 }]), null, "baixou: sem aviso");
});

test("viaDetectar e viaDatas: reserva, check-in e embarque (sem promoção nem cancelamento); datas futuras do texto em ordem", () => {
  const ms = [M(1, "2026-12-01", "Reserva confirmada: Pousada X", "noreply@booking.com"), M(2, "2026-12-01", "Promoção de passagens", "a@latam.com"), M(3, "2026-12-01", "Seu cartão de embarque", "a@voegol.com.br"),
    M(4, "2026-12-01", "Reserva cancelada", "a@booking.com"), M(5, "2026-12-01", "Seu voo para Recife", "a@latam.com")];
  assert.deepEqual(N.viaDetectar(ms, []).map((m) => m.id), ["m1", "m3", "m5"]);
  assert.deepEqual(N.viaDetectar(ms, ["m1"]).map((m) => m.id), ["m3", "m5"], "viagem resolvida sai");
  assert.deepEqual(N.viaDatas("Ida 12/01/2027, volta 20 de janeiro de 2027; emitido em 10/12/2026; 31/02/2027 não existe", HOJE), ["2027-01-12", "2027-01-20"]);
});

test("garCandidatos: duráveis das notas do último ano, sem os já guardados; garantia sugerida de 1 ano", () => {
  const its = [{ id: "i1", nota_id: "n", descricao: "Britania Sanduicheira e Grill Press 127V", data: "2026-11-05", unitario: 90, loja: "Amazon" }, { id: "i2", descricao: "Fralda Pampers", data: "2026-11-05", unitario: 155 },
    { id: "i3", descricao: "Cabo USB para celular", data: "2026-11-05", unitario: 40 }, { id: "i4", descricao: "Air Fryer 4L", data: "2026-12-01", unitario: 349.9 }, { id: "i5", descricao: "Notebook", data: "2025-01-01", unitario: 3000 }];
  assert.deepEqual(J(N.garCandidatos(its, [], HOJE).map((x) => [x.id, x.garantiaAte])), [["i4", "2027-12-01"], ["i1", "2027-11-05"]], "fralda, cabo e nota velha ficam de fora");
  assert.deepEqual(N.garCandidatos(its, [{ dados: { notaItem: "i4" } }], HOJE, ["i1"]).map((x) => x.id), [], "já guardado ou 'Não precisa' sai");
});

test("o cartão do e-mail: só o dono, sem IA, sem gravar no banco além do álbum; lembrete e álbum com Desfazer", () => {
  const c = ler("js/assinaturas.js"), ag = ler("js/agenda.js");
  assert.match(ag, /if\(typeof precisa==="function"&&isOwner\(\)\)\{var mail=h\("div",\{class:"ag-email"\}\);dir\.appendChild\(mail\);precisa\(\["assinaturas"\]\)/);
  assert.match(c, /function asgCartao\(alvo\)\{if\(!alvo\|\|!isOwner\(\)\)return;/);
  assert.doesNotMatch(c, /racIA|\.update\(|\.upsert\(|bancoOuFila/, "sem IA e sem outras gravações");
  assert.equal((c.match(/\.insert\(/g) || []).length, 1, "a única inserção é o álbum");
  assert.match(c, /SB\.from\("mem_albuns"\)\.insert\(\{espaco_id:esp,nome:nomeAlb\}\)/);
  assert.match(c, /SB\.from\("mem_albuns"\)\.delete\(\)\.eq\("id",aid\)/, "Desfazer do álbum");
  assert.match(c, /pessoalGravar\("lembretes",\(PESSOAL\.lembretes\|\|\[\]\)\.filter\(function\(x\)\{return x\.id!==id\}\)\)/, "Desfazer do lembrete");
  assert.match(c, /inboxChamar\("ler_mensagem"/, "o valor e as datas vêm do texto do e-mail pelo serviço do Inbox");
  assert.match(c, /fila=fila\.slice\(0,8\)/, "no máximo 8 leituras por vez");
});

test("garantias: dono e casa; grava só com o toque (registro de Documentos com Desfazer); 'Não precisa' fica no aparelho", () => {
  const g = ler("js/garantias.js"), f = ler("js/familia.js");
  assert.match(f, /if\(F\.docs\)\{var garBox=h\("div",\{class:"gar-box"\}\);root\.appendChild\(garBox\);precisa\(\["garantias"\]\)/);
  assert.match(g, /bancoOuFila\(\{t:"registros",acao:"insert",dados:\{id:id,quem:"docs",tipo:"garantia"/);
  assert.match(g, /bancoOuFila\(\{t:"registros",acao:"delete",id:id\}\)/);
  assert.doesNotMatch(g, /pessoalGravar|racIA|isOwner/, "a casa usa igual e não grava a preferência do dono");
  assert.match(ler("js/app.js"), /assinaturas:\["kit","inbox-servico"\],garantias:\["kit"\],"minhas-assinaturas":\["kit","graficos","assinaturas"\]/);
  assert.match(ler("sw.js"), /"\.\/js\/assinaturas\.js","\.\/js\/garantias\.js"/);
});

test("manual do produto: a busca leva só o nome limpo; botão no cartão da nota e na garantia guardada (nada é gravado)", () => {
  const u = (x) => { const r = N.garManualUrl(x); return r && decodeURIComponent(r.split("?q=")[1]); };
  assert.equal(u("LAVADORA BRASTEMP BWK12AB 12KG 127V 7891129234567 1 UN"), "manual do usuário LAVADORA BRASTEMP BWK12AB 12KG pdf"); assert.equal(u("Garantia da geladeira"), "manual do usuário geladeira pdf");
  assert.equal(u("Celular X1 123.456.789-09 (11) 91234-5678 356938035643809"), "manual do usuário Celular X1 pdf", "sem CPF, telefone nem IMEI"); assert.equal(u("TV 55 " + "3526".repeat(11)), "manual do usuário TV 55 pdf");
  assert.equal(u("Furadeira 127V/220V"), "manual do usuário Furadeira pdf"); assert.equal(u("Garantia"), null);
  assert.equal(u(""), null); assert.equal(u(null), null);
  assert.match(ler("js/garantias.js"), /garManual\(x\.titulo\)/); assert.match(ler("js/familia.js"), /r\.quem==="docs"&&r\.tipo==="garantia"\?NUCLEO\.garManualUrl/);
});
