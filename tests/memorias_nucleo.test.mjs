// RAC Memórias · regras puras do núcleo (nucleo.js, mem*/arq*): data do EXIF, partes do envio, linha do tempo, Neste dia, idade da Olivia, busca e lixeira.
// Desenho: docs/planejamento/23-rac-memorias.md. Tudo fictício, sem rede.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

createRequire(import.meta.url)("../nucleo.js");
const N = globalThis.RACnucleo;
const MB = 1048576;

/* JPEG mínimo com EXIF: IFD0 aponta para o Exif IFD, que tem DateTimeOriginal (0x9003) */
function jpegExif(data, le = true) {
  const tiff = [], u16 = (v) => le ? [v & 255, v >> 8] : [v >> 8, v & 255], u32 = (v) => le ? [v & 255, (v >> 8) & 255, (v >> 16) & 255, v >>> 24] : [v >>> 24, (v >> 16) & 255, (v >> 8) & 255, v & 255];
  const txt = [...Buffer.from(data + "\0", "latin1")];
  tiff.push(...(le ? [0x49, 0x49] : [0x4d, 0x4d]), ...u16(42), ...u32(8));                       // cabeçalho, IFD0 em 8
  tiff.push(...u16(1), ...u16(0x8769), ...u16(4), ...u32(1), ...u32(26), ...u32(0));             // IFD0: 1 entrada (ponteiro do Exif IFD = 26), próximo = 0
  tiff.push(...u16(1), ...u16(0x9003), ...u16(2), ...u32(txt.length), ...u32(44), ...u32(0));     // Exif IFD em 26: DateTimeOriginal, texto em 44
  tiff.push(...txt);
  const app1 = [...Buffer.from("Exif\0\0", "latin1"), ...tiff], len = app1.length + 2;
  return new Uint8Array([0xff, 0xd8, 0xff, 0xe1, len >> 8, len & 255, ...app1, 0xff, 0xd9]).buffer;
}

test("memExifData: lê DateTimeOriginal nas duas ordens de bytes; sem EXIF, PNG ou lixo = null", () => {
  assert.equal(N.memExifData(jpegExif("2025:07:14 09:30:05")), "2025-07-14T09:30:05");
  assert.equal(N.memExifData(jpegExif("2024:02:29 23:59:59", false)), "2024-02-29T23:59:59");
  assert.equal(N.memExifData(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0]).buffer), null);
  assert.equal(N.memExifData(new Uint8Array([0xff, 0xd8, 0xff, 0xd9]).buffer), null);
  assert.equal(N.memExifData(jpegExif("0000:00:00 00:00:00")), null);
  assert.equal(N.memExifData(new ArrayBuffer(0)), null);
  assert.equal(N.memExifData(null), null);
});

test("arqPartes: 10 MiB por parte, numeradas a partir de 1, fim exclusivo", () => {
  const p = N.arqPartes(25 * MB);
  assert.equal(p.length, 3);
  assert.deepEqual(p[0], { n: 1, ini: 0, fim: 10 * MB });
  assert.deepEqual(p[2], { n: 3, ini: 20 * MB, fim: 25 * MB });
  assert.deepEqual(N.arqPartes(0), []);
  assert.equal(N.arqPartes(10 * MB).length, 1);
  assert.equal(N.arqPartes(5, 2).length, 3);
  assert.equal(N.ARQ_PARTE, 10485760);
});

const MOM = [{ id: "m1", titulo: "Praia", data: "2025-12-02", pessoas: ["Olivia", "Fernanda"], cidade: "Ubatuba", estado: "SP", pais: "Brasil", lugar_nome: "Praia Grande", favorito: true },
  { id: "m2", titulo: "Aniversário", data: "2026-03-10", pessoas: [], descricao: "Bolo de chocolate" }];
const MID = [
  { id: "a1", momento_id: "m1", capturado_em: "2025-12-02T10:00:00", pessoas: [] },
  { id: "a2", momento_id: null, capturado_em: "2024-12-02T08:00:00", pessoas: ["Olivia"], titulo: "Primeiro sorriso", descricao: "Ela sorriu para a câmera", legenda: "Primeiro sorriso", albuns: ["Olivia"] },
  { id: "a3", momento_id: null, capturado_em: "2026-03-10T18:00:00", pessoas: [] },
  { id: "a4", momento_id: null, capturado_em: null, pessoas: [] },
  { id: "a5", momento_id: "m2", capturado_em: null, pessoas: ["olívia"], favorito: true }];

