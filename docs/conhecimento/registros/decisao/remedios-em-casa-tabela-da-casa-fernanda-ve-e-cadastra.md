---
titulo: Remédios em casa: dados da casa, Fernanda vê e cadastra
tipo: decisao
categoria: casa
tags: remedios, medicamentos, casa, fernanda, agenda
estado: ativo
origem: 12/12/2026, pedido do dono (PR #264, migration 090)
data: 2026-12-12
relacionados: decisao/financas-contas-da-casa-na-chave-contas-da-pessoal-avisos-pe
---

Remédios em casa (#remedios, 12/12/2026) usa medicamentos (090) com user_id = dono_da_casa(), política casa e trava mfa, como a Lista (009): dono e Fernanda leem e gravam (D-02 medicamentos = vê e cadastra). Fotos no cofre familia (pasta <dono>/medicamentos/<id>), pelo enviarArquivos da Família. service_role só lê (resumo da manhã). Avisos de validade (30 dias) pela Agenda (medAgenda), por um sinal próprio casa.remedio_vence e no resumo da manhã do dono e da casa (marca casa, ./#remedios em CASA_ROTAS). Sem IA, sem dose.

## Motivo

Dado da casa com foto não cabe na chave do dono; reaproveitar o padrão da Lista e o cofre familia evita política nova. O sinal próprio dá a janela de 30 dias que a regra genérica da Agenda (3 dias) não dá.
