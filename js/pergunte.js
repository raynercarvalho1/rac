/* Dia a Dia RAC — Pergunte ao RAC (Lote 8 da auditoria, 20/12/2026; decisão do dono: teto de US$ 10 por mês, só o dono, sem cartão nem finanças).
   A pessoa escreve uma pergunta; o site procura nos provedores (e-mail, notas, compras, saúde, agenda, lembretes, família e casa, memórias, caixa de entrada) e manda à IA
   só a pergunta e até 60 fatos curtos (título, resumo, origem e data; NUCLEO.perFatos tira cartão, fatura e senha). UMA chamada por toque em "Perguntar" (ação rac.pergunta,
   Haiku, só REAL), nunca repetida sozinha. A IA nunca grava: a resposta só aparece na tela, com as fontes para abrir o original. Fica fora do RAC Hoje (decisão "Hoje sem perguntas à IA"). */
var PER={raiz:null,historico:[],ocupado:false,gasto:null,teto:10,disp:null,seq:0};
var PER_DOM=["inbox","fiscal","compras","mercado","saude","agenda","lembretes","registros","memorias","captura"];
var PER_EXEMPLOS=["Quanto gastei de café este ano?","Quando comprei café pela última vez?","Quais e-mails importantes chegaram esta semana?","Como foram meus treinos nos últimos dias?","O que tenho na agenda nos próximos dias?"];
function renderPergunte(){var root=$("#pergunte-view");if(!root)return;root.innerHTML="";PER.raiz=root;
  if(!isOwner()){root.appendChild(rkEstado("vazio","Pergunte ao RAC é só da conta do dono."));return}
  var campo=h("textarea",{id:"per-q",class:"rac-campo-entrada per-campo",rows:"3",maxlength:"500",placeholder:"Ex.: quando foi a última vez que comprei café?","aria-describedby":"per-q-aj",enterkeyhint:"send"});
  var btn=rkBtn("pri","Perguntar"),st=h("div",{class:"per-status",role:"status"}),saida=h("div",{class:"rac-pilha per-saida"}),orc=h("p",{class:"rac-t-legenda per-orc",text:"Lendo o uso do mês…"});
  var ex=h("div",{class:"per-exemplos",role:"group","aria-label":"Exemplos de pergunta"});
  PER_EXEMPLOS.forEach(function(t){var b=h("button",{type:"button",class:"rac-chip",text:t});b.onclick=function(){campo.value=t;campo.focus()};ex.appendChild(b)});
  btn.onclick=function(){perPerguntar(campo.value)};
  campo.addEventListener("keydown",function(e){if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();perPerguntar(campo.value)}});
  PER.campo=campo;PER.btn=btn;PER.st=st;PER.saida=saida;PER.orc=orc;
  root.appendChild(h("div",{class:"cx"},
    h("div",{class:"rh-hero wk-hero wk-hero--pag"},h("div",null,h("h2",{text:"Pergunte ao RAC"}),h("p",{class:"rh-hero-data",text:"A resposta vem dos seus registros e mostra de onde saiu."}),comoFunciona("Vale para e-mails, notas, compras, saúde, agenda, família e memórias. O RAC procura nos seus registros e a IA responde com o que encontrou; explicação que não vem deles (um exame, um remédio) aparece separada, como informação geral. Cartões e finanças ficam de fora."))),
    h("div",{class:"cx-corpo stack"},
      rkCard("Sua pergunta",h("div",{class:"rac-pilha"},
        h("label",{class:"rac-campo-rotulo","for":"per-q",text:"O que você quer saber?"}),campo,
        h("span",{class:"rac-campo-ajuda",id:"per-q-aj",text:"Enter envia; Shift+Enter quebra a linha. Cada pergunta é uma chamada paga à IA."}),
        ex,h("div",{class:"per-acoes"},btn,orc),st),{sub:"Uma chamada por toque. A IA só lê: nada é gravado nem alterado."}),
      saida)));
  perOrcamento();perHistorico();
  /* vindo da paleta (⌘K ou a lupa) com o texto já escolhido: pergunta uma vez; recarregar a página não repete (sessionStorage é lido e apagado) */
  var vindo=null;try{vindo=sessionStorage.getItem("rac-perguntar");sessionStorage.removeItem("rac-perguntar")}catch(e){}
  if(vindo){campo.value=vindo;perPerguntar(vindo)}else setTimeout(function(){try{campo.focus()}catch(e){}},60)}
