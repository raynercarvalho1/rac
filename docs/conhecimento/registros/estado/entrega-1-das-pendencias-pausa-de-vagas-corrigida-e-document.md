---
titulo: Entrega 1 das pendências: pausa de Vagas corrigida e documentação produtiva reconciliada
tipo: estado
categoria: codigo
tags: entrega-1, ci, memorias, producao
estado: ativo
origem: Entrega 1, 03/12/2026
data: 2026-12-03
relacionados: erro/ocultar-vagas-no-menu-quebrou-a-inicializacao-e-expos-vazame
---

Branch Codex/entrega-1-pendencias, baseada no PR #166. Correções locais: inicialização tolera #cnt-vagas ausente, abrirApp tem teardown em falha, expectativas de Vagas e versão 2026-12-03.2 foram alinhadas e o helper de navegador inclui a pilha do erro da página. O teste isolado de acabamento_metis passou 19/19 e o app abriu em cerca de 2 s, sem erros. Grupo 1 completo: 2.874 testes nas três partições, 2.779 passaram, 76 pulos condicionais, 19 todo estruturais e 0 falhas; Grupo 2: 73 testes, 70 passaram, 3 pulos condicionais e 0 falhas. Documentação: mapa atualizado com Radar v18, Garmin v28, rac-ia v25 e rac-inbox v24; migrations 072 aplicada em 28/11/2026 e 075 aplicada em 02/12/2026; Memórias em produção até 078. A 072 foi movida de propostas para supabase/ e continua sem ligar automaticamente sinais.explicar. O PR #159 foi revisado como documentação substituída pelos documentos atuais de Memórias. Pendente: commit/push, CI do PR e revisão final; nenhum merge, migration ou deploy nesta entrega.
