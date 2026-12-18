---
titulo: Menu, módulos e barra personalizáveis: camada sobre o menu de sempre
tipo: decisao
categoria: interface
tags: ajustes, menu, barra, modulos
estado: ativo
origem: docs/ajustes.md
data: 2026-12-18
---

A personalização (Ajustes → Menu, Módulos, Barra do celular) só troca a ordem por CSS (--o), põe títulos próprios h4[data-mp] e esconde por classe (mp-oculto, mp-fechado); o HTML padrão do menu não muda. Preferências em pessoal.menu, pessoal.modulos e pessoal.barra, só do dono, sem migration. A casa (Fernanda) nunca é tocada (rotasDono). Pausar tira do menu e da barra e avisa na página; ocultar só tira do menu. Vagas pausada é o padrão de pessoal.modulos. O + da barra é sempre o mesmo nó (movido ou escondido), para o ouvinte de app.js continuar valendo.

## Motivo

O dono quer mudar o menu sem pedir código; um menu paralelo quebraria o registro único de rotas e os testes de antes e depois.
