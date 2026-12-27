// Validação visual · RAC Memórias: abre as telas sobre o banco e a função simulados (imagens = SVG coloridos) e captura iPhone 16 Pro Max (440 × 956), tablet (820) e desktop (1440), claro e escuro.
// Mede rolagem lateral e alvos menores que 36 px. Uso: bash scripts/nuvem_testes.sh --node scripts/validacao_visual_memorias.mjs <saida>
import fs from "node:fs";
import { abrir, pular, iso } from "../tests/_timeline_comum.mjs";

if (pular) { console.log(pular); process.exit(0); }
const SAIDA = process.argv[2] || "memorias-visual"; fs.mkdirSync(SAIDA, { recursive: true });
const ESP = "e-casa", U = "u-dono", ano = (n) => { const d = new Date(); d.setFullYear(d.getFullYear() - n); return d.toISOString().slice(0, 10); };
const CORES = ["#E7A977", "#8FB8DE", "#9DC9A5", "#E8C46A", "#C79BD6", "#F2A0A8", "#7FC4C0", "#B9A27F"];
let i = 0;
const arq = (data, extra = {}) => ({ id: "a" + ++i, espaco_id: ESP, ext: "jpg", tipo: "image/jpeg", tamanho: 3e6, largura: 4032, altura: 3024, duracao: null, capturado_em: data + "T10:00:00", origem_data: "exif", estado: "pronto", criado_por: U, criado_em: new Date(Date.now() - i * 3600e3).toISOString(), excluido_em: null, ...extra });
const A = [arq(ano(1)), arq(ano(1)), arq(ano(2)), arq(iso(-3), { tipo: "video/quicktime", ext: "mov", duracao: 95 }), arq(iso(-3)), arq(iso(-10)), arq(iso(-40)), arq(iso(-40)), arq(iso(-70)), arq(iso(-120)), arq(iso(-200)), arq(iso(-300))];
const TAB = { arquivos: A,
  mem_midias: A.map((a, k) => ({ arquivo_id: a.id, espaco_id: ESP, momento_id: k < 2 ? "m1" : k === 6 || k === 7 ? "m2" : null, favorito: k % 4 === 0, legenda: "", pessoas: k % 2 ? ["Olivia", "Vovó Maria"] : k % 4 ? ["Tio Zé", "Madrinha Ana Carolina"] : [] })),
  mem_momentos: [{ id: "m1", espaco_id: ESP, titulo: "Primeiro passeio da Olivia na praia", descricao: "Ela adorou a areia e dormiu no caminho de volta.", data: ano(1), lugar_id: "l1", cidade: "Ubatuba", estado: "SP", pais: "Brasil", mostrar_no_mapa: true, pessoas: ["Olivia", "Fernanda", "Rayner"], capa_arquivo_id: null, favorito: true },
    { id: "m2", espaco_id: ESP, titulo: "Almoço de domingo na casa da vó", descricao: "", data: iso(-40), lugar_id: null, cidade: "Sorocaba", estado: "SP", pais: "Brasil", mostrar_no_mapa: false, pessoas: ["Olivia"], capa_arquivo_id: null, favorito: false }],
  mem_albuns: [{ id: "al1", espaco_id: ESP, nome: "Olivia", descricao: "", capa_arquivo_id: null, ordem: 0 }, { id: "al2", espaco_id: ESP, nome: "Viagens", descricao: "", capa_arquivo_id: null, ordem: 1 }],
  mem_album_itens: A.slice(0, 6).map((a) => ({ album_id: "al1", arquivo_id: a.id, espaco_id: ESP, ordem: 0 })),
  lugares: [{ id: "l1", espaco_id: ESP, nome: "Praia Grande", tipo: "viagem", lat: -23.5, lon: -45.1 }], registros: [{ id: "rn", quem: "olivia", tipo: "nascimento", data: ano(1).slice(0, 8) + "01", titulo: "Nascimento" }] };
const svg = (k) => "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${CORES[k % 8]}"/><stop offset="1" stop-color="${CORES[(k + 3) % 8]}"/></linearGradient></defs><rect width="400" height="300" fill="url(#g)"/><circle cx="${120 + k * 17 % 160}" cy="140" r="60" fill="#fff" opacity=".35"/></svg>`);
const IMGS = Object.fromEntries(A.map((a, k) => [a.id, svg(k)]));
let falhas = 0;
for (const tema of ["light", "dark"]) for (const [nome, w, h] of [["iphone", 440, 956], ["tab", 820, 1180], ["pc", 1440, 900]]) {
  const { pag, erros, fechar } = await abrir({ tabelas: TAB }, { hash: "#", largura: w, altura: h, tema, papel: nome === "tab" ? "casa" : "dono" });
  try {
    await pag.evaluate(({ IMGS, ESP }) => {
      const rpc0 = window.SB.rpc; window.SB.rpc = (n, a) => n === "mem_espaco_casa" ? Promise.resolve({ data: ESP, error: null }) : rpc0(n, a);
      window.SB.functions.invoke = (_n, o) => { const urls = {}; (o.body.ids || []).forEach((id) => { urls[id] = IMGS[id]; }); return Promise.resolve({ data: { ok: true, urls }, error: null }); };
    }, { IMGS, ESP });
    for (const rota of (nome === "iphone" ? ["", "linha", "momento/m1", "albuns", "olivia", "ver/a2", "adicionar", "pessoas", "pessoa/Vov%C3%B3%20Maria", "linha#sel", "linha#quem"] : ["", "linha"])) {
      await pag.evaluate((x) => { location.hash = "#memorias" + (x ? "/" + x : ""); }, rota.replace(/#.*/, ""));
      await pag.waitForFunction(() => !document.querySelector("#memorias-view [aria-busy=true]")); await pag.waitForTimeout(250);
      if (rota === "linha#sel") { await pag.click('button:text-is("Selecionar")'); await pag.click("button.mm-momento"); await pag.click(".mm-sel-todas"); }
      if (rota === "linha#quem") { await pag.click(".mm-sel-barra button"); await pag.click('.mm-chip:text-is("Vovó Maria")'); }
      if (rota === "ver/a2") { await pag.click(".mm-chip--mais"); await pag.fill("#mm-v-pes-nova", "Tia"); }
      const m = await pag.evaluate(() => { const d = document.documentElement, p = []; document.querySelectorAll("#memorias-view button, #memorias-view a.rac-btn, .mm-atalho, .mm-chip").forEach((b) => { const r = b.getBoundingClientRect(); if (r.width && r.height && (r.height < 36 || r.width < 36)) p.push(Math.round(r.width) + "×" + Math.round(r.height)); }); return { lateral: d.scrollWidth > d.clientWidth + 1, p }; });
      if (m.lateral || m.p.length || erros.length) { falhas++; console.log("FALHA", tema, nome, rota || "inicio", JSON.stringify(m), erros); }
      await pag.screenshot({ path: `${SAIDA}/${tema}-${nome}-${(rota || "inicio").replace(/[^a-z0-9]+/gi, "-")}.png`, fullPage: nome === "iphone" });
    }
  } finally { await fechar(); }
}
console.log(falhas ? falhas + " falha(s)" : "ok: sem rolagem lateral, sem alvo pequeno, sem erro de página");
process.exit(falhas ? 1 : 0);
