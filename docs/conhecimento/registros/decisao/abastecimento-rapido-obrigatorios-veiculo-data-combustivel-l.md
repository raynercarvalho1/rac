---
titulo: Abastecimento rápido: obrigatórios veículo, data, combustível, litros e total; km, tanque e fotos opcionais; IA real para dono e casa
tipo: decisao
categoria: veiculos
tags: veiculos, abastecimento, ia, design-system
estado: ativo
origem: 14/12/2026, decisão do dono (sessão de perguntas)
data: 2026-12-14
---

Obrigatórios do lançamento novo: veículo, data, combustível, litros e total. Km (nunca inventada), Completei o tanque (desligado = não informado) e fotos (campo único) são opcionais e completáveis depois (Informar km no histórico, Editar). Preço por litro = total ÷ litros mostrado e nunca gravado; só o preço anotado é gravado. Consumo: âncora = cheio com km; cheio sem km vira do meio; o do meio só precisa dos litros. Repetido: mesma km no dia bloqueia; só o mesmo valor pergunta (Salvar mesmo assim). Edição tem Apagar (dois toques, fotos juntas). C3 fora de FAM; listas de veículos vêm de FAM. Leitura por IA REAL para dono e Fernanda (092): botão só aparece com leitura real (NUCLEO.iaAcaoReal), preenche só o vazio, mostra diferenças, pergunta antes de trocar o veículo; a IA nunca grava. DS-5 autorizado só para Veículos (topo com gasto do mês × anterior, último, consumo com base e gráfico de 12 meses). Sem fila offline. Detalhe: docs/veiculos.md e 19-registro-de-decisoes.md seção 22.

## Motivo

Abastecer tem que ser rápido no celular; a km sem foto travava o lançamento. O consumo segue honesto porque só mede trechos entre tanques cheios com km (âncoras). A IA vira facilidade real, sem demonstração nem colar do Claude.
