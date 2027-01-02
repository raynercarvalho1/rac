/* Dia a Dia RAC — Caixa de entrada inteligente (24/12/2026; decisões do dono em docs/planejamento/19-registro-de-decisoes.md). Complementa js/captura.js, que desenha a Caixa e chama daqui o cartão de foto e de PDF pendentes.
   FOTO E VÍDEO: mostra a data, a hora e a região (EXIF do arquivo), sugere a memória que combina (mesma data ou mesmo lugar) ou criar uma nova já preenchida. Fotos do mesmo dia e lugar viram um cartão só.
     Guardar envia o original para Memórias (js/arquivos.js, Cloudflare R2) com o ponto exato; a cópia da Caixa sai 30 dias depois (rotina das 6h, migration 112).
   DOCUMENTO: o próprio aparelho olha, sem IA, se a imagem parece papel com texto (NUCLEO.cpPareceDocumento). Só quando parece (ou é PDF) a IA identifica sozinha, UMA vez por item (ação caixa.identificar, só dono);
     na dúvida, há o botão "Identificar documento". A IA só preenche: o que grava é o Salvar. Terceira exceção de IA automática autorizada pelo dono (docs/rac-intelligence.md).
   O que foi lido fica em captura_itens.leitura {v, data, lat, lon, local, doc, ia, ia_em, ia_erro}, privado do autor. O nome do lugar vem do OpenStreetMap com o ponto arredondado (cerca de 1 km): o exato nunca sai do RAC. */
  var CXI={fila:[],lendo:null,momentos:null,mPed:null,casa:null,real:null,auto:0,form:{},mais:{},ocup:{},msg:{},form2:{},selec:{},sel:{},todas:{}};
  /* redesenho pedido por trabalho de fundo (leitura, região, memórias, IA): espera a pessoa terminar de digitar, para o teclado não fechar nem o campo sumir */
  var CXI_DES=null;
  function cxiDigitando(){var a=document.activeElement;return !!(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)&&a.closest&&a.closest(".cxi"))}
  function cxiDes(){if(!cxiDigitando()){cxDesenhar();return}if(CXI_DES)return;CXI_DES=setInterval(function(){if(cxiDigitando())return;clearInterval(CXI_DES);CXI_DES=null;setTimeout(cxiDes,300)},200)}   /* a folga deixa o toque no botão acontecer antes */
  /* o cartão de um grupo é o mesmo mesmo quando a primeira foto muda: acha o aberto e trava por qualquer uma das fotos */
  function cxiDoGrupo(mapa,pre,g){for(var i=0;i<g.length;i++)if(mapa[pre+g[i].id])return mapa[pre+g[i].id];return null}
  function cxiPorGrupo(mapa,pre,g,v){g.forEach(function(i){if(v==null)delete mapa[pre+i.id];else mapa[pre+i.id]=v})}
  var CXI_EXISTE="Pôr em memória ou álbum";   /* o botão e o aviso de tentar de novo usam o mesmo nome */
  var CXI_AUTO_MAX=8,CXI_MINI=8;   /* no máximo 8 identificações automáticas por abertura do app */
  function cxiAnexo(it){return (it.anexos||[])[0]||null}
  function cxiEhFoto(it){var a=cxiAnexo(it);return !!(a&&/^image\//.test(a.tipo||""))}
  function cxiEhVideo(it){return NUCLEO.cpEhVideo(cxiAnexo(it))}
  function cxiEhMidia(it){return cxiEhFoto(it)||cxiEhVideo(it)}   /* o que pode ir para Memórias */
  function cxiConta(g){return NUCLEO.cpContaMidias(g.map(cxiAnexo))}
  function cxiEhPdf(it){var a=cxiAnexo(it);return !!(a&&a.tipo==="application/pdf")}
  function cxiCuida(it){return it.estado==="pendente"&&(cxiEhMidia(it)||cxiEhPdf(it))}
  function cxiLeit(it){return it.leitura||{}}
  function cxiPapel(it){var l=cxiLeit(it);if(cxiEhVideo(it))return "foto";if(l.ia)return l.ia.tipo==="nao_documento"?"foto":"doc";if(l.foto)return "foto";return cxiEhPdf(it)||l.doc==="sim"?"doc":"foto"}
  function cxiBlob(it){var a=cxiAnexo(it);return capArqGet(a.path).then(function(loc){if(loc&&loc.blob)return loc.blob;
    return Promise.resolve(SB.storage.from("captura").download(a.path)).then(function(r){if(!r||r.error||!r.data)throw new Error(r&&r.error&&r.error.message||"o arquivo não veio");return r.data})})}
  function cxiArquivo(it){var a=cxiAnexo(it);return cxiBlob(it).then(function(b){return new File([b],a.nome||"arquivo",{type:a.tipo||b.type||"",lastModified:Date.parse(it.criado_em)||Date.now()})})}
  /* guarda o que foi lido (só no banco e na tela; sem internet, fica só na tela e é lido de novo depois) */
  function cxiGuardar(it,mud){var l=Object.assign({v:1},cxiLeit(CAPX.itens.filter(function(x){return x.id===it.id})[0]||it),mud);cxItemLocal(it.id,{leitura:l});it.leitura=l;
    return Promise.resolve().then(function(){return SB.from("captura_itens").update({leitura:l}).eq("id",it.id)}).then(function(r){return !(r&&r.error)},function(){return false})}

  /* ---------- leitura no aparelho: EXIF, "parece documento?" e o nome da região; um item por vez ---------- */
  function cxiMedir(blob){return new Promise(function(ok){var u=URL.createObjectURL(blob),im=new Image(),fim=function(v){URL.revokeObjectURL(u);ok(v)};
    im.onload=function(){try{var e=Math.min(1,480/Math.max(im.naturalWidth,im.naturalHeight)),w=Math.max(1,Math.round(im.naturalWidth*e)),a=Math.max(1,Math.round(im.naturalHeight*e)),c=document.createElement("canvas");c.width=w;c.height=a;
      var x=c.getContext("2d");x.drawImage(im,0,0,w,a);fim(NUCLEO.cpPareceDocumento(x.getImageData(0,0,w,a).data,w,a))}catch(er){fim(null)}};im.onerror=function(){fim(null)};im.src=u})}
  function cxiPrecisaLer(it){if(!cxiCuida(it)||it._local)return false;var l=cxiLeit(it);return cxiEhPdf(it)?!l.doc:!l.doc||(l.lat!=null&&l.local===undefined)}
  function cxiLerItem(it){var l=cxiLeit(it);
    if(cxiEhPdf(it))return cxiGuardar(it,{doc:"sim"});
    if(cxiEhVideo(it))return cxiVideoLer(it,l).then(function(m){return cxiRegiao(m)}).then(function(m){return cxiGuardar(it,m)});
    return cxiBlob(it).then(function(b){
      var ex=l.data!==undefined?Promise.resolve({data:l.data,lat:l.lat,lon:l.lon}):b.slice(0,262144).arrayBuffer().then(function(x){return NUCLEO.memExif(x)||{data:null,lat:null,lon:null}});
      return Promise.all([ex,l.doc?l.doc:cxiMedir(b)]).then(function(r){var m={data:r[0].data||null,lat:r[0].lat==null?null:r[0].lat,lon:r[0].lon==null?null:r[0].lon};if(r[1])m.doc=r[1];
        return cxiRegiao(m)})}).then(function(m){return cxiGuardar(it,m)})}
  function cxiRegiao(m){if(m.lat===null)return m;return precisa(["prov-lugares"]).then(function(){return mpdRegiao(m)}).then(function(t){m.local=t;return m},function(){return m})}
  /* data e local do vídeo: lê só os pedaços que interessam, sem baixar o arquivo (um vídeo tem dezenas de MB) */
  function cxiVideoLer(it,l){var a=cxiAnexo(it);if(l.data!==undefined)return Promise.resolve({data:l.data,lat:l.lat==null?null:l.lat,lon:l.lon==null?null:l.lon,doc:"nao"});
    return Promise.all([precisa(["arquivos"]),capArqGet(a.path)]).then(function(r){if(r[1]&&r[1].blob)return r[1].blob;
      return Promise.resolve(SB.storage.from("captura").createSignedUrl(a.path,300)).then(function(s){if(!s||s.error||!s.data)throw new Error("sem acesso ao arquivo");
        return {size:Number(a.tamanho)||0,slice:function(ini,fim){return {arrayBuffer:function(){return fetch(s.data.signedUrl,{headers:{Range:"bytes="+ini+"-"+(fim-1)}}).then(function(x){if(x.status!==206){if(x.body&&x.body.cancel)x.body.cancel();throw new Error("sem leitura por partes")}return x.arrayBuffer()})}}}}})})
    .then(function(f){return RACarquivos.movInfo(f)}).then(function(x){x=x||{};return {data:x.data||null,lat:x.lat==null?null:x.lat,lon:x.lon==null?null:x.lon,doc:"nao"}})}
  /* itens que podem ser repetidos (NUCLEO.cpParecidas). Em Memórias são conferidos o conteúdo e a data das fotos, de novo a cada abertura da Caixa e a cada mudança na lista */
  function cxiPend(){return CAPX.itens.filter(function(i){return i.estado==="pendente"&&cxiAnexo(i)})}
  function cxiHash(i){return (cxiAnexo(i)||{}).hash}
  function cxiMemDatas(){var l=cxiPend(),ds=l.map(function(i){return cxiEhMidia(i)?cxiLeit(i).data:null}).filter(Boolean).slice(0,100),hs=l.map(cxiHash).filter(Boolean).slice(0,100),k=ds.concat(hs).join("|");if(CXI.datasK===k)return;CXI.datasK=k;
    var ler=function(campo,v){return v.length?Promise.resolve().then(function(){return SB.from("arquivos").select(campo+",tipo").eq("estado","pronto").is("excluido_em",null).in(campo,v).limit(500)}).then(sbOk).then(function(r){return (r||[]).map(function(x){return campo==="hash"?x.hash:{data:x.capturado_em,video:/^video\//.test(x.tipo||"")}})}):Promise.resolve([])};
    Promise.all([ler("capturado_em",ds),ler("hash",hs)]).then(function(r){if(CXI.datasK!==k)return;var antes=JSON.stringify([CXI.datas||[],CXI.hashes||[]]);CXI.datas=r[0];CXI.hashes=r[1];if(JSON.stringify(r)!==antes)cxiDes()},function(e){if(CXI.datasK===k)CXI.datasK=null;logErro("caixa",e)})}
  function cxiRepetidas(g){
    var fora=CAPX.itens.filter(function(i){return (i.estado==="classificado"||i.estado==="arquivado")&&(i.destino||{}).modulo!=="memorias"}).map(cxiHash).filter(Boolean);   /* o que foi para Memórias é conferido lá: pode estar na lixeira */
    var r=NUCLEO.cpParecidas(cxiPend().map(function(i){var l=cxiLeit(i);return {id:i.id,data:cxiEhMidia(i)?l.data:null,video:cxiEhVideo(i),lat:l.lat,hash:cxiHash(i),em:i.criado_em}}),CXI.datas,(CXI.hashes||[]).concat(fora));return g.filter(function(i){return r.indexOf(i.id)>=0})}
  function cxiAvisoRepetidas(g){var rep=cxiRepetidas(g);if(!rep.length)return null;var n=rep.length,b=rkBtn("sec",n>1?"Descartar as "+n+" repetidas":cxiEhFoto(rep[0])?"Descartar a repetida":"Descartar o repetido"),porData=rep.some(function(i){return cxiEhMidia(i)&&cxiLeit(i).data});
    b.onclick=function(){b.disabled=true;rep.reduce(function(p,i){return p.then(function(){return cxMudar(i,"descartado")})},Promise.resolve()).then(cxDesenhar,cxDesenhar)};
    return h("div",{class:"cx-painel cxi-rep"},h("span",null,rkSelo("aviso",n>1?n+" podem ser repetidas":cxiEhFoto(rep[0])?"Pode ser repetida":"Pode ser repetido")),h("p",{class:"rac-t-legenda",text:porData?rep.every(cxiEhVideo)?"Mesma data e hora de outro vídeo que já está no RAC. Confira antes de descartar.":"Mesma data e hora de outra foto que já está no RAC. Confira: fotos em sequência também aparecem aqui.":"O mesmo conteúdo já está no RAC."}),g.length>1?h("div",{class:"cxi-fotos"},rep.slice(0,CXI_MINI).map(function(i){return cxMiniatura(cxiAnexo(i))})):null,h("div",{class:"cx-acoes"},b))}
  function cxiProcessar(){if(CXI.lendo)return;var it=CAPX.itens.filter(function(i){return cxiPrecisaLer(i)&&!CXI.ocup["ler:"+i.id]})[0];
    if(!it){cxiMemDatas();cxiAuto();return}
    CXI.ocup["ler:"+it.id]=1;CXI.lendo=it.id;   /* uma tentativa por abertura: falhou, tenta de novo na próxima vez */
    cxiLerItem(it).then(null,function(e){logErro("caixa",e)}).then(function(){CXI.lendo=null;cxiDes();cxiProcessar()})}

  /* ---------- identificação por IA (uma vez por item; nunca grava no destino) ---------- */
  function cxiReal(){if(!CXI.real)CXI.real=Promise.resolve().then(function(){return SB.from("ia_config").select("modo,acoes_reais,acoes_casa,acoes_reais_casa").maybeSingle()}).then(sbOk)
    .then(function(c){return NUCLEO.iaAcaoReal(c,"caixa.identificar",isOwner())}).catch(function(){CXI.real=null;return false});return CXI.real}
  function cxiAuto(){var it=CAPX.itens.filter(function(i){var l=cxiLeit(i);return cxiCuida(i)&&!i._local&&l.doc==="sim"&&!l.foto&&!l.ia&&!l.ia_em&&!CXI.ocup["ia:"+i.id]&&!CXI.ocup["ia:"+i.id+":feita"]})[0];   /* ":feita" = já tentou nesta abertura: um arquivo ilegível não gasta a vez dos outros */
    if(!it||CXI.auto>=CXI_AUTO_MAX||navigator.onLine===false)return;CXI.auto++;cxiIdentificar(it,true).then(cxiProcessar)}
  function cxiEntradaIA(it){var a=cxiAnexo(it);
    if(!cxiEhPdf(it))return cxiArquivo(it).then(iaFoto).then(function(x){return {texto:"",imagens:[x]}});
    return precisa(["fiscal"]).then(function(){return cxiBlob(it)}).then(function(b){return b.arrayBuffer()}).then(fxPdfParaImagens).then(function(r){return {texto:NUCLEO.nfMascararCpf(r.texto).replace(/\s+/g," ").trim().slice(0,5800),imagens:r.imagens.slice(0,2)}})}
  function cxiIdentificar(it,auto){var k="ia:"+it.id;if(CXI.ocup[k])return Promise.resolve();CXI.ocup[k]=1;delete CXI.msg[it.id];(auto?cxiDes:cxDesenhar)();
    var fim=function(msg){delete CXI.ocup[k];if(auto)CXI.ocup[k+":feita"]=1;if(msg)CXI.msg[it.id]=msg;cxiDes()};
    return cxiReal().then(function(real){if(!real){if(auto)CXI.auto=CXI_AUTO_MAX;fim(auto?null:"A identificação por IA não está ligada agora.");return}
      return cxiEntradaIA(it).then(function(ent){
        /* a marca vai ao banco ANTES da chamada: se o app fechar no meio, a leitura automática não se repete (e a chave por item impede cobrança dobrada) */
        return cxiGuardar(it,{ia_em:new Date().toISOString(),ia_erro:null}).then(function(ok){if(!ok)throw new Error("sem conexão com o banco");
          return racIA("caixa","caixa.identificar",ent,{data:hojeISO()},auto?"caixa-"+it.id:undefined)})}).then(function(r){
        if(r&&r.ok&&r.modo==="REAL"&&r.resultado&&!r.resultado._demo)return cxiGuardar(it,{ia:r.resultado}).then(function(){fim()});
        return cxiGuardar(it,{ia_erro:true}).then(function(){fim("Não consegui identificar"+(r&&r.mensagem?": "+r.mensagem:".")+" O arquivo continua aqui.")})})})
      .then(null,function(e){logErro("caixa",e);fim("Não consegui identificar ("+NUCLEO.erroHumano(e)+"). O arquivo continua aqui.")})}

  /* ---------- memórias da casa (para sugerir) ---------- */
  function cxiMomentos(){if(CXI.momentos)return Promise.resolve(CXI.momentos);if(CXI.mPed)return CXI.mPed;
    CXI.mPed=Promise.resolve().then(function(){return SB.rpc("mem_espaco_casa")}).then(sbOk).then(function(esp){if(!esp)throw new Error("sem espaço da casa");CXI.casa=esp;
      return Promise.all([Promise.resolve(SB.from("mem_momentos").select("id,titulo,data,data_fim,lugar_id,criado_em").order("criado_em",{ascending:false}).limit(1000)).then(sbOk),
        Promise.resolve(SB.from("mem_midias").select("momento_id,lat,lon").not("lat","is",null).not("momento_id","is",null).limit(1000)).then(sbOk),
        Promise.resolve(SB.from("lugares").select("id,lat,lon").limit(1000)).then(sbOk).then(null,function(){return []}),
        Promise.resolve(SB.from("mem_albuns").select("id,nome,ordem").eq("espaco_id",esp).order("ordem",{ascending:true}).limit(300)).then(sbOk)])})
    .then(function(r){var L={},p={};r[2].forEach(function(l){L[l.id]=l});var por=function(id,x){(p[id]=p[id]||[]).push({lat:Number(x.lat),lon:Number(x.lon)})};
      r[1].forEach(function(x){por(x.momento_id,x)});r[0].forEach(function(m){if(m.lugar_id&&L[m.lugar_id])por(m.id,L[m.lugar_id])});CXI.momentos={lista:r[0],pontos:p,albuns:r[3]||[]};CXI.mPed=null;return CXI.momentos},function(e){CXI.mPed=null;throw e});return CXI.mPed}

  /* ---------- o que js/captura.js chama ---------- */
  /* a Caixa abriu: lê o que falta e busca as memórias */
  function cxiAbrir(){CXI.datasK=null;CXI.pesVelha=true;if(CAPX.itens.some(function(i){return cxiCuida(i)&&cxiEhMidia(i)})){Promise.all([cxiMomentos(),cxiPesLer()]).then(cxiDes,function(e){logErro("caixa",e)})}cxiProcessar()}
  /* fotos do mesmo dia e lugar num cartão só; o resto, um por cartão, na mesma ordem */
  function cxiGrupos(lista){var fotos=lista.filter(function(i){return cxiCuida(i)&&cxiEhMidia(i)&&cxiPapel(i)==="foto"&&!CXI.ocup["ia:"+i.id]}).map(function(i){var l=cxiLeit(i);return {id:i.id,dia:l.data?l.data.slice(0,10):"",lat:l.lat==null?null:l.lat,lon:l.lon==null?null:l.lon}}),de={},porId={};
    lista.forEach(function(i){porId[i.id]=i});NUCLEO.memAgruparFotos(fotos).forEach(function(g){g.forEach(function(id){de[id]=g})});var feito={};
    return lista.map(function(i){if(feito[i.id])return null;var g=de[i.id]||[i.id];g.forEach(function(id){feito[id]=1});return g.map(function(id){return porId[id]})}).filter(Boolean)}
  function cxiCartao(g,padrao){var it=g[0];if(!cxiCuida(it))return null;
    return cxiPapel(it)==="doc"||CXI.ocup["ia:"+it.id]?cxiCartaoDoc(it,padrao):cxiCartaoFoto(g,padrao)}
  function cxiFotos(g){var todas=g.length<=CXI_MINI||cxiDoGrupo(CXI.todas,"",g),mais=null;if(!todas){mais=h("button",{type:"button",class:"cx-mini cxi-resto",text:"+"+(g.length-CXI_MINI+1),"aria-label":"Ver as "+g.length});mais.onclick=function(){cxiPorGrupo(CXI.todas,"",g,1);cxDesenhar()}}
    return h("div",{class:"cxi-fotos"+(g.length===1?" cxi-fotos--uma":"")},(todas?g:g.slice(0,CXI_MINI-1)).map(function(i){return cxMiniatura(cxiAnexo(i))}),mais)}
  /* escolher parte do grupo (dono, 01/01/2027): cada parte vai para uma memória ou álbum e o resto continua no cartão. Trocar a escolha só repinta as marcas e as ações: as miniaturas não recarregam.
     O rascunho de formulário (CXI.form2) nunca fica com quem saiu da escolha, senão duas partes usariam o mesmo id de memória nova */
  function cxiLargar(l){["novo:","existe:"].forEach(function(k){cxiPorGrupo(CXI.form2,k,l)});cxiPorGrupo(CXI.form,"",l)}
  function cxiSelecao(g,mudou){var box=h("div",{class:"cxi-sel"}),porId={},marcas=[],todos=rkBtn("ter",""),pronto=rkBtn("ter","Cancelar");g.forEach(function(i){porId[i.id]=i});
    var tudo=function(ids){return ids.every(function(id){return CXI.sel[id]})},por=function(ids,v){ids.forEach(function(id){if(v)CXI.sel[id]=1;else delete CXI.sel[id]});if(!v)cxiLargar(ids.map(function(id){return porId[id]}));pinta();mudou()};
    var pinta=function(){marcas.forEach(function(m){m[0].setAttribute("aria-pressed",String(tudo(m[1])))});todos.textContent=tudo(Object.keys(porId))?"Limpar":"Selecionar todos"};
    todos.onclick=function(){var ids=Object.keys(porId);por(ids,!tudo(ids))};pronto.onclick=function(){cxiLargar(g);cxiPorGrupo(CXI.sel,"",g);cxiPorGrupo(CXI.selec,"",g);cxDesenhar()};
    box.appendChild(h("p",{class:"rac-t-sec",text:"Toque no que vai para o mesmo lugar. O resto continua aqui."}));box.appendChild(h("div",{class:"cx-acoes"},todos,pronto));
    var bl=NUCLEO.cpBlocosHora(g.map(function(i){return {id:i.id,data:cxiLeit(i).data}}));
    bl.forEach(function(b){if(bl.length>1){var t=h("button",{type:"button",class:"cxi-bloco"},h("b",{text:b.rotulo}),h("span",{class:"rac-t-legenda",text:cxiConta(b.ids.map(function(id){return porId[id]}))}));t.onclick=function(){por(b.ids,!tudo(b.ids))};marcas.push([t,b.ids]);box.appendChild(t)}
      box.appendChild(h("div",{class:"cxi-fotos"},b.ids.map(function(id){var a=cxiAnexo(porId[id]),m=cxMiniatura(a),n="Selecionar "+(a.nome||"o arquivo");m.classList.add("cx-mini--sel");m.setAttribute("aria-label",n);m.title=n;m.onclick=function(){por([id],!CXI.sel[id])};marcas.push([m,[id]]);return m})))});
    pinta();return box}
  function cxiTexto(it){return it.conteudo?h("p",{class:"rac-t-sec cx-texto",text:it.conteudo.slice(0,400)}):null}
  function cxiStatus(id){return CXI.msg[id]?h("p",{class:"rac-t-sec",role:"status",text:CXI.msg[id]}):null}
  function cxiDiaTxt(iso){var p=String(iso).slice(0,10).split("-");return +p[2]+" de "+NUCLEO.MEM_MESES[+p[1]-1].toLowerCase()+" de "+p[0]}
  /* "Mais opções": identificar, os destinos de antes e descartar */
  function cxiMais(g,padrao,extra){var it=g[0],aberto=!!CXI.mais[it.id],b=rkBtn("ter",aberto?"Menos opções":"Mais opções",{"aria-expanded":String(aberto)});b.onclick=function(){CXI.mais[it.id]=!aberto;CAPX.aberto=null;cxDesenhar()};
    if(!aberto)return [b,null];
    var linha=h("div",{class:"cx-acoes"},extra||null),outro=rkBtn("sec","Outro destino"),desc=rkBtn("ter",g.length>1?"Descartar as "+g.length:"Descartar");
    outro.onclick=function(){CAPX.aberto=CAPX.aberto===it.id?null:it.id;cxDesenhar()};
    desc.onclick=function(){g.reduce(function(p,i){return p.then(function(){return cxMudar(i,"descartado")})},Promise.resolve()).then(function(){cxiPorGrupo(CXI.sel,"",g);cxDesenhar()},function(){})};
    if(g.length===1)linha.appendChild(outro);linha.appendChild(desc);
    return [b,h("div",{class:"cx-painel"},linha,g.length===1&&CAPX.aberto===it.id?padrao(it):null)]}

  /* ===================== o cartão da FOTO ===================== */
  function cxiCartaoFoto(g,padrao){var c=h("div",{class:"rac-card cx-item cxi","data-id":g[0].id}),ocup=cxiDoGrupo(CXI.ocup,"mem:",g),selec=!ocup&&g.length>1&&!!cxiDoGrupo(CXI.selec,"",g),parte=h("div",{class:"cxi-parte"+(selec?" cxi-parte--sel":"")});
    g.slice(1).forEach(function(i){c.appendChild(h("span",{"data-id":i.id,hidden:""}))});
    var pinta=function(){parte.innerHTML="";var l=selec?g.filter(function(i){return CXI.sel[i.id]}):g;if(l.length)cxiCartaoParte(parte,l,padrao,ocup,selec?g.length:0)};
    if(selec)c.appendChild(cxiSelecao(g,pinta));
    else{if(g.length>1&&!ocup){var s=rkBtn("sec","Selecionar",{"aria-label":"Selecionar parte destes "+g.length+" itens"});s.onclick=function(){cxiLargar(g);cxiPorGrupo(CXI.sel,"",g);cxiPorGrupo(CXI.selec,"",g,1);cxDesenhar()};
        c.appendChild(h("div",{class:"cxi-topo"},h("span",{class:"rac-t-sec",text:"Vão para lugares diferentes?"}),s))}
      c.appendChild(cxiFotos(g))}
    c.appendChild(parte);pinta();return c}
  /* data, local e ações de um grupo inteiro ou da parte escolhida (de = tamanho do grupo; 0 = não está escolhendo) */
  function cxiCartaoParte(c,g,padrao,ocup,de){var it=g[0],l=cxiLeit(it),local=NUCLEO.memLocalLer(l.local),lendo=cxiPrecisaLer(it)&&(CXI.lendo===it.id||!CXI.ocup["ler:"+it.id]),aberto=cxiDoGrupo(CXI.form,"",g);
    if(de){var vai=rkBtn("pri","Escolher destino ↓"),fim=h("div",{class:"cxi-parte"});   /* a barra acompanha a rolagem: o destino fica a um toque mesmo com muitas fotos */
      c.appendChild(h("div",{class:"mm-sel-barra cxi-conta"},h("b",{class:"rac-t-cartao",role:"status",text:g.length+" de "+de+(g.length===1?" selecionado":" selecionados")}),vai));c.appendChild(fim);c=fim;vai.onclick=function(){fim.scrollIntoView({block:"center"})}}
    var hora=l.data?l.data.slice(11,16):"",hs=g.map(function(i){return cxiLeit(i).data}).filter(Boolean).map(function(d){return d.slice(11,16)}).sort();hs=[hs[0]||"",hs[hs.length-1]||""];
    c.appendChild(h("div",{class:"cx-corpo-item"},h("b",{class:"rac-t-cartao",text:l.data?cxiDiaTxt(l.data):g.length>1?cxiConta(g):(cxiEhVideo(it)?"Vídeo recebido ":"Foto recebida ")+cxQuando(it.criado_em)}),
      h("span",{class:"rac-t-legenda",text:[g.length>1?cxiConta(g):cxiEhVideo(it)?"Vídeo":"",l.data?(hs[0]!==hs[1]?hs[0]+" a "+hs[1]:hora):lendo?"":"sem a data da captura",local?"📍 "+local.texto:l.lat!=null?"📍 com local":lendo?"":"sem local no arquivo"].filter(Boolean).join(" · ")||"Lendo o arquivo…"})));
    var tx=cxiTexto(it);if(tx)c.appendChild(tx);var st=cxiStatus(it.id);if(st)c.appendChild(st);
    var rp=!ocup&&!aberto&&!de?cxiAvisoRepetidas(g):null;if(rp)c.appendChild(rp);
    if(ocup){c.appendChild(rkEstado("carregando",typeof ocup==="string"?ocup:"Guardando em Memórias…"));return}
    if(aberto==="novo"){c.appendChild(cxiFormMemoria(g,l,local));return}
    if(aberto==="existe"){c.appendChild(cxiFormExistente(g));return}
    var sug=CXI.momentos?NUCLEO.memSugerir({dia:l.data?l.data.slice(0,10):"",lat:l.lat,lon:l.lon},CXI.momentos.lista,CXI.momentos.pontos):[],s=sug[0],ac=h("div",{class:"cx-acoes"}),criar=rkBtn(s&&s.forte?"sec":"pri","Criar memória"),esc=rkBtn("sec",CXI_EXISTE);
    criar.onclick=function(){cxiPorGrupo(CXI.form,"",g,"novo");cxDesenhar()};esc.onclick=function(){cxiPorGrupo(CXI.form,"",g,"existe");cxDesenhar()};
    if(s){var ok=rkBtn(s.forte?"pri":"sec","Pôr em “"+s.momento.titulo+"”");ok.onclick=function(){cxiParaMemorias(g,{momento_id:s.momento.id,titulo:s.momento.titulo})};
      c.appendChild(h("p",{class:"rac-t-legenda cx-sug"},"Combina com ",h("b",{text:s.momento.titulo}),"  ·  "+s.motivo));if(s.forte){ac.appendChild(ok);ac.appendChild(criar)}else{ac.appendChild(criar);ac.appendChild(ok)}}
    else ac.appendChild(criar);
    ac.appendChild(esc);
    var video=g.some(cxiEhVideo),ident=null;if(g.length===1&&!video){ident=rkBtn("sec","Identificar documento");ident.onclick=function(){cxiIdentificar(it,false)}}
    var duv=l.doc==="duvida"&&ident;if(duv)ac.appendChild(ident);
    /* bomba e painel costumam vir juntos: as fotos do grupo vão todas para o formulário de abastecimento */
    var ab=rkBtn("sec","É um abastecimento");ab.onclick=function(){ab.disabled=true;cxiAbastecer(g)};
    var m=cxiMais(g,padrao,video?null:[duv?null:ident,ab]);ac.appendChild(m[0]);c.appendChild(ac);if(m[1])c.appendChild(m[1])}
  function cxiCampo(id,rot,el,ajuda){el.id=id;el.classList.add("rac-campo-entrada");return h("div",{class:"rac-campo"},h("label",{class:"rac-campo-rotulo","for":id,text:rot}),el,ajuda?h("span",{class:"rac-campo-ajuda",text:ajuda}):null)}
  function cxiChips(rotulo,opcoes,sel,um){var box=h("div",{class:"mm-chips",role:"group","aria-label":rotulo}),des=function(){box.innerHTML="";opcoes.forEach(function(o){var v=o[0],on=sel.indexOf(v)>=0,b=h("button",{type:"button",class:"mm-chip"+(on?" mm-chip--on":""),"aria-pressed":String(on),text:o[1]});
      b.onclick=function(){if(um){sel.length=0;sel.push(v)}else if(on)sel.splice(sel.indexOf(v),1);else sel.push(v);des();if(box.mudou)box.mudou()};box.appendChild(b)})};des();
    return [h("div",{class:"rac-campo"},h("span",{class:"rac-campo-rotulo",text:rotulo}),box),box]}
  /* nomes já usados em Memórias, lidos uma vez; sem eles (rede), ficam os da casa e o campo de nome novo */
  function cxiPesLer(){if(CXI.pesPed)return CXI.pesPed;if(CXI.pessoas&&!CXI.pesVelha)return Promise.resolve();CXI.pesVelha=false;var ler=function(t,c,o){return RACdados.paginar(function(de){return SB.from(t).select(c).neq("pessoas","{}").order(o,{ascending:true}).range(de,de+999)})};
    CXI.pesPed=Promise.resolve().then(function(){return Promise.all([ler("mem_midias","arquivo_id,momento_id,pessoas","arquivo_id"),ler("mem_momentos","id,pessoas","id")])}).then(function(r){CXI.pesPed=null;CXI.pessoas=NUCLEO.memPessoasLista(r[0],r[1])},function(e){CXI.pesPed=null;CXI.pessoas=CXI.pessoas||[];logErro("caixa",e)});return CXI.pesPed}
  function cxiPessoas(){if(!CXI.pessoas||CXI.pesVelha)cxiPesLer().then(cxiDes);return CXI.pessoas||[]}
  /* o que a pessoa digitou fica em E (um redesenho não apaga) e o id da memória nasce aqui: dois toques ou uma nova tentativa nunca criam duas */
  function cxiFormMemoria(g,l,local){var it=g[0],dia=l.data?l.data.slice(0,10):hojeISO(),E=cxiDoGrupo(CXI.form2,"novo:",g)||{id:novoId(),pes:[],pesUi:{}};cxiPorGrupo(CXI.form2,"novo:",g,E);
    var campo=function(k,el){el.addEventListener("input",function(){E[k]=el.value});el.addEventListener("change",function(){E[k]=el.value});return el},val=function(k,p){return E[k]===undefined?p:E[k]};
    var t=campo("t",h("input",{type:"text",maxlength:"160",value:val("t",NUCLEO.memTituloSugerido(l.data?dia:"",local))})),d=campo("d",h("input",{type:"date",value:val("d",dia)})),ci=campo("ci",h("input",{type:"text",maxlength:"120",value:val("ci",local?local.cidade:"")})),pes=E.pes;
    var ok=rkBtn("pri","Criar memória"),canc=rkBtn("ter","Voltar"),st=h("p",{class:"rac-t-sec",role:"status",text:E.erro||""});canc.onclick=function(){cxiPorGrupo(CXI.form,"",g);cxDesenhar()};
    ok.onclick=function(){if(cxiDoGrupo(CXI.ocup,"mem:",g))return;var tit=t.value.trim();if(!tit){st.textContent="Dê um título à memória.";t.focus();return}if(!d.value){st.textContent="Escolha a data.";return}
      var mesma=local&&ci.value.trim()===local.cidade,dados={titulo:tit,data:d.value,cidade:ci.value.trim()||null,estado:mesma?local.estado||null:null,pais:mesma?local.pais||null:null,descricao:"",pessoas:pes.slice(),mostrar_no_mapa:false};
      E.erro="";cxiPorGrupo(CXI.ocup,"mem:",g,"Criando a memória…");cxDesenhar();
      cxiMomentos().then(function(){return SB.from("mem_momentos").insert(Object.assign({id:E.id,espaco_id:CXI.casa},dados))}).then(function(r){
        if(r&&r.error&&r.error.code==="23505")return Promise.resolve(SB.from("mem_momentos").update(dados).eq("id",E.id)).then(sbOk);sbOk(r)}).then(function(){
        cxiPorGrupo(CXI.ocup,"mem:",g);cxiPorGrupo(CXI.form,"",g);CXI.momentos=null;return cxiParaMemorias(g,{momento_id:E.id,titulo:tit,novo:true,pessoas:pes.slice()})},
        function(e){cxiPorGrupo(CXI.ocup,"mem:",g);logErro("caixa",e);E.erro="Não consegui criar a memória ("+NUCLEO.erroHumano(e)+").";cxDesenhar()})};
    return h("div",{class:"cx-painel"},cxiCampo("cxi-t-"+it.id,"Título",t),h("div",{class:"cx-duplo"},cxiCampo("cxi-d-"+it.id,"Data",d),cxiCampo("cxi-c-"+it.id,"Cidade",ci)),h("div",{class:"rac-campo"},h("span",{class:"rac-campo-rotulo",text:"Quem aparece"}),pesSeletor(pes,{lista:cxiPessoas(),ui:E.pesUi,id:"cxi-p-"+it.id})),h("div",{class:"cx-acoes"},ok,canc),st)}
  /* uma lista só com as memórias e os álbuns que já existem (dono, 02/01/2027: em botões separados ele abria "álbum", não achava as memórias e só via um campo vazio). Nada vem escolhido.
     "Novo álbum" guarda sem criar memória; o id do novo nasce aqui (tentar de novo não cria dois) */
  function cxiFormExistente(g){var it=g[0],box=h("div",{class:"cx-painel"}),canc=rkBtn("ter","Voltar");canc.onclick=function(){cxiPorGrupo(CXI.form,"",g);cxDesenhar()};
    if(!CXI.momentos){box.appendChild(rkEstado("carregando","Lendo memórias e álbuns…"));cxiMomentos().then(cxiDes,function(e){box.innerHTML="";box.appendChild(rkEstado("erro","Não consegui ler as memórias e os álbuns ("+NUCLEO.erroHumano(e)+").",canc))});return box}
    var als=CXI.momentos.albuns,mems=CXI.momentos.lista.slice().sort(function(a,b){return String(b.data||"")<String(a.data||"")?-1:1}),ha=als.length+mems.length>0,
      E=cxiDoGrupo(CXI.form2,"existe:",g)||{id:novoId(),sel:ha?"":"novo",nome:"",pes:[],pesUi:{}};cxiPorGrupo(CXI.form2,"existe:",g,E);
    var sel=h("select",null,h("option",{value:"",text:"Escolha…"}),
      mems.length?h("optgroup",{label:"Memórias"},mems.map(function(m){return h("option",{value:"m:"+m.id,text:m.titulo+(m.data?" · "+dataBR(m.data):"")})})):null,
      als.length?h("optgroup",{label:"Álbuns"},als.map(function(a){return h("option",{value:"a:"+a.id,text:a.nome})})):null,h("option",{value:"novo",text:"＋ Novo álbum"}));
    sel.value=E.sel;if(sel.value!==E.sel){E.sel="";sel.value=""}
    var nome=h("input",{type:"text",maxlength:"80",placeholder:"Ex.: Olivia",value:E.nome});nome.addEventListener("input",function(){E.nome=nome.value});
    var ok=rkBtn("pri",""),st=h("p",{class:"rac-t-sec",role:"status",text:E.erro||""}),cn=cxiCampo("cxi-an-"+it.id,"Nome do álbum novo",nome),mostra=function(){cn.hidden=E.sel!=="novo";ok.textContent=E.sel.charAt(0)==="m"?"Guardar na memória":E.sel?"Guardar no álbum":"Guardar"};
    sel.onchange=function(){E.sel=sel.value;st.textContent="";mostra();if(E.sel==="novo")nome.focus()};mostra();
    ok.onclick=function(){if(cxiDoGrupo(CXI.ocup,"mem:",g))return;if(!E.sel){st.textContent="Escolha uma memória ou um álbum.";sel.focus();return}
      var idSel=E.sel.slice(2),por=function(x){return x.id===idSel},m=E.sel.charAt(0)==="m"?mems.filter(por)[0]:null;
      if(m){cxiPorGrupo(CXI.form,"",g);cxiParaMemorias(g,{momento_id:m.id,titulo:m.titulo,pessoas:E.pes.slice()});return}
      var n=E.nome.trim(),ja=als.filter(E.sel==="novo"?function(a){return NUCLEO.norm(a.nome)===NUCLEO.norm(n)}:por)[0];   /* nome que já existe usa o álbum que já existe */
      if(!ja&&!n){st.textContent="Dê um nome ao álbum.";nome.focus();return}
      var vai=function(a){E.sel="a:"+a.id;cxiPorGrupo(CXI.form,"",g);return cxiParaMemorias(g,{album_id:a.id,titulo:a.nome,pessoas:E.pes.slice()})};if(ja){vai(ja);return}
      E.erro="";cxiPorGrupo(CXI.ocup,"mem:",g,"Criando o álbum…");cxDesenhar();
      Promise.resolve(SB.from("mem_albuns").insert({id:E.id,espaco_id:CXI.casa,nome:n,ordem:als.length})).then(function(r){if(!(r&&r.error&&r.error.code==="23505"))sbOk(r);cxiPorGrupo(CXI.ocup,"mem:",g);return vai({id:E.id,nome:n})}).then(null,
        function(e){cxiPorGrupo(CXI.ocup,"mem:",g);logErro("caixa",e);E.erro="Não consegui criar o álbum ("+NUCLEO.erroHumano(e)+").";cxDesenhar()})};
    if(ha)box.appendChild(cxiCampo("cxi-a-"+it.id,"Memória ou álbum",sel));box.appendChild(cn);
    box.appendChild(h("div",{class:"rac-campo"},h("span",{class:"rac-campo-rotulo",text:"Quem aparece"}),pesSeletor(E.pes,{lista:cxiPessoas(),ui:E.pesUi,id:"cxi-ap-"+it.id})));
    box.appendChild(h("div",{class:"cx-acoes"},ok,canc));box.appendChild(st);return box}
  /* entra no álbum uma vez só; true = já estava lá (o Desfazer não tira o que não foi posto agora) */
  function cxiNoAlbum(arq,mo){if(!mo.album_id)return Promise.resolve(false);return Promise.resolve(SB.from("mem_album_itens").insert({album_id:mo.album_id,arquivo_id:arq,espaco_id:CXI.casa})).then(function(r){if(r&&r.error&&r.error.code==="23505")return true;sbOk(r);return false})}
  /* a observação escrita com a foto vira a legenda (sem apagar uma que já exista); a foto que já estava em Memórias muda de memória, ganha quem foi marcado agora, e o Desfazer devolve como estava */
  function cxiAjustar(it,r,mo){var tx=String(it.conteudo||"").trim();if(!r.existente&&!tx)return Promise.resolve({id:r.id});
    return Promise.resolve(SB.from("mem_midias").select("momento_id,legenda,pessoas").eq("arquivo_id",r.id).maybeSingle()).then(sbOk).then(function(m){m=m||{};var d={},leva=tx&&tx.length<=2000&&!m.legenda;if(r.existente&&mo.momento_id)d.momento_id=mo.momento_id;if(leva)d.legenda=tx;
      var tinha=m.pessoas||[],mais=r.existente?(mo.pessoas||[]).filter(function(n){return !NUCLEO.memPessoaTem(tinha,n)}).slice(0,Math.max(0,NUCLEO.MEM_PESSOAS_MAX-tinha.length)):[];if(mais.length)d.pessoas=tinha.concat(mais);
      var o={id:r.id,existente:r.existente,antes:r.existente&&mo.momento_id&&m.momento_id!==mo.momento_id?(m.momento_id||""):null,legenda:!!leva||(tx&&m.legenda===tx),pessoas:mais};if(!Object.keys(d).length)return o;
      return Promise.resolve(SB.from("mem_midias").update(d).eq("arquivo_id",r.id)).then(sbOk).then(function(){return o})})}
  /* envia cada foto para Memórias e só então marca o item; o que falhar continua pendente e pode ser tentado de novo (o mesmo arquivo nunca entra duas vezes: hash) */
  function cxiParaMemorias(g,mo){var it=g[0],feitas=0,erro=null,trava=function(v){cxiPorGrupo(CXI.ocup,"mem:",g,v)};if(cxiDoGrupo(CXI.ocup,"mem:",g))return Promise.resolve();trava("Guardando em Memórias…");cxiPorGrupo(CXI.msg,"",g);cxDesenhar();
    return Promise.all([precisa(["arquivos"]),cxiMomentos()]).then(function(){return g.reduce(function(p,i,n){return p.then(function(){if(erro)return;trava("Guardando em Memórias"+(g.length>1?" ("+(n+1)+" de "+g.length+")":"")+"…");cxiDes();var l=cxiLeit(i);
        return cxiArquivo(i).then(function(f){return RACarquivos.enviar(f,{espaco_id:CXI.casa,momento_id:mo.momento_id||null,pessoas:mo.pessoas||[],lat:l.lat,lon:l.lon,local_texto:l.local||null,capturado_em:l.data||null})}).then(function(r){
          if(!r||!r.ok)throw new Error(r&&r.erro==="rede"?"sem conexão":"o envio não terminou");
          return cxiAjustar(i,r,mo)}).then(function(r){return cxiNoAlbum(r.id,mo).then(function(ja){r.no_album=ja;return r})}).then(function(r){return Promise.resolve().then(function(){var agora=new Date().toISOString();return cxMudar(i,"classificado",{destino:{modulo:"memorias",em:agora,arquivo_id:r.id,momento_id:mo.momento_id||null,album_id:mo.album_id||null,album_ja:!!r.no_album,momento_novo:!!mo.novo,ja_existia:!!r.existente,momento_antes:r.antes==null?null:r.antes,legenda:!!r.legenda,pessoas_postas:r.pessoas||[]},classificado_em:agora})}).then(function(){feitas++})})
        .then(null,function(e){erro=e})})},Promise.resolve())}).then(null,function(e){erro=e}).then(function(){trava(null);CXI.momentos=null;CXI.pesVelha=true;var aviso=null;Promise.all([cxiMomentos(),cxiPesLer()]).then(function(){if(aviso&&!CAPX.msg)CAPX.msg=aviso;cxiDes()},function(){});   /* o redesenho com as memórias novas não leva o aviso embora */
      if(erro){logErro("caixa",erro);var resta=g.filter(function(i){return CAPX.itens.some(function(x){return x.id===i.id&&x.estado==="pendente"})})[0]||it;
        CXI.msg[resta.id]=(feitas?feitas+" de "+g.length+" guardadas em “"+mo.titulo+"”. ":mo.novo?"A memória “"+mo.titulo+"” foi criada, mas o arquivo não subiu. ":"")+"Não consegui guardar ("+NUCLEO.erroHumano(erro)+"). Toque em “"+CXI_EXISTE+"” para tentar de novo."}
      else{cxiLargar(g);cxiPorGrupo(CXI.sel,"",g);aviso=CAPX.msg={tipo:"ok",titulo:(g.length>1?cxiConta(g)+(g.some(cxiEhVideo)?" guardados":" guardadas"):cxiEhVideo(it)?"Vídeo guardado":"Foto guardada")+" em “"+mo.titulo+"”",texto:"Dá para desfazer em Encaminhados por 30 dias; depois a cópia de Capturas sai sozinha e o que está em Memórias fica."}}
      cxiDes()})}
  /* DESFAZER: a foto vai para a lixeira de Memórias (menos a que já estava lá antes) e a memória criada só para ela sai, se ficou vazia */
  function cxiDesfazerMemoria(d){if(d.ja_existia){CXI.momentos=null;var postas=d.pessoas_postas||[];
      if(postas.length)return Promise.resolve(SB.from("mem_midias").select("pessoas").eq("arquivo_id",d.arquivo_id).maybeSingle()).then(sbOk).then(function(m){return m?Promise.resolve(SB.from("mem_midias").update({pessoas:(m.pessoas||[]).filter(function(n){return !NUCLEO.memPessoaTem(postas,n)})}).eq("arquivo_id",d.arquivo_id)).then(sbOk):null}).then(function(){return cxiDesfazerMemoria(Object.assign({},d,{pessoas_postas:[]}))});
      if(d.album_id)return d.album_ja?Promise.resolve():Promise.resolve(SB.from("mem_album_itens").delete().eq("album_id",d.album_id).eq("arquivo_id",d.arquivo_id)).then(sbOk);return d.momento_antes!=null?Promise.resolve(SB.from("mem_midias").update({momento_id:d.momento_antes||null}).eq("arquivo_id",d.arquivo_id)).then(sbOk):Promise.resolve()}
    return Promise.resolve(SB.rpc("arq_lixeira",{p_id:d.arquivo_id,p_sim:true})).then(function(r){if(r&&r.error&&!/nao_encontrado/.test(r.error.message||""))sbOk(r);CXI.momentos=null;   /* apagada de vez em Memórias = já desfeito */
      if(!d.momento_novo||!d.momento_id)return;
      return Promise.resolve(SB.from("mem_midias").select("arquivo_id").eq("momento_id",d.momento_id).neq("arquivo_id",d.arquivo_id).limit(1000)).then(sbOk).then(function(l){return l&&l.length?Promise.resolve(SB.from("arquivos").select("id").in("id",l.map(function(x){return x.arquivo_id})).is("excluido_em",null).limit(1)).then(sbOk):[]}).then(function(l){if(l&&l.length)return;   /* o que já está na lixeira não segura a memória */
        return Promise.resolve(SB.from("mem_momentos").delete().eq("id",d.momento_id)).then(sbOk)})})}

  /* ===================== o cartão do DOCUMENTO ===================== */
  function cxiCartaoDoc(it,padrao){var l=cxiLeit(it),r=l.ia,a=cxiAnexo(it),c=h("div",{class:"rac-card cx-item cxi","data-id":it.id}),lendo=CXI.ocup["ia:"+it.id],des=r?NUCLEO.cpDocDestino(r):null;
    c.appendChild(h("div",{class:"cx-cab"},h("div",{class:"cx-corpo-item"},r?h("span",null,rkSelo("info",des.rotulo)):null,h("b",{class:"rac-t-cartao",text:r&&r.titulo||(cxiEhPdf(it)?a.nome:"Parece um documento")}),
      h("span",{class:"rac-t-legenda",text:r?[r.data?dataBR(r.data):"",r.estabelecimento||r.profissional,r.valor_total>0?brl(r.valor_total):""].filter(Boolean).join(" · ")||"Recebido "+cxQuando(it.criado_em):"Recebido "+cxQuando(it.criado_em)})),cxMiniatura(a)));
    var tx=cxiTexto(it);if(tx)c.appendChild(tx);
    if(lendo){c.appendChild(rkEstado("carregando","Identificando o documento…"));return c}
    var st=cxiStatus(it.id);if(st)c.appendChild(st);
    if(CXI.form[it.id]==="doc"&&r){c.appendChild(cxiFormDoc(it,r,des));return c}
    var rp=cxiAvisoRepetidas([it]);if(rp)c.appendChild(rp);
    var ac=h("div",{class:"cx-acoes"}),extra=null;
    if(r){if(r.resumo)c.appendChild(h("p",{class:"rac-t-sec cx-texto",text:r.resumo}));
      if(r.geral)c.appendChild(iaGeral(r));   /* explicação da IA: só na tela, nunca no registro */
      var rot={fiscal:"Lançar na Central Fiscal",abastecimento:"Lançar o abastecimento",registro:"Conferir e salvar",biblioteca:"Guardar na Biblioteca"}[des.rota],ok=rkBtn("pri",rot);
      ok.onclick=function(){if(des.rota==="fiscal")cxConfirmar(it,{destino:"fiscal",dados:{}},ok);else if(des.rota==="abastecimento")cxiAbastecer([it]);
        else if(des.rota==="biblioteca")cxConfirmar(it,{destino:"biblioteca",dados:{tipo:"arquivo",titulo:r.titulo||a.nome,texto:it.conteudo||r.resumo||"",etiquetas:""}},ok);else{CXI.form[it.id]="doc";cxDesenhar()}};
      ac.appendChild(ok);if(des.rota==="fiscal")c.appendChild(h("p",{class:"rac-t-legenda",text:"Depois da nota, a Central oferece guardar a garantia dos produtos."}));
      if(des.rota!=="biblioteca")extra=null}
    else{var id=rkBtn("pri",l.ia_erro||CXI.msg[it.id]?"Tentar de novo":"Identificar documento");id.onclick=function(){cxiIdentificar(it,false)};ac.appendChild(id)}
    if(cxiEhFoto(it)){extra=rkBtn("sec","É uma foto para Memórias");extra.onclick=function(){delete CXI.form[it.id];CXI.mais[it.id]=false;cxiGuardar(it,{foto:true,ia:null}).then(cxDesenhar);cxDesenhar()}}
    var m=cxiMais([it],padrao,extra);ac.appendChild(m[0]);c.appendChild(ac);if(m[1])c.appendChild(m[1]);return c}
  /* abastecimento: o arquivo vai para o formulário de Veículos (que lê as fotos com um toque); quem salva é ele */
  function cxiAbastecer(g){var it=g[0];return Promise.all(g.map(cxiArquivo)).then(function(fs){var agora=new Date().toISOString();
      return g.reduce(function(p,i){return p.then(function(){return cxMudar(i,"classificado",{destino:{modulo:"veiculos",em:agora},classificado_em:agora})})},Promise.resolve()).then(function(){capPedir("#veiculos","veiculos:arquivos","arquivos",{arquivos:fs})})})
    .then(null,function(e){logErro("caixa",e);CXI.msg[it.id]="Não consegui levar o arquivo ("+NUCLEO.erroHumano(e)+").";cxDesenhar()})}
  /* conferência e gravação de um registro (Documentos, Olivia ou Eddie): os campos vêm preenchidos; nada foi gravado até o Salvar */
  function cxiFormDoc(it,r,des){var E=CXI.form2[it.id]||(CXI.form2[it.id]={id:novoId(),f:NUCLEO.cpDocForm(r,hojeISO()),quem:des.quem?[des.quem]:[]}),F=E.f,id=it.id,docs=des.quem==="docs",rec=des.tipo==="tratamento";
    var liga=function(el,k){el.addEventListener("input",function(){F[k]=el.value});el.addEventListener("change",function(){F[k]=el.value});return el};
    var t=liga(h("input",{type:"text",maxlength:"200",value:F.titulo}),"titulo"),d=liga(h("input",{type:"date",value:F.data}),"data"),v=liga(h("input",{type:"text",maxlength:"200",value:F.valor}),"valor"),
      px=liga(h("input",{type:"date",value:F.proxima||""}),"proxima"),cu=liga(h("input",{type:"text",inputmode:"decimal",placeholder:"0,00",value:F.custo==null?"":typeof F.custo==="number"?F.custo.toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2}):F.custo}),"custo"),de=liga(h("textarea",{rows:"3",maxlength:"4000"}),"detalhes");de.value=F.detalhes;
    var box=h("div",{class:"cx-painel"});box.appendChild(h("p",{class:"rac-t-legenda",text:"Preenchido pela IA. Confira com o papel: só o Salvar grava."}));
    if(!docs)box.appendChild(cxiChips("De quem é",[["olivia","Olivia"],["eddie","Eddie"]],E.quem,true)[0]);
    box.appendChild(cxiCampo("cxi-r-t-"+id,"Título",t));
    box.appendChild(h("div",{class:"cx-duplo"},cxiCampo("cxi-r-d-"+id,"Data",d),cxiCampo("cxi-r-p-"+id,docs?"Vence em":rec?"Retorno (opcional)":"Próxima (opcional)",px)));
    box.appendChild(cxiCampo("cxi-r-v-"+id,docs?"Loja, empresa ou número":"Profissional ou local",v));
    if(rec)box.appendChild(cxiMeds(it,F));else box.appendChild(cxiCampo("cxi-r-c-"+id,"Valor pago (opcional)",cu));
    box.appendChild(cxiCampo("cxi-r-o-"+id,"Observações",de));
    var ok=rkBtn("pri","Salvar em "+(docs?"Documentos":E.quem[0]==="eddie"?"Eddie":E.quem[0]==="olivia"?"Olivia":"…")),canc=rkBtn("ter","Voltar"),st=h("p",{class:"rac-t-sec",role:"status"});
    var chips=box.querySelector(".mm-chips");if(!docs&&chips)chips.mudou=function(){ok.textContent="Salvar em "+(E.quem[0]==="eddie"?"Eddie":"Olivia")};
    canc.onclick=function(){delete CXI.form[id];cxDesenhar()};
    ok.onclick=function(){if(!E.quem.length){st.textContent="Diga de quem é: Olivia ou Eddie.";return}if(!F.titulo.trim()){st.textContent="Escreva um título.";t.focus();return}if(!F.data){st.textContent="Escolha a data.";return}
      var m=rec?NUCLEO.cpMedsOk(F.meds,F.data):{ok:true,meds:[]};if(!m.ok){st.textContent=m.erro;return}
      var ct=String(F.custo==null?"":F.custo).trim(),cn=typeof F.custo==="number"?F.custo:ct?NUCLEO.cpNumero(ct):null;if(ct&&!(cn>=0)){st.textContent="O valor precisa ser um número, como 80,00.";return}
      ok.disabled=true;canc.disabled=true;cxiSalvarDoc(it,E,des,m.meds,cn,function(x){st.textContent=x}).then(null,function(e){ok.disabled=false;canc.disabled=false;logErro("caixa",e);st.textContent="Não consegui salvar ("+NUCLEO.erroHumano(e)+"). Toque em Salvar para tentar de novo; nada fica repetido."})};
    box.appendChild(h("div",{class:"cx-acoes"},ok,canc));box.appendChild(st);return box}
  function cxiMeds(it,F){var box=h("div",{class:"stack cxi-meds"}),des=function(){box.innerHTML="";box.appendChild(h("span",{class:"rac-campo-rotulo",text:"Remédios"}));
      if(!F.meds.length)box.appendChild(h("p",{class:"rac-t-sec",text:"Nenhum remédio lido."}));
      F.meds.forEach(function(m,i){var p="cxi-med-"+i+"-"+it.id,k=function(c,ph,x){var e=h("input",Object.assign({type:"text",maxlength:"200",placeholder:ph,value:m[c]==null?"":String(m[c])},x||{}));e.addEventListener("input",function(){m[c]=e.value});return e},di=k("dias","Ex.: 7",{inputmode:"numeric",disabled:m.continuo?"":null}),
          cont=h("input",{type:"checkbox",id:p+"-u",checked:m.continuo?"":null}),tira=rkBtn("ter","Tirar",{"aria-label":"Tirar "+(m.nome||"este remédio")});
        cont.onchange=function(){m.continuo=cont.checked;di.disabled=cont.checked};tira.onclick=function(){F.meds.splice(i,1);des()};
        box.appendChild(h("div",{class:"cxi-med"},cxiCampo(p+"-n","Remédio",k("nome","Nome")),h("div",{class:"cxi-dose"},cxiCampo(p+"-d","Dose · confira com o papel",k("dose","Ex.: 5 ml"))),cxiCampo(p+"-c","Como tomar",k("como","Ex.: de 8 em 8 horas")),
          h("div",{class:"cx-duplo"},cxiCampo(p+"-q","Por quantos dias",di),h("label",{class:"mm-check","for":p+"-u"},cont,h("span",{text:"Uso contínuo"}))),h("div",{class:"cx-acoes"},tira)))});
      var mais=rkBtn("sec","＋ Remédio");mais.onclick=function(){F.meds.push({nome:"",dose:"",como:"",dias:null,continuo:false});des()};box.appendChild(h("div",{class:"cx-acoes"},mais))};des();return box}
  function cxiSalvarDoc(it,E,des,meds,custo,diz){var quem=E.quem[0],F=E.f,dados={};if(meds.length)dados.meds=meds;if(custo!=null){dados.custo=Math.round(custo*100)/100;dados.itensCusto=[[F.titulo.trim(),dados.custo]]}
    if(des.tipo==="garantia"&&F.proxima)dados.garantiaAte=F.proxima;
    var row={quem:quem,tipo:des.tipo,data:F.data,titulo:F.titulo.trim(),valor:F.valor.trim()||null,proxima:F.proxima||null,detalhes:F.detalhes.trim()||null,dados:dados};diz("Salvando…");
    /* o id nasceu com o formulário: repetir depois de uma falha atualiza o mesmo registro */
    var grava=Promise.resolve(SB.from("registros").insert(Object.assign({id:E.id},row)).select("id,arquivos").single()).then(function(r){if(r&&r.error&&r.error.code==="23505")return Promise.resolve(SB.from("registros").update(row).eq("id",E.id).select("id,arquivos").single()).then(sbOk);return sbOk(r)});
    return Promise.all([grava,precisa(["familia"])]).then(function(x){if((x[0].arquivos||[]).length)return;
      return cxiArquivo(it).then(function(f){return enviarArquivos(quem,E.id,[f],diz)}).then(function(n){return Promise.resolve(SB.from("registros").update({arquivos:n}).eq("id",E.id)).then(sbOk)})}).then(function(){
      var agora=new Date().toISOString();return cxMudar(it,"classificado",{destino:{modulo:"registros",em:agora,id:E.id,quem:quem,tipo:des.tipo},classificado_em:agora})}).then(function(){delete CXI.form[it.id];delete CXI.form2[it.id];
      CAPX.msg={tipo:"ok",titulo:des.rotulo+": salvo em "+NUCLEO.cpDestinoRotulo({modulo:"registros",quem:quem}),texto:"Dá para desfazer em Encaminhados."};cxDesenhar()})}
  function cxiDesfazerRegistro(d){return Promise.resolve(SB.from("registros").select("arquivos").eq("id",d.id).maybeSingle()).then(sbOk).then(function(r){var ps=(r&&r.arquivos||[]).map(function(a){return a.path}).filter(Boolean);
      return Promise.resolve(ps.length?SB.storage.from("familia").remove(ps):null)}).then(function(){return Promise.resolve(SB.from("registros").delete().eq("id",d.id)).then(sbOk)})}
