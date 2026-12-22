/* Dia a Dia RAC — Mapa (Lote 6 do novo RAC; docs/planejamento/15, seção 6; N-22). A TELA #mapa e o desenho compartilhado com o widget mapa.percursos. Reúne no mapa o que os módulos JÁ têm, sem copiar nada:
   camada 1 PERCURSOS (garmin_rotas, treinos com GPS), camada 2 ESTABELECIMENTOS (compras e mercados, só com lugar CONFIRMADO), camada 3 LUGARES SALVOS (tabela lugares: criar, editar, marcar, trocar, remover),
   camada 4 VIAGENS (reservada no registro MP_CAMADAS; o módulo de viagens é do Lote 7: nada é inventado a partir de treinos ou compras). Toda leitura vem de js/prov-lugares.js (o mesmo provedor do widget).
   Só o dono. Marcar um lugar nunca altera compra, nota nem treino (só o vínculo mercados.lugar_id). Casa e trabalho aparecem como ÁREA (cerca de 1 km), nunca como ponto, e o endereço deles não vai a tooltip, popup nem URL.
   A geocodificação (CEP e endereço) só acontece ao tocar em "Buscar", com cache e o ritmo do Nominatim; o resultado é só uma SUGESTÃO (marcador verde): quem grava é o botão Salvar. Depende de js/prov-lugares.js, js/saude.js (Leaflet) e js/kit.js. */
  var MAPA={periodo:"90d",camadas:{percursos:true,estabelecimentos:true,lugares:true},area:"",dados:null,sel:null,form:null,ctl:null,seq:0,raiz:null,erro:null,msg:"",mais:{percursos:15},focoId:null,importando:false};
  var MP_CHAVE="rac-mapa-prefs:",MP_COR={estab:"#C2410C",lugar:"#1D4ED8",nova:"#15803D",area:"#6D28D9"},MP_ICO_TIPO={estabelecimento:"🛒",casa:"🏠",trabalho:"💼",viagem:"🧳",outro:"📍"},MP_RE_ID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
  /* as camadas (a quarta existe no registro, desligada, para a tela e o widget crescerem sem mudar de forma) */
  var MP_CAMADAS=[{id:"percursos",rotulo:"Percursos",ico:"🏃",pronta:true},{id:"estabelecimentos",rotulo:"Estabelecimentos",ico:"🛒",pronta:true},{id:"lugares",rotulo:"Lugares salvos",ico:"📍",pronta:true},{id:"viagens",rotulo:"Viagens",ico:"🧳",pronta:false,aviso:"As viagens chegam com o módulo de Projetos e viagens; hoje o Mapa não inventa viagens a partir de treinos ou compras."}];
  function mpPrefs(g){try{var k=MP_CHAVE+(EU&&EU.id);if(g){localStorage.setItem(k,JSON.stringify({periodo:MAPA.periodo,camadas:MAPA.camadas}));return}var p=JSON.parse(localStorage.getItem(k)||"{}");
    if(NUCLEO.LUG_PERIODOS.some(function(x){return x[0]===p.periodo}))MAPA.periodo=p.periodo;if(p.camadas&&typeof p.camadas==="object")["percursos","estabelecimentos","lugares"].forEach(function(c){if(typeof p.camadas[c]==="boolean")MAPA.camadas[c]=p.camadas[c]})}catch(e){}}
  function mpChip(texto,ligado,fn,desab,titulo){var b=h("button",{type:"button",class:"rac-chip","aria-pressed":ligado?"true":"false",text:texto});if(desab){b.disabled=true;if(titulo)b.title=titulo}else b.onclick=fn;return b}
  function mpLugarPorId(id){var r=null;((MAPA.dados&&MAPA.dados.lugares)||[]).forEach(function(l){if(l.id===id)r=l});return r}
  /* ---------- o desenho (usado pela tela e pelo widget): um só jeito de pôr percursos, estabelecimentos e lugares num mapa Leaflet ---------- */
  function mapaDesenhar(div,d,o){o=o||{};var cam=o.camadas||{percursos:true,estabelecimentos:true,lugares:true};
    return carregarLeaflet().then(function(){var L=window.L,m=L.map(div,{scrollWheelZoom:false,preferCanvas:true}),lim=null,linhas={},marc={},ctl={map:m,pick:null,pendente:null,linhas:linhas,marcadores:marc};
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:"© OpenStreetMap"}).addTo(m);
      function ext(b){if(b&&b.isValid&&b.isValid())lim=lim?lim.extend(b):L.latLngBounds(b.getSouthWest(),b.getNorthEast())}
      if(cam.percursos)(d.percursos||[]).forEach(function(p){var pl=L.polyline(p.pontos.map(function(q){return [q[0],q[1]]}),{color:saudeCorRota(p.tipo),weight:2,opacity:.38}).addTo(m);linhas[p.id]=pl;ext(pl.getBounds());
        pl.bindTooltip(p.rotulo+" · "+dataBR(p.data).slice(0,5)+(p.km!=null?" · "+String(p.km).replace(".",",")+" km":""),{sticky:true});if(o.onSelect)pl.on("click",function(){o.onSelect("percurso",p.id)})});
      var usados={};
      if(cam.estabelecimentos)(d.estabelecimentos||[]).forEach(function(e){usados[e.lugarId]=1;var k=L.circleMarker([e.lat,e.lon],{radius:9,color:"#fff",weight:2,fillColor:MP_COR.estab,fillOpacity:e.precisao==="exata"?.95:.55}).addTo(m);marc[e.lugarId]=k;ext(L.latLngBounds([e.lat,e.lon],[e.lat,e.lon]));
        k.bindTooltip(e.mercado+" · "+e.compras+(e.compras===1?" compra":" compras")+" · "+brl(e.total));if(o.onSelect)k.on("click",function(){o.onSelect("lugar",e.lugarId)})});
      if(cam.lugares)(d.lugares||[]).forEach(function(l){if(usados[l.id])return;var priv=NUCLEO.lugPrivado(l.tipo),c=priv?(l.borrada||NUCLEO.lugBorrar(l.lat,l.lon)):{lat:l.lat,lon:l.lon},k;
        if(!c||!NUCLEO.lugValida(c))return;
        /* casa e trabalho: só a ÁREA (célula de cerca de 1 km), nunca o ponto; o tooltip não traz endereço */
        if(priv){k=L.circle([c.lat,c.lon],{radius:550,color:MP_COR.area,weight:2,dashArray:"5",fillColor:MP_COR.area,fillOpacity:.14}).addTo(m);k.bindTooltip((MP_ICO_TIPO[l.tipo]||"")+" "+l.nome+" · só a área aproximada")}
        else{k=L.circleMarker([c.lat,c.lon],{radius:7,color:"#fff",weight:2,fillColor:MP_COR.lugar,fillOpacity:l.precisao==="exata"?.95:.55}).addTo(m);k.bindTooltip((MP_ICO_TIPO[l.tipo]||"")+" "+l.nome)}
        marc[l.id]=k;ext(priv?L.latLngBounds([c.lat-.005,c.lon-.005],[c.lat+.005,c.lon+.005]):L.latLngBounds([c.lat,c.lon],[c.lat,c.lon]));if(o.onSelect)k.on("click",function(){o.onSelect("lugar",l.id)})});
      function ajustar(){if(lim&&lim.isValid())m.fitBounds(lim,{padding:[24,24],maxZoom:16});else m.setView([-14.2,-51.9],4)}
      ajustar();
      m.on("click",function(e){if(ctl.pick)ctl.pick(Math.round(e.latlng.lat*1e5)/1e5,Math.round(e.latlng.lng*1e5)/1e5)});
      ctl.destacar=function(id){Object.keys(linhas).forEach(function(k){linhas[k].setStyle({weight:2,opacity:id?.18:.38})});var pl=linhas[id];if(pl){pl.setStyle({weight:5,opacity:1}).bringToFront();m.fitBounds(pl.getBounds(),{padding:[28,28],maxZoom:17})}else if(!id)Object.keys(linhas).forEach(function(k){linhas[k].setStyle({weight:2,opacity:.38})})};
      ctl.focar=function(lat,lon,z){m.setView([lat,lon],z||16)};
      ctl.focarLugar=function(id){var k=marc[id];if(!k)return;var c=k.getLatLng?k.getLatLng():k.getBounds().getCenter();m.setView(c,16);if(k.openTooltip)k.openTooltip()};
      ctl.setPendente=function(lat,lon){if(ctl.pendente){m.removeLayer(ctl.pendente);ctl.pendente=null}if(lat!=null&&lon!=null){ctl.pendente=L.circleMarker([lat,lon],{radius:10,color:"#fff",weight:2,fillColor:MP_COR.nova,fillOpacity:.95}).addTo(m);ctl.pendente.bindTooltip("Posição a confirmar");m.setView([lat,lon],Math.max(m.getZoom(),16))}};
      ctl.remover=function(){try{m.remove()}catch(e){}};
      setTimeout(function(){m.invalidateSize();ajustar()},250);setTimeout(function(){m.invalidateSize()},900);
      return ctl})}
  /* ---------- a tela ---------- */
  function renderMapa(p1,p2){var root=$("#mapa-view");root.innerHTML="";MAPA.raiz=root;
    if(!isOwner()){root.appendChild(h("div",{class:"panel"},h("p",{class:"empty",text:"O Mapa ainda não está liberado para esta conta."})));return}
    mpPrefs(false);MAPA.focoId=null;
    /* o contexto vem do endereço: #mapa/<camada>/<período> (a Saúde abre assim) ou #mapa/lugares/<id> */
    var cam=MP_CAMADAS.filter(function(c){return c.pronta&&c.id===p1})[0];
    if(cam){MAPA.camadas={percursos:false,estabelecimentos:false,lugares:false};MAPA.camadas[cam.id]=true;if(cam.id==="lugares"&&p2&&MP_RE_ID.test(p2))MAPA.focoId=p2;else if(NUCLEO.LUG_PERIODOS.some(function(x){return x[0]===p2}))MAPA.periodo=p2}
    MAPA.form=null;MAPA.sel=null;MAPA.msg="";MAPA.mais.percursos=15;MAPA.pedido=(typeof capTomar==="function"?capTomar("mapa"):null)==="lugar";   /* Central de Ações do +: "Novo lugar", aberto quando o mapa termina de ler */
    root.appendChild(h("div",{class:"mp"},h("div",{class:"rh-hero wk-hero wk-hero--pag"},h("div",null,h("h2",{text:"Mapa"}),h("p",{class:"rh-hero-data",text:"Onde aconteceram os treinos, as compras e os lugares que você guardou."})),h("div",{class:"wk-barra"},h("a",{class:"rac-btn rac-btn--sec",href:"#saude"},"🏃 Saúde"),h("a",{class:"rac-btn rac-btn--sec",href:"#mercado"},"🛒 Compras"))),
      h("div",{class:"mp-ctl"}),h("div",{class:"mp-aviso"}),h("div",{class:"mp-grade"},h("div",{class:"mp-mapa-col"}),h("div",{class:"mp-painel"}))));
    mpCarregar()}
  function mpControles(){var box=h("section",{class:"rac-card mp-controles","aria-label":"Período e camadas"});
    var per=h("div",{class:"mp-chips",role:"group","aria-label":"Período"});NUCLEO.LUG_PERIODOS.forEach(function(p){per.appendChild(mpChip(p[1],MAPA.periodo===p[0],function(){MAPA.periodo=p[0];mpPrefs(true);mpCarregar()}))});
    var cs=h("div",{class:"mp-chips",role:"group","aria-label":"Camadas do mapa"});
    MP_CAMADAS.forEach(function(c){cs.appendChild(mpChip(c.ico+" "+c.rotulo+(c.pronta?"":" (em breve)"),!!MAPA.camadas[c.id],function(){MAPA.camadas[c.id]=!MAPA.camadas[c.id];mpPrefs(true);mpCarregar()},!c.pronta,c.aviso))});
    box.appendChild(h("span",{class:"rac-t-rotulo",text:"Período"}));box.appendChild(per);box.appendChild(h("span",{class:"rac-t-rotulo",text:"Camadas"}));box.appendChild(cs);
    var areas=(MAPA.dados&&MAPA.dados.areas)||[];
    if(MAPA.camadas.estabelecimentos&&areas.length){var sel=h("select",{class:"rac-campo-entrada","aria-label":"Área de consumo dos estabelecimentos"});sel.appendChild(h("option",{value:"",text:"Todas as áreas de consumo"}));
      areas.forEach(function(a){sel.appendChild(h("option",{value:a.id,text:a.nome,selected:MAPA.area===a.id?"":null}))});sel.onchange=function(){MAPA.area=sel.value;mpCarregar()};
      box.appendChild(h("span",{class:"rac-t-rotulo",text:"Área de consumo"}));box.appendChild(sel)}
    return box}
  function mpCarregar(){var seq=++MAPA.seq,raiz=MAPA.raiz;if(!raiz)return;
    if(MAPA.ctl){MAPA.ctl.remover();MAPA.ctl=null}
    var ctlEl=raiz.querySelector(".mp-ctl");ctlEl.innerHTML="";ctlEl.appendChild(mpControles());
    raiz.querySelector(".mp-aviso").innerHTML="";raiz.querySelector(".mp-mapa-col").innerHTML="";raiz.querySelector(".mp-painel").innerHTML="";
    raiz.querySelector(".mp-mapa-col").appendChild(rkEstado("carregando","Lendo percursos, compras e lugares…"));
    var cam=MAPA.camadas;
    if(!cam.percursos&&!cam.estabelecimentos&&!cam.lugares){MAPA.dados={percursos:[],estabelecimentos:[],lugares:[],areas:[],mercados:[],falhas:[],semRota:0,semLugar:0,vazio:true};raiz.querySelector(".mp-mapa-col").innerHTML="";raiz.querySelector(".mp-mapa-col").appendChild(rkEstado("aviso","Ligue ao menos uma camada para ver o mapa."));return}
    /* os lugares sempre são lidos (a tela lista e edita); as demais camadas só se estiverem ligadas */
    mpdLer({periodo:MAPA.periodo,camadas:{percursos:cam.percursos,estabelecimentos:cam.estabelecimentos,lugares:true},area:MAPA.area,publico:false}).then(function(d){
      if(seq!==MAPA.seq)return;MAPA.dados=d;MAPA.erro=null;mpDesenhar();if(MAPA.pedido){MAPA.pedido=false;mpNovo({})}},function(e){if(seq!==MAPA.seq)return;logErro("mapa",e);MAPA.erro=e;mpDesenhar()})}
  function mpTentar(){var b=rkBtn("sec","Tentar de novo");b.onclick=function(){mpCarregar()};return b}
  function mpDesenhar(){var raiz=MAPA.raiz,d=MAPA.dados,col=raiz.querySelector(".mp-mapa-col"),av=raiz.querySelector(".mp-aviso");col.innerHTML="";av.innerHTML="";
    if(MAPA.erro||!d){col.appendChild(rkEstado("erro","Não consegui carregar o mapa ("+provMsgErro(MAPA.erro)+").",mpTentar()));return}
    var ctlEl=raiz.querySelector(".mp-ctl");ctlEl.innerHTML="";ctlEl.appendChild(mpControles());
    if(d.falhas&&d.falhas.length){var nomes={percursos:"Percursos",estabelecimentos:"Estabelecimentos",lugares:"Lugares"};av.appendChild(rkEstado("aviso","Resultado parcial: "+d.falhas.map(function(f){return (nomes[f.camada]||f.camada)+" ("+f.erro+")"}).join("; ")+". O que carregou está no mapa.",mpTentar()))}
    var res=NUCLEO.lugResumoCamadas({percursos:MAPA.camadas.percursos?d.percursos:[],estabelecimentos:MAPA.camadas.estabelecimentos?d.estabelecimentos:[],lugares:MAPA.camadas.lugares?d.lugares:[],semLugar:d.semLugar,semRota:d.semRota});
    var caixa=h("div",{class:"mp-mapa",role:"application","aria-label":"Mapa com percursos, estabelecimentos e lugares. A lista ao lado tem as mesmas informações."}),
      leg=h("ul",{class:"mp-legenda rac-t-legenda","aria-label":"Legenda"},
        h("li",null,h("i",{class:"mp-pt mp-pt--linha","aria-hidden":"true",style:"background:"+saudeCorRota("running")}),"Percurso ("+res.percursos+")"),h("li",null,h("i",{class:"mp-pt","aria-hidden":"true",style:"background:"+MP_COR.estab}),"Estabelecimento ("+res.estabelecimentos+")"),
        h("li",null,h("i",{class:"mp-pt","aria-hidden":"true",style:"background:"+MP_COR.lugar}),"Lugar salvo"),h("li",null,h("i",{class:"mp-pt mp-pt--area","aria-hidden":"true",style:"border-color:"+MP_COR.area}),"Casa ou trabalho: só a área"),h("li",null,h("i",{class:"mp-pt","aria-hidden":"true",style:"background:"+MP_COR.nova}),"Posição a confirmar")),
      status=h("p",{class:"rac-t-sec mp-status",role:"status",text:MAPA.msg||mpResumoTexto(res)});
    col.appendChild(rkCard(null,h("div",{class:"rac-pilha"},caixa,leg,status)));
    mpPainel();
    if(d.vazio&&!MAPA.erro){caixa.appendChild(h("div",{class:"mp-vazio"},rkEstado("aviso","Nada para mostrar neste período e nestas camadas ainda. Busque as rotas dos treinos na Saúde, marque onde ficam os mercados ou guarde um lugar.")))}
    mapaDesenhar(caixa,d,{camadas:MAPA.camadas,onSelect:mpSelecionar}).then(function(c){if(MAPA.raiz!==raiz||d!==MAPA.dados){c.remover();return}MAPA.ctl=c;
      if(MAPA.focoId){var l=mpLugarPorId(MAPA.focoId);if(l)setTimeout(function(){c.focarLugar(l.id)},300);MAPA.focoId=null}
      mpArmarPick()},function(e){logErro("mapa (desenho)",e);caixa.innerHTML="";caixa.appendChild(rkEstado("erro","O mapa não carregou ("+(e&&e.message||"sem conexão")+"). A lista ao lado continua disponível.",mpTentar()))})}
  function mpResumoTexto(r){var p=[];if(MAPA.camadas.percursos)p.push(r.percursos+(r.percursos===1?" percurso":" percursos")+(r.semRota?" ("+r.semRota+" treinos ainda sem rota buscada)":""));
    if(MAPA.camadas.estabelecimentos)p.push(r.estabelecimentos+(r.estabelecimentos===1?" estabelecimento":" estabelecimentos")+(r.semLugar?" ("+r.semLugar+" ainda sem posição)":""));if(MAPA.camadas.lugares)p.push(r.lugares+(r.lugares===1?" lugar salvo":" lugares salvos"));return p.join(" · ")}
  function mpResumoAtual(){var d=MAPA.dados;return mpResumoTexto(NUCLEO.lugResumoCamadas({percursos:MAPA.camadas.percursos?d.percursos:[],estabelecimentos:MAPA.camadas.estabelecimentos?d.estabelecimentos:[],lugares:MAPA.camadas.lugares?d.lugares:[],semLugar:d.semLugar,semRota:d.semRota}))}
  function mpMsg(t){MAPA.msg=t;var s=MAPA.raiz&&MAPA.raiz.querySelector(".mp-status");if(s)s.textContent=t}
  /* ---------- seleção ---------- */
  function mpSelecionar(tipo,id){MAPA.sel={tipo:tipo,id:id};
    if(tipo==="percurso"){var p=(MAPA.dados.percursos||[]).filter(function(x){return x.id===id})[0];if(MAPA.ctl)MAPA.ctl.destacar(id);if(p)mpMsg(p.rotulo+" · "+dataBR(p.data)+(p.km!=null?" · "+String(p.km).replace(".",",")+" km":"")+(p.local?" · "+p.local:""))}
    else if(MAPA.ctl)MAPA.ctl.focarLugar(id);
    mpPainel()}
  /* ---------- o painel: listas por camada e o formulário de lugar ---------- */
  function mpPainel(){var raiz=MAPA.raiz,d=MAPA.dados,pn=raiz&&raiz.querySelector(".mp-painel");if(!pn||!d)return;var rolagem=pn.scrollTop;pn.innerHTML="";
    if(MAPA.form)pn.appendChild(mpFormulario());
    var pend=mpdPendentesSaude(d.lugares);if(pend.length&&!MAPA.form)pn.appendChild(mpImportar(pend));
    if(MAPA.camadas.percursos)pn.appendChild(mpListaPercursos());
    if(MAPA.camadas.estabelecimentos)pn.appendChild(mpListaEstab());
    if(MAPA.camadas.lugares)pn.appendChild(mpListaLugares());
    pn.scrollTop=rolagem}
  function mpImportar(pend){var b=rkBtn("pri","Importar "+pend.length+(pend.length===1?" marcação":" marcações")),c=h("div",{class:"rac-pilha"},h("p",{class:"rac-t-sec",style:"margin:0",text:"Você marcou mercados no cartão Lugares da Saúde que ainda não estão aqui. Importar só acrescenta; a Saúde continua como está."}),b);
    b.onclick=function(){if(MAPA.importando)return;MAPA.importando=true;b.disabled=true;
      pend.reduce(function(p,x){return p.then(function(){return mpdImportarSaude(x,MAPA.dados.mercados)})},Promise.resolve()).then(function(){MAPA.importando=false;MAPA.msg="Marcações importadas.";mpCarregar()},function(e){MAPA.importando=false;b.disabled=false;mpMsg("Não consegui importar: "+e.message)})};
    return rkCard("Marcações da Saúde para importar",c)}
  function mpLinhaItem(o){var b=h("button",{type:"button",class:"mp-item","aria-pressed":o.ligado?"true":"false"},h("span",{class:"mp-item-corpo"},h("b",{class:"rac-t-cartao",text:o.titulo}),h("span",{class:"rac-t-sec",text:o.sub})));b.onclick=o.fn;return b}
  function mpListaPercursos(){var d=MAPA.dados,l=d.percursos,corpo=h("div",{class:"rac-pilha"});
    if(!l.length)corpo.appendChild(rkEstado("aviso",d.semRota?"Nenhum percurso neste período. "+d.semRota+" treinos ainda não têm rota buscada: use “Buscar rotas dos treinos” na Saúde.":"Nenhum treino com GPS neste período.",rkLink("sec","Abrir a Saúde","#saude")));
    else{var n=MAPA.mais.percursos,ul=h("div",{class:"mp-lista"});l.slice(0,n).forEach(function(p){ul.appendChild(mpLinhaItem({titulo:p.rotulo+" · "+dataBR(p.data).slice(0,5),sub:(p.km!=null?String(p.km).replace(".",",")+" km":"sem distância")+(p.local?" · "+p.local:""),ligado:MAPA.sel&&MAPA.sel.tipo==="percurso"&&MAPA.sel.id===p.id,fn:function(){mpSelecionar("percurso",p.id)}}))});corpo.appendChild(ul);
      if(l.length>n){var m=rkBtn("sec","Mostrar mais ("+(l.length-n)+")");m.onclick=function(){MAPA.mais.percursos+=15;mpPainel()};corpo.appendChild(m)}
      if(MAPA.sel&&MAPA.sel.tipo==="percurso"){var x=rkBtn("ter","Mostrar todos os percursos");x.onclick=function(){MAPA.sel=null;if(MAPA.ctl)MAPA.ctl.destacar(null);mpMsg(mpResumoAtual());mpPainel()};corpo.appendChild(x)}}
    return rkCard("Percursos",corpo,{origem:"Rotas dos treinos (Saúde). Só leitura: nada é alterado."})}
  function mpListaEstab(){var d=MAPA.dados,corpo=h("div",{class:"rac-pilha"});
    if(!d.estabelecimentos.length)corpo.appendChild(rkEstado("aviso","Nenhum estabelecimento com posição marcada nas compras deste período"+(MAPA.area?" e desta área":"")+"."));
    else{var ul=h("div",{class:"mp-lista"});d.estabelecimentos.forEach(function(e){var l=mpLugarPorId(e.lugarId);
      var linha=h("div",{class:"mp-est"},mpLinhaItem({titulo:e.mercado,sub:e.compras+(e.compras===1?" compra":" compras")+" · "+brl(e.total)+" · última em "+dataBR(e.ultima).slice(0,5)+" · "+NUCLEO.lugRotuloPrecisao(e.precisao),ligado:MAPA.sel&&MAPA.sel.id===e.lugarId,fn:function(){mpSelecionar("lugar",e.lugarId)}}),
        h("div",{class:"mp-acoes"},h("a",{class:"rac-btn rac-btn--sec",href:"#mercado/estabelecimento/"+encodeURIComponent(e.mercado)},"Abrir compras")));
      if(l){var bt=rkBtn("sec","Trocar posição"),bx=rkBtn("ter","Remover marcação");bt.onclick=function(){mpEditar(l)};bx.onclick=function(){mpRemover(l)};linha.lastChild.appendChild(bt);linha.lastChild.appendChild(bx)}ul.appendChild(linha)});corpo.appendChild(ul)}
    if(d.semLugar){var sem=(d.mercados||[]).filter(function(m){return (d.semLugarNomes||[]).indexOf(m.nome)>=0}),rec=h("div",{class:"mp-lista"});
      corpo.appendChild(h("p",{class:"rac-t-sec",style:"margin:0",text:d.semLugar+(d.semLugar===1?" estabelecimento com compras neste período ainda não tem posição. ":" estabelecimentos com compras neste período ainda não têm posição. ")+"Marcar um lugar não altera a compra nem a nota."}));
      sem.forEach(function(m){var b=rkBtn("sec","Marcar “"+m.nome.slice(0,40)+"”");b.onclick=function(){mpNovo({nome:m.nome,mercadoId:m.id})};rec.appendChild(b)});corpo.appendChild(rec)}
    return rkCard("Estabelecimentos",corpo,{origem:"Compras e mercados da Central de Compras. O mapa só lê; o vínculo com o lugar é a única coisa que ele grava."})}
  function mpListaLugares(){var d=MAPA.dados,corpo=h("div",{class:"rac-pilha"}),nv=rkBtn("pri","Novo lugar");nv.onclick=function(){mpNovo({})};
    if(!d.lugares.length)corpo.appendChild(rkEstado("aviso","Nenhum lugar salvo ainda. Guarde um lugar com o endereço ou tocando no mapa."));
    else{var ul=h("div",{class:"mp-lista"});d.lugares.forEach(function(l){var priv=NUCLEO.lugPrivado(l.tipo),
      sub=NUCLEO.LUG_TIPO_ROTULO[l.tipo]+" · "+(priv?"só a área aparece no mapa e nos widgets":NUCLEO.lugRotuloPrecisao(l.precisao))+" · "+NUCLEO.lugRotuloOrigem(l.origem),
      linha=h("div",{class:"mp-est"},mpLinhaItem({titulo:(MP_ICO_TIPO[l.tipo]||"")+" "+l.nome,sub:sub,ligado:MAPA.sel&&MAPA.sel.id===l.id,fn:function(){mpSelecionar("lugar",l.id)}}),h("div",{class:"mp-acoes"}));
      var be=rkBtn("sec","Editar"),br=rkBtn("ter","Remover");be.onclick=function(){mpEditar(l)};br.onclick=function(){mpRemover(l)};linha.lastChild.appendChild(be);linha.lastChild.appendChild(br);ul.appendChild(linha)});corpo.appendChild(ul)}
    corpo.appendChild(nv);
    return rkCard("Lugares salvos",corpo,{origem:"Seus lugares (tabela lugares). Exatos só para você; casa e trabalho nunca saem do mapa como ponto."})}
  /* ---------- criar, editar, marcar, trocar e remover ---------- */
  function mpNovo(o){MAPA.form={id:null,nome:o.nome||"",tipo:"estabelecimento",endereco:"",lat:null,lon:null,origem:"manual",precisao:"exata",mercadoId:o.mercadoId||null,busca:"",msg:"",salvando:false,refazer:false};
    mpMsg("Toque no mapa onde fica"+(o.nome?" “"+o.nome+"”":" o lugar")+", ou busque o CEP ou o endereço no formulário.");mpPainel();mpArmarPick()}
  function mpEditar(l){MAPA.form={id:l.id,nome:l.nome,tipo:l.tipo,endereco:l.endereco||"",lat:l.lat,lon:l.lon,origem:l.origem,precisao:l.precisao,mercadoId:null,busca:"",msg:"",salvando:false,refazer:false};
    mpMsg("Editando “"+l.nome+"”. Toque no mapa para trocar a posição.");mpPainel();mpArmarPick()}
  /* o clique no mapa só vale com o formulário aberto; a posição marcada à mão é exata e de origem "manual" */
  function mpArmarPick(){var c=MAPA.ctl;if(!c)return;
    if(!MAPA.form){c.pick=null;c.setPendente(null);return}
    c.pick=function(la,lo){var f=MAPA.form;if(!f)return;f.lat=la;f.lon=lo;f.origem="manual";f.precisao="exata";f.msg="";c.setPendente(la,lo);mpPainel()};
    if(MAPA.form.lat!=null&&!NUCLEO.lugPrivado(MAPA.form.tipo))c.setPendente(MAPA.form.lat,MAPA.form.lon)}
  function mpBuscarEndereco(refazer){var f=MAPA.form;if(!f)return;f.msg="Buscando…";mpPainel();
    mpdGeocodificar(f.busca,refazer).then(function(r){if(!MAPA.form||MAPA.form!==f)return;f.lat=r.lat;f.lon=r.lon;f.origem="geocodificado";f.precisao="aproximada";if(!f.endereco)f.endereco=String(f.busca).slice(0,240);f.refazer=false;
      f.msg="Achei"+(r.doCache?" (já estava guardado)":"")+": "+r.nome+". É só uma sugestão: confira no mapa, ajuste tocando nele e toque em Salvar.";if(MAPA.ctl)MAPA.ctl.setPendente(r.lat,r.lon);mpPainel()},
      function(e){if(MAPA.form!==f)return;f.msg=e.message;f.refazer=/Já procurei/.test(e.message);mpPainel()})}
  function mpFormulario(){var f=MAPA.form,c=h("div",{class:"rac-pilha mp-form"}),priv=NUCLEO.lugPrivado(f.tipo);
    var nome=h("input",{type:"text",class:"rac-campo-entrada",maxlength:"120",value:f.nome,"aria-label":"Nome do lugar",placeholder:"Nome do lugar"});nome.oninput=function(){f.nome=nome.value};
    var tipo=h("select",{class:"rac-campo-entrada","aria-label":"Tipo de lugar"});NUCLEO.LUG_TIPOS.forEach(function(t){tipo.appendChild(h("option",{value:t,text:NUCLEO.LUG_TIPO_ROTULO[t],selected:f.tipo===t?"":null}))});tipo.onchange=function(){f.tipo=tipo.value;mpPainel()};
    var end=h("input",{type:"text",class:"rac-campo-entrada",maxlength:"240",value:f.endereco,"aria-label":"Endereço de referência (opcional)",placeholder:"Endereço de referência (opcional)"});end.oninput=function(){f.endereco=end.value};
    var bus=h("input",{type:"text",class:"rac-campo-entrada",maxlength:"120",value:f.busca,"aria-label":"CEP ou endereço para buscar no mapa",placeholder:"CEP ou endereço para buscar",enterkeyhint:"search"});bus.oninput=function(){f.busca=bus.value};
    bus.onkeydown=function(ev){if(ev.key==="Enter"){ev.preventDefault();mpBuscarEndereco(false)}};
    var bb=rkBtn("sec","Buscar no mapa");bb.onclick=function(){mpBuscarEndereco(false)};
    var pos=f.lat!=null?"Posição definida · "+NUCLEO.lugRotuloPrecisao(f.precisao)+" · "+NUCLEO.lugRotuloOrigem(f.origem):"Sem posição ainda: toque no mapa ou busque o endereço.";
    var sv=rkBtn("pri",f.salvando?"Salvando…":"Salvar"),cn=rkBtn("sec","Cancelar");sv.disabled=!!f.salvando;sv.onclick=function(){mpSalvar()};cn.onclick=function(){MAPA.form=null;mpMsg(mpResumoAtual());mpArmarPick();mpPainel()};
    c.appendChild(h("span",{class:"rac-t-rotulo",text:f.id?"Editar lugar":"Novo lugar"}));c.appendChild(nome);c.appendChild(tipo);
    if(priv)c.appendChild(h("p",{class:"rac-t-sec",style:"margin:0",text:"Casa e trabalho: só você vê a posição exata. No mapa e nos widgets aparece apenas a área (cerca de 1 km), e o endereço nunca sai daqui."}));
    c.appendChild(end);c.appendChild(h("div",{class:"mp-busca"},bus,bb));
    if(f.refazer){var rf=rkBtn("ter","Tentar de novo (nova consulta)");rf.onclick=function(){mpBuscarEndereco(true)};c.appendChild(rf)}
    c.appendChild(h("p",{class:"rac-t-sec mp-pos",role:"status",style:"margin:0",text:f.msg||pos}));
    if(f.mercadoId)c.appendChild(h("p",{class:"rac-t-legenda",style:"margin:0",text:"Ao salvar, este lugar é vinculado ao estabelecimento. A compra e a nota não mudam."}));
    c.appendChild(h("div",{class:"rac-linha-flex"},sv,cn));return rkCard(null,c,{classe:"mp-form-card"})}
  function mpSalvar(){var f=MAPA.form;if(!f||f.salvando)return;var v=NUCLEO.lugNormalizar(f);if(!v.ok){f.msg=v.erro;mpPainel();return}
    f.salvando=true;mpPainel();
    mpdSalvar({id:f.id,nome:f.nome,tipo:f.tipo,lat:f.lat,lon:f.lon,precisao:f.precisao,origem:f.origem,endereco:f.endereco}).then(function(id){return f.mercadoId?mpdVincular(f.mercadoId,id):true}).then(function(){MAPA.form=null;MAPA.msg=f.id?"Lugar atualizado.":"Lugar salvo.";mpCarregar()},
      function(e){f.salvando=false;f.msg="Não consegui salvar: "+(e&&e.message||e);mpPainel()})}
  function mpRemover(l){if(!window.confirm("Remover “"+l.nome+"” do Mapa? Compras, notas e treinos não são alterados."))return;
    mpdRemover(l.id).then(function(){MAPA.msg="Lugar removido. Compras, notas e treinos continuam como estavam.";MAPA.sel=null;mpCarregar()},function(e){mpMsg("Não consegui remover: "+e.message)})}
  /* ---------- widget mapa.percursos: o MESMO provedor e o MESMO desenho; só lê; nunca recebe a posição exata de casa ou trabalho ---------- */
  function mapaWidgetCorpo(ctx){var cf=ctx.config,per=NUCLEO.wsPeriodo(cf.periodo,hojeISO()),cam={percursos:!!cf.percursos,estabelecimentos:!!cf.estabelecimentos,lugares:!!cf.lugares};
    if(!cam.percursos&&!cam.estabelecimentos&&!cam.lugares)return {vazio:true,texto:"Escolha ao menos uma camada nas configurações do componente."};
    return mpdLer({janela:{valor:per.valor,de:per.de,ate:per.ate,rotulo:per.rotulo},camadas:{percursos:cam.percursos,estabelecimentos:cam.estabelecimentos,lugares:cam.lugares||cam.percursos||cam.estabelecimentos},publico:true}).then(function(d){
      if(d.falhas.length&&d.vazio)throw new Error("não consegui ler "+d.falhas.map(function(f){return f.camada}).join(", "));
      /* percursos: o começo e o fim perto de casa ou trabalho (já BORRADOS) são cortados, para o widget não apontar a casa */
      var centros=d.lugares.filter(function(l){return l.borrado});d.percursos=d.percursos.map(function(p){var pts=NUCLEO.lugAparar(p.pontos,centros);return Object.assign({},p,{pontos:pts})}).filter(function(p){return p.pontos.length>=2});
      var res=NUCLEO.lugResumoCamadas({percursos:cam.percursos?d.percursos:[],estabelecimentos:cam.estabelecimentos?d.estabelecimentos:[],lugares:cam.lugares?d.lugares:[]});
      if(!res.percursos&&!res.estabelecimentos&&!res.lugares)return {vazio:true,texto:"Nada no mapa em "+per.rotulo+" para as camadas escolhidas."};
      var caixa=h("div",{class:"mp-mapa mp-mapa--widget",role:"img","aria-label":"Mapa resumido: "+res.percursos+" percursos, "+res.estabelecimentos+" estabelecimentos, "+res.lugares+" lugares"}),
        corpo=h("div",{class:"rac-pilha"},caixa,h("p",{class:"rac-t-sec",style:"margin:0",text:per.rotulo+" · "+[cam.percursos?res.percursos+(res.percursos===1?" percurso":" percursos"):"",cam.estabelecimentos?res.estabelecimentos+(res.estabelecimentos===1?" estabelecimento":" estabelecimentos"):"",cam.lugares?res.lugares+(res.lugares===1?" lugar":" lugares"):""].filter(Boolean).join(" · ")}),
          h("a",{class:"rac-btn rac-btn--sec",href:"#mapa"+(cam.percursos&&!cam.estabelecimentos&&!cam.lugares?"/percursos/"+(NUCLEO.LUG_PERIODOS.some(function(x){return x[0]===cf.periodo})?cf.periodo:"90d"):"")},"Abrir o Mapa"));
      if(d.falhas.length)corpo.appendChild(h("p",{class:"rac-t-legenda",style:"margin:0",text:"Resultado parcial: "+d.falhas.map(function(f){return f.camada+" ("+f.erro+")"}).join("; ")}));
      mapaDesenhar(caixa,d,{camadas:cam}).catch(function(e){logErro("widget mapa.percursos",e);caixa.appendChild(rkEstado("erro","O mapa não carregou ("+(e&&e.message||"sem conexão")+")."))});
      return corpo})}
