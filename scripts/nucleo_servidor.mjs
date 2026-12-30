// Regra única entre o site e o servidor (plano de excelência, 22/12/2026): recorta de nucleo.js as funções que uma Edge Function precisa, com tudo de que elas dependem,
// e gera um módulo pronto para o Deno. O arquivo gerado nunca é editado à mão; tests/regra_unica.test.mjs reprova se ele ficar diferente do núcleo.
// Uso: node scripts/nucleo_servidor.mjs            grava os arquivos de SAIDAS
//      node scripts/nucleo_servidor.mjs --conferir só confere
import fs from "node:fs";

export const SAIDAS = {
  "supabase/functions/garmin/nucleo_compras.js": ["cuCanaisValidos", "cuDeNotas", "cuDeOnline", "cuDeDelivery", "cuUnificar", "cuSemanaAviso", "coDeBanco"],
  "supabase/functions/garmin/nucleo_agenda.js": ["agendaAviso", "agendaCalendario", "lembAvisoCorpo"],
  "supabase/functions/garmin/nucleo_lista.js": ["notaLista", "notaFalta"],
  "supabase/functions/garmin/nucleo_napper.js": ["napperArquivo"],
  "supabase/functions/garmin/nucleo_exif.js": ["memExif"],
  "supabase/functions/rac-arquivos/nucleo_exif.js": ["memExif"],
  "supabase/functions/viagens/nucleo_viagens.js": ["viVoos", "viVooId", "viGuardar", "viVendas", "viDetalhes", "viDetalheDe", "viPorDetalhe", "viConferir", "viMelhores", "viFalta", "viSerieGoogle", "viPorDia", "viProxima", "viAviso", "viPendente", "viAvisoTexto", "viChave", "viCalChave", "viCalFaixa", "viCalCobre", "viCalendario", "viNoites", "viFerFila", "viFerQuedas", "viFerAviso", "viSobra", "viFerParte", "viLugar", "viHoteis", "viLembretes", "viParecerEntrada", "viFaixa", "viTrecho", "viPar", "viBrasilia", "VI_PLANO"],
};
const raiz = new URL("../", import.meta.url);

/* as declarações de topo do núcleo (dois espaços + function/var) e o texto de cada uma, até a próxima */
export function declaracoes(txt) {
  const linhas = txt.replace(/\r\n/g, "\n").split("\n"), out = new Map();
  let atual = null;
  linhas.forEach((l) => {
    const m = /^  (?:function\s+([A-Za-z_$][\w$]*)|var\s+([A-Za-z_$][\w$]*)\s*=)/.exec(l);
    if (m) { atual = { nomes: [m[1] || m[2]], txt: [l] }; out.set(m[1] || m[2], atual); return; }
    if (!atual) return;
    if (/^  \/\*|^  raiz\.|^  for\(|^\}/.test(l)) { atual = null; return; }   /* comentário ou exportação de topo fecha a declaração */
    atual.txt.push(l);
  });
  /* "var A=…,B=…;" numa linha só: os nomes seguintes também são dessa declaração */
  for (const d of [...new Set(out.values())]) if (/^  var /.test(d.txt[0])) for (const m of d.txt.join("\n").matchAll(/[;,]\s*(?:var\s+)?([A-Z][A-Z0-9_]{2,})\s*=(?!=)/g)) if (!out.has(m[1])) { d.nomes.push(m[1]); out.set(m[1], d); }
  return out;
}
export function recortar(txt, raizes) {
  const decl = declaracoes(txt), quer = new Set(), fila = raizes.slice();
  while (fila.length) {
    const n = fila.pop(), d = decl.get(n);
    if (!d) throw new Error("não achei " + n + " no núcleo");
    if (quer.has(d)) continue; quer.add(d);
    /* chaves de objeto e propriedades (x.nome, nome:) não são dependência */
    for (const m of d.txt.join("\n").matchAll(/(^|[^.\w$])([A-Za-z_$][\w$]*)(?!\s*:(?!:))/g)) if (decl.has(m[2]) && !quer.has(decl.get(m[2]))) fila.push(m[2]);
  }
  const corpo = [...new Set(decl.values())].filter((d) => quer.has(d)).map((d) => d.txt.join("\n").trimEnd()).join("\n");
  return "// GERADO de nucleo.js por scripts/nucleo_servidor.mjs. Não edite aqui: mude o núcleo e rode o script.\n/* eslint-disable */\n// deno-lint-ignore-file\n// @ts-nocheck\n" + corpo + "\nexport { " + raizes.join(", ") + " };\n";
}
export const gerar = () => { const t = fs.readFileSync(new URL("nucleo.js", raiz), "utf8"); return Object.fromEntries(Object.entries(SAIDAS).map(([a, r]) => [a, recortar(t, r)])); };

if (process.argv[1] && import.meta.url === new URL("file://" + process.argv[1]).href) {
  const novo = gerar(); let ruim = 0;
  for (const [a, t] of Object.entries(novo)) {
    const u = new URL(a, raiz), velho = fs.existsSync(u) ? fs.readFileSync(u, "utf8").replace(/\r\n/g, "\n") : null;
    if (velho === t) { console.log("igual     " + a); continue; }
    if (process.argv.includes("--conferir")) { ruim++; console.log("DIFERENTE " + a); } else { fs.writeFileSync(u, t); console.log("gravado   " + a + " (" + t.length + " bytes)"); }
  }
  process.exit(ruim ? 1 : 0);
}
