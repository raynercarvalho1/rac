/* RAC Memórias · motor de envio ao Cloudflare R2 (docs/memorias.md). O arquivo vai DIRETO do aparelho ao R2, em partes de 10 MiB (até 3 ao mesmo tempo), por URLs temporárias
   que a função rac-arquivos assina; nunca passa pelo Supabase e nunca é lido inteiro na memória (só Blob.slice de uma parte por vez).
   Miniatura (400 px) e versão leve (1600 px) são feitas aqui, por canvas; vídeo ganha a capa pelo primeiro quadro. Sem prévia possível (ex.: HEIC no Chrome), o original sobe assim mesmo.
   Retomada: só metadados (nome, tamanho, data) ficam em localStorage ("rac-arq-pendentes"); com a página fechada o navegador perde o arquivo, então a pessoa o escolhe de novo e só
   as partes que faltam sobem (o servidor lista as partes no próprio R2). Exporta window.RACarquivos. */
(function(raiz){
    var PARTE=10485760,PARALELO=3,TENTATIVAS=3,CHAVE="rac-arq-pendentes",MINI=400,LEVE=1600;
    var C={invocar:null,fetch:null,armazenamento:null,preparar:null,esperar:null};
    function nucleo(){return raiz.NUCLEO||raiz.RACnucleo}
    function arm(){return C.armazenamento||raiz.localStorage}
    function esperar(ms){return C.esperar?C.esperar(ms):new Promise(function(ok){setTimeout(ok,ms)})}
    function invocar(corpo){
      if(C.invocar)return C.invocar(corpo);
      return raiz.SB.functions.invoke("rac-arquivos",{body:corpo}).then(function(r){
        if(r&&r.error){var c=r.error.context;if(c&&typeof c.json==="function")return c.json().then(function(j){return {ok:false,erro:j&&j.erro||"rede"}},function(){return {ok:false,erro:"rede"}});return {ok:false,erro:"rede"}}
        return r&&r.data||{ok:false,erro:"rede"}},function(){return {ok:false,erro:"rede"}})}
    function enviarHttp(url,corpo){return (C.fetch||raiz.fetch)(url,{method:"PUT",body:corpo})}

    /* tipo e extensão */
    var POR_EXT={jpg:"image/jpeg",jpeg:"image/jpeg",png:"image/png",heic:"image/heic",heif:"image/heif",webp:"image/webp",gif:"image/gif",mov:"video/quicktime",mp4:"video/mp4",m4v:"video/x-m4v"};
    function extDe(f){var m=/\.([a-z0-9]{1,8})$/i.exec(f.name||""),e=m?m[1].toLowerCase():"";if(e)return e;for(var k in POR_EXT)if(POR_EXT[k]===f.type)return k;return "bin"}
    function tipoDe(f){var t=String(f.type||"").toLowerCase();if(/^(image|video)\/[a-z0-9.+-]{1,60}$/.test(t))return t;return POR_EXT[extDe(f)]||""}
    function dataLocal(ms){var d=new Date(ms),z=function(n){return (n<10?"0":"")+n};return d.getFullYear()+"-"+z(d.getMonth()+1)+"-"+z(d.getDate())+"T"+z(d.getHours())+":"+z(d.getMinutes())+":"+z(d.getSeconds())}

    /* leitura de UMA fatia (nunca o arquivo inteiro) */
    function lerFatia(f,ini,fim){var b=f.slice(ini,fim);if(b.arrayBuffer)return b.arrayBuffer();return new Promise(function(ok,erro){var r=new FileReader();r.onload=function(){ok(r.result)};r.onerror=erro;r.readAsArrayBuffer(b)})}
    function hex(buf){var b=new Uint8Array(buf),s="";for(var i=0;i<b.length;i++)s+=(b[i]<16?"0":"")+b[i].toString(16);return s}
    /* hash do arquivo = SHA-256 da lista de SHA-256 de cada parte de 10 MiB (o mesmo arquivo dá sempre o mesmo hash; evita subir duas vezes) */
    function hashArquivo(f,aoProg){var partes=nucleo().arqPartes(f.size,PARTE),hs=[],i=0;
      function prox(){if(i>=partes.length)return raiz.crypto.subtle.digest("SHA-256",new TextEncoder().encode(hs.join(""))).then(hex);
        var p=partes[i++];return lerFatia(f,p.ini,p.fim).then(function(b){return raiz.crypto.subtle.digest("SHA-256",b)}).then(function(d){hs.push(hex(d));if(aoProg)aoProg(i/partes.length);return prox()})}
      return prox()}

    /* prévias por canvas */
    function reduzir(fonte,w,h,lado,q){var e=Math.min(1,lado/Math.max(w,h)),c=document.createElement("canvas");c.width=Math.max(1,Math.round(w*e));c.height=Math.max(1,Math.round(h*e));
      c.getContext("2d").drawImage(fonte,0,0,c.width,c.height);return new Promise(function(ok){c.toBlob(function(b){ok(b)},"image/jpeg",q)})}
    function prevImagem(f){return new Promise(function(ok,erro){var u=URL.createObjectURL(f),img=new Image();
      img.onload=function(){var w=img.naturalWidth,h=img.naturalHeight;Promise.all([reduzir(img,w,h,MINI,0.78),reduzir(img,w,h,LEVE,0.82)]).then(function(b){URL.revokeObjectURL(u);ok({largura:w,altura:h,mini:b[0],leve:b[1]})},function(e){URL.revokeObjectURL(u);erro(e)})};
      img.onerror=function(){URL.revokeObjectURL(u);erro(new Error("sem_previa"))};img.src=u})}
    function prevVideo(f){return new Promise(function(ok,erro){var u=URL.createObjectURL(f),v=document.createElement("video"),fim=false;
      var sair=function(e,r){if(fim)return;fim=true;clearTimeout(t);URL.revokeObjectURL(u);if(v.parentNode)v.parentNode.removeChild(v);e?erro(e):ok(r)},dur=function(){return isFinite(v.duration)?Math.round(v.duration*100)/100:null},
          t=setTimeout(function(){v.videoWidth?sair(null,{largura:v.videoWidth,altura:v.videoHeight,duracao:dur()}):sair(new Error("sem_previa"))},15000);   /* sem o quadro, ficam a medida e a duração; a tela mostra o próprio vídeo parado (rkVideoMini) */
      v.muted=true;v.playsInline=true;v.setAttribute("playsinline","");v.preload="auto";v.style.cssText="position:fixed;left:0;top:0;width:2px;height:2px;opacity:0;pointer-events:none";document.body.appendChild(v);   /* o iOS só decodifica o quadro com o vídeo na página */
      var pos=false,des=false;
      v.onloadedmetadata=function(){try{var p=v.play();if(p&&p.then)p.then(function(){v.pause()},function(){})}catch(e){}   /* sem tocar (mudo), o iPhone pode não carregar o quadro */
        try{v.currentTime=Math.min(0.5,(v.duration||1)/10)}catch(e){sair(e)}};
      v.onloadeddata=v.oncanplay=function(){if(pos)quadro()};v.onseeked=function(){pos=true;quadro()};
      function quadro(){if(des||v.readyState<2)return;var w=v.videoWidth,h=v.videoHeight;if(!w||!h)return sair(new Error("sem_previa"));des=true;
        Promise.all([reduzir(v,w,h,MINI,0.78),reduzir(v,w,h,LEVE,0.82)]).then(function(b){sair(null,{largura:w,altura:h,duracao:dur(),mini:b[0],capa:b[1]})},sair)}
      v.onerror=function(){sair(new Error("sem_previa"))};v.src=u})}
    /* data de criação de vídeo: anda pelos átomos do topo (só cabeçalhos de 16 bytes) até o moov e lê o mvhd; nunca o vídeo inteiro */
    function movInfo(f){var pos=0,voltas=0;
      function prox(){if(pos+8>f.size||voltas++>40)return Promise.resolve(null);
        return lerFatia(f,pos,Math.min(f.size,pos+16)).then(function(b){var v=new DataView(b),tam=v.getUint32(0),tipo=String.fromCharCode(v.getUint8(4),v.getUint8(5),v.getUint8(6),v.getUint8(7));
          if(tam===1&&b.byteLength>=16)tam=v.getUint32(8)*4294967296+v.getUint32(12);else if(tam===0)tam=f.size-pos;if(tam<8)return null;
          if(tipo==="moov")return lerFatia(f,pos,Math.min(f.size,pos+Math.min(tam,4194304))).then(function(m){var p=nucleo().memMovPonto(m),ms=nucleo().memMovData(m);return {data:ms?dataLocal(ms):null,lat:p?p.lat:null,lon:p?p.lon:null}});
          pos+=tam;return prox()})}
      return prox().then(null,function(){return null})}
    /* o que se sabe do arquivo antes de enviar: tipo, tamanho de tela, data (EXIF, senão a do arquivo) e as prévias (null se não deu) */
    function preparar(f){
      if(C.preparar)return C.preparar(f);
      var tipo=tipoDe(f),video=/^video\//.test(tipo),data=f.lastModified?{em:dataLocal(f.lastModified),origem:"arquivo"}:{em:null,origem:"arquivo"};
      var ponto=null,exif=(video?movInfo(f):lerFatia(f,0,Math.min(f.size,262144)).then(function(b){return nucleo().memExif(b)},function(){return null})).then(function(x){ponto=x&&x.lat!==null?{lat:x.lat,lon:x.lon}:null;return x&&x.data});
      var prev=(video?prevVideo(f):prevImagem(f)).then(null,function(){return {}});
      return Promise.all([exif,prev]).then(function(r){var p=r[1]||{};
        return {tipo:tipo,ext:extDe(f),largura:p.largura||null,altura:p.altura||null,duracao:p.duracao||null,capturado_em:r[0]||data.em,origem_data:r[0]?"exif":data.origem,mini:p.mini||null,leve:p.leve||null,capa:p.capa||null,ponto:ponto}})}
    /* o ponto exato da foto (autorização do dono, 24/12/2026) fica em mem_midias; falhar aqui não desfaz o envio (a rotina gps_fotos preenche depois) */
    function guardarPonto(id,info,extra){var p=extra.lat!=null&&extra.lon!=null?extra:info.ponto;if(!p||p.lat==null||!raiz.SB||!raiz.SB.from)return Promise.resolve();var d={lat:p.lat,lon:p.lon};if(extra.local_texto)d.local_texto=extra.local_texto;
      return Promise.resolve().then(function(){return raiz.SB.from("mem_midias").update(d).eq("arquivo_id",id)}).then(function(){},function(){})}

    /* pendentes (só metadados) */
    function pendentes(){try{var l=JSON.parse(arm().getItem(CHAVE)||"[]");return Array.isArray(l)?l:[]}catch(e){return []}}
    function guardar(l){try{arm().setItem(CHAVE,JSON.stringify(l))}catch(e){}}
    function marcar(p){var l=pendentes().filter(function(x){return x.id!==p.id});l.push(p);guardar(l)}
    function tirar(id){guardar(pendentes().filter(function(x){return x.id!==id}))}

    /* envia as partes que faltam: 3 ao mesmo tempo; até 3 tentativas por parte; URL vencida (403/400) = pede URLs novas ao servidor e continua */
    function subirPartes(f,id,urls,aoBytes){var fila=Object.keys(urls).map(Number).sort(function(a,b){return a-b}),erroFinal=null,renovando=null;
      function renovar(){if(!renovando)renovando=invocar({operacao:"estado_envio",id:id}).then(function(r){renovando=null;if(!r||!r.ok)throw new Error(r&&r.erro||"rede");(r.partes||[]).forEach(function(p){urls[p.n]=p.url})});return renovando}
      function uma(n,tent){var ini=(n-1)*PARTE,fim=Math.min(f.size,n*PARTE);
        return enviarHttp(urls[n],f.slice(ini,fim)).then(function(r){
          if(r&&r.status>=200&&r.status<300){aoBytes(fim-ini);return}
          if(r&&(r.status===403||r.status===400)&&tent<TENTATIVAS)return renovar().then(function(){return uma(n,tent+1)});
          if(r&&r.status>=500&&tent<TENTATIVAS)return esperar(1000*Math.pow(2,tent-1)).then(function(){return uma(n,tent+1)});   /* falha passageira do R2 */
          throw new Error("envio_recusado")},function(){
          if(tent<TENTATIVAS)return esperar(1000*Math.pow(2,tent-1)).then(function(){return uma(n,tent+1)});
          throw new Error("rede")})}
      function trabalhador(){if(erroFinal||!fila.length)return Promise.resolve();var n=fila.shift();return uma(n,1).then(trabalhador,function(e){erroFinal=e})}
      var ts=[];for(var i=0;i<PARALELO;i++)ts.push(trabalhador());
      return Promise.all(ts).then(function(){if(erroFinal)throw erroFinal})}

    /* envia UM arquivo. extra = {espaco_id, pessoas, momento_id} e, vindos da Caixa, {lat, lon, local_texto, capturado_em}. aoProgresso({fase, fracao}). Resolve {ok, id, existente} ou {ok:false, erro, id?} (nunca lança) */
    function enviar(f,extra,aoProgresso){var prog=aoProgresso||function(){},id=null;extra=extra||{};
      if(!f||!f.size)return Promise.resolve({ok:false,erro:"arquivo_vazio"});
      if(!tipoDe(f))return Promise.resolve({ok:false,erro:"tipo_nao_aceito"});
      prog({fase:"preparando",fracao:0});
      var info=null;
      return preparar(f).then(function(i){info=i;if(extra.capturado_em&&info.origem_data!=="exif"){info.capturado_em=extra.capturado_em;info.origem_data="exif"}prog({fase:"conferindo",fracao:0});return hashArquivo(f,function(x){prog({fase:"conferindo",fracao:x})})}).then(function(hash){
        return invocar({operacao:"iniciar_envio",espaco_id:extra.espaco_id,modulo:"memorias",ext:info.ext,tipo:info.tipo,tamanho:f.size,hash:hash,capturado_em:info.capturado_em,origem_data:info.origem_data,largura:info.largura,altura:info.altura,duracao:info.duracao})})
      .then(function(r){if(!r||!r.ok)throw new Error(r&&r.erro||"rede");id=r.id;if(r.existente)return {ok:true,id:id,existente:true};
        marcar({id:id,nome:f.name||"",tamanho:f.size,modificado:f.lastModified||0,espaco_id:extra.espaco_id,pessoas:extra.pessoas||[],momento_id:extra.momento_id||null,em:Date.now()});
        var der=r.derivados||{},ds=[];
        if(der.mini&&info.mini)ds.push(enviarHttp(der.mini,info.mini).then(null,function(){}));
        if(der.leve&&info.leve)ds.push(enviarHttp(der.leve,info.leve).then(null,function(){}));
        if(der.capa&&info.capa)ds.push(enviarHttp(der.capa,info.capa).then(null,function(){}));
        var urls={};if(!r.completo)(r.partes||[]).forEach(function(p){urls[p.n]=p.url});   /* completo = o R2 já tem o original inteiro: só falta concluir */
        var feitos=(nucleo().arqPartes(f.size,PARTE).filter(function(p){return (r.feitas||[]).indexOf(p.n)>=0}).reduce(function(s,p){return s+(p.fim-p.ini)},0));
        prog({fase:"enviando",fracao:feitos/f.size});
        return Promise.all(ds).then(function(){return subirPartes(f,id,urls,function(b){feitos+=b;prog({fase:"enviando",fracao:Math.min(1,feitos/f.size)})})})
          .then(function(){prog({fase:"concluindo",fracao:1});return invocar({operacao:"concluir_envio",id:id,pessoas:extra.pessoas||[],momento_id:extra.momento_id||null})})
          .then(function(c){if(!c||!c.ok)throw new Error(c&&c.erro||"rede");tirar(id);return guardarPonto(id,info,extra)}).then(function(){prog({fase:"pronto",fracao:1});return {ok:true,id:id,existente:false}})})
      .then(null,function(e){prog({fase:"erro",fracao:0});return {ok:false,erro:String(e&&e.message||"rede"),id:id}})}

    /* retomar depois de fechar a página: o MESMO arquivo (nome, tamanho e data) escolhido de novo; só o que falta sobe */
    function retomar(id,f,aoProgresso){var p=pendentes().filter(function(x){return x.id===id})[0];
      if(!p)return Promise.resolve({ok:false,erro:"nao_encontrado"});
      /* o iPhone muda nome e data do arquivo a cada escolha: confere o tamanho; o conteúdo quem garante é o hash (outro conteúdo vira outro envio e o pendente antigo é descartado) */
      if(!f||f.size!==p.tamanho)return Promise.resolve({ok:false,erro:"arquivo_diferente"});
      return enviar(f,{espaco_id:p.espaco_id,pessoas:p.pessoas,momento_id:p.momento_id},aoProgresso).then(function(r){if(r.ok&&r.id!==id)return descartar(id).then(function(){return r});return r})}
    function descartar(id){return invocar({operacao:"abortar_envio",id:id}).then(function(r){tirar(id);return r},function(){tirar(id);return {ok:false,erro:"rede"}})}

    raiz.RACarquivos={PARTE:PARTE,config:C,preparar:preparar,movInfo:movInfo,hashArquivo:hashArquivo,enviar:enviar,pendentes:pendentes,retomar:retomar,descartar:descartar,tipoDe:tipoDe,extDe:extDe,invocar:invocar};
})(typeof window!=="undefined"?window:globalThis);
