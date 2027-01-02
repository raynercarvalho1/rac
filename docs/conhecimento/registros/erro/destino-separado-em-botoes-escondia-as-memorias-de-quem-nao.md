---
titulo: Destino separado em botões escondia as memórias de quem não tem álbum
tipo: erro
categoria: produto
tags: captura, memorias, album, ux
estado: ativo
origem: dono, 02/01/2027
data: 2027-01-02
relacionados: decisao/video-de-capturas-vai-para-memorias-e-album
---

Em Capturas, Pôr num álbum listava só álbuns. Com nenhum álbum criado e várias memórias, o dono via um campo de nome vazio e achava que a lista não carregava.

## Causa

A tela dividia destinos por tabela do banco (memória, álbum), e a pessoa não faz essa distinção; lista vazia virava formulário de criação sem dizer nada.

## Solução

Uma lista só, com grupos Memórias e Álbuns e Novo álbum no fim (cxiFormExistente).

## Prevenção

Escolha de destino junta os tipos parecidos numa lista; quando um tipo está vazio, a tela mostra os outros em vez de só um campo.
