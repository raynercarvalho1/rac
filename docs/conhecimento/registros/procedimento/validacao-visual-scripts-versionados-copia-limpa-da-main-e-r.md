---
titulo: Validação visual: scripts versionados, cópia limpa da main e relógio simulado
tipo: procedimento
categoria: visual
tags: validacao, scripts
estado: ativo
origem: Consolidação Técnica, C2 e C3
data: 2026-11-29
---

Procedimento completo em docs/validacao-visual.md. Cópia limpa da main (scripts/validacao_visual_base.sh) para o antes; scripts/validacao_visual_rotas.mjs e _minha_casa.mjs capturam em 440 x 956 (iPhone 16 Pro Max) e 1440, claro e escuro; scripts/validacao_visual_comparar.py prova que a Fernanda não mudou; bash scripts/nuvem_testes.sh --node roda os scripts com o ambiente dos testes. Relógio: bash scripts/testes_relogio.sh roda os testes de Node puro em instantes futuros; navegador e PGlite não aceitam o relógio simulado.
