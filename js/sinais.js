/* Dia a Dia RAC — Sinais: a percepção do RAC Intelligence (Lote 5 do novo RAC; docs/planejamento/17-arquitetura-de-inteligencia.md e 19, seção 10). Duas peças neste arquivo:
   1) o COLETOR (sgxAtualizar): lê o que cada área já guarda, com a SESSÃO de quem vê (o RLS decide; nada de chave de serviço, nada de cópia de dado), e passa pelas regras puras do núcleo
      (NUCLEO.sgRegra*). Cada fonte tem tempo-limite e falha isolada: a que não responde vira um aviso, as outras seguem. Só lê o que a pessoa deixou LIGADO (saúde e finanças começam desligados);
   2) a PÁGINA #sinais: lista os sinais por importância (no máximo 7, 3 por área), cada um com o que foi achado, por quê, de onde veio, os números e as ações (ver, adiar, dispensar,
      guardar uma sugestão na Caixa). Hipóteses (relações) vêm separadas e marcadas. A IA é opcional: "Explicar com IA" só depois de confirmar, só com tipo e números (nunca título nem texto), a resposta
      só aparece na tela e nunca grava nem executa nada. Sem IA (ou com a IA fora do ar) tudo o resto funciona igual.
   Só do dono nesta fase (a experiência da Fernanda não muda). O estado (dispensar, adiar, ligar e desligar tipos) fica em PESSOAL["sinais-prefs"]. Depende de kit, fontes, captura (para a sugestão) e do núcleo. */
  var SGX={dados:null,t:0,prom:null,raiz:null,aba:"abertos",ia:null,iaConfirma:false,iaEstado:"",iaUso:null,iaUsoLendo:false,iaAutoMotivo:"",iaAutoRodando:false,msg:null,adiando:null,carregando:false,erro:null,seq:0};
  var SGX_TEMPO=9000,SGX_CACHE=60e3,SGX_SAUDE=["saude.sono_curto","saude.fc_elevada","saude.carga_alta","saude.relogio_parado"],SGX_SAUDE_TEND=["saude.sono_tendencia","saude.treino_tendencia"];
  var SGX_SEV_SELO={urgente:"erro",atencao:"aviso",info:"info"};
  var SGX_AREA_ICO={agenda:"📅",casa:"🏠",captura:"📥",sistema:"🛠️",financas:"💰",saude:"❤️",compras:"🛒",inbox:"✉️"};
  function sgxPrefs(){return NUCLEO.sgPrefs(PESSOAL["sinais-prefs"])}
  function sgxSalvar(p){pessoalGravar("sinais-prefs",NUCLEO.sgLimpar(p,hojeISO()))}
  function sgxTempo(p,ms){var tmo;return Promise.race([p,new Promise(function(_,no){tmo=setTimeout(function(){no(new Error("demorou demais"))},ms)})]).then(function(r){clearTimeout(tmo);return r},function(e){clearTimeout(tmo);throw e})}
  function sgxMsgErro(e){var m=String(e&&e.message||e||"");return /demorou/.test(m)?"demorou demais":/row-level|42501|permission|mfa/i.test(m)?"sem acesso":/fetch|network|rede|offline/i.test(m)?"sem conexão":"não respondeu"}
  /* ---------- 1) o coletor ---------- */
  function sgxLer(prefs){var hoje=hojeISO(),lig=function(t){return NUCLEO.sgTipoLigado(prefs,t)},tarefas=[],falhas=[];
    function fonte(k,rotulo,tipos,fn){if(!tipos.some(lig))return;
      tarefas.push(sgxTempo(Promise.resolve().then(fn),SGX_TEMPO).then(function(v){return {k:k,v:v}},function(e){falhas.push({k:k,rotulo:rotulo,erro:sgxMsgErro(e)});try{logErro("sinais "+k,e)}catch(x){}return {k:k,v:null}}))}
    fonte("agenda","Agenda",["agenda.vencendo","casa.documento_vence","casa.remedio_vence"],function(){return precisa(["fonte-agenda"]).then(function(){return fonteOuErro("agenda")}).then(function(c){return c.v||[]})});
    fonte("captura","Capturas",["captura.pendente"],function(){return Promise.resolve(SB.from("captura_itens").select("id,tipo,conteudo,anexos,criado_em").eq("estado","pendente").order("criado_em",{ascending:true}).limit(300)).then(sbOk)});
    /* com a tendência ligada, a leitura vai até o início do mais antigo dos 4 meses fechados (Entrega 3); só o gasto do mês, até o início do mês passado */
    fonte("compras","Central de Compras",["financas.gasto_anormal","financas.tendencia_mercado"],function(){var de=lig("financas.tendencia_mercado")?NUCLEO.sgTendDesde(hoje):NUCLEO.wsPeriodo("mes",hoje).antDe;
      return dadosPaginar(function(f){return SB.from("compras").select("data,mercado,numero,valor_total").gte("data",de).order("data",{ascending:false}).range(f,f+999)})});
    /* Lote 9: anomalias do Mercado (itens do último ano, para a mediana de cada produto) e e-mails importantes sem resposta (só cabeçalhos, só do dono) */
    fonte("mercado","Mercado (notas)",["compras.preco_alto","compras.fora_padrao"],function(){var de=NUCLEO.somaDiasISO(hoje,-365);
      return dadosPaginar(function(f){return SB.from("compras").select("id,data,mercado,produto,unidade,quantidade,valor_unitario,valor_total").gte("data",de).order("data",{ascending:false}).range(f,f+999)})});
    if(isOwner())fonte("inbox","Inbox",["inbox.sem_resposta"],function(){var de=NUCLEO.somaDiasISO(hoje,-15);
      return Promise.resolve(SB.from("inbox_mensagens_ref").select("id,conta_id,pasta_id,recebida_em,assunto,remetente_nome,remetente_endereco,importante,sinalizada,respondida").or("importante.eq.true,sinalizada.eq.true").eq("respondida",false).gte("recebida_em",de+"T00:00:00-03:00").order("recebida_em",{ascending:true}).limit(200)).then(sbOk)});
    fonte("saude","Saúde",SGX_SAUDE.concat(SGX_SAUDE_TEND),function(){var longo=SGX_SAUDE_TEND.some(lig);return precisa(["fonte-saude"]).then(function(){
      return fonteOuErro("saude",{desdeDias:NUCLEO.somaDiasISO(hoje,longo?-95:-40),desdeAtiv:NUCLEO.somaDiasISO(hoje,longo?-90:-35),colsDia:"data,dados,atualizado"})}).then(function(c){return c.v||{dias:[],ativs:[]}})});
    fonte("monitor","Monitor de integrações",["monitor.processo"],function(){return Promise.resolve(SB.from("sinais").select("entidade,estado,severidade,fatos,porque,link,detectado_em").eq("tipo","monitor.processo").eq("estado","aberto").limit(20)).then(sbOk)});
    return Promise.all(tarefas).then(function(r){var d={};r.forEach(function(x){d[x.k]=x.v});return {dados:d,falhas:falhas}})}
  /* cada regra roda isolada: uma regra que falha não derruba as outras (e o erro vai para o registro de erros, sem conteúdo da pessoa) */
  function sgxCalcular(d,prefs){var hoje=hojeISO(),N=NUCLEO,todos=[];
    function r(k,fn,tipos){if(d[k]==null||!tipos.some(function(t){return N.sgTipoLigado(prefs,t)}))return;try{todos=todos.concat(fn())}catch(e){try{logErro("sinais regra "+k,e)}catch(x){}}}
    r("agenda",function(){return N.sgRegraAgenda(d.agenda,hoje)},["agenda.vencendo"]);
    r("agenda",function(){return N.sgRegraDocumentos(d.agenda,hoje)},["casa.documento_vence"]);
    r("agenda",function(){return N.sgRegraRemedios(d.agenda,hoje)},["casa.remedio_vence"]);
    r("captura",function(){return N.sgRegraCaptura(d.captura,hoje)},["captura.pendente"]);
    r("compras",function(){return N.sgRegraGasto(d.compras,hoje)},["financas.gasto_anormal"]);
    r("compras",function(){return N.sgRegraTendMercado(d.compras,hoje)},["financas.tendencia_mercado"]);
    r("mercado",function(){return N.sgRegraPrecoAlto(d.mercado,hoje)},["compras.preco_alto"]);
    r("mercado",function(){return N.sgRegraForaPadrao(d.mercado,hoje)},["compras.fora_padrao"]);
    r("inbox",function(){return N.sgRegraEmails(d.inbox,hoje)},["inbox.sem_resposta"]);
    r("saude",function(){return N.sgRegraSaude(d.saude.dias,d.saude.ativs,hoje)},SGX_SAUDE);
    r("saude",function(){return N.sgRegraTendSaude(d.saude.dias,d.saude.ativs,hoje)},SGX_SAUDE_TEND);
    r("monitor",function(){return N.sgRegraMonitor(d.monitor,hoje)},["monitor.processo"]);
    return todos.filter(function(s){return N.sgTipoLigado(prefs,s.tipo)})}
  /* uma leitura por vez e a mesma por 60 s (a página e o widget abertos juntos dividem a consulta); só nesta aba e só desta pessoa */
  function sgxAtualizar(forcar){var agora=Date.now();if(!isOwner())return Promise.resolve({todos:[],falhas:[],hoje:hojeISO(),quando:agora});
    if(!forcar&&SGX.prom&&agora-SGX.t<SGX_CACHE)return SGX.prom;
    var prefs=sgxPrefs();SGX.t=agora;
    SGX.prom=sgxLer(prefs).then(function(x){return {todos:sgxCalcular(x.dados,prefs),falhas:x.falhas,hoje:hojeISO(),quando:Date.now()}});
    SGX.prom.catch(function(){SGX.prom=null});return SGX.prom}
  function sgxEsquecer(){SGX.prom=null}
  /* o que a pessoa vê agora: preferências aplicadas, ordem de importância, limites e relações entre o que foi achado */
  function sgxVisao(c){var prefs=sgxPrefs(),ap=NUCLEO.sgAplicar(c.todos,prefs,c.hoje),lim=NUCLEO.sgLimitar(ap.visiveis,prefs.max,NUCLEO.SG_MAX_POR_AREA);
    return {prefs:prefs,visiveis:lim.mostrar,resto:lim.resto,ocultos:ap.ocultos,relacoes:NUCLEO.sgRelacoes(ap.visiveis)}}
  /* ---------- 2) a página ---------- */
  function renderSinais(){var root=$("#sinais-view");root.innerHTML="";SGX.raiz=root;
    if(!isOwner()){root.appendChild(h("div",{class:"panel"},h("p",{class:"empty",text:"Os sinais ainda não estão liberados para esta conta."})));return}
    var at=rkBtn("fantasma","↻ Atualizar"),aj=h("a",{class:"rac-btn rac-btn--fantasma",href:"#sinais/ajustes"},"⚙ Ajustes");at.onclick=function(){sgxEsquecer();SGX.ia=null;SGX.iaConfirma=false;sgxCarregar(true)};
    root.appendChild(h("div",{class:"cx"},h("div",{class:"rh-hero wk-hero wk-hero--pag"},h("div",null,h("h2",{text:"Sinais"}),h("p",{class:"rh-hero-data",text:"O que o RAC percebeu nos seus dados. Nada é feito sem você."}),comoFunciona("Os sinais vêm de regras objetivas. Cada um diz o que foi achado, por quê e de onde veio.")),h("div",{class:"wk-barra"},at,aj)),
      h("div",{class:"cx-corpo stack"})));
    sgxCarregar(false)}
  function sgxCarregar(forcar){var seq=++SGX.seq;SGX.carregando=true;SGX.erro=null;sgxDesenhar();
    return sgxAtualizar(forcar).then(function(c){if(seq!==SGX.seq)return;SGX.dados=c;SGX.carregando=false;sgxDesenhar()},function(e){if(seq!==SGX.seq)return;SGX.carregando=false;SGX.erro=semRede(e)?"Sem conexão. Tente de novo quando a internet voltar.":"Não consegui ler os sinais agora.";logErro("sinais",e);sgxDesenhar()})}
  function sgxChip(texto,ativo,fn){var b=h("button",{type:"button",class:"rac-chip","aria-pressed":ativo?"true":"false",text:texto});b.onclick=fn;return b}
  function sgxDesenhar(){var corpo=SGX.raiz&&SGX.raiz.querySelector(".cx-corpo");if(!corpo)return;corpo.innerHTML="";
    var ajustes=(location.hash||"").indexOf("#sinais/ajustes")===0;
    if(SGX.msg){corpo.appendChild(rkAlerta(SGX.msg.tipo,SGX.msg.titulo,SGX.msg.texto||"",null));SGX.msg=null}
    if(SGX.carregando&&!SGX.dados){corpo.appendChild(rkEstado("carregando","Lendo os dados e aplicando as regras…"));return}
    if(SGX.erro){var t=rkBtn("sec","Tentar de novo");t.onclick=function(){sgxCarregar(true)};corpo.appendChild(rkEstado("erro",SGX.erro,t));if(!SGX.dados)return}
    var c=SGX.dados;if(!c)return;var v=sgxVisao(c);
    if(c.falhas.length)corpo.appendChild(rkAlerta("aviso","Parte das fontes não respondeu","Sem resposta: "+c.falhas.map(function(f){return f.rotulo+" ("+f.erro+")"}).join(", ")+". Os sinais abaixo podem estar incompletos.",null));
    if(ajustes){sgxAjustes(corpo,v);return}
    var oc=v.ocultos,chips=h("div",{class:"cx-chips",role:"group","aria-label":"Filtro dos sinais"});
    [["abertos","Abertos ("+(v.visiveis.length+v.resto.length)+")"],["adiados","Adiados ("+oc.adiados.length+")"],["dispensados","Dispensados ("+oc.dispensados.length+")"]].forEach(function(a){chips.appendChild(sgxChip(a[1],SGX.aba===a[0],function(){SGX.aba=a[0];sgxDesenhar()}))});
    corpo.appendChild(h("div",{class:"rac-card cx-ctl"},chips));
    if(SGX.aba==="abertos")sgxAbertos(corpo,v);else sgxEscondidos(corpo,v,SGX.aba)}
  function sgxAbertos(corpo,v){
    if(!v.visiveis.length){var ligados=Object.keys(NUCLEO.SG_TIPOS).filter(function(k){return NUCLEO.sgTipoLigado(v.prefs,k)}).length,total=Object.keys(NUCLEO.SG_TIPOS).length;
      corpo.appendChild(rkEstado("vazio","Nada precisa da sua atenção agora. "+ligados+" de "+total+" tipos de sinal estão ligados"+(ligados<total?"; saúde e finanças começam desligados (em Ajustes).":".")));
      if(v.ocultos.desligados||v.ocultos.baixos||v.ocultos.adiados.length||v.ocultos.dispensados.length)corpo.appendChild(h("p",{class:"rac-t-legenda",text:"Escondidos por você: "+(v.ocultos.adiados.length+v.ocultos.dispensados.length)+" dispensados ou adiados"+(v.ocultos.baixos?" · "+v.ocultos.baixos+" abaixo da severidade mínima":"")+"."}));return}
    sgxIA(corpo,v);
    v.visiveis.forEach(function(s){corpo.appendChild(sgxCartao(s))});
    if(v.resto.length)corpo.appendChild(rkEstado("aviso",v.resto.length+(v.resto.length===1?" sinal menos importante ficou de fora":" sinais menos importantes ficaram de fora")+" para não encher a tela (até "+v.prefs.max+" de uma vez e "+NUCLEO.SG_MAX_POR_AREA+" por área). Resolva, adie ou dispense estes e os outros aparecem."));
    if(v.relacoes.length){corpo.appendChild(h("h3",{class:"rac-t-rotulo",text:"Possíveis relações (hipóteses)"}));v.relacoes.forEach(function(r){corpo.appendChild(sgxRelacao(r,v))})}
    var q=SGX.dados.quando;corpo.appendChild(h("p",{class:"rac-t-legenda",text:"Calculado agora ("+new Date(q).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"})+") com as regras na versão "+NUCLEO.SG_VERSAO+". Nada foi gravado nos seus dados."}))}
  function sgxCartao(s){var ia=SGX.ia&&SGX.ia.porId&&SGX.ia.porId[s.id],ajuda=h("div",{class:"cx-acoes"}),prefs=sgxPrefs(),hoje=SGX.dados.hoje;
    var ver=s.link?h("a",{class:"rac-btn rac-btn--pri",href:s.link},"Ver"):null;if(ver)ajuda.appendChild(ver);
    var adiar=rkBtn("sec","Adiar"),disp=rkBtn("ter","Dispensar");
    adiar.onclick=function(){SGX.adiando=SGX.adiando===s.id?null:s.id;sgxDesenhar()};
    disp.onclick=function(){sgxSalvar(NUCLEO.sgDispensar(sgxPrefs(),s,hoje));SGX.msg={tipo:"ok",titulo:"Sinal dispensado",texto:"Ele só volta se a situação piorar. Em Dispensados você restaura."};sgxDesenhar()};
    ajuda.appendChild(adiar);ajuda.appendChild(disp);
    var cx=NUCLEO.sgSugestaoCaixa(s);if(cx){var g=rkBtn("sec","Guardar em Capturas");g.setAttribute("aria-label","Guardar uma sugestão em Capturas");g.onclick=function(){sgxGuardar(s,cx,g)};ajuda.appendChild(g)}
    var cab=h("div",{class:"cx-cab"},RACcat.deMeta({area:s.area,tipo:s.tipo}),h("div",{class:"cx-corpo-item"},
      h("div",{class:"cx-acoes"},rkSelo(SGX_SEV_SELO[s.severidade]||"neutro",NUCLEO.SG_SEV_ROTULO[s.severidade]),rkSelo("neutro",NUCLEO.SG_AREA_ROTULO[s.area]||s.area)),
      h("b",{class:"rac-t-cartao",text:s.titulo}),s.resumo?h("span",{class:"rac-t-sec",text:s.resumo}):null));
    var f=s.fatos.length?h("dl",{class:"sg-fatos"},s.fatos.map(function(x){return h("div",null,h("dt",{text:x.r}),h("dd",{text:String(x.v)}))})):null;
    var porque=rkRecolher("Por que estou vendo isto?",null,[h("p",{class:"rac-t-sec",text:NUCLEO.sgPorQue(s)}),h("p",{class:"rac-t-legenda",text:"Origem: "+s.origem.rotulo+" · detectado em "+dataBR(s.detectado_em)+". Os números vêm direto da fonte; a regra é determinística, sem IA."})]);
    var kids=[cab,f,s.tipo==="captura.pendente"&&s.sugestoes.length?h("p",{class:"rac-t-sec",text:"Sugestão pelas regras das Capturas (nada foi encaminhado): "+s.sugestoes.map(function(x){return x.n+" para "+x.rotulo}).join(", ")+"."}):null,
      ia?h("div",{class:"sg-ia"},rkSelo("info","Interpretação da IA · não é fato"),h("p",{class:"rac-t-texto",text:ia})):null,ajuda];
    if(SGX.adiando===s.id)kids.push(sgxAdiarOpcoes(s,hoje));
    kids.push(porque);
    return h("div",{class:"rac-card cx-item sg-card sg-"+s.severidade},kids)}
  function sgxAdiarOpcoes(s,hoje){var box=h("div",{class:"cx-acoes",role:"group","aria-label":"Adiar até quando"});
    [["Amanhã",1],["Em 3 dias",3],["Em 7 dias",7],["Em 30 dias",30]].forEach(function(o){var b=rkBtn("sec",o[0]);b.onclick=function(){var ate=NUCLEO.somaDiasISO(hoje,o[1]);sgxSalvar(NUCLEO.sgAdiar(sgxPrefs(),s,ate,hoje));SGX.adiando=null;SGX.msg={tipo:"ok",titulo:"Sinal adiado até "+dataBR(ate),texto:"Ele volta nesse dia, ou antes se a situação piorar."};sgxDesenhar()};box.appendChild(b)});return box}
  /* guardar uma sugestão na Caixa: um clique explícito vira UM item pendente (nunca é encaminhado, a Caixa continua perguntando o destino); o sinal é dispensado para não sugerir de novo */
  function sgxGuardar(s,cx,btn){btn.disabled=true;btn.setAttribute("aria-busy","true");
    precisa(["captura"]).then(function(){return capCriar({texto:cx.texto,tipo:cx.tipo,origem:"widget"})}).then(function(r){
      sgxSalvar(NUCLEO.sgDispensar(sgxPrefs(),s,SGX.dados.hoje));SGX.msg={tipo:"ok",titulo:r&&r.enfileirado?"Guardado neste aparelho; sobe quando a internet voltar":"Guardado em Capturas",texto:"Ainda falta decidir o destino lá: nada foi enviado para Lista ou Agenda."};sgxDesenhar()},
      function(e){btn.disabled=false;btn.removeAttribute("aria-busy");SGX.msg={tipo:"erro",titulo:"Não consegui guardar em Capturas",texto:String(e&&e.message||e).slice(0,160)};sgxDesenhar()})}
  function sgxRelacao(r,v){var nomes=r.sinais.map(function(id){var s=v.visiveis.filter(function(x){return x.id===id})[0];return s?s.titulo:""}).filter(Boolean);
    return h("div",{class:"rac-card cx-item sg-card"},h("div",{class:"cx-acoes"},rkSelo("aviso","Hipótese"),rkSelo("neutro","Entre "+r.sinais.length+" sinais")),h("p",{class:"rac-t-texto",text:r.texto}),
      h("p",{class:"rac-t-legenda",text:"Sinais ligados: "+nomes.join(" + ")+" · regra: "+r.regra+". Não é diagnóstico nem causa comprovada."}))}
  function sgxEscondidos(corpo,v,aba){var l=aba==="adiados"?v.ocultos.adiados:v.ocultos.dispensados;
    if(!l.length){corpo.appendChild(rkEstado("vazio",aba==="adiados"?"Nenhum sinal adiado.":"Nenhum sinal dispensado."));return}
    l.forEach(function(s){var b=rkBtn("sec","Voltar a mostrar");b.onclick=function(){sgxSalvar(NUCLEO.sgRestaurar(sgxPrefs(),s.id));SGX.msg={tipo:"ok",titulo:"Sinal de volta à lista"};sgxDesenhar()};
      corpo.appendChild(h("div",{class:"rac-card cx-item sg-card"},h("div",{class:"cx-cab"},RACcat.deMeta({area:s.area,tipo:s.tipo}),h("div",{class:"cx-corpo-item"},h("b",{class:"rac-t-cartao",text:s.titulo}),h("span",{class:"rac-t-sec",text:aba==="adiados"?"Adiado até "+dataBR(s.adiadoAte):"Dispensado"}))),h("div",{class:"cx-acoes"},b)))})}
  /* ---------- ajustes: ligar e desligar tipos, severidade mínima, quantidade ---------- */
  function sgxAjustes(corpo,v){var voltar=h("a",{class:"rac-btn rac-btn--sec",href:"#sinais"},"← Voltar aos sinais");corpo.appendChild(h("div",{class:"cx-acoes"},voltar));
    corpo.appendChild(h("p",{class:"rac-t-sec",text:"Escolha o que o RAC pode observar. Um tipo desligado nem lê os dados dele. Saúde e finanças começam desligados. Tudo é calculado no seu aparelho, sobre dados que você já tem."}));
    var areas={};Object.keys(NUCLEO.SG_TIPOS).forEach(function(k){var t=NUCLEO.SG_TIPOS[k];(areas[t.area]=areas[t.area]||[]).push(k)});
    Object.keys(areas).forEach(function(a){var linhas=areas[a].map(function(k){var t=NUCLEO.SG_TIPOS[k],id="sg-"+k.replace(/[^a-z_]/g,"-"),ck=h("input",{type:"checkbox",id:id});ck.checked=NUCLEO.sgTipoLigado(v.prefs,k);
      ck.onchange=function(){sgxSalvar(NUCLEO.sgTipoAlterar(sgxPrefs(),k,ck.checked));sgxEsquecer();SGX.dados=null;sgxCarregar(true)};
      return h("label",{class:"bb-doc",for:id},ck,h("span",{class:"cx-corpo-item"},h("b",{class:"rac-t-cartao",text:t.rotulo+(t.sensivel?" · privado":"")}),h("span",{class:"rac-t-sec",text:t.regra})))});
      corpo.appendChild(rkCard((SGX_AREA_ICO[a]||"")+" "+(NUCLEO.SG_AREA_ROTULO[a]||a),h("div",{class:"rac-pilha"},linhas),{}))});
    var sel=h("select",{class:"rac-campo-entrada","aria-label":"Severidade mínima"},NUCLEO.SG_SEV.map(function(k){return h("option",{value:k,text:NUCLEO.SG_SEV_ROTULO[k]+(k==="info"?" (mostrar tudo)":"")})}));sel.value=v.prefs.sevMin;
    sel.onchange=function(){sgxSalvar(NUCLEO.sgSevMinAlterar(sgxPrefs(),sel.value));sgxDesenhar()};
    var mx=h("input",{type:"number",class:"rac-campo-entrada",min:"1",max:"15",value:String(v.prefs.max),"aria-label":"Quantos sinais mostrar de uma vez"});
    mx.onchange=function(){var p=sgxPrefs();p.max=Math.max(1,Math.min(15,parseInt(mx.value,10)||7));sgxSalvar(NUCLEO.sgPrefs(p));sgxDesenhar()};
    corpo.appendChild(rkCard("Quanto mostrar",h("div",{class:"rac-pilha"},sgxCampo("Severidade mínima","sg-sevmin",sel),sgxCampo("Quantos sinais de uma vez (1 a 15)","sg-max",mx)),{}));
    corpo.appendChild(sgxIaAjuste(v))}
  function sgxCampo(rotulo,id,ctl){ctl.id=id;return h("div",{class:"rac-campo"},h("label",{class:"rac-campo-rotulo","for":id,text:rotulo}),ctl)}
  /* ---------- IA opcional: explicar os sinais já detectados ----------
     Entrega 3 (decisão do dono, Doc 26 seção 3 item 2): limite rígido de US$ 5/mês para sinais.* no BANCO (ia_reservar, 087; recusa ao atingir), cache de 7 dias por pacote de fatos NESTE aparelho
     (o mesmo pacote não é pago de novo; "Explicar de novo" é uma escolha explícita, com nova cobrança) e, se a pessoa ligar, no máximo 1 análise automática por semana, só com a página aberta. */
  var SGX_IA_CACHE="rac-sinais-ia",SGX_IA_MARCA="rac-sinais-ia-auto";
  var SGX_AUTO_AVISO={contagem_indisponivel:"Não consegui contar as análises da semana no servidor; por segurança, a automática não rodou.",limite_semanal:"Já houve uma análise dos sinais nos últimos 7 dias: a automática espera a próxima semana.",
    teto_mes:"O limite de US$ 5 do mês para a IA dos Sinais foi atingido: a automática espera o mês virar.",marca_nao_gravada:"Este navegador não consegue guardar a marca da semana; por segurança, a automática não rodou."};
  function sgxUid(){return typeof EU!=="undefined"&&EU&&EU.id?String(EU.id):""}
  function sgxLocal(k,padrao){var u=sgxUid();if(!u)return padrao;try{var v=JSON.parse(localStorage.getItem(k+":"+u)||"null");return v==null?padrao:v}catch(e){return padrao}}
  function sgxLocalGravar(k,v){var u=sgxUid();if(!u)return false;try{localStorage.setItem(k+":"+u,JSON.stringify(v));return true}catch(e){return false}}
  /* o que o servidor já registrou: gasto do mês (sinais.*) e chamadas dos últimos 7 dias, qualquer origem; null se não deu para ler (aí a automática não roda) */
  function sgxIaUso(){var agora=Date.now(),mes=new Date(agora-3*3600e3).toISOString().slice(0,7)+"-01",seteMs=agora-7*864e5,desde=Math.min(seteMs,Date.parse(mes+"T00:00:00-03:00"));
    return Promise.resolve().then(function(){return SB.from("ia_custos").select("estado,estimado_usd,reservado_usd,conhecido_usd,criado_em,mes").eq("funcionalidade","sinais").gte("criado_em",new Date(desde).toISOString()).limit(1000)}).then(sbOk)
      .then(function(l){return {gasto:NUCLEO.sgIaGastoMes(l.filter(function(x){return String(x.mes).slice(0,10)===mes})),semana:l.filter(function(x){return Date.parse(x.criado_em)>=seteMs}).length}},function(){return {gasto:null,semana:null}})}
  function sgxIaUsoAtualizar(){return sgxIaUso().then(function(u){SGX.iaUso=u;return u})}
  function sgxIaResultado(r,quando,deCache){return {resumo:r.resumo,porId:r.porId||{},relacoes:r.relacoes||[],sugestao:r.sugestao||"",custo:r.custo,quando:quando,deCache:!!deCache,chave:r.chave}}
  function sgxIA(corpo,v){var p=NUCLEO.sgPacoteIA(v.visiveis,SGX.dados.hoje),chave=NUCLEO.sgIaChave(p.texto),agora=Date.now();
    if(!SGX.iaUso&&!SGX.iaUsoLendo){SGX.iaUsoLendo=true;sgxIaUsoAtualizar().then(function(){SGX.iaUsoLendo=false;sgxIaAuto(v,p,chave);sgxDesenhar()})}
    /* o mesmo pacote de fatos explicado nos últimos 7 dias aparece direto, sem chamada */
    if((!SGX.ia||SGX.ia.chave!==chave)&&!SGX.iaConfirma&&SGX.iaEstado!=="carregando"){var c=NUCLEO.sgIaCacheLer(sgxLocal(SGX_IA_CACHE,[]),chave,agora);SGX.ia=c?sgxIaResultado(Object.assign({},c.r,{chave:chave}),c.em,true):null}
    var caixa=h("div",{class:"rac-card cx-item sg-card sg-ia-card"});
    if(SGX.ia&&!SGX.iaConfirma&&SGX.iaEstado!=="carregando"){var r=SGX.ia,de=rkBtn("ter","Explicar de novo (nova cobrança)");de.onclick=function(){SGX.iaConfirma=true;SGX.iaEstado="";sgxDesenhar()};
      caixa.appendChild(h("div",{class:"cx-acoes"},rkSelo("info","Interpretação da IA"),rkSelo("neutro","Não é fato · não altera nada")));
      caixa.appendChild(h("p",{class:"rac-t-texto",text:r.resumo}));
      if(r.relacoes.length)caixa.appendChild(h("ul",{class:"rac-lista rac-lista--leve"},r.relacoes.map(function(x){return h("li",null,h("div",{class:"rac-linha-item"},h("span",{class:"rac-linha-corpo"},h("b",{class:"rac-t-cartao",text:"Hipótese"}),h("span",{class:"rac-t-sec",text:x}))))})));
      if(r.sugestao)caixa.appendChild(h("p",{class:"rac-t-sec",text:"Sugestão: "+r.sugestao}));
      caixa.appendChild(h("p",{class:"rac-t-legenda",text:(r.deCache?"Explicação de "+new Date(r.quando).toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit"})+", guardada neste aparelho para os mesmos fatos (vale 7 dias): nada foi cobrado agora. ":"")+
        "Só tipos e números foram enviados (nenhum título nem texto seu)."+(!r.deCache?" Custo estimado: "+(r.custo!=null?"US$ "+Number(r.custo).toFixed(4):"consulte Custos de IA")+".":"")}));
      caixa.appendChild(h("div",{class:"cx-acoes"},de));caixa.appendChild(sgxIaRodape(v));corpo.appendChild(caixa);return}
    if(SGX.iaEstado){caixa.appendChild(rkEstado(SGX.iaEstado==="carregando"?"carregando":"aviso",SGX.iaEstado==="carregando"?(SGX.iaAutoRodando?"Análise automática da semana: pedindo a explicação…":"Pedindo a explicação…"):SGX.iaEstado));if(SGX.iaEstado==="carregando"){corpo.appendChild(caixa);return}}
    if(!SGX.iaConfirma){var b=rkBtn("sec","✨ Explicar com IA (opcional)");b.onclick=function(){SGX.iaConfirma=true;SGX.iaEstado="";sgxDesenhar()};
      caixa.appendChild(h("div",{class:"cx-acoes"},b,h("span",{class:"rac-t-legenda",text:"Os sinais e os motivos acima já funcionam sem IA."})));caixa.appendChild(sgxIaRodape(v));corpo.appendChild(caixa);return}
    var sim=rkBtn("pri","Enviar "+p.n+(p.n===1?" sinal":" sinais")),nao=rkBtn("ter","Cancelar");
    nao.onclick=function(){SGX.iaConfirma=false;sgxDesenhar()};sim.onclick=function(){sgxExplicar(v,p,chave,false)};
    caixa.appendChild(rkAlerta("aviso","Confirmar o envio para a IA","Vai uma chamada paga e pequena (modelo econômico, dentro do limite de US$ 5 por mês da IA dos Sinais). Seguem só o tipo, a área, a severidade e os números de cada sinal. Nenhum título, texto, nome ou conteúdo seu sai daqui. A resposta só aparece nesta tela.",null));
    caixa.appendChild(h("div",{class:"cx-acoes"},sim,nao));caixa.appendChild(sgxIaRodape(v));corpo.appendChild(caixa)}
  /* o andamento do mês e da automática, sempre visível no cartão da IA */
  function sgxIaRodape(v){var u=SGX.iaUso,on=v.prefs.iaAuto,t=NUCLEO.SG_IA_TETO_USD,txt;
    txt="IA dos Sinais este mês: "+(u&&u.gasto!=null?"US$ "+u.gasto.toFixed(2).replace(".",",")+" de US$ "+t.toFixed(2).replace(".",","):"lendo o gasto…")+" (o limite é conferido no servidor e recusa ao atingir) · análise automática "+(on?"ligada (até 1 por semana)":"desligada");
    var kids=[h("p",{class:"rac-t-legenda sg-ia-uso",text:txt})];
    if(on&&SGX.iaAutoMotivo&&SGX_AUTO_AVISO[SGX.iaAutoMotivo])kids.push(h("p",{class:"rac-t-legenda",role:"note",text:"⚠ "+SGX_AUTO_AVISO[SGX.iaAutoMotivo]}));
    return h("div",{class:"sg-ia-rodape"},kids)}
  /* a automática: só com a página aberta, com sinal visível, sem cache para estes fatos, sem marca da semana e com o servidor dizendo 0 chamadas em 7 dias; a marca é gravada ANTES e, sem ela, não chama */
  function sgxIaAuto(v,p,chave){if(!isOwner()||SGX.iaEstado==="carregando"||SGX.iaConfirma)return;var agora=Date.now(),u=SGX.iaUso||{};
    var d=NUCLEO.sgIaAutoPode({ligado:sgxPrefs().iaAuto,sinais:p.n,emCache:!!NUCLEO.sgIaCacheLer(sgxLocal(SGX_IA_CACHE,[]),chave,agora),marca:sgxLocal(SGX_IA_MARCA,null),agoraMs:agora,ocupado:false,chamadas7d:u.semana,gastoMes:u.gasto});
    SGX.iaAutoMotivo=d.ok?"":d.motivo;if(!d.ok)return;
    if(!sgxLocalGravar(SGX_IA_MARCA,agora)||sgxLocal(SGX_IA_MARCA,null)!==agora){SGX.iaAutoMotivo="marca_nao_gravada";return}
    sgxExplicar(v,p,chave,true)}
  function sgxExplicar(v,p,chave,auto){SGX.iaEstado="carregando";SGX.iaAutoRodando=!!auto;SGX.iaConfirma=false;sgxDesenhar();var chamada;
    try{chamada=Promise.resolve(racIA("sinais","sinais.explicar",{texto:p.texto,imagens:[]},{data:SGX.dados.hoje},iaNovaChave()))}catch(e){SGX.iaAutoRodando=false;SGX.iaEstado="Falhou antes de enviar; nada saiu do navegador e nada foi cobrado.";sgxDesenhar();return}
    chamada.then(function(x){var res=x&&x.resultado;SGX.iaAutoRodando=false;
      if(x&&x.ok&&x.modo==="REAL"&&res&&!res._demo&&res.resumo&&Array.isArray(res.sinais)){var por={};res.sinais.forEach(function(s){if(p.mapa[s.id])por[p.mapa[s.id]]=s.explicacao});
        var r={resumo:res.resumo,porId:por,relacoes:(res.relacoes||[]).map(function(q){return q.texto}),sugestao:res.sugestao||"",custo:x.consumo&&x.consumo.estimado_rac_usd},agora=Date.now();
        sgxLocalGravar(SGX_IA_CACHE,NUCLEO.sgIaCacheGuardar(sgxLocal(SGX_IA_CACHE,[]),chave,r,agora));
        SGX.ia=sgxIaResultado(Object.assign({},r,{chave:chave}),agora,false);SGX.iaEstado="";sgxIaUsoAtualizar().then(sgxDesenhar);sgxDesenhar();return}
      var cod=x&&x.erro&&x.erro.codigo;
      SGX.iaEstado=(cod==="orcamento_esgotado"?"O limite do mês da IA foi atingido (a IA dos Sinais tem até US$ 5 por mês). Use os sinais e os motivos sem IA até o mês virar.":((x&&x.erro&&x.erro.mensagem)||(x&&x.mensagem)||"A IA não respondeu.")+" Os sinais e os motivos continuam valendo; nada foi alterado.");
      sgxIaUsoAtualizar().then(sgxDesenhar);sgxDesenhar()},
      function(e){SGX.iaAutoRodando=false;SGX.iaEstado="Não consegui falar com a IA ("+String(e&&e.message||e).slice(0,100)+"). Se a chamada saiu, ela fica registrada nos Custos de IA e não será repetida sozinha. Os sinais continuam valendo.";sgxDesenhar()})}
  /* o interruptor da automática, em Ajustes: ligar pede confirmação; desligar é imediato */
  function sgxIaAjuste(v){var on=v.prefs.iaAuto,caixa=h("div",{class:"rac-pilha"});
    caixa.appendChild(h("p",{class:"rac-t-sec",text:on?"Ligada: quando você abre os Sinais e há sinais novos, o RAC pede uma explicação à IA, no máximo 1 vez por semana. Só tipos e números vão; a resposta só aparece na tela.":"Desligada: nada é chamado sozinho. Ligando, o RAC pede uma explicação à IA no máximo 1 vez por semana, quando você abre os Sinais e há sinais que ainda não foram explicados."}));
    caixa.appendChild(h("p",{class:"rac-t-legenda",text:"Limite rígido de US$ 5 por mês para a IA dos Sinais, conferido no servidor (recusa ao atingir). Cada explicação custa poucos milésimos de dólar. A mesma lista de sinais não é paga de novo por 7 dias."}));
    var b=rkBtn(on?"sec":"pri",on?"Desligar a análise automática":"Ligar a análise automática");
    b.onclick=function(){var p=sgxPrefs();
      if(on){p.iaAuto=false;sgxSalvar(NUCLEO.sgPrefs(p));SGX.msg={tipo:"ok",titulo:"Análise automática desligada"};sgxDesenhar();return}
      caixa.innerHTML="";caixa.appendChild(rkAlerta("aviso","Ligar a análise automática dos sinais?","Autoriza até 1 chamada paga por semana, só com os Sinais abertos e com sinais ainda não explicados, dentro do limite de US$ 5 por mês. Dá para desligar aqui a qualquer momento.",null));
      var sim=rkBtn("pri","Confirmar e ligar"),nao=rkBtn("ter","Cancelar");
      sim.onclick=function(){var q=sgxPrefs();q.iaAuto=true;sgxSalvar(NUCLEO.sgPrefs(q));SGX.iaUso=null;SGX.msg={tipo:"ok",titulo:"Análise automática ligada",texto:"Ela roda quando você abrir a lista de sinais."};sgxDesenhar()};nao.onclick=function(){sgxDesenhar()};
      caixa.appendChild(h("div",{class:"cx-acoes"},sim,nao))};
    caixa.appendChild(h("div",{class:"cx-acoes"},b));
    if(!SGX.iaUso&&!SGX.iaUsoLendo){SGX.iaUsoLendo=true;sgxIaUsoAtualizar().then(function(){SGX.iaUsoLendo=false;sgxDesenhar()})}
    caixa.appendChild(sgxIaRodape(v));return rkCard("✨ IA dos Sinais",caixa,{})}
