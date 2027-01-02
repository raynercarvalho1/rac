---
titulo: Loja que recusa o User-Agent comprido do RAC responde 403 e parece bloqueio
tipo: erro
categoria: radar
tags: radar, confianca, user-agent, 403
estado: ativo
origem: 02/01/2027, ligação do Confiança
data: 2027-01-02
relacionados: erro/endereco-que-responde-400-foi-dado-como-sem-fonte
---

O Confiança respondia 403 ao User-Agent descritivo do Radar e 200 ao curto, no mesmo endereço e minuto.

## Causa

O filtro da loja recusa o texto longo entre parênteses, não o RAC.

## Solução

Cabeçalho próprio da loja com RAC-Radar/1.0 (CABECALHOS_CONFIANCA em varredura.ts), que continua dizendo quem somos.

## Prevenção

Antes de dar a loja como bloqueada, testar o nosso nome curto. Nunca se passar por navegador nem contornar desafio ou captcha.
