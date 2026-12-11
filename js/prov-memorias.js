/* Dia a Dia RAC — provedor "memorias" (RAC Memórias; Entrega 2 do assistente, Doc 26). Fontes: mem_momentos (o momento, pela data dele) e arquivos + mem_midias (fotos e vídeos ADICIONADOS
   no dia, fora da lixeira). RLS do espaço Casa: o dono e a casa leem as mesmas memórias. Espaço: casa. Compartilhável (é a história da família, já compartilhada pela 074).
   Chaves: memorias:mem_momentos:<id> (link #memorias/momento/<id>) e memorias:arquivos:dia_<AAAA-MM-DD> (um evento por dia com a contagem; link #memorias/linha). Nada de URL de imagem aqui:
   o provedor devolve só referências leves (título, data, contagem). Depende de js/prov.js. Só LÊ. */
  function pvMemMomento(m){var r=[(m.pessoas||[]).slice(0,3).join(", "),m.cidade].filter(Boolean).join(" · ");
    return {id:NUCLEO.tlId("memorias","mem_momentos",m.id),quando:NUCLEO.tlQuandoDe(m.data),diaInteiro:true,categoria:"familia",tipo:"memorias.momento",titulo:m.titulo,resumo:r||"momento",link:"#memorias/momento/"+m.id,versaoFonte:m.atualizado_em}}
  /* fotos e vídeos adicionados: o dia é o de Brasília (criado_em é timestamptz) */
  function pvMemDia(iso){return NUCLEO.tlDia(String(iso||""))}
  function pvMemMidias(dias){return Object.keys(dias).map(function(d){var n=dias[d];
    return {id:NUCLEO.tlId("memorias","arquivos","dia_"+d),quando:NUCLEO.tlQuandoDe(d),diaInteiro:true,categoria:"familia",tipo:"memorias.midias",titulo:n===1?"1 foto ou vídeo adicionado":n+" fotos e vídeos adicionados",resumo:"nas Memórias",link:"#memorias/linha"}})}
  provRegistrar({dominio:"memorias",rotulo:"Memórias",categoria:"familia",tipos:["memorias.momento","memorias.midias"],espaco:"casa",compartilhavel:true,
    lerJanela:function(op){var ate=provDiaDoCursor(op.cursor,op.ate),de=op.de||NUCLEO.somaDiasISO(ate,-30);
      var qm=SB.from("mem_momentos").select("id,titulo,data,pessoas,cidade,atualizado_em").not("data","is",null).lte("data",ate).gte("data",de).order("data",{ascending:false}).order("id",{ascending:false}).limit(op.limite);
      /* janela em UTC que cobre os dias de Brasília pedidos (-03:00) */
      var qa=SB.from("arquivos").select("id,criado_em").is("excluido_em",null).gte("criado_em",de+"T03:00:00Z").lte("criado_em",NUCLEO.somaDiasISO(ate,1)+"T02:59:59Z").order("criado_em",{ascending:false}).limit(1000);
      return Promise.all([qm.then(sbOk),qa.then(sbOk).then(function(arqs){if(!arqs.length)return {arqs:arqs,mem:[]};
        /* quais desses arquivos são das Memórias (os outros módulos também guardam arquivos): em lotes de 150 ids, para a URL do pedido não crescer demais */
        var lotes=[];for(var i=0;i<arqs.length;i+=150)lotes.push(arqs.slice(i,i+150).map(function(a){return a.id}));
        return Promise.all(lotes.map(function(ids){return SB.from("mem_midias").select("arquivo_id").in("arquivo_id",ids).then(sbOk)})).then(function(ls){return {arqs:arqs,mem:[].concat.apply([],ls)}})})]).then(function(r){
        var ehMem={},dias={};r[1].mem.forEach(function(m){ehMem[m.arquivo_id]=1});
        r[1].arqs.forEach(function(a){if(!ehMem[a.id])return;var d=pvMemDia(a.criado_em);if(d&&d>=de&&d<=ate)dias[d]=(dias[d]||0)+1});
        var ev=NUCLEO.tlOrdenar(r[0].map(pvMemMomento).concat(pvMemMidias(dias))).slice(0,op.limite);
        return {eventos:ev,esgotado:r[0].length<op.limite}})}});
