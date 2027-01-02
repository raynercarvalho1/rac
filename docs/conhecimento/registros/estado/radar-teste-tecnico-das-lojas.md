---
titulo: Radar de Preços: teste técnico das 7 lojas (Sam's Club e Atacadão leem preço)
tipo: estado
categoria: radar
tags: radar, fontes, vtex, lojas, estado
estado: ativo
origem: PR #274, 14/12/2026
data: 2026-12-14
relacionados: estado/radar-entrega-1-093-aplicada
---

Execução de 14/12/2026 (job sondar): Sam's Club e Atacadão devolvem preço e EAN pela API pública de catálogo VTEX (/api/catalog_system/pub/products/search), liberada no robots.txt e sem login. Carrefour (mercado.carrefour.com.br) respondeu à API com desafio anti-robô (503): sem fonte, não contornar. Pão de Açúcar (Next.js), Confiança (domínio da loja online não respondeu), Assaí (sem loja online própria) e Chicarolli (domínio inexistente): sem fonte por enquanto. Hipótese para a Entrega 2: o preço da API VTEX pode ser de uma loja padrão e não da cidade do dono (regionalização por CEP).

Atualização de 15/12/2026 (PR #276): o Confiança tem loja online no próprio www.confianca.com.br (Oracle Commerce), mas o robots.txt proíbe qualquer busca, o sitemap vem vazio, a página inicial não traz links de produto e a lista pública do catálogo (/ccstore/v1/products) respondeu 400. Continua sem fonte; fica com o histórico das notas.

Atualização de 02/01/2027: o Confiança deixou de ser "sem fonte". A loja de Sorocaba responde preço, promoção, Clube e EAN em /ccstore/v1/products (leitura de teste; nada ligado no Radar). Ver erro/endereco-que-responde-400-foi-dado-como-sem-fonte.
