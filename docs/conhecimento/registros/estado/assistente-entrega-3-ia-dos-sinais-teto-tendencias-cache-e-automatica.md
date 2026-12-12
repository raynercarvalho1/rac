---
titulo: Assistente Entrega 3: IA dos Sinais com teto de US$ 5/mês (087 aplicada), tendências, cache e automática semanal (site 2026-12-11.5)
tipo: estado
categoria: arquitetura
tags: assistente, sinais, ia, orcamento, tendencias, estado
estado: ativo
origem: Entrega 3, 11/12/2026
data: 2026-12-11
relacionados: decisao/ia-dos-sinais-teto-por-modulo-no-banco-cache-de-7-dias-e-automatica-semanal, estado/assistente-entrega-2-no-ar-possivelmente-acabando-e-sua-semana
---

Migration 087 aplicada em produção em 11/12/2026 e conferida por leitura (limites_modulo_usd = {"sinais":5}; ia_reservar com o teto do módulo; execução só do service_role). rac-ia sem nova versão. Site 2026-12-11.5: 3 tipos novos de sinal (financas.tendencia_mercado, saude.sono_tendencia, saude.treino_tendencia; 12 no catálogo), cache de 7 dias, automática semanal desligada por padrão e gasto do mês contra US$ 5 na página #sinais. Testes: assistente_sinais_ia (14) e ia_limite_modulo_sql (8). Pendente: validação física do dono no iPhone; Entrega 5 (Fernanda nos resumos, captura universal); Entrega 4 adiada.
