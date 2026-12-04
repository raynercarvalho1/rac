---
titulo: RAC Tech substitui o Metis como identidade visual do dono, em camada própria (css/rac-tech.css) só em html.logado:not(.casa)
tipo: decisao
categoria: visual
tags: rac-tech, design-system, tokens, identidade
estado: ativo
origem: PR #174, 04/12/2026
data: 2026-12-04
relacionados: decisao/metis-3-6-0-e-a-referencia-visual-oficial-do-dono-aplicada-s
---

A prancha RAC Tech de 10 telas aprovada pelo dono é a referência visual do dono. Implementação: css/rac-tech.css carregado depois de css/rac.css (que não muda), com tokens --rt-* dos dois temas (escuro primário) e o remapeamento dos --rac-* e das variáveis antigas; cor literal só no bloco de tokens; todo seletor prefixado por html.logado:not(.casa). Piloto real no RAC Hoje (sobretítulo com a data, saudação, horizonte SVG próprio por tema, acessos rápidos com ícone, bloco Para hoje). Protótipos das 10 áreas em #componentes/rac-tech/<área>, só com dados de demonstração, sem banco, IA ou armazenamento. Decisões onde a prancha não define: ilustração vetorial própria, sino e avatar apontam para #sinais e #seguranca, título 28 px (faixa do teste 22 a 32), raio 8 em botões e campos. Os demais módulos seguem com o desenho anterior sob os tokens novos até a Etapa D.

## Motivo

Pedido do dono de 04/12/2026: reproduzir a imagem aprovada o mais fielmente possível, com Metis, Dodger e Outfit deixando de ser referência obrigatória, sem tocar a experiência da Fernanda.
