---
titulo: Auditoria de alinhamento de repositório, migrations e produção
tipo: diario
categoria: arquitetura
tags: auditoria, producao, documentacao
estado: ativo
origem: PR de documentação da auditoria 06/12/2026; GitHub Actions #47696620942
data: 2026-12-06
relacionados: estado/auditoria-alinhamento-producao-2026-12-06
---

Auditoria transversal em 06/12/2026. Confirmado Worker Inbox p9.6 no run #47696620942, com deployment/version ID e saúde aprovados; proprietário confirmou leitura HTML do iCloud. Carimbos locais do site em sw.js e js/app.js coerentes em 2026-12-06.2.

Produção tem 34 migrations e 9 Edge Functions ACTIVE. Divergências: migrations 071b/071c aplicadas sem fonte na main; 055 aplicada e mantida em propostas por exceção histórica/testes; garmin-sonda ativa v6 sem pasta no repo; fiscal-consulta no repo e não publicada; comentário de Radar desatualizado apesar da função ACTIVE v20. Comparação byte a byte de todas as Edge Functions e leitura independente do SW servido ficaram fora desta rodada.

Fonte detalhada: docs/planejamento/24-auditoria-alinhamento-producao.md.
