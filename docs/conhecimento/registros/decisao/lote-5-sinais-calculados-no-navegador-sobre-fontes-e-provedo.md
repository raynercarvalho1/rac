---
titulo: Lote 5: os sinais são calculados no navegador, a partir das fontes e dos provedores já existentes (N-51 a N-58)
tipo: decisao
categoria: arquitetura
tags: rac-intelligence, sinais, novo-rac
estado: ativo
origem: Lote 5, 28/11/2026
data: 2026-11-28
---

O RAC Intelligence do Lote 5 percebe por regras puras NUCLEO.sg* rodando no navegador, sobre as fontes e provedores existentes e com a sessão de quem vê (o RLS decide). Nada de estrutura nova no servidor: o lote não cria armazenamento, fila nem função. A estrutura sinais do Monitor segue como está e é só lida como fonte. Catálogo v1 de 9 tipos; saúde e finanças vêm DESLIGADOS e um tipo desligado nem lê a fonte (Documento 04, seção 7). Dispensar, adiar e ligar tipos ficam numa chave de preferências do dono (sinais-prefs); sinal dispensado só volta se o marco (severidade e faixa) mudar; no máximo 7 sinais e 3 por área. Hipótese só de pares enumerados em SG_RELACOES, sempre cautelosa. A Caixa recebe sugestão só por clique e nunca encaminha. Sem push (Etapa B fica pendente). O espaço do sinal (espaco_id) fica para o primeiro sinal de espaço compartilhado (Lote 8). Detalhe e Grill Me: docs/planejamento/19, seção 10.

## Motivo

isolamento por construção, nenhuma cópia de dado e custo zero; o servidor só entra quando houver push ou sinal de espaço compartilhado.
