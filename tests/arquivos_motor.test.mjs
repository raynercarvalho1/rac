// RAC Memórias · motor de envio (js/arquivos.js) no Node 24, com servidor e R2 de mentira (sem rede). As prévias por canvas/vídeo são do navegador e ficam de fora daqui (C.preparar);
// a tela e o navegador real são provados em tests/memorias_tela.test.mjs. Prova: partes de 10 MiB lidas uma a uma (nunca o arquivo inteiro), 3 em paralelo, URL vencida renovada,
// queda de rede repetida, pendente guardado só com metadados e retomada só com o MESMO arquivo.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const req = createRequire(import.meta.url);
req("../nucleo.js"); globalThis.NUCLEO = globalThis.RACnucleo;
req("../js/arquivos.js");
const A = globalThis.RACarquivos, MB = 1048576, ID = "aaaaaaaa-0000-4000-8000-000000000001", E = "eeeeeeee-0000-4000-8000-000000000001";

function memoria() { const m = {}; return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, m }; }
/* arquivo que registra cada fatia lida e acusa leitura do arquivo inteiro */
function arquivo(tamanho, nome = "video.mov", tipo = "video/quicktime") {
  const real = new Blob([new Uint8Array(tamanho)], { type: tipo }), fatias = [];
  return { name: nome, size: tamanho, type: tipo, lastModified: 1752485405000, fatias,
    slice(a, b) { fatias.push(b - a); return real.slice(a, b); }, arrayBuffer() { throw new Error("leu o arquivo inteiro"); } };
}
function servidor({ existente = false, feitas = [], vencerParte = null } = {}) {
  const ch = [], put = [];
  let renovadas = 0;
  A.config.invocar = async (c) => {
    ch.push(c.operacao);
    if (c.operacao === "iniciar_envio") {
      if (existente) return { ok: true, id: ID, existente: true };
      const n = Math.ceil(c.tamanho / (10 * MB)), partes = [];
      for (let i = 1; i <= n; i++) if (!feitas.includes(i)) partes.push({ n: i, url: `https://r2/p${i}?v=1` });
      return { ok: true, id: ID, existente: false, feitas, partes, derivados: { mini: "https://r2/mini", capa: "https://r2/capa" } };
    }
    if (c.operacao === "estado_envio") { renovadas++; return { ok: true, partes: [{ n: vencerParte, url: `https://r2/p${vencerParte}?v=2` }] }; }
    if (c.operacao === "concluir_envio") return { ok: true, id: ID };
    if (c.operacao === "abortar_envio") return { ok: true };
    return { ok: false, erro: "pedido_invalido" };
  };
  let ativos = 0, pico = 0;
  A.config.fetch = async (url, init) => {
    ativos++; pico = Math.max(pico, ativos); await new Promise((r) => setTimeout(r, 2)); ativos--;
    put.push([url, init.body.size]);
    if (vencerParte && url === `https://r2/p${vencerParte}?v=1`) return { status: 403 };
    return { status: 200 };
  };
  A.config.preparar = async () => ({ tipo: "video/quicktime", ext: "mov", largura: 3840, altura: 2160, duracao: 61.5, capturado_em: "2025-07-14T09:30:05", origem_data: "arquivo", mini: new Blob(["m"]), leve: null, capa: new Blob(["c"]) });
  A.config.esperar = async () => {};
  A.config.armazenamento = memoria();
  return { ch, put, pico: () => pico, renovadas: () => renovadas };
}

test("vídeo de 25 MiB: 3 partes de no máximo 10 MiB, nunca o arquivo inteiro na memória, até 3 ao mesmo tempo, capa e miniatura enviadas", async () => {
  const s = servidor(), f = arquivo(25 * MB), fases = [];
  const r = await A.enviar(f, { espaco_id: E, pessoas: ["Olivia"] }, (p) => fases.push(p.fase));
  assert.deepEqual(r, { ok: true, id: ID, existente: false });
  assert.ok(f.fatias.every((t) => t <= 10 * MB), "toda leitura é uma fatia de no máximo 10 MiB");
  assert.deepEqual(s.put.filter((p) => /\/p\d/.test(p[0])).map((p) => p[1]).sort((a, b) => a - b), [5 * MB, 10 * MB, 10 * MB]);
  assert.ok(s.put.some((p) => p[0] === "https://r2/capa") && s.put.some((p) => p[0] === "https://r2/mini"));
  assert.ok(s.pico() <= 3);
  assert.deepEqual(s.ch, ["iniciar_envio", "concluir_envio"]);
  assert.equal(fases.at(-1), "pronto");
  assert.deepEqual(A.pendentes(), [], "terminado, não fica pendente");
});

