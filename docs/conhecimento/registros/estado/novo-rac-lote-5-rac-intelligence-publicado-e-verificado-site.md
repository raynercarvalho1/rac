---
titulo: Novo RAC: Lote 5 (RAC Intelligence) publicado e verificado (site 2026-11-28.2; IA dos sinais dormente)
tipo: estado
categoria: codigo
tags: rac-intelligence, sinais, novo-rac
estado: ativo
origem: Lote 5, 28/11/2026
data: 2026-11-28
relacionados: estado/novo-rac-lote-4-publicado-e-verificado-site-2026-11-28-1-mig
---

PR 127 mesclado (5adb4dc); CI do PR verde (run 451); Testes da main (run 452) reprovou uma vez no teste de navegador 'widget timeline.recente na Minha Casa' (timeout de 15 s, intermitente sob carga) e passou na reexecução do mesmo commit; em 15 rodadas locais dos testes de Timeline uma falhou (14 passaram); no commit anterior ao lote, 6 de 6 passaram, então não é possível afastar de vez um custo pequeno de carga a mais, mas nada aponta defeito no código novo. O domínio serve sw.js VERSAO 2026-11-28.2 e os 8 arquivos alterados idênticos aos da main (sha256); fumaça no site real sem login: núcleo com sg*, #sinais-view, 9 tipos, módulos sinais e widgets-sinais carregam e registram o widget, sem erro de página nem resposta 4xx. Sem migration, sem tabela e sem função publicada: nada de banco foi aplicado. A ação sinais.explicar está no código da rac-ia mas NÃO liberada e a função NÃO foi republicada (proposta 072 não aplicada); o botão de IA responde indisponível. Não verificado pelo agente: o uso logado com dados reais (sem sessão do app). Pendente: decisão do dono sobre a IA dos sinais, Etapa B (rotina e push), Sugerido agora, tipos que dependem de Projetos, Descobrir e medicamentos. Este registro supera estado/novo-rac-lote-4-publicado-e-verificado-site-2026-11-28-1-mig. Estado vigente do Novo RAC: Lotes 1 a 5 publicados (Lote 5 no site 2026-11-28.2).
