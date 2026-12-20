// Integridade da Central de Compras (auditoria de 20/12/2026): regras puras do núcleo (nfMesmoNumero, nfEmitParecido, nfDuplicidade com o número,
// cintAuditar, cintRepetidas) e o texto da tela de revisão. Dados fictícios, sem banco e sem rede.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";

createRequire(import.meta.url)("../nucleo.js");
const N = globalThis.RACnucleo;
const ler = (a) => fs.readFileSync(new URL("../" + a, import.meta.url), "utf8");
const A = "aaaaaaaa-0000-4000-8000-000000000001", B = "bbbbbbbb-0000-4000-8000-000000000002", M = "mmmmmmmm";

test("nfEmitParecido e nfMesmoNumero: a mesma nota lida duas vezes (outra data, série ausente, nome escrito diferente)", () => {
  assert.equal(N.nfEmitParecido("RAIADROGASIL SA", "Raia Drogasil S/A"), true);
  assert.equal(N.nfEmitParecido("RAIADROGASIL SA", "MERCADO EXEMPLO"), false);
  assert.equal(N.nfEmitParecido("", "RAIA"), false);
  const nova = { numero: "69655", serie: null, modelo: "65", valores: { total: 47.78 }, emitente: { nome: "RAIADROGASIL SA", cnpj: null }, data_emissao: "2026-12-19" };
  const gravada = { numero: "069655", serie: "88", modelo: "65", valor_total: "47.78", emitente_nome: "RAIADROGASIL SA", emitente_cnpj: null, data_emissao: "2026-12-16" };
  assert.equal(N.nfMesmoNumero(nova, gravada), true, "data diferente não salva a duplicata");
  assert.equal(N.nfMesmoNumero({ ...nova, serie: "12" }, gravada), false, "séries conhecidas e diferentes: outra nota");
  assert.equal(N.nfMesmoNumero({ ...nova, valores: { total: 47.9 } }, gravada), false, "outro valor");
  assert.equal(N.nfMesmoNumero({ ...nova, numero: null }, gravada), false, "sem número nunca confirma");
  assert.equal(N.nfMesmoNumero({ ...nova, emitente: { nome: "RAIADROGASIL SA", cnpj: "11222333000181" } }, { ...gravada, emitente_cnpj: "11444777000161" }), false, "CNPJs diferentes: lojas diferentes da rede");
});

test("nfDuplicidade: sem chave e sem CNPJ, o número + valor + emitente confirma a duplicidade e bloqueia a gravação", () => {
  const nota = { numero: "69655", serie: null, modelo: "65", valores: { total: 47.78, a_pagar: 47.78 }, emitente: { nome: "RAIADROGASIL SA" }, data_emissao: "2026-12-19", situacao: "pendente" };
  const dup = N.nfDuplicidade(nota, { notas: [{ id: A, numero: "69655", serie: "88", modelo: "65", valor_total: 47.78, emitente_nome: "RAIADROGASIL SA", data_emissao: "2026-12-16", situacao: "pendente" }] }, {});
  assert.equal(dup.duplicada, true); assert.match(dup.achados[0].motivo, /mesmo número, valor e emitente/);
  /* antes desta auditoria só valia com CNPJ; estabelecimento + data + valor continuam só "possível" */
  const pos = N.nfDuplicidade({ ...nota, numero: "1" }, { notas: [{ id: A, numero: "2", valor_total: 47.78, emitente_nome: "RAIADROGASIL SA", data_emissao: "2026-12-19" }] }, {});
  assert.equal(pos.duplicada, false); assert.equal(pos.possivel_duplicada, true);
  /* a compra do Mercado com o mesmo número, valor e estabelecimento: aviso de que a compra já existe */
  const m = N.nfDuplicidade(nota, { mercado: [{ id: B, data: "2026-12-16", numero: "69655", total: 47.78, mercados: { nome: "Raiadrogasil" } }] }, {});
  assert.equal(m.vinculo_sugerido.modulo, "mercado"); assert.equal(m.vinculo_sugerido.nivel, "confirmada");
  /* a mensagem do banco quando a função barra pelo número */
  const r = N.nfResultadoConfirmar({ gravada: false, fiscal: { duplicada: true, resultado: "duplicada", motivo: "numero", id: A }, nota_id: A, entrada: { estado: "concluida" } }, nota);
  assert.equal(r.estado, "duplicada"); assert.match(r.texto, /mesmo número, valor e estabelecimento/); assert.match(r.texto, /já está lançada no Mercado/);
});

