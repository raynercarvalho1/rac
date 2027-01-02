---
titulo: Teste esperava sumir uma classe de carregando que o site não usa (falha só no CI)
tipo: erro
categoria: testes
tags: ci, teste, sinais, carregando
estado: ativo
origem: CI do PR #386
data: 2027-01-01
---

## Causa

tests/assistente_sinais_ia.test.mjs esperava sumir .rac-estado--carregando, mas rkEstado("carregando") e loading() só marcam aria-busy. A espera passava na hora, e numa máquina lenta o teste lia SGX.dados ainda nulo.

## Solução

Esperar o dado: SGX.dados ou SGX.erro preenchido e SGX.carregando falso. Atrasar sgxLer 700 ms reproduzia a falha e agora passa.

## Prevenção

Espera por ausência confere antes se o seletor existe no site; prefira esperar o estado final. O carregando do RAC é [aria-busy].
