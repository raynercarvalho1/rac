---
titulo: Nota fixa editável e Capturar com destino claro mesclados na main, site 2026-12-01.1 (conferir no iPhone)
tipo: estado
categoria: Minha Casa
tags: minha-casa, nota-fixa, captura, publicacao
estado: ativo
origem: PR #150 e #151, 01/12/2026
data: 2026-12-01
relacionados: decisao/nota-fixa-se-edita-direto-na-minha-casa-e-capturar-mostra-o, erro/teste-de-tela-digitava-na-folha-enquanto-ela-movia-o-foco-fl
---

Supera estado/entrada-de-nota-curta-central-fiscal-pronta-na-branch-site-2. PR #150 mesclado (3e03cd1): nota fixa com botão Escrever/Editar que grava na hora; Capturar confirma o destino (Caixa de entrada, captura_itens pendente), abre o item em #caixa/<id>, contador com nome e id estável. O CI da main reprovou por corrida de foco num teste novo; PR #151 mesclado (cc4fdeb) corrigiu (foco no texto e testes esperando o foco); CI da main e deploy do Pages concluídos com sucesso. Conferido em produção por download: sw.js com VERSAO 2026-12-01.1 e js/workspace.js, widgets-base.js e captura.js com o código novo. NÃO conferido: o uso no iPhone (cabe ao dono). Observação: o PR #151 mexeu em js/workspace.js sem trocar a versão (2026-12-01.1); aparelhos que já guardaram o workspace.js anterior podem manter por um tempo a folha focando o título em vez do texto (sem perda de dados); a próxima troca de versão resolve. Sem migration, função ou IA.
