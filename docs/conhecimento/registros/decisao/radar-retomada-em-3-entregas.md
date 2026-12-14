---
titulo: Radar de Preços: retomada em 3 entregas com a Central como fonte de entrada
tipo: decisao
categoria: radar
tags: radar, central-de-compras, prioridade, grill-me
estado: ativo
origem: Grill Me de 14/12/2026
data: 2026-12-14
relacionados: erro/radar-falhava-com-42501-no-service-role
---

O dono decidiu evoluir o Radar existente em 3 entregas. Entrega 1: módulo #radar (Hoje, Produtos, Alertas, Ajustes) e ficha; todos os produtos da Central entram, com o resumo copiado para radar_origens (093); prioridade manual e sugerida em campos separados (sugestão por fórmula, sem IA, nunca Urgente nem Pausada, nunca troca a escolha do dono); preço-alvo sugerido = menor preço pago, só com Usar; Fernanda vê e mexe em tudo, sem push. Entrega 2: coleta nas lojas aprovadas no teste técnico, comparação por medida e embalagem, push (≥10% e ≥R$ 1 abaixo do último pago ou abaixo do alvo; silêncio 22h-7h; resumo às 8h) e cron. Entrega 3: SerpApi, prova de conceito do Mercado Livre e lista da semana. Orçamento total US$ 5/mês.

## Motivo

Banco, segurança, orçamento e coletor do Radar já existiam e estavam testados; copiar o resumo desacopla o Radar da Central (nunca grava compra).
