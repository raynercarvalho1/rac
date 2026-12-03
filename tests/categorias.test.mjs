// Registros e ícones por categoria (padrão global do RAC; docs/design-system.md, "Registros e ícones por categoria"):
// a REGRA (NUCLEO.catDe, só metadados reais, nunca o título), o DESENHO (um ícone SVG por categoria em js/categorias.js), as CORES (tokens --rac-cat-* nos dois temas, contraste do glifo sobre a caixa)
// e o que cada rota declara (campo "cat" do registro de rotas). Sem navegador: o que precisa de tela está em tests/registros_visual.test.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { createRequire } from "node:module";

const raiz = new URL("../", import.meta.url);
const ler = (a) => fs.readFileSync(new URL(a, raiz), "utf8");
createRequire(import.meta.url)("../nucleo.js");
const N = globalThis.RACnucleo;
const css = ler("css/rac.css").replace(/\r\n/g, "\n");

const CHAVES = ["saude", "esportes", "animais", "educacao", "financas", "compras", "veiculos", "agenda", "documentos", "carreira", "familia", "sistema"];

test("categorias: as 12 do padrão, com rótulo, e 'neutro' para o que não tem categoria", () => {
  assert.deepEqual(N.CAT_LISTA.map((c) => c[0]), CHAVES);
  for (const k of CHAVES) assert.ok(N.catRotulo(k) && N.catRotulo(k) !== "Sem categoria", k);
  assert.equal(N.catRotulo("neutro"), "Sem categoria");
});

test("catDe: usa os metadados reais do registro (quem, categoria, área, tipo, domínio, origem), nunca o título", () => {
  const casos = [
    [{ categoria: "Açougue/Frios" }, "compras"], [{ categoria: "Casa/Utilidades" }, "compras"], [{ categoria: "Mercearia" }, "compras"], [{ categoria: "Farmácia" }, "saude"], [{ categoria: "Automotivo" }, "veiculos"], [{ categoria: "Bebê/Infantil" }, "familia"],
    [{ quem: "eddie", tipo: "vacina" }, "animais"], [{ quem: "olivia", tipo: "exame" }, "saude"], [{ quem: "olivia", tipo: "produto" }, "compras"], [{ quem: "olivia" }, "familia"], [{ quem: "civic", tipo: "revisao" }, "veiculos"], [{ quem: "docs", tipo: "garantia" }, "documentos"],
    [{ tipo: "saude.atividade" }, "saude"], [{ tipo: "mercado.nota" }, "compras"], [{ tipo: "fiscal.nota" }, "financas"], [{ tipo: "lembretes.lembrete" }, "agenda"], [{ tipo: "compras.pedido" }, "compras"],
    [{ area: "saude" }, "saude"], [{ area: "casa" }, "familia"], [{ area: "financas" }, "financas"], [{ area: "agenda" }, "agenda"], [{ area: "captura" }, "neutro"], [{ tipo: "inbox.mensagem" }, "neutro"], [{ tipo: "newsletter.edicao" }, "neutro"],
    [{ rota: "mba" }, "educacao"], [{ rota: "vagas" }, "carreira"], [{ categoria: "Saúde", rota: "mercado" }, "saude"], [{}, "neutro"], [undefined, "neutro"]];
  for (const [meta, esperado] of casos) assert.equal(N.catDe(meta), esperado, JSON.stringify(meta));
  /* o título NÃO conta: um título que fala de saúde não vira saúde */
  assert.equal(N.catDe({ titulo: "Consulta de saúde do Eddie" }), "neutro");
  assert.equal(N.catDe({ titulo: "Compra no mercado", resumo: "farmácia" }), "neutro");
});

test("catDe: a ordem manda (dono do registro, depois categoria própria, tipo, domínio, origem, rota) e só devolve categorias conhecidas", () => {
  assert.equal(N.catDe({ categoria: "Bebidas", tipo: "saude.atividade", rota: "agenda" }), "compras", "a categoria própria vence o tipo e a rota");
  assert.equal(N.catDe({ tipo: "fiscal.nota", rota: "mercado" }), "financas", "o tipo vence a rota");
  assert.equal(N.catDe({ quem: "eddie", categoria: "Saúde" }), "animais", "o dono com identidade própria vence tudo");
  for (const v of ["x", "123", "???", "saude.", ".saude", "Saúde "]) assert.ok(["neutro", ...CHAVES].includes(N.catDe({ categoria: v })), v);
  for (const k of Object.values(N.CAT_ALIAS)) assert.ok(CHAVES.includes(k), "alias aponta para categoria desconhecida: " + k);
});

/* o desenho: roda js/categorias.js com um documento mínimo e confere os ícones */
function carregarDesenho() {
  const ctx = { console, setTimeout, location: { hash: "" }, window: {}, document: { readyState: "complete", querySelector: () => null, addEventListener() {}, createElementNS: (ns, tag) => ({ tag, attrs: {}, kids: [], setAttribute(k, v) { this.attrs[k] = v; }, appendChild(c) { this.kids.push(c); return c; } }), createElement: (tag) => ({ tag, attrs: {}, kids: [], className: "", setAttribute(k, v) { this.attrs[k] = v; }, appendChild(c) { this.kids.push(c); return c; } }) } };
  ctx.window = ctx; vm.createContext(ctx); vm.runInContext(ler("js/categorias.js"), ctx);
  return ctx.RACcat;
}

