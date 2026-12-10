// Amazon · print da tela "Resumo do pedido" sem NF/XML: OCR e conferência da compra online.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

createRequire(import.meta.url)("../nucleo.js");
const N = globalThis.RACnucleo;
const PRINT = `Resumo do pedido
Pedido realizado 7 de dezembro de 2026 Nº do pedido 701-0880618-8309849
Enviar para
Rayner Carvalho
Forma de pagamento
Mastercard terminando em 3535
Exibir transações relacionadas
Resumo do pedido
Subtotal do(s) item(ns): R$ 23,50
Frete e manuseio: R$ 0,00
Total: R$ 23,50
Total geral: R$ 23,50
Entregue no dia 9 dezembro
Seu pedido foi entregue a um funcionário na portaria ou recepção.
Higienizador de Mãos em Espuma Infantil Bioclub, Sem
Álcool, 200ml | Mãos Limpinhas, Natural, Vegano,
Hipoalergênico, Mata Bactérias
Vendido por: FeRa Utilidades
Devolver produtos: Elegível até 16 de dezembro de 2026
R$23,50
Brasil
Cookies
Condições de Uso
Aviso de Privacidade`;

test("Amazon Resumo do pedido sem NF: extrai pedido, data, vendedor, produto, valores e pagamento", () => {
  const r = N.coLerTexto(PRINT, new Date(2026, 11, 10));
  assert.equal(r.loja, "amazon");
  assert.equal(r.numero, "701-0880618-8309849");
  assert.equal(r.data, "2026-12-07");
  assert.equal(r.vendedor, "FeRa Utilidades");
  assert.equal(r.itens.length, 1);
  assert.equal(r.itens[0].descricao, "Higienizador de Mãos em Espuma Infantil Bioclub, Sem Álcool, 200ml | Mãos Limpinhas, Natural, Vegano, Hipoalergênico, Mata Bactérias");
  assert.equal(r.itens[0].qtd, 1);
  assert.equal(r.itens[0].total, 23.5);
  assert.equal(r.itens[0].categoria, "Higiene e beleza");
  assert.deepEqual([r.subtotal, r.desconto, r.frete, r.taxas, r.total_pago], [23.5, null, 0, 0, 23.5]);
  assert.equal(r.pagamento, "Mastercard final 3535");
  assert.equal(r.chave_nfe, null);
  assert.equal(r.numero_nf, null);
  assert.equal(r.emitente, null);
  assert.equal(r.cnpj, null);
  assert.deepEqual(r.avisos, []);
  assert.equal(N.coConferir(r, { hoje: "2026-12-10" }).ok, true);
});

test("Amazon sem NF: não inventa item ou número fiscal quando o comprovante está incompleto", () => {
  const r = N.coLerTexto(PRINT.replace("Higienizador de Mãos em Espuma Infantil Bioclub, Sem\nÁlcool, 200ml | Mãos Limpinhas, Natural, Vegano,\nHipoalergênico, Mata Bactérias\nVendido por: FeRa Utilidades", "Vendido por: FeRa Utilidades"));
  assert.equal(r.numero, "701-0880618-8309849");
  assert.equal(r.itens.length, 0);
  assert.equal(r.chave_nfe, null);
});
