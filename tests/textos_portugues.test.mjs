// Regra geral do projeto (RAC Knowledge: regra/todo-texto-visivel-em-portugues): todo texto que o usuário vê está em português.
// Este teste varre os textos entre aspas de js/*.js e de nucleo.js atrás de palavras comuns em inglês (o caso que originou a regra:
// "walking" e "strength training" da Garmin apareciam em inglês). Não é um corretor: é uma rede para o erro mais comum.
// Termo técnico, nome próprio, valor da API ou palavra igual nas duas línguas entra em EXCECOES, com o motivo.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const raiz = new URL("../", import.meta.url);
const ARQUIVOS = [...fs.readdirSync(new URL("js/", raiz)).filter((f) => f.endsWith(".js")).map((f) => "js/" + f), "nucleo.js"];

/* palavras que só existem em inglês (as ambíguas com o português, como total, time, status, type, name e date, ficam de fora de propósito) */
export const PALAVRAS_INGLES = [
  "the", "with", "your", "you", "loading", "error", "errors", "save", "saved", "cancel", "delete", "settings", "search", "close", "please", "failed", "success",
  "welcome", "submit", "upload", "download", "sign in", "log in", "logout", "walking", "running", "hiking", "cycling", "swimming", "strength training", "heart rate",
  "no data", "not found", "try again", "view all", "show more", "show less", "yesterday", "tomorrow", "overview", "refresh", "retry", "previous",
  "next step", "back to", "click here", "details", "warning", "unknown", "something went wrong", "are you sure", "confirm", "empty"
];
const RE_INGLES = new RegExp("(?<![A-Za-zÀ-ÿ0-9_.#/-])(" + PALAVRAS_INGLES.join("|") + ")(?![A-Za-zÀ-ÿ0-9_-])", "i");

