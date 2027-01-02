/* Dia a Dia RAC — módulo carregado sob demanda. RAC Hoje (docs/hoje.md): o coletor do dia (hojeColetar), o pacote de fatos
   (NUCLEO.hojeContexto) e a análise com a IA real (hojeAnalisar, ação hoje.analise na rac-ia). Só do dono. A tela (#rachoje) fica no
   fim deste arquivo; as funções também ficam em window.RAChoje. A coleta só lê: não grava em nenhum módulo, não abre a aba Hoje da
   Newsletter (ela grava a edição no histórico), não chama Gmail nem Garmin e não gera links de fotos. */
  var HOJE={coleta:null,quando:0,prom:null,ia:{},mem:{},aoChegar:null,uid:null,suspenso:null,pendMem:null,ouvindo:false,emVoo:false,fila:{},aba:"a"+Math.random().toString(36).slice(2,10)+Date.now().toString(36)};
  var HOJE_VIDA=10*60e3,HOJE_PRAZO=12e3,HOJE_IA_PRAZO=120e3,HOJE_IA_CACHE="rac-hoje-ia",HOJE_IA_TENT="rac-hoje-ia-tent",HOJE_IA_PEND="rac-hoje-ia-pend",HOJE_TRAVA="rac-hoje-ia-trava",/* legado: a reserva por localStorage não existe mais; a chave só é ignorada pelo evento e apagada por hojeLimparLocal */HOJE_PEND_LIMITE=40,HOJE_CACHE_LIMITE=40,HOJE_LOCAL_MAX=2500000;
  function hojeDono(){if(!SB||!isOwner())throw new Error("o RAC Hoje é só da conta do dono");hojeEscopo();if(HOJE.suspenso)throw new Error(HOJE_MSG_SESSAO[HOJE.suspenso.motivo])}
  function hojePrazo(p,ms){return Promise.race([p,new Promise(function(_,n){setTimeout(function(){n(new Error("não respondeu em "+Math.round(ms/1000)+" s"))},ms)})])}
  /* uma fonte: {ok, v, vazio, quando, ultimo, origem, nota, parcial, falhas} ou {ok:false, erro}; uma falha nunca derruba as outras.
     quando = a data que a PRÓPRIA fonte informa; ultimo = a data do registro mais recente (não é "data de atualização"); origem = de onde veio a leitura */
  function hojeFonte(f){return atuLer(function(){return hojePrazo(Promise.resolve().then(f),HOJE_PRAZO)}).then(function(r){
    return r.ok?NUCLEO.fonteContrato(r.v):r})}
  /* leitura paginada da camada de dados (js/dados.js, Fase 2 · A1) */
  function hojePag(q){return dadosPaginar(q)}
  /* Newsletter, Família, MBA e Agenda vêm pelo contrato de fontes (js/fontes.js e js/fonte-*.js, Fase 2 · A4): o RAC Hoje não lê variável
     de outra tela nem carrega a tela inteira só para ter os dados */
  var HOJE_MODULOS=["fonte-agenda","fonte-newsletter","fonte-mba","fonte-familia"];
  /* a data (AAAA-MM-DD) mais recente de uma lista de registros; sem registro com data válida, nada */
  function hojeUltimo(l,campo){var m=null;(l||[]).forEach(function(x){var d=String(x&&x[campo]||"").slice(0,10);if(/^\d{4}-\d{2}-\d{2}$/.test(d)&&(!m||d>m))m=d});return m}
  /* cada fonte lê só o período que interessa ao dia (do 1º dia do mês passado em diante, ou menos) */
  var HOJE_LEITORES={
    /* a Agenda diz como foi a leitura: falha (nada utilizável) vira falha da fonte; parcial (o banco falhou e sobrou só o da memória) segue, marcada; vazia só se tudo foi lido */
    agenda:function(){return fonteOuErro("agenda")},
    tarefas:function(){return Promise.resolve().then(function(){return SB.from("lista").select("id,item,criado").eq("tipo","tarefa").eq("feito",false).order("criado").limit(50)}).then(sbOk)
      .then(function(l){return {v:l,vazio:!l.length,origem:"banco"}})},
    vagas:function(){return (vgPronto||Promise.resolve()).then(function(){var c=PESSOAL.candidaturas||[];
      return {v:{vagas:VG.all||[],skills:((PESSOAL.perfilCarreira||{}).skills)||["sql","powerbi","excel","negocio","estat"],noFunil:c.map(function(x){return x.vagaId}).filter(Boolean),
        ocultas:typeof vgHidden!=="undefined"?vgHidden:{},funil:c.filter(function(x){return x.coluna&&x.coluna!=="arquivo"}).length},vazio:!(VG.all||[]).length,quando:VG.coletado||null,origem:"memória do site"}})},
    /* a edição montada aqui, em memória (NUCLEO.nlEdicao): a aba Hoje da Newsletter não é aberta, então nada é gravado no histórico */
    newsletter:function(){return fonteOuErro("newsletter").then(function(c){
        return {v:{destaques:(c.v.destaques||[]).map(function(g){return {t:g.titulo_pt||g.t,cat:NUCLEO.nlCat(g.c).n,n:g.n||1}})},vazio:c.vazio,quando:c.quando,origem:c.origem}})},
    noticias:function(){return getJson("noticias.json").then(function(d){var l=(d.noticias||[]).slice(0,6).map(function(n){return {t:n.t,f:n.f,d:n.d}});return {v:l,vazio:!l.length,quando:d.coletado||null,origem:"arquivo do site"}})},
    /* o jogo dos Dodgers hoje (a mesma consulta pública do resumo falado do Início) */
    esportes:function(){var hoje=hojeISO();return getJson("https://statsapi.mlb.com/api/v1/schedule?sportId=1&teamId=119&date="+hoje+"&hydrate=team").then(function(d){
      var j=d&&d.dates&&d.dates[0]&&d.dates[0].games[0];if(!j)return {v:null,vazio:true,origem:"API pública",nota:"sem jogo dos Dodgers hoje"};
      var casa=j.teams.home.team.id===119,adv=(casa?j.teams.away:j.teams.home).team.name;
      return {v:"Os Dodgers jogam hoje "+(casa?"em casa contra ":"fora contra ")+adv+", às "+new Date(j.gameDate).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit",timeZone:"America/Sao_Paulo"})+" (Brasília).",origem:"API pública"}})},
    mercado:function(ini){return hojePag(function(f){return SB.from("compras").select("data,valor_total").gte("data",ini).order("data").range(f,f+999)}).then(function(l){return {v:l,vazio:!l.length,ultimo:hojeUltimo(l,"data"),origem:"banco"}})},
    alimentacao:function(ini){return hojePag(function(f){return SB.from("pedidos").select("data,total_pago").gte("data",ini).order("data").range(f,f+999)}).then(function(l){return {v:l,vazio:!l.length,ultimo:hojeUltimo(l,"data"),origem:"banco"}})},
    /* compras online do período e as recorrências ainda a confirmar (mesmo que antigas) */
    compras:function(ini){return hojePag(function(f){return SB.from("compras_online").select("data,loja,total_pago,fora_das_contas,status,recorrencia_status,recorrencia_texto,canal,natureza,historico,origem,impostos_info,categoria,compras_online_itens(total,desconto,natureza,total_linha,situacao)")
      .or("data.gte."+ini+",recorrencia_status.eq.a_confirmar").order("data").order("id").range(f,f+999)}).then(function(l){l=l.map(NUCLEO.coDeBanco);return {v:l,vazio:!l.length,ultimo:hojeUltimo(l,"data"),origem:"banco"}})},
    orcamentos:function(){return Promise.resolve().then(function(){return SB.from("orcamentos").select("categoria,valor")}).then(sbOk).then(function(l){return {v:l,vazio:!l.length,origem:"banco"}})},
    /* o que o relógio já mandou para o banco (60 dias para a prontidão, 14 de treinos); nunca chama a função garmin */
    saude:function(){var hoje=hojeISO(),ocultos=NUCLEO.TREINO_OCULTOS;
      /* a fonte única da Saúde (js/fonte-saude.js): leitura paginada e só o que é seu (marco de propriedade). Leitura incompleta é erro, como sempre foi aqui */
      return fonteOuErro("saude",{desdeDias:NUCLEO.somaDiasISO(hoje,-60),desdeAtiv:NUCLEO.somaDiasISO(hoje,-14),colsDia:"data,dados",colsAtiv:"inicio,tipo"}).then(function(c){
        if(c.parcial)throw new Error("a leitura do relógio falhou ("+c.falhas.join("; ")+")");
        var dias=c.v.dias,ult=dias[dias.length-1];return {v:{dias:dias,ativs:c.v.ativs.filter(function(a){return ocultos.indexOf(a.tipo)<0})},vazio:!dias.length,quando:ult?ult.data+"T23:59:00-03:00":null,ultimo:ult?ult.data:null,origem:"banco"}})},
    mba:function(){return fonteOuErro("mba").then(function(c){var hoje=hojeISO(),fin=c.v.fin;
      var o={aulas:c.v.aulas.filter(function(a){return a.data>=hoje}).slice(0,3),avals:c.v.avals.filter(function(a){return !a.feita}),
        progresso:fin?"MBA: "+fin.pagas+" de "+fin.ps.length+" parcelas pagas; falta pagar "+NUCLEO.hojeReais(fin.falta)+(fin.prox?"; próxima de "+NUCLEO.hojeReais(fin.prox.v)+" vence em "+fin.prox.venc:"")+".":""};
      return {v:o,vazio:!o.aulas.length&&!o.avals.length&&!fin,origem:c.origem}})},
    tempo:function(){return (TEMPO_HOJE?Promise.resolve(TEMPO_HOJE):getJson("https://api.open-meteo.com/v1/forecast?latitude=-23.50&longitude=-47.46&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&hourly=precipitation_probability,precipitation&timezone=America%2FSao_Paulo&forecast_days=2"))
      .then(function(d){var c=NUCLEO.chuvaAviso(d.hourly,d.current.time);
        return {v:"Em Sorocaba: "+Math.round(d.current.temperature_2m)+" graus agora, máxima "+Math.round(d.daily.temperature_2m_max[0])+", mínima "+Math.round(d.daily.temperature_2m_min[0])+(c?"; "+c.texto:"; sem chuva prevista nas próximas horas")+".",
          quando:d.current.time?d.current.time+":00-03:00":null,origem:TEMPO_HOJE?"memória do site":"API pública"}})}};
  /* todas as fontes, em paralelo, uma leitura por sessão (10 minutos); o botão de atualizar ou forcar leem de novo */
  function hojeColetar(forcar){
    try{hojeDono()}catch(e){return Promise.reject(e)}
    if(HOJE.prom)return HOJE.prom;
    if(HOJE.coleta&&!forcar&&!(typeof ATU!=="undefined"&&ATU.fresco)&&Date.now()-HOJE.quando<HOJE_VIDA)return Promise.resolve(HOJE.coleta);
    var hoje=hojeISO(),ini=new Date(Date.UTC(+hoje.slice(0,4),+hoje.slice(5,7)-2,1)).toISOString().slice(0,10),nomes=Object.keys(HOJE_LEITORES);
    /* a Família (quem é quem, para a IA) vem junto, pela fonte, mas não é uma das fontes do dia: a lista e a tela das fontes não mudam */
    HOJE.prom=precisa(HOJE_MODULOS).then(function(){return Promise.all([Promise.all(nomes.map(function(k){return hojeFonte(function(){return HOJE_LEITORES[k](ini)})})),fonteLer("familia")])})
      .then(function(rr){var r=rr[0],f={};nomes.forEach(function(k,i){f[k]=r[i]});HOJE.coleta={hoje:hoje,quando:new Date().toISOString(),fontes:f,quem:rr[1].ok?NUCLEO.hojeQuemDe(rr[1].v.integrantes):""};HOJE.quando=Date.now();HOJE.prom=null;return HOJE.coleta},
        function(e){HOJE.prom=null;throw e});
    return HOJE.prom}
  /* as regras do dia e o pacote de fatos (o que a IA recebe), prontos sem IA */
  /* quem é quem, pela fonte da Família (bebê, cachorro, veículos; NUCLEO.hojeQuemDe): sem isso a IA chamou a Olivia de pet */
  function hojeMontar(forcar){return hojeColetar(forcar).then(function(c){var x=NUCLEO.hojeContexto(c.fontes,c.hoje,Date.now(),undefined,{quem:c.quem||""});x.hoje=c.hoje;x.coletado=c.quando;return x})}
  /* ===== Escopo deste aparelho. Tudo que o RAC Hoje guarda aqui (análises, tentativas, chamadas sem resultado, trava entre abas) fica numa chave POR CONTA
     (nome + ":" + id do usuário): outra conta que entre neste navegador, sem passar pelo Sair, não enxerga nem altera o que é da anterior, e o registro
     da anterior continua lá se ela voltar. Sem id da conta, nada é lido nem gravado. A memória da página também é zerada quando a conta muda
     (sem onAuthStateChange: a conferência acontece a cada leitura e gravação, então não há listener para duplicar). ===== */
  function hojeUidReal(){return typeof EU!=="undefined"&&EU&&EU.id?String(EU.id):null}
  /* com a sessão suspensa (ver "Sessão em outra aba" abaixo) NÃO há conta: nada é lido, gravado nem mostrado até a identidade ser confirmada */
  function hojeUid(){return HOJE.suspenso?null:hojeUidReal()}
  function hojeZerar(){HOJE.coleta=null;HOJE.quando=0;HOJE.prom=null;HOJE.ia={};HOJE.mem={};HOJE.pendMem=null;HOJE.fila={};
    if(typeof HJ!=="undefined"){HJ.x=null;HJ.sel=null;HJ.erro=null;HJ.aviso="";HJ.ocupado=false}}
  function hojeEscopo(){var u=hojeUid();if(u===HOJE.uid)return u;
    if(HOJE.uid!==null)hojeZerar();
    HOJE.uid=u;if(u&&typeof hojeLimparLocal==="function")hojeLimparLocal(u);return u}
  /* ===== Sessão em outra aba. O app não escuta onAuthStateChange e esta etapa não mexe na autenticação. O Supabase (mercado.js: persistSession, storageKey
     "rac-mercado-auth") guarda a sessão no localStorage; quando OUTRA aba entra, sai ou troca de conta, o navegador dispara o evento "storage" NESTA aba
     (nunca na que gravou). Um listener só (hojeOuvir) olha essa chave: valor apagado = saiu; valor com outro user.id = outra conta; mesmo user.id = só
     renovação do token (ignorada, não apaga nada); valor ilegível = trata como troca. Ao detectar (só para o dono; a casa nem passa por aqui), a aba fica
     SUSPENSA: memória, tela, pergunta digitada e histórico em memória são esvaziados na hora, o conteúdo guardado no aparelho é reduzido aos metadados de
     segurança (hojeLimparLocal) e nada é lido, gravado ou chamado. A nova conta NÃO é adotada por esta página (o resto do app continua com a identidade antiga):
     a identidade só é confirmada quando a página entra de novo (recarregar, ou entrar() → hojeAoEntrar). Limites: não vê expiração nem revogação no servidor,
     nem a mudança feita nesta mesma aba, nem navegador sem localStorage; só confia no que o navegador entrega no evento. ===== */
  var HOJE_AUTH_CHAVE="rac-mercado-auth";
  var HOJE_MSG_SESSAO={saiu:"Você saiu da conta em outra aba. Por segurança, o RAC Hoje foi esvaziado nesta aba. Recarregue a página para entrar de novo.",
    outra_conta:"Outra conta entrou em outra aba deste aparelho. Por segurança, o RAC Hoje desta aba foi esvaziado e não mostra nada até a nova conta ser confirmada. Recarregue a página para confirmar quem entrou."};
  /* devolve true se este evento era a mudança de sessão (tratada, ou já tratada antes) */
  function hojeSessaoMudou(ev){
    if(!ev||(ev.key!==null&&ev.key!==HOJE_AUTH_CHAVE))return false;
    var atual=hojeUidReal();if(!atual||typeof isOwner!=="function"||!isOwner())return false;/* sem conta, ou a casa: nada a esconder, nada muda */
    if(HOJE.suspenso)return true;/* já suspensa: repetir não limpa de novo nem gera efeito */
    var nv=ev.key===null?null:ev.newValue,novo=null;
    if(nv!=null){try{var s=JSON.parse(nv);novo=s&&s.user&&s.user.id?String(s.user.id):null}catch(e){novo=null}
      if(novo===atual)return true}/* a mesma conta renovou o token: nada a fazer */
    HOJE.suspenso={motivo:nv==null?"saiu":"outra_conta",quando:Date.now()};
    hojeZerar();HOJE.uid=null;
    if(typeof hojeLimparLocal==="function"){if(nv==null)hojeLimparLocal();else if(novo)hojeLimparLocal(novo)}/* valor ilegível: o armazenamento não é tocado (pode ser da conta nova) */
    hjSessaoLimpar();return true}
  /* esvazia a tela e tudo o que ela guarda em memória, e deixa só o aviso */
  function hjSessaoLimpar(){HOJE.aoChegar=null;if(typeof HJ==="undefined")return;
    if(HJ.tmr){clearTimeout(HJ.tmr);HJ.tmr=null}
    HJ.x=null;HJ.sel=null;HJ.erro=null;HJ.aviso="";HJ.ocupado=false;HJ.cfg=undefined;HJ.exibida=null;HJ.slotHist=null;HJ.slotPend=null;HJ.slotAviso=null;HJ.hero=HJ.arqCard=HJ.arq=null;HJ.arqVez=(HJ.arqVez||0)+1;HJ.corpo=null;
    try{var root=typeof $==="function"?$("#rachoje-view"):null;if(root)hjSessaoAviso(root)}catch(e){}}
  function hjSessaoAviso(root){root.innerHTML="";root.appendChild(h("div",{class:"panel"},h("p",{class:"empty",role:"status",text:HOJE_MSG_SESSAO[HOJE.suspenso.motivo]})))}
  /* o listener único do evento "storage": a sessão primeiro; depois, só se a tela está aberta, o histórico entre abas. Idempotente (HOJE.ouvindo). */
  function hojeOuvir(){
    if(!HOJE.ouvindo&&typeof window.addEventListener==="function"){HOJE.ouvindo=true;
      window.addEventListener("storage",function(ev){if(hojeSessaoMudou(ev))return;var u=hojeUid();
        /* só chaves do RAC Hoje desta conta, e nunca a trava; junta rajadas num repinte só; o handler só lê (não grava, não chama a IA, não gera evento de volta) */
        if(!ev||!ev.key||!u||ev.key.indexOf("rac-hoje-ia")!==0||ev.key.slice(-(u.length+1))!==":"+u||ev.key.indexOf(HOJE_TRAVA)===0||HJ.tmr)return;
        HJ.tmr=setTimeout(hjEntreAbas,150)})}}
  /* a conta foi confirmada pelo app (entrar()): termina a suspensão e entra no escopo da identidade confirmada */
  function hojeConfirmar(){HOJE.suspenso=null;return hojeEscopo()}
  function hojeK(k){var u=hojeEscopo();return u?k+":"+u:null}
  function hojeLerLocal(k,p){var c=hojeK(k);if(!c)return p;try{var v=JSON.parse(localStorage.getItem(c)||"null");return v==null?p:v}catch(e){return p}}
  /* devolve se o navegador aceitou gravar (cheio, bloqueado ou sem conta: false) */
  function hojeGuardarLocal(k,v){var c=hojeK(k);if(!c)return false;try{localStorage.setItem(c,JSON.stringify(v));return true}catch(e){return false}}
  function hojeCopia(o){return JSON.parse(JSON.stringify(o))}
  /* os fatos de um pedido, lidos do próprio texto enviado (<fato id fonte periodo>…</fato>): o registro não guarda a lista duas vezes */
  function hojeFatosDoTexto(t){var f=[];String(t||"").split("\n").forEach(function(l){var m=/^<fato id="(f\d+)" fonte="([^"]*)" periodo="[^"]*">([\s\S]*)<\/fato>$/.exec(l);if(m)f.push({id:m[1],fonte:m[2],texto:m[3]})});return f}
  function hojeHora(iso){var d=new Date(iso);return isFinite(d.getTime())?d.toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"}):""}
  /* o cache do aparelho + o desta sessão (se o navegador não deixou gravar, a análise concluída continua à mão até fechar a página) */
  function hojeCacheTudo(){var c=hojeLerLocal(HOJE_IA_CACHE,{}),m=HOJE.mem;if(!c||typeof c!=="object")c={};Object.keys(m).forEach(function(k){if(!c[k])c[k]=m[k]});return c}

  /* ===== Chamadas sem resultado (P2/P8). Cada chamada paga deixa um registro NESTE aparelho ANTES de sair (rac-hoje-ia-pend) e ele só some quando
     (a) a análise chegou e foi gravada, (b) o servidor recusou ANTES de reservar (código conhecido, sem id: evidência), ou (c) o dono dispensa o
     registro pelo botão. Nada mais apaga: nem o prazo, nem a quantidade, nem falta de espaço (o espaço se faz tirando análises já resolvidas e, só se ainda
     faltar, o CONTEÚDO do pedido de registros antigos: o registro fica). O servidor não guarda o conteúdo da resposta (ia_uso só tem estado, tokens e custo):
     repetir a MESMA chave nunca cobra duas vezes, mas também não devolve a análise já feita.
     Estados: enviada (saiu e não voltou), incerta (não se sabe se chegou nem se foi cobrada), consumida (o servidor já usou esta chave).
     O registro guarda a chave original, o pedido (entrada) e o retrato dos fatos: o reenvio usa exatamente isso, nunca recalcula nada. ===== */
  function hojePendLer(){var p=hojeLerLocal(HOJE_IA_PEND,{});if(!p||typeof p!=="object"||Array.isArray(p))p={};
    /* o que só existe (ou é mais novo) na memória da página vem marcado; o que já está igual no aparelho não é marcado */
    var m=HOJE.pendMem;if(m)Object.keys(m).forEach(function(k){var igual=p[k]&&JSON.stringify(p[k])===JSON.stringify(m[k]);p[k]=hojeCopia(m[k]);if(!igual)p[k].soMemoria=true});return p}
  /* Nada é apagado para abrir espaço: se o navegador recusar, a versão nova fica só na memória da página (pendMem) e quem chamou é avisado (false). */
  function hojePendGravar(p){Object.keys(p).forEach(function(k){if(p[k])delete p[k].soMemoria});var ok=hojeGuardarLocal(HOJE_IA_PEND,p);
    if(ok)HOJE.pendMem=null;else HOJE.pendMem=hojeCopia(p);
    return ok}
  function hojePendMarcar(chave,o){var p=hojePendLer(),e=p[chave]||{};Object.keys(o).forEach(function(k){if(o[k]!==undefined)e[k]=o[k]});e.chave=chave;delete e.soMemoria;p[chave]=e;return hojePendGravar(p)}
  function hojePendTirar(chave){var p=hojePendLer();if(p[chave]){delete p[chave];if(HOJE.pendMem)delete HOJE.pendMem[chave];hojePendGravar(p)}}
  /* o pedido original está guardado inteiro? Só então "reenviar o mesmo pedido" é seguro */
  function hojeReenvioSeguro(e){return !!(e&&e.chave&&e.entrada&&typeof e.entrada.texto==="string"&&e.entrada.texto&&e.entrada.data&&e.snap&&e.snap.pacote)}
  /* limites seguros (nada é descartado: ao chegar neles a chamada paga NÃO sai, antes de enviar, e o motivo é dito): registros, análises guardadas e tamanho total */
  function hojeLimites(){var p=hojePendLer(),c=hojeLerLocal(HOJE_IA_CACHE,{}),n=0,np=Object.keys(p).length,nc=Object.keys(c||{}).length;
    [HOJE_IA_CACHE,HOJE_IA_TENT,HOJE_IA_PEND].forEach(function(k){try{var kk=hojeK(k);n+=kk?(localStorage.getItem(kk)||"").length:0}catch(e){}});
    if(np>=HOJE_PEND_LIMITE)return {codigo:"limite_registros",motivo:"Há "+np+" chamadas sem resultado neste aparelho (o limite seguro é "+HOJE_PEND_LIMITE+"). Nada foi enviado nem cobrado. Resolva ou dispense algumas em \"Chamadas sem resultado\" antes de pedir outra análise: nenhuma é apagada sozinha."};
    if(nc>=HOJE_CACHE_LIMITE)return {codigo:"limite_analises",motivo:"Há "+nc+" análises guardadas neste aparelho (o limite seguro é "+HOJE_CACHE_LIMITE+"). Nada foi enviado nem cobrado. Exclua alguma em \"Guardadas neste aparelho\" antes de pedir outra: nenhuma é apagada sozinha, e o servidor não guarda o texto."};
    if(n>HOJE_LOCAL_MAX)return {codigo:"limite_espaco",motivo:"O RAC Hoje já usa "+Math.round(n/1000)+" mil caracteres do armazenamento deste aparelho (o limite seguro é "+Math.round(HOJE_LOCAL_MAX/1000)+" mil). Nada foi enviado nem cobrado. Exclua análises antigas ou dispense registros resolvidos antes de pedir outra."};
    return null}
  /* o dono exclui uma análise guardada (o servidor não guarda o texto: não há como recuperá-la) */
  function hojeExcluirAnalise(chave){hojeDono();var c=hojeLerLocal(HOJE_IA_CACHE,{}),tinha=!!(c&&c[chave]||HOJE.mem[chave]);if(c&&c[chave]){delete c[chave];hojeGuardarLocal(HOJE_IA_CACHE,c)}delete HOJE.mem[chave];return tinha}
  function hojeIntencao(hoje,pergunta){return NUCLEO.hojeChave(hoje,"intencao",pergunta||"",0)}
  /* chamadas ainda sem resultado da MESMA intenção (o dia + a pergunta), com qualquer chave */
  function hojePendDaIntencao(intencao,exceto){var p=hojePendLer(),c=hojeCacheTudo();
    return Object.keys(p).filter(function(k){return k!==exceto&&p[k]&&p[k].intencao===intencao&&!c[k]}).map(function(k){return p[k]})}
  /* Coordenação entre abas: SÓ com Web Locks (navigator.locks; Chrome 69, Firefox 96, Safari 15.4). Não existe mais reserva em localStorage: ela não era atômica
     (entre ler e gravar, duas abas passavam) e não serve para autorizar chamada paga. O bloqueio é um por conta, pedido com "ifAvailable": quem não o consegue
     NÃO espera nem tenta de novo, só informa. Ele cobre a seção crítica E a chamada em voo (até a resposta ou o tempo esgotado desta aba) e o navegador o
     solta sozinho se a aba fechar ou travar. Sem navigator.locks, ou se o navegador recusar o pedido, NADA é feito: sem chave nova, sem tentativa contada,
     sem registro, sem envio. Depois de um tempo esgotado o bloqueio é solto, mas quem segura a mesma intenção é o registro de chamada (persistido), não o bloqueio. */
  function hojeLocks(){try{var l=typeof navigator!=="undefined"&&navigator&&navigator.locks;return l&&typeof l.request==="function"?l:null}catch(e){return null}}
  function hojeCoordenar(fazer,det,reenvio,ja){var uid=hojeUid();
    if(!uid)return Promise.resolve(hojeSemEnvio("sem_registro","Não há conta identificada neste aparelho; nada foi enviado.",det));
    /* o mesmo pedido já em voo NESTA aba (dois toques seguidos): é a mesma chamada, não uma segunda */
    function igual(){var j=ja&&ja();return j||null}
    function ocupada(){return igual()||(HOJE.emVoo?hojeSemEnvio("em_andamento_aqui","Já há uma análise em andamento nesta aba. Espere ela terminar: nada novo foi enviado.",det,"em_curso"):hojeSemTrava("ocupada",det,reenvio))}
    if(HOJE.emVoo)return Promise.resolve(ocupada());
    var L=hojeLocks();if(!L)return Promise.resolve(hojeSemTrava("sem_locks",det,reenvio));
    var rodando=false;
    function rodar(){rodando=true;HOJE.emVoo=true;var p;try{p=Promise.resolve(fazer())}catch(e){p=Promise.reject(e)}return p.then(function(v){HOJE.emVoo=false;return v},function(e){HOJE.emVoo=false;throw e})}
    var ped;try{ped=L.request("rac-hoje-ia:"+uid,{ifAvailable:true},function(lock){return lock?rodar():ocupada()})}catch(e){return Promise.resolve(hojeSemTrava("sem_locks",det,reenvio))}
    /* o navegador recusou o pedido (ex.: contexto sem permissão) antes de entregar o bloqueio: nada rodou. Um erro de DEPOIS da entrega é da própria análise e segue como era. */
    return Promise.resolve(ped).then(null,function(e){if(rodando)throw e;return hojeSemTrava("sem_locks",det,reenvio)})}
  /* quando o bloqueio não é dado: outra aba (nada enviado por esta) ou o navegador sem a proteção necessária (nada enviado, nada contado) */
  function hojeSemTrava(t,det,reenvio){return t==="sem_locks"?hojeSemEnvio("sem_web_locks","Este navegador não oferece a proteção necessária (Web Locks) para iniciar uma análise com segurança entre as abas, ou não deixou obter o bloqueio. Nada foi enviado, nada foi cobrado, e nenhuma chave nova nem tentativa foi criada"+(reenvio?"; o registro da chamada anterior continua como estava":"")+". Nada é repetido sozinho: use um navegador atual (Chrome, Edge, Firefox ou Safari 15.4 ou mais novo) e tente de novo.",det,"sem_protecao")
    :hojeSemEnvio("outra_aba","Outra aba deste aparelho está processando uma análise"+(reenvio?" ou um reenvio":"")+" agora. Nada foi enviado por esta aba. Espere ela terminar (ou o resultado dela aparecer aqui) e tente de novo.",det,"em_curso")}
  var HOJE_MSG_SEM_ESPACO="Não há espaço neste aparelho para guardar o registro de segurança desta chamada (armazenamento do navegador cheio ou bloqueado). Por isso a chamada NÃO foi feita e nada foi cobrado. Nenhuma análise ou registro guardado foi apagado para abrir espaço: exclua análises antigas ou dispense registros já resolvidos (Histórico recente), ou libere espaço nos dados do site no navegador, e tente de novo.";
  /* em_curso: saiu há pouco (esta ou outra aba); incerta; consumida */
  function hojeSituacao(e,agora){if(e.estado==="enviada"){var q=Date.parse(e.quando||"");return isFinite(q)&&agora-q<HOJE_IA_PRAZO+60e3?"em_curso":"incerta"}return e.estado==="consumida"?"consumida":"incerta"}
  /* códigos com que a rac-ia recusa ANTES de reservar a chamada (contrato.ts / servico.ts: nada reservado, nada cobrado). Só com um deles, SEM id e SEM estado, a
     recusa conta como "sem cobrança". "interno", "tempo_esgotado", "provedor_*", "resposta_invalida" e qualquer código novo ou ausente NÃO contam. */
  var HOJE_SEM_RESERVA=["metodo","nao_autenticado","sem_permissao","entrada_invalida","muito_grande","limite_de_uso","orcamento_esgotado","configuracao","configuracao_ausente","modo_demo","acao_em_demo","sem_real","papel_em_demo"];
  /* uma resposta da rac-ia que NÃO virou análise: o servidor já usou a chave (id/estado/repetida) ou há evidência de que não reservou nada (livre)? */
  function hojeClassificar(r){var cod=r&&r.erro&&r.erro.codigo||null,id=r&&r.id||null,est=r&&r.estado||null,usd=r&&r.consumo&&r.consumo.estimado_rac_usd;
    if(cod==="repetida")return {livre:false,estado:"consumida",cobranca:"incerta"};
    if(cod==="em_andamento")return {livre:false,estado:"enviada",cobranca:"incerta"};
    if(cod==="rede")return {livre:false,estado:"incerta",cobranca:"incerta"};
    if(r&&r.ok===true&&r.modo==="DEMO")return {livre:true,estado:null,cobranca:"nenhuma"};/* o próprio servidor diz que é simulação: nada foi chamado */
    if(id||est)return {livre:false,estado:"consumida",cobranca:est!=="incerto"&&usd>0?"provavel":"incerta"};
    if(cod&&HOJE_SEM_RESERVA.indexOf(cod)>=0)return {livre:true,estado:null,cobranca:"nenhuma"};
    return {livre:false,estado:"incerta",cobranca:"incerta"}}
  function hojeCobrancaTxt(c,usd){var v=usd!=null?" (estimativa do RAC: "+NUCLEO.iaUsdFino(usd)+")":"";
    return c==="nenhuma"?"Sem cobrança: o servidor recusou o pedido antes de reservar a chamada.":c==="provavel"?"O servidor registrou uso nesta chamada"+v+": provavelmente foi cobrada; confira em Custos de IA.":
      "Não dá para afirmar se houve cobrança"+v+"; confira em Custos de IA."}
  /* o registro vira um "erro" que a tela sabe mostrar, com o que se pode e o que não se pode fazer. A frase de abertura depende do que o servidor disse (codigo). */
  function hojeErroDePend(e,agora){var s=hojeSituacao(e,agora),hh=hojeHora(e.quando),cod=e.codigo||null,seguro=hojeReenvioSeguro(e),r={ok:false,bloqueada:true,situacao:s,chave:e.chave,rotulo:e.rotulo||"",quando:e.quando,codigo:cod,id:e.id||null,
      estado:e.estadoServidor||null,cobranca:e.cobranca||"incerta",consumo:e.estimado!=null?{estimado_rac_usd:e.estimado}:null,podeReenviar:false,podeNova:false,recuperavel:null,soMemoria:!!e.soMemoria};
    var cob=hojeCobrancaTxt(r.cobranca,e.estimado);
    if(s==="em_curso"){r.recuperavel="talvez";
      r.motivo=(cod==="em_andamento"?"O servidor informa que este pedido ainda está sendo processado.":"Esta análise já foi enviada"+(hh?" às "+hh:"")+" (por esta aba ou por outra aberta neste aparelho) e a resposta ainda não chegou.")+
        " Nada será enviado de novo enquanto isso. Se ela chegar com esta tela aberta, é guardada sozinha."}
    else if(s==="consumida"){r.recuperavel="nao";r.podeNova=true;
      r.motivo=(cod==="repetida"?"O servidor reconheceu esta chave: este pedido já tinha sido processado antes (repetido). Ele não informa se aquela primeira chamada foi cobrada.":
        cod==="resposta_invalida"?"A chamada foi processada, mas a resposta da IA veio incompleta ou fora do formato e não virou análise.":
        cod==="nao_guardada"?"A análise chegou, mas este aparelho não conseguiu guardá-la.":"O servidor já usou este pedido"+(hh?" (enviado às "+hh+")":"")+".")+
        " Ele não guarda o texto da análise e ela não está guardada neste aparelho: não dá para recuperá-la. Enviar o mesmo pedido de novo não devolve nada. "+cob}
    else{r.recuperavel="talvez";r.podeNova=true;r.podeReenviar=seguro;
      r.motivo=(cod==="rede"?"Falha de rede: a chamada saiu"+(hh?" às "+hh:"")+" e a resposta não voltou. Não dá para saber se a chamada chegou ao servidor.":
        cod==="tempo_esgotado"?"A IA não respondeu a tempo (chamada enviada"+(hh?" às "+hh:"")+"). Ela pode ter sido feita e fica registrada; não é repetida sozinha. Não dá para saber se o servidor a recebeu.":
        "Uma chamada saiu"+(hh?" às "+hh:"")+" e a resposta não chegou. Não dá para saber se o servidor a recebeu.")+
        " "+cob+" Se a resposta chegar com esta tela aberta, é guardada sozinha."+
        (seguro?"":" O conteúdo original do pedido não está mais neste aparelho, então \"reenviar o mesmo pedido\" não é oferecido: reenviar com os dados de agora seria outro pedido.")}
    if(e.soMemoria)r.motivo+=" Atenção: o navegador recusou gravar a atualização mais nova deste registro (armazenamento cheio ou bloqueado), e ela só existe na memória desta página. O que já estava gravado continua no aparelho e será tratado como incerto; fechar a página perde apenas o detalhe novo. Nada foi apagado para abrir espaço. Anote o horário e confira em Custos de IA.";
    return r}
  function hojePendencias(){var p=hojePendLer(),c=hojeCacheTudo(),agora=Date.now();
    return Object.keys(p).filter(function(k){return !c[k]}).map(function(k){return hojeErroDePend(p[k],agora)}).sort(function(a,b){return (a.quando||"")<(b.quando||"")?1:-1})}
  /* o dono dispensa um registro (só consumida ou incerta): apaga só o aviso deste aparelho; não desfaz nada no servidor */
  /* o que o dono precisa saber antes de dispensar: o aviso sai E o bloqueio daquela tentativa também */
  var HOJE_TXT_DISPENSAR="Dispensar remove este aviso e libera o bloqueio desta tentativa neste aparelho. Não cancela nada no servidor nem desfaz uma cobrança: se a chamada foi cobrada, o valor continua em Custos de IA e no Console. Se você pedir a MESMA análise de novo, o servidor reconhece a chave e responde \"repetido\" (sem texto); se pedir uma NOVA análise, ela usa outra chave e pode ser cobrada de novo.";
  function hojeDispensar(chave){hojeDono();var e=hojePendLer()[chave];if(!e||hojeSituacao(e,Date.now())==="em_curso")return false;hojePendTirar(chave);return true}
  /* o retrato compacto das fontes, guardado com a análise (o estado de cada fonte NA HORA em que ela foi feita) */
  function hojeEstadosCompactos(est){return (est||[]).map(function(e){return {k:e.k,nome:e.nome,estado:e.estado,detalhe:e.detalhe||"",origem:e.origem||null,ultimo:e.ultimo||null,quando:e.quando||null,nota:e.nota||null}})}

  /* análise com a IA real. Cache por pacote de fatos (+ pergunta): o mesmo dia com os mesmos dados não é pago de novo; nova=true é a
     nova análise pedida pelo dono (outra chave). Falha da IA nunca vira análise: volta ok:false com o motivo, e o determinístico à parte.
     Sem fonte útil (só a data, o tempo ou falhas) nada é chamado. Chamada sem resultado deixa registro e NÃO é repetida sozinha; o dono escolhe
     entre reenviar o mesmo pedido (reenviar:true + chave: a chave e o pedido ORIGINAIS guardados no registro, sem recalcular nada, sem contar tentativa)
     e uma nova análise (nova:true, outra chave, nova cobrança). Duas abas: a seção crítica abaixo (trava + registro da mesma intenção) impede duas chamadas
     da mesma intenção ao mesmo tempo, com a mesma chave ou com chaves diferentes. */
  function hojeBloqueado(pend,det){var b=hojeErroDePend(pend,Date.now());b.deterministico=det||null;return b}
  /* nada saiu: o motivo e o que isso quer dizer para a cobrança (nada) */
  function hojeSemEnvio(codigo,motivo,det,situacao){return {ok:false,bloqueada:true,semEnvio:true,situacao:situacao||"sem_registro",codigo:codigo,motivo:motivo,cobranca:"nenhuma",deterministico:det||null}}
  function hojeAnalisar(o){o=o||{};
    try{hojeDono()}catch(e){return Promise.reject(e)}
    if(o.reenviar)return hojeReenviar(o);
    return hojeMontar(o.forcar).then(function(x){
      var det={itens:x.itens,mudancas:x.mudancas,financas:x.financas,saude:x.saude,vagas:x.vagas,estados:x.estados,origem:"regras do RAC (sem IA)"};
      var uteis=NUCLEO.hojeFontesUteis(x.estados);
      if(!uteis.ok)return {ok:false,bloqueada:true,situacao:"sem_fontes",codigo:"sem_fontes_uteis",motivo:uteis.motivo,deterministico:det};
      /* a chave não depende do tempo, das notícias nem da Newsletter (ruído): só eles mudarem não vira outra análise paga */
      var pergunta=NUCLEO.hojeLimpar(o.pergunta||"").slice(0,500),ident=NUCLEO.hojeTextoChave(x.texto),base=NUCLEO.hojeChave(x.hoje,ident,pergunta,0),
        rotulo=pergunta?"Pergunta: "+pergunta.slice(0,80):"Análise do dia",intencao=hojeIntencao(x.hoje,pergunta),uid=hojeUid();
      /* o que não envia nada nem muda nada não precisa do bloqueio entre abas: a mesma análise já em voo nesta aba, ou já guardada */
      var vivo=Object.keys(HOJE.ia).filter(function(k){return k===base||k.indexOf(base+"-")===0})[0];
      if(o.nova&&vivo)return HOJE.ia[vivo];
      if(!o.nova){var t0=hojeLerLocal(HOJE_IA_TENT,{}),c0=NUCLEO.hojeChave(x.hoje,ident,pergunta,t0[base]||0),k0=hojeCacheTudo()[c0];
        if(k0)return {ok:true,deCache:true,analise:k0,deterministico:det,fatos:x.fatos};
        if(HOJE.ia[c0])return HOJE.ia[c0]}
      /* seção crítica: dentro do bloqueio entre abas, tudo lido de novo (outra aba pode ter mexido) */
      var fk=base+(o.nova?"|nova":"|n");if(HOJE.fila[fk])return HOJE.fila[fk];/* dois pedidos iguais no mesmo instante, nesta aba: um só */
      var P=hojeCoordenar(function(){
        var tents=hojeLerLocal(HOJE_IA_TENT,{}),abertas=hojePendDaIntencao(intencao),curso=abertas.filter(function(e){return hojeSituacao(e,Date.now())==="em_curso"})[0];
        if(o.nova&&curso)return hojeBloqueado(curso,det);
        var n=(tents[base]||0)+(o.nova?1:0),chave=NUCLEO.hojeChave(x.hoje,ident,pergunta,n),cache=hojeCacheTudo();
        if(!o.nova){
          if(cache[chave])return {ok:true,deCache:true,analise:cache[chave],deterministico:det,fatos:x.fatos};
          if(HOJE.ia[chave])return HOJE.ia[chave];
          var pend=hojePendLer()[chave]||abertas[0]||null;if(pend)return hojeBloqueado(pend,det)}
        var lim=hojeLimites();if(lim)return hojeSemEnvio(lim.codigo,lim.motivo,det);
        if(o.nova){tents[base]=n;if(!hojeGuardarLocal(HOJE_IA_TENT,tents))return hojeSemEnvio("sem_registro",HOJE_MSG_SEM_ESPACO,det)}
        var texto=x.texto+(pergunta?"<pergunta>"+pergunta+"</pergunta>":""),snap={estados:hojeEstadosCompactos(x.estados),pacote:hojePacote(x),hoje:x.hoje},entrada={texto:texto,data:x.hoje};
        /* o registro sai ANTES da chamada, com a chave e o pedido originais: se a página fechar ou o prazo estourar, fica a prova de que ela saiu e o que foi enviado.
           Se o aparelho não consegue gravar o registro, a chamada paga NÃO é feita (e nada guardado é apagado para abrir espaço). */
        if(!hojePendMarcar(chave,{estado:"enviada",quando:new Date().toISOString(),rotulo:rotulo,hoje:x.hoje,intencao:intencao,pergunta:pergunta,codigo:null,id:null,estimado:null,estadoServidor:null,cobranca:"incerta",entrada:entrada,snap:snap})){
          hojePendTirar(chave);return hojeSemEnvio("sem_registro",HOJE_MSG_SEM_ESPACO,det)}
        return hojeEnviar({chave:chave,entrada:entrada,snap:snap,fatos:x.fatos,pergunta:pergunta,rotulo:rotulo,det:det,uid:uid})},det,false,function(){
        if(o.nova){var v=Object.keys(HOJE.ia).filter(function(k){return k===base||k.indexOf(base+"-")===0})[0];return v?HOJE.ia[v]:null}
        return HOJE.ia[NUCLEO.hojeChave(x.hoje,ident,pergunta,(hojeLerLocal(HOJE_IA_TENT,{})[base]||0))]||null});
      HOJE.fila[fk]=P;var lib=function(){delete HOJE.fila[fk]};P.then(lib,lib);return P})}
  /* reenvio: a chave, o pedido e o retrato vêm do registro, nunca do pacote de agora, e a tentativa NÃO é contada. Passa pelo mesmo bloqueio entre abas. */
  function hojeReenviar(o){var uid=hojeUid();
    if(o.chave&&HOJE.ia[o.chave])return HOJE.ia[o.chave];
    return hojeCoordenar(function(){var agora=Date.now(),e=o.chave&&hojePendLer()[o.chave];
      if(!e)return hojeSemEnvio("registro_ausente","Não encontrei neste aparelho o registro da chamada original; sem ele não dá para reenviar o mesmo pedido com segurança. Nada foi enviado.",null);
      if(hojeSituacao(e,agora)!=="incerta"||!hojeReenvioSeguro(e))return hojeBloqueado(e,null);
      if(!hojePendMarcar(e.chave,{estado:"enviada",quando:new Date(agora).toISOString(),reenvios:(e.reenvios||0)+1,codigo:null})){
        hojePendMarcar(e.chave,{estado:e.estado,quando:e.quando,reenvios:e.reenvios||0,codigo:e.codigo||null});return hojeSemEnvio("sem_registro",HOJE_MSG_SEM_ESPACO,null)}
      return hojeEnviar({chave:e.chave,entrada:e.entrada,snap:e.snap,fatos:null,pergunta:e.pergunta||"",rotulo:e.rotulo||"",det:null,uid:uid,reenvio:true,anterior:{estado:e.estado,quando:e.quando,codigo:e.codigo||null}})},null,true,function(){return o.chave?HOJE.ia[o.chave]||null:null})}
  /* a chamada em si (uma vez, com a chave e o pedido recebidos) e o que fazer com cada resposta */
  function hojeEnviar(c){var chave=c.chave,snap=c.snap,fatos=c.fatos||hojeFatosDoTexto(c.entrada.texto),chamada,antes=false;
    try{chamada=Promise.resolve(racIA("hoje","hoje.analise",{texto:c.entrada.texto,imagens:[]},{data:c.entrada.data},chave))}catch(e){antes=true;chamada=Promise.reject(e)}
    if(antes)return chamada.then(null,function(e){
      /* falhou antes de sair do navegador: nada foi enviado. No reenvio, o registro volta ao estado de antes (continua incerto) */
      if(c.reenvio)hojePendMarcar(chave,{estado:c.anterior.estado,quando:c.anterior.quando,codigo:c.anterior.codigo});else hojePendTirar(chave);
      return {ok:false,semEnvio:true,situacao:c.reenvio?"incerta":"livre",codigo:"antes_do_envio",cobranca:c.reenvio?"incerta":"nenhuma",chave:chave,deterministico:c.det,
        motivo:"Falhou antes de enviar ("+(e&&e.message||e)+"). Nada saiu do navegador por esta tentativa"+(c.reenvio?"; o registro anterior continua como estava, sem resposta e com cobrança desconhecida.":" e nada foi cobrado.")}});
    /* a resposta, quando vem: análise real e no formato (guardada) ou erro (e o que o servidor diz da chave); serve também à resposta que chega depois do prazo */
    function fechar(r){var res=r&&r.resultado;
      if(hojeUid()!==c.uid)return {ok:false,situacao:"incerta",codigo:"conta_mudou",cobranca:"incerta",chave:chave,deterministico:c.det,motivo:"A conta mudou enquanto a chamada estava no ar: o resultado não foi guardado nem mostrado. O registro da chamada continua na conta anterior."};
      /* só conta como análise a resposta REAL, concluída e no formato; DEMO ou erro nunca é apresentado como análise */
      if(!(r&&r.ok&&r.modo==="REAL"&&res&&!res._demo&&Array.isArray(res.atencao)&&res.atencao.length&&res.resumo)){
        var cl=hojeClassificar(r),cu=r&&r.consumo&&r.consumo.estimado_rac_usd,cod=r&&r.erro&&r.erro.codigo||null;
        if(cl.livre)hojePendTirar(chave);
        else hojePendMarcar(chave,{estado:cl.estado,quando:cl.estado==="enviada"?new Date().toISOString():undefined,codigo:cod,id:r&&r.id||null,estimado:cu!=null?cu:null,estadoServidor:r&&r.estado||null,cobranca:cl.cobranca,
          entrada:cl.estado==="consumida"?null:undefined,snap:cl.estado==="consumida"?null:undefined});
        var out={ok:false,motivo:(r&&r.mensagem)||"A IA não respondeu.",codigo:cod,id:r&&r.id||null,estado:r&&r.estado||null,consumo:r&&r.consumo||null,deterministico:c.det,chave:chave,
          situacao:cl.livre?"livre":hojeSituacao(hojePendLer()[chave]||{estado:cl.estado,quando:new Date().toISOString()},Date.now()),cobranca:cl.cobranca};
        if(cl.livre)out.motivo="Falha antes do envio: o servidor recusou o pedido antes de reservar a chamada ("+out.motivo+").";
        if(!cl.livre){var pe=hojePendLer()[chave];if(pe){var ed=hojeErroDePend(pe,Date.now());out.podeReenviar=ed.podeReenviar;out.podeNova=ed.podeNova;out.recuperavel=ed.recuperavel;out.soMemoria=ed.soMemoria;out.motivo=ed.motivo+" (resposta: "+out.motivo+")"}}
        return out}
      var a={id:r.id,chave:chave,quando:new Date().toISOString(),hoje:snap.hoje,resultado:res,consumo:r.consumo,avisos:r.avisos||[],
        pacote:snap.pacote,pergunta:c.pergunta,fatos:NUCLEO.hojeCitados(res,fatos),estados:snap.estados};
      /* nenhuma análise paga é descartada para abrir espaço: a nova entra junto das outras (o limite é verificado ANTES de enviar, em hojeLimites) */
      HOJE.mem[chave]=a;var c2=hojeLerLocal(HOJE_IA_CACHE,{});c2[chave]=a;
      /* o registro só sai se a análise ficou gravada no aparelho; se o navegador não deixou, o registro continua (consumida, sem conteúdo) e a análise fica só na memória da página */
      if(hojeGuardarLocal(HOJE_IA_CACHE,c2))hojePendTirar(chave);
      else hojePendMarcar(chave,{estado:"consumida",codigo:"nao_guardada",id:r.id||null,estimado:r.consumo&&r.consumo.estimado_rac_usd!=null?r.consumo.estimado_rac_usd:null,estadoServidor:r.estado||null,
        cobranca:r.consumo&&r.consumo.estimado_rac_usd>0?"provavel":"incerta",entrada:null,snap:null});
      return {ok:true,deCache:false,analise:a,deterministico:c.det,fatos:fatos,chave:chave,reenvio:!!c.reenvio}}
    HOJE.ia[chave]=hojePrazo(chamada,HOJE_IA_PRAZO).then(fechar,
      function(e){var tempo=/não respondeu em/.test(e&&e.message||"");
        hojePendMarcar(chave,{estado:"incerta",codigo:tempo?"tempo_esgotado":"rede",cobranca:"incerta"});
        /* passou do prazo mas a chamada continua: se a resposta chegar com a página aberta, ela é guardada (não se perde) */
        if(tempo)chamada.then(function(r){var f=fechar(r);if(HOJE.aoChegar)HOJE.aoChegar(f)},function(){});
        var ed=hojeErroDePend(hojePendLer()[chave]||{estado:"incerta",quando:new Date().toISOString(),chave:chave,rotulo:c.rotulo},Date.now());
        ed.motivo=(tempo?"":"Não consegui falar com a IA ("+(e&&e.message||e)+"). ")+ed.motivo;
        ed.codigo=tempo?"tempo_esgotado":"rede";ed.deterministico=c.det;ed.chave=chave;return ed})
      .then(function(r){delete HOJE.ia[chave];return r});
    return HOJE.ia[chave]}
  /* análises guardadas neste aparelho (as 8 últimas), da mais nova para a mais antiga. Só o dono: para a casa não devolve nada. */
  function hojeHistorico(){if(!SB||!isOwner())return [];var c=hojeCacheTudo();return Object.keys(c).map(function(k){return c[k]}).filter(function(a){return a&&a.resultado}).sort(function(a,b){return a.quando<b.quando?1:-1})}
  /* o pacote de fatos de agora, sem a pergunta e sem o ruído (tempo, notícias, Newsletter): é o que diz se uma análise guardada ainda vale.
     Não lê nada guardado: só transforma o x que recebe, por isso não precisa de trava de dono. */
  function hojePacote(x){var t=(x.fatos||[]).filter(function(f){return !NUCLEO.hojeRuido(f)}).map(function(f){return NUCLEO.hojeSemHoras(f.texto)}).join("\n");return NUCLEO.hojeChave(x.hoje,t,"",0)}
  /* o que aconteceria se o dono pedisse agora (sem chamar nada): a chave, se já está no cache, se há chamada sem resultado da mesma intenção e a base para estimar o custo */
  function hojePrever(x,pergunta,nova){pergunta=NUCLEO.hojeLimpar(pergunta||"").slice(0,500);
    var ident=NUCLEO.hojeTextoChave(x.texto),base=NUCLEO.hojeChave(x.hoje,ident,pergunta,0),tents=hojeLerLocal(HOJE_IA_TENT,{}),chave=NUCLEO.hojeChave(x.hoje,ident,pergunta,(tents[base]||0)+(nova?1:0)),
      cache=hojeCacheTudo(),abertas=hojePendDaIntencao(hojeIntencao(x.hoje,pergunta)),
      pe=nova?abertas.filter(function(e){return hojeSituacao(e,Date.now())==="em_curso"})[0]:(hojePendLer()[chave]||abertas[0]),
      usd=hojeHistorico().map(function(a){return a.consumo&&a.consumo.estimado_rac_usd}).filter(function(v){return typeof v==="number"&&v>=0});
    return {chave:chave,cache:!!cache[chave]&&!nova,pend:pe&&!cache[pe.chave]?hojeErroDePend(pe,Date.now()):null,
      custo:usd.length?{n:usd.length,min:Math.min.apply(null,usd),max:Math.max.apply(null,usd)}:null}}
  window.RAChoje={escopo:hojeEscopo,confirmar:hojeConfirmar,excluir:hojeExcluirAnalise,coletar:hojeColetar,montar:hojeMontar,analisar:hojeAnalisar,historico:hojeHistorico,pacote:hojePacote,prever:hojePrever,pendencias:hojePendencias,dispensar:hojeDispensar};

  /* ===== Tela do RAC Hoje (#rachoje). Abrir a tela só LÊ (coletor, regras do núcleo, cache deste aparelho e o histórico em ia_custos):
     a IA só é chamada pelos botões "Analisar" e "Perguntar", depois de uma confirmação explícita, e nunca no lugar de um erro
     aparece uma análise simulada. Só do dono. ===== */
  var HJ={x:null,corpo:null,sel:null,ocupado:false,erro:null,aviso:"",cfg:undefined,exibida:null,slotHist:null,slotPend:null,slotAviso:null,tmr:null,cart:{},retro:null,treino:undefined,extras:{},feitos:{},editando:false,slotMudou:null,auto:false,autoVerificando:false,autoMotivo:"",vis:false};
  /* "Dados recentes" só com data conferida (ou registro de hoje); "Leitura realizada" é só leitura concluída, o dado pode ser antigo */
  var HJ_ESTADOS={ok:"Dados recentes",lida:"Leitura realizada",parcial:"Leitura parcial",vazia:"Sem dados",falhou:"Falhou",desatualizada:"Desatualizada",ausente:"Não lida"};
  var HJ_PRIO={alta:"Alta",media:"Média","média":"Média",baixa:"Baixa"};
  function hjQuando(iso){var d=new Date(iso);return isFinite(d.getTime())?d.toLocaleString("pt-BR",{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"}):""}
  function hjDataBR(d){return /^\d{4}-\d{2}-\d{2}/.test(String(d||""))?String(d).slice(0,10).split("-").reverse().join("/"):""}
  function hjIdade(iso){var t=Date.parse(iso||"");if(!isFinite(t))return "";var m=Math.round((Date.now()-t)/60e3);return m<1?"há menos de 1 min":"há "+m+" min"}
  function hjModelo(m){return String(m||"").replace(/^claude-(\w+)-(\d+)-(\d+)$/,function(_,n,p,q){return "Claude "+n.charAt(0).toUpperCase()+n.slice(1)+" "+p+"."+q})}
  function hjConfig(){if(HJ.cfg!==undefined)return Promise.resolve(HJ.cfg);
    return Promise.resolve().then(function(){return SB.from("ia_config").select("cambio_brl_usd,margem_impostos").maybeSingle()}).then(sbOk).then(function(c){HJ.cfg=c||null;return HJ.cfg},function(){HJ.cfg=null;return null})}
  /* custo e uso da análise: estimativa do RAC (tokens informados pela API × tabela de preços); a fatura é a do Console */
  function hjCusto(a){var c=(a&&a.consumo)||{},u=c.uso_api||{},l=[];
    l.push(c.estimado_rac_usd!=null?"custo estimado "+NUCLEO.iaUsdFino(c.estimado_rac_usd)+(HJ.cfg?" (≈ "+NUCLEO.iaBrl(c.estimado_rac_usd,HJ.cfg)+")":""):"custo não informado");
    if(u.tokens_entrada!=null)l.push(NUCLEO.iaNum(u.tokens_entrada,0)+" → "+NUCLEO.iaNum(u.tokens_saida||0,0)+" tokens");return l.join(" · ")}
  function hjTag(txt,cls,dica){var t=h("span",{class:"hjtag "+(cls||"")},txt);if(dica)t.setAttribute("title",dica);return t}
  function hjLista(titulo,sub,itens){var p=panel(titulo,sub);p.appendChild(itens);return p}
  /* os ids dos fatos que sustentam um trecho, com a fonte de cada um quando a análise a guardou */
  function hjFatosTxt(ids,fontes){return (ids&&ids.length)?"Fatos: "+ids.map(function(i){return fontes&&fontes[i]?i+" ("+fontes[i]+")":i}).join(", "):""}
  /* dias entre duas datas AAAA-MM-DD (sem hora); null se alguma não for data */
  function hjDias(de,ate){var a=Date.parse(String(de||"").slice(0,10)+"T12:00:00Z"),b=Date.parse(String(ate||"").slice(0,10)+"T12:00:00Z");return isFinite(a)&&isFinite(b)?Math.round((b-a)/864e5):null}
  function hjHa(n){return n==null?"":n<=0?"hoje":n===1?"ontem":"há "+n+" dias"}
  /* de onde veio cada fonte e o que se sabe da data dela. "hoje" é o dia da coleta (ou da análise). Nada de limite inventado: só a data e há quantos dias ela é. */
  function hjInfoFonte(e,hoje){var p=[];p.push(e.origem||"origem não informada");if(e.nota)p.push(e.nota);
    if(e.estado==="ok"||e.estado==="desatualizada"||e.estado==="parcial"){
      var n=e.ultimo?hjDias(e.ultimo,hoje):null;
      if(e.ultimo)p.push("último registro em "+hjDataBR(e.ultimo)+(n!=null?" ("+hjHa(n)+")":""));
      else if(e.quando)p.push("dado de "+hjQuando(e.quando));
      else p.push("data não disponível: a leitura foi concluída, mas não se sabe a idade dos dados")}
    else if(e.estado==="vazia")p.push("a leitura funcionou, mas não há registros");
    return p.join(" · ")}
  /* o selo de uma fonte: verde ("Dados recentes") só quando a data foi conferida ou o último registro é de hoje; senão "Leitura realizada", neutro, com a data ao lado */
  function hjSeloFonte(e,hoje){var est=e.estado,cls="hje-"+est,txt=HJ_ESTADOS[est]||est,dica=null;
    if(est==="ok"){
      if(e.quando){dica="A data própria da fonte foi conferida e está dentro do limite do RAC."}
      else if(e.ultimo&&e.ultimo===hoje){dica="O último registro é de hoje."}
      else{cls="hje-lida";txt=HJ_ESTADOS.lida;dica=e.ultimo?"A leitura funcionou; o último registro é de "+hjDataBR(e.ultimo)+". Isso não diz se os dados estão em dia.":"A leitura funcionou, mas a fonte não informa data: a idade dos dados não foi conferida."}}
    return hjTag(txt,cls,dica)}
  function hjOrigens(est){var c={};est.forEach(function(e){if(e.origem&&e.estado!=="ausente"&&e.estado!=="falhou")c[e.origem]=(c[e.origem]||0)+1});
    return Object.keys(c).map(function(k){return k+" ("+c[k]+")"}).join(", ")}
  function hjLinhaFonte(e,hoje){return h("li",null,h("span",{class:"grow"},h("b",{text:e.nome}),e.detalhe?h("span",{class:"sub",text:e.detalhe}):null,h("span",{class:"sub",text:hjInfoFonte(e,hoje)})),hjSeloFonte(e,hoje))}
  /* a confirmação antes da chamada: o que vai acontecer (cache ou cobrança nova) e uma estimativa só se houver base */
  function hjAviso(x,pergunta,nova){var pv=hojePrever(x,pergunta,nova);
    if(pv.pend){pv.pend.pedido=pergunta?{pergunta:NUCLEO.hojeLimpar(pergunta).slice(0,500)}:{};return {erro:pv.pend}}
    if(pv.cache)return {paga:false,texto:"Esta análise já está guardada neste aparelho, com os mesmos dados. Será mostrada sem chamar a IA e sem cobrança."};
    var t="Isto faz uma chamada paga ao Claude Sonnet 5.5 pelo RAC Intelligence, com o orçamento de IA da casa.";
    if(nova)t+=" Já existe uma análise com estes mesmos dados: esta é uma NOVA cobrança.";
    var c=pv.custo;
    t+=c?" Pelas "+c.n+(c.n===1?" análise guardada":" análises guardadas")+" neste aparelho, cada chamada custou "+(c.min===c.max?NUCLEO.iaUsdFino(c.min):"entre "+NUCLEO.iaUsdFino(c.min)+" e "+NUCLEO.iaUsdFino(c.max))+" (estimativa do RAC; não é valor garantido, a fatura é a do Console)."
      :" Ainda não há base neste aparelho para estimar o custo; o valor real é o da fatura do Console.";
    return {paga:true,texto:t+" Nada é gravado nem executado pela IA."}}
  /* ===== Painel (Fase 3 · piloto do Design System RAC): a MESMA informação e as MESMAS regras de antes, recompostas como painel central. Nada novo é lido ou
     inventado: cada bloco usa o que a coleta e o núcleo (NUCLEO.hoje*) já entregam, e some quando a fonte não trouxe dado. A IA, o cache, a cobrança e as
     chamadas sem resultado continuam exatamente nas funções de antes (hjAnalisar, hjBotaoPago, hjAnalise, hjErro, hjPint*). ===== */
  /* o módulo dono de cada área (os ids são os do registro de rotas, js/rotas.js): cada item do painel leva para onde o dado vive */
  var HJ_DESTINO={agenda:"#agenda",tarefas:"#lista",mba:"#mba",compras:"#compras",saude:"#saude",vagas:"#vagas",mercado:"#mercado",alimentacao:"#mercado/area/delivery",financas:"#mercado",newsletter:"#newsletter",noticias:"#rachoje"};
  var HJ_NOMES_FIN={mercado:"Mercado",alimentacao:"Pedidos de comida",compras:"Compras online"};
  function hjDestino(it){if(it.href&&String(it.href).charAt(0)==="#")return it.href;var f=(it.fontes||[]).filter(function(k){return HJ_DESTINO[k]})[0];return f?HJ_DESTINO[f]:null}
  function hjPrazoTxt(it){return it.dias==null?"":it.dias<0?"atrasado há "+(-it.dias)+(it.dias===-1?" dia":" dias"):it.dias===0?"hoje":it.dias===1?"amanhã":"em "+it.dias+" dias"}
  function hjFonteDoDia(k){var c=HOJE.coleta&&HOJE.coleta.fontes&&HOJE.coleta.fontes[k];return c&&c.ok&&c.v?c.v:null}
  /* uma frase só sobre o dia, só com contagens que existem nos itens */
  function hjResumoDia(x){var it=x.itens||[],alta=it.filter(function(i){return i.nivel==="alta"}).length,atr=it.filter(function(i){return i.dias!=null&&i.dias<0}).length,hoje=NUCLEO.hojePrazoHoje(it).length,p=[];
    if(!it.length)return "Nada pedindo atenção nas fontes lidas.";
    if(alta)p.push(alta+(alta===1?" prioridade alta":" prioridades altas"));if(atr)p.push(atr+(atr===1?" item atrasado":" itens atrasados"));if(hoje)p.push(hoje+(hoje===1?" para hoje":" para hoje"));
    p.push(it.length+(it.length===1?" item no total":" itens no total"));return p.join(" · ")+"."}
  /* Botão pequeno de recolher nos cartões do Hoje (pedido do dono, 22/11/2026: a tela ficou longa). A escolha fica só neste aparelho, no mesmo armazenamento dos
     cartões do Início (recolhidos() e RECOLHIDOS, js/app.js), por título; recolhido esconde o corpo e deixa o título. Não mexe em dado, análise nem IA. */
  function hjRecolhivel(c,titulo){var cab=c&&(c.firstChild||(c.children&&c.children[0]));if(!cab||!/rac-card-cab/.test(cab.className||"")||typeof recolhidos!=="function")return c;
    var b=h("button",{type:"button",class:"rac-recolher-btn"});
    function marcar(r){c.className=c.className.replace(/ ?\brecolhido\b/,"")+(r?" recolhido":"");b.setAttribute("aria-expanded",String(!r));b.setAttribute("aria-label",(r?"Mostrar ":"Recolher ")+titulo);b.title=r?"Mostrar":"Recolher";b.textContent=r?"▸":"▾"}
    b.onclick=function(){var m=recolhidos(),r=!/\brecolhido\b/.test(c.className);if(r)m[titulo]=1;else delete m[titulo];try{localStorage.setItem(RECOLHIDOS,JSON.stringify(m))}catch(e){}marcar(r)};
    cab.appendChild(b);marcar(!!recolhidos()[titulo]);return c}
  /* Lote 1 da reestruturação visual: uma faixa fina no lugar dos quatro cartões grandes (atenção, gasto, orçamento ou projeção, prontidão); as mesmas contas de antes */
  /* RAC Tech (04/12/2026): a faixa vira os "acessos rápidos" da prancha (bloco com ícone, rótulo, número e apoio). Os números, as contas e os destinos são os de antes;
     o único bloco novo é "Para hoje" (os itens com prazo hoje, a mesma conta do resumo do dia), que leva à Agenda. */
  var HJ_ICO_ALERTA='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.3 4.2 2.6 17.5A2 2 0 0 0 4.3 20.5h15.4a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0z"/><path d="M12 9.5v4M12 17h.01"/></svg>',
      HJ_ICO_CARTEIRA='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3"/><path d="M4 7.5v10A2.5 2.5 0 0 0 6.5 20H20V8H6.5A2.5 2.5 0 0 1 4 7.5z"/><path d="M16 14h.01"/></svg>';
  function hjFaixaIco(rota,svg,tom){var s=h("span",{class:"rh-faixa-ico","aria-hidden":"true"});if(tom)s.setAttribute("data-tom",tom);s.innerHTML=svg||(rota&&typeof ROTAS!=="undefined"&&ROTAS[rota]&&ROTAS[rota].ico)||"";return s}
  /* "Pede atenção" leva ao cartão Itens do dia (mesma tela): abre o cartão se estiver recolhido e rola até ele */
  function hjIrAosItens(){var c=document.getElementById("rh-itens");if(!c)return;var b=/\brecolhido\b/.test(c.className)?c.querySelector(".rac-recolher-btn"):null;if(b)b.click();
    if(c.scrollIntoView)c.scrollIntoView({behavior:"smooth",block:"start"});var t=c.querySelector("a,button");if(t&&t.focus)try{t.focus({preventScroll:true})}catch(e){}}
  function hjFaixa(x){var f=x.financas,s=x.saude,it=x.itens||[],sec=h("section",{class:"rh-faixa","aria-label":"Indicadores do dia"}),
      aten=it.filter(function(i){return i.nivel==="alta"||(i.dias!=null&&i.dias<0)}).length,pHoje=NUCLEO.hojePrazoHoje(it).length;
    function item(rotulo,valor,extra,href,alerta,ico,acao){var el=h(href?"a":"div",href?{class:"rh-faixa-it",href:href}:{class:"rh-faixa-it"});if(alerta)el.className+=" rh-faixa-it--alerta";
      if(acao&&href){el.onclick=function(e){e.preventDefault();acao()}}
      if(ico)el.appendChild(ico);el.appendChild(h("span",{class:"rac-t-rotulo",text:rotulo}));el.appendChild(h("b",{class:"rh-faixa-v",text:String(valor)}));if(extra)el.appendChild(extra);sec.appendChild(el)}
    item("Pede atenção",aten,h("span",{class:"rac-t-legenda",text:aten?"ver nos itens do dia":"nada urgente"}),aten?"#":null,aten>0,hjFaixaIco(null,HJ_ICO_ALERTA,"rosa"),aten?hjIrAosItens:null);
    item("Para hoje",pHoje,h("span",{class:"rac-t-legenda",text:pHoje?"ver na Agenda":"nada com prazo hoje"}),"#agenda",false,hjFaixaIco("agenda"));
    if(f&&f.fontes.length)item("Gasto no mês",NUCLEO.hojeReais(f.total),rkDelta(f.pct,"alta","vs. mês passado"),"#mercado",false,hjFaixaIco("mercado",null,"laranja"));
    if(f&&f.orcamento)item("Orçamento usado",f.orcamento.pct+"%",h("span",{class:"rac-t-legenda",text:"de "+NUCLEO.hojeReais(f.orcamento.valor)+(f.orcamento.projecaoPct!=null?" · projeção "+f.orcamento.projecaoPct+"%":"")}),"#mercado",false,hjFaixaIco(null,HJ_ICO_CARTEIRA,"verde"));
    else if(f&&f.projecao!=null)item("Projeção do mês",NUCLEO.hojeReais(f.projecao),null,"#mercado",false,hjFaixaIco(null,HJ_ICO_CARTEIRA,"verde"));
    if(s&&!s.semDados&&s.prontidao!=null)item("Prontidão",s.prontidao,s.rotulo?h("span",{class:"rac-t-legenda",text:s.rotulo+(s.atraso>1?" · dados de "+s.atraso+" dias atrás":"")}):null,"#saude",false,hjFaixaIco("saude",null,"violeta"));
    return sec}
  /* prioridades: as mesmas regras do núcleo (x.itens), cada linha leva ao módulo do dado; as 5 primeiras, o resto sob demanda */
  /* Itens do dia (Lote 4): os 3 mais importantes pelas regras do núcleo (x.itens), cada um tocável e levando ao módulo; "ver todos" abre o resto no mesmo lugar.
     Substituiu o cartão Prioridades do dia (as regras de prioridade são as mesmas). */
  /* Resolver sem sair do Hoje (Lote 3 da excelência, 22/12/2026). Concluir: tarefa da casa, lembrete e follow-up (os mesmos caminhos da Lista e da Agenda). Adiar: o item some do Hoje
     até o dia escolhido no calendário (pessoal.hojeAdiados), sem mudar prazo nem registro; aniversário não tem (NUCLEO.hojePodeAdiar). Os dois têm Desfazer (o aviso da Agenda, agdAviso). HJ.feitos segura o concluído enquanto a leitura guardada é a antiga. */
  function hjFiltrar(x){if(!x)return x;if(!x.todos)x.todos=x.itens||[];
    var s=NUCLEO.hojeSepararAdiados(x.todos.filter(function(it){return !HJ.feitos[hjChave(it)]}),typeof PESSOAL!=="undefined"&&PESSOAL?PESSOAL.hojeAdiados:null,x.hoje);x.itens=s.itens;x.adiados=s.adiados;return x}
  /* o item já respondido, pelo que está por trás dele: duas pendências de mesmo nome e data não se confundem */
  function hjChave(it){return NUCLEO.hojeChaveItem(it)+"|"+(it.rid||it.ck||it.lid||it.cid||it.tid||it.mk||it.mid||it.iq||"")}
  function hjConcluir(it){var k=hjChave(it),nome=it.titulo;
    return precisa(["agenda"]).then(function(){
      if(it.tid){var marcar=function(sim){return bancoOuFila({t:"lista",acao:"update",id:it.tid,dados:{feito:sim,feito_em:sim?new Date().toISOString():null}})};
        return marcar(true).then(function(){return function(){return marcar(false)}})}
      var ref=it.cid?{cid:it.cid}:{lid:it.lid},antes=proximaCopia(ref);if(!antes)throw new Error("o registro não está mais aqui");
      proximaAcao("feito",ref);return function(){proximaDesfazer(ref,antes);return Promise.resolve()}})
      .then(function(voltar){HJ.feitos[k]=1;hjDesenhar();
        agdAviso("Feito: "+nome,function(){voltar().then(function(){delete HJ.feitos[k];hjDesenhar();agdAviso("Desfeito: "+nome)},function(e){hjAcaoFalhou(e)})})})
      .catch(function(e){hjDesenhar();hjAcaoFalhou(e)})}
  /* tocar num item abre a folha da pendência (js/pendencia.js): o que é, se foi feito, ir ao registro ou tirar da frente. Sem o módulo (offline), vai para a página do item */
  function hjPendencia(it){var ir=hjDestino(it),k=hjChave(it);
    return precisa(["pendencia"]).then(function(){pendAbrir(it,{ir:ir,adiar:NUCLEO.hojePodeAdiar(it)?function(ate){hjAdiar(it,ate)}:null,mudou:function(desfeito){if(desfeito)delete HJ.feitos[k];else HJ.feitos[k]=1;hjDesenhar()}})},
      function(e){logErro("hoje",e);if(ir)location.hash=ir})}
  function hjAcaoFalhou(e){logErro("hoje",e);if(typeof agdAviso==="function")agdAviso("Não consegui salvar ("+NUCLEO.erroHumano(e)+").")}
  function hjAdiarEscolher(it){return precisa(["pendencia"]).then(function(){pendAdiar(it.titulo,"Em que dia isto deve voltar ao Hoje? O prazo não muda.",function(ate){hjAdiar(it,ate)})}).then(null,hjAcaoFalhou)}
  function hjAdiar(it,ate){var hoje=HJ.x.hoje;pessoalGravar("hojeAdiados",NUCLEO.hojeAdiar(PESSOAL.hojeAdiados,it,hoje,ate));hjDesenhar();
    if(ate)precisa(["agenda"]).then(function(){agdAviso("Adiado para "+(ate===maisDias(hoje,1)?"amanhã":dataBR(ate))+": "+it.titulo,function(){hjAdiar(it,null)})},function(e){logErro("hoje",e)})}
  function hjAcoes(li,it){var cx=h("span",{class:"rh-acoes"}),feito=it.tid||it.lid||it.cid;
    function bt(rot,txt,fn){var b=rkBtn(rot==="Concluir"?"sec":"ter",rot,{"aria-label":txt+": "+it.titulo});b.onclick=function(){[].forEach.call(cx.querySelectorAll("button"),function(y){y.disabled=true});fn()};cx.appendChild(b)}
    if(feito)bt("Concluir","Concluir",function(){hjConcluir(it)});
    else if(NUCLEO.pendOpcoes(it)){var r=rkBtn("sec","Resolver",{"aria-label":"Resolver: "+it.titulo});r.onclick=function(){hjPendencia(it)};cx.appendChild(r)}
    if(NUCLEO.hojePodeAdiar(it)){var ad=rkBtn("ter","Adiar",{"aria-label":"Adiar: "+it.titulo,"aria-haspopup":"dialog"});ad.onclick=function(){hjAdiarEscolher(it)};cx.appendChild(ad)}
    if(!cx.children.length)return;li.className=(li.className?li.className+" ":"")+"rh-it";li.appendChild(cx)}
  function hjCardItens(x){var itens=x.itens||[],corpo=h("div",{class:"rac-pilha",style:"gap:8px"});
    function linha(it){var d=hjPrazoTxt(it),nv=String(it.nivel).replace("é","e");
      return {titulo:it.titulo,sub:[d,it.sub].filter(Boolean).join(" · "),href:hjDestino(it),cat:NUCLEO.catDe({area:it.area}),marca:nv==="alta"?"alta":nv==="media"?"media":null,
        meta:rkSelo(nv==="alta"?"erro":nv==="media"?"aviso":"neutro",HJ_PRIO[it.nivel]||it.nivel)}}
    function pintar(l){var ul=rkLista(l.map(linha));if(HJ.x&&HJ.x.hoje)l.forEach(function(it,i){var a=ul.children[i].firstChild;if(a)a.onclick=function(e){if(e&&(e.metaKey||e.ctrlKey))return;if(e&&e.preventDefault)e.preventDefault();hjPendencia(it)};hjAcoes(ul.children[i],it)});return ul}
    if(!itens.length)corpo.appendChild(rkEstado("vazio",(x.adiados||[]).length?"Tudo resolvido por hoje.":"Nada pedindo atenção nas fontes lidas."));
    else{var lista=h("div",null,pintar(itens.slice(0,3)));corpo.appendChild(lista);
      if(itens.length>3){var mais=rkBtn("ter","ver todos ("+itens.length+")",{"aria-expanded":"false"}),aberto=false;
        mais.onclick=function(){aberto=!aberto;lista.innerHTML="";lista.appendChild(pintar(aberto?itens:itens.slice(0,3)));mais.textContent=aberto?"mostrar menos":"ver todos ("+itens.length+")";mais.setAttribute("aria-expanded",aberto?"true":"false")};
        corpo.appendChild(mais)}}
    if(HJ.x&&HJ.x.hoje&&isOwner()){var pr=h("div",{class:"rh-prep"});corpo.appendChild(pr);precisa(["fonte-preparado"]).then(function(){return fonteLer("preparado")}).then(function(f){
      if(!f.ok){logErro("hoje",new Error(f.erro));return}var l=f.v;if(!l.length)return;   /* compra que ainda dá para devolver (Lote 6): uma linha que leva à Caixa */
      pr.appendChild(h("a",{class:"rac-btn rac-btn--ter prep-hoje",href:"#caixa/preparado",text:l.length===1?"Dá para devolver até "+dataBR(l[0].ate)+": "+l[0].loja:l.length+" compras ainda podem ser devolvidas"}))}).then(null,function(e){logErro("hoje",e)})}
    var ad=x.adiados||[];if(ad.length){var volta=rkBtn("ter",ad.length===1?"1 adiado para depois · mostrar":ad.length+" adiados para depois · mostrar");
      volta.onclick=function(){var antes=PESSOAL.hojeAdiados;pessoalGravar("hojeAdiados",{});hjDesenhar();   /* os dias foram escolhidos um a um: dá para voltar atrás */
        precisa(["agenda"]).then(function(){agdAviso("De volta ao Hoje: "+ad.length+(ad.length===1?" item":" itens"),function(){pessoalGravar("hojeAdiados",antes);hjDesenhar()})},function(e){logErro("hoje",e)})};corpo.appendChild(volta)}
    var c=hjRecolhivel(rkCard("Itens do dia",corpo,{sub:"Pelas regras do RAC (atraso, prazo e área), sem IA. Toque num item para dizer se foi resolvido ou abrir.",classe:"rh-largo"}),"Itens do dia");c.id="rh-itens";return c}
  /* O que mudou desde ontem (Lote 4): subiu para logo abaixo dos itens. Linhas por regra (x.mudancas) mais as das fontes que chegam depois (HJ.extras, por hjMudouAdd): prontidão, treino de
     ontem, compras de ontem, MBA e esportes. São só de exibição: nunca entram no pacote de fatos da IA. 5 à vista e "ver mais"; toda linha leva ao módulo. */
  var HJ_MUDOU_ORDEM=["treino","compras","mba","esportes"],HJ_MUDOU_DESTINO={financas:"#mercado",carreira:"#vagas",saude:"#saude",noticias:"#newsletter"};   /* para onde cada linha por regra leva (a área "carreira" não existe em HJ_DESTINO) */
  /* o ícone de cada linha (Lote 5): o do assunto, o mesmo da rota na barra e no menu (MBA, Saúde, Compras...), ou o escudo do time; sem o registro de rotas, a linha fica sem ícone */
  var HJ_MUDOU_ROTA={financas:"mercado",carreira:"vagas",saude:"saude",noticias:"newsletter"};
  function hjIcone(rota,logo){if(logo)return h("img",{class:"rh-logo",src:logo,alt:"",loading:"lazy"});
    if(rota&&typeof ROTAS!=="undefined"&&ROTAS[rota]&&ROTAS[rota].ico){var s=h("span",{class:"rh-ico","data-rota":rota});s.innerHTML=ROTAS[rota].ico;return s}return null}
  function hjMudouLinhas(x){var l=[],sf=hjFonteDoDia("saude"),pr=sf&&sf.dias?NUCLEO.hojeMudouProntidao(sf.dias,x.hoje):null;
    if(pr)l.push({titulo:pr.texto,href:"#saude",ico:hjIcone("saude")});
    HJ_MUDOU_ORDEM.forEach(function(k){(HJ.extras[k]||[]).forEach(function(e){l.push({titulo:e.texto,href:e.href||null,ico:hjIcone(e.rota,e.logo)})})});
    (x.mudancas||[]).forEach(function(m){l.push({titulo:m.texto,href:HJ_MUDOU_DESTINO[m.area]||HJ_DESTINO[m.area]||null,ico:hjIcone(HJ_MUDOU_ROTA[m.area])})});return l}
  function hjCardMudou(x){var l=hjMudouLinhas(x);if(!l.length)return null;var corpo=h("div",{class:"rac-pilha",style:"gap:8px"}),lista=h("div",null,rkLista(l.slice(0,5)));corpo.appendChild(lista);
    if(l.length>5){var mais=rkBtn("ter","ver mais ("+(l.length-5)+")",{"aria-expanded":"false"}),aberto=false;
      mais.onclick=function(){aberto=!aberto;lista.innerHTML="";lista.appendChild(rkLista(aberto?l:l.slice(0,5)));mais.textContent=aberto?"ver menos":"ver mais ("+(l.length-5)+")";mais.setAttribute("aria-expanded",aberto?"true":"false")};corpo.appendChild(mais)}
    return hjRecolhivel(rkCard("O que mudou desde ontem",corpo,{classe:"rh-largo rh-mudou"}),"O que mudou desde ontem")}
  /* as fontes (MBA, compras, último treino, esportes) entregam as suas linhas quando os dados chegam; o cartão se repinta sozinho, sem redesenhar a tela nem ler nada de novo */
  function hjMudouPintar(){var sl=HJ.slotMudou;if(!sl||!HJ.x)return;sl.innerHTML="";var c=hjCardMudou(HJ.x);if(c)sl.appendChild(c);sl.hidden=!c}
  function hjMudouAdd(chave,linhas){HJ.extras[chave]=linhas||[];hjMudouPintar()}
  function hjMudouZerar(){HJ.extras={}}
  /* gastos: este mês × mesmo trecho do mês passado, por origem (a conta é a do núcleo: NUCLEO.hojeFinancas) */
  function hjCardGastos(x){var f=x.financas;if(!f||!f.fontes.length)return null;
    var L=f.fontes.map(function(n){return {nome:HJ_NOMES_FIN[n],atual:f.atual[n]||0,anterior:f.anterior[n]||0,txtAtual:NUCLEO.hojeReais(f.atual[n]||0),txtAnterior:NUCLEO.hojeReais(f.anterior[n]||0)}});
    var corpo=h("div",{class:"rac-grafico rac-pilha"},rkComparar(L,"Este mês","Mês passado"));
    if(f.orcamento)corpo.appendChild(rkMedidor(f.orcamento.pct,f.orcamento.projecaoPct,"Orçamento usado",f.orcamento.projecaoPct!=null?"projeção do mês: "+f.orcamento.projecaoPct+"% de "+NUCLEO.hojeReais(f.orcamento.valor):"de "+NUCLEO.hojeReais(f.orcamento.valor)));
    return hjRecolhivel(rkCard("Gastos do mês",corpo,{sub:"Do dia 1º ao dia "+f.dia+", contra o mesmo trecho do mês passado.",acao:rkLink("ter","Ver na Central","#mercado"),origem:f.delta>0?"Total "+NUCLEO.hojeReais(f.total)+": "+NUCLEO.hojeReais(f.delta)+" a mais que no mesmo trecho do mês passado.":"Total "+NUCLEO.hojeReais(f.total)+(f.totalAnt?": "+NUCLEO.hojeReais(-f.delta)+" a menos que no mesmo trecho do mês passado.":".")}),"Gastos do mês")}
  /* Lote 2 da reestruturação visual: o foco do dono logo abaixo da faixa, MBA e estudos + últimas compras. O MBA tem a tela própria (wMbaHoje, js/mba.js; as marcas de aula
     assistida e avaliação respondida são do MBA); as compras são lidas aqui, só leitura, na mesma tabela da Central (uma linha por item, agrupadas por nota).
     Não há campo de quem lançou a compra no banco, então a lista mostra as notas de vocês dois sem essa marca. Montado uma vez por abertura, como os blocos do dia. */
  function hjUltimasCompras(){var p=typeof wCard==="function"?wCard("Últimas compras","mala","#C2410C",["#mercado","abrir a Central"]):h("div",{class:"panel"}),
      ul=h("ul",{class:"wl"},h("li",null,h("span",{class:"sub",text:"Carregando as compras…"})));p.appendChild(ul);
    Promise.resolve().then(function(){return SB.from("compras").select("id,data,mercado,numero,valor_total").order("data",{ascending:false}).order("id",{ascending:false}).limit(150)}).then(sbOk).then(function(l){
      var n=NUCLEO.mkUltimasNotas(l,5),ont=NUCLEO.somaDiasISO(hojeISO(),-1),on=NUCLEO.mkUltimasNotas(l,50).filter(function(z){return z.data===ont});ul.innerHTML="";
      hjMudouAdd("compras",on.length?[{texto:"Compras de ontem: "+on.length+(on.length===1?" nota":" notas")+" · "+on.map(function(z){return z.loja}).filter(function(v,i,a2){return v&&a2.indexOf(v)===i}).slice(0,3).join(", ")+" · "+NUCLEO.hojeReais(on.reduce(function(t,z){return t+z.total},0)),href:"#mercado",rota:"mercado"}]:[]);
      if(!n.length){ul.appendChild(h("li",null,h("span",{class:"sub",text:"Nenhuma compra lançada ainda."})));return}
      n.forEach(function(x){ul.appendChild(h("li",null,h("span",{class:"grow"},h("a",{href:"#mercado",text:x.loja||"Compra"}),h("span",{class:"sub",text:dataBR(x.data).slice(0,5)+" · "+x.itens+(x.itens===1?" item":" itens")})),h("span",{class:"end",text:NUCLEO.hojeReais(x.total)})))})
    }).catch(function(e){ul.innerHTML="";ul.appendChild(h("li",null,h("span",{class:"sub",text:"Não consegui ler as compras agora."})));logErro("hoje",e)});
    return p}
  /* Cartões de meia largura (os "blocos"): MBA e últimas compras (Lote 2) e os blocos do dia (Lote 1: E-mails, Newsletter, Esportes, Sorocaba e Atividades recentes).
     Reaproveitam os cartões do Início (cada um busca o próprio dado, sem IA); um que falha não derruba os outros. Desde 18/12/2026 a ordem e o que aparece vêm de
     Ajustes → Hoje e Início (NUCLEO.CRT_HOJE, pessoal.cartoes); cada cartão é montado uma vez por abertura (HJ.cart) e redesenhar o Hoje não busca tudo de novo. */
  var HJ_BLOCOS={
    mba:function(){return typeof wLazy==="function"?wLazy(["mba"],"wMbaHoje"):null},
    compras:function(){return hjUltimasCompras()},
    email:function(){return typeof wEmail==="function"?wEmail():null},
    newsletter:function(){return typeof wLazy==="function"?wLazy(["newsletter"],"wNewsletter"):null},
    esportes:function(){return typeof wLazy==="function"?wLazy(["esportes"],"wEsportes"):null},
    noticias:function(){return typeof wNoticias==="function"?wNoticias():null},
    /* Atividades recentes (vieram do Painel de Produtividade, 22/11/2026): só do dono */
    atividades:function(){return typeof wLazy==="function"?wLazy(["painel"],"wAtividadesRecentes"):null}};
  /* componente do catálogo da Minha Casa que o dono acrescentou pelo Personalizar (id "w:tipo"): só leitura, pelo mesmo contêiner (carregando, vazio, erro) */
  function hjWidget(tipo){var c=h("div",{class:"rac-card rh-wid"},rkEstado("carregando","Carregando…"));
    precisa(["widgets","widgets-base","widgets-modulos","widgets-sinais"]).then(function(){var def=WIDGETS[tipo];c.innerHTML="";
      if(!def){c.appendChild(rkEstado("aviso","Este componente não existe mais. Retire-o em Personalizar."));return}
      var cfg=NUCLEO.wsConfigNormalizar(def,(hjCartoes().widgets||{})[tipo]||{}).config,it={tipo:tipo,col:6,lin:0,config:cfg};
      c.appendChild(h("div",{class:"rac-card-cab"},h("h3",{class:"rac-t-cartao",text:def.titulo})));
      c.appendChild(widgetCorpo(def,it,{config:cfg,tamanho:{col:6,lin:0},edicao:false,usuario:{id:EU&&EU.id},espaco:null,ler:function(n,o){return fonteOuErro(n,o||{})},acessivel:function(){return true},abrir:function(a){location.hash=a}}));
      hjRecolhivel(c,def.titulo)},
      function(e){logErro("hoje",e);c.innerHTML="";c.appendChild(rkEstado("erro","Não consegui carregar este componente."))});
    return c}
  /* Personalizar sem sair do Hoje: o editor mora em js/ajustes.js (o mesmo de Ajustes → Hoje e Início) */
  function hjPersonalizar(){var corpo=HJ.corpo;if(!corpo)return;HJ.editando=true;corpo.innerHTML="";corpo.appendChild(h("div",{class:"rh-largo"},rkEstado("carregando","Abrindo…")));scrollTo(0,0);
    precisa(["ajustes","widgets","widgets-base","widgets-modulos","widgets-sinais"]).then(function(){if(HJ.corpo!==corpo||!corpo.isConnected){HJ.editando=false;return}
      ajPersonalizarHoje(corpo,function(){HJ.editando=false;Object.keys(HJ.cart).forEach(function(k){if(NUCLEO.crtWid(k))delete HJ.cart[k]});hjDesenhar();scrollTo(0,0)})},
      function(e){HJ.editando=false;logErro("hoje",e);hjDesenhar()})}
  function hjBloco(k){if(HJ.cart[k]!==undefined)return HJ.cart[k];var el=null,wt=NUCLEO.crtWid(k);try{el=wt?hjWidget(wt):HJ_BLOCOS[k]?HJ_BLOCOS[k]():null}catch(e){logErro("hoje",e)}HJ.cart[k]=el||null;return HJ.cart[k]}
  /* a configuração do dono (Ajustes → Hoje e Início): ordem e ocultos, sempre conferidos pelo núcleo */
  function hjCartoes(){return NUCLEO.crtLer(typeof PESSOAL!=="undefined"&&PESSOAL?PESSOAL.cartoes:null).hoje}
  function hjCartaoVisivel(k){return NUCLEO.crtVisiveis(hjCartoes()).indexOf(k)>=0}
  /* o último treino do relógio dentro do cartão de Saúde: leitura própria e mínima pela fonte da Saúde (só os treinos mais novos, sem os dias), nunca chama o relógio;
     o mapa fica na página do treino (o link), para o Hoje não carregar o mapa */
  function hjUltimoTreino(box){
    function pintar(l){if(!l)return;box.appendChild(h("a",{class:"rh-treino",href:l.href},h("span",{class:"rac-t-rotulo",text:"Último treino"}),h("b",{text:l.titulo}),h("span",{class:"rac-t-sec",text:l.sub+" · ver o treino e o mapa"})))}
    if(HJ.treino!==undefined){pintar(HJ.treino);return}
    fonteOuErro("saude",{semDias:true,limiteAtiv:6}).then(function(c){var ocultos=NUCLEO.TREINO_OCULTOS,a=((c.v&&c.v.ativs)||[]).filter(function(t){return ocultos.indexOf(t.tipo)<0})[0];
      HJ.treino=NUCLEO.hojeTreinoLinha(a);pintar(HJ.treino);
      var ontT=NUCLEO.somaDiasISO(hojeISO(),-1),l2=HJ.treino;hjMudouAdd("treino",l2&&a&&String(a.inicio).slice(0,10)===ontT?[{texto:"Treino de ontem: "+l2.titulo+(l2.sub.indexOf(" · ")>0?" · "+l2.sub.split(" · ").slice(1).join(" · "):""),href:l2.href,rota:"saude"}]:[])},function(e){logErro("hoje",e)})}
  /* saúde: passos dos últimos dias (série real do relógio) e treinos da semana por tipo; só com dados */
  function hjCardSaude(x){var s=x.saude;if(!s||s.semDados)return null;var corpo=h("div",{class:"rac-pilha rac-grafico"}),slot=h("div"),sf=hjFonteDoDia("saude"),dias=(sf&&sf.dias||[]).filter(function(d){return d.dados&&d.dados.passos>0}).slice(-10);
    corpo.appendChild(slot);hjUltimoTreino(slot);
    if(dias.length>=3){var B=dias.map(function(d){var p=d.data.split("-");return {nome:p[2]+"/"+p[1],cima:p[2]+"/"+p[1],baixo:""}}),V=dias.map(function(d){return d.dados.passos});
      corpo.appendChild(h("div",null,h("span",{class:"rac-t-rotulo",text:"Passos por dia"}),rsColunas(B,V,function(v){return NUCLEO.iaNum(v,0)},function(i,v){return [B[i].nome,NUCLEO.iaNum(v,0)+" passos"]})))}
    var tipos=Object.keys(s.tipos7||{}).sort(function(a,b){return s.tipos7[b]-s.tipos7[a]});
    if(tipos.length)corpo.appendChild(h("div",null,h("span",{class:"rac-t-rotulo",text:"Treinos nos últimos 7 dias"}),rsBarras(tipos.map(function(k){return {nome:k.replace(/_/g," "),v:s.tipos7[k],txt:String(s.tipos7[k]),dica:s.tipos7[k]+(s.tipos7[k]===1?" atividade":" atividades")}}))));
    if(sf&&sf.dias&&sf.ativs){var rec=NUCLEO.sauRecomendacao(sf.dias,sf.ativs,hojeISO());   /* Lote 4: a recomendação do dia, a mesma regra da Saúde */
      if(rec.estado!=="sem_dados")corpo.appendChild(rkAlerta(rec.estado==="forte"?"ok":"aviso","Hoje: "+rec.titulo,rec.motivos.slice(0,2).join(" "),rkLink("ter","Entender por quê","#saude")))}
    var sub=[s.prontidao!=null?"prontidão "+s.prontidao+(s.rotulo?" ("+s.rotulo+")":""):"",s.semTreino!=null?"último treino há "+s.semTreino+(s.semTreino===1?" dia":" dias"):""].filter(Boolean).join(" · ");
    if(s.alertas&&s.alertas.length)corpo.appendChild(rkAlerta("aviso","Atenção na recuperação",s.alertas.join("; ")));
    return hjRecolhivel(rkCard("Saúde e treino",corpo,{sub:sub||"Dados do relógio.",acao:rkLink("ter","Abrir Saúde","#saude"),origem:"Último dia com dados: "+hjDataBR(s.ultimo)+(s.atraso>1?" ("+s.atraso+" dias atrás; a Saúde se sincroniza pelo botão próprio)":"")}),"Saúde e treino")}
  function hjPontos(est){var p=h("span",{class:"rh-pontos","aria-hidden":"true"});est.forEach(function(e){var c=e.estado==="falhou"?"erro":e.estado==="ausente"?"neutro":(e.estado==="ok"||e.estado==="lida")?"":"aviso";p.appendChild(h("i",{class:c}))});return p}
  function hjLinhas(l){return h("ul",{class:"rh-linhas"},l.map(function(t){return h("li",{text:t})}))}
  /* o resumo do topo (Lote 4; uma informação por linha desde 02/01/2027, até 6; o resto fica na análise completa): o campo "Resumo" da análise do dia feita pela IA, com link para a análise completa; sem ela, o resumo por regras de sempre; com a automática em curso, o selo "analisando" */
  function hjResumoTopo(x,hist){var y=hist.filter(function(a){return !a.pergunta&&a.hoje===x.hoje})[0],txt=y&&y.resultado&&typeof y.resultado.resumo==="string"?y.resultado.resumo.trim():"",box=h("div",{class:"rh-hero-resumo"});
    if(txt){box.appendChild(h("span",{class:"rh-selo-ia",text:"Resumo da IA · "+hjQuando(y.quando).slice(-5)}));box.appendChild(hjLinhas(NUCLEO.hojeResumoLinhas(txt,y.hoje).slice(0,6)));
      var ver=h("button",{type:"button",class:"rh-link",text:"ver análise completa"});ver.onclick=function(){var el=document.getElementById&&document.getElementById("rh-analise");if(el&&el.scrollIntoView)el.scrollIntoView({behavior:"smooth",block:"start"})};box.appendChild(ver);return box}
    if(HJ.ocupado&&HJ.auto)box.appendChild(h("span",{class:"rh-selo-ia",text:"Analisando o dia com a IA… (até 2 minutos)"}));
    box.appendChild(h("p",{text:hjResumoDia(x)}));return box}
  /* Retrospectiva semanal (Entrega 2 do assistente, Doc 26): os últimos 7 dias lidos pelos PROVEDORES da Timeline (js/prov.js, com a sessão de quem vê; o orquestrador corta o privado),
     sem tabela de cópia, sem índice e sem IA. As regras (agrupar, contar, estado parcial) são NUCLEO.retroSemana; cada linha abre o registro original.
     Lido uma vez por abertura da tela, como os blocos do dia (o botão de atualizar do topo relê). Uma fonte que falha deixa o cartão parcial; as outras seguem. */
  var HJ_RETRO_MODS=["kit","prov-registros","prov-saude","prov-compras","prov-lembretes","prov-agenda","prov-memorias","prov-inbox"],HJ_RETRO_DOM=["registros","saude","compras","mercado","lembretes","agenda","memorias"];
  function hjRetroLista(itens){return rkLista(itens.map(function(i){return {titulo:i.titulo,sub:[i.origem,i.resumo].filter(Boolean).join(" · "),meta:i.dia,href:i.link,marca:i.pendente?"media":null,cat:i.cat}}),true)}
  function hjRetroPintar(corpo,R){corpo.innerHTML="";
    if(R.estado==="erro"){corpo.appendChild(rkEstado("erro","Nenhuma fonte da semana respondeu ("+R.falhas.join(", ")+"). O resto do RAC Hoje continua valendo; tente de novo pelo botão de atualizar."));return}
    if(R.estado==="parcial")corpo.appendChild(rkAlerta("aviso","Leitura parcial",R.falhas.join(", ")+(R.falhas.length===1?" não respondeu":" não responderam")+". O que veio das outras fontes está abaixo."));
    if(!R.total){corpo.appendChild(rkEstado("vazio","Nada registrado nos últimos 7 dias. Treinos, sono, compras, memórias, e-mails importantes, registros da família e pendências aparecem aqui quando forem lançados."));return}
    if(R.sonoTexto)corpo.appendChild(h("p",{class:"rac-t-texto rh-retro-sono"},h("a",{href:"#saude",text:"Sono · "}),R.sonoTexto));
    if(R.destaques.length)corpo.appendChild(h("ul",{class:"rh-retro-dest","aria-label":"Destaques da semana"},R.destaques.map(function(d){
      return h("li",null,h("a",{class:"rh-retro-chip",href:d.href},h("b",{class:"rac-t-num",text:String(d.n)}),h("span",{text:d.texto.replace(/^\d+\s/,"")})))})));
    var g=h("div",{class:"rh-retro-grade"});
    R.secoes.forEach(function(s){var b=h("section",{class:"rh-retro-sec","aria-label":s.rotulo},h("span",{class:"rac-t-rotulo",text:s.rotulo+" · "+s.n}),hjRetroLista(s.itens));
      if(s.mais)b.appendChild(h("a",{class:"rac-t-legenda rh-retro-mais",href:"#timeline",text:"e mais "+s.mais+" na Timeline"}));g.appendChild(b)});
    if(R.proximos.n){var b=h("section",{class:"rh-retro-sec","aria-label":"Próximos 7 dias"},h("span",{class:"rac-t-rotulo",text:"Próximos 7 dias · "+R.proximos.n}),hjRetroLista(R.proximos.itens));
      if(R.proximos.mais)b.appendChild(h("a",{class:"rac-t-legenda rh-retro-mais",href:"#agenda",text:"e mais "+R.proximos.mais+" na Agenda"}));g.appendChild(b)}
    corpo.appendChild(g)}
  function hjCardRetro(){if(HJ.retro)return HJ.retro;
    var hoje=hojeISO(),de=NUCLEO.somaDiasISO(hoje,-6),corpo=h("div",{class:"rac-pilha rh-retro"},rkEstado("carregando","Lendo a sua semana…"));
    var c=hjRecolhivel(rkCard("Sua semana",corpo,{sub:"De "+dataBR(de).slice(0,5)+" a "+dataBR(hoje).slice(0,5)+": só o que está registrado no RAC, sem IA. Toque num item para abrir o original.",acao:rkLink("ter","Abrir a Timeline","#timeline")}),"Sua semana");
    c.className+=" rh-largo";c.id="rh-semana";HJ.retro=c;
    precisa(HJ_RETRO_MODS).then(function(){return Promise.all([provJanela({de:de,ate:hoje,limite:200,provedores:HJ_RETRO_DOM}),
        provProximos({ate:NUCLEO.somaDiasISO(hoje,7),limite:30,provedores:["agenda","lembretes"]}).catch(function(e){logErro("hoje (semana)",e);return {eventos:[],falhas:[{rotulo:"Agenda"}]}}),
        /* revisão da semana (Lote 8): os e-mails numa leitura à parte (muitos e-mails não empurram os outros registros para fora do limite); só os importantes ou sinalizados contam */
        provJanela({de:de,ate:hoje,limite:200,provedores:["inbox"]}).catch(function(e){logErro("hoje (semana, e-mail)",e);return {eventos:[],falhas:[{rotulo:"E-mail"}]}})])}).then(function(r){
      var sau=hjFonteDoDia("saude"),sono=sau&&sau.dias?NUCLEO.retroSono(sau.dias,hoje):null;
      hjRetroPintar(corpo,NUCLEO.retroSemana({hoje:hoje,de:de,eventos:r[0].eventos.concat(r[2].eventos||[]),proximos:r[1].eventos,falhas:r[0].falhas.concat(r[1].falhas||[],r[2].falhas||[]),provedores:r[0].provedores,sono:sono}))
    }).catch(function(e){corpo.innerHTML="";corpo.appendChild(rkEstado("erro","Não consegui montar a retrospectiva agora. O resto do RAC Hoje continua valendo."));logErro("hoje (semana)",e)});
    return c}
  function hjDesenhar(){
    var x=HJ.x,corpo=HJ.corpo;if(!x||!corpo||HJ.editando)return;corpo.innerHTML="";hjFiltrar(x);
    var hist=hojeHistorico(),a=hist.filter(function(y){return y.chave===HJ.sel})[0]||hist[0]||null,pacote=hojePacote(x),def=a?NUCLEO.hojeDefasagem(a,pacote,x.hoje,Date.now()):null,
      uteis=NUCLEO.hojeFontesUteis(x.estados),qual=NUCLEO.hojeQualidadeFontes(x.estados),prev=hojePrever(x,"",false);
    /* 0. abertura: saudação, o dia numa frase, contexto e as duas ações de sempre (reler as fontes, custos de IA) */
    /* decisão do dono (05/12/2026): um botão de atualizar só, o do topo da tela (#atubtn); no RAC Hoje ele redesenha a tela com leitura fresca (ATU.fresco) */
    var agora=new Date(),ctx=h("div",{class:"rh-hero-ctx"}),tempo=hjFonteDoDia("tempo"),esp=hjFonteDoDia("esportes");
    if(typeof tempo==="string")ctx.appendChild(h("span",{class:"rh-chip"},"⛅ "+NUCLEO.hojeTempoCurto(tempo)));
    if(typeof esp==="string")ctx.appendChild(h("span",{class:"rh-chip"},"⚾ "+esp.replace(/\.$/,"")));
    /* a paisagem (ilustração própria) muda com a hora e a chuva e leva dentro a data, a saudação, o dia numa frase e o contexto (validação de design, 30/12/2026) */
    corpo.appendChild(h("section",{class:"rh-hero rt-horizonte","aria-label":"Visão geral do dia","data-momento":NUCLEO.hojeMomento(agora.getHours()),"data-chuva":NUCLEO.hojeChove(tempo)?"sim":null},
      h("div",null,h("p",{class:"rh-hero-data",text:agora.toLocaleDateString("pt-BR",{weekday:"long",day:"numeric",month:"long"})}),h("h2",{text:saudacao()+", Rayner."}),
        hjResumoTopo(x,hist)),ctx.children.length?ctx:null));
    HJ.hero=corpo.children[0];HJ.arqCard=null;if(HJ.arq)hjArqPintar();
    var falhas=x.estados.filter(function(e){return e.estado==="falhou"});
    /* fonte que falhou: no alto só quando nenhuma fonte útil respondeu; senão, no fim da tela */
    var avisoFalha=falhas.length?h("div",{class:"rh-largo"},rkAlerta("aviso",falhas.length+(falhas.length===1?" fonte falhou":" fontes falharam"),falhas.map(function(e){return e.nome}).join(", ")+". O resto do painel continua valendo; a lista completa está em \"Fontes de informação\".")):null;
    if(avisoFalha&&!uteis.ok)corpo.appendChild(avisoFalha);
    /* 1. os cartões, na ordem e com o que o dono escolheu em Ajustes → Hoje e Início (padrão: a ordem da prancha RAC Tech: acessos rápidos, itens do dia, o que mudou,
       MBA e compras, Saúde, gastos, Sua semana, os blocos do dia, análise da IA, histórico e fontes). Cartões "bloco" vizinhos dividem uma grade de duas colunas. */
    HJ.slotMudou=HJ.slotAviso=HJ.slotHist=HJ.slotPend=null;HJ.exibida=a?a.chave:null;
    var cx={a:a,def:def,prev:prev,hist:hist,pacote:pacote,uteis:uteis,qual:qual},vis=NUCLEO.crtVisiveis(hjCartoes()),nomes={};
    NUCLEO.CRT_HOJE.forEach(function(c){nomes[c.id]=c.nome});
    NUCLEO.crtTrechos(vis,NUCLEO.CRT_HOJE).forEach(function(t){
      if(t.blocos){var g=h("section",{class:"rh-blocos","aria-label":t.blocos.map(function(k){return nomes[k]||"Componente"}).join(", ")});
        t.blocos.forEach(function(k){var el=hjBloco(k);if(el)g.appendChild(el)});if(g.children.length)corpo.appendChild(g);return}
      try{var el=HJ_LARGOS[t.id](x,cx);if(el)corpo.appendChild(el)}catch(e){logErro("hoje",e)}});
    if(avisoFalha&&uteis.ok)corpo.appendChild(avisoFalha);
    var pers=rkBtn("ter","✎ Personalizar esta tela");pers.onclick=hjPersonalizar;corpo.appendChild(h("div",{class:"rh-largo rh-pers"},pers));
    hjPintarAviso();   /* o aviso das chamadas em curso mora no cartão da análise (se ele estiver na tela) */
    if(!vis.length)corpo.appendChild(h("div",{class:"rh-largo"},rkEstado("vazio","Todos os cartões do RAC Hoje estão ocultos.",rkLink("sec","Escolher os cartões","#ajustes/inicio"))))}
  /* Nota (18/12/2026, pedido do dono): a nota fixa saiu da Minha Casa e mora aqui, depois dos acessos rápidos (desde 30/12/2026; antes, logo abaixo do tempo). Guardada em pessoal["nota-hoje"] ({titulo, texto}), só do dono;
     escreve e edita no próprio cartão e grava ao tocar em Salvar (pessoalGravar). */
  function hjNotaLer(){var n=typeof PESSOAL!=="undefined"&&PESSOAL&&PESSOAL["nota-hoje"];return n&&typeof n==="object"?{titulo:String(n.titulo||""),texto:String(n.texto||"")}:{titulo:"",texto:""}}
  function hjNotaPintar(sl,editando){sl.innerHTML="";var n=hjNotaLer(),corpo=h("div",{class:"rac-pilha"}),tit=n.titulo.trim()||"Nota";
    if(editando){var ti=h("input",{class:"rac-campo-entrada",id:"rh-nota-tit",type:"text",maxlength:"60","aria-label":"Título da nota"}),tx=h("textarea",{class:"rac-campo-entrada rh-nota-txt",id:"rh-nota-txt",rows:"5",maxlength:"2000","aria-label":"Texto da nota"}),
        ok=rkBtn("pri","Salvar"),cc=rkBtn("sec","Cancelar"),st=h("p",{class:"rac-t-legenda",role:"status",style:"margin:0"});
      ti.value=n.titulo.trim();ti.placeholder="Nota";tx.value=n.texto;
      cc.onclick=function(){hjNotaPintar(sl,false)};
      ok.onclick=function(){ok.disabled=true;pessoalGravar("nota-hoje",{titulo:ti.value.trim().slice(0,60),texto:tx.value.replace(/\s+$/,"").slice(0,2000)},function(m){st.textContent=m||""});hjNotaPintar(sl,false)};
      corpo.appendChild(h("label",{class:"rac-campo-rotulo","for":"rh-nota-tit",text:"Título"}));corpo.appendChild(ti);
      corpo.appendChild(h("label",{class:"rac-campo-rotulo","for":"rh-nota-txt",text:"Texto"}));corpo.appendChild(tx);
      corpo.appendChild(h("div",{class:"wk-linha-btn"},ok,cc));corpo.appendChild(st);
      sl.appendChild(rkCard(tit,corpo,{classe:"rh-nota"}));
      /* no centro da tela: embaixo, a barra do celular reaparece ao sair do campo e fica por cima do Salvar */
      setTimeout(function(){try{tx.focus({preventScroll:true});sl.scrollIntoView({block:"center"})}catch(e){}},0);return}
    if(!n.texto&&!n.titulo.trim()){var nova=rkBtn("ter","✎ Escrever nota",{"aria-label":"Escrever a nota"});nova.onclick=function(){hjNotaPintar(sl,true)};sl.appendChild(nova);return}   /* vazia: uma linha só */
    var bt=rkBtn("sec",n.texto?"✎ Editar nota":"✎ Escrever nota",{"aria-label":n.texto?"Editar a nota":"Escrever a nota"});bt.onclick=function(){hjNotaPintar(sl,true)};
    corpo.appendChild(n.texto?h("p",{class:"wk-nota",style:"margin:0",text:n.texto}):h("p",{class:"rac-t-sec",style:"margin:0",text:"Nota vazia. Toque abaixo para escrever."}));
    corpo.appendChild(h("div",{class:"wk-linha-btn"},bt));
    sl.appendChild(rkCard(tit,corpo,{classe:"rh-nota"}))}
  /* os cartões largos (um por linha). O conteúdo de cada um é o de antes; só passou a ser montado pela lista do dono. */
  var HJ_LARGOS={
    nota:function(){var sl=h("div",{class:"rh-largo rh-nota-slot"});hjNotaPintar(sl,false);return sl},
    indicadores:function(x){return hjFaixa(x)},
    itens:function(x){return hjCardItens(x)},
    mudou:function(){HJ.slotMudou=h("div",{class:"rh-largo rh-mudou-slot"});hjMudouPintar();return HJ.slotMudou},
    saude:function(x){var cs=hjCardSaude(x);if(cs)cs.className+=" rh-largo rh-saude";return cs},
    gastos:function(x){var cg=hjCardGastos(x);if(cg)cg.className+=" rh-largo";return cg},
    semana:function(){return hjCardRetro()},
    /* análise da IA e pergunta (a lógica, o cache e a cobrança são os de antes) */
    analise:function(x,c){var a=c.a,prev=c.prev;
      var pa=h("div",{class:"rac-pilha"});HJ.slotAviso=h("div");pa.appendChild(hjAutoControle());pa.appendChild(HJ.slotAviso);
      if(HJ.aviso)pa.appendChild(h("p",{class:"rac-t-sec",role:"status",style:"margin:0",text:HJ.aviso}));
      if(HJ.ocupado)pa.appendChild(rkEstado("carregando","Analisando com a IA… pode levar até 2 minutos. Não toque de novo: uma chamada só é feita."));
      if(HJ.erro)pa.appendChild(hjErro(HJ.erro));
      var erroAntigo=prev.pend&&!(HJ.erro&&HJ.erro.chave===prev.pend.chave)?prev.pend:null;
      if(erroAntigo&&!a)pa.appendChild(hjErro(erroAntigo));
      if(a)pa.appendChild(hjAnalise(a,c.def,erroAntigo));
      else if(!HJ.ocupado)pa.appendChild(rkEstado("vazio","Ainda não há análise da IA neste aparelho. Nada foi chamado ao abrir a tela."));
      var existe=c.hist.some(function(y){return y.pacote===c.pacote&&!y.pergunta&&y.hoje===x.hoje});
      if(!c.uteis.ok)pa.appendChild(h("p",{class:"hjdef",role:"note",text:"⚠ Análise bloqueada. "+c.uteis.motivo}));
      else if(!prev.pend)pa.appendChild(hjBotaoPago(existe?"✨ Analisar de novo (nova cobrança)":"✨ Analisar o dia",function(){return hjAviso(x,"",existe)},function(){hjAnalisar({nova:existe})}));
      var cAnalise=hjRecolhivel(rkCard("Análise da IA",pa,{acao:rkLink("ter","Custos de IA","#iacustos")}),"Análise da IA");cAnalise.id="rh-analise";
      /* sem perguntas na tela (decisão do dono, 24/11/2026): o dono só lê a análise */
      return h("div",{class:"rh-largo"},cAnalise)},
    /* histórico e fontes: detalhe técnico recolhido (o conteúdo continua inteiro, é só abrir) */
    historico:function(){var ph=h("div",{class:"rac-pilha"});
      HJ.slotHist=h("div");HJ.slotPend=h("div");
      ph.appendChild(h("p",{class:"rac-t-sec",style:"margin:0",text:"Duas origens diferentes: o que está guardado só neste aparelho (com o conteúdo) e o registro de chamadas do banco (só estado e custo, nunca o texto da análise)."}));
      ph.appendChild(HJ.slotHist);ph.appendChild(HJ.slotPend);hjPintarHist();hjPintarPend();
      var banco=h("div",null,h("p",{class:"sub",text:"Lendo o registro de chamadas…"}));ph.appendChild(h("span",{class:"rac-t-rotulo",text:"Registro de chamadas no banco (ia_custos)"}));ph.appendChild(banco);
      hjRegistro(banco);
      var npend=hojePendencias().length;
      return h("div",{class:"rh-largo"},rkRecolher("Histórico recente",npend?h("span",{class:"rac-t-sec",text:npend+(npend===1?" chamada sem resultado":" chamadas sem resultado")}):null,ph))},
    fontes:function(x,c){var pf=h("div",{class:"rac-pilha"});
      pf.appendChild(h("p",{class:"rac-t-sec",style:"margin:0",text:"Coleta feita"+(x.coletado?" às "+hjQuando(x.coletado).slice(-5)+" ("+hjIdade(x.coletado)+")":"")+". Só leitura; cada coleta vale por até 10 minutos. Origem: "+(hjOrigens(x.estados)||"nenhuma fonte lida")+
        ". \"Memória do site\" é dado já carregado, não relido aqui. Uma fonte que falha não derruba as outras."}));
      pf.appendChild(h("p",{class:"rac-t-sec",style:"margin:0",text:"O botão de atualizar no topo da tela lê de novo o banco e os arquivos do site. Vagas, MBA, a Newsletter já aberta e o Tempo do Início vêm da memória do site e não são buscados de novo aqui (a origem de cada fonte aparece abaixo)."}));
      pf.appendChild(h("p",{class:"rac-t-sec",style:"margin:0",text:"\"Leitura realizada\" quer dizer só que a leitura funcionou e trouxe registros: o dado pode ser de semanas atrás, e a data do último registro (quando a fonte tem) aparece em cada linha. \"Dados recentes\" só aparece quando a data foi conferida (Vagas, Newsletter, Notícias, Saúde e Tempo) ou o último registro é de hoje."}));
      pf.appendChild(h("ul",{class:"wl hjfontes"},x.estados.map(function(e){return hjLinhaFonte(e,x.hoje)})));
      return h("div",{class:"rh-largo"},rkRecolher("Fontes de informação",h("span",{class:"rh-fontes-resumo"},hjPontos(x.estados),h("span",{class:"rac-t-sec",text:c.qual.resumo})),pf))}};
  /* Atualização entre abas: só estes três trechos são repintados (nunca a pergunta digitada, o foco nem uma confirmação aberta). Só leem o armazenamento. */
  function hjPintarHist(){var box=HJ.slotHist,x=HJ.x;if(!box||!x)return;box.innerHTML="";var hist=hojeHistorico(),pacote=hojePacote(x);
    box.appendChild(h("h3",{class:"dayh",text:"Guardadas neste aparelho"}));
    if(!hist.length){box.appendChild(h("p",{class:"empty",text:"Nenhuma análise guardada neste aparelho."}));return}
    box.appendChild(h("ul",{class:"wl hjhist"},hist.map(function(y){var d=NUCLEO.hojeDefasagem(y,pacote,x.hoje,Date.now()),em=y.chave===HJ.exibida,b=h("button",{type:"button",class:"ghostbtn",text:em?"Em exibição":"Ver"});
      b.disabled=em;b.onclick=function(){HJ.sel=y.chave;HJ.erro=null;HJ.aviso="";hjDesenhar()};
      var li=h("li",null,h("span",{class:"grow"},h("b",{text:(y.pergunta?"Pergunta: "+y.pergunta:"Análise do dia")}),h("span",{class:"sub",text:hjQuando(y.quando)+" · "+hjCusto(y)+" · "+(d&&d.atual?"mesmos dados de agora":"desatualizada")})),b);
      li.appendChild(hjBotaoPago("Excluir análise",{paga:true,rotuloOk:"Excluir esta análise",texto:"Isto apaga o texto desta análise deste aparelho. O servidor não guarda o texto: não dá para recuperá-la, e uma nova análise é uma nova cobrança. Nada mais é apagado."},function(){hojeExcluirAnalise(y.chave);if(HJ.sel===y.chave)HJ.sel=null;hjDesenhar()}));
      return li})))}
  function hjPintarPend(){var box=HJ.slotPend;if(!box)return;box.innerHTML="";var pend=hojePendencias();if(!pend.length)return;
    box.appendChild(h("h3",{class:"dayh",text:"Chamadas sem resultado neste aparelho"}));
    box.appendChild(h("p",{class:"sub",text:"Saíram para a IA e não voltaram com uma análise guardada. Não são análises: não têm conteúdo para abrir. Nenhum registro some sozinho (nem pelo tempo, nem pela quantidade): só quando o resultado chega, quando o servidor recusa antes de reservar, ou quando você o dispensa."}));
    box.appendChild(h("ul",{class:"wl hjhist"},pend.map(function(r){var li=h("li",null,h("span",{class:"grow"},h("b",{text:r.rotulo||"Chamada"}),
      h("span",{class:"sub",text:[hjQuando(r.quando),hjSituacaoTxt(r),hojeCobrancaTxt(r.cobranca,r.consumo&&r.consumo.estimado_rac_usd),r.soMemoria?"atualização só na memória desta página":""].filter(Boolean).join(" · ")})));
      if(r.situacao!=="em_curso")li.appendChild(hjBotaoPago("Dispensar registro",{paga:true,rotuloOk:"Dispensar este registro",texto:HOJE_TXT_DISPENSAR},function(){hojeDispensar(r.chave);hjDesenhar()}));
      return li})))}
  /* o aviso de outra aba: só diz o que há; as opções (reenviar, nova análise) aparecem ao reler as fontes ou na próxima ação desta aba */
  function hjPintarAviso(){var box=HJ.slotAviso;if(!box)return;box.innerHTML="";var pend=hojePendencias(),curso=pend.filter(function(r){return r.situacao==="em_curso"});
    if(curso.length)box.appendChild(h("p",{class:"hjdef",role:"status",text:"⏳ Há uma chamada em andamento (esta aba ou outra aberta neste aparelho). Novas análises ficam bloqueadas até ela terminar; o resultado aparece aqui quando chegar. Nada é enviado sozinho."}));
    /* chamadas sem resultado não aparecem aqui: ficam em "Histórico recente" (resumo no título) */}
  function hjEntreAbas(){HJ.tmr=null;if(!HJ.corpo||!HJ.x||HJ.ocupado||!isOwner())return;
    try{hjPintarHist();hjPintarPend();hjPintarAviso()}catch(e){logErro("hoje",e)}}
  function hjSituacaoTxt(r){return r.situacao==="em_curso"?"em andamento":r.situacao==="consumida"?"não recuperável":r.situacao==="incerta"?"resultado incerto":""}
  /* chamadas do RAC Hoje em ia_custos (só leitura): data, estado e custo, com a classe do custo */
  function hjRegistro(box){
    Promise.resolve().then(function(){return SB.from("ia_custos").select("id,criado_em,estado,erro_codigo,modelo,tokens_entrada,tokens_saida,estimado_usd,reservado_usd,conhecido_usd,requisicao_id")
      .eq("funcionalidade","hoje").order("criado_em",{ascending:false}).limit(8)}).then(sbOk).then(function(l){box.innerHTML="";
      if(!l.length){box.appendChild(h("p",{class:"empty",text:"Nenhuma chamada do RAC Hoje registrada."}));return}
      box.appendChild(h("ul",{class:"wl hjhist"},l.map(function(u){var c=NUCLEO.iaClasse(u);
        return h("li",null,h("span",{class:"grow"},h("b",{text:NUCLEO.iaStatusCustos(u)}),h("span",{class:"sub",text:[hjQuando(u.criado_em),hjModelo(u.modelo),u.tokens_entrada!=null?NUCLEO.iaNum(u.tokens_entrada,0)+" → "+NUCLEO.iaNum(u.tokens_saida||0,0)+" tokens":""].filter(Boolean).join(" · ")})),
          h("span",{class:"end",text:NUCLEO.iaUsdFino(c.usd)+" · "+c.rotulo.toLowerCase()}))})));
      box.appendChild(h("p",{class:"sub"},"Todos os custos, filtros e gráficos: ",h("a",{href:"#iacustos",text:"Custos de IA"}),"."))})
    .catch(function(e){box.innerHTML="";box.appendChild(h("p",{class:"empty",text:"Não consegui ler o registro de chamadas ("+(e.message||e)+")."}))})}
  /* a análise em exibição: o que é fato, o que é inferência, de onde veio, com que fontes e quanto custou */
  function hjAnalise(a,def,erroAntigo){var r=a.resultado,box=h("div",{class:"hjanalise"}),q=a.estados&&a.estados.length?NUCLEO.hojeQualidadeFontes(a.estados):null,
      fonteDe={},av=h("div",{class:"rac-pilha"}),nAv=0;(a.fatos||[]).forEach(function(f){fonteDe[f.id]=f.fonte});
    function dt(t){return NUCLEO.hojeDatas(t,a.hoje)}
    function aviso(no){av.appendChild(no);nAv++}
    /* linha de situação: só o selo de dados e a data; avisos, ressalvas e erros ficam na seção recolhida do fim */
    box.appendChild(h("div",{class:"hjmeta"},
      def&&def.atual?hjTag("Mesmos dados de agora","hje-ok","O pacote de dados é igual ao de agora e a análise tem menos de 6 horas. Não diz que as fontes estavam em dia."):hjTag("Desatualizada","hje-desatualizada"),
      h("span",{class:"sub",text:"Feita em "+hjQuando(a.quando)+" · "+hjModelo(a.consumo&&a.consumo.modelo||"claude-sonnet-5-5")+" · "+hjCusto(a)})));
    if(r.resposta)aviso(h("p",{class:"sub",text:"Base da resposta. "+hjFatosTxt(r.resposta.fatos,fonteDe)}));
    if(a.pergunta)box.appendChild(h("p",{class:"sub",text:"Pergunta: "+a.pergunta}));
    box.appendChild(h("h3",{class:"dayh",text:"Resumo"}));
    box.appendChild(hjLinhas(NUCLEO.hojeResumoLinhas(r.resumo,a.hoje)));
    if(r.resposta){box.appendChild(h("h3",{class:"dayh",text:"Resposta à sua pergunta"}));
      box.appendChild(h("p",{class:"hjtexto",text:dt(r.resposta.texto)}))}
    /* O que merece atenção: cada item numa tela só, com a classificação e a prioridade em cima e a base (fatos) em letra pequena */
    box.appendChild(h("h3",{class:"dayh",text:"O que merece atenção"}));
    box.appendChild(h("ul",{class:"hjatencao"},(r.atencao||[]).map(function(t){var fato=t.natureza==="fato";
      return h("li",{class:"hjat hjat-"+t.prioridade},
        h("span",{class:"hjtags"},hjTag(HJ_PRIO[t.prioridade]||t.prioridade,"hjp-"+t.prioridade),hjTag(fato?"Fato (segundo a IA)":"Inferência (da IA)",fato?"hjn-fato":"hjn-inf",fato?"Classificação feita pela própria IA; o RAC conferiu as citações e os números, não a classificação.":"Interpretação da IA a partir dos fatos citados; não é um registro."),
          h("span",{class:"hjat-f",title:hjFatosTxt(t.fatos,fonteDe),text:(t.fatos||[]).join(" · ")})),
        h("b",{class:"hjat-t",text:dt(t.titulo)}),h("span",{class:"hjat-p",text:dt(t.por_que)}))})));
    function inf(titulo,l,rotulo,cls,dica){if(!l||!l.length)return;box.appendChild(h("h3",{class:"dayh",text:titulo}));
      box.appendChild(h("ul",{class:"hjatencao"},l.map(function(t){return h("li",{class:"hjat"},h("span",{class:"hjtags"},hjTag(rotulo,cls,dica),h("span",{class:"hjat-f",title:hjFatosTxt(t.fatos,fonteDe),text:(t.fatos||[]).join(" · ")})),h("span",{class:"hjat-p",text:dt(t.texto)}))})))}
    inf("Relações entre módulos",r.relacoes,"Inferência (da IA)","hjn-inf","Interpretação da IA que liga fontes diferentes; não é um registro.");
    inf("Recomendações",r.recomendacoes,"Recomendação da IA","hjn-sug","Sugestão da IA: o que ela recomenda fazer. Não é um fato; você decide.");
    box.appendChild(h("h3",{class:"dayh",text:"Incertezas"}));
    if(r.incertezas&&r.incertezas.length)box.appendChild(h("ul",{class:"hjatencao"},r.incertezas.map(function(t){return h("li",{class:"hjat"},h("span",{class:"hjat-p",text:dt(t)}))})));
    else box.appendChild(h("p",{class:"sub",text:"A IA não apontou incertezas (isso não quer dizer que não existam)."}));
    /* tudo o que é aviso, ressalva, erro e explicação técnica, num lugar só */
    aviso(h("p",{class:"sub",text:"Como ler: \"Fato\" e \"Inferência\" são a classificação da própria IA. O RAC confere que cada trecho cita fatos do pacote e que os números existem neles; não confere se a classificação está certa. Interpretação escrita pela IA: o resumo pode juntar fatos e inferências. Recomendações: sugestões da IA, que não executa nada."}));
    aviso(h("p",{class:"sub",text:hjFatosTxt(r.resumo_fatos,fonteDe)?"Base do resumo. "+hjFatosTxt(r.resumo_fatos,fonteDe):"O resumo não citou fatos."}));
    aviso(h("p",{class:"sub",text:"A hora é a da análise, não a dos dados. \"Mesmos dados de agora\" compara os fatos com os de agora; não garante que as fontes estivessem em dia."}));
    aviso(h("p",{class:"sub",text:"Limites apontados pela IA: o que ela disse não saber ou não poder confirmar. Não inclui o que ela não percebeu."}));
    if(def&&!def.atual)aviso(h("p",{class:"hjdef",role:"note",text:"⚠ "+def.motivo+" Peça uma nova análise se precisar de uma leitura atual."}));
    if(q)aviso(hjTag(q.comRessalva?"Fontes com ressalva ("+q.problemas.length+")":"Fontes lidas com dados",q.comRessalva?"hje-desatualizada":"hje-lida",q.comRessalva?"Veja quais abaixo.":"Todas as fontes responderam com dados; a idade só foi conferida nas que têm data própria. Não garante dados recentes."));
    if(q&&q.comRessalva)aviso(h("p",{class:"hjdef",role:"note",text:"⚠ Feita com fontes com ressalva: "+q.problemas.map(function(p){return p.nome+" ("+(HJ_ESTADOS[p.estado]||p.estado).toLowerCase()+(p.detalhe?", "+p.detalhe:"")+")"}).join("; ")+"."}));
    if(q){var df=h("details",{class:"famvals hjfatos"},h("summary",{text:"Fontes no momento da análise ("+q.resumo+")"}));
      df.appendChild(h("ul",{class:"wl hjfontes"},a.estados.map(function(e){return hjLinhaFonte(e,a.hoje)})));aviso(df)}
    else aviso(h("p",{class:"sub",text:"O estado das fontes não foi guardado nesta análise (feita antes desta versão): não dá para saber quais tinham ressalva."}));
    if(erroAntigo)aviso(hjErro(erroAntigo));
    (a.avisos||[]).forEach(function(t){aviso(h("p",{class:"sub",text:t}))});
    var fatos=a.fatos||[],d=h("details",{class:"famvals hjfatos"},h("summary",{text:"Fatos utilizados ("+fatos.length+")"}));
    if(fatos.length)d.appendChild(h("ul",{class:"wl hjitens"},fatos.map(function(f){return h("li",null,h("span",{class:"grow"},h("b",{text:f.id+" · "+f.fonte}),h("span",{class:"sub",text:f.texto})))})));
    else d.appendChild(h("p",{class:"empty",text:"Esta análise foi guardada antes do registro dos fatos citados."}));
    aviso(d);
    var nProb=(def&&!def.atual?1:0)+(q&&q.comRessalva?q.problemas.length:0)+(erroAntigo?1:0);
    box.appendChild(rkRecolher("Avisos e detalhes técnicos",nProb?h("span",{class:"rac-t-sec",text:nProb+(nProb===1?" aviso":" avisos")}):null,av,false));
    return box}
  /* uma chamada que não virou análise, ou ficou sem resultado: o motivo, o que foi cobrado (se for o caso), se dá para recuperar e as saídas explícitas.
     Nada simulado ocupa o lugar da análise, e nada é repetido sozinho. */
  function hjErro(r){var c=r.consumo||{},box=h("div",{class:"hjerro",role:"alert"}),s=r.situacao;
    box.appendChild(h("b",{text:hjTituloErro(r)}));
    box.appendChild(h("p",{text:r.motivo||"A IA não respondeu."}));
    var l=[];if(r.codigo)l.push("código: "+r.codigo);if(r.estado)l.push("estado: "+r.estado);if(r.id)l.push("id da chamada: "+r.id);
    if(r.semEnvio&&s!=="incerta")l.push("nada foi enviado por esta tentativa");
    else if(s==="incerta"||s==="consumida"||s==="em_curso")l.push(hojeCobrancaTxt(r.cobranca,c.estimado_rac_usd));
    else if(r.cobranca==="nenhuma")l.push(hojeCobrancaTxt("nenhuma"));
    else if(c.estimado_rac_usd!=null)l.push("o servidor registrou uso (estimativa do RAC: "+NUCLEO.iaUsdFino(c.estimado_rac_usd)+"); confira em Custos de IA");
    else l.push(hojeCobrancaTxt("incerta"));
    if(r.recuperavel==="nao")l.push("não recuperável");else if(r.recuperavel==="talvez")l.push("recuperável só se a resposta ainda chegar a esta página");
    if(l.length)box.appendChild(h("p",{class:"sub",text:l.join(" · ")}));
    if(s==="sem_fontes")box.appendChild(h("p",{class:"sub",text:"Use o botão de atualizar no topo da tela ou verifique a conexão; a análise só libera quando alguma fonte com os seus dados responder."}));
    box.appendChild(h("p",{class:"sub",text:"Nenhuma resposta simulada foi usada. Nada é repetido sozinho: tente de novo só se quiser."}));
    var ped=r.pedido||{};
    if(r.podeReenviar&&r.chave)box.appendChild(hjBotaoPago("Reenviar o mesmo pedido",{paga:true,texto:"Reenvia exatamente o pedido original guardado neste aparelho, com a chave original (nada é recalculado com os dados de hoje). A tentativa anterior pode já ter sido cobrada. O servidor não cobra a mesma chave duas vezes: se a primeira chamada já foi processada, ele só responderá que o pedido é repetido (e o texto da análise não poderá ser recuperado); se ela nunca chegou, esta será a única cobrança."},
      function(){hjAnalisar({reenviar:true,chave:r.chave})}));
    if(r.podeNova)box.appendChild(hjBotaoPago("Pedir outra análise (nova cobrança)",{paga:true,texto:"Isto envia um pedido NOVO, com outra chave e com os dados de agora, e cobra de novo. "+(r.cobranca==="nenhuma"?"A anterior não teve cobrança.":"A tentativa anterior pode já ter sido cobrada, e o resultado dela não será recuperado.")+" Use só se precisar mesmo de uma análise agora."},
      function(){hjAnalisar(hjPedido(ped,{nova:true}))}));
    return box}
  /* a abertura do aviso diz em que pé está a chamada: concluída, repetida, em andamento, falha antes do envio, resposta inválida ou falha de rede */
  function hjTituloErro(r){var s=r.situacao,c=r.codigo;
    if(s==="sem_fontes")return "Análise bloqueada: sem dados úteis.";
    if(c==="outra_aba")return "Outra aba deste aparelho já está analisando.";
    if(c==="sem_registro"||c==="registro_ausente")return "Nada foi enviado.";
    if(c==="sem_web_locks")return "Nada foi enviado: o navegador não oferece a proteção necessária.";
    if(c==="conta_mudou")return "A conta mudou durante a chamada.";
    if(c==="repetida")return "Pedido repetido: o servidor já o processou antes.";
    if(c==="resposta_invalida")return "Resposta inválida da IA: chamada processada, sem análise.";
    if(c==="em_andamento"||s==="em_curso")return "Chamada em andamento.";
    if(c==="rede")return "Falha de rede: cobrança desconhecida.";
    if(c==="antes_do_envio"&&s==="incerta")return "O reenvio não saiu do navegador: a chamada original continua incerta.";
    if(c==="antes_do_envio"||s==="livre")return "Falha antes do envio: nada foi reservado.";
    if(s==="consumida")return "Chamada concluída, resultado não recuperável.";
    if(s==="incerta")return "Resultado incerto: cobrança desconhecida.";
    return "A análise não foi concluída."}
  function hjPedido(ped,extra){var o={};if(ped.pergunta)o.pergunta=ped.pergunta;Object.keys(extra).forEach(function(k){o[k]=extra[k]});return o}
  /* botão de ação paga: o primeiro toque só pede a confirmação, o segundo chama a IA; um pedido por vez.
     aviso: texto ou função que devolve {texto, paga:false (cache), semConfirmar (só avisa), erro (abre o erro em vez de confirmar)} */
  function hjBotaoPago(rotulo,aviso,fazer){var caixa=h("div",{class:"hjpago"}),b=h("button",{type:"button",class:"ghostbtn pri",text:rotulo});b.disabled=HJ.ocupado;
    b.onclick=function(){if(HJ.ocupado)return;caixa.innerHTML="";
      var av=typeof aviso==="function"?aviso():aviso;if(typeof av==="string")av={paga:true,texto:av};
      if(av.erro){HJ.erro=av.erro;HJ.aviso="";hjDesenhar();return}
      var nao=h("button",{type:"button",class:"ghostbtn",text:av.semConfirmar?"Ok":"Cancelar"});nao.onclick=function(){caixa.innerHTML="";caixa.appendChild(b)};
      caixa.appendChild(h("p",{class:"hjaviso",role:"alert",text:av.texto}));
      if(av.semConfirmar){caixa.appendChild(h("div",{class:"vfil"},nao));return}
      var ok=h("button",{type:"button",class:"ghostbtn pri",text:av.rotuloOk||(av.paga===false?"Mostrar do cache (sem cobrança)":"Confirmar e chamar a IA")});
      ok.onclick=function(){if(HJ.ocupado)return;ok.disabled=true;fazer()};
      caixa.appendChild(h("div",{class:"vfil"},ok,nao));ok.focus()};
    caixa.appendChild(b);return caixa}
  /* chama a IA (só aqui e só pelos botões acima); um pedido por vez, e o pacote de fatos é o mesmo que a tela mostra */
  function hjAnalisar(o){if(HJ.ocupado)return;HJ.ocupado=true;HJ.auto=!!(o&&o.auto);HJ.erro=null;HJ.aviso="";hjDesenhar();
    hojeAnalisar(o).then(function(r){if(HOJE.suspenso)return;/* a sessão mudou no meio da chamada: o resultado não volta para a memória nem para a tela */
      HJ.ocupado=false;
      if(r.ok){HJ.sel=r.analise.chave;HJ.aviso=r.deCache?"Esta análise já existia neste aparelho, com os mesmos dados: nada foi cobrado.":"Chamada concluída e análise disponível (guardada neste aparelho)."}else{r.pedido=hjPedido(o,{});HJ.erro=r}
      return hojeMontar(false).then(function(x){HJ.x=x;hjDesenhar()})},
      function(e){if(HOJE.suspenso)return;HJ.ocupado=false;HJ.erro={motivo:"Não consegui analisar ("+(e&&e.message||e)+")."};hjDesenhar()})}
  /* ===== IA automática do RAC Hoje (Lote 4). Autorizada pelo dono em 22/11/2026: até 2 chamadas pagas por dia, a partir das 6h e das 14h (Brasília), com o app aberto. DESLIGADA por padrão:
     só roda depois que o dono liga o interruptor (PESSOAL.hojeIaAuto, na conta). Usa o MESMO caminho do botão (hjAnalisar: cache, chave, travas e teto), então a mesma análise para os mesmos
     dados nunca é paga duas vezes. Travas extras: a marca "esta janela já rodou" é gravada ANTES de chamar e, se não der para gravar, NÃO chama; o servidor conta as chamadas do dia (qualquer
     origem) e, com 2 ou sem conseguir contar, não chama; nunca repete depois de erro (a marca já está gravada). As contas puras estão em NUCLEO.hojeIaJanela, hojeIaAutoPode e hojeIaMarcar. ===== */
  var HJ_AUTO_MARCA="rac-hoje-auto";
  var HJ_AUTO_AVISO={limite_diario:"Hoje já houve 2 análises do RAC Hoje: a automática espera até amanhã.",contagem_indisponivel:"Não consegui contar as análises do dia no servidor; por segurança, a automática não rodou.",
    pendente:"Há uma chamada anterior sem resultado; resolva-a abaixo antes de uma nova.",sem_fontes:"As fontes ainda não têm dados úteis; a automática não rodou.",marca_nao_gravada:"Este navegador não consegue guardar a marca da janela; por segurança, a automática não rodou."};
  function hjAutoLigado(){return typeof PESSOAL!=="undefined"&&!!PESSOAL&&PESSOAL.hojeIaAuto===true}
  function hjAutoMarcas(){try{var v=JSON.parse(localStorage.getItem(HJ_AUTO_MARCA)||"null");return v&&typeof v==="object"?v:null}catch(e){return null}}
  /* grava a marca e confere que ficou gravada: sem isso não há chamada */
  function hjAutoMarcar(dia,janela){try{localStorage.setItem(HJ_AUTO_MARCA,JSON.stringify(NUCLEO.hojeIaMarcar(hjAutoMarcas(),dia,janela)));var m=hjAutoMarcas();return !!(m&&m.dia===dia&&m[janela])}catch(e){return false}}
  /* quantas chamadas do RAC Hoje o servidor já registrou hoje (dia de Brasília; qualquer origem); null se não deu para contar */
  function hjAutoContar(dia){return Promise.resolve().then(function(){return SB.from("ia_custos").select("id").eq("funcionalidade","hoje").gte("criado_em",dia+"T00:00:00-03:00").limit(5)}).then(sbOk).then(function(l){return l.length}).catch(function(){return null})}
  function hjAutoTentar(){
    if(HJ.autoVerificando||HJ.ocupado||HOJE.suspenso||!isOwner()||!HJ.x)return;
    if(!hjCartaoVisivel("analise"))return;   /* o dono ocultou a Análise da IA (Ajustes → Hoje e Início): o que não aparece também não é chamado nem cobrado */
    var j=NUCLEO.hojeIaJanela(Date.now()),antes=NUCLEO.hojeIaAutoPode({ligado:hjAutoLigado(),janela:j.janela,dia:j.dia,marcas:hjAutoMarcas(),chamadasHoje:0,ocupado:false,jaTemAnalise:false});
    if(!antes.ok)return;   /* desligado, fora da janela ou janela já rodou: nem conta no servidor */
    HJ.autoVerificando=true;
    hjAutoContar(j.dia).then(function(n){HJ.autoVerificando=false;var x=HJ.x;if(!x||HOJE.suspenso)return;
      var prev=hojePrever(x,"",false),uteis=NUCLEO.hojeFontesUteis(x.estados),d=NUCLEO.hojeIaAutoPode({ligado:hjAutoLigado(),janela:j.janela,dia:j.dia,marcas:hjAutoMarcas(),chamadasHoje:n,ocupado:HJ.ocupado,jaTemAnalise:prev.cache});
      var motivo=!d.ok?d.motivo:prev.pend?"pendente":!uteis.ok?"sem_fontes":"";HJ.autoMotivo=motivo;
      if(motivo){if(HJ_AUTO_AVISO[motivo])hjDesenhar();return}
      if(!hjAutoMarcar(j.dia,j.janela)){HJ.autoMotivo="marca_nao_gravada";hjDesenhar();return}
      hjAnalisar({auto:true})},function(){HJ.autoVerificando=false})}
  /* o interruptor, dentro do cartão da análise: mostra o estado, o custo e o que cada janela já fez hoje; ligar pede confirmação (e, se a janela de agora ainda não rodou, a análise sai na hora) */
  function hjAutoControle(){var caixa=h("div",{class:"hjauto"}),on=hjAutoLigado(),m=hjAutoMarcas(),j=NUCLEO.hojeIaJanela(Date.now()),hj=m&&m.dia===j.dia?m:{};
    caixa.appendChild(h("p",{class:"rac-t-sec",style:"margin:0",text:"Análise automática: "+(on?"ligada":"desligada")+(on?" · até 2 por dia (6h e 14h, app aberto) · manhã "+(hj.manha?"feita":"pendente")+", tarde "+(hj.tarde?"feita":"pendente"):" · nada é chamado sozinho")}));
    if(on&&HJ.autoMotivo&&HJ_AUTO_AVISO[HJ.autoMotivo])caixa.appendChild(h("p",{class:"hjdef",role:"note",text:"⚠ "+HJ_AUTO_AVISO[HJ.autoMotivo]}));
    var b=h("button",{type:"button",class:"ghostbtn",text:on?"Desligar a análise automática":"Ligar a análise automática"});
    b.onclick=function(){
      if(on){pessoalGravar("hojeIaAuto",false);HJ.autoMotivo="";hjDesenhar();return}
      caixa.innerHTML="";caixa.appendChild(h("p",{class:"hjaviso",role:"alert",text:"Ligar autoriza até 2 chamadas pagas por dia (a partir das 6h e das 14h, com o app aberto), cerca de US$ 0,026 (R$ 0,17) cada, no máximo US$ 0,06. Se já passou das 6h e a janela de agora ainda não rodou, a análise será feita agora. Dá para desligar aqui a qualquer momento."}));
      var sim=h("button",{type:"button",class:"ghostbtn pri",text:"Confirmar e ligar"}),nao=h("button",{type:"button",class:"ghostbtn",text:"Cancelar"});
      sim.onclick=function(){pessoalGravar("hojeIaAuto",true);hjDesenhar();hjAutoTentar()};nao.onclick=function(){hjDesenhar()};caixa.appendChild(h("div",{class:"vfil"},sim,nao))};
    caixa.appendChild(b);return caixa}
  /* arquivos do celular esperando em Capturas (dono, 01/01/2027): cartão logo abaixo da saudação, da fonte leve js/fonte-captura.js. A leitura começa junto com as fontes, para o cartão já nascer na tela;
     falhou, a tela segue sem ele. Sem aviso, nada entra na tela. "Depois" grava pessoal.capDepois (NUCLEO.cpAvisoArquivos) */
  function hjArqMini(i){var a=i.anexos[0],nome="Organizar "+(a.nome||"o arquivo"),ext=h("span",{class:"cx-mini-ext",text:(String(a.nome||"").split(".").pop()||"arq").slice(0,4).toUpperCase()}),l=h("a",{class:"cx-mini",href:"#caixa/"+i.id,"aria-label":nome,title:nome});
    if(!i.mini){l.appendChild(ext);return l}var cai=function(){l.innerHTML="";l.appendChild(ext)};if(NUCLEO.cpEhVideo(a)){l.classList.add("cx-mini--video");l.appendChild(rkVideoMini(i.mini,cai));return l}var im=h("img",{src:i.mini,alt:"",decoding:"async"});im.onerror=cai;l.appendChild(im);return l}
  function hjArqCartao(a){var dep=rkBtn("ter","Depois"),minis=h("div",{class:"cx-minis"},a.itens.slice(0,4).map(hjArqMini),a.n>4?h("span",{class:"rac-t-sec",text:"+"+(a.n-4)}):null);
    dep.onclick=function(){var antes=PESSOAL.capDepois||{};pessoalGravar("capDepois",{dia:hojeISO(),em:a.em});hjArqPintar();
      precisa(["agenda"]).then(function(){agdAviso("O aviso volta amanhã ou quando chegar arquivo novo",function(){pessoalGravar("capDepois",antes);hjArqPintar()})},function(e){logErro("hoje",e)})};
    return rkCard(a.titulo,h("div",{class:"rac-pilha"},minis,h("div",{class:"cx-acoes"},rkLink("pri","Organizar agora","#caixa"),dep)),{sub:a.resumo+" do celular esperando um destino.",classe:"rh-largo rh-arq"})}
  function hjArqPintar(){var c=HJ.arqCard,hero=HJ.hero,a=HJ.arq?NUCLEO.cpAvisoArquivos(HJ.arq,PESSOAL.capDepois,hojeISO()):null;if(c&&c.parentNode)c.parentNode.removeChild(c);HJ.arqCard=null;
    if(a&&hero&&hero.parentNode){HJ.arqCard=hjArqCartao(a);hero.parentNode.insertBefore(HJ.arqCard,hero.nextSibling)}}
  function hjArqLer(){var vez=HJ.arqVez=(HJ.arqVez||0)+1,ids=function(l){return (l||[]).map(function(i){return i.id}).join()};
    return precisa(["fonte-captura"]).then(function(){return fonteLer("captura")}).then(function(f){if(!f.ok)throw new Error(f.erro);if(vez!==HJ.arqVez||!isOwner()||HOJE.suspenso)return;
      var igual=HJ.arq&&ids(HJ.arq)===ids(f.v);HJ.arq=f.v;if(!igual)hjArqPintar()}).then(null,function(e){logErro("hoje",e)})}
  function hjCarregar(forcar){HJ.arq=HJ.hero=HJ.arqCard=null;hjArqLer();var corpo=HJ.corpo;corpo.innerHTML="";if(forcar||(typeof ATU!=="undefined"&&ATU.fresco)){HJ.feitos={}}if(forcar){HJ.cart={};HJ.retro=null;HJ.treino=undefined;HJ.extras={}}corpo.appendChild(h("div",{class:"rh-largo"},rkEstado("carregando","Lendo as fontes do dia…")));
    return hjConfig().then(function(){return hojeMontar(forcar)}).then(function(x){HJ.x=x;hjDesenhar();hjAutoTentar()})
      .catch(function(e){corpo.innerHTML="";corpo.appendChild(h("div",{class:"rh-largo"},rkEstado("erro","Não consegui carregar agora.",h("div",{class:"rac-linha-flex"},rkBtn("sec","tentar de novo",{onclick:null}),e?h("span",{class:"rac-t-mono",text:NUCLEO.erroHumano(e)}):null))));
        var b=corpo.querySelector("button");if(b)b.onclick=function(){hjCarregar(forcar)};logErro("hoje",e)})}
  function renderHoje(){var root=$("#rachoje-view");
    if(HJ.editando&&isOwner()&&!HOJE.suspenso&&typeof AJ!=="undefined"&&AJ.crtTela&&HJ.corpo&&HJ.corpo.isConnected)return;   /* a atualização automática não apaga o que está sendo personalizado */
    HJ.editando=false;root.innerHTML="";
    if(!isOwner()){root.appendChild(h("div",{class:"panel"},h("p",{class:"empty",text:"O RAC Hoje é só da conta do dono."})));return}
    if(HOJE.suspenso){hojeOuvir();hjSessaoAviso(root);return}/* sessão mudou em outra aba: nada é lido nem mostrado */
    if(!HJ.ocupado){HJ.erro=null;HJ.aviso="";HJ.sel=null}
    /* uma resposta que chega depois do prazo é guardada pela camada de IA; aqui a tela só mostra */
    HOJE.aoChegar=function(f){if(!HJ.corpo||!HJ.x)return;if(f&&f.ok){HJ.sel=f.analise.chave;HJ.erro=null;HJ.aviso="A resposta de uma chamada anterior chegou depois do prazo e foi guardada. Nada foi cobrado de novo."}hjDesenhar()};
    /* outra aba deste aparelho mudou o que o RAC Hoje guarda (análise, chamada sem resultado): repinta só o histórico, as chamadas sem resultado e o aviso, sem chamar nada.
       O listener é um só (hojeOuvir, também usado pela sessão em outra aba). */
    hojeOuvir();
    HJ.corpo=h("div",{class:"rh"});HJ.cart={};HJ.retro=null;HJ.treino=undefined;HJ.extras={};root.appendChild(HJ.corpo);hjCarregar(false)}
  /* a vigilância da sessão começa quando o módulo carrega (antes de a tela abrir), para a memória do RAC Hoje não sobreviver a um logout em outra aba */
  hojeOuvir();
  /* voltar ao app (a 2ª janela do dia costuma começar com o app já aberto): só tenta a automática; não redesenha nada */
  if(typeof document!=="undefined"&&document.addEventListener&&!HJ.vis){HJ.vis=true;document.addEventListener("visibilitychange",function(){if(document.hidden||!HJ.x||!HJ.corpo)return;var de=document.documentElement;if(de&&de.getAttribute&&de.getAttribute("data-sec")==="rachoje"){hjArqLer();hjAutoTentar()}})}
