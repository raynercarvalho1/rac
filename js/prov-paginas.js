/* Dia a Dia RAC — provedor "paginas" (Ajustes, Etapa B, 18/12/2026; docs/ajustes.md). Só BUSCA e só do dono: acha as PÁGINAS do RAC pelo nome (e pelo grupo do menu),
   inclusive as ocultas no menu ou pausadas nos Ajustes — é assim que um módulo tirado do menu continua a um toque. Fonte: o registro de rotas (js/rotas.js), sem banco.
   Chave: o id da rota. Evento: paginas.pagina. Link: #<rota>. Espaço: pessoal; compartilhavel:false. Depende de js/prov.js. Só LÊ. */
  provRegistrar({dominio:"paginas",rotulo:"Páginas do RAC",categoria:"sistema",tipos:["paginas.pagina"],espaco:"pessoal",compartilhavel:false,exige:{dono:true},
    buscar:function(op){var paus=typeof modPausados==="function"?modPausados():[],lay=typeof rotasMenuLayout==="function"?rotasMenuLayout():null,ocultos=lay?lay.ocultos:[];
      var itens=rotasMenuItens().filter(function(x){var alvo=NUCLEO.bsNorm(x.titulo+" "+x.ambNome+" "+x.id);return op.termos.every(function(t){return alvo.indexOf(t)>=0})}).slice(0,op.limite);
      return Promise.resolve({itens:itens.map(function(x){var ex=paus.indexOf(x.id)>=0?" · pausado nos Ajustes":ocultos.indexOf(x.id)>=0?" · oculto no menu":"";
        return {id:NUCLEO.tlId("paginas","rota",x.id),tipo:"paginas.pagina",titulo:x.titulo,resumo:"Página do RAC · "+x.ambNome+ex,link:"#"+x.id}})})}});
