---
titulo: Inbox: marcadores e Importante do provedor são só leitura; .eml e assinatura HTML só no Gmail e no Outlook
tipo: decisao
categoria: inbox
tags: inbox, decisao, marcadores, eml, assinatura, icloud
estado: ativo
origem: 19/12/2026
data: 2026-12-19
relacionados: decisao/inbox-contatos-modelos-e-ia-sem-tabela-de-copia-e-ia-so-no-clique
---

Decisão técnica do Lote 4 (hipótese de produto a confirmar com o dono na validação). (1) Rótulos do Gmail, categorias do Outlook e Importante são mostrados e filtrados, mas nunca gravados pelo RAC: mudam só no provedor; as categorias do Lote 11 continuam só do RAC. Motivo: escrever no provedor exige verbos novos e escopos e duplicaria o conceito de categoria. (2) O .eml e a busca no provedor do iCloud dependem de comando novo no Worker (lista fechada, revisão do dono): até lá a função responde provedor_sem_operacao sem abrir o cofre. (3) A assinatura em HTML só vai quando a assinatura em texto está intacta no corpo (senão sai só o texto), pelo Gmail e pelo Outlook (envio.ts nunca repassa html ao Worker); o site limpa e o servidor confere de novo (htmlEnvioOk). Rascunhos ficam em texto. O .eml não é guardado no RAC (até 10 MB, entregue no aparelho).

## Motivo
Gravar rótulos e categorias no provedor exigiria verbos novos no contrato fechado e duplicaria as categorias do RAC; mostrar e filtrar já resolve a confusão entre contas. O iCloud passa pelo Worker de lista fechada (mudança exige revisão do dono). HTML só com a assinatura intacta evita mandar uma versão formatada diferente do texto que o dono editou, e a dupla conferência (site e servidor) impede HTML perigoso.
