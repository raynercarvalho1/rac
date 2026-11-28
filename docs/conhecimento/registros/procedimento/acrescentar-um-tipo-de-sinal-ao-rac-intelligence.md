---
titulo: Acrescentar um tipo de sinal ao RAC Intelligence
tipo: procedimento
categoria: codigo
tags: rac-intelligence, sinais
estado: ativo
origem: Lote 5, 28/11/2026
data: 2026-11-28
---

1) Em nucleo.js, entrada em SG_TIPOS (area, rotulo, peso, padrao ligado ou desligado, sensivel, fonte, versao, regra em texto) e a função pura sgRegra<Fonte> que devolve sgNovo(...) com fatos, link de rota e marco; exporte em RACnucleo. 2) Em js/sinais.js, a fonte em sgxLer (tempo-limite e falha isolada; só lê se o tipo estiver ligado) e a chamada em sgxCalcular. 3) Teste em tests/intelligence_nucleo.test.mjs com o que dispara E o que NÃO dispara (falso positivo), e o pacote da IA sem título. 4) Tipo que usa dado de saúde: sensivel:true e desligado por padrão. 5) Documentar em docs/planejamento/17 e no mapa. Nada de tabela, cópia de dado nem escrita em módulo.
