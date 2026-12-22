---
titulo: Navegar logo depois de fechar a folha do + desfazia a ida à página
tipo: erro
categoria: Interface
tags: camera, historico, captura, camadas
estado: ativo
origem: js/app.js
data: 2026-12-22
---

fecharCaptura() agenda um history.back() para tirar a camada da folha. Um location.hash trocado por um evento que chega nesse intervalo (foto da câmera) é desfeito e o dado levado por capPedir se perde. Solução: capCamera espera CAMADA_IGN zerar. Prevenção: navegação disparada por evento assíncrono depois de fechar uma camada espera CAMADA_IGN; trocar o hash no mesmo toque continua seguro.