test("memDataItem: data explícita da memória > data do momento > captura original", () => {
  assert.equal(N.memDataItem({ memoria_em: "2024-01-05T10:00:00", capturado_em: "2025-12-02T10:00:00" }, MOM[0]), "2024-01-05");
  assert.equal(N.memDataItem(MID[0], MOM[0]), "2025-12-02");
  assert.equal(N.memDataItem(MID[4], MOM[1]), "2026-03-10");
  assert.equal(N.memDataItem({ capturado_em: "2024-01-05T10:00:00" }, { data: "2025-04-01" }), "2025-04-01", "data do momento precede captura");
  assert.equal(N.memDataItem(MID[3], null), null);
});

test("memLinha: meses do mais recente ao mais antigo, momentos e dias agrupados, 'Sem data' no fim", () => {
  const L = N.memLinha(MID, MOM);
  assert.deepEqual(L.map((g) => g.rotulo), ["Março de 2026", "Dezembro de 2025", "Dezembro de 2024", "Sem data"]);
  const mar = L[0].grupos;
  assert.equal(mar[0].tipo, "momento"); assert.equal(mar[0].momento.id, "m2");   // no mesmo dia, o momento vem antes das fotos soltas
  assert.equal(mar[1].tipo, "dia"); assert.equal(mar[1].dia, "2026-03-10");
  assert.deepEqual(L[1].grupos[0].midias.map((m) => m.id), ["a1"]);
  assert.equal(L[3].ano, null); assert.deepEqual(L[3].grupos[0].midias.map((m) => m.id), ["a4"]);
  const custom = N.memLinha([{ id: "custom", momento_id: "m1", memoria_em: "2024-01-05T12:00:00", capturado_em: "2025-12-02T10:00:00" }], MOM);
  const customGroup = custom.filter((g) => g.rotulo === "Janeiro de 2024")[0];
  assert.ok(customGroup, "a data própria cria o grupo de janeiro de 2024");
  assert.equal(customGroup.grupos[0].tipo, "dia", "data própria tira a mídia da data agrupada do momento");
});

test("memNesteDia: mesmo dia e mês em anos anteriores, do mais recente; 29/02 aparece em 28/02 de ano não bissexto", () => {
  const r = N.memNesteDia(MID, MOM, "2026-12-02");
  assert.deepEqual(r.map((x) => x.anos), [1, 2]);
  assert.deepEqual(r[0].midias.map((m) => m.id), ["a1"]);
  assert.deepEqual(N.memNesteDia(MID, MOM, "2026-12-03"), []);
  const bis = [{ id: "b", capturado_em: "2024-02-29T12:00:00" }];
  assert.equal(N.memNesteDia(bis, [], "2025-02-28").length, 1);
  assert.equal(N.memNesteDia(bis, [], "2028-02-28").length, 0);
  assert.equal(N.memNesteDia(bis, [], "2028-02-29").length, 1);
});

test("memIdadeMeses e memRotuloIdade", () => {
  assert.equal(N.memIdadeMeses("2025-10-15", "2025-11-14"), 0);
  assert.equal(N.memIdadeMeses("2025-10-15", "2025-11-15"), 1);
  assert.equal(N.memIdadeMeses("2025-10-15", "2026-12-20"), 14);
  assert.equal(N.memIdadeMeses("2025-10-15", "2025-10-01"), null);
  assert.equal(N.memIdadeMeses(null, "2025-10-01"), null);
  assert.deepEqual([0, 1, 11, 12, 14, 24, 25].map(N.memRotuloIdade), ["Recém-nascida", "1 mês", "11 meses", "1 ano", "1 ano e 2 meses", "2 anos", "2 anos e 1 mês"]);
});

test("memPessoas e memOlivia: Olivia própria ou herdada do momento, sem acento e sem repetir, só depois do nascimento", () => {
  assert.deepEqual(N.memPessoas(MID[0], MOM[0]), ["Olivia", "Fernanda"]);
  assert.deepEqual(N.memPessoas({ pessoas: ["olívia", "Eddie"] }, { pessoas: ["Olivia"] }), ["Olivia", "Eddie"]);
  const r = N.memOlivia(MID, MOM, "2025-10-15");
  assert.deepEqual(r.map((x) => [x.meses, x.rotulo, x.midias.map((m) => m.id)]), [[1, "1 mês", ["a1"]], [4, "4 meses", ["a5"]]]);
  assert.deepEqual(N.memOlivia(MID, MOM, null), []);
});