test("URL de parte vencida (403): pede URLs novas ao servidor e continua", async () => {
  const s = servidor({ vencerParte: 2 }), r = await A.enviar(arquivo(25 * MB), { espaco_id: E });
  assert.equal(r.ok, true);
  assert.equal(s.renovadas(), 1);
  assert.ok(s.put.some((p) => p[0] === "https://r2/p2?v=2"));
});

test("queda de rede: repete a parte; se não voltar, guarda o pendente (só metadados) e a retomada exige o MESMO arquivo e só sobe o que falta", async () => {
  servidor();
  A.config.fetch = async () => { throw new Error("offline"); };
  const f = arquivo(25 * MB), r = await A.enviar(f, { espaco_id: E, pessoas: ["Olivia"] });
  assert.deepEqual([r.ok, r.erro, r.id], [false, "rede", ID]);
  const pend = A.pendentes();
  assert.equal(pend.length, 1);
  assert.deepEqual(Object.keys(pend[0]).sort(), ["em", "espaco_id", "id", "modificado", "momento_id", "nome", "pessoas", "tamanho"], "nada do conteúdo do arquivo");
  const mem = A.config.armazenamento;
  const s = servidor({ feitas: [1, 3] }); A.config.armazenamento = mem;
  assert.equal((await A.retomar(ID, arquivo(24 * MB))).erro, "arquivo_diferente", "tamanho diferente não é o mesmo arquivo");
  const r2 = await A.retomar(ID, arquivo(25 * MB));
  assert.equal(r2.ok, true);
  assert.deepEqual(s.put.filter((p) => /\/p\d/.test(p[0])).map((p) => p[0]), ["https://r2/p2?v=1"], "só a parte que faltava");
  assert.deepEqual(A.pendentes(), []);
});

test("arquivo já guardado (mesmo hash): não sobe de novo; arquivo vazio ou de tipo não aceito nem chega ao servidor", async () => {
  const s = servidor({ existente: true });
  assert.deepEqual(await A.enviar(arquivo(3 * MB), { espaco_id: E }), { ok: true, id: ID, existente: true });
  assert.equal(s.put.length, 0);
  assert.equal((await A.enviar(arquivo(0), { espaco_id: E })).erro, "arquivo_vazio");
  assert.equal((await A.enviar({ name: "a.pdf", size: 5, type: "application/pdf", slice() {} }, { espaco_id: E })).erro, "tipo_nao_aceito");
  assert.deepEqual(s.ch, ["iniciar_envio"]);
});

test("hash: o mesmo conteúdo dá o mesmo hash, calculado parte a parte", async () => {
  const f1 = arquivo(12 * MB), f2 = arquivo(12 * MB);
  const [h1, h2] = [await A.hashArquivo(f1), await A.hashArquivo(f2)];
  assert.match(h1, /^[0-9a-f]{64}$/); assert.equal(h1, h2);
  assert.deepEqual(f1.fatias, [10 * MB, 2 * MB]);
});

test("revisão: R2 com falha passageira (503) repete a parte; envio já completo no R2 só conclui", async () => {
  let s = servidor(), vezes = 0;
  A.config.fetch = async (url, init) => { s.put.push([url, init.body.size]); if (url === "https://r2/p1?v=1" && vezes++ === 0) return { status: 503 }; return { status: 200 }; };
  assert.equal((await A.enviar(arquivo(25 * MB), { espaco_id: E })).ok, true);
  assert.equal(s.put.filter((p) => p[0] === "https://r2/p1?v=1").length, 2);
  s = servidor();
  const orig = A.config.invocar; A.config.invocar = async (c) => c.operacao === "iniciar_envio" ? { ok: true, id: ID, existente: false, completo: true, partes: [], feitas: [1, 2, 3], derivados: {} } : orig(c);
  assert.equal((await A.enviar(arquivo(25 * MB), { espaco_id: E })).ok, true);
  assert.equal(s.put.length, 0); assert.ok(s.ch.includes("concluir_envio"));
});