/* o uso do mês deste módulo (ia_totais_mes.por_modulo.pergunta) contra o teto do módulo (limites_modulo_usd.pergunta) e o que resta no teto geral */
function perOrcamento(){
  return Promise.all([Promise.resolve().then(function(){return SB.rpc("ia_totais_mes")}).then(sbOk),Promise.resolve().then(function(){return SB.from("ia_config").select("*").maybeSingle()}).then(sbOk)]).then(function(r){
    var t=r[0]||{},cfg=r[1]||{},lim=cfg.limites_modulo_usd&&Number(cfg.limites_modulo_usd.pergunta),s=NUCLEO.iaResumo(t,cfg);
    PER.gasto=Number((t.por_modulo||{}).pergunta)||0;PER.teto=lim>0?lim:10;PER.disp=r[1]&&s&&isFinite(s.disponivel)?s.disponivel:null;perOrcPintar()},
    function(e){logErro("pergunte (uso do mês)",e);if(PER.orc)PER.orc.textContent="Não consegui ler o uso do mês agora; o limite continua valendo no servidor."})}
function perOrcPintar(){if(!PER.orc||PER.gasto==null)return;var resta=Math.max(0,PER.teto-PER.gasto);
  PER.orc.textContent="Este mês: "+perUsd(PER.gasto)+" de "+perUsd(PER.teto)+(PER.disp!=null&&PER.disp<resta?" · no limite geral da IA restam "+perUsd(Math.max(0,PER.disp)):"");
  var acabou=PER.gasto>=PER.teto||(PER.disp!=null&&PER.disp<=0);PER.btn.disabled=acabou||PER.ocupado;
  if(acabou&&PER.st&&!PER.ocupado){PER.st.innerHTML="";PER.st.appendChild(rkAlerta("aviso","Limite do mês atingido","As perguntas voltam quando o mês virar (ou se o limite for aumentado em Custos de IA). A Busca continua funcionando sem IA.",rkLink("sec","Abrir a Busca","#busca")))}}
/* os fatos: cada palavra da pergunta buscada sozinha (a busca exige todas as palavras), a frase inteira, os últimos 14 dias e os próximos 30 */
function perColetar(q){var termos=NUCLEO.perTermos(q),hoje=hojeISO(),falhas=0,nada={itens:[],eventos:[],falhas:[]};
  function seg(p){return Promise.resolve().then(function(){return p}).then(function(r){if(r&&r.falhas&&r.falhas.length)falhas+=r.falhas.length;return r||nada},function(e){falhas++;logErro("pergunte (busca)",e);return nada})}
  var buscas=[];if(termos.length>1)buscas.push(seg(provBuscar({texto:termos.join(" "),limite:8,filtros:{dominios:PER_DOM},tempo:6000})));
  termos.forEach(function(t){buscas.push(seg(provBuscar({texto:t,limite:6,filtros:{dominios:PER_DOM},tempo:6000})))});
  var janela=seg(provJanela({de:NUCLEO.somaDiasISO(hoje,-14),ate:hoje,limite:40,provedores:PER_DOM})),prox=seg(provProximos({ate:NUCLEO.somaDiasISO(hoje,30),limite:20,provedores:["agenda","lembretes"]}));
  /* perguntas de conta (quanto, total, média): o RAC soma e manda o resultado como fato, na frente dos outros */
  var ct=NUCLEO.perConta(q,hoje),contas=ct?perLerContas(ct).then(function(D){return NUCLEO.perContar(ct,D)}).catch(function(e){falhas++;logErro("pergunte (contas)",e);return []}):Promise.resolve([]);
  return Promise.all([contas,Promise.all(buscas.concat([janela,prox]))]).then(function(z){var r=z[1],grupos=[z[0]].concat(r.map(function(x){return x.itens||x.eventos||[]}));
    return {pacote:NUCLEO.perFatos(grupos,60),termos:termos,falhas:falhas}})}
