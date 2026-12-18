---
paths:
  - "js/**"
  - "css/**"
  - "nucleo.js"
  - "mercado.js"
  - "index.html"
  - "radar-precos.html"
  - "sw.js"
  - "tests/**"
---
# Código do site (regra por caminho; o resumo e o porquê estão no CLAUDE.md)

- Siga o estilo dos arquivos vizinhos: `h(tag, attrs, ...filhos)`, textos em português, comentários curtos. `panel()` e `wCard()` são das telas antigas: código novo usa o Design System (abaixo).
- Tudo é global: antes de criar função ou variável de topo, procure se o nome já existe (`tests/estrutura` falha se repetir).
- Funções puras e testáveis vão em `nucleo.js` (`window.RACnucleo`, usadas como `NUCLEO.x`), com teste em `tests/nucleo.test.mjs`. Nada de tela nem de banco no núcleo.
- Todo gráfico novo usa `racDica.ligar`/`racDica.em`, com valor e rótulo fixos em cada barra (há teste).
- Em edições por script Python: caminho e regex como string crua (`r"..."`), senão `\b` vira caractere de controle (há teste).
- Widgets de Minha Casa: só leitura, com estado vazio e erro, `compartilhavel:false` para saúde, e-mail e custos, nada de tabela de cópia nem de escrita (regra completa em `docs/planejamento/14-arquitetura-do-workspace.md`, "Regra de código dos widgets de módulo"). Timeline e Busca: quem agrega dados de vários módulos usa **provedores** (`js/prov.js`), nunca tabela de cópia nem leitura direta das telas (regra completa em `docs/planejamento/15-arquitetura-de-integracao.md`, "Regra de código dos provedores").
- Tela nova usa o Design System (`css/rac.css`, `js/kit.js`: faixa, `rkBtn`, `rkCard`, `rkEstado`, `rkSelo`, tokens), nunca `panel()`/`ghostbtn` para código novo; sem reformulação indiscriminada das telas antigas (a consolidação é por tela, com antes × depois).
- Ao mudar o site, `VERSAO` (sw.js) e `MOD_VERSAO` (js/app.js) trocam juntas; arquivo novo de `js/` entra na lista do `sw.js` e no `index.html`.