test("memBuscar: texto sem acento em título, descrição, legenda, álbum, lugar, cidade, estado e país; período, pessoa e favoritos", () => {
  const D = { momentos: MOM, midias: MID };
  assert.deepEqual(N.memBuscar(D, { texto: "ubatuba" }).momentos.map((m) => m.id), ["m1"]);
  assert.deepEqual(N.memBuscar(D, { texto: "ubatuba" }).midias.map((m) => m.id), ["a1"]);
  assert.deepEqual(N.memBuscar(D, { texto: "SORRISO" }).midias.map((m) => m.id), ["a2"]);
  assert.deepEqual(N.memBuscar(D, { texto: "camera" }).midias.map((m) => m.id), ["a2"], "busca inclui a descrição própria da memória");
  assert.deepEqual(N.memBuscar(D, { texto: "primeiro sorriso" }).midias.map((m) => m.id), ["a2"], "busca inclui o título próprio da memória");
  assert.deepEqual(N.memBuscar(D, { texto: "olivia" }).midias.map((m) => m.id), ["a2"]);
  assert.deepEqual(N.memBuscar(D, { texto: "chocolate" }).momentos.map((m) => m.id), ["m2"]);
  assert.deepEqual(N.memBuscar(D, { de: "2026-01-01", ate: "2026-12-31" }).midias.map((m) => m.id), ["a3", "a5"]);
  assert.deepEqual(N.memBuscar(D, { pessoa: "Olivia" }).midias.map((m) => m.id), ["a1", "a2", "a5"]);
  assert.deepEqual(N.memBuscar(D, { favoritos: true }).midias.map((m) => m.id), ["a5"]);
  assert.deepEqual(N.memBuscar(D, { favoritos: true }).momentos.map((m) => m.id), ["m1"]);
  assert.equal(N.memBuscar(D, {}).midias.length, 5);
});

test("memLixeiraVencida: 30 dias por padrão", () => {
  const agora = Date.parse("2026-12-31T12:00:00Z");
  assert.equal(N.memLixeiraVencida("2026-11-30T12:00:00Z", agora), true);
  assert.equal(N.memLixeiraVencida("2026-12-02T12:00:00Z", agora), false);
  assert.equal(N.memLixeiraVencida("2026-12-20T12:00:00Z", agora, 10), true);
  assert.equal(N.memLixeiraVencida(null, agora), false);
});

test("memMovData: data de criação do vídeo pelo mvhd (versão 0 e 1); sem mvhd ou zero = null", () => {
  const mov = (ver, seg) => { const corpo = ver === 1 ? 32 : 20, b = new DataView(new ArrayBuffer(8 + 8 + corpo)); b.setUint32(0, 16 + corpo); [..."moov"].forEach((c, i) => b.setUint8(4 + i, c.charCodeAt(0)));
    b.setUint32(8, 8 + corpo); [..."mvhd"].forEach((c, i) => b.setUint8(12 + i, c.charCodeAt(0))); b.setUint8(16, ver);
    if (ver === 1) { b.setUint32(20, Math.floor(seg / 4294967296)); b.setUint32(24, seg % 4294967296); } else b.setUint32(20, seg); return b.buffer; };
  const s2025 = Date.UTC(2025, 6, 14, 12, 30, 5) / 1000 + 2082844800;
  assert.equal(N.memMovData(mov(0, s2025)), Date.UTC(2025, 6, 14, 12, 30, 5));
  assert.equal(N.memMovData(mov(1, s2025)), Date.UTC(2025, 6, 14, 12, 30, 5));
  assert.equal(N.memMovData(mov(0, 0)), null);
  assert.equal(N.memMovData(new ArrayBuffer(32)), null);
});