const compra = (id, data, o = {}) => ({ id, data, numero: "69655", total: 47.78, fonte: "foto", created_at: "2026-12-19T20:38:37Z", mercado_id: M, mercado: "Raiadrogasil", ...o });
const item = (nota_id, o = {}) => ({ nota_id, descricao: "COMB ISO 100MG 30 ML", quantidade: 1, valor_total: 47.78, desconto: 8.43, ...o });

test("cintAuditar: o caso real (mesmo número, mesmos itens, a mesma foto, datas diferentes) é duplicidade confirmada e o valor contado duas vezes aparece", () => {
  const d = { compras: [compra(A, "2026-12-16"), compra(B, "2026-12-19", { created_at: "2026-12-19T21:14:51Z" })], itens: [item(A), item(B)],
    fiscais: [{ id: "f1", numero: "69655", modelo: "65", valor_total: 47.78, emitente_nome: "RAIADROGASIL SA", data_emissao: "2026-12-16", criado_em: "1" }, { id: "f2", numero: "69655", serie: "88", modelo: "65", valor_total: 47.78, emitente_nome: "RAIADROGASIL SA", data_emissao: "2026-12-19", criado_em: "2" }],
    entradas: [{ nota_id: "f1", estado: "concluida", mercado_nota_id: A }, { nota_id: "f2", estado: "concluida", mercado_nota_id: B }],
    docs: [{ nota_id: "f1", nome: "IMG_8597.jpeg", tamanho: 3153582 }, { nota_id: "f2", nome: "IMG_8597.jpeg", tamanho: 3153582 }] };
  const R = N.cintAuditar(d);
  assert.equal(R.analisados.compras, 2); assert.equal(R.contagem.confirmada, 1); assert.equal(R.a_conferir, 1); assert.equal(R.valor_em_duplicidade, 47.78);
  const a = R.achados[0]; assert.equal(a.tipo, "compra_repetida"); assert.equal(a.par, N.cintPar(A, B));
  assert.ok(a.evidencias.some((e) => /mesma foto/.test(e)) && a.evidencias.some((e) => /datas diferentes/.test(e)));
  assert.ok(!R.achados.some((x) => x.tipo === "nf_repetida"), "as notas fiscais repetidas já estão no par de compras (não conta duas vezes)");
  assert.ok(R.achados.some((x) => x.nivel === "datas" && x.tipo === "nf_x_compra_data") === false, "a data da nota e a da compra de cada lado batem");
  /* decidido pelo dono: some da lista */
  const R2 = N.cintAuditar({ ...d, revisoes: [{ par: N.cintPar(A, B), decisao: "legitima" }] }); assert.equal(R2.a_conferir, 0);
  const R3 = N.cintAuditar({ ...d, revisoes: [{ par: N.cintPar(A, B), decisao: "desfeita" }] }); assert.equal(R3.a_conferir, 1, "decisão desfeita reabre o caso");
});

test("cintAuditar: estabelecimento + data + valor sozinhos nunca confirmam; números diferentes são 'parecidas'", () => {
  const R = N.cintAuditar({ compras: [compra(A, "2026-12-10", { numero: "100" }), compra(B, "2026-12-10", { numero: "101" })], itens: [item(A), item(B)] });
  assert.equal(R.contagem.confirmada + R.contagem.provavel, 0); assert.equal(R.contagem.semelhante, 1);
  const R2 = N.cintAuditar({ compras: [compra(A, "2026-12-10", { numero: null }), compra(B, "2026-12-11", { numero: null })], itens: [item(A), item(B, { descricao: "OUTRA COISA" })] });
  assert.equal(R2.contagem.confirmada + R2.contagem.provavel, 0, "itens diferentes, sem número: só parecidas");
  const R3 = N.cintAuditar({ compras: [compra(A, "2026-12-10", { numero: null }), compra(B, "2026-12-11", { numero: null })], itens: [item(A), item(B)] });
  assert.equal(R3.contagem.provavel, 1, "mesmos itens, sem número, 1 dia: provável (o dono decide)");
  const R4 = N.cintAuditar({ compras: [compra(A, "2026-10-10"), compra(B, "2026-12-11", { total: 50 })], itens: [item(A), item(B, { valor_total: 50 })] });
  assert.equal(R4.achados.filter((x) => x.tipo === "compra_repetida").length, 0, "outro valor: nada");
});

