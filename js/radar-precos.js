/* Dia a Dia RAC — Radar de Preços, Entregas 1 e 2 (14 e 15/12/2026; docs/radar.md, "Entrega 1" e "Entrega 2"; decisões do dono no Grill Me de 14/12/2026).
   Módulo próprio (#radar), com 5 abas: Hoje · Mudanças · Produtos · Alertas · Ajustes, e a ficha de cada produto (#radar/produto/<id>), onde fica o histórico.
   DONO E CASA (Fernanda) veem e mexem igual (rota casa:true; tabelas da casa desde a 057/093); o push é só do dono (servidor, 094).
   Entrega 2: a rotina do servidor consulta os catálogos públicos aprovados (Atacadão, Sam's Club) e grava ofertas, preços e alertas; a tela só lê
   e o dono (ou a casa) confirma ou recusa se a oferta é o mesmo produto. Preço do site; entrega à parte.
   A Central de Compras é só FONTE DE ENTRADA: o site lê as compras pela Central (RACmercado.linhasCentral), calcula o plano em NUCLEO.rdiPlano e grava
   o resumo do Radar (radar_origens) e os produtos (radar_itens). Nada é gravado em notas, itens, produtos ou pedidos. Sem a Central, o Radar mostra o último resumo.
   Prioridade: a do dono (prioridade_manual) e a sugerida (prioridade_sugerida, sem IA) ficam separadas; a sugestão nunca troca a escolha do dono.
   Sem IA, sem preço inventado, sem oferta simulada: só o que a rotina leu das lojas aprovadas no teste técnico. */
  var RPZ={raiz:null,aba:"hoje",sub:null,d:null,erro:null,lendo:false,sinc:{},msg:null,f:{prio:"",busca:"",conferir:false,removidos:false,visao:"",n:60},central:null,novo:null,form:null,pulados:{},desfazer:null,gravando:false,v:null,vf:{alta:false,loja:""}};
  var RPZ_ABAS=[["hoje","Hoje"],["mudancas","Mudanças"],["produtos","Produtos"],["alertas","Alertas"],["ajustes","Ajustes"]];
  var RPZ_SELO={urgente:"erro",alta:"aviso",normal:"info",baixa:"neutro",pausada:"neutro"};
  var RPZ_SINC_HORAS=6;

  /* ---------- utilidades ---------- */
  function rpzR(v){return v==null||v===""?"—":NUCLEO.ccrBRL(+v)}
  function rpzUn(u){return u==="kg"?"/kg":u==="l"?"/L":"/un"}
  function rpzData(iso){return iso?dataBR(String(iso).slice(0,10)):"—"}
  function rpzSelo(p,manual){return rkSelo(RPZ_SELO[p]||"neutro",NUCLEO.RDI_ROTULO[p]+(manual?"":" · automática"))}
  function rpzAchar(l,id){for(var i=0;i<(l||[]).length;i++)if(l[i].id===id)return l[i];return null}
  function rpzLog(e){logErro("radar-precos",{message:"falha "+String(e&&(e.code||e.erro)||"desconhecida").slice(0,40)})}
  function rpzTxtErro(e){var c=e&&e.code;if(/radar_alertas/.test(String(e&&e.message)))return "o banco ainda não tem a atualização do Radar (migration 094)";if(c==="42703"||c==="PGRST204"||c==="42P01"||/radar_origens|prioridade_manual/.test(String(e&&e.message)))return "o banco ainda não tem a atualização do Radar (migration 093)";
    if(c==="23505")return "já existe um registro igual: nada foi duplicado";return String(e&&e.message||"erro desconhecido").slice(0,120)}
  function rpzOk(r){if(r&&r.error)throw r.error;return r?r.data:null}
  function rpzUuid(){if(window.crypto&&typeof window.crypto.randomUUID==="function")return window.crypto.randomUUID();
    var b=new Uint8Array(16);window.crypto.getRandomValues(b);b[6]=(b[6]&15)|64;b[8]=(b[8]&63)|128;var x="";for(var i=0;i<16;i++)x+=(b[i]+256).toString(16).slice(1);
    return x.slice(0,8)+"-"+x.slice(8,12)+"-"+x.slice(12,16)+"-"+x.slice(16,20)+"-"+x.slice(20)}
  function rpzLotes(l,n){var o=[];for(var i=0;i<l.length;i+=n)o.push(l.slice(i,i+n));return o}
  function rpzSerie(lista,fn){var p=Promise.resolve();lista.forEach(function(x){p=p.then(function(){return fn(x)})});return p}
  function rpzSincEm(){try{return +localStorage.getItem("rpz-sinc")||0}catch(_){return 0}}
  function rpzSincMarcar(){try{localStorage.setItem("rpz-sinc",String(Date.now()))}catch(_){}}

  /* ---------- tela ---------- */
  function renderRadarPrecos(aba,sub){var root=$("#radar-view");if(!root)return;root.innerHTML="";RPZ.raiz=root;
    if(!isDonoOuCasa()){RPZ.d=null;root.appendChild(rkEstado("erro","Entre na sua conta para usar o Radar de Preços."));return}
    RPZ.aba=aba==="produto"||aba==="novo"||aba==="confirmar"?aba:(RPZ_ABAS.some(function(a){return a[0]===aba})?aba:"hoje");RPZ.sub=sub||null;RPZ.form=null;
    if(RPZ.aba==="novo"){RPZ.novo={nome:"",link:sub?rpzDecod(sub):""};RPZ.aba="produtos"}
    var novo=rkBtn("pri","+ Produto");novo.onclick=function(){RPZ.novo={nome:"",link:""};if(RPZ.aba!=="produtos")rpzIr("produtos");else rpzDesenhar()};
    var nav=h("nav",{class:"rpz-abas","aria-label":"Áreas do Radar de Preços"},RPZ_ABAS.map(function(a){return h("a",{class:"rac-chip",href:"#radar/"+a[0],"aria-current":a[0]===RPZ.aba||(a[0]==="produtos"&&RPZ.aba==="produto")?"page":null,text:a[1]})}));
    root.appendChild(h("div",{class:"cx rpz"},h("div",{class:"rh-hero wk-hero wk-hero--pag"},h("div",null,h("h2",{text:"Radar de Preços"}),
      h("p",{class:"rh-hero-data",text:"Os produtos que você já comprou, o que pagou e as ofertas das lojas aprovadas, pela prioridade de cada um."})),h("div",{class:"wk-barra"},novo)),
      nav,h("div",{class:"cx-corpo stack rpz-corpo"})));
    if(!RPZ.d||Date.now()-RPZ.d.em>5*60e3)rpzCarregar();else rpzAuto();rpzDesenhar()}
  function rpzDecod(s){try{return decodeURIComponent(s)}catch(_){return ""}}
  function rpzIr(aba,sub){var hs="#radar/"+aba+(sub?"/"+sub:"");if(location.hash===hs)renderRadarPrecos(aba,sub);else location.hash=hs}

  /* ---------- leitura ---------- */
  function rpzTodas(t,ajusta){return dadosPaginar(function(de){var q=SB.from(t).select("*");if(ajusta)q=ajusta(q);return q.range(de,de+999)})}
  function rpzCarregar(){if(RPZ.lendo)return;RPZ.lendo=true;
    var desde=new Date(Date.now()-120*864e5).toISOString();
    Promise.all([rpzTodas("radar_itens",function(q){return q.order("nome").order("id")}),rpzTodas("radar_origens",function(q){return q.order("id")}),rpzTodas("radar_relacoes",function(q){return q.order("id")}),
      rpzTodas("radar_ofertas",function(q){return q.order("id")}),rpzTodas("radar_lojas",function(q){return q.order("id")}),
      rpzTodas("radar_precos",function(q){return q.gte("observado_em",desde).order("observado_em").order("id")}),
      /* sem a 094 a tabela de alertas não existe: o resto do Radar continua funcionando */
      Promise.resolve(SB.from("radar_alertas").select("*").order("criado_em",{ascending:false}).limit(200)).then(function(r){return r&&r.error?null:(r?r.data:[])},function(){return null})])
      .then(function(r){RPZ.d={itens:r[0]||[],origens:r[1]||[],relacoes:r[2]||[],ofertas:r[3]||[],lojas:r[4]||[],precos:r[5]||[],alertas:r[6]||[],sem094:r[6]===null,em:Date.now()};RPZ.erro=null;RPZ.lendo=false;rpzDesenhar();rpzAuto()},
        function(e){RPZ.lendo=false;rpzLog(e);RPZ.erro=rpzTxtErro(e);rpzDesenhar()})}
  function rpzRecarregar(){RPZ.lendo=false;RPZ.d&&(RPZ.d.em=0);rpzCarregar()}

  /* ---------- sincronização com a Central (fonte de entrada; idempotente) ---------- */
  function rpzAuto(){if(!RPZ.d||RPZ.sinc.rodando||RPZ.sinc.tentou)return;if(RPZ.d.origens.length&&Date.now()-rpzSincEm()<RPZ_SINC_HORAS*36e5)return;RPZ.sinc.tentou=true;rpzSincronizar(false)}
  function rpzLinhasCentral(){if(!window.RACmercado||typeof window.RACmercado.linhasCentral!=="function")return Promise.reject({code:"sem_central"});return window.RACmercado.linhasCentral()}
  function rpzSincronizar(manual){if(RPZ.sinc.rodando||!RPZ.d)return;RPZ.sinc={rodando:true,tentou:true};rpzDesenhar();var n={novos:0,ligados:0,atual:0,sug:0},agora=new Date().toISOString();
    rpzLinhasCentral().then(function(linhas){RPZ.central=linhas;
      var vin=typeof PESSOAL!=="undefined"&&PESSOAL?PESSOAL["radar-vinculos"]:null,plano=NUCLEO.rdiPlano(NUCLEO.rdiResumo(linhas),RPZ.d.itens,RPZ.d.origens,vin,hojeISO());
      return rpzSerie(rpzLotes(plano.novos,100),function(lote){var itens=lote.map(function(x){var it=Object.assign({},x.item,{id:rpzUuid(),sugerida_em:agora});x.origem.item_id=it.id;return it});
          return Promise.resolve(SB.from("radar_itens").insert(itens)).then(rpzOk).then(function(){return Promise.resolve(SB.from("radar_origens").insert(lote.map(function(x){return Object.assign({},x.origem,{sincronizado_em:agora})})))})
            .then(function(r){if(r&&r.error&&r.error.code==="23505")/* outro aparelho sincronizou junto: tira só os itens deste lote, que ficaram sem origem */
              return Promise.resolve(SB.from("radar_itens").delete().in("id",itens.map(function(i){return i.id}))).then(function(){});rpzOk(r);n.novos+=lote.length})})
        .then(function(){return rpzSerie(plano.ligar,function(x){return Promise.resolve(SB.from("radar_origens").insert(Object.assign({},x.origem,{item_id:x.item_id,sincronizado_em:agora}))).then(function(r){if(!(r&&r.error&&r.error.code==="23505"))rpzOk(r);n.ligados++})})})
        .then(function(){return rpzSerie(plano.atualizar,function(x){return Promise.resolve(SB.from("radar_origens").update(Object.assign({},x.campos,{sincronizado_em:agora})).eq("id",x.id)).then(rpzOk).then(function(){n.atual++})})})
        .then(function(){return rpzSerie(plano.sugestoes,function(x){return Promise.resolve(SB.from("radar_itens").update({prioridade_sugerida:x.nivel,prioridade_motivo:x.motivo,sugerida_em:agora}).eq("id",x.id)).then(rpzOk).then(function(){n.sug++})})})})
      .then(function(){rpzSincMarcar();RPZ.sinc={tentou:true};
        if(manual||n.novos||n.ligados||n.atual)RPZ.msg={tipo:"ok",titulo:"Radar em dia com a Central",texto:n.novos||n.ligados||n.atual?[n.novos?rpzQtd(n.novos,"produto novo","produtos novos"):null,n.ligados?rpzQtd(n.ligados,"ligado a um produto que já existia","ligados a produtos que já existiam"):null,n.atual?rpzQtd(n.atual,"resumo atualizado","resumos atualizados"):null].filter(Boolean).join(" · ")+".":"Nada novo desde a última vez."};
        rpzRecarregar()},
      function(e){RPZ.sinc={tentou:true};if(e&&e.code==="sem_central")RPZ.msg={tipo:"aviso",titulo:"A Central de Compras não respondeu",texto:"O Radar mostra o último resumo guardado. Tente sincronizar de novo daqui a pouco."};
        else{rpzLog(e);RPZ.msg={tipo:"erro",titulo:"Não consegui sincronizar com a Central",texto:rpzTxtErro(e)+". O que já estava no Radar continua igual."}}rpzRecarregar()})}

  /* ---------- desenho ---------- */
  function rpzDesenhar(){var corpo=RPZ.raiz&&RPZ.raiz.querySelector(".rpz-corpo");if(!corpo)return;corpo.innerHTML="";var d=RPZ.d;
    if(RPZ.msg){var x=rkBtn("ter","Fechar");x.onclick=function(){RPZ.msg=null;rpzDesenhar()};corpo.appendChild(rkAlerta(RPZ.msg.tipo,RPZ.msg.titulo,RPZ.msg.texto||"",x))}
    if(!d){if(RPZ.erro){var t=rkBtn("sec","Tentar de novo");t.onclick=function(){RPZ.erro=null;rpzCarregar();rpzDesenhar()};
        corpo.appendChild(rkEstado("erro","Não consegui abrir o Radar agora ("+RPZ.erro+").",t))}
      else corpo.appendChild(rkEstado("carregando","Lendo o Radar…"));return}
    if(RPZ.sinc.rodando)corpo.appendChild(rkEstado("carregando","Sincronizando com a Central de Compras…"));
    var V={hoje:rpzHoje,mudancas:rpzMudancas,produtos:rpzProdutos,produto:rpzFicha,alertas:rpzAlertas,ajustes:rpzAjustes,confirmar:rpzConfirmar};V[RPZ.aba](corpo,d)}
  function rpzLista(f){return NUCLEO.rdiLista(RPZ.d.itens,RPZ.d.origens,f||{},hojeISO())}
  function rpzLinha(x,extra){var o=x.origem,sub=o&&o.ultimo_preco!=null?"Último "+rpzR(o.ultimo_preco)+rpzUn(o.unidade)+(o.ultimo_local?" · "+NUCLEO.cuSemCidade(o.ultimo_local):"")+" · "+rpzData(o.ultima_compra):"Sem compra registrada";
    return {titulo:(x.item.favorito?"★ ":"")+x.item.nome,sub:extra||sub,href:"#radar/produto/"+x.item.id,meta:rpzSelo(x.efetiva,x.manual)}}
  function rpzVazio(corpo){var s=rkBtn("pri","Sincronizar com a Central");s.onclick=function(){rpzSincronizar(true)};
    corpo.appendChild(rkEstado("vazio","O Radar ainda não tem produtos. Sincronize com a Central de Compras para trazer tudo o que você já comprou.",s))}

  /* detalhe de cada linha de "Pagou mais caro" e "Perto da recompra" (Hoje e o filtro de Produtos) */
  function rpzSubCaro(x){var p=x.pagouMais;return "Último "+rpzR(p.ultimo)+rpzUn(x.origem.unidade)+" · média antes "+rpzR(p.media)+" · +"+p.pct+"% ("+rpzR(p.dif)+")"}
  function rpzSubRecompra(x){var a=x.acabando;return (a.dias>0?"em ~"+rpzQtd(a.dias,"dia","dias"):"no intervalo de sempre")+" · costuma comprar a cada "+a.intervalo+" dias"}
  function rpzVerTodos(n,visao){return n>8?rkLink("sec","Ver todos ("+n+")","#radar/produtos/"+visao):null}
  function rpzQtd(n,um,varios){return n+" "+(n===1?um:varios)}
  /* aba Hoje: o que merece atenção agora, só com dado real */
  function rpzHoje(corpo,d){var L=rpzLista(),H=NUCLEO.rdiHoje(L);if(!L.length){rpzVazio(corpo);return}
    var k=h("div",{class:"rac-grade rpz-kpis"},rkKpi({rotulo:"Produtos no Radar",valor:H.total,destaque:true,apoio:rpzQtd(H.cont.urgente,"urgente","urgentes")+" · "+H.cont.alta+" alta · "+H.cont.normal+" normal · "+H.cont.baixa+" baixa"+(H.cont.pausada?" · "+rpzQtd(H.cont.pausada,"pausada","pausadas"):""),href:"#radar/produtos/todos"}),
      rkKpi({rotulo:"Pagou mais caro que o normal",valor:H.pagouMais.length,sec:true,apoio:"última compra 10% ou mais acima da média",href:"#radar/produtos/caro"}),rkKpi({rotulo:"Perto da recompra",valor:H.acabando.length,sec:true,apoio:"pelo intervalo entre as suas compras",href:"#radar/produtos/recompra"}),
      rkKpi({rotulo:"Mudou de preço",valor:NUCLEO.rdiMudancas(L,d,Date.now(),RPZ_VDIAS).length,sec:true,apoio:"nas lojas, nos últimos "+RPZ_VDIAS+" dias",href:"#radar/mudancas"}),
      rkKpi({rotulo:"A conferir",valor:H.conferir,sec:true,apoio:"medida ou embalagem não lida no nome",href:"#radar/produtos/conferir"}));
    corpo.appendChild(k);
    var nf=NUCLEO.rdiFilaConfirmar(L,d).length;
    if(nf)corpo.appendChild(rkAlerta("info",nf+(nf===1?" oferta para confirmar":" ofertas para confirmar"),"Diga se o anúncio é o mesmo produto que você compra. O aviso no celular só sai para oferta confirmada.",rkLink("pri","Confirmar ofertas","#radar/confirmar")));
    corpo.appendChild(rkCard("Pagou mais caro que o normal",H.pagouMais.length?h("div",{class:"rac-pilha"},rkLista(H.pagouMais.slice(0,8).map(function(x){return rpzLinha(x,rpzSubCaro(x))})),rpzVerTodos(H.pagouMais.length,"caro")):rkEstado("vazio","Nenhum produto com a última compra bem acima da média. Bom sinal."),
      {sub:"Comparado com a média das suas compras anteriores do mesmo produto, na mesma unidade.",origem:"Fonte: suas notas na Central de Compras"}));
    corpo.appendChild(rkCard("Perto da recompra",H.acabando.length?h("div",{class:"rac-pilha"},rkLista(H.acabando.slice(0,8).map(function(x){return rpzLinha(x,rpzSubRecompra(x))})),rpzVerTodos(H.acabando.length,"recompra")):rkEstado("vazio","Nada perto da recompra agora (precisa de 3 compras ou mais do produto)."),
      {sub:"Estimativa pelo intervalo entre as suas compras; não diz quanto sobrou em casa."}));
    corpo.appendChild(rpzCartaoSemana(L,d));
    var ab=NUCLEO.rdiAbaixo(L,d);
    corpo.appendChild(rkCard("Abaixo do que você pagou",ab.length?rkLista(ab.slice(0,12).map(function(z){return rpzLinhaOferta(z.x.item,z.o,z.alvo)}),true):
      rkEstado("vazio",d.ofertas.length?"Nenhuma oferta abaixo do que você pagou agora. O Radar segue consultando pela prioridade de cada produto.":"Ainda não há ofertas lidas. A rotina consulta as lojas aprovadas aos poucos (Urgente a cada 2 dias, Alta toda semana, Normal a cada 15 dias, Baixa todo mês). Nenhum preço aqui é simulado."),
      {sub:"Comparado com o último preço que você pagou (por kg nos produtos a granel). Preço do site; entrega à parte.",origem:"Fonte: catálogos públicos do "+rpzLojasCat(d)}))}
  /* Entrega 3: lista da semana por mercado (NUCLEO.rdiSemana); só leitura, sem carrinho nem compra */
  function rpzCartaoSemana(L,d){var S=NUCLEO.rdiSemana(L,d,Date.now()),cx=h("div",{class:"rac-pilha rpz-semana"});
    if(!S.total)return rkCard("Lista da semana por mercado",rkEstado("vazio","Nenhum produto perto da recompra agora. A lista aparece quando algum produto se aproxima do intervalo de sempre (precisa de 3 compras ou mais)."),{sub:"Onde está mais barato agora o que você deve comprar nos próximos dias."});
    S.lojas.forEach(function(g){cx.appendChild(h("h4",{class:"rac-t-cartao",text:"No "+g.loja+" · economia estimada "+rpzR(g.economia)}));
      cx.appendChild(rkLista(g.itens.map(function(z){var u=z.o.kg?"/kg":"";
        return {titulo:z.x.item.nome,sub:rpzR(z.o.preco)+u+" · você pagou "+rpzR(+z.x.origem.ultimo_preco)+u+" · −"+rpzR(z.economia)+u,href:"#radar/produto/"+z.x.item.id,meta:z.o.confirmada?rkSelo("ok","Mesmo produto"):rkSelo("aviso","Conferir")}}),true))});
    S.costume.forEach(function(g){cx.appendChild(h("h4",{class:"rac-t-cartao",text:(g.local==="Sem local registrado"?g.local:"No "+g.local)+" (onde você costuma comprar)"}));
      cx.appendChild(h("p",{class:"rac-t-sec",text:g.itens.map(function(z){return z.x.item.nome}).join(" · ")}))});
    var res=S.economia>0?"Economia estimada "+rpzR(S.economia)+" seguindo esta lista (uma unidade ou 1 kg de cada).":"Nenhuma oferta lida está abaixo do que você pagou para estes produtos; compre onde costuma.";
    return rkCard("Lista da semana por mercado",h("div",{class:"rac-pilha"},h("p",{class:"rac-t-texto",text:res}),cx,S.conferir?rkAlerta("aviso","Confira antes de ir",rpzQtd(S.conferir,"oferta foi associada","ofertas foram associadas")+" pelo nome e pela medida: abra o produto e toque em \"É este produto\" ou \"Não é\"."):null),
      {sub:(S.total===1?"1 produto perto":S.total+" produtos perto")+" da recompra, cada um no mercado onde está mais barato agora (ofertas lidas nos últimos "+NUCLEO.RDI_SEMANA_DIAS+" dias).",origem:"Preço padrão do site; entrega à parte. Só leitura: nada é comprado nem vai para carrinho."})}
  function rpzLojasCat(d){var n=(d.lojas||[]).filter(function(l){return l.fonte_padrao==="api"}).map(function(l){return l.nome});return n.length>1?n.slice(0,-1).join(", ")+" e "+n[n.length-1]:n[0]||"Atacadão e Sam's Club"}

  /* ---------- aba Mudanças: o vigia de preços (124/125, 02/01/2027) ----------
     O servidor lê uma vez por dia o catálogo do Confiança inteiro e as maiores promoções do Atacadão e do Sam's Club, sem IA. Aqui só se lê:
     o que mudou nos seus produtos (radar_precos), o que mudou no mercado (radar_mudancas) e as promoções de agora (radar_catalogo). */
  var RPZ_VLOJAS={confianca:"Confiança",atacadao:"Atacadão",samsclub:"Sam's Club"},RPZ_VDIAS=7;
  function rpzVigiaCarregar(){var v=RPZ.v;if(v&&(v.lendo||Date.now()-v.em<5*60e3))return;RPZ.v={lendo:true,em:Date.now(),antes:v&&v.ok?v:null};
    var desde=new Date(Date.now()-RPZ_VDIAS*864e5).toISOString(),hoje3=new Date(Date.now()-3*864e5).toISOString(),q=function(x){return Promise.resolve(x).then(rpzOk).then(function(r){return r||[]})};
    /* até 150 por loja, para uma loja com muita novidade não esconder as outras */
    var porLoja=function(fn,ordem){return Promise.all(Object.keys(RPZ_VLOJAS).map(function(k){return q(fn(k))})).then(function(ls){return [].concat.apply([],ls).sort(ordem)})};
    Promise.all([porLoja(function(k){return SB.from("radar_mudancas").select("*").eq("loja",k).gte("em",desde).lt("pct",0).order("pct").limit(150)},function(a,b){return a.pct-b.pct}),
      porLoja(function(k){return SB.from("radar_mudancas").select("*").eq("loja",k).gte("em",desde).gt("pct",0).order("pct",{ascending:false}).limit(150)},function(a,b){return b.pct-a.pct}),
      porLoja(function(k){return SB.from("radar_catalogo").select("loja,codigo,nome,url,preco,preco_normal,preco_clube,desconto_pct").eq("loja",k).gte("desconto_pct",20).gte("visto_em",hoje3).eq("disponivel",true).order("desconto_pct",{ascending:false}).limit(150)},function(a,b){return b.desconto_pct-a.desconto_pct}),
      q(SB.from("radar_varreduras").select("*").order("dia",{ascending:false}).limit(30))])
      .then(function(r){RPZ.v={ok:true,em:Date.now(),quedas:r[0],altas:r[1],promos:r[2],lidas:r[3]};if(RPZ.aba==="mudancas")rpzDesenhar()},
        function(e){rpzLog(e);var x=String(e&&e.message||"");RPZ.v={em:0,erro:/radar_(mudancas|catalogo|varreduras)/.test(x)||e&&(e.code==="42P01"||e.code==="PGRST205")?"o banco ainda não tem o vigia de preços (migration 124)":rpzTxtErro(e)};if(RPZ.aba==="mudancas")rpzDesenhar()})}
  function rpzPct(p){return (p<0?"−":"+")+String(Math.abs(Math.round(p*10)/10)).replace(".",",")+"%"}
  function rpzSeloPct(p){return rkSelo(p<0?"ok":"aviso",rpzPct(p))}
  function rpzNaLoja(url,nome){return h("a",{class:"rac-btn rac-btn--ter",href:url,target:"_blank",rel:"noopener noreferrer","aria-label":"Abrir "+nome+" na loja",text:"Abrir"})}
  /* uma lista que começa com 10 linhas e abre o resto */
  function rpzAosPoucos(linhas,chave){var n=(RPZ.vf.n||{})[chave]||10,mais=null;
    if(linhas.length>n){mais=rkBtn("sec","Mostrar mais ("+(linhas.length-n)+")");mais.onclick=function(){RPZ.vf.n=RPZ.vf.n||{};RPZ.vf.n[chave]=n+40;rpzDesenhar()}}
    return h("div",{class:"rac-pilha rpz-vigia"},rkLista(linhas.slice(0,n),true),mais)}
  function rpzMudancas(corpo,d){var v=RPZ.v,f=RPZ.vf;if(!v||v.ok&&Date.now()-v.em>5*60e3){rpzVigiaCarregar();v=RPZ.v}if(v.lendo&&v.antes)v=v.antes;
    var daLoja=function(l){return !f.loja||l===f.loja},chip=function(txt,on,fn){var b=h("button",{type:"button",class:"rac-chip","aria-pressed":on?"true":"false",text:txt});b.onclick=function(){fn();f.n={};rpzDesenhar()};return b};
    if(v.ok)rpzVigiaEstado(corpo,v);
    corpo.appendChild(h("div",{class:"rac-pilha"},h("div",{class:"rpz-chips",role:"group","aria-label":"Baixou ou subiu"},chip("Baixou",!f.alta,function(){f.alta=false}),chip("Subiu",f.alta,function(){f.alta=true})),
      h("div",{class:"rpz-chips",role:"group","aria-label":"Filtrar por loja"},[["","Todas as lojas"]].concat(Object.keys(RPZ_VLOJAS).map(function(k){return [k,RPZ_VLOJAS[k]]})).map(function(c){return chip(c[1],f.loja===c[0],function(){f.loja=c[0]})}))));
    var M=NUCLEO.rdiMudancas(rpzLista(),d,Date.now(),RPZ_VDIAS).filter(function(m){return (m.pct>0)===f.alta&&(!f.loja||m.loja===RPZ_VLOJAS[f.loja])}),verbo=f.alta?"subiu":"baixou";
    corpo.appendChild(rkCard("No que você compra",M.length?rpzAosPoucos(M.map(function(m){var u=m.kg?"/kg":"";
        return {titulo:m.x.item.nome,sub:rpzR(m.de)+" → "+rpzR(m.para)+u+" · "+m.loja+" · "+rpzData(m.em)+(m.confirmada?"":" · a conferir"),href:"#radar/produto/"+m.x.item.id,meta:rpzSeloPct(m.pct)}}),"meus"):
      rkEstado("vazio","Nenhum produto seu "+verbo+" de preço nos últimos "+RPZ_VDIAS+" dias"+(f.loja?" nesta loja":"")+"."),{sub:"Últimos "+RPZ_VDIAS+" dias, contra a leitura anterior da mesma loja. Maior variação primeiro."}));
    if(v.lendo){corpo.appendChild(rkEstado("carregando","Lendo as mudanças do mercado…"));return}
    if(v.erro){var t=rkBtn("sec","Tentar de novo");t.onclick=function(){RPZ.v=null;rpzDesenhar()};corpo.appendChild(rkEstado("erro","Não consegui ler as mudanças do mercado ("+v.erro+").",t));return}
    var vistos={},G=(f.alta?v.altas:v.quedas).filter(function(m){var k=m.loja+"/"+m.codigo;if(+m.pct>0!==f.alta||!daLoja(m.loja)||vistos[k])return false;vistos[k]=1;return true});
    corpo.appendChild(rkCard("No mercado inteiro",G.length?rpzAosPoucos(G.map(function(m){return {titulo:m.nome,sub:rpzR(m.de)+" → "+rpzR(m.para)+" · "+(RPZ_VLOJAS[m.loja]||m.loja)+" · "+rpzData(m.em),meta:h("span",{class:"rpz-acoes"},rpzSeloPct(+m.pct),rpzNaLoja(m.url,m.nome))}}),"mercado"):
      rkEstado("vazio",v.lidas.length?"Nenhuma mudança de 5% ou mais nos últimos "+RPZ_VDIAS+" dias"+(f.loja?" nesta loja":"")+". A comparação começa na segunda leitura.":"O vigia ainda não fez a primeira leitura. Ele lê as lojas de madrugada, das 5h às 7h."),
      {sub:"Mudanças de 5% ou mais, inclusive do que você nunca comprou.",origem:"Confiança: catálogo inteiro. Atacadão e Sam's Club: só as 250 maiores promoções do dia."}));
    if(!f.alta){var P=v.promos.filter(function(p){return daLoja(p.loja)});
      corpo.appendChild(rkCard("Em promoção agora",P.length?rpzAosPoucos(P.map(function(p){return {titulo:p.nome,sub:"de "+rpzR(p.preco_normal)+" por "+rpzR(p.preco)+(p.preco_clube?" · Clube "+rpzR(p.preco_clube):"")+" · "+(RPZ_VLOJAS[p.loja]||p.loja),meta:h("span",{class:"rpz-acoes"},rpzSeloPct(-p.desconto_pct),rpzNaLoja(p.url,p.nome))}}),"promos"):
        rkEstado("vazio","Nenhuma promoção de 20% ou mais na última leitura"+(f.loja?" desta loja":"")+"."),{sub:"Desconto de 20% ou mais sobre o preço \"de\" que a própria loja informa.",origem:"Preço do site, sem entrega. O da loja física pode ser outro."}))}}
  /* quando cada loja foi lida; loja que recusou ou parou há 2 dias aparece como aviso */
  function rpzVigiaEstado(corpo,v){var ult={},bom={};v.lidas.forEach(function(l){if(!ult[l.loja])ult[l.loja]=l;if(!bom[l.loja]&&l.terminada_em&&!l.parada)bom[l.loja]=l});
    var ks=Object.keys(RPZ_VLOJAS).filter(function(k){return ult[k]}),ruins=ks.filter(function(k){return ult[k].parada||!bom[k]&&ult[k].terminada_em||bom[k]&&Date.now()-Date.parse(bom[k].terminada_em)>2*864e5});
    if(!ks.length)return;
    if(ruins.length)corpo.appendChild(rkAlerta("aviso","Leitura incompleta: "+ruins.map(function(k){return RPZ_VLOJAS[k]}).join(", "),ruins.map(function(k){return RPZ_VLOJAS[k]+": "+(ult[k].parada==="recusada"?"a loja recusou a leitura":"a leitura parou no meio")+(bom[k]?"; a última completa foi em "+rpzData(bom[k].dia):"")}).join(". ")+". O vigia tenta de novo na próxima madrugada."));
    corpo.appendChild(h("p",{class:"rac-t-legenda rpz-vigia-lido",text:"Última leitura: "+ks.map(function(k){var l=ult[k];return RPZ_VLOJAS[k]+" "+rpzData(l.dia)+" ("+(+l.linhas).toLocaleString("pt-BR")+" produtos"+(l.terminada_em?"":", lendo")+")"}).join(" · ")}))}
  /* uma oferta em lista: produto, loja, preço e a comparação; "provável" pede conferência */
  function rpzLinhaOferta(it,o,alvo){var u=o.kg?"/kg":"",c=alvo?"abaixo do seu preço-alvo ("+rpzR(alvo)+")":o.pct!=null?(o.pct<0?String(-o.pct).replace(".",",")+"% abaixo":"+"+String(o.pct).replace(".",",")+"% acima")+" do que você pagou":"sem compra para comparar";
    return {titulo:it.nome,sub:rpzR(o.preco)+u+" no "+o.loja+" · "+c+" · "+rpzData(o.em),href:"#radar/produto/"+it.id,meta:o.confirmada?rkSelo("ok","Mesmo produto"):rkSelo("aviso","Conferir")}}

  /* aba Produtos: lista com prioridade, busca e filtros; cadastro por nome ou link */
  var RPZ_VISOES=[["caro","Pagou mais caro"],["recompra","Perto da recompra"]];
  function rpzProdutos(corpo,d){var sb=RPZ.sub;RPZ.sub=null;
    if(sb==="conferir"){RPZ.f.conferir=true;RPZ.f.visao=""}else if(sb==="caro"||sb==="recompra"){RPZ.f.visao=sb;RPZ.f.conferir=false;RPZ.f.removidos=false;RPZ.f.prio=""}else if(sb==="todos"){RPZ.f.visao="";RPZ.f.conferir=false;RPZ.f.removidos=false;RPZ.f.prio=""}
    if(RPZ.novo)corpo.appendChild(rpzFormNovo());
    if(!d.itens.length&&!RPZ.novo){rpzVazio(corpo);return}
    var busca=h("input",{type:"search",class:"rac-campo-entrada",id:"rpz-busca",placeholder:"Buscar produto",value:RPZ.f.busca,"aria-label":"Buscar produto"});
    busca.oninput=function(){RPZ.f.busca=busca.value;RPZ.f.n=60;var c=RPZ.raiz.querySelector(".rpz-res");if(c){c.innerHTML="";c.appendChild(rpzResultado())}};
    var chips=h("div",{class:"rpz-chips",role:"group","aria-label":"Filtrar por prioridade"},[["","Todas"]].concat(NUCLEO.RDI_PRIORIDADES.map(function(p){return [p,NUCLEO.RDI_ROTULO[p]]})).map(function(c){
      var b=h("button",{type:"button",class:"rac-chip","aria-pressed":RPZ.f.prio===c[0]?"true":"false",text:c[1]});b.onclick=function(){RPZ.f.prio=c[0];RPZ.f.n=60;rpzDesenhar()};return b}));
    var conf=h("button",{type:"button",class:"rac-chip","aria-pressed":RPZ.f.conferir?"true":"false",text:"A conferir"});conf.onclick=function(){RPZ.f.conferir=!RPZ.f.conferir;rpzDesenhar()};
    var fora=h("button",{type:"button",class:"rac-chip","aria-pressed":RPZ.f.removidos?"true":"false",text:"Fora do Radar"});fora.onclick=function(){RPZ.f.removidos=!RPZ.f.removidos;rpzDesenhar()};
    RPZ_VISOES.forEach(function(v){var b=h("button",{type:"button",class:"rac-chip","aria-pressed":RPZ.f.visao===v[0]?"true":"false",text:v[1]});b.onclick=function(){RPZ.f.visao=RPZ.f.visao===v[0]?"":v[0];RPZ.f.n=60;rpzDesenhar()};chips.appendChild(b)});
    chips.appendChild(conf);chips.appendChild(fora);
    corpo.appendChild(rkCard(null,h("div",{class:"rac-pilha rpz-filtros"},h("div",{class:"rac-campo"},h("label",{class:"rac-campo-rotulo","for":"rpz-busca",text:"Buscar"}),busca),chips),{}));
    corpo.appendChild(h("div",{class:"rpz-res"},rpzResultado()))}
  function rpzResultado(){var L=rpzLista({prio:RPZ.f.prio,busca:RPZ.f.busca,conferir:RPZ.f.conferir,removidos:RPZ.f.removidos}),vi=RPZ.f.visao,sub="Ordem: prioridade, favoritos e o que você mais gasta.",det=null;
    if(vi==="caro"){L=NUCLEO.rdiHoje(L).pagouMais;sub="Última compra 10% ou mais acima da média das anteriores, na mesma unidade; maior diferença primeiro.";det=rpzSubCaro}
    else if(vi==="recompra"){L=NUCLEO.rdiHoje(L).acabando;sub="Pelo intervalo entre as suas compras (3 compras ou mais); o mais próximo primeiro. Não diz quanto sobrou em casa.";det=rpzSubRecompra}
    if(!L.length)return rkEstado("vazio",RPZ.f.removidos?"Nenhum produto fora do Radar.":vi==="caro"?"Nenhum produto com a última compra bem acima da média.":vi==="recompra"?"Nada perto da recompra agora.":"Nenhum produto com esses filtros.");
    var mais=null;if(L.length>RPZ.f.n){mais=rkBtn("sec","Mostrar mais ("+(L.length-RPZ.f.n)+")");mais.onclick=function(){RPZ.f.n+=120;rpzDesenhar()}}
    return rkCard(L.length+(L.length===1?" produto":" produtos"),h("div",{class:"rac-pilha"},rkLista(L.slice(0,RPZ.f.n).map(function(x){return rpzLinha(x,det?det(x):null)})),mais),{sub:sub})}
  function rpzFormNovo(){var n=RPZ.novo,err=h("p",{class:"rac-campo-ajuda rpz-erro",role:"alert"});
    var nome=h("input",{class:"rac-campo-entrada",id:"rpz-novo-nome",type:"text",maxlength:"160",value:n.nome}),link=h("input",{class:"rac-campo-entrada",id:"rpz-novo-link",type:"url",inputmode:"url",maxlength:"2000",value:n.link,placeholder:"https://…"});
    nome.oninput=function(){n.nome=nome.value};link.oninput=function(){n.link=link.value};
    var salvar=rkBtn("pri","Adicionar ao Radar"),cancelar=rkBtn("ter","Cancelar");cancelar.onclick=function(){RPZ.novo=null;rpzDesenhar()};
    salvar.onclick=function(){var v=NUCLEO.rdiValidar({nome:n.nome});if(!v.ok){err.textContent=v.erro;nome.focus();return}var u=n.link.trim()?NUCLEO.rdUrlOk(n.link):null;
      if(u&&!u.ok){err.textContent=u.motivo;link.focus();return}salvar.disabled=true;err.textContent="";var id=rpzUuid(),idf=NUCLEO.rdiIdentificar(v.campos.nome,"un");
      Promise.resolve(SB.from("radar_itens").insert(Object.assign({id:id,nome:v.campos.nome,origem:"monitorado"},idf))).then(rpzOk).then(function(){if(!u)return null;
          return Promise.resolve(SB.from("radar_lojas").select("*")).then(rpzOk).then(function(lojas){return rtOfertaComLoja(SB,{item_id:id,url:u.url},lojas||[])})})
        .then(function(){RPZ.novo=null;RPZ.msg={tipo:"ok",titulo:"Produto adicionado",texto:u?"O link ficou guardado como oferta a conferir (a leitura automática da loja depende do teste técnico).":"Defina a prioridade e o preço-alvo na ficha."};rpzRecarregar();rpzIr("produto",id)},
          function(e){salvar.disabled=false;rpzLog(e);err.textContent="Não consegui adicionar: "+rpzTxtErro(e)+". O que você digitou continua aqui."})};
    return rkCard("Novo produto",h("div",{class:"rac-pilha"},h("div",{class:"rac-campo"},h("label",{class:"rac-campo-rotulo","for":"rpz-novo-nome",text:"Nome do produto"}),nome,h("span",{class:"rac-campo-ajuda",text:"Com marca e tamanho, se souber (ex.: Café Pilão 500 g)."})),
      h("div",{class:"rac-campo"},h("label",{class:"rac-campo-rotulo","for":"rpz-novo-link",text:"Link do anúncio (opcional)"}),link,h("span",{class:"rac-campo-ajuda",text:"Pelo iPhone: use o atalho \"RAC Radar\" no botão Compartilhar (veja Ajustes)."})),
      err,h("div",{class:"rpz-acoes"},salvar,cancelar)),{classe:"rpz-form"})}

  /* ficha do produto: prioridade (sua × sugerida), preço-alvo, favorito, o que você pagou (histórico), dados do produto e equivalência */
  function rpzFicha(corpo,d){var it=rpzAchar(d.itens,RPZ.sub);if(!it){corpo.appendChild(rkEstado("erro","Produto não encontrado no Radar.",rkLink("sec","Ver todos os produtos","#radar/produtos")));return}
    var origens=d.origens.filter(function(o){return o.item_id===it.id}).sort(function(a,b){return (+b.gasto_total||0)-(+a.gasto_total||0)}),o=origens[0]||null,ef=NUCLEO.rdiEfetiva(it),manual=NUCLEO.RDI_PRIORIDADES.indexOf(it.prioridade_manual)>=0;
    var fav=rkBtn("ter",it.favorito?"★ Favorito":"☆ Favoritar",{"aria-pressed":it.favorito?"true":"false"});fav.onclick=function(){rpzGravar(it,{favorito:!it.favorito})};
    corpo.appendChild(h("div",{class:"rpz-voltar"},rkLink("ter","‹ Produtos","#radar/produtos")));
    var fora=it.removido_em||it.ativo===false;
    corpo.appendChild(rkCard(it.nome,h("div",{class:"rac-pilha"},h("div",{class:"rpz-selos"},rpzSelo(ef,manual),fora?rkSelo("neutro","Fora do Radar"):null,it.identificacao==="conferir"?rkSelo("aviso","A conferir"):null),
      h("p",{class:"rac-t-sec",text:[it.categoria||(o&&o.categoria),it.marca,it.medida_valor?(+it.medida_valor)+" "+it.medida_unidade:null,it.qtd_embalagem?it.qtd_embalagem+" un":null,it.venda_por_kg?"vendido por kg":null].filter(Boolean).join(" · ")||"Sem categoria"})),{acao:fav}));
    if(fora){var volta=rkBtn("pri","Voltar ao Radar");volta.onclick=function(){rpzGravar(it,{removido_em:null,ativo:true},"Produto de volta ao Radar.")};corpo.appendChild(rkAlerta("info","Este produto está fora do Radar","As compras e o histórico continuam guardados.",volta))}
    corpo.appendChild(rpzCartaoPrioridade(it,ef,manual));
    corpo.appendChild(rpzCartaoAlvo(it,o));
    corpo.appendChild(rpzCartaoPago(it,o,origens));
    corpo.appendChild(rpzCartaoOfertas(it,o,d));
    corpo.appendChild(rpzCartaoBusca(it,o));
    corpo.appendChild(rpzCartaoDados(it));
    corpo.appendChild(rpzCartaoEquiv(it,d));
    if(!fora){var sair=rkBtn("perigo","Tirar do Radar");sair.onclick=function(){if(!confirm("Tirar \""+it.nome+"\" do Radar? As compras e o histórico continuam guardados; dá para trazer de volta em Produtos → Fora do Radar."))return;
      rpzGravar(it,{removido_em:new Date().toISOString(),ativo:false},"Produto fora do Radar. As compras continuam na Central.")};
      corpo.appendChild(h("div",{class:"rpz-acoes rpz-rodape"},sair))}}
  /* Entrega 3: busca geral (SerpApi / Google Shopping) para UM produto, reaproveitando a aba Descobrir do Radar clássico (rtMontarOfertas, js/radar.js):
     só o dono (a função recusa a casa); sob demanda (nunca na rotina: a prova de conceito achou 93% de anúncios de outro produto em supermercado);
     cada busca gasta 1 da cota gratuita (limite interno de 200 por mês e 20 por dia, reservado no banco, 048). Abre só quando o dono expande. */
  function rpzCartaoBusca(it,o){var tit="Outras lojas da internet",sub="Busca no Google Shopping (pelo serviço SerpApi), só quando você pedir.";
    if(PAPEL==="casa")return rkCard(tit,rkEstado("vazio","Só o dono da conta faz esta busca (ela usa a cota gratuita do serviço). As ofertas que ele acompanhar aparecem acima, em \"Ofertas nas lojas\"."),{sub:sub});
    var alvo=h("div",{class:"rpz-busca"}),rec=rkRecolher("Procurar este produto na internet","cada busca usa 1 das 200 consultas gratuitas do mês",alvo,false),aberto=false;
    rec.addEventListener("toggle",function(){if(!rec.open||aberto)return;aberto=true;alvo.appendChild(rkEstado("carregando","Abrindo a busca…"));
      var pago=o&&+o.ultimo_preco>0?{unitario:+o.ultimo_preco,unidade:o.unidade||"un",data:o.ultima_compra||null}:null;
      Promise.resolve().then(function(){if(typeof window.rtMontarOfertas!=="function")throw new Error("módulo da busca indisponível");return window.rtMontarOfertas(alvo,SB,EU,it.id,pago)})
        .catch(function(e){aberto=false;rpzLog(e);alvo.innerHTML="";alvo.appendChild(rkEstado("erro","Não consegui abrir a busca: "+rpzTxtErro(e)+". Feche e abra de novo para tentar."))})});
    return rkCard(tit,h("div",{class:"rac-pilha"},h("p",{class:"rac-t-sec",text:"Em produtos de supermercado a busca costuma trazer muitos anúncios de outro produto: confira cada um. \"Acompanhar\" guarda a oferta como a conferir; nada é comprado."}),rec),{sub:sub,origem:"Preço do anúncio, não confirmado na loja; entrega à parte."})}
  /* ofertas das lojas de catálogo: preço, comparação e a conferência "É este produto" / "Não é" (só o dono ou a casa confirmam; a regra nunca confirma sozinha sem EAN) */
  function rpzCartaoOfertas(it,o,d){var l=NUCLEO.rdiOfertas(it,o,d.ofertas,d.precos,d.lojas),cons=it.venda_por_kg||+it.medida_valor>0||!!it.gtin;
    if(!l.length)return rkCard("Ofertas nas lojas",rkEstado("vazio",cons?(it.proxima_consulta_em?"Nenhuma oferta igual achada na última consulta. Próxima consulta: "+rpzData(it.proxima_consulta_em)+".":"Ainda não consultado. A rotina consulta pela prioridade, poucos produtos por vez."):
      "Este produto não é consultado: falta a medida (g ou ml), o código de barras ou \"vendido por kg\" em Dados do produto. Sem isso, o Radar não compara sem chute."),{});
    var lista=rkLista(l.map(function(x){var u=x.kg?"/kg":"",b=[];
      if(!x.confirmada){var sim=rkBtn("sec","É este produto"),nao=rkBtn("ter","Não é");sim.onclick=function(){rpzEquivOferta(x.oferta,"confirmada")};nao.onclick=function(){rpzEquivOferta(x.oferta,"rejeitada")};b=[sim,nao]}
      var abrir=x.oferta.url?h("a",{class:"rac-btn rac-btn--ter",href:x.oferta.url,target:"_blank",rel:"noopener noreferrer",text:"Abrir na loja"}):null;
      return {titulo:x.loja+": "+(x.preco!=null?rpzR(x.preco)+u:"sem preço lido")+(x.disponivel?"":" · indisponível"),
        sub:[x.pct!=null?(x.pct<0?String(-x.pct).replace(".",",")+"% abaixo":"+"+String(x.pct).replace(".",",")+"% acima")+" do que você pagou":null,x.anterior!=null&&x.preco!=null&&x.anterior!==x.preco?"antes "+rpzR(x.anterior)+u:null,"lido em "+rpzData(x.em),x.confirmada?"mesmo produto":"confira se é o mesmo produto"].filter(Boolean).join(" · "),
        meta:h("span",{class:"rpz-acoes"},x.confirmada?rkSelo("ok","Mesmo produto"):rkSelo("aviso","Conferir"),abrir,b[0]||null,b[1]||null)}}),true);
    return rkCard("Ofertas nas lojas",h("div",{class:"rpz-ofertas"},lista),{sub:"Preço do site; entrega à parte. O push só sai para oferta confirmada como o mesmo produto.",origem:"Fonte: catálogos públicos do "+rpzLojasCat(d)})}
  /* grava a decisão do dono (ou da casa) sobre a oferta; devolve os campos de antes, para "Desfazer" na fila */
  function rpzEquivGravar(of,eq,onde){var agora=new Date().toISOString(),antes={equivalencia:of.equivalencia,equivalencia_origem:of.equivalencia_origem||"regra",confirmada_em:of.confirmada_em||null,evidencias:Array.isArray(of.evidencias)?of.evidencias:[]};
    var ev=antes.evidencias.concat([{tipo:"dono",texto:(eq==="confirmada"?"conferido na ":"recusado na ")+(onde||"tela do Radar"),em:agora}]).slice(-20);
    var campos=eq==="confirmada"?{equivalencia:"confirmada",equivalencia_origem:"dono",confirmada_em:agora,evidencias:ev}:{equivalencia:"rejeitada",equivalencia_origem:"dono",evidencias:ev};
    return rpzEquivAplicar(of,campos).then(function(){return antes})}
  function rpzEquivAplicar(of,campos){return Promise.resolve(SB.from("radar_ofertas").update(campos).eq("id",of.id)).then(rpzOk).then(function(){Object.keys(campos).forEach(function(k){of[k]=campos[k]})})}
  function rpzEquivOferta(of,eq){if(eq==="rejeitada"&&!confirm("Esta oferta não é o mesmo produto? Ela sai da tela e não volta a ser sugerida."))return;
    rpzEquivGravar(of,eq).then(function(){
        RPZ.msg={tipo:"ok",titulo:eq==="confirmada"?"Oferta confirmada":"Oferta recusada",texto:eq==="confirmada"?"Quando o preço desta loja cair, o aviso pode ir por push.":"O Radar não volta a sugerir este anúncio para este produto."};rpzDesenhar()},
      function(e){rpzLog(e);RPZ.msg={tipo:"erro",titulo:"Não consegui salvar",texto:rpzTxtErro(e)+". Nada foi alterado."};rpzDesenhar()})}
  /* Entrega 4: fila "Confirmar ofertas", uma por vez (É este / Não é / Pular), com Desfazer da última decisão. Pulados só nesta visita. */
  function rpzConfirmar(corpo,d){var F=NUCLEO.rdiFilaConfirmar(rpzLista(),d),pend=F.filter(function(f){return !RPZ.pulados[f.o.oferta.id]}),ud=RPZ.desfazer;
    if(ud){var bd=rkBtn("sec","Desfazer");bd.onclick=function(){if(RPZ.gravando)return;RPZ.gravando=true;bd.setAttribute("aria-busy","true");
        rpzEquivAplicar(ud.of,ud.antes).then(function(){RPZ.desfazer=null;RPZ.gravando=false;delete RPZ.pulados[ud.of.id];rpzDesenhar()},function(e){RPZ.gravando=false;rpzLog(e);RPZ.msg={tipo:"erro",titulo:"Não consegui desfazer",texto:rpzTxtErro(e)+"."};rpzDesenhar()})};
      corpo.appendChild(rkAlerta(ud.eq==="confirmada"?"ok":"info",(ud.eq==="confirmada"?"Confirmada: ":"Recusada: ")+ud.nome,ud.eq==="confirmada"?"Quando o preço desta loja cair, o aviso pode ir para o celular.":"O Radar não volta a sugerir este anúncio para este produto.",bd))}
    var volta=rkLink("ter","Voltar para Hoje","#radar/hoje");
    if(!F.length){corpo.appendChild(rkEstado("vazio","Nenhuma oferta para confirmar agora. Quando a rotina achar ofertas novas nas lojas, elas aparecem aqui.",volta));return}
    if(!pend.length){var rev=rkBtn("sec","Ver as puladas de novo");rev.onclick=function(){RPZ.pulados={};rpzDesenhar()};
      corpo.appendChild(rkEstado("vazio",(F.length===1?"Você pulou a última oferta.":"Você pulou as "+F.length+" ofertas restantes."),h("div",{class:"rpz-acoes"},rev,volta)));return}
    var f=pend[0],x=f.x,o=f.o,it=x.item,og=x.origem,u=o.kg?"/kg":"",of=o.oferta;
    var pago=og&&og.ultimo_preco!=null?"Você pagou "+rpzR(og.ultimo_preco)+rpzUn(og.unidade)+" em "+rpzData(og.ultima_compra)+(og.ultimo_local?" ("+NUCLEO.cuSemCidade(og.ultimo_local)+")":""):"Sem compra registrada";
    var med=it.venda_por_kg?"vendido por kg":+it.medida_valor>0?String(it.medida_valor).replace(".",",")+" "+it.medida_unidade:null;
    var tit=NUCLEO.rdiTituloDoLink(of.url),porque=(Array.isArray(of.evidencias)?of.evidencias:[]).filter(function(e){return e&&e.tipo==="regra"&&e.texto}).slice(-1)[0];
    var cmp=o.pct!=null?(o.pct<0?String(-o.pct).replace(".",",")+"% abaixo":o.pct>0?String(o.pct).replace(".",",")+"% acima":"mesmo preço")+" do que você pagou":null;
    var seu=h("section",{class:"rpz-fila-lado","aria-label":"Seu produto"},h("span",{class:"rac-t-rotulo",text:"Seu produto"}),h("b",{class:"rac-t-cartao",text:it.nome}),
      med?h("span",{class:"rac-t-sec",text:med}):null,h("span",{class:"rac-t-sec",text:pago}));
    var anu=h("section",{class:"rpz-fila-lado","aria-label":"Anúncio na loja"},h("span",{class:"rac-t-rotulo",text:"Anúncio no "+o.loja}),
      h("b",{class:"rac-t-cartao",text:tit||"Anúncio sem nome no link"}),
      h("span",{class:"rpz-fila-preco"},h("b",{class:"rac-t-num",text:o.preco!=null?rpzR(o.preco)+u:"sem preço lido"}),cmp?h("span",{class:"rac-t-sec",text:" · "+cmp}):null),
      o.preco!=null&&!o.disponivel?rkSelo("neutro","Indisponível na última leitura"):null,
      porque?h("span",{class:"rac-t-sec",text:"Por que o Radar sugeriu: "+porque.texto+"."}):null,
      of.url?h("a",{class:"rac-btn rac-btn--ter",href:of.url,target:"_blank",rel:"noopener noreferrer",text:"Abrir na loja para conferir"}):null);
    var sim=rkBtn("pri","É este"),nao=rkBtn("sec","Não é"),pul=rkBtn("ter","Pular");
    var decidir=function(eq,btn){if(RPZ.gravando)return;RPZ.gravando=true;btn.setAttribute("aria-busy","true");sim.disabled=nao.disabled=pul.disabled=true;
      rpzEquivGravar(of,eq,"fila Confirmar ofertas").then(function(antes){RPZ.gravando=false;RPZ.desfazer={of:of,antes:antes,eq:eq,nome:it.nome};rpzDesenhar()},
        function(e){RPZ.gravando=false;rpzLog(e);RPZ.msg={tipo:"erro",titulo:"Não consegui salvar",texto:rpzTxtErro(e)+". Nada foi alterado."};rpzDesenhar()})};
    sim.onclick=function(){decidir("confirmada",sim)};nao.onclick=function(){decidir("rejeitada",nao)};
    pul.onclick=function(){RPZ.pulados[of.id]=true;RPZ.desfazer=null;rpzDesenhar()};
    corpo.appendChild(rkCard("Confirmar ofertas",h("div",{class:"rac-pilha"},
      h("p",{class:"rac-t-sec rpz-fila-conta",text:(pend.length===1?"Falta 1 oferta":"Faltam "+pend.length+" ofertas")+(F.length>pend.length?" · "+(F.length-pend.length)+" pulada(s)":"")}),
      h("div",{class:"rpz-fila-par"},seu,anu),h("div",{class:"rpz-fila-acoes"},sim,nao,pul)),
      {sub:"É o mesmo produto, na mesma medida? Na dúvida, abra na loja ou pule. Primeiro as ofertas mais baratas que o que você pagou.",origem:"Nada é comprado. \"Não é\" tira o anúncio da lista deste produto para sempre; dá para desfazer logo depois."}));
    corpo.appendChild(h("p",null,volta))}
  function rpzCartaoPrioridade(it,ef,manual){
    var grupo=h("div",{class:"rpz-chips",role:"group","aria-label":"Sua prioridade"},NUCLEO.RDI_PRIORIDADES.map(function(p){var b=h("button",{type:"button",class:"rac-chip","aria-pressed":it.prioridade_manual===p?"true":"false",text:NUCLEO.RDI_ROTULO[p]});
      b.onclick=function(){rpzGravar(it,{prioridade_manual:p},"Prioridade: "+NUCLEO.RDI_ROTULO[p]+".")};return b}));
    var sug=it.prioridade_sugerida?NUCLEO.RDI_ROTULO[it.prioridade_sugerida]:null,auto=null;
    if(manual){auto=rkBtn("ter","Seguir a sugestão"+(sug?" ("+sug+")":""));auto.onclick=function(){rpzGravar(it,{prioridade_manual:null},"A prioridade volta a seguir a sugestão.")}}
    return rkCard("Prioridade",h("div",{class:"rac-pilha"},h("p",{class:"rac-t-texto",text:manual?"Sua escolha: "+NUCLEO.RDI_ROTULO[ef]+". A sugestão nunca troca a sua escolha.":"Seguindo a sugestão: "+NUCLEO.RDI_ROTULO[ef]+"."}),
      h("p",{class:"rac-t-sec",text:"Sugestão: "+(sug||"—")+(it.prioridade_motivo?" — "+it.prioridade_motivo:"")}),grupo,auto),{sub:"Urgente e Pausada são só escolha sua. A consulta das lojas segue esta prioridade: Urgente a cada 2 dias, Alta toda semana, Normal a cada 15 dias, Baixa todo mês, Pausada nunca."})}
  function rpzCartaoAlvo(it,o){var s=NUCLEO.rdiAlvoSugerido(o),err=h("p",{class:"rac-campo-ajuda rpz-erro",role:"alert"});
    var inp=h("input",{class:"rac-campo-entrada",id:"rpz-alvo",type:"text",inputmode:"decimal",maxlength:"10",placeholder:"ex.: 7,99",value:it.preco_alvo!=null?String(it.preco_alvo).replace(".",","):""});
    var salvar=rkBtn("sec","Salvar preço-alvo");salvar.onclick=function(){var v=NUCLEO.rdiValidar({preco_alvo:inp.value});if(!v.ok){err.textContent=v.erro;return}rpzGravar(it,{preco_alvo:v.campos.preco_alvo},v.campos.preco_alvo?"Preço-alvo salvo.":"Preço-alvo removido.")};
    var usar=null;if(s&&+it.preco_alvo!==s.valor){usar=rkBtn("ter","Usar "+rpzR(s.valor));usar.onclick=function(){rpzGravar(it,{preco_alvo:s.valor},"Preço-alvo salvo.")}}
    return rkCard("Preço-alvo",h("div",{class:"rac-pilha"},h("p",{class:"rac-t-texto",text:it.preco_alvo!=null?"Atual: "+rpzR(it.preco_alvo)+(o?rpzUn(o.unidade):""):"Sem preço-alvo."}),
      s?h("p",{class:"rac-t-sec",text:"Sugestão: "+rpzR(s.valor)+rpzUn(s.unidade)+", o menor preço que você já pagou"+(s.data?" (em "+rpzData(s.data)+")":"")+". Só vale se você usar."}):null,
      h("div",{class:"rac-campo"},h("label",{class:"rac-campo-rotulo","for":"rpz-alvo",text:"Preço-alvo (R$, na mesma unidade da compra)"}),inp),err,h("div",{class:"rpz-acoes"},salvar,usar)),{sub:"Abaixo dele, o alerta sempre avisa (push na hora; na prioridade Baixa, só na tela)."})}
  function rpzCartaoPago(it,o,origens){if(!o)return rkCard("O que você pagou",rkEstado("vazio","Nenhuma compra deste produto na Central de Compras."),{});
    var pm=NUCLEO.rdiPagouMais(o),ac=NUCLEO.rdiAcabando(o,hojeISO()),u=rpzUn(o.unidade);
    var k=h("div",{class:"rac-grade rpz-kpis"},rkKpi({alvo:".rpz-hist",rotulo:"Último pago",valor:rpzR(o.ultimo_preco)+u,destaque:true,apoio:rpzData(o.ultima_compra)+(o.ultimo_local?" · "+NUCLEO.cuSemCidade(o.ultimo_local):"")}),
      rkKpi({alvo:".rpz-hist",rotulo:"Menor pago",valor:rpzR(o.menor_preco)+u,sec:true,apoio:o.menor_data?rpzData(o.menor_data):null}),rkKpi({alvo:".rpz-hist",rotulo:"Médio",valor:rpzR(o.preco_medio)+u,sec:true}),
      rkKpi({alvo:".rpz-hist",rotulo:"Maior pago",valor:rpzR(o.maior_preco)+u,sec:true}),rkKpi({alvo:".rpz-hist",rotulo:"Compras",valor:o.compras,sec:true,apoio:o.intervalo_dias?"a cada ~"+o.intervalo_dias+" dias":null}),rkKpi({alvo:".rpz-hist",rotulo:"Gasto total",valor:rpzR(o.gasto_total),sec:true}));
    var p=h("div",{class:"rac-pilha"},k);
    if(pm)p.appendChild(rkAlerta("aviso","Pagou mais caro que o normal","A última compra saiu "+pm.pct+"% acima da média das anteriores ("+rpzR(pm.media)+u+")."));
    if(ac)p.appendChild(rkAlerta("info","Perto da recompra","Você costuma comprar a cada "+ac.intervalo+" dias"+(ac.dias>0?"; faltam uns "+ac.dias+".":".")));
    var hist=h("div",{class:"rpz-hist"});p.appendChild(hist);rpzHistorico(hist,origens);
    return rkCard("O que você pagou",p,{sub:origens.length>1?"Soma de "+origens.length+" nomes da Central juntados neste produto; o resumo usa o principal.":null,origem:"Fonte: Central de Compras"+(o.sincronizado_em?" · resumo de "+rpzData(o.sincronizado_em):"")})}
  /* histórico de cada compra, lido da Central (sem a Central, fica só o resumo acima) */
  function rpzHistorico(alvo,origens){var ch={};origens.forEach(function(o){ch[o.chave]=1});
    function desenhar(linhas){alvo.innerHTML="";var l=(linhas||[]).filter(function(x){return ch[NUCLEO.pcChave(x.produto)]}),dp=l.length?NUCLEO.mkcProduto(l):null,b=dp&&dp.unidades[0];
      if(!b){alvo.appendChild(rkEstado("vazio","O histórico de cada compra aparece quando a Central de Compras responde."));return}
      var ult=b.historico.slice(-12),u=rpzUn(b.unidade);
      alvo.appendChild(h("h4",{class:"rac-t-cartao",text:"Preço por compra ("+(b.unidade==="kg"?"por kg":b.unidade==="l"?"por litro":"por unidade")+")"}));
      alvo.appendChild(rsColunas(ult.map(function(x){return {nome:rpzData(x.data),cima:rpzData(x.data).slice(0,5),baixo:NUCLEO.cuSemCidade(x.mercado||"").slice(0,10)}}),ult.map(function(x){return x.unitario}),
        function(v){return NUCLEO.ccrBRL(v).replace("R$ ","")},function(i,v){var x=ult[i];return [rpzData(x.data)+" · "+NUCLEO.cuSemCidade(x.mercado||""),NUCLEO.ccrBRL(v)+u+" · "+x.quantidade+" "+x.unidade]}));
      alvo.appendChild(rkLista(b.historico.slice().reverse().slice(0,30).map(function(x){return {titulo:rpzR(x.unitario)+u+" · "+rpzData(x.data),sub:NUCLEO.cuSemCidade(x.mercado||"")+" · "+x.quantidade+" "+x.unidade+" · total "+rpzR(x.total)}}),true))}
    if(RPZ.central){desenhar(RPZ.central);return}
    alvo.appendChild(rkEstado("carregando","Lendo as compras na Central…"));
    rpzLinhasCentral().then(function(l){RPZ.central=l;desenhar(l)},function(){alvo.innerHTML="";alvo.appendChild(rkEstado("aviso","A Central não respondeu agora; o resumo acima é o último guardado pelo Radar."))})}
  function rpzCartaoDados(it){var err=h("p",{class:"rac-campo-ajuda rpz-erro",role:"alert"}),c={};
    function campo(k,rot,opc){opc=opc||{};var i=h("input",{class:"rac-campo-entrada",id:"rpz-d-"+k,type:"text",maxlength:String(opc.max||120),inputmode:opc.num?"decimal":null,value:it[k]==null?"":String(it[k]).replace(".",opc.num?",":".")});c[k]=i;
      return h("div",{class:"rac-campo"},h("label",{class:"rac-campo-rotulo","for":"rpz-d-"+k,text:rot}),i,opc.ajuda?h("span",{class:"rac-campo-ajuda",text:opc.ajuda}):null)}
    var un=h("select",{class:"rac-campo-entrada",id:"rpz-d-medida_unidade"},h("option",{value:"",text:"—"}),h("option",{value:"g",text:"g"}),h("option",{value:"ml",text:"ml"}));un.value=it.medida_unidade||"";
    var salvar=rkBtn("sec","Salvar dados"),certo=it.identificacao==="conferir"?rkBtn("ter","Está certo"):null;
    salvar.onclick=function(){var v=NUCLEO.rdiValidar({nome:c.nome.value,marca:c.marca.value,categoria:c.categoria.value,medida_valor:c.medida_valor.value,medida_unidade:un.value,qtd_embalagem:c.qtd_embalagem.value,gtin:c.gtin.value});
      if(!v.ok){err.textContent=v.erro;return}err.textContent="";rpzGravar(it,Object.assign(v.campos,{identificacao:"confirmada"}),"Dados do produto salvos.")};
    if(certo)certo.onclick=function(){rpzGravar(it,{identificacao:"confirmada"},"Identificação confirmada.")};
    return rkRecolher("Dados do produto",it.identificacao==="conferir"?rkSelo("aviso","A conferir"):null,h("div",{class:"rac-pilha"},
      h("p",{class:"rac-t-sec",text:"Lidos do nome da compra, sem nada inventado. Corrija o que estiver errado: medida e embalagem decidem quais anúncios são o mesmo produto (500 g nunca é comparado com 300 g)."}),
      campo("nome","Nome",{max:160}),campo("marca","Marca",{max:80}),campo("categoria","Categoria",{max:60}),
      h("div",{class:"rpz-par"},campo("medida_valor","Medida",{num:true,max:12}),h("div",{class:"rac-campo"},h("label",{class:"rac-campo-rotulo","for":"rpz-d-medida_unidade",text:"Unidade"}),un)),
      campo("qtd_embalagem","Unidades na embalagem",{num:true,max:4}),campo("gtin","Código de barras (EAN), se souber",{num:true,max:14}),err,h("div",{class:"rpz-acoes"},salvar,certo)),it.identificacao==="conferir")}
  function rpzCartaoEquiv(it,d){var rel=d.relacoes.filter(function(r){return r.item_a===it.id||r.item_b===it.id}),outro=function(r){return r.item_a===it.id?r.item_b:r.item_a},ja={};rel.forEach(function(r){ja[outro(r)]=r});
    var cands=NUCLEO.pcSugerirItens(it.nome,d.itens.filter(function(x){return x.id!==it.id&&!ja[x.id]&&!x.removido_em&&x.ativo!==false}));
    var p=h("div",{class:"rac-pilha"});
    if(cands.length)p.appendChild(rkLista(cands.map(function(c){var sim=rkBtn("sec","É o mesmo"),nao=rkBtn("ter","Não é");sim.onclick=function(){rpzJuntar(it,c.item)};nao.onclick=function(){rpzRelacao(it,c.item,"nao_equivalente")};
      return {titulo:c.item.nome,sub:c.pontos+"% das palavras em comum",meta:h("span",{class:"rpz-acoes"},sim,nao)}}),true));
    else p.appendChild(rkEstado("vazio","Nenhum produto parecido no Radar."));
    rel.forEach(function(r){var x=rpzAchar(d.itens,outro(r));if(x)p.appendChild(h("p",{class:"rac-t-sec",text:(r.tipo==="equivalente"?"Juntado com: ":"Não é o mesmo que: ")+x.nome}))});
    return rkRecolher("Produtos parecidos",cands.length?rkSelo("info",String(cands.length)):null,p,false)}
  /* "É o mesmo": as compras do outro passam a somar aqui (o outro sai do Radar, nada é apagado) */
  function rpzJuntar(it,outro){if(!confirm("Juntar \""+outro.nome+"\" em \""+it.nome+"\"? As compras dos dois passam a aparecer aqui e o outro sai do Radar. Nada é apagado."))return;
    var a=it.id<outro.id?it.id:outro.id,b=it.id<outro.id?outro.id:it.id;
    Promise.resolve(SB.from("radar_relacoes").insert({item_a:a,item_b:b,tipo:"equivalente"})).then(function(r){if(!(r&&r.error&&r.error.code==="23505"))rpzOk(r)})
      .then(function(){return Promise.resolve(SB.from("radar_origens").update({item_id:it.id}).eq("item_id",outro.id)).then(rpzOk)})
      .then(function(){return Promise.resolve(SB.from("radar_itens").update({removido_em:new Date().toISOString(),ativo:false}).eq("id",outro.id)).then(rpzOk)})
      .then(function(){RPZ.msg={tipo:"ok",titulo:"Produtos juntados",texto:"\""+outro.nome+"\" agora soma neste produto."};rpzRecarregar()},function(e){rpzLog(e);RPZ.msg={tipo:"erro",titulo:"Não consegui juntar",texto:rpzTxtErro(e)};rpzDesenhar()})}
  function rpzRelacao(it,outro,tipo){var a=it.id<outro.id?it.id:outro.id,b=it.id<outro.id?outro.id:it.id;
    Promise.resolve(SB.from("radar_relacoes").insert({item_a:a,item_b:b,tipo:tipo})).then(function(r){if(!(r&&r.error&&r.error.code==="23505"))rpzOk(r)})
      .then(function(){rpzRecarregar()},function(e){rpzLog(e);RPZ.msg={tipo:"erro",titulo:"Não consegui guardar",texto:rpzTxtErro(e)};rpzDesenhar()})}
  function rpzGravar(it,campos,ok){Promise.resolve(SB.from("radar_itens").update(campos).eq("id",it.id)).then(rpzOk)
    .then(function(){Object.keys(campos).forEach(function(k){it[k]=campos[k]});if(ok)RPZ.msg={tipo:"ok",titulo:ok};rpzDesenhar()},function(e){rpzLog(e);RPZ.msg={tipo:"erro",titulo:"Não consegui salvar",texto:rpzTxtErro(e)+". Nada foi alterado."};rpzDesenhar()})}

  /* aba Alertas: o histórico gravado pelo servidor (radar_alertas, 094) e as regras combinadas */
  function rpzAlertas(corpo,d){var nomes={},lojaDe={},nl={};d.itens.forEach(function(i){nomes[i.id]=i});d.lojas.forEach(function(l){nl[l.id]=l.nome});d.ofertas.forEach(function(o){lojaDe[o.id]=nl[o.loja_id]||"Loja"});
    var regras=rkLista([{titulo:"Push na hora",sub:"Produtos Urgentes (a partir de 5% e R$ 1,00 de queda) e preço abaixo do seu preço-alvo"},{titulo:"Resumo às 8h",sub:"Alta e Normal: a partir de 10% e R$ 1,00 abaixo do último preço pago"},
      {titulo:"Mudança de preço",sub:"Também no resumo das 8h: o que você compra e baixou ou subiu 10% ou mais (5% no Urgente) desde a leitura anterior, e as 3 maiores quedas do mercado (20% ou mais)"},{titulo:"Só na tela",sub:"Queda contra o que você pagou nos de prioridade Baixa, e toda oferta ainda não confirmada como o mesmo produto; Pausada não é consultada"},{titulo:"Silêncio",sub:"Das 22h às 7h nenhum push: o que chegar vai para o resumo das 8h. O mesmo preço nunca é avisado duas vezes."}],true);
    if(d.sem094){corpo.appendChild(rkCard("Alertas",h("div",{class:"rac-pilha"},rkEstado("aviso","O histórico de alertas chega com a atualização do banco (migration 094)."),regras),{}));return}
    var l=(d.alertas||[]).filter(function(a){return nomes[a.item_id]});
    corpo.appendChild(rkCard("Alertas",l.length?rkLista(l.slice(0,60).map(function(a){var it=nomes[a.item_id];
        return {titulo:it.nome,sub:NUCLEO.rdiTextoAlerta(a,it.venda_por_kg)+" · "+(lojaDe[a.oferta_id]||"Loja")+" · "+new Date(a.criado_em).toLocaleString("pt-BR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"}),href:"#radar/produto/"+it.id,
          meta:rkSelo(a.tipo==="tela"?"neutro":a.enviado_em?"ok":"info",NUCLEO.RDI_TIPO_ALERTA[a.tipo]+(a.tipo!=="tela"?(a.enviado_em?" · enviado":" · aguardando"):""))}}),true):
      rkEstado("vazio","Ainda não há alertas. Eles aparecem quando uma loja aprovada mostrar preço abaixo do que você pagou ou do seu preço-alvo."),{sub:"Os últimos 60. O push vai só para o aparelho do dono; a Fernanda vê tudo aqui."}));
    corpo.appendChild(rkRecolher("Como os alertas funcionam",null,regras,false))}

  /* aba Ajustes: sincronização, atalho do iPhone e o Radar clássico */
  function rpzAjustes(corpo,d){var s=rkBtn("pri",RPZ.sinc.rodando?"Sincronizando…":"Sincronizar agora",{"aria-busy":RPZ.sinc.rodando?"true":null});s.disabled=!!RPZ.sinc.rodando;s.onclick=function(){rpzSincronizar(true)};
    var em=rpzSincEm();
    corpo.appendChild(rkCard("Central de Compras",h("div",{class:"rac-pilha"},h("p",{class:"rac-t-texto",text:d.origens.length+" produtos da Central no Radar · "+(em?"última sincronização neste aparelho: "+new Date(em).toLocaleString("pt-BR"):"ainda não sincronizado neste aparelho")}),
      h("p",{class:"rac-t-sec",text:"Sincroniza sozinho ao abrir (a cada "+RPZ_SINC_HORAS+" horas). Só lê as compras: nada é alterado na Central. O que você tirou do Radar não volta sozinho."}),s),{}));
    corpo.appendChild(rkCard("Adicionar pelo iPhone",rkLista([{titulo:"1. App Atalhos → novo atalho \"RAC Radar\"",sub:"Em Detalhes, ligue \"Mostrar na Folha de Compartilhamento\" e aceite URLs."},
      {titulo:"2. Ações",sub:"\"Codificar URL\" com a Entrada do Atalho e \"Abrir URL\": https://raynercarvalho.com.br/#radar/novo/ seguido do resultado codificado."},
      {titulo:"3. Usar",sub:"Num anúncio, toque em Compartilhar → RAC Radar: o Radar abre com o link preenchido; você confere o nome e salva."}],true),{sub:"Nada é enviado a outro serviço: o atalho só abre o RAC com o link."}));
    var cat=(d.lojas||[]).filter(function(l){return l.fonte_padrao==="api"}),sem=d.itens.filter(function(i){return !i.removido_em&&i.ativo!==false&&!(i.venda_por_kg||+i.medida_valor>0||i.gtin)}).length;
    corpo.appendChild(rkCard("Lojas consultadas",h("div",{class:"rac-pilha"},
      rkLista((cat.length?cat.map(function(l){return {titulo:l.nome,sub:"Catálogo público do site · preço do site; entrega à parte"}}):[{titulo:"Atacadão",sub:"Catálogo público do site"},{titulo:"Sam's Club",sub:"Catálogo público do site"}]).concat([
        {titulo:"Vigia de preços",sub:"Toda madrugada lê o catálogo inteiro do Confiança (loja Sorocaba) e as 250 maiores promoções do Atacadão e do Sam's Club, sem IA; o resultado fica em Mudanças"},{titulo:"Carrefour",sub:"Pede verificação humana: não é consultado (nada é contornado)"},
        {titulo:"Google Shopping (SerpApi)",sub:"Busca sob demanda na ficha de cada produto, só pelo dono; cota gratuita (até 200 consultas por mês no Radar)"},{titulo:"Mercado Livre",sub:"Aguardando o aplicativo do dono no portal de desenvolvedores; sem ele, a API recusa a consulta"}]),true),
      h("p",{class:"rac-t-sec",text:"O preço lido é o padrão do site de cada loja: o catálogo público não informa o preço da loja da sua região, que pode ser diferente. Confira na loja antes de ir."+(sem?" "+rpzQtd(sem,"produto","produtos")+" sem medida, código de barras ou \"vendido por kg\" não são consultados: complete em Dados do produto.":"")}),
      rkLink("sec","Abrir o Radar clássico (lojas)","#mercado/radar")),{sub:"Lojas aprovadas no teste técnico de 14/12/2026 (docs/radar-fontes.md)."}))}
