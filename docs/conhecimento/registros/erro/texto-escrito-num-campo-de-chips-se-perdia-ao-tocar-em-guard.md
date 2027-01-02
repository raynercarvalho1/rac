---
titulo: Texto escrito num campo de chips se perdia ao tocar em Guardar
tipo: erro
categoria: produto
tags: memorias, captura, pessoas, formulario, ux
estado: ativo
origem: dono, 02/01/2027
data: 2027-01-02
relacionados: decisao/pessoas-nas-fotos-com-nome-livre
---

No seletor de pessoas, o nome só entrava pelo botão Criar ou Enter. O dono escreveu três nomes com vírgula, tocou em Guardar e nenhum foi gravado, sem aviso.

## Causa

O formulário lia só os chips marcados e ignorava o texto pendente; o botão Fechar apagava o campo; os testes sempre tocavam em Criar.

## Solução

js/pessoas.js: vírgula separa (NUCLEO.memPessoaPartes) e pesConfirmar marca o texto em Enter, ao sair do campo, em Pronto e, na fase de captura do clique, antes de qualquer botão ler a lista.

## Prevenção

Campo que vira etiqueta: o texto pendente conta no salvar, e o teste cobre escrever e tocar direto em Guardar.
