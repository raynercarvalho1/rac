---
titulo: Radar de Preços Entrega 2 no ar: 094 e 095 aplicadas, função radar v24, site 2026-12-15.2
tipo: estado
categoria: radar
tags: radar, 094, 095, versao, estado, cron
estado: substituido
origem: 15/12/2026
data: 2026-12-15
relacionados: estado/radar-entrega-1-093-aplicada, decisao/radar-entrega2-catalogo-e-alertas, erro/vtex-price-ja-e-por-kg
---

Supera estado/radar-entrega-1-093-aplicada. Em produção desde 15/12/2026, conferido por leitura: 094_radar_entrega2 (radar_alertas com casa só leitura e mfa, grants mínimos do servidor, crons radar-rotina 20 */3 * * * e radar-resumo 3 11 * * * com o segredo do Vault) e 095_radar_sem_cep (o servidor não lê o CEP). Função radar versão 24 publicada pelo workflow radar-publicar.yml (CLI 3.6.0, só main). Site 2026-12-15.2 (PRs #276 e #277). Fontes: Atacadão e Sam's Club, preço padrão do site; Confiança sem fonte. 2ª rodada real: 15 produtos, 15 preços, sem erro, alertas só na tela. A 1ª rodada teve preços por kg errados; foram corrigidos por linhas com corrige_id (o histórico só aceita acréscimo). Pendente: Entrega 3 (SerpApi, prova do Mercado Livre depois do aplicativo do dono, lista da semana).