test("desenho: um ícone SVG por categoria (e o neutro), caixa com data-cat, decorativo (aria-hidden)", () => {
  const R = carregarDesenho();
  for (const k of [...CHAVES, "neutro"]) {
    assert.ok(R.ICONES[k] && (Array.isArray(R.ICONES[k]) ? R.ICONES[k].length : R.ICONES[k].formas.length), "falta o ícone de " + k);
    const b = R.icone(k); assert.equal(b.className, "rac-cat-ico"); assert.equal(b.attrs["data-cat"], k); assert.equal(b.attrs["aria-hidden"], "true");
    const s = b.kids[0]; assert.equal(s.tag, "svg"); assert.equal(s.attrs.viewBox, "0 0 24 24"); assert.ok(s.kids.length >= 1, k + " sem formas");
  }
  assert.equal(R.icone("categoria-que-nao-existe").attrs["data-cat"], "neutro", "categoria desconhecida cai no ícone neutro");
  assert.equal(Object.keys(R.ICONES).length, 13);
});

test("rotas: o campo 'cat' do registro só usa categorias do padrão e cobre os módulos de domínio claro", () => {
  const ctx = { console, document: { getElementById: () => null } }; ctx.window = ctx; vm.createContext(ctx); vm.runInContext(ler("js/rotas.js"), ctx);
  const R = vm.runInContext("RAC_ROTAS", ctx), mapa = {}; R.forEach((r) => { mapa[r.id] = r.cat; if (r.cat) assert.ok(CHAVES.includes(r.cat), r.id + " usa categoria desconhecida " + r.cat); });
  assert.deepEqual([mapa.saude, mapa.esportes, mapa.eddie, mapa.olivia, mapa.mba, mapa.mercado, mapa.fiscal, mapa.veiculos, mapa.agenda, mapa.documentos, mapa.carreira, mapa.sistema], ["saude", "esportes", "animais", "familia", "educacao", "compras", "financas", "veiculos", "agenda", "documentos", "carreira", "sistema"]);
  assert.ok(R.filter((r) => r.cat).length >= 24);
});

/* as cores: par caixa/glifo por categoria nos dois temas; o glifo é elemento gráfico (WCAG 1.4.11: ≥ 3:1 sobre a caixa) */
const lum = (hex) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const tokens = css.slice(0, css.indexOf("/* ---------- 2. COMPONENTES"));
const blocoCats = (ini) => { const a = tokens.indexOf(ini); assert.ok(a >= 0, ini); const b = tokens.indexOf("}", a); return tokens.slice(a, b); };
const claro = blocoCats(":root{\n  --rac-cat-saude-bg"), escAuto = blocoCats("@media (prefers-color-scheme: dark){:root:not([data-theme=\"light\"]){\n  --rac-cat-saude-bg"), escManual = blocoCats(":root[data-theme=\"dark\"]{\n  --rac-cat-saude-bg");
const par = (b, k) => [new RegExp("--rac-cat-" + k + "-bg:(#[0-9A-Fa-f]{6})").exec(b), new RegExp("--rac-cat-" + k + "-fg:(#[0-9A-Fa-f]{6})").exec(b)].map((m, i) => { assert.ok(m, `falta --rac-cat-${k}-${i ? "fg" : "bg"}`); return m[1]; });

test("cores: cada categoria tem par caixa/glifo no claro e no escuro (os dois escuros iguais), com contraste ≥ 3:1", () => {
  for (const k of [...CHAVES, "neutro"]) {
    const [bgC, fgC] = par(claro, k), [bgA, fgA] = par(escAuto, k), [bgM, fgM] = par(escManual, k);
    assert.deepEqual([bgA, fgA], [bgM, fgM], k + ": os dois escuros devem ser iguais");
    assert.ok(contraste(fgC, bgC) >= 3, `${k} claro: ${contraste(fgC, bgC).toFixed(2)}:1`); assert.ok(contraste(fgM, bgM) >= 3, `${k} escuro: ${contraste(fgM, bgM).toFixed(2)}:1`);
  }
});

test("css: cada categoria liga a sua caixa aos tokens; o cartão de registro e a lista densa existem; sem cor escrita fora dos tokens", () => {
  for (const k of [...CHAVES, "neutro"]) assert.match(css, new RegExp(`\\.rac-cat-ico\\[data-cat="${k}"\\]\\{--cat-bg:var\\(--rac-cat-${k}-bg\\);--cat-fg:var\\(--rac-cat-${k}-fg\\)\\}`), k);
  for (const regra of [".wl>li{", ".wl.denso>li{", ".rac-lista .rac-linha-item{", ".rac-cat-ico{"]) assert.ok(css.includes(regra), regra);
  assert.match(css, /\.rac-cat-ico\{[^}]*width:40px;height:40px/, "a caixa do ícone tem 40 px");
  const comps = css.slice(css.indexOf("/* ---------- 2. COMPONENTES"), css.indexOf("/* ---------- 3. SHELL DO DONO"));
  assert.deepEqual(comps.match(/#[0-9A-Fa-f]{6}\b/g) || [], [], "componentes sem cor escrita");
});

test("integração: js/categorias.js é carregado antes do app e pré-carregado pelo service worker; o desenho não toca em banco nem em rede", () => {
  const html = ler("index.html"), sw = ler("sw.js"), fonte = ler("js/categorias.js");
  assert.ok(html.indexOf('<script src="js/rotas.js">') < html.indexOf('<script src="js/categorias.js">') && html.indexOf('<script src="js/categorias.js">') < html.indexOf('<script src="js/app.js">'));
  assert.match(sw, /"\.\/js\/categorias\.js"/);
  for (const proibido of [/\bfetch\(/, /XMLHttpRequest/, /\.from\(/, /localStorage/, /SB\./, /eval\(/, /\binnerHTML\b/]) assert.ok(!proibido.test(fonte), "categorias.js não pode usar " + proibido);
});
