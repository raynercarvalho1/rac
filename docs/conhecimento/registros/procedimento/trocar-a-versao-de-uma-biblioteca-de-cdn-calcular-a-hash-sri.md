---
titulo: Trocar a versão de uma biblioteca de CDN: calcular a hash SRI numa execução temporária do GitHub Actions
tipo: procedimento
categoria: seguranca
tags: sri, cdn
estado: ativo
origem: Consolidação Técnica, C6
data: 2026-11-29
---

A nuvem de desenvolvimento não alcança as CDNs. Para trocar a versão de uma biblioteca: (1) criar uma branch claude/* só com um workflow temporário (on: push na própria branch) que baixa a URL com curl e imprime sha384-<base64 de openssl dgst -sha384 -binary> e o cabeçalho access-control-allow-origin; (2) ler os logs com gh api repos/<dono>/rac/actions/jobs/<id>/logs; (3) atualizar NUCLEO.SRI_LIBS (nucleo.js) com a URL nova e a hash; (4) o CI de tests/sri_cdn.test.mjs confere a hash na rede e carrega a biblioteca no Chromium com hash certa e errada. Nunca mesclar o workflow temporário. Se um cache do service worker guardar respostas opacas das CDNs, renomear o cache (rac-libs-N).
