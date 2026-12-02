---
titulo: Olivia: medicação é um registro por administração; Início é um painel de atividades recentes
tipo: decisao
categoria: familia
tags: olivia, medicacao, inicio, registros
estado: ativo
origem: Lote Olivia: medicações e nova página inicial
data: 2026-12-02
---

Decidido (02/12/2026, dono delega Brainstorm e Grill Me ao agente). Medicação = tipo 'medicacao' na mesma tabela registros (sem tabela nem migration): título = nome do medicamento; dados.hora (HH:MM), dados.dose, dados.unidade, dados.via, dados.motivo, dados.vet (quem orientou); valor = 'dose unidade'; detalhes = observações. Cada dose dada é um registro próprio e nunca é agrupada. Receita e tratamento (tipo 'tratamento', dados.meds, famMeds) é o PRESCRITO e continua separado: a aba Remédios mostra primeiro 'Administrações registradas' (por medicamento e histórico) e depois 'Remédios e tratamentos'. Só a Olivia tem a opção (FAM.olivia.medicacao); o Eddie não ganha, mas registro existente continua editável. A aba Resumo da Olivia vira Início: a lista de atividades (único conteúdo do Início, sem título, subtítulo nem atalhos: o quadro 'Atividades recentes' com os botões Registrar medicação, Vacina e Outro registro foi removido em 02/12/2026 a pedido do dono por ser redundante com o + Adicionar registro do topo; o botão Registrar medicação segue na aba Remédios; o 'Resumo de hoje' foi removido em 02/12/2026 por ser redundante e as funções famResumoDia, famAtivGrupo e famDiaLocal saíram do núcleo; cada atividade é uma grade fixa ícone 32 px | título | data com a descrição abaixo, alinhada ao título; classes oli-*) (um item por registro, dia, depois hora, depois lançamento; sem datas futuras, ficha da caderneta nem foto de perfil; 20 por vez com Ver mais; toque abre detalhes com Editar e Ver completo). Regras puras em NUCLEO (famAtividades, famResumoDia, famAdmins, famAdminsPorMed, famDoseTxt). O provedor da linha do tempo passou a levar a hora (dados.hora). O diário do Napper segue na aba Dia a dia.

## Motivo

A página inicial priorizava indicadores e escondia registros do dia (quatro vacinas cadastradas não apareciam); tratamento prescrito não pode ser confundido com dose efetivamente dada.
