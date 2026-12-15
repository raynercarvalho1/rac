---
titulo: Radar de Preços Entrega 1: migration 093 aplicada, módulo #radar na versão 2026-12-14.3
tipo: estado
categoria: radar
tags: radar, 093, versao, estado
estado: substituido
origem: 14/12/2026
data: 2026-12-14
relacionados: decisao/radar-retomada-em-3-entregas, erro/check-com-nulo-passa
---

093_radar_entrega1 aplicada em produção em 14/12/2026 (20261214233404) e conferida por leitura: 14 colunas em radar_itens, radar_origens e radar_relacoes com RLS casa + mfa restritiva, sem anon, service_role só SELECT em radar_origens, catálogo da auditoria. Site: módulo #radar (js/radar-precos.js) publicado e conferido no ar na versão 2026-12-14.3 (PR #274, squash bd88e2b). Coleta, push e cron do Radar seguem parados até a Entrega 2; o Radar clássico (#mercado/radar) continua para lojas, CEP e SerpApi. Teste técnico das 7 lojas: scripts/radar_sondar_sites.mjs + workflow radar-sondar-sites.yml, resultado em docs/radar-fontes.md.