/* só as linhas do período da pergunta e só as fontes que a conta usa; falha de leitura não vira conta com zero */
function perLerContas(c){var P=c.periodo,D={},ps=[];function pag(f){return Promise.resolve().then(function(){return RACdados.paginar(f)})}
  if(c.compras){ps.push(pag(function(f){return SB.from("compras").select("id,data,mercado,produto,descricao,categoria,quantidade,unidade,valor_total").gte("data",P.de).lte("data",P.ate).order("data").order("id").range(f,f+999)}).then(function(l){D.compras=l}));
    ps.push(pag(function(f){return SB.from("compras_online").select("id,data,loja,vendedor,total_pago,categoria,fora_das_contas,status,canal,natureza,historico,origem,impostos_info,compras_online_itens(descricao,total,desconto,categoria,natureza,total_linha,situacao)").gte("data",P.de).lte("data",P.ate).order("data").order("id").range(f,f+999)}).then(function(l){D.online=l}))}
  if(c.treino||c.sono||c.passos)ps.push(saudeColetarLeitura({desdeDias:P.de,desdeAtiv:P.de,semDias:!(c.sono||c.passos),semAtiv:!c.treino}).then(function(r){if(r.estado==="falha"||r.estado==="parcial")throw new Error("leitura da saúde: "+r.falhas.join("; "));D.dias=r.dias;D.ativs=r.ativs}));
  return Promise.all(ps).then(function(){return D})}
function perPerguntar(texto){if(PER.ocupado)return;var e=NUCLEO.perEntrada(texto,null);
  if(!e.ok){perStatus("aviso",e.msg);return}
  var q=String(texto).replace(/\s+/g," ").trim(),seq=++PER.seq;PER.ocupado=true;PER.btn.disabled=true;PER.btn.setAttribute("aria-busy","true");
  perStatus("carregando","Procurando nos seus registros…");
  perColetar(q).then(function(c){if(seq!==PER.seq)return;
    perStatus("carregando","Perguntando à IA ("+c.pacote.n+(c.pacote.n===1?" registro":" registros")+")…");
    var ent=NUCLEO.perEntrada(q,c.pacote),chave=iaNovaChave(),chamada;
    try{chamada=Promise.resolve(racIA("pergunta","rac.pergunta",{texto:ent.texto,imagens:[]},{data:hojeISO()},chave))}catch(x){chamada=Promise.reject(x)}
    return chamada.then(function(x){if(seq!==PER.seq)return;var res=x&&x.resultado;
      if(!(x&&x.ok&&x.modo==="REAL"&&res&&!res._demo&&typeof res.resposta==="string"))throw {ia:x};
      var item={q:q,resposta:res.resposta,geral:typeof res.geral==="string"?res.geral:"",fontes:(res.fontes||[]).map(function(id){return c.pacote.fatos[id]}).filter(Boolean),n:c.pacote.n,falhas:c.falhas,
        custo:x.consumo&&Number(x.consumo.estimado_rac_usd),pacote:c.pacote};
      PER.historico.unshift(item);PER.historico=PER.historico.slice(0,8);
      if(item.custo>0&&PER.gasto!=null){PER.gasto+=item.custo;if(PER.disp!=null)PER.disp-=item.custo}
      PER.campo.value="";perStatus(null);perHistorico()})}).catch(function(err){if(seq!==PER.seq)return;perStatus("erro",perErro(err))}).then(function(){
    if(seq!==PER.seq)return;PER.ocupado=false;PER.btn.removeAttribute("aria-busy");PER.btn.disabled=false;perOrcPintar()})}
