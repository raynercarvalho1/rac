---
titulo: Séries de força guardadas em garmin_series; peso digitado no RAC (18/12/2026)
tipo: decisao
categoria: saude
tags: saude, garmin, banco, forca
estado: ativo
origem: entrevista com o dono, 18/12/2026 (Lote 2 do redesenho)
data: 2026-12-18
relacionados: decisao/redesenho-da-saude-4-abas-sem-alertas-cada-informacao-uma-ve
---

O .FIT de cada treino de força já traz as séries (exercício por categoria, repetições, peso, tempo), mas a função só lia ao abrir o treino. Agora a tabela garmin_series (098) guarda, por treino de força, as séries compactas [{e,r,p,t}] (até 200) e um objeto pesos por posição da série. A função garmin preenche só as séries (sincSeries: rotina diária, repescagem e tipo "series" em blocos de 4, para no 429) e nunca grava pesos; o site grava só os pesos (página do treino, 0 a 500 kg). O peso digitado vale sobre o do relógio (NUCLEO.sauPesoSerie). Progressão usa volume quando há peso, senão repetições.

## Motivo

O dono não ajusta exercício nem peso no relógio (o relógio conta repetições e o exercício aparece no Garmin Connect); escolheu digitar o peso opcionalmente no RAC sobre as séries já preenchidas. Guardar as séries evita baixar o .FIT a cada vez e permite a progressão por exercício.
