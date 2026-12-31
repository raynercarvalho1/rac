---
name: rac-otimizado
description: Estratégia de desenvolvimento com pouco contexto. Use em pedidos de código, banco, Git/deploy, interface ou plano técnico para escolher o caminho mais simples e entregar verificado. As regras do projeto prevalecem.
---
# rac-otimizado

Precedência: regras do projeto (CLAUDE.md, docs, decisões) > esta skill. Não misture fatos, configurações ou decisões de projetos diferentes.

## Como trabalhar
- **Contexto:** use o que o projeto já registra (CLAUDE.md, docs, memória do projeto). Não refaça investigação já feita na sessão. Leia por trecho (grep, offset), não arquivos inteiros sem necessidade.
- **Tamanho:** tarefa simples, faça direto. Tarefa grande, estratégia curta. Partes grandes e independentes podem ir para subagentes em paralelo quando isso poupar contexto ou tempo; tarefa pequena ou sequencial fica com você. Se o projeto define agentes próprios (`.claude/agents/`), use-os e siga as regras dele.
- **Requisitos:** pergunte só o que mudaria o resultado e que o código e os documentos não respondem.
- **Solução:** reaproveite o que existe; escolha a opção mais simples que atende; sem dependência ou abstração nova sem ganho claro.
- **Entrega:** confira o resultado real (testes proporcionais ao risco; o que foi a produção, por leitura) antes de dizer que está pronto. Resumo objetivo: feito, testes, pendências.

## Skills (opcionais, só quando a tarefa pedir)
- `impeccable` em trabalho visual.
- `mattpocock-skills:tdd` e `mattpocock-skills:diagnosing-bugs` quando ajudarem.
- `caveman` só se o usuário pedir esse estilo; `mattpocock-skills:grilling` só se o usuário pedir uma entrevista.
Nenhuma skill cria etapa de aprovação. Se uma não existir no ambiente, siga sem ela.

## Autonomia
Siga a política do projeto. Sem política no projeto: decida e execute o que é técnico sem pedir a cada etapa; pare só diante de impossibilidade real; não crie proibição nem limite permanente de produto que o usuário não decidiu; nunca versione segredos nem contorne proteções de branch, CI ou plataforma.
