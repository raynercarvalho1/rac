/* Dia a Dia RAC — fonte do "Preparado para você" (Lote 6 da excelência, 22/12/2026; contrato em js/fontes.js). Módulo leve, sem tela: as compras entregues que ainda dá para
   devolver (NUCLEO.prepItens), da lista de e-mails que o servidor já guarda. Não abre e-mail nem o serviço do Inbox: o valor da compra só é conhecido depois que a Caixa de entrada
   leu (js/preparado.js) e guardou neste aparelho (rac-prep-valores). Só lê. */
  var PREP_CAMPOS="id,conta_id,pasta_id,uid,recebida_em,assunto,remetente_nome,remetente_endereco";
  function prepFeitos(){var v=PESSOAL.preparados;return v&&Array.isArray(v.feitos)?v.feitos:[]}
  function prepLidos(){try{var v=JSON.parse(localStorage.getItem("rac-prep-valores")||"{}");return v&&typeof v==="object"?v:{}}catch(e){return {}}}
  function prepBuscar(dias){return Promise.resolve().then(function(){var desde=new Date(Date.now()-dias*864e5).toISOString();
    return SB.from("inbox_mensagens_ref").select(PREP_CAMPOS).gte("recebida_em",desde).order("recebida_em",{ascending:false}).limit(1500).then(sbOk)})}
  /* v = devoluções com prazo correndo; 9 dias de e-mails bastam (o prazo é de 7) */
  fonteRegistrar("preparado",function(){if(!isOwner())return {v:[],vazio:true,origem:"banco"};
    return prepBuscar(9).then(function(ms){var l=NUCLEO.prepItens({msgs:ms||[],hoje:hojeISO(),feitos:prepFeitos(),valores:prepLidos(),lembretes:PESSOAL.lembretes}).filter(function(i){return i.tipo==="devolucao"});
      return {v:l,vazio:!l.length,ultimo:l.length?l[0].recebida:null,origem:"banco"}})});
