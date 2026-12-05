import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../privacidade.html", import.meta.url), "utf8");
const app = readFileSync(new URL("../index.html", import.meta.url), "utf8");

test("política pública identifica o RAC e a data de revisão", () => {
  assert.match(html, /Política de Privacidade/);
  assert.match(html, /Dia a Dia RAC/);
  assert.match(html, /5 de dezembro de 2026/);
});

test("política explica OAuth, Gmail, Vault, uso limitado e revogação", () => {
  for (const termo of [/OAuth/, /Gmail/, /token de atualização/, /cofre de segredos/, /publicidade/, /treinar modelos/, /Política de Dados do Usuário dos Serviços de API do Google/, /myaccount\.google\.com\/permissions/]) {
    assert.match(html, termo);
  }
});

test("política oferece contato e acesso de retorno ao RAC", () => {
  assert.match(html, /mailto:rayner\.a\.carvalho@gmail\.com/);
  assert.match(html, /href="\.\/"[^>]*>← Voltar ao Dia a Dia RAC/);
});

test("página inicial oferece link público para a política", () => {
  assert.match(app, /href="\.\/privacidade\.html">Política de Privacidade/);
});
