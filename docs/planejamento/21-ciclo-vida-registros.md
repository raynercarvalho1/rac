# Ciclo de vida dos registros

Issue: #189  
Branch inicial: `feat/ciclo-vida-registros`

## Objetivo

Todo registro que represente uma situação acompanhável deve poder ser finalizado sem ser apagado. A finalização remove a situação dos indicadores de atenção atuais, mas mantém o conteúdo no histórico e na busca. Quando necessário, o registro pode ser reaberto.

## Primeira implementação — Família

O ciclo de vida é armazenado em `registros.dados.cicloVida`, sem nova tabela ou migration:

```json
{
  "estado": "resolvido",
  "em": "AAAA-MM-DDTHH:mm:ss.sssZ",
  "nota": "Observação opcional"
}
```

Estados usados nesta entrega:
- `ativo`: padrão implícito dos registros antigos e dos novos.
- `resolvido`: situação encerrada explicitamente pelo usuário.
- `arquivado`: reservado para uma próxima etapa; não é atribuído automaticamente.

Ações disponíveis nos registros de saúde elegíveis do Eddie e da Olivia:
- **Finalizar**: pede confirmação e observação opcional; grava estado e data.
- **Reabrir**: pede confirmação e volta ao estado ativo, preservando a data e a nota anteriores em `estadoAnterior` no evento de reabertura.

A edição do registro preserva `dados.cicloVida`. A situação resolvida continua visível na Linha do tempo com identificação própria. O resumo "Como está agora" ignora registros resolvidos/arquivados para diagnóstico mais recente e datas de retorno/doses futuras ou vencidas.

## Limites desta entrega

- Não declarar "curado" automaticamente; o rótulo usado é **Resolvido**.
- Não alterar retroativamente nenhum registro existente.
- Não excluir registros, anexos ou dados.
- Não alterar a tabela, RLS, permissões da casa ou experiência da Fernanda.
- Não aplicar ainda a tarefas, compras, projetos ou demais módulos.
- A visão consolidada de Pendências é uma etapa posterior, construída sobre os registros originais, sem cópias.

## Validação pendente

- Testes automatizados e CI.
- Verificação visual em desktop e iPhone.
- Conferir em produção o registro real da dermatite bacteriana do Eddie e só então finalizá-lo mediante ação explícita do proprietário.
- Confirmar que nenhum outro alerta ou provedor externo continue tratando o registro resolvido como pendência.
