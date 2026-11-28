---
titulo: Consulta contextual: antes compacto, mapa por termo e leitura só da seção pertinente
tipo: procedimento
categoria: documentacao
tags: doctor-rac, contexto, mapa
estado: ativo
origem: Lote 4.1 Doctor RAC, 28/11/2026
data: 2026-11-28
---

1) node scripts/conhecimento.mjs antes com a tarefa descrita em palavras do assunto (evite só números de lote). 2) node scripts/conhecimento.mjs mapa termo para achar o módulo; nunca leia docs/mapa.md inteiro (36 KB). 3) Leia a seção indicada (Read com offset na linha) e abra documento inteiro só em escopo transversal. 4) ver tipo/nome abre um registro completo; --completo traz tudo. 5) Para o que é seguro: RLS, permissões, integridade e testes do módulo nunca saem do roteiro por economia. Fonte: docs/conhecimento.md, seção Consulta contextual.