/* Exceções: texto (inteiro) → motivo. Só entra aqui o que NÃO é texto de tela em inglês por descuido. */
export const EXCECOES = {
  "Em inglês, heart rate variability (HRV). É a variação do tempo entre um batimento e outro": "glossário em português que cita o termo original de propósito",
  "Em inglês, resting heart rate. A média mais baixa de batimentos por minuto no dia": "glossário em português que cita o termo original de propósito",
  "Em inglês, heart rate zones: de 1 (leve, aquecimento) a 5 (esforço máximo)": "glossário em português que cita o termo original de propósito",
  "Storytelling with Data: desafios": "título de livro e blog citado como fonte de desafios",
  "Field Error": "chave do mapa de tradução das jogadas do beisebol (o valor é o texto de tela, \"Erro\")",
  "AB vezes ao bastão": "legenda das siglas oficiais da tabela de beisebol (SV, HLD, K, BB), que explica a sigla pelo termo original"
};
/* Exceções por padrão (valores de API, consultas, regras de texto da fonte e nomes de campo): regex → motivo */
export const EXCECOES_PADRAO = [
  [/^(running|walking|hiking|cycling|swimming|strength_training)([|_,/ ].*)?$/i, "valor de tipo da API da Garmin usado como chave (o texto de tela vem de NUCLEO.sauNomeTipo)"],
  [/\b(newer_than|from:|after:|before:|subject:)/, "consulta de busca do Gmail"],
  [/\b(declined|exercised) the \(|from the \(|on the \(/, "regex que lê comunicados de beisebol em inglês (fonte externa)"],
  [/^(SELECT|INSERT|UPDATE|DELETE)\b/, "SQL"],
  [/Get Details of Notes|Obter Detalhes das Notas|\(Body\)/, "nome de ação do app Atalhos da Apple, citado de propósito"],
  [/^(Content-Type|Accept|Authorization|User-Agent)\b/, "cabeçalho HTTP"]
];

/* extrai os textos entre aspas de um código JavaScript (aspas, apóstrofos e crases), pulando comentários e expressões regulares */
export function textosDe(cod) {
  const out = []; let i = 0, anterior = "";
  const n = cod.length, REGEX_APOS = /[(,=:[!&|?{};+\-*%<>~^]/;
  while (i < n) {
    const c = cod[i], d = cod[i + 1];
    if (c === "/" && d === "/") { while (i < n && cod[i] !== "\n") i++; continue; }
    if (c === "/" && d === "*") { i = cod.indexOf("*/", i + 2); i = i < 0 ? n : i + 2; continue; }
    if (c === '"' || c === "'" || c === "`") {
      const q = c; let s = "", prof = 0; i++;
      while (i < n) {
        const x = cod[i];
        if (x === "\\") { s += cod[i + 1] === "n" ? "\n" : cod[i + 1] || ""; i += 2; continue; }
        if (q === "`" && x === "$" && cod[i + 1] === "{") { prof++; i += 2; s += " "; continue; }
        if (q === "`" && prof) { if (x === "{") prof++; else if (x === "}") prof--; i++; continue; }
        if (x === q) break;
        if (x === "\n" && q !== "`") break;
        s += x; i++;
      }
      i++; out.push(s); anterior = "x"; continue;
    }
    if (c === "/" && (anterior === "" || REGEX_APOS.test(anterior) || anterior === "r")) {
      /* expressão regular literal */
      i++; let cls = false;
      while (i < n && !(cod[i] === "/" && !cls) && cod[i] !== "\n") { if (cod[i] === "\\") i++; else if (cod[i] === "[") cls = true; else if (cod[i] === "]") cls = false; i++; }
      i++; while (/[a-z]/.test(cod[i] || "")) i++; anterior = "x"; continue;
    }
    if (/\s/.test(c)) { i++; continue; }
    if (/[A-Za-z_$]/.test(c)) { let w = ""; while (i < n && /[\w$]/.test(cod[i])) w += cod[i++]; anterior = /^(return|typeof|case|in|of|else|do|void|delete|throw|new)$/.test(w) ? "r" : "x"; continue; }
    anterior = c; i++;
  }
  return out;
}

/* o que parece texto de tela (e não identificador, classe, seletor, caminho, SQL ou código) */
const pareceTexto = (s) => /[A-Za-zÀ-ÿ]/.test(s) && (/\s/.test(s) || /^[A-ZÀ-Ý]/.test(s)) && !/[{};=<>]|\\b|\(\?|=>|\bfunction\b|^[#.\[]|\/\/|:\/\//.test(s);

export function achados(cod) {
  const r = [];
  for (const s of textosDe(cod)) {
    const t = s.trim(); if (t.length < 3 || !pareceTexto(t) || !RE_INGLES.test(t)) continue;
    if (EXCECOES[t] || Object.keys(EXCECOES).some((k) => t.startsWith(k))) continue;
    if (EXCECOES_PADRAO.some(([re]) => re.test(t))) continue;
    r.push(t.slice(0, 90));
  }
  return r;
}

test("o detector acha inglês de tela e deixa passar português e exceções", () => {
  assert.deepEqual(achados('x("Loading data...");'), ["Loading data..."]);
  assert.deepEqual(achados("x('Strength training');"), ["Strength training"]);
  assert.deepEqual(achados('h("span",{},"Caminhada e musculação");'), []);
  assert.deepEqual(achados('var a="walking",b="Carregando…";'), [], "valor de API em minúsculas e sem espaço não é texto de tela");
  assert.deepEqual(achados('// the comment\n/* save */ var r=/the|with/.test(x);'), [], "comentário e regex não contam");
  assert.equal(achados("var q=`Erro ${a} on the way`;").length, 1, "a crase é lida sem a expressão ${...}");
});

test("todo texto visível dos arquivos do site está em português (sem palavras comuns em inglês)", () => {
  const problemas = [];
  for (const a of ARQUIVOS) for (const t of achados(fs.readFileSync(new URL(a, raiz), "utf8"))) problemas.push(`${a}: "${t}"`);
  assert.deepEqual(problemas, [], "texto de tela em inglês: traduza ou, se for termo técnico/valor de API, registre em EXCECOES com o motivo");
});
