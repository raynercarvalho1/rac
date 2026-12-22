/* Dia a Dia RAC — Preparar consulta (Lote 7 da excelência, 22/12/2026; docs/mapa.md). Junta, sem IA, o que mudou desde a última consulta (Olivia e Eddie) ou nos últimos 30 dias do
   relógio (dono, só na página Saúde, que é só dele). As regras são do núcleo (consPreparo, sauPreparo). As perguntas para levar ficam só neste aparelho. Nada é gravado na conta. */
  function consPerguntas(chave,v){var k="rac-cons-"+chave;try{if(v===undefined)return localStorage.getItem(k)||"";if(v.trim())localStorage.setItem(k,v);else localStorage.removeItem(k)}catch(e){}return v||""}
  function consTexto(o,perg){return ["Consulta · "+o.nome+" · "+dataBR(hojeISO())].concat(o.secoes.map(function(s){return s.t.toUpperCase()+"\n"+s.linhas.map(function(l){return "- "+l}).join("\n")}),perg.trim()?["PERGUNTAS\n"+perg.trim()]:[]).join("\n\n")}
  function consFolha(o,perg){return h("article",{class:"cvdoc cons-doc"},h("h1",{text:"Consulta · "+o.nome}),h("p",{class:"cvcont",text:"Preparado em "+dataBR(hojeISO())+(o.sub?" · "+o.sub:"")}),
    o.secoes.map(function(s){return h("section",null,h("h3",{text:s.t}),h("ul",null,s.linhas.map(function(l){return h("li",{text:l})})))}),
    h("section",null,h("h3",{text:"Perguntas"}),perg.trim()?h("ul",null,perg.split("\n").map(function(l){return l.replace(/^[-•*]\s*/,"").trim()}).filter(Boolean).map(function(l){return h("li",{text:l})})):h("div",{class:"cons-linhas"})),
    h("section",null,h("h3",{text:"Anotações da consulta"}),h("div",{class:"cons-linhas"})))}
  /* o = {nome, sub, chave, secoes:[{t,linhas}]}; desenha o cartão em "alvo" */
  function consCartao(alvo,o,fechar){alvo.innerHTML="";
    var ta=h("textarea",{id:"cons-p-"+o.chave,class:"rac-campo-entrada",rows:"4",placeholder:"Uma pergunta por linha"}),st=h("p",{class:"rac-t-legenda",role:"status"});ta.value=consPerguntas(o.chave);ta.oninput=function(){consPerguntas(o.chave,ta.value)};
    var imp=rkBtn("pri","Abrir a folha"),cop=rkBtn("sec","Copiar o texto"),fx=rkBtn("ter","Fechar");
    imp.onclick=function(){precisa(["imprimir"]).then(function(){impAbrir("Consulta · "+o.nome,consFolha(o,ta.value))},function(e){logErro("consulta",e);st.textContent="Não consegui abrir a folha agora."})};
    cop.onclick=function(){Promise.resolve().then(function(){return navigator.clipboard.writeText(consTexto(o,ta.value))}).then(function(){st.textContent="✓ Copiado"},function(){st.textContent="Não consegui copiar neste aparelho."})};
    fx.onclick=fechar||function(){alvo.innerHTML=""};
    var corpo=h("div",{class:"rac-pilha cons"});
    if(!o.secoes.length)corpo.appendChild(rkEstado("vazio","Ainda não há registros para resumir. Você pode anotar as perguntas."));
    o.secoes.forEach(function(s){corpo.appendChild(h("div",{class:"cons-sec"},h("span",{class:"rac-t-rotulo",text:s.t}),h("ul",null,s.linhas.map(function(l){return h("li",{class:"rac-t-texto",text:l})}))))});
    corpo.appendChild(h("label",{class:"rac-campo-rotulo","for":ta.id,text:"Perguntas para levar"}));corpo.appendChild(ta);
    corpo.appendChild(h("div",{class:"asg-acoes"},imp,cop,fx));corpo.appendChild(st);
    alvo.appendChild(rkCard("Preparar consulta",corpo,{sub:o.sub,origem:"Montado dos registros do RAC, sem IA. As perguntas ficam só neste aparelho."}))}
  function consFamilia(alvo,quem,nome,regs){var r=NUCLEO.consPreparo(regs,hojeISO());
    consCartao(alvo,{nome:nome,chave:quem,secoes:r.secoes,sub:r.ultima?"O que mudou desde a consulta de "+dataBR(r.ultima)+".":"Sem consulta registrada: mostra os últimos 90 dias."})}
  function consSaude(alvo,dias,ativs){if(!isOwner())return;var b=rkBtn("sec","Preparar consulta"),abrir=function(){consCartao(alvo,{nome:"Saúde",chave:"dono",secoes:NUCLEO.sauPreparo(dias,ativs,hojeISO()),sub:"Os últimos 30 dias do relógio contra os 30 anteriores. Só você vê."},fechado)};
    function fechado(){alvo.innerHTML="";alvo.appendChild(rkCard("Vai ao médico?",h("div",{class:"rac-pilha"},h("p",{class:"rac-t-sec",text:"Uma folha com sono, batimentos e treinos dos últimos 30 dias, para mostrar ou imprimir."}),h("div",{class:"asg-acoes"},b))))}
    b.onclick=abrir;fechado()}