test("pessoas das fotos: lista das marcações (casa primeiro, mais marcadas depois), fileira de chips e sugestão ao digitar", () => {
  const mom = [{ id: "m1", pessoas: ["Tia Ana", "Olivia"] }], mid = [{ id: "1", momento_id: "m1", pessoas: ["Vovó Maria"] }, { id: "2", momento_id: null, pessoas: ["vovo maria", "Tia Ana"] }, { id: "3", momento_id: "m1", pessoas: ["Tia Ana"] }, { id: "4", pessoas: ["Zeca"] }];
  const l = N.memPessoasLista(mid, mom);
  assert.deepEqual(l.map((p) => [p.nome, p.casa, p.fotos, p.momentos]), [["Olivia", true, 2, 1], ["Fernanda", true, 0, 0], ["Rayner", true, 0, 0], ["Eddie", true, 0, 0], ["Tia Ana", false, 3, 1], ["Vovó Maria", false, 2, 0], ["Zeca", false, 1, 0]]);
  assert.deepEqual(l[5].grafias, ["Vovó Maria", "vovo maria"]);
  assert.deepEqual(N.memPessoasLista([], []).map((p) => p.nome), ["Olivia", "Fernanda", "Rayner", "Eddie"]); assert.deepEqual(N.memPessoasLista(null, null).length, 4);
  assert.deepEqual(N.memPessoasFileira(l, ["Zeca"], ["Novo"], 7), ["Olivia", "Fernanda", "Rayner", "Eddie", "Zeca", "Novo", "Tia Ana"]);
  assert.deepEqual(N.memPessoaSugerir(l, [], "VOVO", 8), { achados: ["Vovó Maria"], exata: null, nova: "VOVO", ja: null });
  assert.deepEqual(N.memPessoaSugerir(l, [], " vovo  maria ", 8), { achados: ["Vovó Maria"], exata: "Vovó Maria", nova: null, ja: null }, "nome que já existe não é criado de novo");
  assert.deepEqual(N.memPessoaSugerir(l, ["Vovó Maria"], "vovo maria", 8), { achados: [], exata: null, nova: null, ja: "Vovó Maria" });
  assert.deepEqual(N.memPessoaSugerir(l, ["Olivia"], "", 2), { achados: ["Fernanda", "Rayner"], exata: null, nova: null, ja: null });
  assert.equal(N.memPessoaNome("  Tio   Zé "), "Tio Zé"); assert.equal(N.memPessoaNome('José "Zeca"'), "José Zeca"); assert.ok(N.memPessoaTem(["José Zeca"], 'José "Zeca"')); assert.equal(N.memPessoaNome("x".repeat(60)).length, 40);
});
test("nomes escritos de uma vez: vírgula separa, ' e ' só entre nomes simples, sem repetir", () => {
  const f = N.memPessoaPartes; assert.deepEqual(f("Bruno, Carla , Davi"), ["Bruno", "Carla", "Davi"]); assert.deepEqual(f("Bruno, Carla e Davi"), ["Bruno", "Carla", "Davi"]); assert.deepEqual(f("Ana; ana,, Bia,"), ["Ana", "Bia"]);
  assert.deepEqual(f("João Costa e Silva"), ["João Costa e Silva"]); assert.deepEqual(f(" , "), []); assert.deepEqual(f(null), []); assert.deepEqual(f('"Zé"'), ["Zé"]);
});
test("vídeo do iPhone: a hora e o ponto escritos no arquivo; sem eles, o mvhd e nenhum ponto", () => {
  const b = new TextEncoder().encode("moov....com.apple.quicktime.location.ISO6709..com.apple.quicktime.creationdate....2026-12-31T20:15:42-0300..-10.1234-020.6543+010.000/").buffer;
  assert.equal(N.memMovData(b), Date.UTC(2026, 11, 31, 23, 15, 42)); assert.deepEqual(N.memMovPonto(b), { lat: -10.1234, lon: -20.6543 });
  assert.equal(N.memMovPonto(new TextEncoder().encode("-10.1234-020.6543 sem a chave do iPhone").buffer), null); assert.equal(N.memMovPonto(new ArrayBuffer(4)), null);
  assert.equal(N.cpContaMidias([{ tipo: "image/jpeg" }, { tipo: "image/jpeg" }, { tipo: "", nome: "IMG_1.MOV" }]), "2 fotos e 1 vídeo"); assert.equal(N.cpEhVideo({ tipo: "application/pdf", nome: "a.pdf" }), false); assert.equal(N.cpEhVideo(null), false);
});
