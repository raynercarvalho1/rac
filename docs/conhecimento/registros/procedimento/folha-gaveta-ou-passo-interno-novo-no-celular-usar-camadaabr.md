---
titulo: Folha, gaveta ou passo interno novo no celular: usar camadaAbrir/camadaFechar (voltar do iPhone desfaz a etapa)
tipo: procedimento
categoria: interface
tags: mobile, iphone, historico, navegacao
estado: ativo
origem: RAC Mobile Lote 2, 08/12/2026
data: 2026-12-08
relacionados: decisao/rac-mobile-pwa-instalada-camada-mobile-no-mesmo-codigo-sem-c
---

No app instalado no iPhone o gesto da borda é history.back(). Toda folha, gaveta, tela interna ou passo que se fecha com Voltar: ao abrir, id=camadaAbrir(fechar) (js/app.js; devolve 0 fora do celular/toque); ao fechar sozinho (botão, salvar), camadaFechar(id); fechar() devolvendo false mantém a camada. Página com passos internos registra VOLTAR_LOCAL e VOLTAR_LOCAL_TEM e chama racPassoLocal() depois de desenhar (modelo: Inbox, inboxTemPasso). Formulário com botão Salvar/Registrar/Gravar/Enviar já ganha a guarda 'Sair sem salvar?' sozinho. route() solta as camadas; entradas mortas são puladas. Teste: tests/mobile_navegacao.test.mjs.
