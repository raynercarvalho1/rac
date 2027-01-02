/* Dia a Dia RAC — fonte leve dos arquivos do celular que esperam em Capturas (dono, 01/01/2027; contrato em js/fontes.js). Sem tela e só leitura: as fotos, os vídeos e os documentos pendentes
   (captura_itens, privada do autor) e o endereço temporário (1 h) das 4 miniaturas que o cartão do RAC Hoje mostra. Sem o endereço, o cartão mostra a extensão do arquivo. */
  fonteRegistrar("captura",function(){if(!isOwner())return {v:[],vazio:true,origem:"banco"};
    return Promise.resolve().then(function(){return SB.from("captura_itens").select("id,anexos,criado_em").eq("estado","pendente").order("criado_em",{ascending:false}).limit(300)}).then(sbOk).then(function(l){
      var v=(l||[]).filter(NUCLEO.cpTemArquivo),fotos=v.slice(0,4).map(function(i){return i.anexos[0]}).filter(function(a){return a.path&&(/^image\//.test(a.tipo||"")||NUCLEO.cpEhVideo(a))}).map(function(a){return a.path}),
        r={v:v,vazio:!v.length,ultimo:v.length?v[0].criado_em:null,origem:"banco"};
      if(!fotos.length)return r;
      return Promise.resolve().then(function(){return SB.storage.from("captura").createSignedUrls(fotos,3600)}).then(function(s){var u={};((s&&s.data)||[]).forEach(function(x){if(x&&x.signedUrl)u[x.path]=x.signedUrl});
        v.forEach(function(i){var a=i.anexos[0];if(u[a.path])i.mini=u[a.path]});return r},function(){return r})})});