function perErro(err){var x=err&&err.ia,c=x&&x.erro&&x.erro.codigo;
  if(c==="orcamento_esgotado")return "O limite do mês da IA foi atingido (Pergunte ao RAC tem até "+perUsd(PER.teto)+" por mês). Use a Busca até o mês virar.";
  if(c==="sem_real"||c==="modo_demo"||c==="acao_em_demo"||(x&&x.modo==="DEMO"))return "A IA desta pergunta só funciona no modo REAL, e ela ainda não está liberada em Custos de IA. Nada foi cobrado.";
  if(x)return (x.erro&&x.erro.mensagem)||x.mensagem||"A IA não respondeu. Nada foi gravado.";
  if(typeof semRede==="function"&&semRede(err))return "Sem conexão. Tente de novo quando a internet voltar.";
  logErro("pergunte",err);return "Não consegui perguntar agora ("+((err&&err.message)||err)+"). Se a chamada saiu, ela fica nos Custos de IA e não é repetida sozinha."}
function perStatus(tipo,texto){var st=PER.st;if(!st)return;st.innerHTML="";if(tipo)st.appendChild(rkEstado(tipo,texto))}
function perUsd(v){return "US$ "+Number(v||0).toFixed(2).replace(".",",")}
function perData(d){return d?d.slice(8,10)+"/"+d.slice(5,7)+"/"+d.slice(0,4):""}
function perHistorico(){var s=PER.saida;if(!s)return;s.innerHTML="";
  if(!PER.historico.length){s.appendChild(rkEstado("vazio","As respostas aparecem aqui, com os registros de onde vieram. Elas ficam só nesta tela e somem ao fechar o RAC."));return}
  PER.historico.forEach(function(it,i){
    var corpo=h("div",{class:"rac-pilha"},h("p",{class:"rac-t-texto per-resposta",text:it.resposta}),iaGeral(it));
    if(it.fontes.length){var ul=h("ul",{class:"per-fontes","aria-label":"Fontes da resposta"});
      it.fontes.forEach(function(f){var meta=[f.origem,perData(f.quando)].filter(Boolean).join(" · ");
        var tit=f.link?h("a",{href:f.link,target:/^https:/.test(f.link)?"_blank":null,rel:/^https:/.test(f.link)?"noopener":null,text:f.titulo}):h("span",{text:f.titulo});
        ul.appendChild(h("li",null,tit,h("span",{class:"rac-t-legenda",text:meta})))});
      corpo.appendChild(h("span",{class:"rac-t-rotulo",text:"De onde veio"}));corpo.appendChild(ul)}
    else corpo.appendChild(h("p",{class:"rac-t-legenda",text:"Sem fonte citada: a IA não achou isso nos registros enviados."}));
    if(it.falhas)corpo.appendChild(rkAlerta("aviso","Busca parcial",it.falhas+(it.falhas===1?" fonte não respondeu":" fontes não responderam")+"; a resposta pode estar incompleta."));
    var fatos=h("ol",{class:"per-fatos rac-t-legenda"});Object.keys(it.pacote.fatos).forEach(function(id){var f=it.pacote.fatos[id];fatos.appendChild(h("li",{text:[f.origem,perData(f.quando),f.titulo].filter(Boolean).join(" · ")}))});
    corpo.appendChild(rkRecolher("O que foi enviado à IA",h("span",{class:"rac-t-legenda",text:it.n+(it.n===1?" registro":" registros")}),it.n?fatos:h("p",{class:"rac-t-legenda",text:"Nenhum registro: só a pergunta."})));
    s.appendChild(rkCard(it.q,corpo,{classe:"per-item"+(i===0?" per-nova":""),origem:"Pergunte ao RAC · IA (Haiku)"+(it.custo>0?" · US$ "+it.custo.toFixed(4).replace(".",","):"")+" · nada foi gravado"}))})}
