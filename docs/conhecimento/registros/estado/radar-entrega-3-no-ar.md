---
titulo: Radar de Preços Entrega 3: lista da semana e busca SerpApi sob demanda, site 2026-12-15.3
tipo: estado
categoria: radar
tags: radar, versao, estado, serpapi, lista-da-semana
estado: substituido
origem: 15/12/2026
data: 2026-12-15
relacionados: estado/radar-entrega-2-no-ar, decisao/radar-entrega3-semana-e-busca-sob-demanda
---

Supera estado/radar-entrega-2-no-ar. Banco e função iguais aos da Entrega 2 (094 e 095 aplicadas, função radar v24, crons radar-rotina a cada 3 h e radar-resumo às 8h). A Entrega 3 só mexe no site (2026-12-15.3, PR #279, squash fec3d2c, conferido no ar; 2026-12-15.4 deixa clicáveis os indicadores de Hoje, que abrem Produtos filtrado; 2026-12-15.5 corrige o estilo dos cartões da busca dentro do Radar): card "Lista da semana por mercado" em Hoje e card "Outras lojas da internet" (busca SerpApi sob demanda, só o dono) na ficha. A configuração radar-descoberta não existe em produção (valem os limites padrão; rotina de descoberta desligada). A busca SerpApi pela ficha não foi executada pelo agente; o teste real depende do dono logado. Pendente: prova de conceito do Mercado Livre, que depende do aplicativo do dono.
