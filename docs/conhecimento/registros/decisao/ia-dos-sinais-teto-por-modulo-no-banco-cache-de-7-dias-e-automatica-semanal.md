---
titulo: IA dos Sinais: teto de US$ 5/mês por módulo no banco, cache de 7 dias e automática semanal opcional
tipo: decisao
categoria: ia
tags: ia, sinais, orcamento, ia_reservar, cache, automatica, tendencias
estado: ativo
origem: decisão do dono (Documento 26, seção 3, item 2) e Entrega 3, 11/12/2026
data: 2026-12-11
relacionados: estado/assistente-entrega-3-ia-dos-sinais-teto-tendencias-cache-e-automatica
---

Plano e estado em docs/planejamento/26-assistente-pessoal-e-familiar.md (seção 6) e docs/planejamento/19-registro-de-decisoes.md (seção 17).

## Motivo

O teto precisa ser rígido e valer para qualquer chamada, inclusive duas ao mesmo tempo: só o banco, sob a trava por dono que já protege o teto global, garante isso. O site só evita chamadas desnecessárias.

## Decisão

Decisão do dono: limite rígido de US$ 5/mês para sinais.*, cache de 7 dias por pacote de fatos e no máximo 1 análise automática por semana. Implementação: o teto mora no banco (ia_reservar, migration 087, coluna ia_config.limites_modulo_usd), conferido depois do teto global e antes de gravar, sob a mesma trava por dono; módulo sem chave = só o teto global; valor que não é número recusa. A rac-ia não muda (p_modulo vem da definição da ação). Tendências de vários meses (mercado, sono, treino) são regras puras desligadas por padrão; a IA só redige sobre os números. Cache no aparelho (localStorage por usuário, hash do pacote). Automática no site, com a página aberta, desligada por padrão (sinais-prefs.iaAuto): marca local gravada antes, servidor com 0 chamadas dos Sinais em 7 dias e, sem contagem, não chama; nunca repete depois de erro. "Recorrentes" fica para a Central Financeira (adiada).
