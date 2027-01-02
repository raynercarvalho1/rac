  /* RAC Memórias (docs/memorias.md; desenho em docs/planejamento/23-rac-memorias.md): o arquivo da história da família, compartilhado entre o dono e a casa (espaço Casa, migration 074).
     Telas: Início, Linha do tempo (por data e pela idade da Olivia), Momento, Visualizador, Álbuns, Mapa (só momentos marcados), Crescimento da Olivia, Busca, Favoritos, Lixeira e a folha Adicionar.
     Leitura pelo banco (RLS do espaço); imagens e vídeos por URL temporária da função rac-arquivos (lote de até 120); envio pelo motor js/arquivos.js. Regras puras em nucleo.js (mem*).
     Escreve só em mem_momentos, mem_midias (favorito, legenda, pessoas, momento), mem_albuns, mem_album_itens, lugares (lugar novo do momento, no espaço Casa), arq_lixeira, mem_pessoa_trocar (renomear, juntar ou tirar uma pessoa) e mem_pessoas_marcar (várias fotos de uma vez). */
  var MMS={raiz:null,seq:0,esp:null,carregando:false,erro:null,d:null,urls:{mini:{},leve:{},original:{}},fila:{},tFila:null,msg:null,sub:"",id:"",envios:[],nasc:null,busca:{texto:"",de:"",ate:"",pessoa:"",favoritos:false},
    ordemAlbum:{},cmp:[],purgado:false,form:null,estados:[]};
  var MM_ICO={linha:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v18"/><circle cx="12" cy="7" r="2.2"/><circle cx="12" cy="16" r="2.2"/><path d="M14.5 7H20M4 16h5.5"/></svg>',
    mapa:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-6.5-5.6-6.5-11A6.5 6.5 0 0 1 18.5 10c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/></svg>',
    albuns:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="14" height="14" rx="2"/><path d="M7 3h12a2 2 0 0 1 2 2v12"/><path d="m3 16 4-4 4 4 3-3 3 3"/></svg>',
    pessoas:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.4"/><path d="M3 20c.8-3.6 3-5.4 6-5.4s5.2 1.8 6 5.4"/><path d="M15.5 5a3.2 3.2 0 0 1 0 6.2M17.5 15c1.9.7 3 2.3 3.5 5"/></svg>',
    olivia:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M5 21c1.2-3.6 3.8-5.5 7-5.5s5.8 1.9 7 5.5"/><path d="M12 4c.6-1 1.6-1.4 2.6-1.2"/></svg>'};

  function renderMemorias(sub,id){var root=$("#memorias-view");if(!root)return;
    if(!isDonoOuCasa()){root.innerHTML="";root.appendChild(rkEstado("vazio","As Memórias são da família da casa."));return}
    MMS.raiz=root;MMS.sub=sub||"";MMS.id=id||"";if(MMS.selec){MMS.selec.passo=1;if(!MM_SEL_TELAS[MMS.sub]||MMS.sub==="momento"&&MMS.id==="novo")MMS.selec=null}
    if(!MMS.d&&!MMS.carregando)mmCarregar();else mmDesenhar()}
  function mmIr(rota){location.hash="#memorias"+(rota?"/"+rota:"")}
  /* ---------- dados ---------- */
  function mmCarregar(){var seq=++MMS.seq;MMS.carregando=true;MMS.erro=null;mmDesenhar();
    /* leitura em páginas de 1000 (o limite do servidor), em ordem estável, para não cortar o acervo */
    var q=function(t,cols,ord){return RACdados.paginar(function(de){var c=SB.from(t).select(cols||"*");(ord||["id"]).forEach(function(o){c=c.order(o,{ascending:true})});return c.range(de,de+999)})};
    Promise.resolve(MMS.pesFila).then(function(){return SB.rpc("mem_espaco_casa")}).then(sbOk).then(function(esp){MMS.esp=esp||null;
      return Promise.all([q("arquivos","id,espaco_id,ext,tipo,tamanho,largura,altura,duracao,capturado_em,origem_data,estado,criado_por,criado_em,excluido_em"),q("mem_midias","*",["arquivo_id"]),q("mem_momentos"),q("mem_albuns"),q("mem_album_itens","*",["album_id","arquivo_id"]),
        esp?q("lugares","id,espaco_id,nome,tipo,lat,lon,endereco,estado_id,municipio_id,cidade,estado,pais").then(function(l){return l.filter(function(x){return x.espaco_id===esp&&x.tipo!=="casa"&&x.tipo!=="trabalho"})},function(){return []}):Promise.resolve([]),
        q("localidades_estados","id,sigla,nome",["nome"]),
        Promise.resolve().then(function(){return SB.from("registros").select("data").eq("quem","olivia").eq("tipo","nascimento").limit(1)}).then(sbOk).then(function(l){return l&&l[0]?l[0].data:null},function(){return null})])})
    .then(function(r){if(seq!==MMS.seq)return;MMS.nasc=r[7];MMS.estados=r[6]||[];MMS.d=mmMontar(r[0],r[1],r[2],r[3],r[4],r[5]);MMS.carregando=false;mmDesenhar();mmPurgar()},function(e){if(seq!==MMS.seq)return;MMS.carregando=false;
      MMS.erro=semRede(e)?"Sem conexão: não consegui abrir as Memórias agora.":"Não consegui abrir as Memórias agora.";logErro("memorias",e);mmDesenhar()})}
  function mmMontar(arqs,midias,momentos,albuns,itens,lugares){var A={},L={},M={},AL={},porArq={};
    arqs.forEach(function(a){A[a.id]=a});lugares.forEach(function(l){L[l.id]=l});
    momentos.forEach(function(m){m.lugar_nome=m.lugar_id&&L[m.lugar_id]?L[m.lugar_id].nome:"";M[m.id]=m});
    albuns.forEach(function(a){a.itens=[];AL[a.id]=a});itens.forEach(function(i){if(AL[i.album_id]){AL[i.album_id].itens.push(i);(porArq[i.arquivo_id]=porArq[i.arquivo_id]||[]).push(AL[i.album_id].nome)}});
    var vivas=[],lixo=[];
    midias.forEach(function(x){var a=A[x.arquivo_id];if(!a||a.estado!=="pronto")return;
      var m={id:a.id,tipo:a.tipo,video:/^video\//.test(a.tipo),ext:a.ext,duracao:a.duracao,capturado_em:a.capturado_em,origem_data:a.origem_data,criado_por:a.criado_por,criado_em:a.criado_em,excluido_em:a.excluido_em,
        momento_id:x.momento_id,favorito:x.favorito,legenda:x.legenda||"",titulo:x.titulo||"",descricao:x.descricao||"",memoria_em:x.memoria_em||null,pessoas:x.pessoas||[],albuns:porArq[a.id]||[],lat:x.lat==null?null:Number(x.lat),lon:x.lon==null?null:Number(x.lon),local_texto:x.local_texto||null};
      (a.excluido_em?lixo:vivas).push(m)});
    var ord=function(a,b){var x=NUCLEO.memDataItem(a,M[a.momento_id])||"",y=NUCLEO.memDataItem(b,M[b.momento_id])||"";return x<y?1:x>y?-1:(a.capturado_em||"")<(b.capturado_em||"")?1:-1};
    vivas.sort(ord);
    return {midias:vivas,lixo:lixo,momentos:momentos,M:M,albuns:albuns.sort(function(a,b){return (a.ordem-b.ordem)||(a.nome<b.nome?-1:1)}),AL:AL,lugares:lugares,L:L}}
  function mmRecarregar(){MMS.d=null;mmCarregar()}
  /* ---------- local das fotos (24/12/2026): o ponto exato fica no banco; o mapa só recebe os pontos que o banco libera (mem_pontos: nada perto de casa ou do trabalho; sem casa cadastrada, nenhum) ---------- */
  function mmPontos(){if(MMS.pontos||MMS.pontosPed||!MMS.esp)return;MMS.pontosPed=true;Promise.resolve().then(function(){return SB.rpc("mem_pontos",{p_espaco:MMS.esp})}).then(sbOk).then(function(r){MMS.pontosPed=false;MMS.pontos=r&&r.pontos?r:{casa:true,ocultas:0,pontos:[]};if((MMS.pontos.pontos.length||(MMS.pontos.casa===false&&MMS.pontos.ocultas))&&(MMS.sub==="mapa"||MMS.sub==="ver"))mmDesenhar()},
    function(e){MMS.pontosPed=false;MMS.pontos={casa:true,ocultas:0,pontos:[],erro:true};logErro("memorias mapa",e);if(MMS.sub==="mapa")mmDesenhar()})}
  function mmLocal(m){if(m.lat===null)return null;var p=h("p",{class:"rac-t-sec"}),pinta=function(){var l=NUCLEO.memLocalLer(m.local_texto);p.textContent="📍 "+(l?l.texto+(l.estado&&l.estado!==l.cidade?", "+l.estado:""):"Local guardado")};pinta();
    /* o nome da região é buscado uma vez (ponto arredondado) e fica guardado com a foto */
    if(!m.local_texto&&!m.localPed){m.localPed=true;mpdRegiao(m).then(function(t){if(!t)return;m.local_texto=t;pinta();return SB.from("mem_midias").update({local_texto:t}).eq("arquivo_id",m.id)}).then(null,function(){})}
    var box=h("div",{class:"mm-local"},p);mmPontos();
    if(MMS.pontos&&MMS.pontos.casa===false){var b=rkBtn("ter","Esta foto é na minha casa");b.onclick=function(){if(!confirm("Marcar o local desta foto como a sua casa? As fotos tiradas perto dali nunca aparecem no mapa; as de outros lugares passam a aparecer."))return;b.disabled=true;mpdSalvar({nome:"Casa",tipo:"casa",lat:m.lat,lon:m.lon,precisao:"exata",origem:"manual"}).then(function(){MMS.pontos=null;MMS.msg={tipo:"ok",titulo:"Casa marcada",texto:"As fotos tiradas ali não aparecem no mapa; as outras passam a aparecer. Dá para corrigir em Mapa → Lugares."};mmDesenhar()},function(e){b.disabled=false;MMS.msg={tipo:"erro",titulo:"Não consegui marcar a casa.",texto:NUCLEO.erroHumano(e)};mmDesenhar()})};box.appendChild(b)}
    else if(MMS.pontos&&MMS.pontos.pontos.some(function(x){return x.id===m.id}))box.appendChild(h("a",{class:"mm-link",href:"#memorias/mapa",text:"Ver no mapa"}));
    return box}
  /* as URLs temporárias valem 1 a 2 h: passados 50 min, pede de novo (app aberto por muito tempo no iPhone) */
  function mmUrlsValidas(){if(!MMS.urlsT||Date.now()-MMS.urlsT>3e6){MMS.urls={mini:{},leve:{},original:{}};MMS.urlsT=Date.now()}}
  function mmPurgar(){if(MMS.purgado||!MMS.esp||!window.RACarquivos)return;MMS.purgado=true;
    RACarquivos.invocar({operacao:"purgar_vencidos",espaco_id:MMS.esp}).then(function(r){if(r&&r.ok&&r.apagados)mmRecarregar()},function(){})}
  /* ---------- imagens por URL temporária, em lote ---------- */
  function mmImg(m,v,cls,alt){mmUrlsValidas();var im=h("img",{class:"mm-img"+(cls?" "+cls:""),alt:alt||"",loading:"lazy",decoding:"async","data-id":m.id,"data-v":v});
    var u=MMS.urls[v][m.id];if(u)im.src=u;else{(MMS.fila[v]=MMS.fila[v]||{})[m.id]=1;clearTimeout(MMS.tFila);MMS.tFila=setTimeout(mmBuscarUrls,30)}
    im.onerror=function(){im.removeAttribute("src");   /* URL vencida: tenta UMA vez com URL nova; sem prévia (ex.: HEIC no Chrome) fica o fundo neutro */
      if(!im.getAttribute("data-retry")){im.setAttribute("data-retry","1");delete MMS.urls[v][m.id];(MMS.fila[v]=MMS.fila[v]||{})[m.id]=1;clearTimeout(MMS.tFila);MMS.tFila=setTimeout(mmBuscarUrls,30)}else{im.classList.add("mm-img--sem");if(m.video)mmQuadro(m,im,cls)}};return im}
  /* vídeo guardado sem capa (o aparelho não conseguiu fazê-la no envio): mostra o primeiro quadro do próprio original */
  function mmQuadro(m,im,cls){var por=function(u){if(im.parentNode)im.parentNode.replaceChild(rkVideoMini(u,null,"mm-img"+(cls?" "+cls:"")),im)},u=MMS.urls.original[m.id];if(u){por(u);return}
    RACarquivos.invocar({operacao:"urls_leitura",ids:[m.id],variante:"original"}).then(function(r){var x=r&&r.ok&&r.urls[m.id];if(!x)return;MMS.urls.original[m.id]=x;por(x)},function(){})}
  function mmBuscarUrls(){Object.keys(MMS.fila).forEach(function(v){var ids=Object.keys(MMS.fila[v]);MMS.fila[v]={};
    for(var i=0;i<ids.length;i+=120)(function(lote){RACarquivos.invocar({operacao:"urls_leitura",ids:lote,variante:v}).then(function(r){if(!r||!r.ok)return;
      Object.keys(r.urls||{}).forEach(function(id){MMS.urls[v][id]=r.urls[id]});
      var els=MMS.raiz?MMS.raiz.querySelectorAll('img[data-v="'+v+'"]'):[];for(var k=0;k<els.length;k++){var u=MMS.urls[v][els[k].getAttribute("data-id")];if(u&&!els[k].getAttribute("src"))els[k].src=u}},function(){})})(ids.slice(i,i+120))})}
  function mmThumb(m,lista){var b=h("button",{type:"button",class:"mm-thumb","aria-label":(m.titulo?m.titulo+": ":"")+(m.video?"Vídeo":"Foto")+(m.legenda?": "+m.legenda:"")},mmImg(m,"mini"),
    m.video?h("span",{class:"mm-selo-video","aria-hidden":"true",text:"▶ "+mmDur(m.duracao)}):null,m.favorito?h("span",{class:"mm-selo-fav","aria-hidden":"true",text:"♥"}):null);
    b.onclick=function(){if(MMS.selec){mmSelAlternar([m.id]);return}MMS.lista=(lista||[m]).map(function(x){return x.id});mmIr("ver/"+m.id)};mmSelMarca(b,[m.id]);return b}
  function mmGrade(lista){var g=h("div",{class:"mm-grade"},lista.map(function(m){return mmThumb(m,lista)}));if(!MMS.selec||lista.length<2)return g;
    var ids=lista.map(function(m){return m.id}),t=rkBtn("ter","");t.classList.add("mm-sel-todas");t.onclick=function(){mmSelAlternar(ids)};mmSelMarca(t,ids);return h("div",{class:"mm-sel-grupo"},t,g)}
  /* ---------- Selecionar várias fotos e marcar pessoas em todas (27/12/2026) ----------
     MMS.selec = {ids:{}, passo:1 escolher | 2 quem aparece, pes:[], ui:{}}. A escolha atravessa as telas de MM_SEL_TELAS e acaba nas outras; tocar só repinta (não redesenha, a rolagem fica). */
  var MM_SEL_MAX=2000,MM_SEL_TELAS={"":1,linha:1,idade:1,momento:1,album:1,pessoa:1,busca:1,favoritos:1};
  function mmSelIds(){var s=MMS.selec;return s&&MMS.d?MMS.d.midias.filter(function(m){return s.ids[m.id]}).map(function(m){return m.id}):[]}
  function mmSelMarca(el,ids){if(!MMS.selec)return;el.mmIds=ids;el.setAttribute("data-sel","");mmSelPintar1(el)}
  function mmSelPintar1(el){var on=el.mmIds.every(function(i){return MMS.selec.ids[i]}),todas=el.classList.contains("mm-sel-todas");el.setAttribute("aria-pressed",on?"true":"false");
    if(todas)el.textContent=(on?"Desmarcar estas ":"Selecionar estas ")+el.mmIds.length;else el.classList.toggle("mm-thumb--sel",on)}
  function mmSelAlternar(ids){var s=MMS.selec,on=ids.every(function(i){return s.ids[i]});ids.forEach(function(i){if(on)delete s.ids[i];else s.ids[i]=1});
    [].forEach.call(MMS.raiz.querySelectorAll("[data-sel]"),mmSelPintar1);var b=MMS.raiz.querySelector(".mm-sel-barra");if(b)b.parentNode.replaceChild(mmSelBarra(),b)}
  function mmSelBotao(liga){var b=rkBtn(liga?"sec":"ter",liga?"Selecionar":"Cancelar",liga?{"aria-label":"Selecionar várias fotos"}:null);b.onclick=function(){mmSelLigar(liga)};return b}
  function mmDesenharAqui(){var y=window.scrollY||0;mmDesenhar();window.scrollTo(0,y)}
  function mmSelLigar(sim){MMS.escolher=null;MMS.selec=sim?{ids:{},passo:1,pes:[],ui:{}}:null;mmDesenharAqui()}
  function mmSelBarra(){var n=mmSelIds().length,q=rkBtn("pri","Quem aparece");q.disabled=!n||n>MM_SEL_MAX;q.onclick=function(){MMS.selec.y=window.scrollY||0;MMS.selec.passo=2;mmDesenhar();window.scrollTo(0,0)};
    return h("div",{class:"mm-sel-barra",role:"status"},h("b",{class:"rac-t-cartao",text:n>MM_SEL_MAX?n+" selecionadas: o limite é "+MM_SEL_MAX+" por vez":n?n+(n===1?" selecionada":" selecionadas"):"Toque nas fotos"}),q)}
  function mmSelPessoas(){var s=MMS.selec,ids=mmSelIds(),n=ids.length,fotos=n+(n===1?" foto":" fotos"),pos=rkBtn("pri","Marcar em "+fotos),tira=rkBtn("sec","Tirar de "+fotos),volta=rkBtn("ter","Voltar"),
      pinta=function(){pos.disabled=tira.disabled=!(s.pes.length||String(s.ui.texto||"").trim())||!!s.indo};
    var porId={};MMS.d.midias.forEach(function(m){porId[m.id]=m});
    volta.onclick=function(){s.passo=1;mmDesenhar();window.scrollTo(0,s.y||0)};pos.onclick=function(){mmSelGravar(ids,true)};
    tira.onclick=function(){if(confirm("Tirar "+s.pes.join(", ")+" de "+fotos+"? Só a marcação sai."))mmSelGravar(ids,false)};pinta();
    return rkCard("Quem aparece",h("div",{class:"stack"},h("div",{class:"mm-sel-fotos","aria-label":fotos},ids.slice(0,n>12?11:12).map(function(i){return mmImg(porId[i],"mini")}),n>12?h("span",{class:"mm-sel-mais",text:"+"+(n-11)}):null),
      h("p",{class:"rac-t-sec",text:"Escolha uma ou mais pessoas. Quem já está marcado nas fotos continua."}),pesSeletor(s.pes,{lista:mmListaPessoas(),ui:s.ui,id:"mm-s-pes",mudou:pinta,digitou:pinta}),h("div",{class:"mm-acoes"},pos,tira,volta)))}
  /* uma função do banco (115): tudo ou nada, acrescenta ou tira sem trocar o resto da lista de cada foto */
  function mmSelGravar(ids,por){var s=MMS.selec,pes=s.pes.slice(),todas=NUCLEO.memPessoasLista(MMS.d.midias,MMS.d.momentos),M=MMS.d.M,sel={};if(s.indo||!pes.length||!ids.length)return;s.indo=true;
    ids.forEach(function(i){sel[i]=1});
    /* ao marcar, saem as outras grafias do mesmo nome ("Vovo" dá lugar a "Vovó"); ao tirar, saem todas */
    var tirar=[].concat.apply([],pes.map(function(n){var p=todas.filter(function(x){return NUCLEO.memPessoaTem([x.nome],n)})[0],g=p?p.grafias:[];return por?g.filter(function(x){return x!==n}):g.length?g:[n]}));
    /* quem está no momento continua aparecendo na foto: avisa em vez de parecer que não funcionou */
    var peloMomento=por?0:MMS.d.midias.filter(function(m){return sel[m.id]&&NUCLEO.memPessoas(null,M[m.momento_id]).some(function(n){return NUCLEO.memPessoaTem(pes,n)})}).length;
    MMS.carregando=true;   /* nada abre nem se edita até a resposta: um toque numa foto do lote regravaria a lista antiga */
    mmDesenhar();Promise.resolve(MMS.pesFila).then(function(){return SB.rpc("mem_pessoas_marcar",{p_espaco:MMS.esp,p_ids:ids,p_por:por?pes:[],p_tirar:tirar})}).then(sbOk).then(function(n){n=Number(n)||0;
      if(MMS.selec===s)MMS.selec=null;MMS.msg={tipo:"ok",titulo:pes.join(", ")+(por?": marcação feita em ":": marcação tirada de ")+n+(n===1?" foto":" fotos"),
        texto:por?(n<ids.length?(ids.length-n)+(ids.length-n===1?" já estava marcada.":" já estavam marcadas."):""):peloMomento?"Em "+peloMomento+(peloMomento===1?" foto":" fotos")+" a pessoa ainda conta pelo momento: tire no próprio momento.":""};MMS.d=null;mmCarregar()},
      function(e){s.indo=false;MMS.carregando=false;var aqui=MMS.selec===s&&/^#memorias/.test(location.hash);MMS.msg={tipo:"erro",titulo:"Não consegui salvar. Nada mudou.",texto:semRede(e)?aqui?"Sem conexão: sua seleção continua aqui.":"Sem conexão.":e&&e.code==="23514"?"Alguma foto passaria de "+NUCLEO.MEM_PESSOAS_MAX+" pessoas.":"Tente de novo."};mmDesenhar();if(aqui)window.scrollTo(0,0)})}
  function mmDur(s){if(!s&&s!==0)return "";s=Math.round(s);return Math.floor(s/60)+":"+(s%60<10?"0":"")+s%60}
  function mmDataTxt(iso){if(!iso)return "Sem data";var p=String(iso).slice(0,10).split("-");return +p[2]+" de "+NUCLEO.MEM_MESES[+p[1]-1].toLowerCase()+" de "+p[0]}
  /* ---------- moldura ---------- */
  function mmDesenhar(){var root=MMS.raiz;if(!root)return;root.innerHTML="";root.className="stack mm";
    var titulos={"":"Memórias",linha:"Linha do tempo",idade:"Linha do tempo",albuns:"Álbuns",album:"Álbum",mapa:"Mapa de memórias",olivia:"Crescimento da Olivia",busca:"Buscar",favoritos:"Favoritos",lixeira:"Lixeira",momento:"Momento",ver:"Memória",pessoas:"Pessoas",pessoa:"Pessoa",adicionar:"Adicionar"};
    var add=rkBtn("pri","＋ Adicionar",{"aria-label":"Adicionar fotos e vídeos"});add.onclick=function(){mmIr("adicionar")};
    var raiz=!MMS.sub||MMS.sub==="linha"||MMS.sub==="idade";
    var cab=h("header",{class:"mm-cab"},!raiz?h("a",{class:"rac-btn rac-btn--ter mm-voltar",href:"#memorias","aria-label":"Voltar à linha do tempo",text:"‹"}):null,
      h("div",{class:"mm-cab-txt"},!raiz?h("h2",{class:"rac-t-pagina",text:titulos[MMS.sub]||"Memórias"}):h("p",{class:"rac-t-sec mm-lema",text:"Nossa história, em imagens."})),MMS.selec||!MM_SEL_TELAS[MMS.sub]||!MMS.d||!MMS.d.midias.length||MMS.sub==="momento"&&(MMS.id==="novo"||MMS.form)?null:mmSelBotao(true),MMS.selec?mmSelBotao(false):MMS.sub==="adicionar"?null:add);
    root.appendChild(cab);
    if(MMS.msg){root.appendChild(rkAlerta(MMS.msg.tipo,MMS.msg.titulo,MMS.msg.texto||"",null));if(!MMS.carregando)MMS.msg=null}   /* o aviso atravessa o recarregamento e some no desenho seguinte */
    if(MMS.carregando){root.appendChild(rkEstado("carregando",MMS.selec&&MMS.selec.indo?"Salvando nas fotos…":"Abrindo as Memórias…"));return}
    if(MMS.erro){var t=rkBtn("sec","Tentar de novo");t.onclick=mmRecarregar;root.appendChild(rkEstado("erro",MMS.erro,t));return}
    if(!MMS.esp){root.appendChild(rkEstado("vazio","Não encontrei o espaço da Casa. Ele é criado quando a casa é configurada no Sistema."));return}
    var f={"":mmLinha,linha:mmLinha,idade:mmLinha,momento:mmMomento,ver:mmVer,albuns:mmAlbuns,album:mmAlbum,mapa:mmMapa,olivia:mmOlivia,busca:mmBusca,favoritos:mmFavoritos,lixeira:mmLixeira,pessoas:mmPessoas,pessoa:mmPessoa,adicionar:mmAdicionar}[MMS.sub]||mmLinha;
    if(MMS.selec&&MMS.selec.passo===2){root.appendChild(mmSelPessoas());return}
    root.appendChild(f());if(MMS.selec)root.appendChild(mmSelBarra())}
  /* ---------- Topo comum, Neste dia e rodapé (a Linha do tempo é a tela inicial; 06/12/2026, pedido do dono: o antigo Início era redundante) ---------- */
  function mmTopo(){var c=h("div",{class:"stack"});
    var lupa=h("span",{class:"mm-lupa","aria-hidden":"true"});lupa.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/></svg>';c.appendChild(h("a",{class:"mm-busca",href:"#memorias/busca"},lupa,h("span",{text:"Buscar uma memória…"})));
    var pend=mmPendentes();if(pend)c.appendChild(pend);
    c.appendChild(h("nav",{class:"mm-atalhos","aria-label":"Explorar as Memórias"},[["linha","Linha do tempo"],["mapa","Mapa"],["albuns","Álbuns"],["pessoas","Pessoas"],["olivia","Olivia"]].map(function(a){
      var ic=h("span",{class:"mm-atalho-ico","aria-hidden":"true"});ic.innerHTML=MM_ICO[a[0]];return h("a",{class:"mm-atalho"+(a[0]==="linha"?" mm-atalho--ativo":""),href:"#memorias/"+a[0],"aria-current":a[0]==="linha"?"page":null},ic,h("span",{text:a[1]}))})));
    return c}
  function mmNesteDia(){var d=MMS.d,nd=NUCLEO.memNesteDia(d.midias,d.momentos,hojeISO());if(!nd.length)return null;
    var sec=h("section",{class:"mm-neste","aria-label":"Neste dia"},h("h3",{class:"rac-t-secao",text:"Neste dia"})),g=nd[0],m=g.midias[0],hero=h("button",{type:"button",class:"mm-hero","aria-label":(MMS.selec?"Escolher a memória de ":"Abrir a memória de ")+g.anos+(g.anos===1?" ano":" anos")+" atrás"},mmImg(m,"leve","mm-hero-img"));
    mmSelMarca(hero,[m.id]);hero.onclick=function(){if(MMS.selec){mmSelAlternar([m.id]);return}MMS.lista=g.midias.map(function(x){return x.id});mmIr("ver/"+m.id)};
    sec.appendChild(hero);sec.appendChild(h("p",{class:"rac-t-cartao",text:"Há "+g.anos+(g.anos===1?" ano":" anos")+", em "+mmDataTxt(g.data)}));
    var olv=MMS.nasc&&NUCLEO.memIdadeMeses(MMS.nasc,g.data);if(olv!==null&&olv!==false&&MMS.nasc&&g.midias.some(function(x){return NUCLEO.memPessoas(x,d.M[x.momento_id]).indexOf("Olivia")>=0}))sec.appendChild(h("p",{class:"rac-t-sec",text:olv===0?"A Olivia era recém-nascida.":"A Olivia tinha "+NUCLEO.memRotuloIdade(olv)+"."}));
    if(nd.length>1||g.midias.length>1)sec.appendChild(mmGrade([].concat.apply([],nd.map(function(x){return x.midias})).slice(1,9)));return sec}
  function mmRodape(){return h("p",{class:"rac-t-legenda mm-rodape"},h("a",{class:"mm-link",href:"#memorias/favoritos",text:"Favoritos"})," · ",h("a",{class:"mm-link",href:"#memorias/lixeira",text:"Lixeira ("+MMS.d.lixo.length+")"}))}
  function mmPendentes(){var l=window.RACarquivos?RACarquivos.pendentes():[];if(!l.length)return null;
    var box=h("div",{class:"stack"});l.forEach(function(p){var inp=h("input",{type:"file",accept:"image/*,video/*",class:"mm-oculto","aria-label":"Escolher de novo "+p.nome});
      var bt=rkBtn("sec","Continuar"),ds=rkBtn("ter","Descartar");bt.onclick=function(){inp.click()};
      inp.onchange=function(){var f=inp.files&&inp.files[0];if(!f)return;bt.disabled=true;bt.textContent="Enviando…";
        RACarquivos.retomar(p.id,f,function(pr){bt.textContent=pr.fase==="enviando"?Math.round(pr.fracao*100)+"%":"Enviando…"}).then(function(r){
          MMS.msg=r.ok?{tipo:"ok",titulo:"Envio concluído",texto:p.nome}:{tipo:"erro",titulo:r.erro==="arquivo_diferente"?"Não é o mesmo arquivo":"O envio parou de novo",texto:r.erro==="arquivo_diferente"?"Escolha exatamente “"+p.nome+"”.":"Tente de novo com uma conexão melhor."};
          if(r.ok)mmRecarregar();else mmDesenhar()})};
      ds.onclick=function(){RACarquivos.descartar(p.id).then(function(){mmDesenhar()})};
      box.appendChild(rkAlerta("aviso","1 envio pausado: "+p.nome,"Escolha o mesmo arquivo para continuar de onde parou.",h("div",{class:"mm-acoes"},bt,ds,inp)))});return box}
  /* ---------- Linha do tempo ---------- */
  function mmAbas(){return h("div",{class:"mm-abas",role:"tablist"},[["linha","Por data"],["idade","Pela idade da Olivia"]].map(function(a){return h("a",{class:"mm-aba"+((MMS.sub||"linha")===a[0]?" mm-aba--ativa":""),role:"tab","aria-selected":(MMS.sub||"linha")===a[0]?"true":"false",href:"#memorias/"+a[0],text:a[1]})}))}
  function mmLinha(){var d=MMS.d,c=h("div",{class:"stack"},mmTopo());
    if(MMS.sub!=="idade"){var nd=mmNesteDia();if(nd)c.appendChild(nd)}
    c.appendChild(mmAbas());
    if(MMS.sub==="idade"){mmPorIdade(c);c.appendChild(mmRodape());return c}
    if(!d.midias.length&&!d.momentos.length){var b=rkBtn("pri","Adicionar as primeiras");b.onclick=function(){mmIr("adicionar")};c.appendChild(rkEstado("vazio","A linha do tempo começa quando a primeira foto chegar. Fotos e vídeos que você ou a Fernanda adicionarem aparecem aqui.",b));c.appendChild(mmRodape());return c}
    NUCLEO.memLinha(d.midias,d.momentos).forEach(function(g){var s=h("section",{class:"mm-mes","aria-label":g.rotulo},h("h3",{class:"mm-mes-tit",text:g.rotulo}));
      g.grupos.forEach(function(x){if(x.tipo==="momento")s.appendChild(mmCartaoMomento(x.momento,x.midias));
        else{s.appendChild(h("p",{class:"rac-t-legenda mm-dia",text:x.dia?mmDataTxt(x.dia):"Sem data"}));s.appendChild(mmGrade(x.midias))}});
      c.appendChild(s)});c.appendChild(mmRodape());return c}
  function mmPorIdade(c){var d=MMS.d;if(!MMS.nasc){c.appendChild(rkEstado("vazio","Adicione o registro “Nascimento” da Olivia (em Olivia) para ver a linha do tempo pela idade."));return c}
    var g=NUCLEO.memOlivia(d.midias,d.momentos,MMS.nasc);if(!g.length){c.appendChild(rkEstado("vazio","Marque “Olivia aparece” ao adicionar fotos (ou no momento) para elas entrarem aqui."));return c}
    g.slice().reverse().forEach(function(x){c.appendChild(h("section",{class:"mm-mes","aria-label":x.rotulo},h("h3",{class:"mm-mes-tit",text:x.rotulo}),mmGrade(x.midias)))});return c}
  function mmCartaoMomento(mo,ms){var capa=mo.capa_arquivo_id?ms.filter(function(m){return m.id===mo.capa_arquivo_id})[0]:null,mos=(capa?[capa]:[]).concat(ms.filter(function(m){return m!==capa})).slice(0,4);
    var mosaico=h("div",{class:"mm-mosaico mm-mosaico--"+Math.max(1,mos.length)},mos.length?mos.map(function(m){return mmImg(m,"mini")}):h("span",{class:"mm-mosaico-vazio","aria-hidden":"true",text:"✦"}));
    var ids=ms.map(function(m){return m.id}),el=MMS.selec&&ids.length?h("button",{type:"button",class:"mm-momento"}):h("a",{class:"mm-momento",href:"#memorias/momento/"+mo.id});
    if(MMS.selec&&ids.length){el.onclick=function(){mmSelAlternar(ids)};mmSelMarca(el,ids)}   /* selecionando: o cartão pega o momento inteiro */
    el.appendChild(mosaico);el.appendChild(h("span",{class:"mm-momento-txt"},h("b",{class:"rac-t-cartao",text:(mo.favorito?"♥ ":"")+mo.titulo}),
      h("span",{class:"rac-t-sec",text:[mo.data?mmDataTxt(mo.data):"Sem data",mo.lugar_nome||mo.cidade||""].filter(Boolean).join(" · ")}),h("span",{class:"rac-t-legenda",text:ms.length+(ms.length===1?" item":" itens")})));return el}
  /* ---------- Momento ---------- */
  function mmMomento(){var d=MMS.d,mo=d.M[MMS.id],c=h("div",{class:"stack"});
    if(MMS.id==="novo"||MMS.form&&MMS.form.momento===MMS.id)return mmFormMomento(MMS.id==="novo"?null:mo);
    if(!mo){c.appendChild(rkEstado("vazio","Este momento não existe mais.",rkLink("sec","Ver a linha do tempo","#memorias/linha")));return c}
    if(typeof capContexto==="function")capContexto("momento",mo.id,mo.titulo||"este momento","memorias");   /* Central de Ações do +: "Fotos neste momento" */
    var ms=d.midias.filter(function(m){return m.momento_id===mo.id}),capa=ms.filter(function(m){return m.id===mo.capa_arquivo_id})[0]||ms[0];
    if(capa)c.appendChild(h("div",{class:"mm-hero mm-hero--fixo"},mmImg(capa,"leve","mm-hero-img")));
    c.appendChild(h("div",{class:"mm-mom-info"},h("h3",{class:"rac-t-secao",text:mo.titulo}),h("p",{class:"rac-t-sec",text:[mo.data?mmDataTxt(mo.data)+(mo.data_fim&&mo.data_fim!==mo.data?" a "+mmDataTxt(mo.data_fim):""):"Sem data",mo.lugar_nome,[mo.cidade,mo.estado,mo.pais].filter(Boolean).join(", ")].filter(Boolean).join(" · ")}),
      mo.pessoas&&mo.pessoas.length?h("div",{class:"mm-chips"},mo.pessoas.map(function(p){return h("span",{class:"rac-selo rac-selo--info",text:p})})):null,mo.descricao?h("p",{class:"rac-t-texto mm-desc",text:mo.descricao}):null,
      mo.mostrar_no_mapa?h("span",{class:"rac-selo rac-selo--ok",text:"No mapa"}):null));
    var fav=rkBtn("sec",mo.favorito?"♥ Favorito":"♡ Favoritar",{"aria-pressed":mo.favorito?"true":"false"}),ed=rkBtn("sec","Editar"),ad=rkBtn("sec","＋ Fotos aqui",{"data-acao":"fotos-aqui"}),ex=rkBtn("perigo","Excluir momento");
    fav.onclick=function(){mmGravar(SB.from("mem_momentos").update({favorito:!mo.favorito}).eq("id",mo.id),"Não consegui favoritar.")};
    ed.onclick=function(){MMS.selec=null;MMS.form={momento:mo.id};mmDesenhar()};ad.onclick=function(){MMS.addMomento=mo.id;mmIr("adicionar")};
    ex.onclick=function(){if(confirm("Excluir o momento “"+mo.titulo+"”? As fotos e vídeos continuam nas Memórias."))mmGravar(SB.from("mem_momentos").delete().eq("id",mo.id),"Não consegui excluir.",function(){mmIr("linha")})};
    c.appendChild(h("div",{class:"mm-acoes"},fav,ed,ad,ex));
    c.appendChild(ms.length?mmGrade(ms):rkEstado("vazio","Nenhuma foto neste momento ainda."));return c}
  function mmFormMomento(mo){var d=MMS.d,v=mo||{titulo:"",data:hojeISO(),data_fim:null,descricao:"",lugar_id:null,cidade:"",estado:"",pais:"",pessoas:[],mostrar_no_mapa:false},c=h("form",{class:"rac-card stack mm-form"});
    var campo=function(rot,id,tipo,val){var i=h("input",{class:"rac-campo-entrada",id:id,type:tipo||"text",value:val||""});return [h("div",{class:"rac-campo"},h("label",{class:"rac-campo-rotulo","for":id,text:rot}),i),i]};
    var t=campo("Título","mm-f-tit","text",v.titulo),dt=campo("Data","mm-f-data","date",v.data),df=campo("Até (opcional)","mm-f-fim","date",v.data_fim);
    var ds=h("textarea",{class:"rac-campo-entrada",id:"mm-f-desc",rows:"3"});ds.value=v.descricao||"";
    var lug=h("select",{class:"rac-campo-entrada",id:"mm-f-lug"},h("option",{value:"",text:"Sem lugar"}),d.lugares.map(function(l){return h("option",{value:l.id,text:l.nome})}));lug.value=v.lugar_id||"";
    var novoNome=h("input",{class:"rac-campo-entrada",placeholder:"Nome (ex.: Praia Grande)","aria-label":"Nome do lugar novo"}),novoEnd=h("input",{class:"rac-campo-entrada",placeholder:"Endereço ou cidade para achar no mapa","aria-label":"Endereço do lugar novo"});
    var achar=rkBtn("sec","Achar e usar este lugar");
    achar.onclick=function(){if(!novoNome.value.trim()||!novoEnd.value.trim()){MMS.msg={tipo:"aviso",titulo:"Preencha o nome e o endereço do lugar."};return mmDesenhar()}
      achar.disabled=true;achar.textContent="Procurando…";mpdGeocodificar(novoEnd.value.trim()).then(function(g){
        return Promise.resolve().then(function(){return SB.from("lugares").insert({espaco_id:MMS.esp,nome:novoNome.value.trim().slice(0,120),tipo:"viagem",lat:g.lat,lon:g.lon,precisao:"aproximada",origem:"geocodificado",endereco:novoEnd.value.trim().slice(0,240)}).select("id,espaco_id,nome,tipo,lat,lon,endereco")}).then(sbOk)})
      .then(function(r){d.lugares.push(r[0]);d.L[r[0].id]=r[0];lug.appendChild(h("option",{value:r[0].id,text:r[0].nome}));lug.value=r[0].id;achar.textContent="✓ "+r[0].nome;mapaCx.disabled=false},
        function(e){achar.disabled=false;achar.textContent="Achar e usar este lugar";alert(e&&e.message?e.message:"Não achei esse endereço.")})};
    var pa=campo("País","mm-f-pais","text",v.pais||"Brasil");
    var paisBrasil=function(){return /^br(asil)?$/i.test(pa[1].value.trim())};
    var estado=h("select",{class:"rac-campo-entrada",id:"mm-f-est"},h("option",{value:"",text:"Selecione o estado"}),MMS.estados.map(function(x){return h("option",{value:String(x.id),text:x.nome+" ("+x.sigla+")"})}));
    var municipio=h("select",{class:"rac-campo-entrada",id:"mm-f-mun",disabled:true},h("option",{value:"",text:"Selecione primeiro o estado"}));
    var cid=campo("Cidade","mm-f-cid","text",v.cidade);
    var localidadeIds=function(){return {estado_id:paisBrasil()?(estado.value?Number(estado.value):null):null,municipio_id:paisBrasil()?(municipio.value?Number(municipio.value):null):null}};
    var carregarMunicipios=function(estadoId,selecionado){municipio.innerHTML="";municipio.appendChild(h("option",{value:"",text:estadoId?"Selecione o município":"Selecione primeiro o estado"}));municipio.disabled=!estadoId;
      if(!estadoId)return Promise.resolve();
      return Promise.resolve().then(function(){return SB.from("localidades_municipios").select("id,nome").eq("estado_id",estadoId).order("nome")}).then(sbOk).then(function(lista){
        lista.forEach(function(x){municipio.appendChild(h("option",{value:String(x.id),text:x.nome}))});
        if(selecionado)municipio.value=String(selecionado);
      })};
    var estadoInicial=v.estado_id||null;
    if(!estadoInicial&&v.estado)MMS.estados.some(function(x){if(x.nome.toLowerCase()===String(v.estado).toLowerCase()||x.sigla.toLowerCase()===String(v.estado).toLowerCase()){estadoInicial=x.id;return true}return false});
    if(estadoInicial)estado.value=String(estadoInicial);
    estado.onchange=function(){cid[1].value="";carregarMunicipios(estado.value,null).catch(function(){alert("Não consegui carregar os municípios deste estado.")})};
    municipio.onchange=function(){var op=municipio.options[municipio.selectedIndex];if(op&&municipio.value)cid[1].value=op.text};
    if(estadoInicial)carregarMunicipios(estadoInicial,v.municipio_id).then(function(){if(!v.municipio_id&&v.cidade)cid[1].value=v.cidade}).catch(function(){});
    var localidadeBox=h("div",{class:"stack",id:"mm-f-brasil"},h("div",{class:"rac-campo"},h("label",{class:"rac-campo-rotulo","for":"mm-f-est",text:"Estado"}),estado),h("div",{class:"rac-campo"},h("label",{class:"rac-campo-rotulo","for":"mm-f-mun",text:"Município"}),municipio));
    var alternarPais=function(){localidadeBox.hidden=!paisBrasil();if(!paisBrasil()){estado.value="";municipio.value="";municipio.disabled=true}};
    pa[1].onchange=alternarPais;alternarPais();
    var mapaCx=h("input",{type:"checkbox",id:"mm-f-mapa"});mapaCx.checked=!!v.mostrar_no_mapa;mapaCx.disabled=!v.lugar_id;lug.onchange=function(){mapaCx.disabled=!lug.value;if(!lug.value)mapaCx.checked=false};
    var pes=(v.pessoas||[]).slice(),chips=pesSeletor(pes,{lista:mmListaPessoas(),id:"mm-f-pes"});
    var salvar=h("button",{type:"submit",class:"rac-btn rac-btn--pri",text:mo?"Salvar":"Criar momento"}),cancelar=rkBtn("ter","Cancelar");
    cancelar.onclick=function(){MMS.form=null;if(mo)mmDesenhar();else history.back()};
    c.onsubmit=function(e){e.preventDefault();var tit=t[1].value.trim();if(!tit){t[1].focus();return}
      if(df[1].value&&dt[1].value&&df[1].value<dt[1].value){alert("A data final é antes da inicial.");return}
      var loc=localidadeIds(),uf=loc.estado_id&&MMS.estados.filter(function(x){return x.id===loc.estado_id})[0];var dados={titulo:tit.slice(0,160),data:dt[1].value||null,data_fim:df[1].value||null,descricao:ds.value.slice(0,4000),lugar_id:lug.value||null,cidade:cid[1].value.trim()||null,estado:paisBrasil()?(uf?uf.nome:null):null,pais:pa[1].value.trim()||null,pais_codigo:paisBrasil()?"BR":null,uf_codigo:paisBrasil()&&uf?uf.sigla:null,municipio_codigo_ibge:null,estado_id:loc.estado_id,municipio_id:loc.municipio_id,pessoas:pes,mostrar_no_mapa:!!(lug.value&&mapaCx.checked)};
      salvar.disabled=true;var p=mo?SB.from("mem_momentos").update(dados).eq("id",mo.id).select("id"):SB.from("mem_momentos").insert(Object.assign({espaco_id:MMS.esp},dados)).select("id");
      Promise.resolve().then(function(){return p}).then(sbOk).then(function(r){MMS.form=null;MMS.msg={tipo:"ok",titulo:mo?"Momento salvo":"Momento criado"};var id=r&&r[0]&&r[0].id;
        if(MMS.voltarAdicionar){MMS.voltarAdicionar=false;MMS.addMomento=id;MMS.d=null;MMS.carregando=false;mmIr("adicionar");mmCarregar();return}
        MMS.d=null;mmCarregar();if(id)mmIr("momento/"+id)},function(e){salvar.disabled=false;MMS.msg={tipo:"erro",titulo:"Não consegui salvar o momento.",texto:semRede(e)?"Sem conexão.":""};mmDesenhar()})};
    c.appendChild(h("h3",{class:"rac-t-secao",text:mo?"Editar momento":"Novo momento"}));c.appendChild(t[0]);c.appendChild(h("div",{class:"mm-duas"},dt[0],df[0]));
    c.appendChild(h("div",{class:"rac-campo"},h("label",{class:"rac-campo-rotulo","for":"mm-f-desc",text:"Pequena história"}),ds));
    c.appendChild(h("div",{class:"rac-campo"},h("span",{class:"rac-campo-rotulo",text:"Quem estava"}),chips));
    c.appendChild(h("div",{class:"rac-campo"},h("label",{class:"rac-campo-rotulo","for":"mm-f-lug",text:"Lugar"}),lug));
    c.appendChild(rkRecolher("Lugar novo","",h("div",{class:"stack"},novoNome,novoEnd,achar)));
    c.appendChild(h("div",{class:"stack"},pa[0]));c.appendChild(localidadeBox);c.appendChild(cid[0]);
    c.appendChild(h("label",{class:"mm-check","for":"mm-f-mapa"},mapaCx,h("span",null,h("b",{text:"Mostrar no mapa"}),h("span",{class:"rac-t-legenda",text:" Só aparece no mapa o que você marcar aqui (precisa de um lugar)."}))));
    c.appendChild(h("div",{class:"mm-acoes"},salvar,cancelar));return c}
  /* foto que já estava guardada (mesmo conteúdo): aplica o momento e as pessoas escolhidos agora, sem tirar as que já tinha */
  function mmAplicarEscolhas(id,extra){extra=extra||{};
    return Promise.resolve().then(function(){return SB.from("mem_midias").select("pessoas,momento_id").eq("arquivo_id",id).limit(1)}).then(sbOk).then(function(l){var a=l&&l[0]||{},pes=(a.pessoas||[]).slice();
      (extra.pessoas||[]).forEach(function(p){if(!NUCLEO.memPessoaTem(pes,p)&&pes.length<NUCLEO.MEM_PESSOAS_MAX)pes.push(p)});var dados={pessoas:pes};
      if(extra.momento_id)dados.momento_id=extra.momento_id;
      if(extra.titulo)dados.titulo=extra.titulo;
      if(extra.descricao)dados.descricao=extra.descricao;
      return SB.from("mem_midias").update(dados).eq("arquivo_id",id)}).then(sbOk).then(function(){
        if(extra.memoria_em)return SB.rpc("arq_corrigir_data",{p_id:id,p_data:extra.memoria_em});
      }).then(function(r){if(r&&r.error)throw r.error})}
  function mmGravar(p,erro,depois){Promise.resolve().then(function(){return p}).then(sbOk).then(function(){if(depois)depois();MMS.d=null;mmCarregar()},function(e){MMS.msg={tipo:"erro",titulo:erro,texto:semRede(e)?"Sem conexão.":""};mmDesenhar()})}
  /* quem aparece, na foto aberta: grava em fila (um toque de cada vez, na ordem) sem recarregar a tela, para marcar várias pessoas seguidas; se falhar, volta ao que está no banco */
  function mmGravarPessoas(m,nova){var n=m.pesN=(m.pesN||0)+1;if(!m.pesOk)m.pesOk=m.pessoas.slice();m.pessoas=nova;
    MMS.pesFila=(MMS.pesFila||Promise.resolve()).then(function(){return SB.from("mem_midias").update({pessoas:nova}).eq("arquivo_id",m.id)}).then(sbOk).then(function(){m.pesOk=nova},
      function(e){if(m.pesN!==n)return;   /* há um toque mais novo na fila, com a lista inteira */
        m.pessoas=m.pesOk.slice();MMS.msg={tipo:"erro",titulo:"Não consegui salvar quem aparece.",texto:semRede(e)?"Sem conexão.":""};mmDesenhar()})}
  function mmListaPessoas(){return NUCLEO.memPessoasLista(MMS.d.midias,MMS.d.momentos)}
  /* ---------- Pessoas (a lista vem das marcações: sem foto nem momento, o nome some) ---------- */
  function mmPesConta(p){return [p.fotos?p.fotos+(p.fotos===1?" foto ou vídeo":" fotos e vídeos"):"",p.momentos?p.momentos+(p.momentos===1?" momento":" momentos"):""].filter(Boolean).join(" · ")||"Nenhuma foto ainda"}
  function mmPessoas(){return h("div",{class:"stack"},h("p",{class:"rac-t-sec",text:"Toque em um nome para ver as fotos. Nomes novos entram em “＋ Pessoa”, ao adicionar ou abrir uma foto."}),
    rkLista(mmListaPessoas().map(function(p){var ic=h("span",{class:"mm-pes-ico"});ic.innerHTML=MM_ICO.olivia;return {titulo:p.nome,ico:ic,sub:mmPesConta(p),href:"#memorias/pessoa/"+encodeURIComponent(p.nome)}})))}
  function mmPessoa(){var d=MMS.d,nome=MMS.id,c=h("div",{class:"stack"});try{nome=decodeURIComponent(nome)}catch(e){}
    var todas=mmListaPessoas(),p=todas[NUCLEO.memPessoaOnde(todas.map(function(x){return x.nome}),nome)];
    if(!p)return rkEstado("vazio","Ninguém com esse nome nas fotos.",rkLink("sec","Ver as pessoas","#memorias/pessoas"));
    c.appendChild(h("div",null,h("h3",{class:"rac-t-secao",text:p.nome}),h("p",{class:"rac-t-sec",text:mmPesConta(p)})));
    if(!p.casa){var ren=rkBtn("sec","Renomear"),tira=rkBtn("perigo","Tirar das fotos"),form=mmPesRenomear(p,todas);form.hidden=true;
      ren.onclick=function(){form.hidden=!form.hidden;if(!form.hidden)form.querySelector("input").focus()};
      tira.onclick=function(){if(confirm("Tirar “"+p.nome+"” de tudo ("+mmPesConta(p)+")? As fotos continuam nas Memórias; só a marcação sai."))mmPesTrocar(p,null,tira)};
      c.appendChild(h("div",{class:"mm-acoes"},ren,tira));c.appendChild(form)}
    var r=NUCLEO.memBuscar({momentos:d.momentos,midias:d.midias},{pessoa:p.nome});
    if(!r.momentos.length&&!r.midias.length)c.appendChild(rkEstado("vazio","Nenhuma foto com "+p.nome+" ainda."));
    if(r.momentos.length)c.appendChild(rkSecao(null,"Momentos",h("div",{class:"stack"},r.momentos.map(function(mo){return mmCartaoMomento(mo,d.midias.filter(function(m){return m.momento_id===mo.id}))}))));
    if(r.midias.length)c.appendChild(rkSecao(null,"Fotos e vídeos",mmGrade(r.midias)));return c}
  function mmPesRenomear(p,todas){var i=h("input",{class:"rac-campo-entrada",id:"mm-p-nome",type:"text",maxlength:"40",autocomplete:"off",autocapitalize:"words",value:p.nome}),ok=h("button",{type:"submit",class:"rac-btn rac-btn--pri",text:"Salvar"}),f=h("form",{class:"rac-card stack"});
    f.onsubmit=function(e){e.preventDefault();var n=NUCLEO.memPessoaNome(i.value);if(!n){i.focus();return}if(n===p.nome&&p.grafias.length<2){f.hidden=true;return}
      var outra=todas.filter(function(x){return x.chave!==p.chave&&NUCLEO.memPessoaTem([x.nome],n)})[0];
      if(outra&&!confirm("Já existe “"+outra.nome+"” ("+mmPesConta(outra)+"). Juntar “"+p.nome+"” com “"+outra.nome+"”? Depois de juntar não dá para separar."))return;
      mmPesTrocar(p,outra?outra.nome:n,ok)};
    f.appendChild(h("div",{class:"rac-campo"},h("label",{class:"rac-campo-rotulo","for":"mm-p-nome",text:"Nome"}),i,h("span",{class:"rac-campo-ajuda",text:"Muda em todas as fotos e momentos de uma vez."})));f.appendChild(h("div",{class:"mm-acoes"},ok));return f}
  /* a troca é uma função do banco (114): tudo ou nada. As grafias da lixeira vão junto, para o nome antigo não voltar ao restaurar */
  function mmPesTrocar(p,para,b){var de=NUCLEO.memPessoasLista(MMS.d.midias.concat(MMS.d.lixo),MMS.d.momentos).filter(function(x){return x.chave===p.chave})[0].grafias;b.disabled=true;
    Promise.resolve(MMS.pesFila).then(function(){return SB.rpc("mem_pessoa_trocar",{p_espaco:MMS.esp,p_de:de,p_para:para})}).then(sbOk).then(function(){
      MMS.msg={tipo:"ok",titulo:para?"Agora é “"+para+"” em todas as fotos":"“"+p.nome+"” saiu das fotos"};MMS.d=null;
      var ia=NUCLEO.memPessoaOnde(MMS.addPessoas,p.nome);if(ia>=0)MMS.addPessoas.splice(ia,1);MMS.addPesUi=null;(MMS.pesTrocas=MMS.pesTrocas||[]).push([p.nome,para]);if(NUCLEO.memPessoaTem([p.nome],MMS.busca.pessoa))MMS.busca.pessoa="";
      var rota="#memorias/"+(para?"pessoa/"+encodeURIComponent(para):"pessoas");if(location.hash===rota||MMS.sub!=="pessoa"||location.hash.indexOf("#memorias/pessoa/")!==0)mmCarregar();else location.replace(rota)},
      function(e){b.disabled=false;MMS.msg={tipo:"erro",titulo:para?"Não consegui renomear.":"Não consegui tirar.",texto:semRede(e)?"Sem conexão.":"Nada mudou. Tente de novo."};mmDesenhar()})}
  /* ---------- Visualizador ---------- */
  function mmVer(){var d=MMS.d,m=d.midias.filter(function(x){return x.id===MMS.id})[0]||d.lixo.filter(function(x){return x.id===MMS.id})[0];
    if(!m)return rkEstado("vazio","Esta memória não existe mais.",rkLink("sec","Voltar","#memorias"));
    var lista=(MMS.lista||d.midias.map(function(x){return x.id})).filter(function(id){return d.midias.some(function(x){return x.id===id})}),i=lista.indexOf(m.id),mo=d.M[m.momento_id];
    var ir=function(k){var j=i+k;if(j>=0&&j<lista.length)location.replace("#memorias/ver/"+lista[j])};
    var palco=h("div",{class:"mm-palco"});
    if(m.video){var vid=h("video",{class:"mm-video",controls:"",playsinline:"",preload:"metadata"});
      ["leve","original"].forEach(function(v){RACarquivos.invocar({operacao:"urls_leitura",ids:[m.id],variante:v}).then(function(r){var u=r&&r.ok&&r.urls[m.id];if(!u)return;if(v==="leve")vid.poster=u;else vid.src=u},function(){})});
      vid.onerror=function(){palco.appendChild(rkAlerta("aviso","Este navegador não toca este vídeo.","Use “Baixar original” ou abra no iPhone.",null))};palco.appendChild(vid)}
    else palco.appendChild(mmImg(m,"leve","mm-palco-img",m.legenda||"Foto"));
    var x0=null;palco.addEventListener("touchstart",function(e){x0=e.touches[0].clientX},{passive:true});palco.addEventListener("touchend",function(e){if(x0===null)return;var dx=e.changedTouches[0].clientX-x0;x0=null;if(Math.abs(dx)>50)ir(dx<0?1:-1)});
    var ant=rkBtn("ter","‹",{"aria-label":"Anterior",disabled:i<=0?"disabled":null}),prox=rkBtn("ter","›",{"aria-label":"Próxima",disabled:i<0||i>=lista.length-1?"disabled":null});ant.onclick=function(){ir(-1)};prox.onclick=function(){ir(1)};
    var c=h("div",{class:"stack mm-ver"},h("div",{class:"mm-palco-nav"},ant,palco,prox));
    if(m.excluido_em){var rs=rkBtn("pri","Restaurar");rs.onclick=function(){mmLixeira1(m,false)};c.appendChild(rkAlerta("aviso","Na lixeira","Some de vez 30 dias depois de excluída.",rs));return c}
    var fav=rkBtn("sec",m.favorito?"♥ Favorito":"♡ Favoritar",{"aria-pressed":m.favorito?"true":"false"});fav.onclick=function(){mmGravar(SB.from("mem_midias").update({favorito:!m.favorito}).eq("arquivo_id",m.id),"Não consegui favoritar.")};
    var bx=rkBtn("sec","Baixar original");bx.onclick=function(){RACarquivos.invocar({operacao:"urls_leitura",ids:[m.id],variante:"baixar"}).then(function(r){if(r&&r.ok&&r.urls[m.id])location.href=r.urls[m.id]})};
    var ex=rkBtn("perigo","Excluir");ex.onclick=function(){if(confirm("Mandar para a lixeira? Dá para restaurar por 30 dias."))mmLixeira1(m,true)};
    c.appendChild(h("div",{class:"mm-acoes"},fav,bx,ex));
    var tituloMem=h("input",{class:"rac-campo-entrada",id:"mm-v-titulo",maxlength:"160",value:m.titulo||"",placeholder:"Título da memória"});tituloMem.onchange=function(){mmGravar(SB.from("mem_midias").update({titulo:tituloMem.value.trim().slice(0,160)}).eq("arquivo_id",m.id),"Não consegui salvar o título.")};
    var descricaoMem=h("textarea",{class:"rac-campo-entrada",id:"mm-v-descricao",rows:"3",maxlength:"4000"});descricaoMem.value=m.descricao||"";descricaoMem.onchange=function(){mmGravar(SB.from("mem_midias").update({descricao:descricaoMem.value.slice(0,4000)}).eq("arquivo_id",m.id),"Não consegui salvar a descrição.")};
    var leg=h("input",{class:"rac-campo-entrada",id:"mm-v-leg",value:m.legenda,placeholder:"Escreva uma legenda"});leg.onchange=function(){mmGravar(SB.from("mem_midias").update({legenda:leg.value.slice(0,2000)}).eq("arquivo_id",m.id),"Não consegui salvar a legenda.")};
    var pes=m.pessoas.slice(),chips=pesSeletor(pes,{lista:mmListaPessoas(),id:"mm-v-pes",ui:MMS.verPesUi&&MMS.verPesUi.de===m.id?MMS.verPesUi:(MMS.verPesUi={de:m.id}),mudou:function(){mmGravarPessoas(m,pes.slice())}});
    var momSel=h("select",{class:"rac-campo-entrada",id:"mm-v-mom"},h("option",{value:"",text:"Sem momento"}),d.momentos.map(function(x){return h("option",{value:x.id,text:x.titulo})}));momSel.value=m.momento_id||"";
    momSel.onchange=function(){mmGravar(SB.from("mem_midias").update({momento_id:momSel.value||null}).eq("arquivo_id",m.id),"Não consegui mudar o momento.")};
    var alb=h("select",{class:"rac-campo-entrada",id:"mm-v-alb"},h("option",{value:"",text:"Adicionar a um álbum…"}),d.albuns.filter(function(a){return !a.itens.some(function(i){return i.arquivo_id===m.id})}).map(function(a){return h("option",{value:a.id,text:a.nome})}));
    alb.onchange=function(){if(alb.value)mmGravar(SB.from("mem_album_itens").insert({album_id:alb.value,arquivo_id:m.id,espaco_id:MMS.esp}),"Não consegui pôr no álbum.")};
    var capa=mo?rkBtn("ter","Usar como capa do momento"):null;if(capa)capa.onclick=function(){mmGravar(SB.from("mem_momentos").update({capa_arquivo_id:m.id}).eq("id",mo.id),"Não consegui mudar a capa.")};
    c.appendChild(rkCard(null,h("div",{class:"stack mm-ver-info"},
      h("p",{class:"rac-t-sec",text:(m.capturado_em?"Captura original: "+mmDataTxt(m.capturado_em)+" · "+String(m.capturado_em).slice(11,16):"Captura original: sem data")+(m.origem_data==="exif"?" · EXIF":" · arquivo")}),
      mmLocal(m),
      h("p",{class:"rac-t-sec",text:"Data efetiva da memória: "+(NUCLEO.memDataItem(m,mo)?mmDataTxt(NUCLEO.memDataItem(m,mo)):"Sem data")+(m.memoria_em?" · definida nesta memória":mo&&mo.data?" · herdada do momento":" · captura original")}),
      mo?h("p",{class:"rac-t-sec"},"Momento: ",h("a",{class:"mm-link",href:"#memorias/momento/"+mo.id,text:mo.titulo})):null,m.albuns.length?h("p",{class:"rac-t-sec",text:"Álbuns: "+m.albuns.join(", ")}):null,
      h("div",{class:"rac-campo"},h("label",{class:"rac-campo-rotulo","for":"mm-v-titulo",text:"Título da memória"}),tituloMem),
      h("div",{class:"rac-campo"},h("label",{class:"rac-campo-rotulo","for":"mm-v-descricao",text:"Descrição"}),descricaoMem),
      h("div",{class:"rac-campo"},h("label",{class:"rac-campo-rotulo","for":"mm-v-leg",text:"Legenda"}),leg),h("div",{class:"rac-campo"},h("span",{class:"rac-campo-rotulo",text:"Quem aparece"}),chips),
      h("div",{class:"rac-campo"},h("label",{class:"rac-campo-rotulo","for":"mm-v-mom",text:"Momento"}),momSel),alb,mmCorrigirData(m),capa)));
    return c}
  function mmCorrigirData(m){var i=h("input",{type:"datetime-local",class:"rac-campo-entrada",id:"mm-v-data",value:m.memoria_em?String(m.memoria_em).slice(0,16):""});
    i.onchange=function(){Promise.resolve().then(function(){return SB.rpc("arq_corrigir_data",{p_id:m.id,p_data:i.value?i.value+":00":null})}).then(sbOk).then(function(){MMS.d=null;mmCarregar()},function(){MMS.msg={tipo:"erro",titulo:"Não consegui corrigir a data da memória."};mmDesenhar()})};
    return h("div",{class:"rac-campo"},h("label",{class:"rac-campo-rotulo","for":"mm-v-data",text:"Data da memória (opcional)"}),i,h("span",{class:"rac-t-legenda",text:"Em branco: usa a data do momento, quando houver; caso contrário, a captura original."}))}
  function mmLixeira1(m,sim){Promise.resolve().then(function(){return SB.rpc("arq_lixeira",{p_id:m.id,p_sim:sim})}).then(sbOk).then(function(){MMS.msg={tipo:"ok",titulo:sim?"Foi para a lixeira":"Restaurada"};MMS.d=null;mmCarregar();if(sim)history.back()},
    function(e){MMS.msg={tipo:"erro",titulo:"Não consegui "+(sim?"excluir":"restaurar")+".",texto:semRede(e)?"Sem conexão.":""};mmDesenhar()})}
  /* ---------- Álbuns ---------- */
  function mmAlbuns(){var d=MMS.d,c=h("div",{class:"stack"}),novo=rkBtn("sec","＋ Novo álbum");
    novo.onclick=function(){var n=prompt("Nome do álbum (ex.: Primeiro ano da Olivia)");if(n&&n.trim())mmGravar(SB.from("mem_albuns").insert({espaco_id:MMS.esp,nome:n.trim().slice(0,80),ordem:d.albuns.length}),"Não consegui criar o álbum.")};
    c.appendChild(h("div",{class:"mm-acoes"},novo));
    if(!d.albuns.length){c.appendChild(rkEstado("vazio","Nenhum álbum ainda. Sugestões: Olivia, Viagens, Família, Aniversários."));return c}
    var ids={};d.midias.forEach(function(m){ids[m.id]=m});
    c.appendChild(h("div",{class:"mm-albuns"},d.albuns.map(function(a){var vivos=a.itens.filter(function(i){return ids[i.arquivo_id]}),capa=ids[a.capa_arquivo_id]||(vivos[0]&&ids[vivos[0].arquivo_id]);
      return h("a",{class:"mm-album",href:"#memorias/album/"+a.id},h("span",{class:"mm-album-capa"},capa?mmImg(capa,"mini"):h("span",{class:"mm-mosaico-vazio","aria-hidden":"true",text:"✦"})),
        h("b",{class:"rac-t-cartao",text:a.nome}),h("span",{class:"rac-t-legenda",text:vivos.length+(vivos.length===1?" item":" itens")}))})));return c}
  function mmAlbum(){var d=MMS.d,a=d.AL[MMS.id],c=h("div",{class:"stack"});if(!a)return rkEstado("vazio","Este álbum não existe mais.",rkLink("sec","Ver os álbuns","#memorias/albuns"));
    var ids={};d.midias.forEach(function(m){ids[m.id]=m});var asc=!!MMS.ordemAlbum[a.id];
    var ms=a.itens.map(function(i){return ids[i.arquivo_id]}).filter(Boolean).sort(function(x,y){var p=NUCLEO.memDataItem(x,d.M[x.momento_id])||"",q=NUCLEO.memDataItem(y,d.M[y.momento_id])||"";return asc?(p<q?-1:1):(p<q?1:-1)});
    var ren=rkBtn("sec","Renomear"),ord=rkBtn("sec",asc?"Mais recentes primeiro":"Mais antigas primeiro"),add=rkBtn("sec","＋ Fotos"),ex=rkBtn("perigo","Excluir álbum");
    ren.onclick=function(){var n=prompt("Nome do álbum",a.nome);var ds=n!==null?prompt("Descrição (opcional)",a.descricao||""):null;if(n&&n.trim())mmGravar(SB.from("mem_albuns").update({nome:n.trim().slice(0,80),descricao:(ds||"").slice(0,1000)}).eq("id",a.id),"Não consegui renomear.")};
    ord.onclick=function(){MMS.ordemAlbum[a.id]=!asc;mmDesenhar()};
    add.onclick=function(){MMS.escolher={album:a.id,sel:{}};mmDesenhar()};
    ex.onclick=function(){if(confirm("Excluir o álbum “"+a.nome+"”? As fotos continuam nas Memórias."))mmGravar(SB.from("mem_albuns").delete().eq("id",a.id),"Não consegui excluir.",function(){mmIr("albuns")})};
    c.appendChild(h("div",null,h("h3",{class:"rac-t-secao",text:a.nome}),a.descricao?h("p",{class:"rac-t-sec",text:a.descricao}):null));
    c.appendChild(h("div",{class:"mm-acoes"},add,ord,ren,ex));
    if(MMS.escolher&&MMS.escolher.album===a.id)c.appendChild(mmEscolher(a));
    if(!ms.length)c.appendChild(rkEstado("vazio","Álbum vazio. Toque em “＋ Fotos” para escolher."));
    else{var g=h("div",{class:"mm-grade"});ms.forEach(function(m){var t=mmThumb(m,ms),tira=h("button",{type:"button",class:"mm-tirar","aria-label":"Tirar do álbum",text:"×"});
      tira.onclick=function(){mmGravar(SB.from("mem_album_itens").delete().eq("album_id",a.id).eq("arquivo_id",m.id),"Não consegui tirar do álbum.")};
      var capa=h("button",{type:"button",class:"mm-tirar mm-tirar--capa","aria-label":"Usar como capa",text:"★"});capa.onclick=function(){mmGravar(SB.from("mem_albuns").update({capa_arquivo_id:m.id}).eq("id",a.id),"Não consegui mudar a capa.")};
      g.appendChild(h("div",{class:"mm-cel"},t,MMS.selec?null:tira,MMS.selec?null:capa))});c.appendChild(g)}
    return c}
  function mmEscolher(a){var d=MMS.d,e=MMS.escolher,ja={};a.itens.forEach(function(i){ja[i.arquivo_id]=1});var livres=d.midias.filter(function(m){return !ja[m.id]});
    var g=h("div",{class:"mm-grade"});livres.forEach(function(m){var b=h("button",{type:"button",class:"mm-thumb"+(e.sel[m.id]?" mm-thumb--sel":""),"aria-pressed":e.sel[m.id]?"true":"false","aria-label":"Escolher"},mmImg(m,"mini"));
      b.onclick=function(){if(e.sel[m.id])delete e.sel[m.id];else e.sel[m.id]=1;b.classList.toggle("mm-thumb--sel");b.setAttribute("aria-pressed",e.sel[m.id]?"true":"false");ok.textContent="Adicionar "+Object.keys(e.sel).length};g.appendChild(b)});
    var ok=rkBtn("pri","Adicionar 0"),cn=rkBtn("ter","Cancelar");cn.onclick=function(){MMS.escolher=null;mmDesenhar()};
    ok.onclick=function(){var l=Object.keys(e.sel);if(!l.length)return;MMS.escolher=null;mmGravar(SB.from("mem_album_itens").insert(l.map(function(id,i){return {album_id:a.id,arquivo_id:id,espaco_id:MMS.esp,ordem:a.itens.length+i}})),"Não consegui pôr no álbum.")};
    return rkCard("Escolher fotos e vídeos",h("div",{class:"stack"},livres.length?g:rkEstado("vazio","Tudo já está neste álbum."),h("div",{class:"mm-acoes"},ok,cn)))}
  /* ---------- Mapa (momentos marcados e fotos com local) ---------- */
  function mmMapa(){var d=MMS.d,c=h("div",{class:"stack"}),anos={},ano=MMS.anoMapa||"";
    var marcados=d.momentos.filter(function(m){return m.mostrar_no_mapa&&m.lugar_id&&d.L[m.lugar_id]});
    marcados.forEach(function(m){if(m.data)anos[m.data.slice(0,4)]=1});
    mmPontos();var P=MMS.pontos,idx={};d.midias.forEach(function(m){idx[m.id]=m});
    var anoFoto=function(m){return (NUCLEO.memDataItem(m,d.M[m.momento_id])||"").slice(0,4)},fotos=(P?P.pontos:[]).filter(function(x){return idx[x.id]});fotos.forEach(function(x){var a=anoFoto(idx[x.id]);if(a)anos[a]=1});
    if(P&&P.casa===false&&P.ocultas)c.appendChild(rkAlerta("info","Falta dizer onde é a sua casa",P.ocultas+(P.ocultas===1?" foto tem":" fotos têm")+" o local guardado, mas nenhuma aparece no mapa até você marcar a casa (o que é de lá nunca aparece). Abra uma foto tirada em casa e toque em “Esta foto é na minha casa”, ou marque no Mapa.",rkLink("sec","Marcar no Mapa","#mapa/lugares")));
    var sel=h("select",{class:"rac-campo-entrada","aria-label":"Período"},h("option",{value:"",text:"Todos os anos"}),Object.keys(anos).sort().reverse().map(function(a){return h("option",{value:a,text:a})}));sel.value=ano;
    sel.onchange=function(){MMS.anoMapa=sel.value;mmDesenhar()};c.appendChild(sel);
    var lista=marcados.filter(function(m){return !ano||(m.data||"").slice(0,4)===ano});
    fotos=fotos.filter(function(x){return !ano||anoFoto(idx[x.id])===ano});
    if(!P&&!lista.length){c.appendChild(rkEstado("carregando","Lendo os locais das fotos…"));return c}
    if(!lista.length&&!fotos.length){c.appendChild(rkEstado("vazio","Nada no mapa ainda. Entram as fotos com local (fora de casa e do trabalho) e os momentos com lugar marcados com “Mostrar no mapa”."));return c}
    var div=h("div",{class:"mm-mapa",role:"region","aria-label":"Mapa das memórias"});c.appendChild(div);
    var porLugar={};lista.forEach(function(m){(porLugar[m.lugar_id]=porLugar[m.lugar_id]||[]).push(m)});
    setTimeout(function(){carregarLeaflet().then(function(){var L=window.L,mp=L.map(div,{scrollWheelZoom:false}),b=[];
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:18,attribution:"© OpenStreetMap"}).addTo(mp);
      Object.keys(porLugar).forEach(function(id){var l=d.L[id],ms=porLugar[id];b.push([l.lat,l.lon]);
        var pop=h("div",null,h("b",{text:l.nome}),h("br"),ms.map(function(m){return h("div",null,h("a",{href:"#memorias/momento/"+m.id,text:m.titulo}))}));
        L.marker([l.lat,l.lon],{title:l.nome+" ("+ms.length+")"}).addTo(mp).bindPopup(pop)});
      /* fotos: um círculo por lugar (cerca de 100 m), com o número de fotos; tocar abre a grade */
      var gs={};fotos.forEach(function(x){var k=Number(x.lat).toFixed(3)+","+Number(x.lon).toFixed(3);(gs[k]=gs[k]||[]).push(x)});
      Object.keys(gs).forEach(function(k){var g=gs[k],pt=[Number(g[0].lat),Number(g[0].lon)],ms=g.map(function(x){return idx[x.id]});b.push(pt);
        var pop=h("div",{class:"mm-mapa-fotos"},h("b",{text:g.length+(g.length===1?" foto":" fotos")}),h("div",{class:"mm-grade"},ms.slice(0,6).map(function(m){return mmThumb(m,ms)})));
        L.circleMarker(pt,{radius:Math.min(16,8+g.length),weight:2,color:"#fff",fillColor:"#0b6bcb",fillOpacity:.9}).addTo(mp).bindPopup(pop,{minWidth:200})});
      if(b.length===1)mp.setView(b[0],11);else mp.fitBounds(L.latLngBounds(b),{padding:[30,30]})},function(){div.appendChild(rkEstado("erro","Não consegui carregar o mapa."))})},0);
    var grupos={};lista.forEach(function(m){var k=[m.pais||"Sem país",m.estado||"",m.cidade||d.L[m.lugar_id].nome].join(" · ");(grupos[k]=grupos[k]||[]).push(m)});
    if(!lista.length)return c;
    c.appendChild(rkLista(Object.keys(grupos).sort().map(function(k){return {titulo:k,sub:grupos[k].map(function(m){return m.titulo}).join(", "),href:"#memorias/momento/"+grupos[k][0].id}})));return c}
  /* ---------- Crescimento da Olivia ---------- */
  function mmOlivia(){var d=MMS.d,c=h("div",{class:"stack"});
    if(!MMS.nasc){c.appendChild(rkEstado("vazio","Adicione o registro “Nascimento” da Olivia (em Olivia) para organizar as fotos pela idade.",rkLink("sec","Abrir Olivia","#olivia")));return c}
    var g=NUCLEO.memOlivia(d.midias,d.momentos,MMS.nasc);
    if(!g.length){c.appendChild(rkEstado("vazio","Marque “Olivia aparece” ao adicionar fotos para ver o crescimento dela aqui."));return c}
    var marcos={0:"Primeiro mês",6:"6 meses",12:"1 ano",24:"2 anos",36:"3 anos"};
    if(MMS.cmp.length===2){var ga=g.filter(function(x){return x.meses===MMS.cmp[0]})[0],gb=g.filter(function(x){return x.meses===MMS.cmp[1]})[0];
      if(ga&&gb){var lp=rkBtn("ter","Fechar comparação");lp.onclick=function(){MMS.cmp=[];mmDesenhar()};
        c.appendChild(rkCard("Comparar",h("div",{class:"stack"},h("div",{class:"mm-comparar"},[ga,gb].map(function(x){return h("figure",{class:"mm-comp"},mmImg(x.midias[0],"leve","mm-comp-img",x.rotulo),h("figcaption",{class:"rac-t-cartao",text:x.rotulo}))})),lp)))}}
    else c.appendChild(h("p",{class:"rac-t-sec",text:"Toque em “Comparar” em dois meses para ver lado a lado."}));
    g.forEach(function(x){var cmpB=rkBtn("ter",MMS.cmp.indexOf(x.meses)>=0?"✓ Comparar":"Comparar",{"aria-pressed":MMS.cmp.indexOf(x.meses)>=0?"true":"false"});
      cmpB.onclick=function(){var i=MMS.cmp.indexOf(x.meses);if(i>=0)MMS.cmp.splice(i,1);else{MMS.cmp.push(x.meses);if(MMS.cmp.length>2)MMS.cmp.shift()}MMS.cmp.sort(function(a,b){return a-b});mmDesenhar()};
      c.appendChild(h("section",{class:"mm-mes","aria-label":x.rotulo},h("div",{class:"mm-mes-cab"},h("h3",{class:"mm-mes-tit",text:x.rotulo}),marcos[x.meses]?rkSelo("info",marcos[x.meses]):null,cmpB),h("div",{class:"mm-faixa"},x.midias.map(function(m){return mmThumb(m,x.midias)}))))});
    return c}
  /* ---------- Busca e Favoritos ---------- */
  function mmBusca(){var d=MMS.d,f=MMS.busca,c=h("div",{class:"stack"});
    var tx=h("input",{type:"search",class:"rac-campo-entrada",id:"mm-b-txt",value:f.texto,placeholder:"Título, legenda, lugar, cidade, álbum…",enterkeyhint:"search"}),de=h("input",{type:"date",class:"rac-campo-entrada",id:"mm-b-de",value:f.de}),ate=h("input",{type:"date",class:"rac-campo-entrada",id:"mm-b-ate",value:f.ate});
    var pe=h("select",{class:"rac-campo-entrada",id:"mm-b-pes"},h("option",{value:"",text:"Qualquer pessoa"}),mmListaPessoas().map(function(p){return h("option",{value:p.nome,text:p.nome})}));pe.value=f.pessoa;if(pe.selectedIndex<0)pe.value="";
    var fv=h("input",{type:"checkbox",id:"mm-b-fav"});fv.checked=f.favoritos;
    var res=h("div",{class:"stack"}),rodar=function(){f.texto=tx.value;f.de=de.value;f.ate=ate.value;f.pessoa=pe.value;f.favoritos=fv.checked;res.innerHTML="";
      var r=NUCLEO.memBuscar({momentos:d.momentos,midias:d.midias},f);
      if(!r.momentos.length&&!r.midias.length){res.appendChild(rkEstado("vazio","Nada encontrado. Tente outra palavra ou outro período."));return}
      if(r.momentos.length)res.appendChild(rkSecao(null,r.momentos.length+(r.momentos.length===1?" momento":" momentos"),h("div",{class:"stack"},r.momentos.map(function(mo){return mmCartaoMomento(mo,d.midias.filter(function(m){return m.momento_id===mo.id}))}))));
      if(r.midias.length)res.appendChild(rkSecao(null,r.midias.length+(r.midias.length===1?" foto ou vídeo":" fotos e vídeos"),mmGrade(r.midias)))};
    tx.oninput=rodar;de.onchange=rodar;ate.onchange=rodar;pe.onchange=rodar;fv.onchange=rodar;
    c.appendChild(rkCard(null,h("div",{class:"stack"},h("label",{class:"rac-campo-rotulo","for":"mm-b-txt",text:"Buscar"}),tx,h("div",{class:"mm-duas"},h("div",{class:"rac-campo"},h("label",{class:"rac-campo-rotulo","for":"mm-b-de",text:"De"}),de),h("div",{class:"rac-campo"},h("label",{class:"rac-campo-rotulo","for":"mm-b-ate",text:"Até"}),ate)),
      h("div",{class:"mm-duas"},h("div",{class:"rac-campo"},h("label",{class:"rac-campo-rotulo","for":"mm-b-pes",text:"Pessoa"}),pe),h("label",{class:"mm-check","for":"mm-b-fav"},fv,h("span",{text:"Só favoritos"}))))));
    c.appendChild(res);rodar();return c}
  function mmFavoritos(){var d=MMS.d,c=h("div",{class:"stack"}),mos=d.momentos.filter(function(m){return m.favorito}),ms=d.midias.filter(function(m){return m.favorito});
    if(!mos.length&&!ms.length){c.appendChild(rkEstado("vazio","Nenhum favorito ainda. Toque em ♡ numa foto ou num momento."));return c}
    mos.forEach(function(mo){c.appendChild(mmCartaoMomento(mo,d.midias.filter(function(m){return m.momento_id===mo.id})))});if(ms.length)c.appendChild(mmGrade(ms));return c}
  /* ---------- Lixeira ---------- */
  function mmLixeira(){var d=MMS.d,c=h("div",{class:"stack"});c.appendChild(h("p",{class:"rac-t-sec",text:"O que você ou a Fernanda excluíram fica aqui por 30 dias e depois some de vez."}));
    if(!d.lixo.length){c.appendChild(rkEstado("vazio","A lixeira está vazia."));return c}
    d.lixo.forEach(function(m){var rs=rkBtn("sec","Restaurar"),ap=rkBtn("perigo","Excluir de vez");rs.onclick=function(){mmLixeira1(m,false)};
      ap.onclick=function(){if(!confirm("Excluir de vez? Não dá para desfazer."))return;ap.disabled=true;RACarquivos.invocar({operacao:"excluir_definitivo",id:m.id}).then(function(r){MMS.msg=r&&r.ok?{tipo:"ok",titulo:"Excluída de vez"}:{tipo:"erro",titulo:"Não consegui excluir agora.",texto:"Tente de novo mais tarde."};MMS.d=null;mmCarregar()})};
      c.appendChild(h("div",{class:"mm-lixo"},h("span",{class:"mm-lixo-img"},mmImg(m,"mini")),h("span",{class:"mm-lixo-txt"},h("b",{class:"rac-t-cartao",text:m.video?"Vídeo":"Foto"}),h("span",{class:"rac-t-legenda",text:"Excluída em "+mmDataTxt(m.excluido_em)})),h("span",{class:"mm-acoes"},rs,ap)))});return c}
  /* ---------- Adicionar ---------- */
  function mmAdicionar(){var d=MMS.d,c=h("div",{class:"stack"}),pes=MMS.addPessoas||(MMS.addPessoas=[]);
    var inp=h("input",{type:"file",accept:"image/*,video/*",multiple:"",id:"mm-a-arq",class:"mm-oculto"}),escolha=rkBtn("pri","Escolher fotos e vídeos");escolha.onclick=function(){inp.click()};
    var tit=h("input",{class:"rac-campo-entrada",id:"mm-a-tit",type:"text",maxlength:"160",placeholder:"Ex.: Primeiro passeio da Olivia"});
    var dataMem=h("input",{class:"rac-campo-entrada",id:"mm-a-data",type:"date",value:""});
    var desc=h("textarea",{class:"rac-campo-entrada",id:"mm-a-desc",rows:"3",maxlength:"4000",placeholder:"Conte um pouco sobre esta memória…"});
    var mom=h("select",{class:"rac-campo-entrada",id:"mm-a-mom"},h("option",{value:"",text:"Sem momento (só na linha do tempo)"}),d.momentos.map(function(x){return h("option",{value:x.id,text:x.titulo+(x.data?" · "+mmDataTxt(x.data):"")})}),h("option",{value:"novo",text:"＋ Criar um momento novo…"}));
    mom.value=MMS.addMomento||"";mom.onchange=function(){if(mom.value==="novo"){MMS.voltarAdicionar=true;mmIr("momento/novo");return}MMS.addMomento=mom.value};
    var chips=pesSeletor(pes,{lista:mmListaPessoas(),id:"mm-a-pes",ui:MMS.addPesUi||(MMS.addPesUi={}),nome:function(p){return p==="Olivia"?"Olivia aparece":p},mudou:function(){if(MMS.rasc)MMS.rasc.salvar()}});
    var lista=h("div",{class:"stack mm-envios"});
    /* a lista é procurada na página a cada atualização (a tela pode ter sido redesenhada no meio do envio) */
    var desenharEnvios=function(){var el=MMS.raiz&&MMS.raiz.querySelector(".mm-envios")||lista;el.innerHTML="";lista=el;if(MMS.envios.some(function(e){return e.fase!=="pronto"&&e.fase!=="erro"}))lista.appendChild(h("p",{class:"rac-t-sec",role:"status",text:RK_ENVIO}));MMS.envios.forEach(function(e){var pct=Math.round((e.fracao||0)*100);
      lista.appendChild(h("div",{class:"mm-envio"},h("span",{class:"mm-envio-nome",text:e.nome}),h("span",{class:"rac-t-legenda",text:{fila:"Na fila",preparando:"Preparando…",conferindo:"Conferindo… "+pct+"%",enviando:"Enviando "+pct+"%",concluindo:"Concluindo…",pronto:e.metadadosErro?"Enviado; falha ao salvar os dados":e.existente?"Já estava guardada":"✓ Pronto",erro:"✗ "+(e.erro==="rede"?"Sem conexão: fica pausado para continuar":e.erro==="tipo_nao_aceito"?"Só fotos e vídeos":"Não deu certo")}[e.fase]||""}),
        h("div",{class:"mm-barra",role:"progressbar","aria-valuemin":"0","aria-valuemax":"100","aria-valuenow":String(e.fase==="pronto"?100:pct),"aria-label":"Progresso de "+e.nome},h("i",{style:"width:"+(e.fase==="pronto"?100:pct)+"%"}))))})};
    inp.onchange=function(){var fs=[].slice.call(inp.files||[]);inp.value="";if(!fs.length)return;
      var extra={espaco_id:MMS.esp,pessoas:pes.slice(),momento_id:MMS.addMomento||null,titulo:tit.value.trim().slice(0,160),descricao:desc.value.slice(0,4000),memoria_em:dataMem.value?dataMem.value+"T12:00:00":null};
      fs.forEach(function(f){MMS.envios.push({nome:f.name||"arquivo",fase:"fila",fracao:0,f:f,extra:extra})});desenharEnvios();
      if(MMS.enviando)return;MMS.enviando=true;var fimT=atuTarefa("o envio das fotos");   /* um só laço de envio: arquivos escolhidos no meio entram na mesma fila */
      var proximo=function(){var e=MMS.envios.filter(function(x){return x.fase==="fila"})[0];if(!e){MMS.enviando=false;fimT();var ok=MMS.envios.filter(function(x){return x.fase==="pronto"}).length,meta=MMS.envios.filter(function(x){return x.metadadosErro}).length;if(ok===MMS.envios.length&&MMS.rasc)MMS.rasc.limpar();MMS.addPessoas.length=0;MMS.addPesUi=null;   /* tudo enviado: o rascunho do título e da descrição sai (RAC Mobile · Lote 4) */
        MMS.msg={tipo:ok===MMS.envios.length&&!meta?"ok":"aviso",titulo:meta?ok+" arquivos enviados; "+meta+" com falha ao salvar metadados":ok+" de "+MMS.envios.length+" adicionados"};MMS.envios=[];MMS.d=null;MMS.carregando=false;mmCarregar();if(location.hash==="#memorias/adicionar")mmIr(MMS.addMomento?"momento/"+MMS.addMomento:"");return}
        RACarquivos.enviar(e.f,e.extra,function(p){e.fase=p.fase;e.fracao=p.fracao;if(MMS.sub==="adicionar")desenharEnvios()}).then(function(r){e.f=null;if(r.ok){e.fase="pronto";e.existente=r.existente}else{e.fase="erro";e.erro=r.erro}
          desenharEnvios();return r.ok?mmAplicarEscolhas(r.id,e.extra).then(null,function(){e.metadadosErro=true;desenharEnvios()}):null}).then(proximo,proximo)};
      proximo()};
    desenharEnvios();
    c.appendChild(rkCard(null,h("div",{class:"stack"},h("p",{class:"rac-t-sec",text:"O original é preservado. Título, data e descrição identificam a memória; se escolher um momento, a data dele será usada quando não houver uma data própria."}),
      h("div",{class:"rac-campo"},h("label",{class:"rac-campo-rotulo","for":"mm-a-tit",text:"Título da memória"}),tit),
      h("div",{class:"rac-campo"},h("label",{class:"rac-campo-rotulo","for":"mm-a-data",text:"Data da memória (opcional)"}),dataMem),
      h("div",{class:"rac-campo"},h("label",{class:"rac-campo-rotulo","for":"mm-a-desc",text:"Descrição"}),desc),
      h("div",{class:"rac-campo"},h("label",{class:"rac-campo-rotulo","for":"mm-a-mom",text:"Momento (opcional)"}),mom),h("div",{class:"rac-campo"},h("span",{class:"rac-campo-rotulo",text:"Quem aparece"}),chips),escolha,inp)));
    c.appendChild(lista);var pend=mmPendentes();if(pend)c.appendChild(pend);
    /* RAC Mobile · Lote 4: título, data, descrição, momento e quem aparece ficam neste aparelho antes de a galeria abrir e a cada digitação.
       A tela se redesenha ao trocar de aba ou voltar: o rascunho devolve o que já estava escrito (antes, o texto sumia) */
    if(typeof RACrascunho!=="undefined")MMS.rasc=RACrascunho.ligar("memorias:adicionar",{raiz:c,campos:{tit:tit,data:dataMem,desc:desc,mom:mom},abre:[escolha],
      extra:function(){return pes.length?{pessoas:pes.slice(),sujo:true}:null},
      aplicar:function(x){if(mom.value==="novo"||(mom.value&&!d.momentos.some(function(m){return m.id===mom.value})))mom.value=MMS.addMomento||"";else MMS.addMomento=mom.value;
        if(x&&x.pessoas&&!pes.length){x.pessoas.forEach(function(p){p=NUCLEO.memPessoaNome(p);(MMS.pesTrocas||[]).forEach(function(t){if(NUCLEO.memPessoaTem([t[0]],p))p=t[1]});if(p&&!NUCLEO.memPessoaTem(pes,p))pes.push(p)});if(pes.length)setTimeout(mmDesenhar,0)}},
      aviso:c});
    return c}
