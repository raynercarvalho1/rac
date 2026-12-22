/* Dia a Dia RAC — hub da Saúde (DS-4.3 · RAC Modern Workspace; docs/saude.md). Redesenho de 18/12/2026 (decisões do dono): 4 abas (Hoje, Sono e recuperação,
   Treinos e Evolução) e os Ajustes atrás da engrenagem (#saude/ajustes); cada informação aparece uma vez, sem cartões de alerta, e os textos fixos de explicação
   (origem, método) ficam atrás do ícone ⓘ de cada quadro. A página do treino (#saude/treino/ID, em js/saude.js) segue como sempre. Só a tela: a leitura é a da
   fonte única (js/fonte-saude.js), as regras são do núcleo (NUCLEO.sau*) e o desenho usa o kit (js/kit.js) e os gráficos (js/graficos.js; toda barra com racDica).
   A única IA é o resumo da semana a pedido; as gravações são as preferências do dono (pessoalGravar "saudePrefs"), o diário de humor e o resumo guardado.
   "Ocultar valores" é só máscara de apresentação. Só o dono abre a página. */
  var SH_ABAS=[["hoje","Hoje"],["sono","Sono e recuperação"],["treinos","Treinos"],["evolucao","Evolução"]];
  /* endereços antigos (7 abas até 18/12/2026) continuam abrindo a área que herdou o conteúdo; "ajustes" é a engrenagem, fora da fila de abas */
  var SH_ALIAS={geral:"hoje",recuperacao:"sono",atividades:"treinos",condicionamento:"evolucao",tendencias:"evolucao",inteligencia:"ajustes"};
  /* o que sobrevive a um novo desenho da página: a aba, o filtro, o período e a leitura; ultAuto evita pedir ao relógio de novo a cada troca de aba */
  var SH={aba:"hoje",lei:null,seq:0,per:"30",met:"sono",tipo:"",pAtiv:"90",mais:30,ultAuto:0,ex:"",lendoSeries:false,lendoIa:false,mapaModo:"linhas"};
  var SH_PER_ATIV={"30":30,"90":90,"180":180,"tudo":3650};
  function shPrefs(){return NUCLEO.sauPrefs(PESSOAL.saudePrefs)}
  /* máscara de apresentação: valores viram •••; as datas, nomes e rótulos continuam. Os dados originais e as contas não mudam. */
  function shV(t){return shPrefs().ocultar?"•••":t}
  function shDados(){return {dias:SAUDE.dias||(SH.lei&&SH.lei.dias)||[],ativs:SAUDE.ativs||(SH.lei&&SH.lei.ativs)||[]}}
  function shN(v,d){if(v==null)return "—";var f=Math.pow(10,d||0);return fmtN(Math.round(v*f)/f)}
  function shHm(h2){return h2==null?"—":hmDur(h2*3600)}
  function shData(iso){return iso?iso.slice(8,10)+"/"+iso.slice(5,7):"—"}
  function shDiaInfo(iso){var d=new Date(iso+"T12:00:00");return {cima:iso.slice(8),baixo:"DSTQQSS".charAt(d.getDay()),nome:d.toLocaleDateString("pt-BR",{weekday:"long",day:"2-digit",month:"2-digit"})}}
  /* ⓘ: o texto fixo de explicação (subtítulo e origem) fica recolhido, um toque mostra; o quadro mostra só o conteúdo */
  function shInfo(txt,rot){return h("details",{class:"sh-info"},h("summary",{"aria-label":"Sobre "+(rot||"este quadro"),title:"Sobre "+(rot||"este quadro"),text:"ⓘ"}),h("p",{class:"rac-t-sec",text:txt}))}
  function shCard(titulo,corpo,o){o=o||{};var t=[o.sub,o.origem].filter(Boolean).join(" "),i=t?shInfo(t,titulo):null;
    return rkCard(titulo,corpo,{classe:o.classe,variante:o.variante,acao:i&&o.acao?h("span",{class:"rac-linha-flex sh-cab-acao"},o.acao,i):(o.acao||i)})}
  /* a abertura, a leitura e o contexto de uma pintura: tudo calculado uma vez, pelo núcleo */
  function shContexto(){var D=shDados(),hoje=hojeISO(),pr=shPrefs(),por=NUCLEO.sauPor(D.dias);
    return {dias:D.dias,ativs:D.ativs,hoje:hoje,pr:pr,por:por,ind:NUCLEO.sauIndicadores(D.dias,hoje),sin:NUCLEO.sauSinais(D.dias,hoje,{sonoH:pr.sonoH})}}
  /* colunas dos últimos n dias de uma medida (valor fixo em cima, dia embaixo, toque mostra o cartão). base: as colunas começam perto do menor valor, senão ficariam todas iguais */
  function shColunas(C,get,fmt,n,base){var B=[],vals=[];
    for(var i=n-1;i>=0;i--){var iso=maisDias(C.hoje,-i),d=C.por[iso],v=d?get(d):null,m=shDiaInfo(iso);B.push({nome:m.nome,cima:m.cima,baixo:m.baixo});vals.push(v)}
    var b0=base||0,sh=vals.map(function(v){return v==null?0:Math.max(1,v-b0)});
    return rsColunas(B,sh,function(s){return shV(fmt(s+b0))},function(i){var v=vals[i];return [B[i].nome,v==null?"sem registro do relógio":(shPrefs().ocultar?"valor oculto":fmt(v))]})}
  function shResumoSerie(C,get,fmt,n){var l=NUCLEO.sauJanela(C.por,C.hoje,n,get),vs=NUCLEO.sauVals(l);if(!vs.length)return null;
    return [["Último",shV(fmt(l[l.length-1].v))],["Mediana "+n+" dias",shV(fmt(mediana0(vs)))],["Menor · maior",shV(fmt(Math.min.apply(null,vs))+" · "+fmt(Math.max.apply(null,vs)))],["Dias com dado",l.length+" de "+n]]}
  function mediana0(l){return NUCLEO.sauMedia(l)}
  function shCardSerie(titulo,sub,C,get,fmt,base,origem){var vs=NUCLEO.sauJanela(C.por,C.hoje,30,get);
    var corpo=h("div",{class:"rac-pilha",style:"gap:12px"});
    if(vs.length<2)corpo.appendChild(rkEstado("vazio","Poucos dados nos últimos 30 dias."));
    else{corpo.appendChild(h("div",{class:"rac-grafico"},shColunas(C,get,fmt,30,base)));var r=shResumoSerie(C,get,fmt,30);if(r)corpo.appendChild(rsKpis(kTodos(r,"grafico")))}
    return shCard(titulo,corpo,{sub:sub,origem:origem||"Últimos 30 dias; a mediana é a do próprio período."})}
  /* ---- Hoje ---- */
  function shKpiItem(rot,v,fmt,ind,pior,href,sufixo){var it=ind.itens[v],val=it&&it.v!=null?shV(fmt(it.v)+(sufixo||"")):"—",delta=it&&it.pct!=null&&it.v!=null?rkDelta(it.pct,pior):null,
      apoio=it&&it.v==null?"sem registro neste dia":it&&it.med!=null?"seu normal "+shV(fmt(it.med)+(sufixo||""))+" ("+it.n+" dias)":"sem base de 14 dias para comparar";
    return rkKpi({rotulo:rot,valor:val,delta:delta,apoio:apoio,href:href})}
  /* resumo da semana (Lote 6): o texto por regras é sempre mostrado (sem custo); o resumo com IA só sai do clique do dono, com confirmação, e só o botão "Guardar" o salva
     (PESSOAL.saudeResumos, por semana, só do dono). A IA recebe apenas agregados numéricos. */
  /* a linha de prontidão do resumo por regras não aparece aqui: a prontidão já é o primeiro indicador do Hoje (a IA continua recebendo os mesmos fatos) */
  function shResumoSemana(C){var r=NUCLEO.sauResumoSemana(C.dias,C.ativs,C.hoje),corpo=h("div",{class:"rac-pilha",style:"gap:10px"}),saved=(PESSOAL.saudeResumos||{})[r.ini],box=h("div",{class:"rac-pilha",style:"gap:8px"}),st=h("p",{class:"rac-t-sec",role:"status",style:"margin:0"});
    if(r.semDados)corpo.appendChild(rkEstado("vazio","Poucos dias com dado do relógio nesta semana ("+r.diasComDado+" de 7): sincronize o relógio para o resumo."));
    else if(C.pr.ocultar)corpo.appendChild(h("span",{class:"rac-t-sec",text:"Valores ocultos nos Ajustes."}));
    else corpo.appendChild(h("ul",{class:"wl"},r.linhas.filter(function(t){return !/^Prontidão/.test(t)}).map(function(t){return h("li",null,h("span",{class:"grow",text:t}))})));
    function mostra(x,guardado){box.innerHTML="";box.appendChild(h("p",{style:"margin:0",text:x.resumo}));
      if(x.destaques&&x.destaques.length)box.appendChild(h("ul",{class:"wl"},x.destaques.map(function(t){return h("li",null,h("span",{class:"grow",text:"✓ "+t}))})));
      if(x.atencao&&x.atencao.length)box.appendChild(h("ul",{class:"wl"},x.atencao.map(function(t){return h("li",null,h("span",{class:"grow",text:"⚠ "+t}))})));
      if(x.proximo)box.appendChild(h("p",{class:"rac-t-sec",style:"margin:0",text:"Próxima semana: "+x.proximo}));
      box.appendChild(h("span",{class:"rac-t-legenda",text:"Texto escrito pela IA (Claude Haiku) a partir de números agregados da sua semana; não é orientação médica. "+(guardado?"Guardado em "+dataBR(guardado)+".":"")}))}
    if(saved&&saved.res)mostra(saved.res,saved.quando);
    if(!r.semDados&&!C.pr.ocultar){var bg=rkBtn(saved?"sec":"pri",saved?"Gerar de novo com IA":"✨ Resumir com IA"),bs=rkBtn("pri","Guardar este resumo");bs.hidden=true;var ult=null;
      bg.onclick=function(){if(!window.confirm("Gerar o resumo desta semana com IA? É uma chamada paga ao Claude (Haiku, uns centavos), dentro do limite mensal que já existe. Vai só números agregados da semana, nada de local, nome ou foto."))return;
        bg.disabled=true;bs.hidden=true;st.textContent="Gerando o resumo…";
        saudeResumoIA(r).then(function(x){bg.disabled=false;if(!x.ok){st.textContent=x.msg;return}ult=x.res;st.textContent="Pronto"+(x.custo!=null?" (custo estimado US$ "+String(Math.round(x.custo*10000)/10000).replace(".",",")+")":"")+". Toque em Guardar para manter este resumo.";mostra(ult,null);bs.hidden=false})};
      bs.onclick=function(){if(!ult)return;var o=JSON.parse(JSON.stringify(PESSOAL.saudeResumos||{}));o[r.ini]={res:ult,quando:C.hoje};
        Object.keys(o).sort().slice(0,Math.max(0,Object.keys(o).length-8)).forEach(function(k){delete o[k]});   /* só as 8 últimas semanas */
        pessoalGravar("saudeResumos",o,function(m){if(m)st.textContent=m});st.textContent="✓ Resumo guardado.";bs.hidden=true;mostra(ult,C.hoje)};
      corpo.appendChild(h("div",{class:"rac-linha-flex"},bg,bs))}
    corpo.appendChild(st);corpo.appendChild(box);
    return shCard("Resumo da semana",corpo,{sub:"Os 7 últimos dias contra os 7 anteriores (caminhada não conta como treino).",origem:"Dados do relógio; IA só a pedido, pela função de IA do RAC (ação saude.resumo)."})}
  function shGeral(C,S){var L=[],I=C.ind;
    if(!I){L.push(h("div",{class:"rh-largo"},rkEstado("vazio","Ainda sem dados do relógio. Toque em “Atualizar agora”.")));return L}
    var pr=I.prontidao,k=h("section",{class:"sh-kpis","aria-label":"Indicadores principais"});
    k.appendChild(rkKpi({rotulo:"Prontidão"+(pr&&!I.hoje?" em "+dataBR(I.data):""),valor:pr?shV(String(pr.nota)):"—",apoio:pr?pr.rotulo:"dados insuficientes",href:"#saude/sono",destaque:true}));
    k.appendChild(shKpiItem("Sono","sono",shHm,I,"queda","#saude/sono"));k.appendChild(shKpiItem("Score do sono","nota",function(v){return Math.round(v)},I,"queda","#saude/sono"," /100"));k.appendChild(shKpiItem("VFC (noite)","vfc",function(v){return Math.round(v)},I,"queda","#saude/sono"," ms"));
    k.appendChild(shKpiItem("FC de repouso","fc",function(v){return Math.round(v)},I,"alta","#saude/sono"," bpm"));k.appendChild(shKpiItem("Body Battery","bb",function(v){return Math.round(v)},I,"queda","#saude/sono"));
    L.push(k);
    var iad=shIaDia(C,S);if(iad)L.push(h("div",{class:"rh-largo"},iad));   /* Lote 3: resumo da manhã com IA */
    L.push(h("div",{class:"rh-largo"},shResumoSemana(C)));
    L.push(h("div",{class:"rh-largo"},shMetas(C)));   /* Lote 9: metas de saúde e hábitos */
    /* último treino e a semana */
    var esq=h("div",{class:"rh-prio sh-col"}),dir=h("div",{class:"rh-lado sh-col"});L.push(esq,dir);
    var a=C.ativs[0];
    if(a){var T=ativTipo(a.tipo),d=a.dados,l=[distTxt(a),d.duracao?durTxt(d.duracao):"",ritmo(a),d.fc?"batimentos "+Math.round(d.fc):""].filter(Boolean).join(" · ");
      esq.appendChild(shCard("Último treino",rkLista([{titulo:T[1]+" "+(NUCLEO.sauNomeAtiv(d.nome)||T[0]),sub:dataBR(a.inicio.slice(0,10))+", "+a.inicio.slice(11,16)+(d.local&&!C.pr.esconderLocal&&(d.nome||"").indexOf(d.local)<0?" · "+d.local:"")+(l?" · "+shV(l):""),href:"#saude/treino/"+a.id,meta:d.efeitoAerobico?"efeito "+shV(fmtN(d.efeitoAerobico)):null}])))}
    else esq.appendChild(shCard("Último treino",rkEstado("vazio","Nenhum treino registrado.")));
    var sem=NUCLEO.pnSemana(C.hoje),dela=C.ativs.filter(function(x){return x.inicio.slice(0,10)>=sem}),ts=dela.filter(NUCLEO.sauContaTreino),cam=dela.length-ts.length,dsem={};ts.forEach(function(x){dsem[x.inicio.slice(0,10)]=1});
    var meta=C.pr.treinos,pct=Math.min(100,Math.round(ts.length/meta*100)),cw=h("div",{class:"rac-pilha",style:"gap:12px"});
    var kc=NUCLEO.sauKmCaminhada(C.ativs,sem);
    cw.appendChild(rsKpis(kTodos([["Treinos",shV(ts.length+" de "+meta)],["Dias ativos",shV(String(Object.keys(dsem).length))],["Caminhada",kc?shV(shN(kc.km,1)+" km"):"—"]],"#saude/treinos")));
    cw.appendChild(rkMedidor(pct,null,"Meta da semana",shV(ts.length+" de "+meta)));
    dir.appendChild(shCard("Esta semana",cw,{sub:"De segunda a hoje. Caminhada não conta para a meta de treinos"+(cam?" ("+cam+(cam===1?" caminhada":" caminhadas")+" esta semana)":"")+". A meta é sua e muda na engrenagem ⚙."}));
    /* Atividade da semana (composição RAC Tech, 05/12/2026): minutos de intensidade dos últimos 7 dias, na conta da Garmin (moderados + 2 × vigorosos, a mesma de NUCLEO.sauMinutosSemana) */
    var minDia=function(d){var m=d.minModerados,v=d.minVigorosos;return m==null&&v==null?null:(+m||0)+2*(+v||0)};
    if(NUCLEO.sauJanela(C.por,C.hoje,7,minDia).length)
      dir.appendChild(shCard("Atividade da semana",h("div",{class:"rac-grafico sh-ativsem"},shColunas(C,minDia,function(v){return Math.round(v)+" min"},7)),{sub:"Minutos de intensidade por dia: moderados + 2 × vigorosos, a conta do relógio."}));
    dir.appendChild(shDiario());
    var per=shPerguntas(C,S);if(per)L.push(h("div",{class:"rh-largo"},per));   /* Lote 3: perguntas livres */
    return L}
  /* Lote 9 (20/12/2026): metas de saúde e hábitos da semana, lado a lado, com a barra de progresso; as metas mudam nos Ajustes (⚙). Nenhuma meta de dinheiro. */
  function shMetas(C){var ms=NUCLEO.sauMetas(C.dias,C.ativs,C.hoje,C.pr),g=h("div",{class:"sh-metas"});
    ms.forEach(function(m){g.appendChild(h("div",{class:"sh-meta"+(m.ok?" sh-meta--ok":"")},
      h("div",{class:"sh-meta-cab"},h("span",{class:"rac-t-rot",text:m.rotulo}),m.ok?rkSelo("ok","na meta"):null),
      h("b",{class:"sh-meta-val",text:shV(m.texto)}),rkMedidor(m.pct,null,m.rotulo,shV(m.texto)),h("span",{class:"rac-t-legenda",text:shV(m.apoio)})))});
    var corpo=ms.length?g:rkEstado("vazio","Ainda não há dados do relógio suficientes para as metas.");
    return shCard("Metas da semana",corpo,{sub:"Sono e passos: média dos últimos 7 dias. Treinos e minutos: de segunda a hoje."+(C.pr.passos?"":" A meta de passos fica desligada até você definir uma nos Ajustes ⚙."),origem:"Calculado no seu aparelho a partir de garmin_dia e garmin_ativ; nada é gravado."})}
  /* ---- IA da Saúde (Lote 3, decisão do dono de 18/12/2026): resumo da manhã e análise de cada treino de força (automáticos, gravados pela rotina) e perguntas livres.
     A leitura e a pergunta moram em js/saude.js (saudeIaLer, saudePerguntar); aqui só a tela. Valores ocultos nos Ajustes escondem os cartões (o texto traz números). ---- */
  var SH_IA_LEGENDA="Escrito pela IA (Claude Haiku) a partir de números agregados do relógio; não é orientação médica.";
  function shIaEstado(S){
    if(SAUDE.ia===undefined){if(!SH.lendoIa){SH.lendoIa=true;saudeIaLer().then(function(o){SAUDE.ia=o},function(e){logErro("saúde (IA)",e);SAUDE.ia=null}).then(function(){SH.lendoIa=false;if(S.raiz.isConnected)shPintar(S)})}
      return rkEstado("carregando","Lendo as análises da IA…")}
    if(SAUDE.ia===null){var bt=rkBtn("sec","Tentar de novo");bt.onclick=function(){SAUDE.ia=undefined;shPintar(S)};return rkEstado("erro","Não consegui ler as análises da IA agora.",bt)}
    return null}
  function shIaDia(C,S){if(!isOwner()||C.pr.ocultar)return null;
    var e=shIaEstado(S),corpo=h("div",{class:"rac-pilha",style:"gap:8px"});
    if(e)corpo.appendChild(e);
    else{var ks=Object.keys(SAUDE.ia.dia).sort(),k=ks[ks.length-1],x=k?SAUDE.ia.dia[k]:null,r=(x&&x.resultado)||{};
      if(!x)corpo.appendChild(rkEstado("vazio","O resumo do dia sai a partir das 6h, quando o sono da noite chega do relógio."));
      else{if(k!==C.hoje)corpo.appendChild(h("p",{class:"rac-t-sec",style:"margin:0",text:"Resumo de "+dataBR(k)+". O de hoje sai quando o sono da noite chegar do relógio."}));
        corpo.appendChild(h("p",{class:"sh-ia-linha",style:"margin:0",text:r.linha||""}));
        if(r.resumo)corpo.appendChild(h("p",{style:"margin:0",text:r.resumo}));
        if(r.foco)corpo.appendChild(h("p",{class:"rac-t-sec",style:"margin:0",text:"Para hoje: "+r.foco}));
        corpo.appendChild(h("span",{class:"rac-t-legenda",text:SH_IA_LEGENDA}))}}
    return shCard("Resumo da manhã",corpo,{sub:"Todo dia, a partir das 6h, a IA lê a sua noite e o dia anterior e escreve um resumo curto; a primeira linha vai na notificação da manhã.",origem:"Automático, uma vez por dia, dentro do limite de US$ 5 por mês da IA da Saúde."})}
  function shPerguntas(C,S){if(!isOwner()||C.pr.ocultar)return null;
    var e=shIaEstado(S),corpo=h("div",{class:"rac-pilha",style:"gap:10px"}),info={sub:"Pergunte sobre o seu sono, a recuperação e os treinos. A IA responde só com os números do relógio: os últimos 7 dias, as médias de 30 e 90 dias, os treinos e, se já foram lidas, as séries de força.",origem:"Cada pergunta é uma chamada paga (frações de centavo), dentro do limite de US$ 5 por mês. Não é orientação médica. As 10 últimas ficam guardadas."};
    if(e){corpo.appendChild(e);return shCard("Pergunte à IA",corpo,info)}
    var ta=h("textarea",{class:"rac-campo-entrada sh-pergunta",rows:"3",maxlength:"500",placeholder:"Ex.: meu sono melhorou neste mês? Estou treinando o suficiente?","aria-label":"Sua pergunta sobre a saúde"}),
      bt=rkBtn("pri","Perguntar"),st=h("p",{class:"rac-t-sec",role:"status",style:"margin:0"}),lista=h("div",{class:"rac-pilha sh-perguntas",style:"gap:14px"});
    function pinta(){lista.innerHTML="";var P=SAUDE.ia.perguntas.slice(0,10);
      if(!P.length){lista.appendChild(rkEstado("vazio","Nenhuma pergunta ainda. As 10 últimas ficam guardadas aqui."));return}
      P.forEach(function(x){lista.appendChild(h("div",{class:"sh-pergunta-item"},h("p",{class:"sh-pergunta-q",style:"margin:0",text:x.pergunta}),
        h("p",{style:"margin:0",text:(x.resultado&&x.resultado.resposta)||""}),h("span",{class:"rac-t-legenda",text:dataBR(String(x.criado).slice(0,10))})))})}
    bt.onclick=function(){if(bt.disabled)return;bt.disabled=true;st.textContent="Pensando…";
      var fz=C.ativs.filter(function(a){return a.tipo==="strength_training"||a.tipo==="fitness_equipment"}),forca=SAUDE.series?NUCLEO.sauForca(fz,SAUDE.series):null;
      saudePerguntar(ta.value,NUCLEO.sauFatosPergunta(C.dias,C.ativs,forca,C.hoje),C.hoje).then(function(x){bt.disabled=false;
        if(!x.ok){st.textContent=x.msg;return}
        SAUDE.ia.perguntas.unshift(x.linha);SAUDE.ia.perguntas=SAUDE.ia.perguntas.slice(0,10);ta.value="";
        st.textContent=x.guardada?"Pronto. A resposta está no topo da lista.":"Pronto, mas não consegui guardar esta resposta (ela some ao sair da página).";pinta()})};
    pinta();corpo.appendChild(ta);corpo.appendChild(h("div",{class:"rac-linha-flex"},bt));corpo.appendChild(st);corpo.appendChild(lista);
    return shCard("Pergunte à IA",corpo,info)}
  /* diário de humor (só o dono): uma linha por dia; com algumas semanas dá para cruzar com sono, treino e estresse */
  function shDiario(){var hoje=hojeISO(),di=PESSOAL.diario||{},x=di[hoje]||{},sel=x.h||0,corpo=h("div",{class:"rac-pilha sh-diario",style:"gap:12px"});
    var esc=h("div",{class:"humor",role:"group","aria-label":"Humor de hoje"});
    HUMOR.forEach(function(e,i){var b=h("button",{type:"button","aria-pressed":String(sel===i+1),title:["Péssimo","Ruim","Normal","Bom","Ótimo"][i],text:e});b.onclick=function(){sel=i+1;[].forEach.call(esc.children,function(c,j){c.setAttribute("aria-pressed",String(j===i))})};esc.appendChild(b)});
    var t=h("input",{type:"text",class:"rac-campo-entrada",maxlength:"140",placeholder:"Uma linha sobre o dia (opcional)","aria-label":"Uma linha sobre o dia",value:x.t||""}),sv=rkBtn("pri",x.h?"Atualizar":"Salvar"),st=h("span",{class:"rac-t-sec",role:"status"});
    sv.onclick=function(){if(!sel){st.textContent="Escolha um rosto.";return}var n=Object.assign({},PESSOAL.diario||{});n[hoje]={h:sel,t:t.value.trim()||undefined};pessoalGravar("diario",n);st.textContent="✓ Anotado.";sv.textContent="Atualizar"};
    var fx=h("div",{class:"humorfx"});for(var i=13;i>=0;i--){var dt=maisDias(hoje,-i),y=di[dt];fx.appendChild(h("span",{title:dataBR(dt)+(y&&y.t?": "+y.t:""),class:y?null:"vazio",text:y?HUMOR[y.h-1]:"·"}))}
    [esc,h("div",{class:"rac-linha-flex"},t,sv),st,fx].forEach(function(n){corpo.appendChild(n)});
    return shCard("Como foi hoje?",corpo,{sub:"Diário de humor: uma linha por dia."})}
  /* o quadro leva ao cartão que detalha o número (o primeiro título que existir na tela) */
  function shAlvo(tits){return tits.map(function(t){return function(){return rkCardTit(t)}})}
  /* ---- Recuperação ---- */
  function shRecuperacao(C){var L=[],I=C.ind;
    if(!I){L.push(h("div",{class:"rh-largo"},rkEstado("vazio","Sem dados para a recuperação.")));return L}
    var pr=I.prontidao,esq=h("div",{class:"rh-largo sh-col"});L.push(esq);
    if(pr){var P=pr.partes,itens=[P.vfc?["Variabilidade cardíaca",P.vfc.v+" ms","normal "+Math.round(P.vfc.mediana)+" ms",P.vfc.nota]:null,P.fc?["Batimentos em repouso",P.fc.v+" bpm","normal "+Math.round(P.fc.mediana)+" bpm",P.fc.nota]:null,
        P.sono?["Sono",shHm(P.sono.v),"",P.sono.nota]:null,P.bb?["Body Battery",String(P.bb.v),"",P.bb.nota]:null].filter(Boolean),corpo=h("div",{class:"rac-pilha",style:"gap:12px"});
      var kpr;corpo.appendChild(kpr=rkKpi({alvo:function(){return kpr.nextSibling},rotulo:"Prontidão "+(I.hoje?"de hoje":"em "+dataBR(I.data)),valor:shV(String(pr.nota)),apoio:pr.rotulo,destaque:true}));
      corpo.appendChild(rkLista(itens.map(function(i){return {titulo:i[0],sub:i[2]?shV(i[2]):"",meta:shV(i[1]+" · nota "+i[3]),marca:i[3]>=70?"ok":i[3]>=45?"media":"alta"}})));
      var serie=C.dias.slice(-14).map(function(x){var q=NUCLEO.prontidao(C.dias,x.data);return [x.data,q&&q.nota]}),B=serie.map(function(x){var m=shDiaInfo(x[0]);return {nome:m.nome,cima:m.cima,baixo:m.baixo}});
      corpo.appendChild(h("span",{class:"rac-t-rotulo",text:"Prontidão dos últimos 14 dias"}));
      corpo.appendChild(h("div",{class:"rac-grafico"},rsColunas(B,serie.map(function(x){return x[1]||0}),function(v){return shV(String(v))},function(i){var q=serie[i][1];return [B[i].nome,q==null?"sem dados do relógio":shPrefs().ocultar?"valor oculto":"Prontidão "+q+" · "+(q>=70?"pronto para treinar forte":q>=45?"bom para treino moderado":"dia de recuperação")]})));
      esq.appendChild(shCard("Prontidão",corpo,{sub:"Nota do RAC, de 0 a 100: compara a sua variabilidade cardíaca, os batimentos em repouso, o sono e a Body Battery de hoje com o seu normal dos últimos 60 dias.",
        origem:"É um cálculo do RAC. Não é o Training Readiness (a “Prontidão para o treino”) da Garmin, que o RAC não coleta."}))}
    else esq.appendChild(shCard("Prontidão",rkEstado("vazio","Dados insuficientes para calcular a prontidão neste dia.")));
    var G=h("div",{class:"rh-dois"});L.push(G);
    var vv=I.itens.vfc,fx=C.dias.length?C.dias[C.dias.length-1].dados.vfc:null;
    G.appendChild(shCardSerie("VFC (variabilidade cardíaca)","Valor medido durante o sono, em ms. Mais alta que o seu normal costuma indicar corpo recuperado.",C,SAU_C.vfc,function(v){return Math.round(v)+" ms"},30,
      "Faixa pessoal: mediana ± desvio de 60 dias"+(vv.med!=null?" ("+(C.pr.ocultar?"•••":Math.round(vv.med)+" ms")+")":" (ainda sem base)")+(fx&&fx.faixaMin?"; faixa normal da Garmin "+(C.pr.ocultar?"•••":fx.faixaMin+"–"+fx.faixaMax+" ms"):"")+"."));
    G.appendChild(shCardSerie("Batimentos em repouso","Menor frequência do dia. Cinco ou mais acima do seu normal, por vários dias, merece atenção.",C,SAU_C.fc,function(v){return Math.round(v)+" bpm"},40));
    G.appendChild(shCardSerie("Body Battery","Estimativa da Garmin da energia do corpo (0 a 100); o RAC guarda o máximo do dia.",C,SAU_C.bb,function(v){return String(Math.round(v))},0));
    G.appendChild(shCardSerie("Estresse","Calculado pela variabilidade cardíaca ao longo do dia (0 a 100). É fisiológico, não emocional.",C,SAU_C.estresse,function(v){return String(Math.round(v))},0));
    L.push(h("div",{class:"rh-largo"},saudeGlossario()));return L}
  var SAU_C=NUCLEO.SAU_CAMPOS;
  /* ---- Sono ---- */
  var SH_FASES=[["profundo","Profundo","sh-f1"],["rem","REM","sh-f2"],["leve","Leve","sh-f3"],["acordado","Acordado","sh-f4"]];
  /* score do sono (nota de 0 a 100 do relógio): última noite com o rótulo, médias de 7 e 30 noites, melhor e pior das 14 últimas e os escores por fase (quando já buscados) */
  function shScoreSono(C){var S=NUCLEO.sauScoreSono(C.dias,C.hoje),oc=C.pr.ocultar;
    if(!S)return shCard("Score do sono",rkEstado("vazio","Sem score do sono: o relógio não mandou a nota das últimas noites."),{origem:"Nota do relógio Garmin."});
    var corpo=h("div",{class:"rac-pilha",style:"gap:12px"}),k=h("section",{class:"rh-kpis","aria-label":"Score do sono"});
    k.appendChild(rkKpi({alvo:shAlvo(["Estágios do sono","Score do sono: tendência"]),rotulo:"Última noite"+(S.hoje?"":" ("+dataBR(S.data).slice(0,5)+")"),valor:shV(String(S.nota)+" /100"),apoio:S.rotulo||"",destaque:true}));
    k.appendChild(rkKpi({alvo:shAlvo(["Score do sono: tendência"]),rotulo:"Média de 7 noites",valor:S.media7!=null?shV(String(S.media7)):"—",apoio:S.media7!=null?S.n7+" noites":"menos de 4 noites"}));
    k.appendChild(rkKpi({alvo:shAlvo(["Score do sono: tendência"]),rotulo:"Média de 30 noites",valor:S.media30!=null?shV(String(S.media30)):"—",apoio:S.media30!=null?S.n30+" noites":"menos de 10 noites"}));
    corpo.appendChild(k);
    if(!oc&&S.melhor&&S.pior&&S.melhor.data!==S.pior.data)corpo.appendChild(h("p",{class:"rac-t-sec",style:"margin:0",text:"Nas últimas 14 noites: melhor "+S.melhor.v+" ("+dataBR(S.melhor.data).slice(0,5)+") e pior "+S.pior.v+" ("+dataBR(S.pior.data).slice(0,5)+")."}));
    if(S.escores.length&&!oc)corpo.appendChild(h("div",{class:"rac-linha-flex",style:"flex-wrap:wrap;gap:6px"},S.escores.map(function(e){return rkSelo(/EXCELLENT|GOOD|OPTIMAL|NORMAL/.test(e.chave)?"ok":/FAIR|MODERATE|MILD|LOW/.test(e.chave)?"aviso":"erro",e.nome+": "+e.rotulo)})));
    else if(!S.escores.length)corpo.appendChild(h("span",{class:"rac-t-legenda",text:"Os escores por fase (duração, profundo, REM…) aparecem depois de “Completar” nos Dados extras do relógio (engrenagem ⚙)."}));
    corpo.appendChild(h("span",{class:"rac-t-legenda",text:"Nota de 0 a 100 calculada pelo relógio Garmin (duração, fases, agitação e estresse); estimativa, não exame."}));
    return shCard("Score do sono",corpo,{sub:"Excelente a partir de 90, bom de 80 a 89, regular de 60 a 79 e ruim abaixo de 60 (faixas da Garmin).",origem:"Nota do relógio Garmin; escores por fase nos dados extras."})}
  function shSono(C){var L=[],noites=NUCLEO.sauJanela(C.por,C.hoje,14,SAU_C.sono),I=C.ind;
    if(!noites.length&&!I){L.push(h("div",{class:"rh-largo"},rkEstado("vazio","Sem dados de sono.")));return L}
    var j7=NUCLEO.sauJanela(C.por,C.hoje,7,SAU_C.sono),m7=j7.length>=5?NUCLEO.sauMedia(NUCLEO.sauVals(j7)):null,meta=C.pr.sonoH,reg=NUCLEO.sauRegularidade(C.por,C.hoje,14),ult=noites[noites.length-1],uSono=ult?C.por[ult.data].sono:null;
    var k=h("section",{class:"rh-kpis","aria-label":"Indicadores do sono"});
    k.appendChild(rkKpi({alvo:shAlvo(["Estágios do sono","Duração do sono: tendência"]),rotulo:"Última noite",valor:ult?shV(shHm(ult.v)):"—",apoio:ult?(dataBR(ult.data).slice(0,5)+(uSono&&uSono.nota!=null?" · nota "+shV(String(uSono.nota)):"")):"sem registro"}));
    k.appendChild(rkKpi({alvo:shAlvo(["Meta pessoal de sono","Duração do sono: tendência"]),rotulo:"Média de 7 dias",valor:m7!=null?shV(shHm(m7)):"—",apoio:m7!=null?"meta "+meta+" h · "+j7.length+" noites":"menos de 5 noites com dado"}));
    k.appendChild(rkKpi({alvo:shAlvo(["Horários e regularidade"]),rotulo:"Dorme em média às",valor:reg.suficiente?shV(reg.dormirMedio):"—",apoio:reg.suficiente?"variação de "+shV(reg.dormirDpMin+" min")+" · "+reg.n+" noites":"menos de 8 noites com horário"}));
    k.appendChild(rkKpi({alvo:shAlvo(["Horários e regularidade"]),rotulo:"Acorda em média às",valor:reg.suficiente&&reg.acordarMedio?shV(reg.acordarMedio):"—",apoio:reg.acordarDpMin!=null?"variação de "+shV(reg.acordarDpMin+" min"):"horário só em parte das noites"}));
    L.push(k);
    L.push(h("div",{class:"rh-largo"},shScoreSono(C)));
    var esq=h("div",{class:"rh-prio sh-col"}),dir=h("div",{class:"rh-lado sh-col"});L.push(esq,dir);
    esq.appendChild(shCardSerie("Score do sono: tendência","Nota por noite nos últimos 30 dias.",C,SAU_C.nota,function(v){return String(Math.round(v))},0,"As colunas partem do zero."));
    esq.appendChild(shCardSerie("Duração do sono: tendência","Horas por noite nos últimos 30 dias.",C,SAU_C.sono,shHm,0,"As colunas partem do zero. A meta pessoal é de "+meta+" h."));
    /* estágios: estimativa do relógio (frequência cardíaca e movimento), nunca diagnóstico */
    var comE=noites.slice(-14).filter(function(n){var s=C.por[n.data].sono;return s&&(s.profundo||s.rem||s.leve)});
    var ce=h("div",{class:"rac-pilha",style:"gap:12px"});
    if(!comE.length)ce.appendChild(rkEstado("vazio","O relógio não enviou os estágios do sono nestas noites."));
    else{var mx=Math.max.apply(null,comE.map(function(n){var s=C.por[n.data].sono;return s.total+(s.acordado||0)}));
      ce.appendChild(h("div",{class:"sh-leg"},SH_FASES.map(function(f){return h("span",null,h("i",{class:f[2]}),f[1])})));
      ce.appendChild(h("div",{class:"sh-estagios"},comE.map(function(n){var s=C.por[n.data].sono,tot=s.total+(s.acordado||0);
        return racDica.ligar(h("div",{class:"sh-estrow",tabindex:"0"},h("span",{class:"sh-estd",text:shData(n.data)}),
          h("span",{class:"sh-estbar",style:"width:"+(tot/mx*100).toFixed(1)+"%"},SH_FASES.map(function(f){return s[f[0]]?h("i",{class:f[2],style:"flex:"+s[f[0]]}):null})),h("span",{class:"sh-estt",text:shV(shHm(s.total))})),
          function(){var m=shDiaInfo(n.data);return [m.nome,shPrefs().ocultar?"valor oculto":shHm(s.total)+" de sono"+(s.nota?" · nota "+s.nota:"")+" · "+SH_FASES.filter(function(f){return s[f[0]]}).map(function(f){return f[1].toLowerCase()+" "+shHm(s[f[0]]/3600)}).join(", ")]})})))}
    esq.appendChild(shCard("Estágios do sono",ce,{sub:"Profundo, REM, leve e acordado nas últimas noites.",origem:"Estimativa do relógio por frequência cardíaca e movimento: serve para ver tendência, não é exame de sono nem diagnóstico."}));
    /* horários e regularidade */
    var ch=h("div",{class:"rac-pilha",style:"gap:12px"}),hs=noites.slice(-7).map(function(n){var s=C.por[n.data].sono;return {titulo:dataBR(n.data).slice(0,5)+" · "+shDiaInfo(n.data).nome.split(",")[0],sub:s.inicio?"dormiu "+shV(s.inicio)+" · acordou "+shV(s.fim||"—"):"horário não informado",meta:shV(shHm(n.v)+(s.nota!=null?" · "+s.nota:""))}});
    ch.appendChild(hs.length?rkLista(hs):rkEstado("vazio","Sem horários."));
    ch.appendChild(h("span",{class:"rac-t-sec",text:reg.suficiente?"Regularidade em "+reg.n+" noites: dormir entre "+shV(reg.dormirMin+" e "+reg.dormirMax)+" (variação de "+shV(reg.dormirDpMin+" min")+").":"Regularidade: menos de 8 noites com horário, então ainda não é calculada."}));
    dir.appendChild(shCard("Horários e regularidade",ch,{origem:"O horário vem do relógio só como hora, sem a data; trabalho em turnos distorce."}));
    /* meta pessoal */
    var cm=h("div",{class:"rac-pilha",style:"gap:12px"});
    if(m7==null)cm.appendChild(rkEstado("vazio","Sem 5 noites com dado nos últimos 7 dias para comparar com a meta."));
    else{var def=j7.reduce(function(s,x){return s+Math.max(0,meta-x.v)},0);cm.appendChild(rkMedidor(Math.round(m7/meta*100),null,"Média de 7 dias frente à meta",shV(shHm(m7)+" de "+meta+" h")));
      cm.appendChild(h("span",{class:"rac-t-sec",text:"Déficit de sono nas "+j7.length+" noites com dado: "+shV(shHm(def))+" (soma do que ficou abaixo da meta; noites acima não compensam)."}))}
    dir.appendChild(shCard("Meta pessoal de sono",cm,{sub:"A meta é "+meta+" h e muda na engrenagem ⚙."}));
    var a5=NUCLEO.sauSonoVfc(C.dias,C.hoje),c5=h("div",{class:"rac-pilha",style:"gap:12px"});
    c5.appendChild(a5.mostrar?h("p",{style:"margin:0",text:C.pr.ocultar?"Associação entre sono e VFC (detalhes ocultos).":"Associação entre sono e VFC: nas "+a5.n+" noites com os dois dados das últimas 8 semanas, a VFC "+(a5.r>0?"acompanha":"anda no sentido oposto d")+(a5.r>0?" a duração do sono":"a duração do sono")+" (correlação "+String(a5.r).replace(".",",")+"). É uma associação, não prova que um causa o outro."}):
      rkEstado("neutro","Sem associação para mostrar: "+a5.motivo+". Janela: "+a5.janela+"; "+a5.n+" pares válidos."));
    dir.appendChild(shCard("Sono × VFC",c5,{origem:"Só aparece com pelo menos 8 pares e correlação de 0,4 ou mais (em módulo)."}));
    return L}
  /* ---- Atividades ---- */
  function shLinhaAtiv(a,esc){var d=a.dados,T=ativTipo(a.tipo),l=[distTxt(a),d.duracao?durTxt(d.duracao):"",ritmo(a),d.fc?"batimentos "+Math.round(d.fc)+(d.fcMax?" (máx. "+Math.round(d.fcMax)+")":""):"",d.carga?"carga "+Math.round(d.carga):"",d.series?d.series+" séries":""].filter(Boolean).join(" · ");
    return {titulo:T[1]+" "+(NUCLEO.sauNomeAtiv(d.nome)||T[0])+(d.recorde?" 🏅":""),sub:new Date(a.inicio).toLocaleDateString("pt-BR",{weekday:"short",day:"2-digit",month:"2-digit",year:"2-digit"})+", "+a.inicio.slice(11,16)+(d.local&&!esc&&(d.nome||"").indexOf(d.local)<0?" · "+d.local:"")+(l?" · "+shV(l):""),
      meta:d.efeitoAerobico?"efeito "+shV(fmtN(d.efeitoAerobico)):null,href:"#saude/treino/"+a.id}}
  /* várias caminhadas no mesmo dia viram uma linha só (NUCLEO.sauAgruparCaminhadas); o toque abre a mais longa */
  function shLinhaCam(g){var T=ativTipo("walking"),maior=g.itens.slice().sort(function(a,b){return (b.dados.distancia||0)-(a.dados.distancia||0)})[0];
    return {titulo:T[1]+" "+g.n+" caminhadas",sub:new Date(g.data+"T12:00:00").toLocaleDateString("pt-BR",{weekday:"short",day:"2-digit",month:"2-digit",year:"2-digit"})+" · "+g.itens.map(function(a){return a.inicio.slice(11,16)}).reverse().join(", ")+" · "+shV(shN(g.distanciaKm,1)+" km · "+durTxt(g.duracaoSeg)),href:"#saude/treino/"+maior.id}}
  function shChips(opcs,atual,aoMudar,rotulo){var cx=h("div",{class:"ag-chips",role:"group","aria-label":rotulo});
    opcs.forEach(function(o){var b=h("button",{type:"button",class:"rac-chip","aria-pressed":String(atual===o[0]),text:o[1]});b.onclick=function(){aoMudar(o[0])};cx.appendChild(b)});return cx}
  function shAtividades(C,S){var L=[],todas=C.ativs;
    if(!todas.length){L.push(h("div",{class:"rh-largo"},rkEstado("vazio","Nenhum treino registrado ainda.")));return L}
    var usados=[];todas.forEach(function(a){if(usados.indexOf(a.tipo)<0)usados.push(a.tipo)});if(usados.indexOf(SH.tipo)<0)SH.tipo="";
    var dias=SH_PER_ATIV[SH.pAtiv]||90,ini=maisDias(C.hoje,-dias+1),mar=NUCLEO.SAU_MARCO.data;if(ini<mar)ini=mar;
    var fil=todas.filter(function(a){return (!SH.tipo||a.tipo===SH.tipo)&&a.inicio.slice(0,10)>=ini});
    var nos=h("div",{class:"rh-largo rac-pilha",style:"gap:12px"});
    nos.appendChild(shChips([["","Todos"]].concat(usados.map(function(t){return [t,ativTipo(t)[1]+" "+ativTipo(t)[0]]})),SH.tipo,function(t){SH.tipo=t;SH.mais=30;shPintar(S)},"Modalidade"));
    nos.appendChild(shChips([["30","30 dias"],["90","3 meses"],["180","6 meses"],["tudo","Tudo"]],SH.pAtiv,function(p){SH.pAtiv=p;SH.mais=30;shPintar(S)},"Período"));
    L.push(nos);
    var mg=shMapaGeral(fil,C);if(mg)L.push(h("div",{class:"rh-largo"},mg));
    var lu=shLugares(fil,C);if(lu)L.push(h("div",{class:"rh-largo"},lu));
    var cons=NUCLEO.pnConsistencia(fil.map(function(a){return a.inicio}),ini,C.hoje),r=NUCLEO.sauResumoAtiv(fil);
    var k=h("section",{class:"rh-kpis","aria-label":"Indicadores das atividades"});
    k.appendChild(rkKpi({alvo:shAlvo(["Histórico de atividades"]),rotulo:"Atividades",valor:shV(String(r.n)),apoio:cons.diasAtivos+" dias ativos no período"}));
    /* "Por semana" é a conta da meta de treinos: sem caminhada. Com o filtro em caminhada não há o que contar (ela não conta para a meta) */
    var fm=fil.filter(NUCLEO.sauContaTreino),cm=NUCLEO.pnConsistencia(fm.map(function(a){return a.inicio}),ini,C.hoje),soCam=fil.length>0&&!fm.length;
    k.appendChild(rkKpi({alvo:shAlvo(["Carga semanal","Histórico de atividades"]),rotulo:"Por semana",valor:soCam?"—":shV(shN(cm.porSemana,1)),apoio:soCam?"caminhada não conta para a meta de treinos":"meta pessoal "+C.pr.treinos+(C.pr.treinos===1?" treino":" treinos")+" por semana (sem caminhada)"}));
    k.appendChild(rkKpi({alvo:shAlvo(["Carga semanal","Histórico de atividades"]),rotulo:"Semanas ativas",valor:shV(cons.semanasAtivas+" de "+cons.semanas),apoio:"sequência atual: "+cons.sequenciaAtual+(cons.sequenciaAtual===1?" semana":" semanas")+" · recorde "+cons.maiorSequencia}));
    k.appendChild(rkKpi({alvo:shAlvo(["Histórico de atividades"]),rotulo:"Tempo e distância",valor:shV(durTxt(r.duracaoSeg)),apoio:shV(shN(r.distanciaKm,0)+" km")+(r.fcMedia?" · FC média "+shV(String(Math.round(r.fcMedia))):"")}));
    L.push(k);
    var fz=shForca(C,S);if(fz)L.push(h("div",{class:"rh-largo"},fz));
    var esq=h("div",{class:"rh-prio sh-col"}),dir=h("div",{class:"rh-lado sh-col"});L.push(esq,dir);
    /* a lista, com todos os tipos (inclusive os que o quadro antigo escondia) */
    var cl=h("div",{class:"rac-pilha",style:"gap:12px"});
    if(!fil.length)cl.appendChild(rkEstado("vazio","Nenhuma atividade nesta modalidade e período.",(SH.tipo||SH.pAtiv!=="tudo")?(function(){var b=rkBtn("sec","Mostrar tudo");b.onclick=function(){SH.tipo="";SH.pAtiv="tudo";shPintar(S)};return b})():null));
    else{var grp=NUCLEO.sauAgruparCaminhadas(fil);cl.appendChild(rkLista(grp.slice(0,SH.mais).map(function(x){return x.cam?shLinhaCam(x.cam):shLinhaAtiv(x.a,C.pr.esconderLocal)}),true));
      if(grp.length>SH.mais){var mais=rkBtn("sec","Ver mais ("+(grp.length-SH.mais)+")");mais.onclick=function(){SH.mais+=50;shPintar(S)};cl.appendChild(mais)}}
    esq.appendChild(shCard("Histórico de atividades",cl,{sub:fil.length+(fil.length===1?" atividade":" atividades")+" desde "+dataBR(ini)+". Caminhadas do mesmo dia ficam juntas numa linha. Toque numa para ver o treino completo."}));
    /* S6: carga semanal, na escala da Garmin (sem misturar com minutos) */
    var sems=NUCLEO.sauCargaSemanal(todas,C.hoje,8),v=NUCLEO.sauCargaVariacao(sems),cc=h("div",{class:"rac-pilha",style:"gap:12px"}),B=sems.map(function(w){return {nome:"semana de "+dataBR(w.sem),cima:w.sem.slice(8),baixo:"seg"}});
    if(!sems.some(function(w){return w.carga>0}))cc.appendChild(rkEstado("vazio","Nenhum treino com carga de exercício registrada nas últimas 8 semanas."));
    else{cc.appendChild(h("div",{class:"rac-grafico"},rsColunas(B,sems.map(function(w){return w.carga}),function(x){return shV(String(Math.round(x)))},function(i){var w=sems[i],q=v.semanas[i];return [B[i].nome+(q.parcial?" (em andamento)":""),shPrefs().ocultar?"valor oculto":"carga "+w.carga+" · "+w.treinos+(w.treinos===1?" treino":" treinos")+(q.media4!=null?" · média das 4 anteriores "+Math.round(q.media4):"")+(w.semCarga?" · "+w.semCarga+" sem carga":"")]})));
      var FR={alta_persistente:["aviso","Carga acima do habitual nas duas últimas semanas completas (1,3× a média das 4 anteriores ou mais)."],queda_persistente:["info","Carga abaixo do habitual nas duas últimas semanas completas (0,7× a média das 4 anteriores ou menos)."],
        pico_isolado:["neutro","Houve uma semana bem acima da média, mas isolada: um pico não é tendência."],estavel:["ok","Carga dentro do habitual."],insuficiente:["neutro","Sem base para comparar: é preciso 4 semanas de referência com pelo menos 3 treinos com carga."]};
      cc.appendChild(h("p",{class:"rac-t-sec",style:"margin:0",text:FR[v.estado][1]}));
      var sc=sems.reduce(function(s,w){return s+w.semCarga},0);if(sc)cc.appendChild(h("span",{class:"rac-t-sec",text:sc+(sc===1?" treino sem carga registrada não entra":" treinos sem carga registrada não entram")+" (a carga da Garmin não é substituída por minutos)."}))}
    dir.appendChild(shCard("Carga semanal",cc,{sub:"Soma da carga de exercício da Garmin, de segunda a domingo, comparada com a média das 4 semanas anteriores.",origem:"A semana em andamento aparece, mas não decide a leitura. A carga é uma estimativa da Garmin."}));
    /* S9: musculação */
    var mu=NUCLEO.sauMusculacao(todas,C.hoje,Math.min(dias,365)),cmu=h("div",{class:"rac-pilha",style:"gap:12px"});
    if(!mu.sessoes)cmu.appendChild(rkEstado("vazio","Nenhuma sessão de musculação no período."));
    else{cmu.appendChild(rsKpis(kTodos([["Sessões",shV(String(mu.sessoes))],["Mediana do intervalo",mu.mediana!=null?shV(mu.mediana+(mu.mediana===1?" dia":" dias")):"—"],["Maior intervalo",mu.maior!=null?shV(mu.maior+(mu.maior===1?" dia":" dias")):"—"],["Em dias seguidos",mu.intervalos.length?shV(String(mu.consecutivos)):"—"],
        ["Séries (total)",mu.comSeries?shV(String(mu.series)):"—"],["Repetições (total)",mu.comRepeticoes?shV(String(mu.repeticoes)):"—"]],"Histórico de atividades")));
      cmu.appendChild(h("span",{class:"rac-t-sec",text:(mu.dias<2?"Com uma sessão só não há intervalo. ":"")+"Séries e repetições somam só as sessões em que o relógio registrou ("+mu.comSeries+" de "+mu.sessoes+"). Exercícios e pesos estão em “Exercícios de força”."}))}
    dir.appendChild(shCard("Musculação",cmu,{sub:"Intervalo entre sessões, em dias."}));
    var rs=NUCLEO.sauResumoAtiv(fil);
    if(rs.n)dir.appendChild(shCard("Esforço no período",rsKpis(kTodos([["Efeito aeróbico (média)",rs.efeitoAerobico!=null?shV(shN(rs.efeitoAerobico,1)):"—"],["Efeito anaeróbico (média)",rs.efeitoAnaerobico!=null?shV(shN(rs.efeitoAnaerobico,1)):"—"],["FC média",rs.fcMedia!=null?shV(String(Math.round(rs.fcMedia))):"—"]],"Histórico de atividades")),
      {sub:"Efeito de 0 a 5: de 2 a 3 mantém o condicionamento, de 3 a 4 melhora, acima de 4 é muito puxado.",origem:"Médias só das "+rs.comEfeito+" atividades que têm o dado."}));
    return L}
  /* ---- Condicionamento ---- */
  function shCondicionamento(C){var L=[],v=NUCLEO.sauVo2(C.ativs,C.hoje),G=h("div",{class:"rh-dois"}),dir=G;L.push(G);
    var cv=h("div",{class:"rac-pilha",style:"gap:12px"});
    if(!v.n)cv.appendChild(rkEstado("vazio","Nenhuma atividade registrou VO₂ máx. A Garmin só informa esse valor em certos treinos (em geral corrida e bike ao ar livre); o RAC não estima o que não existe."));
    else{var TD={subindo:["ok","Subindo: a mediana de 4 semanas subiu 1 ponto ou mais nas duas comparações seguidas."],caindo:["aviso","Caindo: a mediana de 4 semanas caiu 1 ponto ou mais nas duas comparações seguidas."],estavel:["ok","Estável: sem mudança persistente de 1 ponto ou mais."],insuficiente:["vazio","Ainda sem amostra para dizer a tendência (precisa de pelo menos 2 valores em cada janela de 4 semanas)."]};
      cv.appendChild(rsKpis(kTodos([["Mediana das últimas 4 semanas",v.atual!=null?shV(shN(v.atual,1)):"—"],["Último valor",shV(shN(v.ultimo.v,1))+" ("+shData(v.ultimo.data)+")"],["Há 3 meses",v.v3?shV(shN(v.v3.de,1)+" → "+shN(v.v3.para,1)):"sem amostra"],["Há 6 meses",v.v6?shV(shN(v.v6.de,1)+" → "+shN(v.v6.para,1)):"sem amostra"]],"grafico")));
      cv.appendChild(rkEstado(TD[v.tendencia][0],TD[v.tendencia][1]));
      if(v.movel.length>=2){var B=v.movel.map(function(m){return {nome:"4 semanas até "+dataBR(m.fim),cima:m.fim.slice(8),baixo:MES3[+m.fim.slice(5,7)-1]}}),mn=Math.min.apply(null,v.movel.map(function(m){return m.med}))-2;
        cv.appendChild(h("div",{class:"rac-grafico"},rsColunas(B,v.movel.map(function(m){return Math.max(1,m.med-mn)}),function(s){return shV(shN(s+mn,1))},function(i){return [B[i].nome,shPrefs().ocultar?"valor oculto":"mediana "+shN(v.movel[i].med,1)+" · "+v.movel[i].n+" valores"]})))}}
    if(v.n)G.appendChild(shCard("VO₂ máx",cv,{sub:"Mediana móvel de 4 semanas, só com valores presentes nas atividades.",origem:"O valor muda pouco e depende do tipo de treino; períodos de 3 e 6 meses só aparecem com amostra nas duas pontas."}));
    /* minutos de intensidade por semana */
    var ms=NUCLEO.sauMinutosSemana(C.dias,C.hoje,12),cm=h("div",{class:"rac-pilha",style:"gap:12px"}),B2=ms.map(function(w){return {nome:"semana de "+dataBR(w.sem),cima:w.sem.slice(8),baixo:"seg"}});
    if(!ms.some(function(w){return w.min!=null}))cm.appendChild(rkEstado("vazio","O relógio não registrou minutos de intensidade nestas semanas."));
    else{cm.appendChild(h("div",{class:"rac-grafico"},rsColunas(B2,ms.map(function(w){return w.min||0}),function(x){return shV(String(Math.round(x)))},function(i){var w=ms[i];return [B2[i].nome+(w.parcial?" (em andamento)":""),w.min==null?"sem registro":shPrefs().ocultar?"valor oculto":w.min+" min de "+w.meta+" · "+w.dias+(w.dias===1?" dia":" dias")+" medidos"]})));
      var at=ms[ms.length-1],ant=ms[ms.length-2];cm.appendChild(rkMedidor(Math.min(100,Math.round((at.min||0)/at.meta*100)),null,"Semana atual frente à meta de "+at.meta+" min",shV((at.min||0)+" de "+at.meta+" min (em andamento)")));
      cm.appendChild(h("span",{class:"rac-t-sec",text:"Semana anterior: "+(ant&&ant.min!=null?shV(ant.min+" min")+(ant.min>=ant.meta?" (meta atingida)":" (abaixo da meta)"):"sem registro")+". Conta da Garmin: minutos moderados + 2 × minutos vigorosos."}))}
    dir.appendChild(shCard("Minutos de intensidade",cm,{sub:"Meta semanal de 150 minutos.",origem:"Vêm do resumo diário; semanas com dias sem medida podem ficar abaixo do real."}));
    /* eficiência aeróbica */
    var ef=NUCLEO.sauEficiencia(C.ativs,C.hoje).filter(function(e){return e.comparavel}),ce=h("div",{class:"rac-pilha",style:"gap:12px"}),NT={running:"Corrida",treadmill_running:"Esteira",walking:"Caminhada"};
    ef.forEach(function(e){if(e.comparavel){var dif=(e.atual-e.anterior)/e.anterior*100;ce.appendChild(rkLista([{titulo:NT[e.tipo],sub:"mediana das últimas 4 semanas × 4 anteriores, em metros por batimento",
        meta:shV(shN(e.atual,2)+" × "+shN(e.anterior,2)+" ("+(dif>0?"+":"−")+Math.abs(Math.round(dif))+"%)")}]));ce.appendChild(h("span",{class:"rac-t-sec",text:"Diferença observada em "+e.nAtual+" e "+e.nAnterior+" atividades de esforço e terreno parecidos (FC perto de "+shV(String(Math.round(e.fcRef)))+" bpm). Calor, vento e sono não são guardados: o RAC não afirma melhora."}))}
      else ce.appendChild(rkEstado("vazio",NT[e.tipo]+": comparação inadequada ("+e.motivo+"). "+e.comparaveis+" de "+e.elegiveis+" atividades elegíveis têm esforço parecido."))});
    if(ef.length)dir.appendChild(shCard("Eficiência aeróbica",ce,{sub:"Metros por batimento em atividades do mesmo tipo, de terreno quase plano e esforço parecido.",origem:"Maior costuma ser melhor, desde que as condições sejam as mesmas."}));
    var fit=(C.dias.slice().reverse().filter(function(q){return q.dados.idadeFitness})[0]);
    if(fit)dir.appendChild(shCard("Idade do condicionamento",fit?rsKpis(kTodos([["Valor atual",shV(shN(fit.dados.idadeFitness.fitness,1)+" anos")],["Idade real",shV(String(fit.dados.idadeFitness.real))],["Possível",shV(shN(fit.dados.idadeFitness.possivel,1)+" anos")]],"VO₂ máx")):rkEstado("vazio","Sem valor registrado."),
      {sub:fit?"Valor atual, de "+dataBR(fit.data)+".":"",origem:"O relógio só guarda o valor mais recente: não há histórico nem tendência."}));
    return L}
  /* ---- Tendências ---- */
  function shTendencias(C,S){var L=[],M=SAUDE_MET.filter(function(m){return m[0]===SH.met})[0]||SAUDE_MET[0],di=PESSOAL.diario||{};
    var dh=C.dias.map(function(d){var x=di[d.data];return {data:d.data,dados:Object.assign({},d.dados,{humor:x?x.h:undefined})}});   /* cópia: o humor entra só nesta tela e os dados originais não mudam */
    var ct=h("div",{class:"rac-pilha",style:"gap:12px"});
    ct.appendChild(shChips(SAUDE_MET.map(function(m){return [m[0],m[1]]}),M[0],function(k){SH.met=k;shPintar(S)},"Métrica"));
    ct.appendChild(shChips([["30","30 dias"],["90","3 meses"],["365","1 ano"]],SH.per,function(p){SH.per=p;shPintar(S)},"Período"));
    var g=NUCLEO.sauAgrupar(dh,M[2],SH.per,C.hoje);
    if(g.length<2)ct.appendChild(rkEstado("vazio","Poucos dados nesse período."));
    else{g.forEach(function(x){var dt=new Date((SH.per==="365"?x.k+"-01":x.k)+"T12:00:00");
        if(SH.per==="30"){x.cima=x.k.slice(8);x.baixo="DSTQQSS".charAt(dt.getDay());x.det=dt.toLocaleDateString("pt-BR",{weekday:"short",day:"2-digit",month:"2-digit",year:"numeric"})}
        else if(SH.per==="90"){x.cima=x.k.slice(8);x.baixo=MES3[+x.k.slice(5,7)-1];x.det="semana de "+dataBR(x.k)+" · média de "+x.vs.length+(x.vs.length===1?" dia":" dias")}
        else{x.cima=MES3[+x.k.slice(5,7)-1];x.baixo=x.k.slice(2,4);x.det=x.cima+"/"+x.baixo+" · média de "+x.vs.length+(x.vs.length===1?" dia":" dias")}});
      var vs=g.map(function(x){return x.v}),media=NUCLEO.sauMedia(vs),mx=Math.max.apply(null,vs),mn=Math.min.apply(null,vs),ult=g[g.length-1].v,dif=ult-media,bom=M[5]?dif>=0:dif<=0,base=M[0]==="passos"||M[0]==="sono"?0:Math.max(0,Math.floor(mn*0.85));
      ct.appendChild(rsKpis(kTodos([["Média do período",shV(M[3](media))],["Melhor",shV(M[3](M[5]?mx:mn))],["Pior",shV(M[3](M[5]?mn:mx))],["Último × média",shV((dif>0?"+":"−")+M[3](Math.abs(dif)))+(Math.abs(dif)<media*0.03?"":bom?" ✓":" ⚠")]],"grafico")));
      ct.appendChild(h("div",{class:"rac-grafico"},rsColunas(g.map(function(x){return {nome:x.det,cima:x.cima,baixo:x.baixo}}),vs.map(function(v){return Math.max(1,v-base)}),function(s){return shV(M[0]==="sono"?shHm(s+base).replace(/^(\d+)h(\d+)$/,"$1:$2"):M[0]==="passos"?(s+base>=1000?fmtN(Math.round((s+base)/100)/10)+"k":String(Math.round(s+base))):String(Math.round(s+base)))},function(i){return [g[i].det,shPrefs().ocultar?"valor oculto":M[1]+": "+M[3](vs[i])]})));
      if(base)ct.appendChild(h("span",{class:"rac-t-legenda",text:"As colunas começam perto do menor valor para destacar a variação."}))}
    L.push(h("div",{class:"rh-largo"},shCard("Tendência: "+M[1],ct,{sub:"30 dias = um valor por dia; 3 meses = média por semana; 1 ano = média por mês."})));
    /* S11: últimas 4 semanas × 4 anteriores, separando tendência de oscilação */
    var mu=NUCLEO.sauMudancas(C.dias,C.hoje),SE={tendencia:["aviso","tendência"],oscilacao:["neutro","oscilação"],estavel:["ok","estável"],sem:["neutro","sem amostra"]};
    L.push(h("div",{class:"rh-largo"},shCard("Últimas 4 semanas × 4 anteriores",rkLista(mu.map(function(m){var f=function(v){return shN(v,m.dec)+" "+m.un};
        return {titulo:m.nome,sub:m.estado==="sem"?m.motivo:"mediana "+shV(f(m.atual))+" × "+shV(f(m.anterior))+" ("+shV((m.dif>0?"+":"−")+shN(Math.abs(m.dif),m.dec))+") · "+m.nAtual+" e "+m.nAnterior+" dias com dado"+
          (m.estado==="tendencia"?" · repetiu na janela deslocada 2 semanas ("+(m.melhor?"a favor":"contra")+")":m.estado==="oscilacao"?" · não se repetiu na janela deslocada: oscilação":""),meta:rkSelo(SE[m.estado][0],SE[m.estado][1])}})),
      {sub:"Mediana de 4 semanas contra as 4 anteriores, com limiar próprio de cada medida. Só vira tendência se a mesma direção se repetir numa segunda janela, deslocada 2 semanas; senão é oscilação normal.",origem:"Precisa de 20 dias com a medida em cada janela. Sazonalidade, férias e doença também mudam estes números."})));
    return L}
  /* ---- Evolução: tendências e condicionamento numa aba só ---- */
  function shEvolucao(C,S){return shTendencias(C,S).concat([h("div",{class:"rh-largo"},shCaminhadas(C))],shCondicionamento(C))}
  /* km das caminhadas por semana (Lote 2): as 12 últimas semanas, com a semana atual em andamento */
  function shCaminhadas(C){var W=NUCLEO.sauKmSemanas(C.ativs,C.hoje,12),corpo=h("div",{class:"rac-pilha",style:"gap:12px"});
    if(!W.some(function(w){return w.n}))corpo.appendChild(rkEstado("vazio","Nenhuma caminhada nas últimas 12 semanas."));
    else{var com=W.slice(0,-1),tot=W.reduce(function(s,w){return s+w.km},0),med=com.length?com.reduce(function(s,w){return s+w.km},0)/com.length:null,B=W.map(function(w){return {nome:"semana de "+dataBR(w.sem),cima:w.sem.slice(8),baixo:w.sem.slice(5,7)}});
      corpo.appendChild(rsKpis(kTodos([["Esta semana",shV(shN(W[W.length-1].km,1)+" km")],["Média por semana",med!=null?shV(shN(med,1)+" km"):"—"],["12 semanas",shV(shN(tot,0)+" km")]],"grafico")));
      corpo.appendChild(h("div",{class:"rac-grafico"},rsColunas(B,W.map(function(w){return w.km}),function(v){return shV(shN(v,1))},function(i){var w=W[i];return [B[i].nome+(i===W.length-1?" (em andamento)":""),shPrefs().ocultar?"valor oculto":shN(w.km,1)+" km em "+w.n+(w.n===1?" caminhada":" caminhadas")]})))}
    return shCard("Caminhadas: km por semana",corpo,{sub:"Distância caminhada de segunda a domingo. A média não conta a semana em andamento.",origem:"Caminhadas do relógio; não contam para a meta de treinos."})}
  /* ---- Exercícios de força (Lote 2): progressão por exercício a partir das séries guardadas (garmin_series) e dos pesos digitados; só o dono ---- */
  var SH_TEND={subindo:["ok","▲ subindo"],caindo:["aviso","▼ caindo"],estavel:["neutro","estável"],insuficiente:["neutro","poucas sessões"]};
  function shForca(C,S){
    if(!isOwner())return null;
    var fz=C.ativs.filter(function(a){return a.tipo==="strength_training"||a.tipo==="fitness_equipment"});if(!fz.length)return null;
    var corpo=h("div",{class:"rac-pilha",style:"gap:12px"});
    if(SAUDE.series===undefined){corpo.appendChild(rkEstado("carregando","Lendo as séries dos treinos…"));
      if(!SH.lendoSeries){SH.lendoSeries=true;saudeSeriesLer().then(function(m){SAUDE.series=m},function(e){logErro("saúde (séries)",e);SAUDE.series=null}).then(function(){SH.lendoSeries=false;if(S.raiz.isConnected&&SH.aba==="treinos")shPintar(S)})}}
    else if(SAUDE.series===null){var bt=rkBtn("sec","Tentar de novo");bt.onclick=function(){SAUDE.series=undefined;shPintar(S)};corpo.appendChild(rkEstado("erro","Não consegui ler as séries agora.",bt))}
    else{var F=NUCLEO.sauForca(fz,SAUDE.series),guard=fz.filter(function(a){return SAUDE.series[a.id]}).length;
      if(!F.length)corpo.appendChild(rkEstado("vazio",guard?"Os treinos guardados não têm séries registradas pelo relógio.":"As séries ainda estão sendo buscadas no relógio (a rotina diária busca aos poucos). Volte mais tarde."));
      else{var sel=F.filter(function(x){return x.ex===SH.ex})[0]||F[0];SH.ex=sel.ex;
        corpo.appendChild(shChips(F.slice(0,12).map(function(x){return [x.ex,x.ex+" · "+x.n]}),sel.ex,function(e){SH.ex=e;shPintar(S)},"Exercício"));
        var t=sel.tendencia,un=t.medida==="peso"?" kg":" reps",comKg=sel.sessoes.slice(-12).filter(function(s){return s.kgMax!=null}).length*2>=Math.min(12,sel.n);   /* o gráfico mostra peso quando ao menos metade das sessões tem peso; senão, repetições */
        corpo.appendChild(rsKpis(kTodos([["Sessões",shV(String(sel.n))],["Última",dataBR(sel.ultima)],["Séries (total)",shV(String(sel.series))],["Maior peso",sel.melhorKg!=null?shV(shN(sel.melhorKg,1)+" kg"):"—"]],"grafico")));
        var ult=sel.sessoes.slice(-12),B=ult.map(function(s){return {nome:dataBR(s.data),cima:s.data.slice(8),baixo:s.data.slice(5,7)}}),val=function(s){return comKg?(s.kgMax||0):(s.reps||0)};
        corpo.appendChild(h("span",{class:"rac-t-rotulo",text:comKg?"Maior peso por sessão (kg)":"Repetições por sessão"}));
        corpo.appendChild(h("div",{class:"rac-grafico"},rsColunas(B,ult.map(val),function(v){return shV(comKg?shN(v,1):String(Math.round(v)))},function(i){var s=ult[i];return [B[i].nome,shPrefs().ocultar?"valor oculto":s.series+(s.series===1?" série":" séries")+(s.reps!=null?" · "+s.reps+" repetições":"")+(s.kgMax!=null?" · maior peso "+shN(s.kgMax,1)+" kg":" · sem peso")+(s.volume?" · volume "+s.volume+" kg":"")]})));
        var tx=t.estado==="insuficiente"?"A tendência aparece a partir de 6 sessões ("+sel.n+" até agora).":(t.medida==="peso"?"Maior peso":"Repetições por série")+" em média: "+shV(shN(t.ant,1)+un)+" → "+shV(shN(t.rec,1)+un)+" (3 últimas sessões contra as 3 anteriores).";
        corpo.appendChild(h("p",{class:"rac-t-sec sh-tend",style:"margin:0"},rkSelo(SH_TEND[t.estado][0],SH_TEND[t.estado][1]),h("span",{text:" "+tx})));
        if(!comKg)corpo.appendChild(h("span",{class:"rac-t-sec",text:"Sem peso registrado neste exercício: digite os pesos na página de cada treino (toque num treino de musculação no histórico)."}));
        if(guard<fz.length)corpo.appendChild(h("span",{class:"rac-t-legenda",text:guard+" de "+fz.length+" treinos de força já com séries guardadas; o resto chega com a rotina diária."}))}}
    return shCard("Exercícios de força",corpo,{sub:"Progressão de cada exercício ao longo das sessões. Peso e nome do exercício podem ser digitados na página do treino quando o relógio não registrou.",origem:"Séries do arquivo do relógio (.FIT), guardadas na sua conta; “Musculação” é série sem exercício reconhecido."})}
  /* ---- Sono e recuperação numa aba só ---- */
  function shSonoRecuperacao(C){return shSono(C).concat(shRecuperacao(C))}
  /* ---- Ajustes (engrenagem): metas e preferências, saúde dos dados, dados extras do relógio e histórico anterior ---- */
  function shAjustesAba(C,S){var L=[h("div",{class:"rh-dois"},shAjustes(C,S),shQualidade(C))],ex=shExtras(S),lg=shLegado(S);
    if(ex)L.push(h("div",{class:"rh-largo"},ex));if(lg)L.push(h("div",{class:"rh-largo"},lg));return L}
  /* S12: saúde dos dados */
  function shQualidade(C){var q=C.sin.qualidade,NM={sono:"Sono",vfc:"VFC",fc:"FC de repouso",estresse:"Estresse",bb:"Body Battery"},corpo=h("div",{class:"rac-pilha",style:"gap:12px"});
    if(q.vazio)corpo.appendChild(rkEstado("vazio","Nenhum registro do relógio ainda."));
    else{corpo.appendChild(rkEstado(q.suprime?"aviso":"ok",q.suprime?"Dados desatualizados: "+q.motivo+".":"Dados em dia (última atualização há cerca de "+q.atrasoH+" h)."));
      corpo.appendChild(rkLista(Object.keys(q.cobertura).map(function(k){var c=q.cobertura[k];return {titulo:NM[k],sub:c.n+" de "+c.de+" dias com dado",meta:rkSelo(c.pct>=70?"ok":"aviso",c.pct+"%"),marca:c.pct>=70?"ok":"media"}})));
      corpo.appendChild(h("span",{class:"rac-t-sec",text:"Último dia com registro: "+dataBR(q.ultimo)+". Dia sem linha pode ser relógio sem sincronizar ou sem uso: o RAC não os distingue."}))}
    var lei=SH.lei;if(lei&&lei.estado==="parcial")corpo.appendChild(rkEstado("aviso","Leitura parcial: "+lei.falhas.join("; ")+"."));
    if(isOwner()){var L2=SAUDE.legado||{dias:0,ativs:0};corpo.appendChild(h("span",{class:"rac-t-legenda",text:"Preservados e fora das análises: "+L2.dias+" dias e "+L2.ativs+" treinos anteriores a "+dataBR(NUCLEO.SAU_MARCO.data)+"."}))}
    return shCard("Saúde dos dados",corpo,{sub:"Cobertura nos últimos 14 dias.",origem:"Origem: garmin_dia e garmin_ativ, lidos do banco (o relógio só envia ao Garmin Connect quando sincroniza)."})}
  /* ajustes do dono: metas, ocultar valores e esconder o local (preferências pessoais, PESSOAL.saudePrefs) */
  function shAjustes(C,S){var P=C.pr,corpo=h("div",{class:"rac-pilha",style:"gap:12px"}),fs=rkCampo("Meta de sono (horas por noite)","sh-meta-sono",{ajuda:"Entre 4 e 12. Padrão: 7."}),ft=rkCampo("Meta de treinos por semana","sh-meta-treino",{ajuda:"Inteiro de 1 a 14. Padrão: 3. Caminhada não conta."}),fm=rkCampo("Meta de minutos de intensidade por semana","sh-meta-min",{ajuda:"Inteiro de 30 a 1500. Padrão: 150 (moderados + 2 × vigorosos)."}),fp=rkCampo("Meta de passos por dia","sh-meta-passos",{ajuda:"De 1.000 a 40.000. Em branco ou 0: sem meta de passos."}),
      is=fs.querySelector("input"),it=ft.querySelector("input"),im=fm.querySelector("input"),ip=fp.querySelector("input"),st=h("p",{class:"rac-t-sec",role:"status",style:"margin:0"});
    is.type="number";it.type="number";is.value=String(P.sonoH);it.value=String(P.treinos);is.step="0.5";im.type="number";ip.type="number";im.value=String(P.minutos);ip.value=P.passos?String(P.passos):"";ip.step="500";im.inputMode=ip.inputMode="numeric";
    function chk(id,rot,v){var c=h("input",{type:"checkbox",id:id}),l=h("label",{class:"sh-chk","for":id},c,h("span",{text:rot}));if(v)c.checked=true;return {l:l,c:c}}
    var o1=chk("sh-oculta","Ocultar os valores de saúde na tela (celular compartilhado)",P.ocultar),o2=chk("sh-local","Esconder o local dos treinos (telas e busca global)",P.esconderLocal),ok=rkBtn("pri","Salvar ajustes");
    ok.onclick=function(){var s=parseFloat(String(is.value).replace(",",".")),t=parseInt(it.value,10);
      if(!(s>=4&&s<=12)){st.textContent="A meta de sono precisa ficar entre 4 e 12 horas.";is.focus();return}
      if(!(t>=1&&t<=14)){st.textContent="A meta de treinos precisa ser um número inteiro de 1 a 14.";it.focus();return}
      var mn=parseInt(im.value,10),ps=String(ip.value).trim()===""?0:parseInt(String(ip.value).replace(/\./g,""),10);
      if(!(mn>=30&&mn<=1500)){st.textContent="A meta de minutos precisa ser um número inteiro de 30 a 1500.";im.focus();return}
      if(!(ps===0||(ps>=1000&&ps<=40000))){st.textContent="A meta de passos precisa ficar entre 1.000 e 40.000 (ou 0 para nenhuma).";ip.focus();return}
      pessoalGravar("saudePrefs",{sonoH:s,treinos:t,minutos:mn,passos:ps,ocultar:o1.c.checked,esconderLocal:o2.c.checked},function(m){st.textContent=m||"✓ Ajustes salvos."});st.textContent="✓ Ajustes salvos.";shPintar(S)};
    [fs,ft,fm,fp,o1.l,o2.l,h("div",{class:"rac-linha-flex"},ok),st].forEach(function(n){corpo.appendChild(n)});
    return shCard("Ajustes de Saúde",corpo,{sub:"Só mudam a apresentação e as metas dos sinais. Os dados e as contas continuam os mesmos.",origem:"Guardado na sua conta (preferências pessoais), sem tabela nova."})}
  /* histórico anterior ao marco de propriedade: preservado e fora das análises; só o dono mede e recupera (saudeRecuperar, em js/saude.js) */
  function shLegado(S){
    if(!isOwner())return null;var L=SAUDE.legado||{dias:0,ativs:0},M=NUCLEO.SAU_MARCO.data,corpo=h("div",{class:"rac-pilha",style:"gap:12px"});
    corpo.appendChild(h("p",{class:"rac-t-sec",style:"margin:0",text:"Guardados no banco: "+L.dias+(L.dias===1?" dia":" dias")+" e "+L.ativs+(L.ativs===1?" treino":" treinos")+" anteriores a "+dataBR(M)+"."}));
    var bm=rkBtn("sec","Medir o que a Garmin ainda tem"),br=rkBtn("pri","Recuperar o que falta"),st=h("p",{class:"rac-t-sec",role:"status",style:"margin:0"}),rel=h("div",{class:"famtabw"});br.disabled=true;
    function mostrar(r){rel.innerHTML="";var ms={};Object.keys(r.dias).concat(Object.keys(r.ativs)).forEach(function(k){ms[k]=1});var ks=Object.keys(ms).sort().reverse();
      if(!ks.length){rel.appendChild(h("p",{class:"empty",text:"A Garmin não devolveu nenhum dia nem treino anterior a "+dataBR(M)+"."}));return}
      var tb=h("table",{class:"famtab"});tb.appendChild(h("thead",null,h("tr",null,["Mês","Dias na Garmin","Dias novos","Treinos na Garmin","Treinos novos"].map(function(c){return h("th",{text:c})}))));
      tb.appendChild(h("tbody",null,ks.map(function(k){var d=r.dias[k]||{garmin:0,novos:0},a=r.ativs[k]||{garmin:0,novos:0};return h("tr",null,h("td",{text:k.slice(5)+"/"+k.slice(0,4)}),h("td",{text:String(d.garmin)}),h("td",{text:String(d.novos)}),h("td",{text:String(a.garmin)}),h("td",{text:String(a.novos)}))})));rel.appendChild(tb)}
    function rodar(contar){bm.disabled=br.disabled=true;
      saudeRecuperar(contar,function(t){st.textContent=t}).then(function(r){mostrar(r);
        if(contar){st.textContent="✓ Medição pronta. Nada foi gravado. “Dias novos” e “Treinos novos” são o que a Garmin devolveu e ainda não está no banco.";SAUDE.relLegado={msg:st.textContent,r:r};bm.disabled=false;br.disabled=false;return}
        st.textContent="✓ Recuperação concluída: "+r.novosDias+" dias e "+r.novosAtivs+" treinos gravados. Nenhuma linha existente foi alterada ou apagada.";
        SAUDE.relLegado={msg:st.textContent,r:r};   /* o relatório sobrevive ao redesenho da tela */
        return saudeCarregar().then(function(){bm.disabled=false;shPintar(S)})})
      .catch(function(e){logErro("Garmin (histórico)",e);bm.disabled=false;st.textContent="Não consegui: "+e.message})}
    if(SAUDE.relLegado){st.textContent=SAUDE.relLegado.msg;mostrar(SAUDE.relLegado.r);br.disabled=false}
    bm.onclick=function(){rodar(true)};
    br.onclick=function(){if(window.confirm("Gravar na sua conta os dias e treinos anteriores a "+dataBR(M)+" que a Garmin ainda devolve e que ainda não estão no banco? Nada que já existe é alterado ou apagado."))rodar(false)};
    [h("div",{class:"rac-linha-flex"},bm,br),st,rel].forEach(function(n){corpo.appendChild(n)});
    return shCard("Histórico anterior à posse",corpo,{sub:"A posse do relógio começa em "+dataBR(M)+". O que veio antes é legado: continua guardado no banco e no backup, não entra em nenhuma análise e nunca é apagado.",origem:"Opcional: a recuperação só roda se você pedir."})}
  /* mapa geral dos percursos (Lote 3): só o dono; respeita "esconder o local" dos Ajustes; usa os mesmos filtros de modalidade e período da aba (saudeMapaGeral, em js/saude.js) */
  function shMapaGeral(fil,C){
    if(!isOwner())return null;
    if(C.pr.esconderLocal)return shCard("Mapa geral dos percursos",h("p",{class:"rac-t-sec",style:"margin:0",text:"O local está escondido nos Ajustes de Saúde; o mapa geral fica desligado."}),{origem:"Rotas guardadas na sua conta, só do dono."});
    var corpo=h("div",{class:"rac-pilha",style:"gap:12px"}),bm=rkBtn("pri","Mostrar o mapa"),bb=rkBtn("sec","Buscar rotas dos treinos"),st=h("p",{class:"rac-t-sec",role:"status",style:"margin:0"}),caixa=h("div",{style:"height:380px;border-radius:12px;display:none"});
    function limpar(){caixa.style.display="none";if(caixa.__mapa){caixa.__mapa.remove();caixa.__mapa=null}}
    bm.onclick=function(){bm.disabled=true;st.textContent="Lendo as rotas…";limpar();
      saudeRotasLer().then(function(rs){var por={};rs.forEach(function(r){por[r.id]=r.pontos});
        var linhas=fil.filter(function(a){return por[a.id]&&por[a.id].length>1}).map(function(a){return {pontos:por[a.id],cor:saudeCorRota(a.tipo)}});
        var semRota=fil.filter(function(a){return !por[a.id]}).length;
        st.textContent=linhas.length?linhas.length+(linhas.length===1?" percurso":" percursos")+" no mapa"+(semRota?" · "+semRota+" treinos ainda sem rota (use “Buscar rotas dos treinos”)":" · onde você mais passa, a linha fica mais forte."):(semRota?"Nenhuma rota guardada ainda para este filtro: use “Buscar rotas dos treinos”.":"Nenhum treino com GPS neste filtro.");
        if(!linhas.length){bm.disabled=false;return}
        caixa.style.display="block";
        var f=SH.mapaModo==="calor"?saudeMapaCalor(caixa,NUCLEO.sauCalorPontos(fil,por)):saudeMapaGeral(caixa,linhas,true);
        return f.then(function(m){caixa.__mapa=m;bm.disabled=false})})
      .catch(function(e){logErro("Garmin (mapa geral)",e);bm.disabled=false;st.textContent="Não consegui: "+e.message})};
    bb.onclick=function(){if(!window.confirm("Buscar na Garmin a rota de cada treino que ainda não tem (em blocos pequenos, com pausas)? Só acrescenta; nada é apagado."))return;bb.disabled=bm.disabled=true;
      saudeRotasBuscar(function(t){st.textContent=t}).then(function(r){bb.disabled=bm.disabled=false;if(!(r&&r.limitado))st.textContent="✓ Rotas completas. Toque em “Mostrar o mapa”."})
      .catch(function(e){logErro("Garmin (rotas)",e);bb.disabled=bm.disabled=false;st.textContent="Não consegui: "+e.message})};
    var modo=shChips([["linhas","Linhas"],["calor","Calor"]],SH.mapaModo,function(v){SH.mapaModo=v;[].forEach.call(modo.children,function(b,i){b.setAttribute("aria-pressed",String((i?"calor":"linhas")===v))});if(caixa.__mapa)bm.onclick()},"Modo do mapa");
    [modo,h("div",{class:"rac-linha-flex"},bm,bb,h("a",{class:"rac-btn rac-btn--sec",href:"#mapa/percursos"},"🗺️ Abrir no Mapa")),st,caixa].forEach(function(n){corpo.appendChild(n)});
    return shCard("Mapa geral dos percursos",corpo,{sub:"Todos os percursos do filtro acima num só mapa: Linhas mostra cada percurso (o ponto de partida é um ponto pequeno); Calor mostra onde você mais passa. Só você vê.",origem:"Rotas simplificadas (até 150 pontos por treino), guardadas na sua conta."})}
  /* lugares (Lote 5): mercados (marcação do dono ou sugestão pelo GPS, que ele confirma), passeios por nome do local; só do dono; respeita "esconder o local" */
  function shLugares(fil,C){
    if(!isOwner())return null;
    if(C.pr.esconderLocal)return shCard("Lugares: compras e passeios",h("p",{class:"rac-t-sec",style:"margin:0",text:"O local está escondido nos Ajustes de Saúde; os lugares ficam desligados."}),{origem:"Só do dono."});
    var corpo=h("div",{class:"rac-pilha",style:"gap:12px"}),bt=rkBtn("pri","Mostrar lugares"),st=h("p",{class:"rac-t-sec",role:"status",style:"margin:0"}),busca=h("div",{class:"rac-pilha",style:"gap:8px"}),caixa=h("div",{style:"height:380px;border-radius:12px;display:none"}),lista=h("div",{class:"rac-pilha",style:"gap:8px"}),D=null,pick=null,alvo=null,buscaTxt="";
    function marc(){var o=PESSOAL.saudeLugares;return (o&&o.mercados)||{}}
    /* a sugestão para um mercado sem local: 1º o endereço do cadastro do CNPJ, 2º o GPS dos treinos, 3º o nome e a cidade (menos certo); o dono só confirma */
    function cand(nome,sug){var e=((PESSOAL.saudeLugares||{}).enderecos||{})[nome],g=sug[nome];
      if(e&&!e.falhou&&e.fonte==="cnpj")return {lat:e.lat,lon:e.lon,confianca:"alta",origem:"endereço do cadastro do CNPJ: "+e.texto};
      if(g)return {lat:g.lat,lon:g.lon,confianca:g.confianca,origem:"em "+g.dias+" de "+g.de+" dias de compra um treino começa ou termina aqui"};
      if(e&&!e.falhou)return {lat:e.lat,lon:e.lon,confianca:"baixa",origem:"pelo nome e cidade (confira): "+e.texto};
      return null}
    function gravar(nome,l){alvo=null;buscaTxt="";var o=JSON.parse(JSON.stringify(PESSOAL.saudeLugares||{}));o.mercados=o.mercados||{};if(l)o.mercados[nome]={lat:l.lat,lon:l.lon};else delete o.mercados[nome];
      pessoalGravar("saudeLugares",o,function(m){if(m)st.textContent=m});pick=null;pintar()}
    function pintar(){lista.innerHTML="";busca.innerHTML="";if(caixa.__mapa){caixa.__mapa.remove();caixa.__mapa=null}
      if(pick){var inp=h("input",{type:"text",class:"rac-campo-entrada",maxlength:"120",placeholder:"CEP ou endereço (ex.: 18035-000 ou Av. Dom Aguirre, 100, Sorocaba)","aria-label":"CEP ou endereço de "+pick,value:buscaTxt}),bb2=rkBtn("sec","Buscar no mapa"),bok=rkBtn("pri","Usar este ponto"),bcan=rkBtn("sec","Cancelar"),achado=h("span",{class:"rac-t-sec",text:alvo?"Achei: "+alvo.nome+". Confira no mapa; toque no mapa para ajustar.":"Marcando "+pick+": digite o CEP ou o endereço, ou toque direto no mapa."});
        bok.hidden=!alvo;
        function buscar(){buscaTxt=inp.value;bb2.disabled=true;achado.textContent="Buscando…";
          saudeGeocodificar(buscaTxt).then(function(r){alvo=r;pintar()},function(e){bb2.disabled=false;achado.textContent=e.message})}
        bb2.onclick=buscar;inp.onkeydown=function(ev){if(ev.key==="Enter"){ev.preventDefault();buscar()}};
        bok.onclick=function(){gravar(pick,{lat:alvo.lat,lon:alvo.lon})};bcan.onclick=function(){pick=null;alvo=null;buscaTxt="";st.textContent="";pintar()};
        busca.appendChild(inp);busca.appendChild(h("div",{class:"rac-linha-flex"},bb2,bok,bcan));busca.appendChild(achado)}
      var notas=NUCLEO.lugNotas(D.compras),mer=NUCLEO.lugMercados(notas,marc()),sug=NUCLEO.lugSugerir(notas,NUCLEO.lugPontosDia(C.ativs,D.rotas),marc()),pas=NUCLEO.lugPasseios(C.ativs,D.rotas),mk=[];
      mer.forEach(function(m){var s=cand(m.mercado,sug),txt=m.mercado+" · "+m.n+(m.n===1?" compra":" compras")+" · "+brl(m.total);
        if(m.local)mk.push({lat:m.local.lat,lon:m.local.lon,cor:saudeCorLugar("mercado"),tipo:"mercado",texto:"🛒 "+txt});else if(s)mk.push({lat:s.lat,lon:s.lon,cor:saudeCorLugar("mercado"),tipo:"sugestao",texto:"Sugestão: "+txt});
        var bs=[];
        if(m.local){bs.push(rkBtn("sec","Trocar no mapa"));bs[0].onclick=function(){pick=m.mercado;alvo=null;buscaTxt="";st.textContent="Toque no mapa onde fica "+m.mercado+".";pintar()};var br=rkBtn("sec","Remover");br.onclick=function(){gravar(m.mercado,null)};bs.push(br)}
        else{if(s){var bc=rkBtn("pri","Confirmar aqui");bc.onclick=function(){gravar(m.mercado,{lat:s.lat,lon:s.lon})};bs.push(bc)}
          var bk=rkBtn("sec","Marcar no mapa");bk.onclick=function(){pick=m.mercado;alvo=null;buscaTxt="";st.textContent="Toque no mapa onde fica "+m.mercado+".";pintar()};bs.push(bk)}
        lista.appendChild(h("div",{class:"rac-linha-flex"},h("span",{class:"grow"},h("b",{text:m.mercado}),h("span",{class:"rac-t-sec",text:" "+m.n+(m.n===1?" compra":" compras")+" · "+brl(m.total)+(m.local?" · ✓ local marcado":s?" · sugestão ("+s.confianca+"): "+s.origem:" · sem local")})),bs))});
      pas.filter(function(p){return p.lat!=null}).slice(0,25).forEach(function(p){mk.push({lat:p.lat,lon:p.lon,cor:saudeCorLugar("passeio"),tipo:"passeio",texto:p.nome+" · "+p.n+(p.n===1?" treino":" treinos")})});
      if(pas.length)lista.appendChild(h("p",{class:"rac-t-sec",style:"margin:4px 0 0",text:"Passeios (por nome do local): "+pas.slice(0,8).map(function(p){return p.nome+" ("+p.n+")"}).join(", ")+(pas.length>8?" e mais "+(pas.length-8):"")}));
      if(!mer.length&&!pas.length){st.textContent="Sem compras nem treinos com nome de local para mostrar.";return}
      if(pick&&alvo)mk.push({lat:alvo.lat,lon:alvo.lon,cor:saudeCorLugar("alvo"),tipo:"alvo",texto:"Endereço achado: "+alvo.nome});
      caixa.style.display="block";
      saudeMapaLugares(caixa,mk,!!pick,function(la,lo){if(pick)gravar(pick,{lat:la,lon:lo})},pick&&alvo?alvo:null).then(function(m){caixa.__mapa=m;if(!pick)st.textContent=mk.length?mer.filter(function(x){return x.local}).length+" de "+mer.length+" mercados com local marcado · "+mer.filter(function(x){return !x.local&&cand(x.mercado,sug)}).length+" com sugestão para confirmar":"Nenhum lugar com posição ainda (as rotas dos treinos precisam estar buscadas)."})
      .catch(function(e){logErro("Garmin (lugares)",e);st.textContent="Não consegui desenhar o mapa: "+e.message})}
    /* o RAC procura sozinho o endereço dos mercados sem local (uma vez por mercado; o resultado fica guardado) e o dono só confirma */
    var buscando=false;
    function achar(){if(buscando)return;var E=(PESSOAL.saudeLugares||{}).enderecos||{},mer=NUCLEO.lugMercados(NUCLEO.lugNotas(D.compras),marc()),
        falta=mer.filter(function(m){return !m.local&&!E[m.mercado]}).map(function(m){var c=D.cadastro&&D.cadastro[m.mercado]||{};return {mercado:m.mercado,cnpj:c.cnpj,cidade:c.cidade}});
      if(!falta.length)return;buscando=true;
      saudeEnderecosDosMercados(falta,E,function(i,n){st.textContent="Procurando o endereço dos mercados… "+i+" de "+n}).then(function(novo){buscando=false;
        var o=JSON.parse(JSON.stringify(PESSOAL.saudeLugares||{}));o.enderecos=Object.assign({},o.enderecos,novo);pessoalGravar("saudeLugares",o,function(m){if(m)st.textContent=m});pintar()},
        function(e){buscando=false;logErro("Garmin (lugares)",e);st.textContent="Não consegui procurar os endereços: "+e.message})}
    bt.onclick=function(){bt.disabled=true;st.textContent="Lendo compras e rotas…";
      saudeLugaresLer().then(function(d){D=d;bt.disabled=false;pintar();achar()}).catch(function(e){logErro("Garmin (lugares)",e);bt.disabled=false;st.textContent="Não consegui: "+e.message})};
    [h("div",{class:"rac-linha-flex"},bt,h("a",{class:"rac-btn rac-btn--sec",href:"#mapa/lugares"},"🗺️ Abrir no Mapa")),st,busca,caixa,lista].forEach(function(n){corpo.appendChild(n)});
    return shCard("Lugares: compras e passeios",corpo,{sub:"Onde ficam os mercados e os passeios. O local do mercado é marcação sua (ou sugestão pelo GPS dos treinos, que você confirma); o RAC procura sozinho o endereço de cada mercado pelo CNPJ (cadastro público, BrasilAPI) e o localiza no OpenStreetMap, uma vez por mercado, e você só confirma; o que você digitar na busca também vai ao ViaCEP e ao OpenStreetMap. Só isso sai do RAC.",origem:"Compras do Mercado e rotas dos treinos; marcações guardadas na sua conta, só do dono."})}
  /* extras do relógio (Lote 2): só o dono; testar não grava, completar só acrescenta chaves em dias que já existem (saudeExtras, em js/saude.js) */
  function shExtras(S){
    if(!isOwner())return null;var corpo=h("div",{class:"rac-pilha",style:"gap:12px"}),bt=rkBtn("sec","Testar o que a Garmin libera"),bc=rkBtn("pri","Completar desde "+dataBR(NUCLEO.SAU_MARCO.data)),st=h("p",{class:"rac-t-sec",role:"status",style:"margin:0"}),pre=h("pre",{class:"rac-t-legenda",style:"white-space:pre-wrap;margin:0"});
    function rodar(sondar){bt.disabled=bc.disabled=true;pre.textContent="";
      saudeExtras(sondar,function(t){st.textContent=t}).then(function(r){
        st.textContent=sondar?"✓ Teste pronto. Nada foi gravado.":r.limitado?"A Garmin pediu uma pausa (limite de pedidos): "+r.salvos+" dias receberam dados novos. Espere alguns minutos e toque de novo para continuar de onde parou.":"✓ Concluído: "+r.salvos+" dias receberam dados novos. Nada do que já existia foi alterado ou apagado.";
        pre.textContent=JSON.stringify(sondar?{estado:r.estado,fora_da_api_pessoal:r.indisponiveis,formato:r.formato}:{estado:r.estado},null,1);bt.disabled=bc.disabled=false;if(!sondar)return saudeCarregar().then(function(){shPintar(S)})})
      .catch(function(e){logErro("Garmin (extras)",e);bt.disabled=bc.disabled=false;st.textContent="Não consegui: "+e.message})}
    bt.onclick=function(){rodar(true)};
    bc.onclick=function(){if(window.confirm("Buscar na Garmin, de "+dataBR(NUCLEO.SAU_MARCO.data)+" até hoje, as curvas do dia, o estado de treino, a respiração e o peso? Só acrescenta dados novos nos dias que já existem; nada é apagado ou trocado."))rodar(false)};
    [h("div",{class:"rac-linha-flex"},bt,bc),st,pre].forEach(function(n){corpo.appendChild(n)});
    return shCard("Dados extras do relógio",corpo,{sub:"Batimentos, estresse, Body Battery, oxigenação e peso (endpoints documentados da API pessoal). Estado de treino e prontidão não existem nela. O teste mostra o estado e a estrutura de cada consulta, sem valores e sem gravar nada.",origem:"Função garmin (API pessoal da Garmin), gravados em garmin_dia, só do dono."})}
  /* ---- a página ---- */
  var SH_ABA_FN={hoje:shGeral,sono:shSonoRecuperacao,treinos:shAtividades,evolucao:shEvolucao,ajustes:shAjustesAba};
  /* abertura: título, data e UM selo com a hora do último dado (vira aviso discreto quando o relógio passa de 24 h sem sincronizar); a origem fica no ⓘ */
  function shUltimo(){var ult=null;shDados().dias.forEach(function(d){if(d.atualizado&&(!ult||d.atualizado>ult))ult=d.atualizado});return ult}
  function shAbertura(S,C){var hero=S.hero;hero.innerHTML="";
    var sinc=rkBtn("fantasma","Atualizar agora");S.bt=sinc;if(SAUDE.sinc)sinc.disabled=true;
    sinc.onclick=function(){shSincronizar(S)};
    var q=C.sin.qualidade,ult=shUltimo(),atras=q.suprime&&!q.vazio;
    hero.appendChild(h("div",null,h("h2",{text:"Saúde"}),h("p",{class:"rh-hero-data",text:new Date(C.hoje+"T12:00:00").toLocaleDateString("pt-BR",{weekday:"long",day:"numeric",month:"long",year:"numeric"})})));
    hero.appendChild(h("div",{class:"rh-hero-acoes"},sinc,h("a",{class:"rac-btn rac-btn--fantasma sh-engr",href:"#saude/ajustes","aria-label":"Ajustes da Saúde",title:"Ajustes da Saúde","aria-current":SH.aba==="ajustes"?"page":null,text:"⚙"})));
    var ctx=h("div",{class:"rh-hero-ctx"});
    S.st.className="rh-chip"+(atras?" sh-chip-atraso":"");
    if(!SAUDE.sinc)S.st.textContent=atras?"⚠ Relógio sem sincronizar há "+(q.atrasoH>=48?Math.round(q.atrasoH/24)+" dias":q.atrasoH+" h"):ult?"Dados de "+new Date(ult).toLocaleString("pt-BR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"}):q.ultimo?"Dados de "+dataBR(q.ultimo):"";
    ctx.appendChild(S.st);if(C.pr.ocultar)ctx.appendChild(h("span",{class:"rh-chip",text:"Valores ocultos"}));
    ctx.appendChild(shInfo("Recuperação, sono, treino e condicionamento a partir do relógio Garmin, lidos do banco do RAC e sempre comparados com o seu normal, não com a média da população. O relógio envia os dados quando sincroniza com o Garmin Connect.","a origem dos dados"));
    hero.appendChild(ctx)}
  /* só o que impede de confiar na tela: leitura parcial do banco (atraso do relógio fica no selo da abertura) */
  function shAviso(S,C){var a=S.aviso;a.innerHTML="";
    if(SH.lei&&SH.lei.estado==="parcial")a.appendChild(rkAlerta("aviso","Leitura parcial do relógio","Parte da leitura falhou ("+SH.lei.falhas.join("; ")+"). O que aparece vem do resto; tabelas que falharam não são tratadas como vazias."))}
  /* pinta a aba atual com o que já foi lido (sem reler o banco) */
  function shPintar(S){var D=shDados(),b=S.corpo;b.innerHTML="";
    if(!D.dias.length&&!D.ativs.length){S.hero.innerHTML="";S.hero.appendChild(h("div",null,h("h2",{text:"Saúde"}),h("p",{class:"rh-hero-resumo",text:"Ainda sem dados do relógio. Toque em “Atualizar agora”."})));
      var bt=rkBtn("fantasma","Atualizar agora");bt.onclick=function(){shSincronizar(S)};S.bt=bt;S.hero.appendChild(h("div",{class:"rh-hero-acoes"},bt));S.aviso.innerHTML="";b.appendChild(h("div",{class:"rh-largo"},rkEstado("vazio","Nenhum registro seu do relógio (a partir de "+dataBR(NUCLEO.SAU_MARCO.data)+").")));return}
    var C=shContexto();shAbertura(S,C);shAviso(S,C);S.raiz.classList.toggle("sh-oculto",C.pr.ocultar);
    try{SH_ABA_FN[SH.aba](C,S).forEach(function(n){if(n)b.appendChild(n)})}catch(e){logErro("saúde (aba "+SH.aba+")",e);b.appendChild(h("div",{class:"rh-largo"},rkEstado("erro","Não consegui montar esta área ("+e.message+").")))}
    if(SH.aba==="evolucao"&&!C.pr.ocultar&&typeof precisa==="function"){var cs=h("div",{class:"rh-largo"});b.appendChild(cs);precisa(["consulta"]).then(function(){consSaude(cs,D.dias,D.ativs)},function(e){logErro("consulta",e)})}
    b.appendChild(h("p",{class:"rh-largo rac-t-legenda",text:NUCLEO.SAU_LIMITE}))}
  /* "Atualizar agora": o mesmo pedido de sempre à função garmin (dias e treinos); depois relê o banco */
  function shSincronizar(S){if(SAUDE.sinc)return;if(S.bt)S.bt.disabled=true;
    SAUDE.sinc=saudeSincronizar(function(t){S.st.textContent=t}).then(function(){SH.lei=null;return saudeCarregar()}).then(function(){SAUDE.sinc=null;if(S.raiz.isConnected)shPintar(S);S.st.className="rh-chip";S.st.textContent="✓ Atualizado agora."})
      .catch(function(e){SAUDE.sinc=null;if(S.bt)S.bt.disabled=false;logErro("Garmin",e);S.st.textContent=/Failed to send|not found|404|FunctionsFetchError/i.test(e.message)?"A função “garmin” ainda não está no Supabase (veja o passo a passo).":"Não consegui atualizar agora. "+NUCLEO.erroHumano(e)})}
  function shCarregar(S){var n=++SH.seq;function vale(){return n===SH.seq&&S.raiz.isConnected}
    var p=SAUDE.dias?Promise.resolve(SH.lei):saudeColetarLeitura().then(function(r){SH.lei=r;if(r.estado==="completa"||r.estado==="vazia"){SAUDE.dias=r.dias;SAUDE.ativs=r.ativs;SAUDE.legado=r.legado}
      if(r.estado==="falha")throw new Error(r.falhas.join("; "));return r});
    p.then(function(){if(!vale())return;shPintar(S);
      var ult=shUltimo();
      /* abre atualizando se faz mais de 2 horas (como sempre), no máximo uma vez a cada 30 minutos */
      if(!SAUDE.sinc&&!ATU.semExternos&&Date.now()-SH.ultAuto>30*60e3&&(!ult||Date.now()-Date.parse(ult)>2*3600e3)){SH.ultAuto=Date.now();shSincronizar(S)}},
    function(e){if(!vale())return;logErro("saúde",e);S.corpo.innerHTML="";var bt=rkBtn("sec","Tentar de novo");bt.onclick=function(){SH.lei=null;renderSaude(null,SH.aba)};
      S.corpo.appendChild(h("div",{class:"rh-largo"},rkEstado("erro",/relation .* does not exist|schema cache|Could not find the table/i.test(e.message)?"Falta rodar o supabase/007_garmin.sql no Supabase para ligar esta área.":"Não consegui ler os dados do relógio ("+e.message+").",bt)))})}
  function renderSaude(treino,aba){
    var root=$("#saude-view");root.innerHTML="";window.scrollTo(0,0);
    if(treino){(SAUDE.ativs?Promise.resolve():saudeCarregar()).then(function(){saudeTreino(root,treino)}).catch(function(e){root.appendChild(h("div",{class:"panel"},h("p",{class:"empty",text:"Não consegui carregar ("+e.message+")."})))});return}
    aba=SH_ALIAS[aba]||aba;SH.aba=aba==="ajustes"||SH_ABAS.some(function(a){return a[0]===aba})?aba:"hoje";
    var S={raiz:h("div",{class:"rh sh"}),hero:h("section",{class:"rh-hero","aria-label":"Resumo da saúde"}),aviso:h("div",{class:"rh-largo"}),corpo:h("div",{class:"rh rh-largo sh-corpo"}),st:h("p",{class:"rh-chip",role:"status"}),bt:null,
      abas:h("nav",{class:"rh-largo sh-abas","aria-label":"Áreas da Saúde"},SH_ABAS.map(function(a){return h("a",{class:"rac-chip",href:"#saude"+(a[0]==="hoje"?"":"/"+a[0]),"aria-pressed":String(SH.aba===a[0]),"aria-current":SH.aba===a[0]?"page":null,text:a[1]})}))};
    S.hero.appendChild(h("div",null,h("h2",{text:"Saúde"}),h("p",{class:"rh-hero-resumo",text:"Lendo os dados do relógio…"})));
    S.corpo.appendChild(rkEstado("carregando","Lendo os dados do relógio…"));
    [S.hero,S.abas,S.aviso,S.corpo].forEach(function(x){S.raiz.appendChild(x)});root.appendChild(S.raiz);
    shCarregar(S)}
  /* Pesos e exercícios da página do treino de força (Lote 2b): mora aqui porque usa o kit; saude.js (carregado também por Painel e Resumo) só o chama */
  var SAU_EXERC_NOMES=["Supino","Agachamento","Levantamento terra","Remada","Desenvolvimento","Barra fixa","Rosca","Tríceps","Elevação lateral","Crucifixo","Flexora","Avanço","Panturrilha","Abdominal","Prancha","Flexão","Encolhimento","Elevação de quadril"];
  function saudePesosCard(id){var corpo=h("div",{class:"rac-pilha",style:"gap:12px"},rkEstado("carregando","Lendo as séries guardadas…"));
    saudeSerieLer(id).then(function(l){corpo.innerHTML="";
      var lin=l&&l[0];if(!lin||!(lin.series||[]).length){corpo.appendChild(rkEstado("vazio",lin?"O relógio não registrou séries neste treino.":"As séries deste treino ainda não foram guardadas (a rotina diária busca aos poucos). Volte mais tarde para digitar os pesos."));return}
      var Q=NUCLEO.sauSeriesTreino(lin),aj=JSON.parse(JSON.stringify(lin.ajustes||{})),dl=h("datalist",{id:"sau-ex-"+id},SAU_EXERC_NOMES.map(function(n){return h("option",{value:n})})),st=h("p",{class:"rac-t-sec",role:"status",style:"margin:0"}),linhas=[];
      Q.forEach(function(q){var s=lin.series[q.i]||{},kg=h("input",{type:"number",class:"rac-campo-entrada",inputmode:"decimal",step:"0.5",min:"0",max:"500","aria-label":"Peso da série "+(q.i+1)+" em kg",placeholder:"kg",value:q.kg!=null?String(q.kg):""}),
          ex=h("input",{type:"text",class:"rac-campo-entrada",list:"sau-ex-"+id,maxlength:"40","aria-label":"Exercício da série "+(q.i+1),value:q.ex});
        linhas.push({q:q,kg:kg,ex:ex,exRel:s.ex||"Musculação"});
        corpo.appendChild(h("div",{class:"sh-peso-linha"},h("span",{class:"rac-t-sec",text:(q.i+1)+"."}),ex,h("span",{class:"rac-t-sec",style:"text-align:right",text:(q.reps!=null?q.reps+" ×":"— ×")}),kg,h("span",{class:"rac-t-sec",text:"kg"})))});
      var ok=rkBtn("pri","Salvar pesos");
      ok.onclick=function(){var novo={},ruim=null;
        linhas.forEach(function(x){var v=String(x.kg.value).trim().replace(",","."),n=v===""?null:parseFloat(v),e=x.ex.value.trim(),o={};
          if(v!==""&&!(n>0&&n<=500)){ruim=ruim||x.kg;return}
          if(n!=null&&n!==(lin.series[x.q.i]||{}).kg)o.kg=n;if(e&&e!==x.exRel)o.ex=e;if(Object.keys(o).length)novo[String(x.q.i)]=o});
        if(ruim){st.textContent="O peso precisa ser um número entre 0 e 500 kg.";ruim.focus();return}
        ok.disabled=true;st.textContent="Salvando…";
        saudeAjusteGravar(id,novo).then(function(){ok.disabled=false;aj=novo;st.textContent="✓ Pesos salvos. A progressão em Treinos já usa estes valores."},function(e){ok.disabled=false;logErro("Saúde (pesos)",e);st.textContent="Não consegui salvar: "+(NUCLEO.erroHumano?NUCLEO.erroHumano(e):e.message)})};
      [dl,h("div",{class:"rac-linha-flex"},ok),st].forEach(function(n){corpo.appendChild(n)})})
    .catch(function(e){logErro("Saúde (séries guardadas)",e);corpo.innerHTML="";corpo.appendChild(rkEstado("erro","Não consegui ler as séries guardadas ("+e.message+")."))});
    return rkCard("Pesos e exercícios",corpo,{sub:"Opcional: digite o peso de cada série e corrija o exercício quando o relógio não reconheceu. Fica só na sua conta e alimenta a progressão por exercício.",classe:"sh-pesos"})}
  /* rota no mapa: Google Maps quando há chave (guardada na conta, em PESSOAL.googleMaps); senão OpenStreetMap */
  /* Análise do treino de força (Lote 3), na página do treino: gravada pela rotina algumas horas depois, quando as séries chegam do relógio; aqui só a leitura */
  function saudeTreinoIACard(id){var corpo=h("div",{class:"rac-pilha",style:"gap:8px"});
    function pinta(){corpo.innerHTML="";var x=SAUDE.ia&&SAUDE.ia.treino[String(id)],r=x&&x.resultado;
      if(!r){corpo.appendChild(rkEstado("vazio","A análise sai sozinha algumas horas depois do treino, quando as séries chegam do relógio."));return}
      corpo.appendChild(h("p",{style:"margin:0",text:r.resumo||""}));
      if(r.destaques&&r.destaques.length)corpo.appendChild(h("ul",{class:"wl"},r.destaques.map(function(t){return h("li",null,h("span",{class:"grow",text:"✓ "+t}))})));
      if(r.proximo)corpo.appendChild(h("p",{class:"rac-t-sec",style:"margin:0",text:"Próximo treino: "+r.proximo}));
      corpo.appendChild(h("span",{class:"rac-t-legenda",text:SH_IA_LEGENDA}))}
    if(SAUDE.ia)pinta();
    else{corpo.appendChild(rkEstado("carregando","Lendo a análise…"));
      saudeIaLer().then(function(o){SAUDE.ia=o;pinta()},function(e){logErro("Saúde (análise do treino)",e);corpo.innerHTML="";corpo.appendChild(rkEstado("erro","Não consegui ler a análise agora."))})}
    return rkCard("Análise do treino",corpo,{sub:"Escrita pela IA a partir das séries, das repetições, dos pesos e das sessões anteriores de cada exercício."})}
