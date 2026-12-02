// RAC Memórias · assinatura SigV4 para o Cloudflare R2 (supabase/functions/rac-arquivos/r2.ts). Provada com os exemplos OFICIAIS da AWS (S3, us-east-1, 24/05/2013);
// o R2 usa o mesmo algoritmo com região "auto" e endereço por caminho (<endpoint>/<bucket>/<chave>). Credenciais de exemplo da própria AWS, sem rede.
import { test } from "node:test";
import assert from "node:assert/strict";
import { assinarUrl, assinarUrlBruta, pedidoAssinado, pedidoAssinadoBruto, xmlConcluir, lerUploadId, lerPartes, codificarChave } from "../supabase/functions/rac-arquivos/r2.ts";

const CRED = { id: "AKIAIOSFODNN7EXAMPLE", segredo: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY" };
const DIA = new Date("2013-05-24T00:00:00Z");

test("URL pré-assinada: exemplo oficial da AWS (GET test.txt, 86400 s)", async () => {
  const u = new URL(await assinarUrlBruta({ metodo: "GET", host: "examplebucket.s3.amazonaws.com", caminho: "/test.txt", expiraS: 86400, agora: DIA, cred: CRED, regiao: "us-east-1", servico: "s3" }));
  assert.equal(u.searchParams.get("X-Amz-Signature"), "aeeed9bbccd4d02ee5c0109b86d86835f995330da4c265957d157751f604d404");
  assert.equal(u.searchParams.get("X-Amz-Credential"), "AKIAIOSFODNN7EXAMPLE/20130524/us-east-1/s3/aws4_request");
});

test("pedido com cabeçalhos: exemplo oficial da AWS (GET com Range)", async () => {
  const p = await pedidoAssinadoBruto({ metodo: "GET", host: "examplebucket.s3.amazonaws.com", caminho: "/test.txt", agora: DIA, cred: CRED, regiao: "us-east-1", servico: "s3", extras: { range: "bytes=0-9" } });
  assert.match(p.headers.authorization, /Signature=f0e8bdb87c964420e857bd35b5d6ed310bd44f0170aba48dd91039c6036bdb41$/);
  assert.match(p.headers.authorization, /SignedHeaders=host;range;x-amz-content-sha256;x-amz-date,/);
});

test("R2: endereço por caminho, região auto, chave codificada uma vez só, consulta ordenada", async () => {
  const u = new URL(await assinarUrl({ metodo: "PUT", endpoint: "https://conta.r2.cloudflarestorage.com", bucket: "rac-arquivos", chave: "esp/id/original.jpg", consulta: { uploadId: "a b+c", partNumber: "2" }, expiraS: 900, agora: DIA, cred: CRED }));
  assert.equal(u.host, "conta.r2.cloudflarestorage.com");
  assert.equal(u.pathname, "/rac-arquivos/esp/id/original.jpg");
  assert.match(u.searchParams.get("X-Amz-Credential"), /\/20130524\/auto\/s3\/aws4_request$/);
  assert.equal(u.searchParams.get("uploadId"), "a b+c");
  assert.equal(u.searchParams.get("X-Amz-Expires"), "900");
  assert.equal(codificarChave("a b/ç~"), "a%20b/%C3%A7~");
  const p = await pedidoAssinado({ metodo: "POST", endpoint: "https://conta.r2.cloudflarestorage.com", bucket: "rac-arquivos", chave: "k", consulta: { uploads: "" }, agora: DIA, cred: CRED });
  assert.equal(p.url, "https://conta.r2.cloudflarestorage.com/rac-arquivos/k?uploads=");
  assert.match(p.headers.authorization, /^AWS4-HMAC-SHA256 Credential=AKIAIOSFODNN7EXAMPLE\/20130524\/auto\/s3\/aws4_request/);
});

test("XML do multipart: concluir em ordem; ler uploadId e partes", () => {
  assert.equal(xmlConcluir([{ n: 2, etag: '"b"' }, { n: 1, etag: "a" }]),
    '<CompleteMultipartUpload><Part><PartNumber>1</PartNumber><ETag>"a"</ETag></Part><Part><PartNumber>2</PartNumber><ETag>"b"</ETag></Part></CompleteMultipartUpload>');
  assert.equal(lerUploadId("<InitiateMultipartUploadResult><Bucket>b</Bucket><Key>k</Key><UploadId>XYZ-1</UploadId></InitiateMultipartUploadResult>"), "XYZ-1");
  assert.equal(lerUploadId("<Error/>"), null);
  assert.deepEqual(lerPartes("<ListPartsResult><Part><PartNumber>1</PartNumber><ETag>&quot;e1&quot;</ETag><Size>10485760</Size></Part><Part><PartNumber>3</PartNumber><ETag>\"e3\"</ETag><Size>5</Size></Part></ListPartsResult>"),
    [{ n: 1, etag: '"e1"', tamanho: 10485760 }, { n: 3, etag: '"e3"', tamanho: 5 }]);
});