test("cintAuditar: valores, datas e dados incompletos; nota fiscal repetida fora do Mercado", () => {
  const R = N.cintAuditar({ compras: [compra(A, "2026-12-16", { total: 50 }), compra(B, "2026-12-30", { total: 10, numero: "2", created_at: "2026-12-19T10:00:00Z" }), compra("c", "2026-11-01", { total: 5, numero: "3", mercado_id: "x" })],
    itens: [item(A), item(B, { valor_total: 10 })],
    fiscais: [{ id: "f1", numero: "9", modelo: "65", valor_total: 21.89, emitente_nome: "TAUSTE SUPERMERCADOS LTDA", data_emissao: "2026-11-05", criado_em: "1", valor_a_pagar: 21.89 },
      { id: "f2", numero: "9", serie: "32", modelo: "65", emitente_cnpj: "65897910001489", valor_total: 21.89, emitente_nome: "TAUSTE SUPERMERCADOS LTDA", data_emissao: "2026-11-05", criado_em: "2" },
      { id: "f3", numero: "77", modelo: "55", valor_total: 30, chave: "3".repeat(44), emitente_nome: "LOJA", data_emissao: "2026-11-01", criado_em: "3" },
      { id: "f4", numero: "78", modelo: "55", valor_total: 31, emitente_nome: "LOJA", data_emissao: "2026-11-01", criado_em: "4" }],
    entradas: [{ nota_id: "f1", estado: "ja_no_mercado", mercado_nota_id: "c" }], online: [{ chave_nfe: "3".repeat(44) }] });
  const tipos = R.achados.map((x) => x.tipo);
  assert.ok(tipos.includes("total_itens"), "total ≠ soma dos itens"); assert.ok(tipos.includes("data_futura")); assert.ok(tipos.includes("sem_itens"));
  const nf = R.achados.find((x) => x.tipo === "nf_repetida"); assert.ok(nf); assert.equal(nf.mantida, "f1"); assert.equal(nf.repetida, "f2"); assert.equal(nf.pode_ligar, true);
  assert.ok(tipos.includes("nf_x_compra_valor"), "nota fiscal 21,89 × compra 5,00");
  const soltas = R.achados.filter((x) => x.tipo === "nf_sem_compra").map((x) => x.fiscais[0].id);
  assert.deepEqual(soltas, ["f4"], "a coberta por pedido online (chave) e a repetida não são 'sem compra'");
});

test("cintRepetidas (aviso do Resumo): pares do Mercado com o mesmo estabelecimento, número e valor; decisão do dono tira o aviso", () => {
  const c = (nota_id, numero, valor) => ({ fonte: "nota", nota_id, numero_nf: numero, estabelecimento: "Raiadrogasil", valor });
  assert.deepEqual(N.cintRepetidas([c(A, "69655", 47.78), c(B, "69655", 47.78)]), { n: 1, valor: 47.78 });
  assert.equal(N.cintRepetidas([c(A, "69655", 47.78), c(B, "69656", 47.78)]).n, 0);
  assert.equal(N.cintRepetidas([c(A, "69655", 47.78), c(B, "69655", 47.78)], [{ par: N.cintPar(A, B), decisao: "legitima" }]).n, 0);
  assert.equal(N.cintRepetidas([{ ...c(A, "1", 5), fonte: "online" }, c(B, "1", 5)]).n, 0, "só compras do Mercado");
});

test("tela: a revisão fica no ⋯ Mais da Central, usa o Design System, nunca apaga sozinha, e o Resumo avisa", () => {
  const s = ler("mercado.js");
  assert.match(s, /\["integridade", "Conferir repetidas e inconsistências"\]/); assert.match(s, /integridade: viewIntegridade/);
  assert.match(s, /function viewIntegridade\(body\)[\s\S]*rkEstado\("carregando"[\s\S]*rkEstado\("ok"[\s\S]*rkEstado\("erro"/, "estados carregando, vazio/ok e erro");
  assert.match(s, /compras_repetida_arquivar[\s\S]*compras_repetida_legitima[\s\S]*compras_nf_repetida[\s\S]*compras_revisao_desfazer/);
  assert.match(s, /Confirmar: manter esta e arquivar/, "arquivar pede um segundo toque");
  assert.ok(!/from\("(notas|itens)"\)\.delete/.test(s.slice(s.indexOf("Integridade (auditoria"), s.indexOf("function viewResumo"))), "a tela não apaga direto: só o banco arquiva, com cópia");
  assert.match(s, /resAvisoRepetidas\(body\)/);
  assert.doesNotMatch(ler("js/rotas.js"), /id:"mercado"[^\n]*mods:/, "a rota da Central não muda (o kit carrega sob demanda)");
  assert.match(ler("mercado.js"), /precisa\(\["kit"\]\)/, "a tela de integridade e o aviso carregam o kit sob demanda");
  assert.match(ler("js/fiscal.js"), /fxLer\("notas_fiscais",NF,"numero",num\)/, "a conferência antes de enviar também procura pelo número");
});
