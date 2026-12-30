/* Dia a Dia RAC — módulo carregado quando a seção abre. Olivia: importação do Napper (tabela "bebe" e medidas), a rotina (aba Rotina),
   crescimento com as curvas da OMS (js/oms.js), calendário de vacinas do SUS e a linha do tempo mês a mês com a cápsula do tempo.
   Usa as funções do núcleo (js/app.js) e do módulo família (js/familia.js). */
  var BEBE={evs:null,quem:null};
  function bebeCarregar(quem,forca){
    if(BEBE.evs&&BEBE.quem===quem&&!forca)return Promise.resolve(BEBE.evs);
    return bebeLer(quem).then(function(l){BEBE.evs=l;BEBE.quem=quem;return l})}
  /* só lê (não mexe em BEBE) */
  function bebeLer(quem){
    function pag(de,acc){return Promise.resolve().then(function(){return SB.from("bebe").select("tipo,inicio,fim,dados").eq("quem",quem).order("inicio",{ascending:true}).range(de,de+999)}).then(sbOk).then(function(l){acc=acc.concat(l);return l.length===1000?pag(de+1000,acc):acc})}
    return pag(0,[])}
  /* arquivo do Napper: Registros vão para "bebe" (a chave evita duplicar) e Medidas viram "peso" em registros; dia que já tem medida não é tocado. A mesma leitura vale no atalho RAC guarda (garmin).
     Devolve {texto, novos, medidas}. passo(feitos,total) é opcional */
  function bebeGravar(quem,a,passo){
    function eventos(l){var vis={},ev=[],feitos=0,novos=0;l.forEach(function(e){if(vis[e.chave])return;vis[e.chave]=1;ev.push({quem:quem,tipo:e.tipo,inicio:e.inicio,fim:e.fim,dados:e.dados,origem:"napper",chave:e.chave})});
      function lote(i){if(i>=ev.length)return Promise.resolve();return SB.from("bebe").upsert(ev.slice(i,i+500),{onConflict:"user_id,chave",ignoreDuplicates:true}).select("id").then(sbOk).then(function(r){novos+=(r||[]).length;feitos+=Math.min(500,ev.length-i);if(passo)passo(feitos,ev.length);return lote(i+500)})}
      return lote(0).then(function(){BEBE.evs=null;return {novos:novos,texto:novos?novos+(novos===1?" registro novo":" registros novos")+" na rotina.":"Nada novo: tudo o que está no arquivo já estava aqui."}})}
    function medidas(l){return Promise.resolve(SB.from("registros").select("data").eq("quem",quem).eq("tipo","peso").in("data",l.map(function(m){return m.data}))).then(sbOk).then(function(ja){
      var tem={};ja.forEach(function(x){tem[String(x.data).slice(0,10)]=1});var novas=l.filter(function(m){return !tem[m.data]});if(!novas.length)return {novos:0,medidas:true,texto:"Nenhuma medida nova: todas já estavam aqui."};
      return Promise.resolve(SB.from("registros").insert(novas.map(function(m){var d={origem:"napper"};if(m.altura)d.altura=m.altura;if(m.cabeca)d.cabeca=m.cabeca;
        return {quem:quem,tipo:"peso",data:m.data,titulo:"Peso e medidas",valor:m.peso?String(m.peso).replace(".",","):null,dados:d}}))).then(sbOk).then(function(){return {novos:novas.length,medidas:true,texto:novas.length+(novas.length===1?" medida nova guardada.":" medidas novas guardadas.")}})})}
    return a.tipo==="medidas"?medidas(a.medidas):eventos(a.eventos)}
  /* dá para guardar sem perguntar? Registros sempre; Medidas só com unidades certas e datas entre o nascimento e hoje (a mesma conferência do atalho, garmin napperConfere) */
  function bebeConfere(quem,a){if(a.tipo==="registros")return Promise.resolve(true);if(!a.certo)return Promise.resolve(false);
    return Promise.resolve(SB.from("registros").select("data").eq("quem",quem).eq("tipo","nascimento").order("data").limit(1)).then(sbOk).then(function(l){var n=l&&l[0]&&String(l[0].data).slice(0,10);
      return !!n&&a.medidas.every(function(m){return m.data>=n&&m.data<=hojeISO()})})}
  /* o botão de escolher o arquivo; pronto(resultado) roda depois de gravar */
  function bebeImportar(quem,pronto,tipoBtn){
    var inp=h("input",{type:"file",accept:".csv,text/csv,text/comma-separated-values,text/plain",hidden:"","aria-hidden":"true",tabindex:"-1"}),b=h("button",{type:"button",class:"rac-btn rac-btn--"+(tipoBtn||"sec"),text:"Importar do Napper (.csv)"}),st=h("p",{class:"sub",role:"status"});
    b.onclick=function(){inp.click()};
    inp.onchange=function(){var f=inp.files[0];if(!f)return;b.disabled=true;st.textContent="Lendo…";
      atuDurante("a importação do Napper",function(){return f.text().then(function(t){var a=NUCLEO.napperArquivo(t);
        if(!a)throw new Error("este não parece o CSV do Napper. No Napper, use Conta → Exportar → Registros (a rotina) ou Medidas (peso e altura)");
        return bebeGravar(quem,a,function(n,tot){st.textContent="Importando… "+n+" de "+tot})}).then(function(r){st.textContent="✓ "+r.texto;b.disabled=false;if(pronto&&r.novos)setTimeout(function(){pronto(r)},800)})})
      .catch(function(e){b.disabled=false;st.textContent="Não consegui importar: "+e.message;logErro("Napper",e)});inp.value=""};
    return h("div",{class:"beb-imp"},b,inp,st)}
  /* o resultado do último arquivo que chegou pelo atalho (garmin, napperAvisar): a confirmação que o iPhone não mostra. Só o dono tem a chave */
  function bebeUltimoAtalho(){var nu=PESSOAL.napperUltimo;if(!nu||!nu.quando||!nu.texto)return null;var nq=NUCLEO.tlQuandoDe(nu.quando);
    return h("p",{class:"rac-t-sec",text:"Último arquivo pelo atalho, em "+dataBR(nq.slice(0,10))+" às "+nq.slice(11,16)+": "+String(nu.texto).replace(/^Napper: /,"")})}
  /* ---------- rotina (os registros do Napper, dia a dia) ---------- */
  var BEB_MAX=1000,BEB_ROT={sono:["😴","Soneca"],dormir:["🌙","Foi dormir"],acordar:["☀️","Acordou"],despertar:["👀","Acordou de madrugada"],mamadeira:["🍼","Mamadeira"],peito:["🤱","Peito"],fralda:["🧷","Fralda"],remedio:["💊","Remédio"],ordenha:["🥛","Ordenha"]};
  function bebHora(min){min=((Math.round(min)%1440)+1440)%1440;return ("0"+Math.floor(min/60)).slice(-2)+":"+("0"+min%60).slice(-2)}
  function bebDura(m){m=Math.round(m||0);return m<60?m+" min":Math.floor(m/60)+"h"+(m%60?("0"+m%60).slice(-2):"")}
  function bebNum(n){return String(n).replace(".",",")}
  function bebDia(iso){var hj=hojeISO();if(iso===hj)return "Hoje";if(iso===maisDias(hj,-1))return "Ontem";return ["dom","seg","ter","qua","qui","sex","sáb"][new Date(iso+"T12:00:00").getDay()]+", "+dataBR(iso).slice(0,5)}
  /* só os registros mais novos (a tela mostra os últimos dias), do mais antigo ao mais novo; passou do limite, o dia mais antigo veio pela metade e sai */
  function bebeRotinaLer(quem){return Promise.resolve(SB.from("bebe").select("tipo,inicio,fim,dados").eq("quem",quem).order("inicio",{ascending:false}).limit(BEB_MAX)).then(sbOk).then(function(l){l=(l||[]).slice().reverse();
    if(l.length<BEB_MAX)return l;var d=NUCLEO.bebeLocal(l[0].inicio).dia;return l.filter(function(e){return NUCLEO.bebeLocal(e.inicio).dia!==d})})}
  function bebeRotinaResumo(d){var r=d.resumo,p=[];if(r.sonoMin)p.push(bebDura(r.sonoMin)+" de sono");if(r.sonecas)p.push(r.sonecas+(r.sonecas===1?" soneca":" sonecas"));
    var m=r.mamadeira+r.peito;if(m)p.push(m+(m===1?" mamada":" mamadas"));if(!p.length)p.push(d.eventos.length+(d.eventos.length===1?" registro":" registros"));return p.join(" · ")}
  function bebeRotinaEvento(e){var t=BEB_ROT[e.tipo]||["•",e.tipo],d=e.dados||{},x=[];
    if(e.dura>0&&/^(sono|peito|despertar)$/.test(e.tipo))x.push(bebDura(e.dura)+", até "+bebHora(e.ate));
    if(d.ml)x.push(bebNum(d.ml)+" ml");if(d.obs)x.push(String(d.obs));
    return h("li",{class:"beb-ev"},h("span",{class:"beb-hora",text:bebHora(e.min)}),h("span",{class:"beb-ico","aria-hidden":"true",text:t[0]}),h("span",{class:"beb-txt"},h("b",{text:t[1]}),x.length?h("span",{class:"rac-t-sec",text:x.join(" · ")}):null))}
  function bebeRotina(box,quem){var corpo=h("div",{class:"rac-pilha"});box.appendChild(corpo);
    function passos(r){var ult=r?"O último registro que chegou é de "+dataBR(r.ultimo.data)+" às "+bebHora(r.ultimo.min)+". O Napper não envia sozinho: traga um arquivo novo quando quiser atualizar.":"O Napper não envia sozinho: você exporta o arquivo e o RAC lê.";
      return rkCard(r?"Atualizar a rotina":"Trazer a rotina do Napper",h("div",{class:"rac-pilha",style:"gap:12px"},
        h("ol",{class:"beb-passos"},h("li",{text:"No Napper: Conta → Exportar → Registros."}),h("li",{text:"No iPhone, compartilhe o arquivo com o atalho “RAC guarda”, ou salve em Arquivos e escolha aqui embaixo."}),h("li",{text:"O que já está no RAC não duplica: pode mandar o arquivo inteiro sempre."})),
        bebeImportar(quem,function(x){ler(x.texto)},r?"sec":"pri"),bebeUltimoAtalho()),{sub:ult})}
    function pintar(evs,veio){corpo.innerHTML="";var r=NUCLEO.bebeRotina(evs,7);if(veio){corpo.appendChild(rkEstado("ok",veio));setTimeout(function(){if(corpo.scrollIntoView)corpo.scrollIntoView({block:"center"})},30)}
      if(!r){corpo.appendChild(rkEstado("vazio","Ainda não há registros do Napper aqui. Traga o arquivo .csv e a rotina aparece nesta tela."));corpo.appendChild(passos(null));return}
      var atraso=Math.round((new Date(hojeISO()+"T12:00:00")-new Date(r.ultimo.data+"T12:00:00"))/864e5);
      if(atraso>=2)corpo.appendChild(rkAlerta("aviso","A rotina parou em "+dataBR(r.ultimo.data),"Faz "+atraso+" dias. Exporte o arquivo no Napper e importe no fim desta tela."));
      var k=h("div",{class:"beb-kpis"});function kpi(rot,v,ap){if(v!=null)k.appendChild(rkKpi({rotulo:rot,valor:v,apoio:ap,sec:true,alvo:"#beb-dias"}))}
      kpi("Acorda",r.acorda==null?null:bebHora(r.acorda),"horário típico");kpi("Dorme",r.dorme==null?null:bebHora(r.dorme),"horário típico");
      kpi("Noite",r.noiteMin==null?null:bebDura(r.noiteMin),"de sono, em média");kpi("Sonecas",r.sonecas==null?null:bebNum(r.sonecas)+" por dia",r.sonecaMin?bebDura(r.sonecaMin)+" somadas":null);
      kpi("Mamadas",r.mamadas==null?null:bebNum(r.mamadas)+" por dia","peito e mamadeira");
      if(k.children.length)corpo.appendChild(rkCard("Como é a rotina",k,{sub:"Nos "+r.dias.length+(r.dias.length===1?" dia":" últimos dias")+" com registro, de "+dataBR(r.de).slice(0,5)+" a "+dataBR(r.ate).slice(0,5)+"."}));
      var lista=h("div",{class:"rac-pilha",style:"gap:8px"}),todos=false,mais;
      function dias(){lista.innerHTML="";(todos?NUCLEO.bebeRotina(evs,30).dias:r.dias).forEach(function(d,i){
        lista.appendChild(rkRecolher(bebDia(d.data),h("span",{class:"rac-t-sec beb-res",text:bebeRotinaResumo(d)}),h("ul",{class:"beb-evs"},d.eventos.map(bebeRotinaEvento)),i===0))})}
      dias();var cx=h("div",{class:"rac-pilha",style:"gap:12px"},lista);
      if(NUCLEO.bebeRotina(evs,8).dias.length>r.dias.length){mais=rkBtn("ter","Ver até 30 dias",{"aria-expanded":"false"});mais.onclick=function(){todos=!todos;dias();mais.textContent=todos?"Mostrar só 7 dias":"Ver até 30 dias";mais.setAttribute("aria-expanded",String(todos))};cx.appendChild(mais)}
      var cd=rkCard("Dia a dia",cx,{sub:"Toque num dia para ver hora por hora."});cd.id="beb-dias";corpo.appendChild(cd);corpo.appendChild(passos(r))}
    function ler(veio){corpo.innerHTML="";corpo.appendChild(rkEstado("carregando","Lendo a rotina…"));
      return bebeRotinaLer(quem).then(function(l){pintar(l,veio)}).catch(function(e){logErro("rotina",e);corpo.innerHTML="";var b=rkBtn("sec","Tentar de novo");b.onclick=function(){ler()};corpo.appendChild(rkEstado("erro","Não consegui ler a rotina ("+NUCLEO.erroHumano(e)+").",b))})}
    return ler()}
  /* ---------- crescimento (OMS) e vacinas ---------- */
  var OMS_CURVAS=[[-1.881,"P3"],[-1.036,"P15"],[0,"P50"],[1.036,"P85"],[1.881,"P97"]];
  /* botão "Editar": abre o mesmo formulário de "Adicionar registro" já preenchido com este registro (famEditar vem de js/familia.js) */
  function bebeEd(r,txt){var b=h("button",{type:"button",class:"rac-btn rac-btn--sec bebeed",text:txt||"Editar"});b.onclick=function(){if(typeof famEditar==="function"&&famEditar)famEditar(r)};return b}
  function bebeCrescimento(box,quem,regs){
    var nasc=(regs.filter(function(r){return r.tipo==="nascimento"})[0]||{}).data;
    if(!nasc){box.appendChild(h("div",{class:"rac-card rac-card--legado"},h("p",{class:"empty",text:"Adicione o registro “Nascimento” para calcular os percentis e o calendário de vacinas."})));return}
    function idadeDias(iso){return Math.round((new Date(iso+"T12:00:00")-new Date(nasc+"T12:00:00"))/864e5)}
    var med=[["peso","Peso","kg"],["comprimento","Comprimento","cm"],["cabeca","Perímetro cefálico","cm"]];
    med.forEach(function(m){
      var tab=OMS_MENINAS[m[0]],pts=regs.filter(function(r){return r.tipo==="peso"}).map(function(r){var d=dadosDe(r),v=m[0]==="peso"?pesoNum(r):m[0]==="comprimento"?d.altura:d.cabeca;return typeof v==="number"?{data:r.data,dia:idadeDias(r.data),v:v,reg:r}:null})
        .filter(function(p){return p&&p.dia>=0&&p.dia<=730}).sort(function(a,b){return a.dia-b.dia});
      if(!pts.length)return;
      pts.forEach(function(p){p.z=NUCLEO.omsZ(tab[p.dia],p.v);p.p=NUCLEO.percentilDeZ(p.z)});
      var ultp=pts[pts.length-1],maxd=Math.min(730,Math.max(ultp.dia+60,120)),W=640,H=220;
      var lo=NUCLEO.omsValor(tab[0],-2.3),hi=NUCLEO.omsValor(tab[maxd],2.3);
      function X(d){return (d/maxd*W).toFixed(1)}function Y(v){return (H-(v-lo)/(hi-lo)*H).toFixed(1)}
      var linhas=OMS_CURVAS.map(function(c){var dd="";for(var d=0;d<=maxd;d+=Math.max(1,Math.round(maxd/80)))dd+=(dd?"L":"M")+X(d)+" "+Y(NUCLEO.omsValor(tab[d],c[0]));
        return '<path d="'+dd+'" fill="none" stroke="'+(c[0]===0?"#0E8A6A":"#9AA5B1")+'" stroke-width="'+(c[0]===0?2:1)+'" stroke-dasharray="'+(c[0]===0?"":"4 4")+'" vector-effect="non-scaling-stroke"/>'+
          '<text x="'+(W-2)+'" y="'+Y(NUCLEO.omsValor(tab[maxd],c[0]))+'" text-anchor="end" class="tgt">'+c[1]+'</text>'}).join("");
      var pontos=pts.map(function(p){return '<circle cx="'+X(p.dia)+'" cy="'+Y(p.v)+'" r="5" fill="#D9468F" stroke="#fff" stroke-width="1.5" class="omspt" tabindex="0"/>'}).join("");
      var meses="";for(var mm=0;mm*30.4375<=maxd;mm+=maxd>365?3:1)meses+='<text x="'+X(mm*30.4375)+'" y="'+(H+14)+'" text-anchor="middle" class="tgt">'+mm+'m</text>';
      var p=rkPainel(m[1]+" (OMS)","Último: "+fmtN(ultp.v)+" "+m[2]+" em "+dataBR(ultp.data)+" · percentil "+fmtN(ultp.p)+" ("+(ultp.p<3?"abaixo do esperado, converse com o pediatra":ultp.p>97?"acima do esperado, converse com o pediatra":"dentro da faixa normal")+")");
      var g=h("div",{class:"tgbox"});g.innerHTML='<svg viewBox="0 0 '+W+' '+(H+18)+'" class="tgraf omsg" preserveAspectRatio="none">'+linhas+pontos+meses+'</svg>';p.appendChild(g);
      [].forEach.call(g.querySelectorAll(".omspt"),function(c,i){var q=pts[i];racDica.ligar(c,function(){return [dataBR(q.data)+" · "+Math.floor(q.dia/30.4375)+" meses",fmtN(q.v)+" "+m[2]+" · percentil "+fmtN(q.p)]})});
      p.appendChild(h("details",{class:"famvals"},h("summary",{text:"Todas as medidas e percentis"}),h("ul",{class:"wl"},pts.slice().reverse().map(function(x){return h("li",null,h("span",{class:"grow",text:dataBR(x.data)+" · "+Math.floor(x.dia/30.4375)+" meses"}),h("span",{class:"end",text:fmtN(x.v)+" "+m[2]+" · P"+fmtN(Math.round(x.p))}),bebeEd(x.reg))}))));
      box.appendChild(p)});
    var pi=rkPainel("Medidas do Napper","No Napper: Conta → Exportar → Medidas. No iPhone, compartilhe o arquivo com o atalho “RAC guarda” e ele entra sozinho; por aqui, escolha o arquivo. Dia que já tem medida não muda.");
    var ua=bebeUltimoAtalho();if(ua)pi.appendChild(ua);
    pi.appendChild(bebeImportar(quem,function(){if($("#"+(FAM[quem].root||quem+"-view")))renderFamilia(quem)}));box.appendChild(pi);
    /* vacinas: o que já foi (registros "Vacina" e anotações de remédio do Napper) e o que vem */
    var pv=rkPainel("Vacinas (calendário do SUS)","Datas pela idade. Dá como tomada quando o nome aparece num registro de vacina ou numa anotação do Napper; confira com a carteirinha."),ul=h("ul",{class:"wl"});pv.appendChild(ul);box.appendChild(pv);
    var textos=regs.filter(function(r){return r.tipo==="vacina"}).map(function(r){return [r.titulo,r.valor,r.detalhes].join(" ")});
    (BEBE.evs?Promise.resolve(BEBE.evs):bebeCarregar(quem).catch(function(){return []})).then(function(evs){
      evs.forEach(function(e){if(e.tipo==="remedio"&&e.dados&&e.dados.obs&&/vacina/i.test(e.dados.obs))textos.push(e.dados.obs)});
      var hj=hojeISO();NUCLEO.vacinasCalendario(nasc,textos).forEach(function(v){var atr=!v.tomada&&v.prevista<hj;
        ul.appendChild(h("li",{class:atr?"alerta":null},h("span",{class:"grow"},h("b",{text:(v.tomada?"✓ ":atr?"⚠ ":"")+v.nome}),h("span",{class:"sub",text:(v.meses?v.meses+" meses":"ao nascer")+" · "+dataBR(v.prevista)})),h("span",{class:"end",text:v.tomada?"tomada":atr?"atrasada?":"prevista"})))})})}

  /* ---------- mês a mês e cápsula do tempo ---------- */
  function bebeMeses(box,quem,regs,urls){
    var nasc=(regs.filter(function(r){return r.tipo==="nascimento"})[0]||{}).data;
    if(!nasc){box.appendChild(h("div",{class:"rac-card rac-card--legado"},h("p",{class:"empty",text:"Adicione o registro “Nascimento” para montar a linha do tempo por mês."})));return}
    function mesDe(iso){var a=new Date(nasc+"T12:00:00"),b=new Date(iso.slice(0,10)+"T12:00:00"),m=(b.getFullYear()-a.getFullYear())*12+b.getMonth()-a.getMonth();if(b.getDate()<a.getDate())m--;return Math.max(0,m)}
    var cartas=regs.filter(function(r){return r.tipo==="carta"});
    var cp=rkPainel("Cápsula do tempo","Cartas para a Olivia ler no futuro. Escreva em “+ Adicionar registro”, tipo “Carta para o futuro”, e diga em “Abrir em” quando ela pode ler.");
    if(cartas.length)cp.appendChild(h("ul",{class:"wl"},cartas.map(function(c){var det=h("details",{class:"famvals"},h("summary",{text:"✉️ "+c.titulo+(c.valor?" · abrir em "+c.valor:"")+" · escrita em "+dataBR(c.data)}),h("p",{class:"famdet",text:c.detalhes||""}));
      var fs=((c.dados||{}).fotos||[]).map(function(pth){return urls[pth]}).filter(Boolean);if(fs.length)det.appendChild(h("div",{class:"famarq"},fs.map(function(u){return h("a",{href:u,target:"_blank",rel:"noopener"},h("img",{src:u,alt:"",loading:"lazy"}))})));
      return h("li",null,det)})));
    else cp.appendChild(h("p",{class:"sub",text:"Nenhuma carta ainda."}));
    box.appendChild(cp);
    var lv=h("div");box.appendChild(lv);precisa(["livro"]).then(function(){livroPainel(lv,quem,regs,urls)},function(e){logErro("livro",e)});
    var G={};regs.forEach(function(r){if(r.tipo==="carta")return;var m=mesDe(r.data);(G[m]=G[m]||[]).push(r)});
    var porDia=BEBE.evs?NUCLEO.bebeDias(BEBE.evs):[];
    Object.keys(G).map(Number).sort(function(a,b){return b-a}).forEach(function(m){
      var l=G[m].slice().sort(function(a,b){return a.data.localeCompare(b.data)}),p=rkPainel(m===0?"Primeiro mês":(m+1)+"º mês",dataBR(l[0].data)+" a "+dataBR(l[l.length-1].data));
      var peso=l.filter(function(r){return r.tipo==="peso"&&pesoNum(r)}).pop();
      var dm=porDia.filter(function(d){return mesDe(d.data)===m});
      var info=[peso?"Peso: "+fmtN(pesoNum(peso))+" kg"+(dadosDe(peso).altura?" · "+fmtN(dadosDe(peso).altura)+" cm":""):"",
        dm.length?"Sono médio: "+fmtN(Math.round(dm.reduce(function(s,d){return s+d.sonoMin},0)/dm.length/6)/10)+" h/dia · "+fmtN(Math.round(dm.reduce(function(s,d){return s+d.peito+d.mamadeira},0)/dm.length*10)/10)+" mamadas/dia":""].filter(Boolean);
      if(info.length)p.appendChild(h("p",{class:"sub",text:info.join(" · ")}));
      p.appendChild(h("ul",{class:"wl"},l.filter(function(r){return r.tipo!=="peso"&&r.tipo!=="diario"}).map(function(r){return h("li",null,h("span",{class:"grow"},h("b",{text:tipoInfo(r.tipo)[1]+": "+r.titulo}),h("span",{class:"sub",text:dataBR(r.data)})))})));
      var fotos=[];l.forEach(function(r){(r.arquivos||[]).forEach(function(a){if(/^image\//.test(a.tipo)&&urls[a.path])fotos.push(urls[a.path])})});
      if(fotos.length)p.appendChild(h("div",{class:"famarq"},fotos.slice(0,12).map(function(u){return h("a",{href:u,target:"_blank",rel:"noopener"},h("img",{src:u,alt:"",loading:"lazy"}))})));
      /* carta do mês: quando o mês termina, um rascunho com os números e as fotos dele, para editar e guardar na cápsula */
      if(mesDe(hojeISO())>m&&!cartas.some(function(c){return (c.dados||{}).mes===m}))p.appendChild(bebeCartaBtn(quem,nasc,m,l,dm,peso,urls));
      box.appendChild(p)})}
  /* ===== Caderneta: a caderneta de saúde inteira num lugar só (capa, Olá mundo, pezinhos, parto e alta, documentos, vacinas, medidas, consultas e as páginas) ===== */
  function bebeCaderneta(box,quem,regs,urls){
    var cad=regs.filter(function(r){return dadosDe(r).caderneta===true})[0],nasc=regs.filter(function(r){return r.tipo==="nascimento"})[0],nd=nasc?dadosDe(nasc).nasc||{}:{},fi=cad?dadosDe(cad).ficha||{}:{};
    function urlDe(r,nome){var a=((r||{}).arquivos||[]).filter(function(x){return !nome||x.nome===nome})[0];return a&&urls[a.path]}
    function foto(u,cls,alt){return u?h("a",{href:u,target:"_blank",rel:"noopener",class:cls},h("img",{src:u,alt:alt||"",loading:"lazy"})):null}
    if(!cad&&!nasc){box.appendChild(h("div",{class:"rac-card rac-card--legado"},h("p",{class:"empty",text:"Importe a caderneta (Importar histórico → olivia-caderneta.json e as fotos) para montar esta página."})));return}
    /* capa e "Olá, mundo!" */
    var capa=cad&&urlDe(cad,dadosDe(cad).capa),ola=h("div",{class:"rac-card rac-card--legado cadola"});
    var dn=nasc?new Date(nasc.data+"T12:00:00"):null,meses=0,dias=0;
    /* idade em meses de calendário + dias (30/05 → 29/10 = 4 meses e 29 dias) */
    if(dn){var hj=new Date(hojeISO()+"T12:00:00");meses=(hj.getFullYear()-dn.getFullYear())*12+hj.getMonth()-dn.getMonth();if(hj.getDate()<dn.getDate())meses--;
      var base=new Date(dn);base.setMonth(base.getMonth()+meses);dias=Math.round((hj-base)/864e5)}
    ola.appendChild(h("div",{class:"cadolagrid"},capa?foto(capa,"cadcapa","Capa da caderneta"):null,h("div",null,
      h("p",{class:"cadoi",text:"Olá, mundo!"}),h("h2",{class:"cadnome",text:fi["Nome completo"]||"Olívia"}),
      h("ul",{class:"cadfatos"},[["📅","Nasceu em",dn?dn.toLocaleDateString("pt-BR",{day:"numeric",month:"long",year:"numeric"})+(nd.hora?" às "+nd.hora:""):"—"],["🏥","No",nd.hospital||(nasc&&nasc.valor)||"—"],
        ["⚖️","Pesando",nd.peso?(nd.peso/1000).toLocaleString("pt-BR",{minimumFractionDigits:3})+" kg":"—"],["📏","Medindo",nd.comprimento?fmtN(nd.comprimento)+" cm":"—"],["🧠","Cabeça",nd.cabeca?fmtN(nd.cabeca)+" cm":"—"],["💗","Apgar",nd.apgar1?nd.apgar1+" e "+nd.apgar5:"—"],
        ["🎂","Hoje tem",meses+(meses===1?" mês":" meses")+" e "+dias+(dias===1?" dia":" dias")]].map(function(x){return h("li",null,h("span",{class:"cadico",text:x[0]}),h("span",{class:"sub",text:x[1]}),h("b",{text:x[2]}))})))));
    if(nasc)ola.appendChild(h("div",{class:"vfil"},bebeEd(nasc,"Editar dados do nascimento")));
    box.appendChild(ola);
    /* pezinhos */
    var pes=regs.filter(function(r){return r.tipo==="momento"&&/pezinho/i.test(r.titulo)})[0],upes=urlDe(pes);
    if(upes){var pp=rkPainel("Meus pezinhos",dn?"Carimbados no dia em que ela nasceu, "+dataBR(nasc.data)+".":null);pp.appendChild(foto(upes,"cadpes","Pezinhos da Olívia"));box.appendChild(pp)}
    /* parto, internação e alta */
    if(nd.prenatal||nd.internacao||nd.alta){var pa=rkPainel("Pré-natal, parto e alta","Da caderneta.");
      pa.appendChild(h("ul",{class:"wl cadtxt"},[["Pré-natal",nd.prenatal],["Ao nascer",nd.diagnosticos],["Internação",nd.internacao],["Alta",nd.alta?dataBR(nd.alta)+(nd.pesoAlta?" · "+fmtN(nd.pesoAlta/1000)+" kg":"")+(nd.comprimentoAlta?" · "+fmtN(nd.comprimentoAlta)+" cm":""):""]]
        .filter(function(x){return x[1]}).map(function(x){return h("li",null,h("span",{class:"grow"},h("b",{text:x[0]}),h("span",{class:"sub",text:x[1]})))})));if(nasc)pa.appendChild(h("div",{class:"vfil"},bebeEd(nasc,"Editar estes dados")));box.appendChild(pa)}
    /* documentos: os números ficam escondidos até tocar em Mostrar */
    var chaves=Object.keys(fi);
    if(chaves.length){var pd=rkPainel("Documentos e contatos","Os números aparecem só quando você tocar em Mostrar."),ul=h("ul",{class:"wl cadficha cadtxt"}),aberto=false,bt=h("button",{type:"button",class:"rac-btn rac-btn--sec",text:"Mostrar os números"});
      /* escondidos: números de documentos e telefone (ficam só os 4 últimos dígitos) e o endereço */
      function mascara(k,v){if(/endere/i.test(k))return "•••••• (toque em Mostrar)";return /dnv|sus|sis|telefone/i.test(k)?String(v).replace(/\d(?=(?:\D*\d){4})/g,"•"):v}
      function desenhaFicha(){ul.innerHTML="";chaves.forEach(function(k){var v=fi[k];ul.appendChild(h("li",null,h("span",{class:"grow"},h("span",{class:"sub",text:k}),h("b",{text:aberto?v:mascara(k,v)}))))});bt.textContent=aberto?"Esconder os números":"Mostrar os números"}
      bt.onclick=function(){aberto=!aberto;desenhaFicha()};pd.appendChild(h("div",{class:"vfil"},bt,cad?bebeEd(cad,"Editar a ficha"):null));pd.appendChild(ul);desenhaFicha();box.appendChild(pd)}
    /* vacinas */
    var vs=regs.filter(function(r){return r.tipo==="vacina"}).sort(function(a,b){return a.data.localeCompare(b.data)}),prox=vs.filter(function(r){return famProx(r)&&r.proxima>=hojeISO()}).map(function(r){return r.proxima}).sort()[0];
    if(vs.length){var pv=rkPainel("Vacinas",vs.filter(function(r){return !r.proxima}).length+" doses registradas"+(prox?" · próxima ida ao posto: "+dataBR(prox):""));
      var tb=h("table",{class:"famtab"});tb.appendChild(h("thead",null,h("tr",null,["Data","Vacina","Dose","Onde","Lote",""].map(function(c){return h("th",{text:c})}))));
      tb.appendChild(h("tbody",null,vs.filter(function(r){return !r.proxima}).map(function(r){var d=dadosDe(r);return h("tr",null,h("td",{text:dataBR(r.data)}),h("td",null,h("b",{text:r.titulo.replace(/ · .*$/,"")})),h("td",{text:r.valor||""}),h("td",{text:d.clinica||""}),h("td",{text:d.lote||""}),h("td",null,bebeEd(r)))})));
      pv.appendChild(h("div",{class:"famtabw"},tb));
      var cal=h("button",{type:"button",class:"rac-btn rac-btn--sec",text:"Ver o calendário do SUS (o que falta)"});cal.onclick=function(){famVista[quem]="crescimento";renderFamilia(quem)};pv.appendChild(h("div",{class:"vfil"},cal));box.appendChild(pv)}
    /* medidas: peso, comprimento, cabeça e ganho por dia */
    /* inclui as medições só de comprimento e de perímetro cefálico (sem peso no dia) */
    var ps=regs.filter(function(r){var dm=dadosDe(r);return r.tipo==="peso"&&(pesoNum(r)||dm.altura||dm.cabeca)}).sort(function(a,b){return a.data.localeCompare(b.data)});
    if(ps.length){var pm=rkPainel("Medidas",ps.length+" medições, do nascimento até hoje"),tm=h("table",{class:"famtab"});
      tm.appendChild(h("thead",null,h("tr",null,["Data","Idade","Peso","Comprimento","Cabeça","Ganho por dia",""].map(function(c){return h("th",{text:c})}))));
      tm.appendChild(h("tbody",null,ps.slice().reverse().map(function(r,i,l){var d=dadosDe(r),ant=l[i+1],dd=dn?Math.round((new Date(r.data+"T12:00:00")-dn)/864e5):null,mm=dd!=null?Math.floor(dd/30.4375):null;
        var ganho=ant&&pesoNum(r)&&pesoNum(ant)?Math.round((pesoNum(r)-pesoNum(ant))*1000/Math.max(1,(new Date(r.data)-new Date(ant.data))/864e5)):null;
        return h("tr",null,h("td",{text:dataBR(r.data)}),h("td",{text:dd==null?"":mm?mm+"m "+Math.round(dd-mm*30.4375)+"d":dd+" dias"}),h("td",null,h("b",{text:pesoNum(r)?fmtN(pesoNum(r))+" kg":"—"})),h("td",{text:d.altura?fmtN(d.altura)+" cm":"—"}),h("td",{text:d.cabeca?fmtN(d.cabeca)+" cm":"—"}),h("td",{class:ganho!=null&&ganho<15?"cadbaixo":null,text:ganho==null?"—":(ganho>0?"+":"")+ganho+" g"}),h("td",null,bebeEd(r)))})));
      pm.appendChild(h("div",{class:"famtabw"},tm));box.appendChild(pm)}
    /* consultas */
    var cs=regs.filter(function(r){return r.tipo==="consulta"}).sort(function(a,b){return b.data.localeCompare(a.data)});
    if(cs.length){var pc=rkPainel("Consultas",cs.length+" consultas");pc.appendChild(h("ul",{class:"wl cadtxt"},cs.map(function(r){var d=dadosDe(r);
      return h("li",null,h("span",{class:"grow"},h("b",{text:dataBR(r.data)+" · "+r.titulo+(r.valor&&r.titulo.indexOf(r.valor)<0?" — "+r.valor:"")}),h("span",{class:"sub",text:[r.detalhes,d.notasCaderneta].filter(Boolean).join(" ")})),bebeEd(r))})));box.appendChild(pc)}
    /* as páginas da caderneta, em miniaturas que abrem em tamanho grande */
    var pgs=(cad&&cad.arquivos||[]).filter(function(a){return /^image\//.test(a.tipo)&&urls[a.path]});
    if(pgs.length){var pg=rkPainel("Páginas da caderneta","Toque numa página para ver em tamanho grande.");
      pg.appendChild(h("div",{class:"cadpags"},pgs.map(function(a){return h("a",{href:urls[a.path],target:"_blank",rel:"noopener",title:a.nome},h("img",{src:urls[a.path],alt:a.nome,loading:"lazy"}),h("span",{text:cadRotulo(a.nome)}))})));box.appendChild(pg)}}
  /* nome do arquivo → rótulo bonito ("2026-07-07 Caderneta - consulta do 1o mes.jpg" → "Consulta do 1º mês") */
  var CAD_ACENTO={ola:"olá",identificacao:"identificação",cartao:"cartão","pre-natal":"pré-natal",mes:"mês",ate:"até",apos:"após",triagens:"triagens"};
  function cadRotulo(n){var t=String(n).replace(/^\d{4}-\d{2}-\d{2} (Caderneta - )?/,"").replace(/\.\w+$/,"").replace(/\b(\d)o\b/g,"$1º").replace(/\b(\d)a\b/g,"$1ª")
    .split(" ").map(function(w){return CAD_ACENTO[w]||w}).join(" ");return t.charAt(0).toUpperCase()+t.slice(1)}
  function bebeMesData(nasc,m){var d=new Date(nasc+"T12:00:00");d.setMonth(d.getMonth()+m);return d.toISOString().slice(0,10)}
  function bebeCartaBtn(quem,nasc,m,l,dm,peso,urls){
    var w=h("div",{class:"stack"}),b=h("button",{type:"button",class:"rac-btn rac-btn--pri",text:"✉️ Escrever a carta do "+(m===0?"primeiro":(m+1)+"º")+" mês"});w.appendChild(b);
    b.onclick=function(){b.remove();
      var de=bebeMesData(nasc,m),ate=maisDias(bebeMesData(nasc,m+1),-1),pd=dadosDe(peso||{}),linhas=[];
      if(peso)linhas.push("Você terminou o mês com "+fmtN(pesoNum(peso))+" kg"+(pd.altura?" e "+fmtN(pd.altura)+" cm":"")+".");
      if(dm.length){var so=dm.reduce(function(s,d){return s+d.sonoMin},0)/dm.length/60,ma=dm.reduce(function(s,d){return s+d.peito+d.mamadeira},0)/dm.length;
        linhas.push("Dormia umas "+fmtN(Math.round(so*10)/10)+" horas por dia e mamava umas "+Math.round(ma)+" vezes.")}
      var mom=l.filter(function(r){return r.tipo==="momento"}).map(function(r){return r.titulo}),vac=l.filter(function(r){return r.tipo==="vacina"}).map(function(r){return r.titulo}),con=l.filter(function(r){return /consulta|exame/.test(r.tipo)}).map(function(r){return r.titulo});
      if(mom.length)linhas.push("Foi o mês de: "+mom.join("; ")+".");if(vac.length)linhas.push("Tomou "+(vac.length===1?"a vacina ":"as vacinas ")+vac.join(", ")+" (e foi corajosa).");if(con.length)linhas.push("Teve "+con.join(", ")+".");
      var txt="Querida Olivia,\n\nEste foi o seu "+(m===0?"primeiro":(m+1)+"º")+" mês de vida, de "+dataBR(de)+" a "+dataBR(ate)+". "+linhas.join(" ")+"\n\n(Escreva aqui o que vocês viveram, o que ela aprontou, como vocês se sentiram.)\n\nCom amor,\n";
      var ta=h("textarea",{rows:"9"});ta.value=txt;
      var d18=new Date(nasc+"T12:00:00");d18.setFullYear(d18.getFullYear()+18);var ab=h("input",{type:"date",value:d18.toISOString().slice(0,10)});
      var fotos=[];l.forEach(function(r){(r.arquivos||[]).forEach(function(a){if(/^image\//.test(a.tipo))fotos.push(a.path)})});
      var sv=h("button",{type:"button",class:"rac-btn rac-btn--pri",text:"Guardar na cápsula"}),st=h("p",{class:"sub",role:"status"});
      w.appendChild(h("div",{class:"wform"},h("label",null,"Carta (é só um rascunho: edite à vontade)",ta),h("label",null,"Ela pode abrir em",ab),
        fotos.length?h("p",{class:"sub",text:"As "+Math.min(fotos.length,12)+" fotos deste mês vão junto com a carta."}):null,h("div",{class:"vfil"},sv),st));
      sv.onclick=function(){sv.disabled=true;st.textContent="Guardando…";
        SB.from("registros").insert({quem:quem,tipo:"carta",data:hojeISO(),titulo:"Carta do "+(m===0?"primeiro":(m+1)+"º")+" mês",valor:ab.value?dataBR(ab.value):null,detalhes:ta.value.trim(),dados:{mes:m,fotos:fotos.slice(0,12),abrirEm:ab.value||undefined}})
          .then(sbOk).then(function(){renderFamilia(quem)},function(e){sv.disabled=false;st.textContent="Não consegui guardar: "+e.message})};
      ta.focus()};
    return w}
