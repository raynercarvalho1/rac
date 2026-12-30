/* Dia a Dia RAC — Viagens, feriados do ano (29/12/2026; docs/viagens.md): a casa diz só para onde quer ir e o RAC lê a passagem mais barata em cada feriado dos próximos 12 meses.
   Usa as utilidades e o estado (VJ) de js/viagens.js. Datas, fila e comparação no núcleo (NUCLEO.viFer*); aqui só tela. Quem consulta é a função viagens, dentro da cota do mês. */

  var VJ_FER_ERRO={limite_dia:"As consultas de hoje acabaram. O RAC lê o resto sozinho nos próximos dias.",sem_cota:"As consultas grátis deste mês acabaram. O RAC continua sozinho quando elas voltarem, no dia 1º.",guardadas:"O que resta de consultas neste mês fica para as viagens que vocês acompanham. O RAC lê o resto dos feriados sozinho, aos poucos."};
  function vjFer(){return VJ.fer||(VJ.fer={det:{},por:"destino"})}
  function vjFerLeituras(){return VJ.d.precos.filter(function(p){return p.tipo==="feriado"})}
  function vjFerFalta(){return NUCLEO.viFerFila(VJ.d.destinos,vjFerLeituras(),Date.now()).filter(function(x){return x.novo})}
  function vjFerDatas(f){return NUCLEO.viDS(f.ida)+" a "+NUCLEO.viDS(f.volta)+(f.nota?" · "+f.nota:"")}
  /* lê o que nunca foi lido, de 3 em 3, até acabar ou a cota do dia chegar; fechou a tela, a rotina de hora em hora termina */
  function vjFerLer(){var S=vjFer();if(S.lendo||!VJ.d||!vjFerFalta().length)return;S.lendo=true;S.erro=null;S.voltas=0;vjDesenhar();
    function para(e){S.lendo=false;S.erro=e||null;vjDesenhar()}
    /* os destinos voltam junto: o outro aparelho pode ter mudado a lista. Nada lido e ainda falta aqui: para, sem chamar de novo sozinho */
    function vez(){vjFuncao({tipo:"feriados"}).then(function(r){VJ.uso=null;
      return Promise.all([SB.from("viagens_destinos").select("*").order("criado_em").order("id"),SB.from("viagens_precos").select("id,viagem_id,em,chave,tipo,ida,volta,consultas,estado,menor,jeito,aero_de,aero_para").eq("tipo","feriado").order("em",{ascending:false}).limit(1000)]).then(function(a){var l=sbOk(a[1]);VJ.d.destinos=sbOk(a[0])||[];
        VJ.d.precos=VJ.d.precos.filter(function(p){return p.tipo!=="feriado"}).concat(l||[]);if(!r||!r.ok)return para(r&&r.erro||"rede");if(!r.faltam||!r.feitos||++S.voltas>30)return para(vjFerFalta().length?"parado":null);vjDesenhar();vez()})}).catch(function(e){logErro("viagens",e);para("rede")})}
    vez()}

  /* ---------- a página ---------- */
  function vjFeriados(corpo){var S=vjFer(),ds=VJ.d.destinos,Q=NUCLEO.viFerQuadro(ds,vjFerLeituras(),Date.now());
    corpo.appendChild(vjFerDestinos(ds));if(!ds.length)return;
    if(S.lendo||Q.lidos<Q.total){var falta=vjFerFalta().length;
      if(!S.lendo&&!S.erro&&falta)setTimeout(vjFerLer,0);
      var b=S.erro&&!VJ_FER_ERRO[S.erro]?rkBtn("sec","Tentar agora"):null;if(b)b.onclick=vjFerLer;
      corpo.appendChild(rkAlerta(S.erro?"aviso":"info","Levantamento: "+Q.lidos+" de "+Q.total+" lidos",S.erro?(VJ_FER_ERRO[S.erro]||VJ_ERRO[S.erro]||"A fonte de preços não respondeu agora. O RAC tenta de novo sozinho."):S.lendo?"Lendo três feriados por vez, cerca de um minuto cada vez. Pode sair daqui: o que faltar o RAC lê sozinho.":"O RAC lê o que falta sozinho, aos poucos.",b?h("div",{class:"vj-acoes"},b):null))}
    if(Q.melhor){var m=Q.melhor;corpo.appendChild(rkCard("O feriado mais barato do ano",h("div",{class:"rac-pilha"},h("b",{class:"rac-t-num",text:vjR(m.p)}),h("p",{class:"rac-t-cartao",text:m.d.nome+" · "+m.f.nome}),h("p",{class:"rac-t-sec",text:vjFerDatas(m.f)}),vjFerSeguir(m,"pri")),
      {origem:"Passagens de ida e volta para "+NUCLEO.viQuem(m.d)+", com taxas"+(Q.lidos<Q.total?", entre os "+Q.lidos+" já lidos.":".")}))}
    var modos=h("div",{class:"vj-chips",role:"group","aria-label":"Como mostrar"},[["destino","Por destino"],["feriado","Por feriado"]].map(function(o){var c=h("button",{type:"button",class:"rac-chip","aria-pressed":S.por===o[0]?"true":"false",text:o[1]});c.onclick=function(){S.por=o[0];vjDesenhar()};return c}));if(ds.length>1)corpo.appendChild(modos);
    var vende=Q.celulas.filter(function(c){return !c.f.abre}),fut=Q.feriados.filter(function(f){return f.abre&&!f.fds}),fds=Q.feriados.filter(function(f){return f.fds});
    if(S.por==="feriado"&&ds.length>1)Q.feriados.forEach(function(f){var l=vende.filter(function(c){return c.f.k===f.k});if(l.length)corpo.appendChild(vjFerCartao(f.nome,vjFerDatas(f),l,function(c){return c.d.nome}))});
    else ds.slice(0,NUCLEO.VI_PLANO.destinos).forEach(function(d){corpo.appendChild(vjFerCartao(d.nome,"Saindo de "+d.origem.map(vjAero).join(", ")+", para "+NUCLEO.viQuem(d),vende.filter(function(c){return c.d.id===d.id}),function(c){return c.f.nome},true))});
    corpo.appendChild(rkCard("Como o RAC escolhe as datas",h("div",{class:"rac-pilha"},h("p",{class:"rac-t-sec",text:"Ida na véspera da folga e volta no último dia dela, emendando quando o feriado cai no meio da semana. Quer outras datas? Acompanhe o feriado e, na viagem, toque em Editar: o calendário de preços mostra os dias vizinhos."}),
      fut.length?h("p",{class:"rac-t-sec",text:"Ainda não estão à venda: "+fut.map(function(f){return f.nome+" (por volta de "+NUCLEO.viDM(f.abre)+")"}).join(", ")+". O RAC lê sozinho quando abrir."}):null,
      fds.length?h("p",{class:"rac-t-sec",text:"Caem no fim de semana e não dão folga a mais: "+fds.map(function(f){return f.nome+" ("+NUCLEO.viDS(f.dia)+")"}).join(", ")+"."}):null,
      h("p",{class:"rac-t-legenda",text:"Cada preço é uma consulta ao Google Flights. O RAC relê a cada "+NUCLEO.VI_PLANO.relerFeriado+" dias, ou um pouco mais quando as viagens acompanhadas precisam das consultas, e avisa no celular quando a passagem de um feriado baixa 10% ou mais. Para vigiar todo dia, use Acompanhar."})),{variante:"plano"}))}
  function vjFerCartao(tit,sub,l,nome,datas){var S=vjFer(),n=0;return rkCard(tit,h("div",{class:"vj-cont"},l.map(function(c){var on=c.p!=null&&n++===0&&l.length>1;
      if(!c.u)return h("div",{class:"vj-fer-l"},h("div",{class:"vj-custo-c"},h("b",{class:"rac-t-cartao",text:nome(c)}),datas?h("span",{class:"rac-t-sec",text:vjFerDatas(c.f)}):null),h("span",{class:"rac-t-legenda",text:c.lendo||S.lendo&&!c.vazio&&!c.falhou?"lendo…":c.vazio?"sem voo achado":c.falhou?"não respondeu; tenta de novo":"a ler"}));
      var b=NUCLEO.viFerBusca(c.d,c.f),a=vjAno(c.u.aero_de,c.u.aero_para),fx=a?NUCLEO.viFaixa(a.q,NUCLEO.viTrecho(c.p,b)):null,
        d=h("details",{class:"vj-conta-d"},h("summary",null,h("span",{class:"vj-conta-1"},h("b",{class:"rac-t-cartao",text:nome(c)+(on?" · mais barato":"")}),h("b",{class:"vj-voo-p",text:vjR(c.p)})),datas?h("span",{class:"rac-t-sec",text:vjFerDatas(c.f)}):null,
          h("span",{class:"vj-conta-1 vj-conta-2"},h("span",{class:"vj-selos"},fx?vjSelo(fx.faixa):null,vjFerJa(c)?rkSelo("info","Acompanhando"):null),h("span",{class:"vj-conta-v",text:"Detalhes"}))));
      if(S.ab===c.chave){d.setAttribute("open","");d.appendChild(vjFerDetalhe(c,b))}
      d.addEventListener("toggle",function(){if(!d.isConnected)return;if(d.open){S.ab=c.chave;if(!d.querySelector(".vj-fer-d"))d.appendChild(vjFerDetalhe(c,b))}else if(S.ab===c.chave)S.ab=null});return d})),{sub:sub})}
  /* aberto: o voo, o mais barato que sai depois do trabalho, a conta com mala e aeroporto, e seguir o preço */
  function vjFerDetalhe(c,b){var S=vjFer(),v=Object.assign({malas:+c.d.malas,pref:{},estado:"ativa"},b),D=h("div",{class:"rac-pilha vj-fer-d"}),t=S.det[c.u.id];
    if(!t){t=S.det[c.u.id]={lendo:true};Promise.resolve(SB.from("viagens_precos").select("id,opcoes").eq("id",c.u.id).maybeSingle()).then(sbOk).then(function(r){t.lendo=false;t.voos=r&&r.opcoes&&r.opcoes.voos||[];vjDesenhar()}).catch(function(e){logErro("viagens",e);delete S.det[c.u.id];t.lendo=false;t.erro=true;D.innerHTML="";D.appendChild(rkEstado("erro","Não consegui abrir os voos agora. Feche e toque de novo."))})}
    if(t.lendo||!t.voos){D.appendChild(rkEstado("carregando","Abrindo os voos…"));return D}
    var x=NUCLEO.viPorCia(v,t.voos,[],VJ.carro)[0],noite=t.voos.filter(function(y){return y.sai>="17:00"})[0],lin=function(y){return y.cia.join(" e ")+", "+vjAero(y.de)+", "+y.sai+" → "+y.chega+(y.mais?" (+"+y.mais+")":"")+" · "+(y.esc?y.esc+(y.esc===1?" escala":" escalas"):"direto")};
    if(!x){D.appendChild(h("p",{class:"rac-t-sec",text:"Os voos desta leitura não ficaram guardados."}));return D}
    D.appendChild(h("p",{class:"rac-t-sec",text:"Ida mais barata: "+lin(x.voo)+"."}));
    if(x.voo.sai<"17:00")D.appendChild(h("p",{class:"rac-t-sec",text:noite?"Saindo depois das 17h: "+vjR(noite.p)+", "+lin(noite)+".":"Nenhum voo sai depois das 17h na véspera."}));
    D.appendChild(vjFerSeguir(c,"sec"));D.appendChild(h("b",{class:"rac-t-cartao",text:"Com mala e ida ao aeroporto: "+(x.falta?"falta cotar":vjR(x.total))}));D.appendChild(vjComoDeu(v,x,"feriado"));
    D.appendChild(h("p",{class:"rac-t-legenda",text:"Visto "+vjQuando(c.u.em)+". O preço é o das passagens de ida e volta de todos, com taxas."}));return D}
  /* um toque cria a viagem com as datas, o grupo e o preço já lido, e leva para Acompanhando (pedido do dono, 30/12/2026: antes abria um formulário e nada ficava) */
  function vjFerJa(c){var d=c.d.destino.slice().sort().join();return VJ.d.viagens.filter(function(v){return v.estado!=="arquivada"&&v.ida===c.f.ida&&v.volta===c.f.volta&&v.destino.slice().sort().join()===d})[0]||null}
  function vjFerSeguir(c,tipo){var ja=vjFerJa(c),S=vjFer(),g=(S.seg=S.seg||{})[c.chave];if(ja)return h("div",{class:"vj-acoes"},rkLink("sec",ja.estado==="comprada"?"✓ Comprada: abrir":"✓ Acompanhando: abrir","#viagens/v/"+ja.id));
    var b=rkBtn(tipo,g&&g.indo?"Guardando…":"Acompanhar este feriado",g&&g.indo?{disabled:""}:{}),st=h("p",{class:"vj-erro",role:"alert",text:g&&g.erro||""});
    b.onclick=function(){g=S.seg[c.chave]=S.seg[c.chave]||{id:novoId()};if(g.indo)return;g.indo=true;g.erro="";b.disabled=true;b.textContent="Guardando…";var u=VJ.d.viagens.slice().sort(function(x,y){return x.criado_em<y.criado_em?1:-1})[0],n=Object.assign(NUCLEO.viFerBusca(c.d,c.f),{id:g.id,titulo:(c.d.nome+" · "+c.f.nome).slice(0,80),malas:+c.d.malas,alvo:null,pref:{trajeto:u&&u.pref&&u.pref.trajeto||"carro"}});
      Promise.resolve(SB.from("viagens").insert(n)).then(sbOk).catch(function(e){if(e&&(e.code==="23505"||/duplicate key/.test(e.message||"")))return null;throw e}).then(function(){delete S.seg[c.chave];VJ.nova=n.id;VJ.d=null;VJ.msg={tipo:"ok",titulo:"Acompanhando "+n.titulo,texto:"O RAC olha o preço sozinho e avisa vocês quando baixar. Para outras datas, abra a viagem e toque em Editar."};vjIr("#viagens");vjConsultar(n.id)},
        function(e){g.indo=false;g.erro="Não consegui guardar: "+vjTexto(e)+". Toque de novo.";logErro("viagens",e);vjDesenhar()})};
    return h("div",{class:"rac-pilha"},h("div",{class:"vj-acoes"},b),st)}

  /* ---------- destinos e quem vai ---------- */
  function vjFerPadrao(){var d=VJ.d.destinos[0],v=VJ.d.viagens.slice().sort(function(a,b){return a.criado_em<b.criado_em?1:-1})[0],x=d||v;return x?{origem:x.origem.slice(),adultos:+x.adultos,criancas:+x.criancas,bebes:+x.bebes,malas:+x.malas}:{origem:["CGH","GRU","VCP"],adultos:2,criancas:0,bebes:0,malas:1}}
  function vjFerDestinos(ds){var S=vjFer(),st=h("p",{class:"vj-erro",role:"alert",text:S.msg||""}),res=h("div",{class:"vj-sug"}),q=h("input",{type:"search",autocomplete:"off",placeholder:"Ex.: Recife"}),B=h("div",{class:"rac-pilha"}),cheio=ds.length>=NUCLEO.VI_PLANO.destinos;
    function por(a){var de=NUCLEO.viDestinoDe(a),l=de.destino;S.msg="";
      var n=Object.assign({id:novoId(),nome:de.nome,destino:l},vjFerPadrao());if(n.origem.some(function(o){return l.indexOf(o)>=0})){st.textContent="Este destino é um dos aeroportos de saída.";return}
      if(ds.some(function(d){return d.destino.join()===l.join()})){st.textContent=de.nome+" já está na lista.";return}
      q.disabled=true;Promise.resolve(SB.from("viagens_destinos").insert(n)).then(sbOk).then(function(){VJ.d.destinos.push(n);S.erro=null;vjDesenhar();vjFerLer()},function(e){q.disabled=false;logErro("viagens",e);st.textContent=e&&e.code==="23505"?de.nome+" já está na lista.":"Não consegui guardar: "+vjTexto(e)+"."})}
    q.oninput=function(){res.innerHTML="";st.textContent="";if(!q.value.trim())return;var l=NUCLEO.viAcharAero(VJ.aero,q.value),vi={};l=l.filter(function(a){var k=NUCLEO.viDestinoDe(a).destino.join();return !vi[k]&&(vi[k]=1)});
      if(!l.length){res.appendChild(h("p",{class:"rac-t-sec",text:VJ.aero?"Não achei esta cidade. Tente a capital mais perto.":"Carregando os aeroportos…"}));return}
      l.slice(0,6).forEach(function(a){var b=h("button",{type:"button",class:"vj-sug-item"},h("b",{text:NUCLEO.viDestinoDe(a).nome}),h("span",{class:"rac-t-legenda",text:a[3]+" · "+NUCLEO.viDestinoDe(a).destino.join(" e ")}));b.onclick=function(){por(a)};res.appendChild(b)})};
    if(ds.length)B.appendChild(h("div",{class:"vj-chips",role:"group","aria-label":"Seus destinos"},ds.map(function(d){var b=h("button",{type:"button",class:"rac-chip","aria-label":"Tirar "+d.nome,text:d.nome+"  ✕"});b.onclick=function(){b.disabled=true;Promise.resolve(SB.from("viagens_destinos").delete().eq("id",d.id)).then(sbOk).then(function(){VJ.d.destinos=VJ.d.destinos.filter(function(x){return x.id!==d.id});S.msg="";vjDesenhar()},function(e){b.disabled=false;logErro("viagens",e);st.textContent="Não consegui tirar: "+vjTexto(e)+"."})};return b})));
    if(cheio)B.appendChild(h("p",{class:"rac-t-sec",text:"São até "+NUCLEO.VI_PLANO.destinos+" destinos, para caber nas consultas grátis do mês. Tire um para trocar."}));
    else{B.appendChild(vjCampo(ds.length?"Pôr mais um destino":"Para onde vocês querem ir?",q,ds.length?null:"Só a cidade. O RAC lê a passagem mais barata de cada feriado dos próximos 12 meses."));B.appendChild(res)}
    B.appendChild(st);if(ds.length)B.appendChild(vjFerQuem(ds));return rkCard("Seus destinos",B)}
  /* quem vai e de onde sai valem para todos os destinos: só assim dá para comparar um com o outro */
  function vjFerQuem(ds){var S=vjFer(),F=S.form||(S.form=vjFerPadrao()),p=vjFerPadrao(),err=h("p",{class:"vj-erro",role:"alert"}),ok=rkBtn("sec","Salvar e refazer o levantamento"),nada=function(){},or=vjAeros("De onde sai",F.origem,["VCP","CGH","GRU"],nada);
    ok.onclick=function(){var j=function(x){return x.origem.slice().sort().join()+[x.adultos,x.criancas,x.bebes].join()};if(!F.origem.length){err.textContent="Escolha de onde sai.";return}if(F.adultos+F.criancas+F.bebes>9){err.textContent="A busca aceita até 9 pessoas.";return}if(F.bebes>F.adultos){err.textContent="Cada bebê de colo precisa de um adulto.";return}
      if(ds.some(function(d){return d.destino.some(function(x){return F.origem.indexOf(x)>=0})})){err.textContent="Um dos destinos é igual ao aeroporto de saída.";return}
      if(j(F)===j(p)&&F.malas===p.malas){S.quem=false;S.form=null;vjDesenhar();return}
      ok.disabled=true;var n={origem:F.origem.slice(),adultos:F.adultos,criancas:F.criancas,bebes:F.bebes,malas:F.malas};
      Promise.all(ds.map(function(d){return Promise.resolve(SB.from("viagens_destinos").update(n).eq("id",d.id)).then(sbOk)})).then(function(){ds.forEach(function(d){Object.assign(d,n)});S.form=null;S.quem=false;S.erro=null;vjDesenhar();vjFerLer()},function(e){ok.disabled=false;logErro("viagens",e);err.textContent="Não consegui guardar: "+vjTexto(e)+". O que você escolheu continua aqui."})};
    var r=rkRecolher("Quem vai e de onde sai",h("span",{class:"rac-t-legenda",text:p.origem.join(", ")}),h("div",{class:"rac-pilha"},or.el,h("div",{class:"vj-par vj-quem"},vjNumero("Adultos",F,"adultos",1,9,nada),vjNumero("Crianças (2 a 11)",F,"criancas",0,8,nada),vjNumero("Bebês de colo",F,"bebes",0,4,nada),vjNumero("Malas despachadas",F,"malas",0,10,nada)),
      h("p",{class:"rac-t-legenda",text:"Vale para todos os destinos. Mudar quem vai ou de onde sai refaz todas as consultas."}),err,h("div",{class:"vj-acoes"},ok)),!!S.quem);r.addEventListener("toggle",function(){if(r.isConnected)S.quem=r.open});return r}
