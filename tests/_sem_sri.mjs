// Auxiliar dos testes de navegador que SUBSTITUEM bibliotecas de CDN por versões falsas (page.route): o SRI do site (NUCLEO.SRI_LIBS) recusa, de propósito, qualquer conteúdo que não seja o da CDN.
// Estes testes desligam o SRI só na página do teste (o código do site não tem atalho); o SRI de verdade é provado em tests/sri_cdn.test.mjs, no navegador, com a CDN de verdade. Não é um teste.
const CODIGO = `Object.defineProperty(HTMLScriptElement.prototype, "integrity", { configurable: true, get() { return ""; }, set() {} });`;
export async function semSri(pag) { await pag.addInitScript(CODIGO); await pag.evaluate(CODIGO); }
