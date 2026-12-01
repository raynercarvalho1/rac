# Validação visual (procedimento versionado · Consolidação Técnica, C3)

Como validar uma mudança visual sem depender de memória de sessão. Tudo roda na nuvem, em Chromium, com o app completo sobre o Supabase simulado (`tests/_app_simulado.mjs`). **Aparelho de referência do dono: iPhone 16 Pro Max (440 × 956 pt, 3x)**; os scripts já capturam nessa tela.

## Ferramentas (em `scripts/`)
| Script | Para quê |
|---|---|
| `validacao_visual_base.sh <pasta> [ref]` | Cópia **limpa** da `main` (`git archive`) para o "antes". Nunca compare com a árvore de trabalho: ela já tem a mudança e contamina o "antes". |
| `validacao_visual_rotas.mjs <saida> <dono\|casa> [rotas\|todas]` | Abre cada rota com dados ricos em todas as tabelas (claro e escuro; computador 1440 e iPhone 16 Pro Max 440 × 956), mede registros e ícones, **cartões repetidos sem ícone**, rolagem lateral e erros de página e grava capturas. Com `ROTAS_TODAS=a,b,c` define o que "todas" significa. |
| `validacao_visual_minha_casa.mjs <saida> [pessoal\|casa]` | Monta a Minha Casa com widgets de registros e compras; 3 telas × 2 temas; texto cortado e rolagem lateral. |
| `validacao_visual_tipografia.mjs` | Maiores tamanhos de fonte por rota, com a classe responsável. |
| `validacao_visual_comparar.py <antes> <depois> [limiar] [montagens]` | Compara capturas de mesmo nome (pixels que mudaram, caixa da mudança) e grava montagens ANTES \| DEPOIS. Prova que o que **não** devia mudar (a Fernanda) ficou idêntico. |
| `testes_relogio.sh [arquivos]` + `relogio_falso.mjs` | Roda os testes de Node puro em instantes futuros (virada de dia, de ano, 29/02, janela das 09h UTC) para achar teste que depende da hora ou do dia. |

Rodar um script: `bash scripts/nuvem_testes.sh --node scripts/validacao_visual_rotas.mjs <saida> dono agenda,lista`; para o "antes", `RAC_RAIZ=<pasta da cópia limpa>` antes do comando.

## Roteiro de uma mudança visual
> **Proporcional ao escopo (política de 01/12/2026, `docs/nuvem.md`, "Política de testes").** O iPhone 16 Pro Max real do dono é a validação principal. Ajuste pontual (CSS, ícone, espaçamento, dimensão, tipografia): rode só o teste do componente e **uma** medição ou captura Chromium do que mudou (440 × 956; desktop só se a mudança for de desktop), sem as 4 larguras × 2 temas. O roteiro completo abaixo vale para mudança **transversal** (tokens, tema, shell, componente global do Design System) ou quando houver justificativa técnica escrita no relatório.
1. `node scripts/conhecimento.mjs antes "<tarefa>"`; identifique os componentes e as regras CSS responsáveis (tokens `--rac-*`, `rk*`), sem CSS duplicado.
2. Cópia limpa da `main` (`validacao_visual_base.sh`) e capturas do **antes** com os scripts.
3. Implemente; capturas do **depois** com os mesmos scripts; `validacao_visual_comparar.py` para dono e Fernanda. O que não devia mudar tem de dar "igual".
4. Meça: rolagem lateral, texto cortado, sobreposição, alvos de 44 px, contraste (≥ 4,5:1 para texto, ≥ 3:1 para glifo), nas telas: iPhone 16 Pro Max 440 × 956, 390, tablet 820 e computador 1440, claro e escuro.
5. Teste automatizado do que foi corrigido que **reprove no código anterior** (padrão: `tests/acabamento_metis.test.mjs`, `tests/menu_lateral.test.mjs`, `tests/registros_visual.test.mjs`).
6. Testes proporcionais ao escopo (suíte completa local só se transversal), PR, CI completo verde, merge e conferência no ar (`sw.js`, `app.js`, `rac.css?v=`).

## Limites conhecidos
- Sem iPhone nem WebKit na nuvem: a conferência no aparelho real é do dono (`docs/roteiro-validacao-metis.md`).
- Rotas sem dado no simulador (carreira, rede, alimentação, compras online) só se confirmam com dado real (`docs/planejamento/22-matriz-registros-e-icones.md`).
- Os testes de navegador e os de banco (PGlite) não aceitam o relógio simulado: o navegador e o Postgres têm o relógio deles.
