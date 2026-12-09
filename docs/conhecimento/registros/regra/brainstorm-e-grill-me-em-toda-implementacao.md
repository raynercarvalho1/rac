---
titulo: Brainstorm e Grill Me em toda implementação
tipo: regra
categoria: processo
tags: brainstorm, grill-me, protocolo, concepcao, eficiencia
estado: substituido
origem: sessão 02/12/2026 (decisão do dono)
data: 2026-12-02
relacionados: regra/autorizacoes-do-dono, regra/politica-de-testes-proporcional-ao-risco, regra/documentar-ao-concluir-o-lote
---

Toda implementação (funcionalidade, correção ou evolução) passa por Brainstorm e Grill Me numa única rodada consolidada, depois do conhecimento.mjs antes e antes de codificar. Brainstorm: alternativas, reaproveitar o que já existe (kit, núcleo, provedores, widgets), a opção mais simples, impactos e dependências. Grill Me: questionar a própria solução, achar ambiguidades e lacunas, UX, desempenho, manutenção e uma forma melhor. Profundidade proporcional: correção pequena exige poucas linhas; mudança estrutural exige análise registrada em docs/planejamento/19-registro-de-decisoes.md. O agente responde às próprias perguntas pelo código, banco (leitura) e documentos; só pergunta ao dono o que for produto, preferência pessoal ou informação que só ele tem. Não cria etapa, aprovação nem comando extra e não repete análise nem relê documento inteiro; economia de tokens não reduz a qualidade da análise. O skill interativo de grilling não é usado por padrão (docs/planejamento/19-registro-de-decisoes.md, 5.1). Complementa, não substitui, o RAC Knowledge, a autonomia, os lotes, a política de testes, o relatório final (com a linha "Brainstorm/Grill Me"). Texto completo: CLAUDE.md e docs/nuvem.md ("Brainstorm e Grill Me").
