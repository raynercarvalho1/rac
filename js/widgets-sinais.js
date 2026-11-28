/* Dia a Dia RAC — widget "Sinais abertos" da Minha Casa (Lote 5 do novo RAC; docs/planejamento/17, seção 5). Só LÊ: usa o coletor de js/sinais.js (provedores e fontes com a sessão de quem vê; o RLS decide),
   nunca grava dado de negócio, nenhuma cópia, nenhuma tabela nova. Privado (compartilhavel:false, só do dono): o motor recusa em espaço compartilhado antes de ler. Mostra no máximo N sinais pela ordem
   de importância, com o motivo em uma linha; dispensar, adiar, ajustes e a explicação com IA ficam na página #sinais. Estado vazio, carregando (do cartão) e erro (do cartão) tratados. */
  widgetRegistrar({tipo:"sinais.abertos",icone:"🔔",versao:1,titulo:"Sinais abertos",categoria:"Inteligência",dominio:"sinais",compartilhavel:false,exige:{dono:true},
    descricao:"O que o RAC percebeu por regras objetivas e merece atenção: prazos, documentos, caixa parada, robôs e (se você ligar) saúde e compras. Cada um diz o motivo. Sem IA.",
    tamanhos:{min:[4,0],padrao:[6,0],max:[12,8]},acoes:[{rotulo:"Abrir os sinais",rota:"#sinais"}],
    config:[{chave:"limite",rotulo:"Quantos sinais mostrar",tipo:"numero",min:1,max:7,padrao:4}],
    renderizar:function(ctx){return precisa(["sinais"]).then(function(){return sgxAtualizar(false)}).then(function(c){var v=sgxVisao(c),l=v.visiveis.slice(0,ctx.config.limite);
      if(!l.length)return {vazio:true,texto:c.falhas.length?"Nenhum sinal agora, mas parte das fontes não respondeu ("+c.falhas.map(function(f){return f.rotulo}).join(", ")+").":"Nada precisa da sua atenção agora."};
      var corpo=h("div",{class:"rac-pilha"},rkLista(l.map(function(s){return {titulo:s.titulo,sub:s.resumo,meta:rkSelo(s.severidade==="urgente"?"erro":s.severidade==="atencao"?"aviso":"info",NUCLEO.SG_SEV_ROTULO[s.severidade]),href:s.link||"#sinais"}}),true));
      var mais=v.visiveis.length+v.resto.length-l.length;
      corpo.appendChild(h("div",{class:"wm-mais"},rkLink("ter",mais>0?"Ver todos ("+mais+" a mais)":"Abrir os sinais","#sinais")));
      if(c.falhas.length)corpo.appendChild(h("p",{class:"rac-t-legenda",text:"Sem resposta: "+c.falhas.map(function(f){return f.rotulo}).join(", ")+"."}));
      return corpo})}});
