---
titulo: Endereço que responde 400 foi dado como "sem fonte" (Confiança)
tipo: erro
categoria: radar
tags: radar, fontes, confianca, integracao, sem-api
estado: resolvido
origem: estudo do reverse-api-engineer, 02/01/2027
data: 2027-01-02
relacionados: estado/radar-teste-tecnico-das-lojas
---

## Causa

O teste de dezembro chamou /ccstore/v1/products sem parâmetros, recebeu 400 e encerrou a loja como sem fonte. 400 é pedido mal feito, não recusa. Ninguém abriu a página no navegador para ver como ela mesma pede os produtos.

## Solução

Com productIds ou categoryId e o cabeçalho x-ccsite: ConfiancaSorocaba, responde preço, promoção, Clube e EAN. Detalhe em docs/radar-fontes.md.

## Prevenção

Site sem API: procurar nesta ordem, parando na primeira que tiver tudo: dado na própria página, feed ou API publicada, API pública da plataforma (VTEX, Oracle Commerce), pedidos que a página faz (Playwright, aba de rede). Antes de aceitar, comparar os valores com a tela: no Confiança, o preço embutido na página errava 21 de 60. 401, 403, 429 e desafio anti-robô seguem sendo recusa. O método vem do reverse-api-engineer (MIT, github.com/kalil0321/reverse-api-engineer), ferramenta de desenvolvimento: não entra no site, e a gravação dela guarda cookies e senhas, então nunca vai ao repositório.
