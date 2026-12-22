/* Dia a Dia RAC — módulo carregado quando a Agenda abre (DS-4.1 · RAC Modern Workspace; docs/agenda.md). A tela da página Agenda, que antes morava em
   js/sistema.js (renderAgenda). Aqui só a tela: a leitura é a da fonte da Agenda (agendaColetarLeitura, js/fonte-agenda.js), a régua da "Próxima melhor ação"
   e a gravação das ações rápidas são as de sempre (proximasSelecao, proximaAcao, proximaAcoesDe, js/sistema.js: o Início e o resumo falado usam as mesmas) e o
   agrupamento, os indicadores e a série de dias são do núcleo (NUCLEO.agd*). Desenhada com o kit (js/kit.js) e os gráficos (js/graficos.js). Só o dono vê a
   página (o registro de rotas não a dá à casa). Nada aqui lê o banco por conta própria nem grava fora de pessoalGravar. */
  /* o que sobrevive a um novo desenho da página: o filtro de área escolhido; seq descarta a resposta de uma leitura que já foi substituída por outra */
  var AGD={filtro:"todos",seq:0,ult:null,mes:null,sel:null,abertos:{atrasados:true,sete:true},S:null};   /* S: a página que está na tela */
  /* uma coluna só (celular e tablet, a mesma largura em que o CSS empilha a página): a próxima ação vem antes do calendário, os grupos da lista
     recolhem e o lembrete novo abre na folha do + (js/app.js), sem rolar até o fim da página */
  function agdEstreita(){return !!(window.matchMedia&&window.matchMedia("(max-width:1100px)").matches)}
  /* aviso das ações rápidas, com Desfazer por 8 s (fecha sozinho, ao trocar de página ou na próxima ação) */
  var AGD_AVISO=null;
  function agdAvisoFechar(){if(!AGD_AVISO)return;var a=AGD_AVISO;AGD_AVISO=null;clearTimeout(a.t);if(a.el.parentNode)a.el.parentNode.removeChild(a.el)}
  function agdAviso(txt,desfazer){agdAvisoFechar();if(!document.body)return;
    var el=h("div",{class:"wk-toast wk-toast--ok ag-aviso",role:"status"},h("span",{class:"wk-toast-ico","aria-hidden":"true",text:"✓"}),h("span",{class:"wk-toast-txt",text:txt}));
    if(desfazer){var b=rkBtn("ter","Desfazer",{"aria-label":"Desfazer: "+txt});b.onclick=function(){agdAvisoFechar();desfazer()};el.appendChild(b)}
    document.body.appendChild(el);AGD_AVISO={el:el,t:setTimeout(agdAvisoFechar,desfazer?8000:3000)}}
  /* a página que está na tela relê (o desenho em que a ação começou pode já ter sido trocado pela atualização automática) */
  function agdReler(){if(AGD.S&&AGD.S.raiz.isConnected)agdCarregar(AGD.S)}
  if(window.addEventListener)window.addEventListener("hashchange",agdAvisoFechar);
  document.addEventListener("rac-captura",agdAvisoFechar);   /* a folha do + abriu */
  document.addEventListener("rac-lembrete",agdReler);        /* lembrete gravado pela folha do + (js/app.js) */
  var AGD_FEZ={feito:"Feito",adiar:"Adiado 3 dias",semretorno:"Encerrado sem retorno"};
  var AGD_SEM=["dom","seg","ter","qua","qui","sex","sáb"];
  /* o destino de uma linha: endereço do próprio site, ou link de fora (só http/https, sempre em outra aba); sem destino, a linha não é link */
  function agdLink(e){var u=String(e&&e.href||"");if(!u)return null;if(u.charAt(0)==="#")return {href:u,ext:false};
    return e.ext&&/^https?:\/\//i.test(u)?{href:u,ext:true}:null}
  function agdAreaNome(k){return AGENDA_TIPOS[k]?AGENDA_TIPOS[k][1]:"Outros"}
  /* ícone da categoria do registro (padrão global, js/categorias.js); sem ele, o emoji de sempre */
  function agdIcoCat(reg,emoji){return window.RACcat?window.RACcat.icone(NUCLEO.catDe({area:reg&&reg.area,tipo:reg&&reg.tipo})):h("span",{class:"ag-ico","aria-hidden":"true"},window.RACcat?window.RACcat.emoji(emoji||""):(emoji||""))}
  function agdAreaIco(k){return AGENDA_TIPOS[k]?AGENDA_TIPOS[k][0]:"•"}
  function agdTomSelo(tom){return tom==="alta"?"erro":tom==="media"?"aviso":"neutro"}
  /* as ações rápidas (Feito, Adiar 3 dias, Sem retorno/Encerrar) são as de sempre (proximaAcao grava pelos mesmos caminhos do funil e da Agenda);
     depois de tocar, os botões da linha ficam desligados até a página ser redesenhada, para um toque duplo não adiar duas vezes */
  function agdBotoes(it,acoes,depois,encerrar,nome,primeiro){if(!acoes.length)return null;
    var caixa=h("span",{class:"ag-acoes"});
    acoes.forEach(function(a){var rot=a==="semretorno"&&encerrar?"Encerrar":PROX_ROTULOS[a],b=rkBtn(primeiro&&a==="feito"?"pri":"sec",rot,{"aria-label":rot+": "+nome});
      b.onclick=function(ev){ev.stopPropagation();[].forEach.call(caixa.querySelectorAll("button"),function(x){x.disabled=true});b.setAttribute("aria-busy","true");
        var antes=proximaCopia(it);proximaAcao(a,it,depois);if(antes)agdAviso(AGD_FEZ[a]+": "+nome,function(){proximaDesfazer(it,antes,agdReler);agdAviso("Desfeito: "+nome)})};
      caixa.appendChild(b)});
    return caixa}
  /* uma linha da lista: marca de prioridade, ícone da área, título e detalhe (link inteiro quando há destino), quando e as ações */
  function agdLinha(e,hoje,depois){
    var tom=NUCLEO.agdTom(e,hoje),l=agdLink(e),
      corpo=[h("span",{class:"rac-marca "+(tom?"rac-marca--"+tom:"ag-marca-vazia"),"aria-hidden":"true"}),agdIcoCat(e,agendaIco(e)),
        h("span",{class:"rac-linha-corpo"},h("b",{class:"rac-t-cartao",text:e.t}),e.sub?h("span",{class:"rac-t-sec",text:e.sub}):null),
        h("span",{class:"rac-linha-meta"},rkSelo(agdTomSelo(tom),NUCLEO.agdQuando(e.data,hoje)))],
      main=l?h("a",{class:"rac-linha-item ag-main",href:l.href,target:l.ext?"_blank":null,rel:l.ext?"noopener":null},corpo):h("div",{class:"rac-linha-item ag-main"},corpo);
    return h("li",{class:"ag-item"},main,agdBotoes({cid:e.cid||null,lid:e.lembrete&&e.lembrete.id||null},proximaAcoesDe(e),depois,!!e.semRetorno,e.t,false))}
  /* um grupo da página (Atrasados, Hoje…) num cartão; o de "sem retorno" explica por que não é atraso */
  function agdCardGrupo(g,hoje,depois){
    var corpo=h("ul",{class:"rac-lista ag-lista"},g.itens.map(function(e){return agdLinha(e,hoje,depois)})),
      conta=h("span",{class:"rac-t-legenda",text:g.itens.length+(g.itens.length===1?" item":" itens")}),
      sub=g.k==="semretorno"?"Sem resposta há mais de "+NUCLEO.PRI_VALIDADE_CALC+" dias do follow-up. Não exigem ação; o resultado da candidatura não foi alterado. “Encerrar” marca o resultado como “sem retorno”.":null;
    if(!agdEstreita())return rkCard(g.rotulo,corpo,{classe:"ag-grupo ag-grupo--"+g.k,acao:conta,sub:sub});
    /* numa coluna só o grupo recolhe: abertos de início só Atrasados e Próximos 7 dias (Hoje já está no dia escolhido do calendário, logo acima). Com filtro de área,
       tudo aberto. O quadro do indicador abre o grupo dele (rkIrPara) e a escolha vale enquanto o site estiver aberto */
    var filtro=AGD.filtro!=="todos",d=h("details",{class:"rac-card ag-grupo ag-rec ag-grupo--"+g.k},h("summary",{class:"rac-card-cab"},h("h3",{class:"rac-t-cartao",text:g.rotulo}),conta),
      sub?h("p",{class:"rac-t-sec",style:"margin:0",text:sub}):null,corpo);
    if(filtro||AGD.abertos[g.k])d.setAttribute("open","");
    if(!filtro)d.ontoggle=function(){AGD.abertos[g.k]=d.open};
    return d}
  /* filtro por área: chips com a contagem; só aparecem se há mais de uma área */
  function agdChips(ev,hoje,aoMudar){var areas=NUCLEO.agdAreas(ev,hoje);if(areas.length<2)return null;
    var tot=areas.reduce(function(s,a){return s+a.n},0),caixa=h("div",{class:"ag-chips",role:"group","aria-label":"Filtrar por área"});
    function chip(k,rot,n){var b=h("button",{type:"button",class:"rac-chip","aria-pressed":AGD.filtro===k?"true":"false"},rot,h("span",{class:"ag-chip-n",text:String(n)}));
      b.onclick=function(){AGD.filtro=k;aoMudar()};return b}
    caixa.appendChild(chip("todos","Todas",tot));areas.forEach(function(a){caixa.appendChild(chip(a.k,agdAreaIco(a.k)+" "+agdAreaNome(a.k),a.n))});return caixa}
  /* a lista agrupada (com o filtro de área aplicado); tudo vem da leitura já feita, sem reler */
  function agdPintarLista(S){var lei=AGD.ult,box=S.lista;box.innerHTML="";if(!lei)return;
    var hoje=hojeISO(),ev=lei.eventos,depois=function(){agdCarregar(S)};
    if(AGD.filtro!=="todos"&&!NUCLEO.agdAreas(ev,hoje).some(function(a){return a.k===AGD.filtro}))AGD.filtro="todos";
    if(!ev.length){box.appendChild(rkEstado(lei.falhas.length?"aviso":"vazio",lei.falhas.length?"Nenhum item na parte que foi lida (a leitura falhou: não dá para dizer que não há nada).":"Nada com data por enquanto."));return}
    var chips=agdChips(ev,hoje,function(){agdPintarLista(S)});if(chips)box.appendChild(chips);
    var grupos=NUCLEO.agdGrupos(NUCLEO.agdFiltrar(ev,AGD.filtro),hoje).filter(function(g){return g.itens.length});
    if(!grupos.length){var mais=null;
      if(AGD.filtro!=="todos"){mais=rkBtn("sec","Mostrar todas as áreas");mais.onclick=function(){AGD.filtro="todos";agdPintarLista(S)}}
      box.appendChild(rkEstado("vazio",AGD.filtro!=="todos"?"Nada nesta área.":"Nada nos próximos 120 dias.",mais));return}
    grupos.forEach(function(g){box.appendChild(agdCardGrupo(g,hoje,depois))})}
  /* a abertura azul: o dia e uma frase só com contagens que existem; a ação leva ao formulário */
  function agdPintarAbertura(S,lei){var hoje=hojeISO(),r=NUCLEO.agdResumo(lei.eventos,hoje),hero=S.hero,falha=lei.estado==="falha";hero.innerHTML="";
    var novo=rkBtn("pri","+ Novo lembrete");novo.onclick=function(){agdNovo(S,hoje)};
    hero.appendChild(h("div",null,h("h2",{text:"Agenda"}),h("p",{class:"rh-hero-data",text:new Date(hoje+"T12:00:00").toLocaleDateString("pt-BR",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}),
      h("p",{class:"rh-hero-resumo",text:falha?"A leitura da agenda falhou: não dá para dizer o que está vencendo.":(lei.falhas.length?"Leitura parcial. ":"")+NUCLEO.agdFrase(r)}),
      h("p",{class:"rh-hero-resumo ag-hero-desc",text:"Tudo que tem data no site num lugar só: retornos e vacinas, seguros e garantias, aulas, avaliações e boletos do MBA, aniversários e seus lembretes."})));
    hero.appendChild(h("div",{class:"rh-hero-acoes"},novo));
    S.aviso.innerHTML="";if(lei.falhas.length)S.aviso.appendChild(rkAlerta("aviso","Agenda incompleta",agendaAviso(lei)));
    S.kpis.innerHTML="";
    /* leitura que falhou sem trazer nada: zeros seriam mentira ("nada atrasado"); sem indicadores, só o aviso */
    if(falha)return;
    /* leitura parcial: "nada atrasado" também seria mentira (o que falta pode estar vencido) */
    var parte=lei.falhas.length?"leitura parcial: pode faltar item":"";
    S.kpis.appendChild(rkKpi({rotulo:"Atrasados",valor:r.atrasados,alvo:agdAlvo(S,"atrasados"),alerta:r.atrasados>0,apoio:r.atrasados?"o mais antigo venceu há "+r.maisAntigo+(r.maisAntigo===1?" dia":" dias"):parte||"nada atrasado"}));
    S.kpis.appendChild(rkKpi({rotulo:"Hoje",valor:r.hoje,alvo:agdAlvo(S,"hoje"),apoio:r.hoje?r.primeiroHoje+(r.hoje>1?" e mais "+(r.hoje-1):""):parte||"nada para hoje"}));
    S.kpis.appendChild(rkKpi({rotulo:"Próximos 7 dias",valor:r.sete,alvo:agdAlvo(S,"sete"),apoio:"até "+dataBR(r.ateSete)}));
    S.kpis.appendChild(rkKpi({rotulo:"Até 30 dias",valor:r.trinta,alvo:agdAlvo(S,"trinta"),apoio:r.depois?r.depois+(r.depois===1?" item":" itens")+" mais adiante":"nada mais adiante"}))}
  /* lembrete novo com a data já posta: na folha do + (uma coluna só) ou no formulário da página */
  function agdNovo(S,data){if(!S.campo){abrirCaptura("lembrete",{data:data});return}
    S.campoData.value=data;S.campo.scrollIntoView({block:"center"});S.campo.focus()}
  /* o quadro leva ao grupo dele na lista (sem filtro de área, para o número bater); sem itens no grupo, à lista */
  function agdAlvo(S,k){return function(){if(AGD.filtro!=="todos"){AGD.filtro="todos";agdPintarLista(S)}return S.lista.querySelector(".ag-grupo--"+k)||S.lista}}
  /* RAC Tech (Etapa D, 05/12/2026): o calendário do mês da prancha no lugar da faixa de 14 dias. Cada dia mantém a data e a quantidade fixas
     e a dica no toque (racDica); o dia escolhido mostra os itens ao lado. Tudo da leitura já feita: trocar de mês ou de dia não relê nada */
  function agdCardMes(S,ev,hoje){
    var m=NUCLEO.agdMes(ev,AGD.mes,hoje,AGD.sel),grade=h("div",{class:"ag-cal-grade"});
    ["D","S","T","Q","Q","S","S"].forEach(function(l){grade.appendChild(h("span",{class:"ag-cal-sem","aria-hidden":"true",text:l}))});
    m.semanas.forEach(function(w){w.forEach(function(x){var p=x.data.split("-"),sem=x.hoje?"hoje":AGD_SEM[new Date(x.data+"T12:00:00").getDay()],
        tit=NUCLEO.agdDoDia(ev,x.data).map(function(e){return e.t}),qt=x.n+(x.n===1?" item":" itens"),
        b=h("button",{type:"button",class:"ag-cal-dia"+(x.fora?" ag-cal-dia--fora":"")+(x.hoje?" ag-cal-dia--hoje":"")+(x.n>=3?" ag-cal-dia--2":x.n>0?" ag-cal-dia--1":""),
          "aria-pressed":x.sel?"true":"false","aria-label":p[2]+"/"+p[1]+" ("+sem+"): "+(x.n?qt:"nada")},
          h("b",{class:"dd",text:String(x.dia)}),h("span",{class:"qt",text:x.n?String(x.n):""}));
      racDica.ligar(b,function(){return [p[2]+"/"+p[1]+" · "+sem,x.n?qt+": "+tit.slice(0,3).join("; ")+(tit.length>3?" e mais "+(tit.length-3):""):"nada neste dia"]});
      b.onclick=function(){AGD.sel=x.data;if(x.fora)AGD.mes=NUCLEO.agdMesRef(x.data);agdPintarMes(S,'.ag-cal-dia[aria-pressed="true"]')};grade.appendChild(b)})});
    var ant=h("button",{type:"button",class:"ag-cal-nav","aria-label":"Mês anterior",text:"‹"}),seg=h("button",{type:"button",class:"ag-cal-nav","aria-label":"Próximo mês",text:"›"});
    ant.onclick=function(){AGD.mes=NUCLEO.agdMesMover(AGD.mes,-1);agdPintarMes(S,".ag-cal-nav")};seg.onclick=function(){AGD.mes=NUCLEO.agdMesMover(AGD.mes,1);agdPintarMes(S,".ag-cal-nav:last-child")};
    var noMes=AGD.mes.ano===+hoje.slice(0,4)&&AGD.mes.mes===+hoje.slice(5,7),volta=null;
    if(!noMes||AGD.sel!==hoje){volta=rkBtn("ter","Hoje");volta.onclick=function(){AGD.mes=NUCLEO.agdMesRef(hoje);AGD.sel=hoje;agdPintarMes(S,'.ag-cal-dia[aria-pressed="true"]')}}
    return rkCard("Calendário",h("div",{class:"ag-cal"},h("div",{class:"ag-cal-cab"},ant,h("b",{class:"ag-cal-titulo","aria-live":"polite",text:m.titulo}),seg),grade),
      {classe:"ag-cal-card",acao:volta,origem:"O número é a quantidade de itens no dia; quanto mais azul, mais itens. Não conta o que está sem retorno."})}
  /* o dia escolhido no calendário: as mesmas linhas da lista (com as ações rápidas), ou o vazio dito com clareza */
  function agdCardDia(S,ev,hoje){var d=AGD.sel,itens=NUCLEO.agdDoDia(ev,d),dt=new Date(d+"T12:00:00"),
      tit=d===hoje?"Hoje · "+dt.toLocaleDateString("pt-BR",{day:"numeric",month:"long"}):dt.toLocaleDateString("pt-BR",{weekday:"long",day:"numeric",month:"long"}),
      corpo=itens.length?h("ul",{class:"rac-lista ag-lista"},itens.map(function(e){return agdLinha(e,hoje,function(){agdCarregar(S)})})):rkEstado("vazio",d<hoje?"Nada pendente neste dia.":"Nada neste dia.");
    if(d>=hoje){var mais=rkBtn("ter","+ Lembrete neste dia");mais.onclick=function(){agdNovo(S,d)};corpo=h("div",{class:"rac-pilha ag-dia-corpo"},corpo,h("div",null,mais))}
    return rkCard(tit.charAt(0).toUpperCase()+tit.slice(1),corpo,{classe:"ag-dia-card",acao:h("span",{class:"rac-t-legenda",text:itens.length+(itens.length===1?" item":" itens")})})}
  /* o calendário e o dia só aparecem quando a leitura trouxe algo confiável: leitura que falhou de vez não vira um mês "vazio" */
  function agdPintarMes(S,foco){if(!S.mes)return;   /* foco: seletor do que foi tocado, que o redesenho troca (teclado e VoiceOver não perdem o lugar) */
    var lei=AGD.ult,hoje=hojeISO();S.mes.innerHTML="";if(!lei||lei.estado==="falha")return;
    if(!AGD.mes)AGD.mes=NUCLEO.agdMesRef(hoje);if(!AGD.sel)AGD.sel=hoje;
    S.mes.appendChild(agdCardMes(S,lei.eventos,hoje));S.mes.appendChild(agdCardDia(S,lei.eventos,hoje));
    var f=foco&&S.mes.querySelector(foco);if(f)f.focus({preventScroll:true})}
  /* de onde vem o que está na página, por área (as barras do kit; toque mostra o valor) */
  function agdCardAreas(ev,hoje){var areas=NUCLEO.agdAreas(ev,hoje);if(!areas.length)return null;
    var corpo=h("div",{class:"rac-grafico rac-pilha"},rsBarras(areas.map(function(a){return {nome:agdAreaIco(a.k)+" "+agdAreaNome(a.k),v:a.n,txt:String(a.n),dica:a.n+(a.n===1?" item":" itens")+" na agenda"}})));
    return rkCard("Por área",corpo,{sub:"O que aparece na lista, de todas as áreas."})}
  function agdPintarLado(S,lei){var hoje=hojeISO(),box=S.graf;box.innerHTML="";if(!lei.eventos.length)return;
    var ca=agdCardAreas(lei.eventos,hoje);if(ca)box.appendChild(ca)}
  /* Próxima melhor ação: a seleção é a da régua do núcleo (proximasSelecao, a mesma do cartão do Início); só o destaque tem os botões, as outras linhas só levam ao módulo */
  function agdNivelSelo(n){return rkSelo(n==="urgente"?"erro":n==="importante"?"aviso":"info",PROX_NIVEIS[n][0])}
  function agdLinhaProx(it){var l=agdLink(it),tom=it.nivel==="urgente"?"alta":it.nivel==="importante"?"media":null,
      corpo=[h("span",{class:"rac-marca "+(tom?"rac-marca--"+tom:"ag-marca-vazia"),"aria-hidden":"true"}),agdIcoCat(it,it.ico||agdAreaIco(it.area)),
        h("span",{class:"rac-linha-corpo"},h("b",{class:"rac-t-cartao",text:(it.cid?"Follow-up: ":"")+it.titulo}),h("span",{class:"rac-t-sec",text:it.motivo})),h("span",{class:"rac-linha-meta"},agdNivelSelo(it.nivel))];
    return h("li",{class:"ag-item"},l?h("a",{class:"rac-linha-item ag-main",href:l.href,target:l.ext?"_blank":null,rel:l.ext?"noopener":null},corpo):h("div",{class:"rac-linha-item ag-main"},corpo))}
  function agdPintarProxima(S,s,erro){var box=S.prox;box.innerHTML="";
    var corpo=h("div",{class:"rac-pilha",style:"gap:12px"}),depois=function(){agdCarregar(S)};
    if(erro){corpo.appendChild(rkEstado("aviso","Não consegui montar agora."))}
    else{
      if(s.vazio)corpo.appendChild(rkEstado("ok","Tudo em dia. Nenhuma ação urgente agora."));
      if(s.destaque){var d=s.destaque,l=agdLink(d),tit=(d.cid?"Follow-up: ":"")+d.titulo,
        t=l?h("a",{class:"rac-t-secao ag-dest-titulo",href:l.href,target:l.ext?"_blank":null,rel:l.ext?"noopener":null,text:tit}):h("b",{class:"rac-t-secao ag-dest-titulo",text:tit});
        corpo.appendChild(h("div",{class:"ag-destaque"},h("div",{class:"ag-dest-cab"},agdIcoCat(d,d.ico||agdAreaIco(d.area)),agdNivelSelo(d.nivel)),t,
          h("span",{class:"rac-t-sec",text:d.motivo}),agdBotoes({cid:d.cid||null,lid:d.lid||null},d.acoes||[],depois,false,d.titulo,true)))}
      if(s.secundarias.length)corpo.appendChild(h("ul",{class:"rac-lista ag-lista"},s.secundarias.map(agdLinhaProx)));
      if(s.mais>0)corpo.appendChild(h("span",{class:"rac-t-sec",text:"e mais "+s.mais+" na lista abaixo"}))}
    box.appendChild(rkCard(PROX_TITULO,corpo,{sub:"Só o que pede algo de você, agora; a régua é a mesma do Início e do resumo falado.",classe:"ag-prox"}))}
  /* lê a agenda e a próxima ação (duas leituras independentes: uma falha não derruba a outra) e pinta cada parte quando chega */
  function agdCarregar(S){if(!S.raiz.isConnected)return;var n=++AGD.seq;
    function vale(){return n===AGD.seq&&S.raiz.isConnected}
    agendaColetarLeitura().then(function(lei){if(!vale())return;AGD.ult=lei;agdPintarAbertura(S,lei);agdPintarMes(S);agdPintarLista(S);agdPintarLado(S,lei)},function(e){if(!vale())return;
      AGD.ult=null;S.hero.innerHTML="";S.kpis.innerHTML="";S.aviso.innerHTML="";S.graf.innerHTML="";S.lista.innerHTML="";if(S.mes)S.mes.innerHTML="";
      S.lista.appendChild(rkEstado("erro","Não consegui montar a agenda ("+NUCLEO.erroHumano(e)+")."));logErro("agenda",e)});
    proximasSelecao().then(function(s){if(vale())agdPintarProxima(S,s,false)},function(e){if(!vale())return;agdPintarProxima(S,null,true);logErro("próxima ação",e)})}
  /* o formulário de lembrete avulso (tarefa com data): grava como sempre, em PESSOAL.lembretes, pelo pessoalGravar */
  function agdFormulario(S,depois){
    var t=rkCampo("O quê","agd-lem-t"),d=rkCampo("Quando","agd-lem-d",{valor:hojeISO()}),hr=rkCampo("Hora (opcional)","agd-lem-h"),st=h("p",{class:"rac-t-sec",role:"status",style:"margin:0"}),ok=rkBtn("pri","Adicionar");
    var ti=t.querySelector("input"),di=d.querySelector("input"),hi=hr.querySelector("input");hi.type="time";ti.placeholder="Ex.: ativar a conta paga do Google Cloud";di.type="date";S.campo=ti;S.campoData=di;
    ok.onclick=function(){if(!ti.value.trim()){st.textContent="Escreva o que precisa lembrar.";ti.focus();return}
      var n=NUCLEO.lembNovo("l"+Date.now().toString(36),di.value||hojeISO(),ti.value,hi.value);pessoalGravar("lembretes",[n].concat(PESSOAL.lembretes||[]));ti.value="";hi.value="";st.textContent=n.hora?"Lembrete adicionado. O RAC avisa às "+n.hora+".":"Lembrete adicionado.";depois()};
    return rkCard("Novo lembrete",h("div",{class:"rac-pilha",style:"gap:12px"},t,h("div",{class:"cx-duplo"},d,hr),h("div",{class:"rac-linha-flex"},ok),st),{sub:"Entra na Agenda e na Próxima melhor ação. Com hora, o RAC avisa no celular."})}
  function renderAgenda(){
    var root=$("#agenda-view");root.innerHTML="";
    var S={raiz:h("div",{class:"rh ag"}),hero:h("section",{class:"rh-hero","aria-label":"Resumo da agenda"}),aviso:h("div",{class:"rh-largo"}),kpis:h("section",{class:"rh-kpis","aria-label":"Indicadores da agenda"}),mes:h("section",{class:"rh-largo ag-mes","aria-label":"Calendário do mês e o dia escolhido"}),
      prox:h("div"),lista:h("div",{class:"ag-corpo"}),graf:h("div",{class:"ag-graf"}),campo:null,campoData:null};
    var uma=agdEstreita(),esq=h("div",{class:"rh-prio ag-col"},uma?null:S.prox,S.lista),dir=h("div",{class:"rh-lado ag-col"},S.graf,uma?null:agdFormulario(S,function(){agdCarregar(S)}));
    if(uma)S.prox.className="rh-largo";
    /* Lote 7 da auditoria: assinaturas e viagens do e-mail (só o dono; js/assinaturas.js, carregado sob demanda) */
    if(typeof precisa==="function"&&isOwner()){var mail=h("div",{class:"ag-email"});dir.appendChild(mail);precisa(["assinaturas"]).then(function(){asgCartao(mail)},function(e){logErro("assinaturas",e)});
      var cal=h("div",{class:"ag-iphone"});dir.appendChild(cal);precisa(["calendario"]).then(function(){calCartao(cal)},function(e){logErro("calendário",e)})}
    S.hero.appendChild(h("div",null,h("h2",{text:"Agenda"}),h("p",{class:"rh-hero-resumo",text:"Lendo a agenda…"})));
    S.prox.appendChild(rkEstado("carregando","Calculando a próxima ação…"));S.lista.appendChild(rkEstado("carregando","Lendo a agenda…"));
    [S.hero,S.aviso,S.kpis,uma?S.prox:null,S.mes,esq,dir].forEach(function(x){if(x)S.raiz.appendChild(x)});root.appendChild(S.raiz);
    AGD.S=S;agdCarregar(S)}
