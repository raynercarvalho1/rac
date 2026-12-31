// GERADO de nucleo.js por scripts/nucleo_servidor.mjs. Não edite aqui: mude o núcleo e rode o script.
/* eslint-disable */
// deno-lint-ignore-file
// @ts-nocheck
  function norm(t){return String(t||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase()}
  var VI_TAXA=49;             /* taxa de embarque doméstica média por trecho (30 aeroportos, 2026; Melhores Destinos): sai do preço de hoje para comparar com a ANAC */
  var VI_COLO=0.1;            /* bebê de colo paga até 10% da tarifa do adulto em voo doméstico */
  var VI_PLANO={reserva:30,maxDia:8,maxDiaManual:40,maxDiaFeriados:30,destinos:8,relerFeriado:15,viagensDia:2};   /* consultas da SerpApi por mês guardadas para o Radar de Preços; teto por dia da rotina; teto por dia com as manuais; até onde o levantamento dos feriados vai num dia (sobra para as viagens); destinos lidos por casa; dias até reler um feriado; consultas por dia guardadas para as viagens acompanhadas */
  var VI_FAIXA={otimo:{n:"Ótimo preço",selo:"ok"},bom:{n:"Bom preço",selo:"ok"},normal:{n:"Preço normal",selo:"info"},caro:{n:"Caro",selo:"aviso"}};
  function viN(x){var n=typeof x==="string"&&x.trim()!==""?+x:x;return typeof n==="number"&&isFinite(n)?n:null}
  function viR2(x){return Math.round(x*100)/100}
  function viDias(a,b){return Math.round((Date.parse(b+"T12:00:00Z")-Date.parse(a+"T12:00:00Z"))/864e5)}
  function viSoma(iso,n){return new Date(Date.parse(iso+"T12:00:00Z")+n*864e5).toISOString().slice(0,10)}
  function viBrasilia(ms){var t=new Date(ms-3*36e5).toISOString();return {dia:t.slice(0,10),hora:+t.slice(11,13),mes:t.slice(0,7)}}
  function viReais(v,dec){if(viN(v)==null)return "—";var n=dec?Math.abs(+v).toFixed(2):String(Math.round(Math.abs(+v))),p=n.split(".");return (v<0?"-":"")+"R$ "+p[0].replace(/\B(?=(\d{3})+(?!\d))/g,".")+(p[1]?","+p[1]:"")}
  function viQuem(v){var l=[v.adultos+(+v.adultos===1?" adulto":" adultos")];if(+v.criancas)l.push(v.criancas+(+v.criancas===1?" criança":" crianças"));if(+v.bebes)l.push(v.bebes+(+v.bebes===1?" bebê de colo":" bebês de colo"));return l.length>1?l.slice(0,-1).join(", ")+" e "+l[l.length-1]:l[0]}
  function viChave(v){return (v.origem||[]).slice().sort().join("+")+">"+(v.destino||[]).slice().sort().join("+")+"|"+v.ida+"|"+(v.volta||"")+"|"+(+v.adultos||0)+"."+(+v.criancas||0)+"."+(+v.bebes||0)}
  function viConferir(v,hoje,mesmaIda){var e=[],ae=function(l){return Array.isArray(l)&&l.length>=1&&l.length<=3&&l.every(function(x){return /^[A-Z]{3}$/.test(x)})},d=/^\d{4}-\d{2}-\d{2}$/;
    if(!ae(v.origem))e.push("escolha de onde sai");if(!ae(v.destino))e.push("escolha para onde vai");
    if(ae(v.origem)&&ae(v.destino)&&v.origem.some(function(x){return v.destino.indexOf(x)>=0}))e.push("a origem e o destino são o mesmo aeroporto");
    if(!d.test(v.ida||""))e.push("escolha a data da ida");else if(v.ida<=hoje&&!mesmaIda)e.push(v.ida<hoje?"a ida já passou":"a ida precisa ser a partir de amanhã");else if(viDias(hoje,v.ida)>330)e.push("as companhias só vendem até cerca de 11 meses antes");
    if(v.volta){if(!d.test(v.volta))e.push("a data da volta não vale");else if(v.volta<v.ida)e.push("a volta é antes da ida")}
    if(!(+v.adultos>=1&&+v.adultos<=9))e.push("informe de 1 a 9 adultos");if(+v.bebes>+v.adultos)e.push("cada bebê de colo precisa de um adulto");
    if((+v.adultos||0)+(+v.criancas||0)+(+v.bebes||0)>9)e.push("são no máximo 9 pessoas por busca");
    if(v.alvo!=null&&!(viN(v.alvo)>0))e.push("o preço-alvo precisa ser maior que zero");return e}
  function viPct(q,x){if(!Array.isArray(q)||q.length!==21||viN(x)==null)return null;if(x<q[0])return 0;if(x>=q[20])return 100;
    for(var i=20;i>0;i--)if(x>=q[i-1])return Math.round((i-1)*5+(q[i]>q[i-1]?(x-q[i-1])/(q[i]-q[i-1])*5:0));return 0}
  function viFaixas(q){return Array.isArray(q)&&q.length===21?{menor:q[0],otimo:q[2],bom:q[5],meio:q[10],caro:q[15]}:null}
  function viFaixa(q,x){var p=viPct(q,x);if(p==null)return null;var f=viFaixas(q);return Object.assign({pct:p,faixa:x<=f.otimo?"otimo":x<=f.bom?"bom":x<=f.caro?"normal":"caro"},f)}
  function viTrecho(total,v){total=viN(total);if(!(total>0))return null;var ass=(+v.adultos||0)+(+v.criancas||0),pag=ass+(+v.bebes||0)*VI_COLO,tr=v.volta?2:1;if(!(ass>0))return null;
    return Math.max(1,Math.round((total/tr-ass*VI_TAXA)/pag))}
  function viAssentos(v){return Math.max(1,(+v.adultos||0)+(+v.criancas||0))}
  function viTipico(v,voo,hist){var t=hist&&(hist.tipico||hist.serie&&hist.serie.tipico),p=voo&&viN(voo.p);if(!p||!Array.isArray(t)||!(viN(t[0])>0)||!(viN(t[1])>t[0]))return null;
    if(hist.aero_de&&voo.de&&(hist.aero_de!==voo.de||hist.aero_para!==voo.para))return null;
    var n=viAssentos(v),de=Math.round(t[0]*n),ate=Math.round(t[1]*n),f=(p-de)/(ate-de);
    return {de:de,ate:ate,nivel:p<=de?"abaixo":p>ate?"acima":f<=0.2?"piso":"normal",pos:Math.round(p<=de?Math.max(3,20-(de-p)/de*40):p>ate?Math.min(97,80+(p-ate)/ate*40):20+60*f)}}
  function viVendas(j){var l=((j&&j.booking_options)||[]).map(function(o){return o&&o.together}).filter(function(o){return o&&viN(o.price)>0}).map(function(o){var r=o.booking_request||{},u=/^u=([A-Za-z0-9%_\-.~+\/=]{20,12000})$/.exec(String(r.post_data||""));
      return {quem:String(o.book_with||"").slice(0,60),cia:o.airline===true,p:viR2(+o.price),tarifa:String(o.option_title||"").slice(0,60)||null,regras:(Array.isArray(o.extensions)?o.extensions:[]).slice(0,6).map(function(x){return String(x).slice(0,80)}),bag:(Array.isArray(o.baggage_prices)?o.baggage_prices:[]).slice(0,4).map(function(x){return String(x).slice(0,80)}),u:u&&r.url==="https://www.google.com/travel/clk/f"?u[1]:null}}).sort(function(a,b){return a.p-b.p});
    return l.filter(function(x){return x.cia}).slice(0,5).concat(l.filter(function(x){return !x.cia}).slice(0,5)).sort(function(a,b){return a.p-b.p})}
  function viDetalhes(d){return d&&Array.isArray(d.lista)?d.lista:d&&d.em&&d.ida?[d]:[]}
  function viDetalheDe(d,voo){var k=viVooId(voo);return k&&viDetalhes(d).filter(function(x){return x&&x.ida&&viVooId(x.ida)===k&&x.ida.sai===voo.sai})[0]||null}
  function viPorDetalhe(d,novo){return {lista:[novo].concat(viDetalhes(d).filter(function(x){return viVooId(x.ida)!==viVooId(novo.ida)})).slice(0,4)}}
  function viPar(a,b){return a<b?[a,b]:[b,a]}
  function viHora(t){var m=/(\d{4}-\d{2}-\d{2}) (\d{1,2}):(\d{2})/.exec(String(t||""));return m?{d:m[1],h:("0"+m[2]).slice(-2)+":"+m[3]}:null}
  function viVoo(f){if(!f||!(viN(f.price)>0)||!Array.isArray(f.flights)||!f.flights.length)return null;
    var a=f.flights[0],b=f.flights[f.flights.length-1],s=viHora(a.departure_airport&&a.departure_airport.time),c=viHora(b.arrival_airport&&b.arrival_airport.time);if(!s||!c)return null;
    var cias=[];f.flights.forEach(function(x){var n=String(x.airline||"").slice(0,40);if(n&&cias.indexOf(n)<0)cias.push(n)});
    return {p:viR2(+f.price),de:String(a.departure_airport.id||"").slice(0,3),para:String(b.arrival_airport.id||"").slice(0,3),dia:s.d,sai:s.h,chega:c.h,mais:Math.max(0,viDias(s.d,c.d)),min:viN(f.total_duration),esc:f.flights.length-1,cia:cias.slice(0,3),voo:f.flights.map(function(x){return String(x.flight_number||"").slice(0,10)}).filter(Boolean).slice(0,4),
      tr:f.flights.slice(0,4).map(function(x){var p=viHora(x.departure_airport&&x.departure_airport.time),q=viHora(x.arrival_airport&&x.arrival_airport.time);return {n:String(x.flight_number||"").slice(0,10),cia:String(x.airline||"").slice(0,40),av:String(x.airplane||"").slice(0,40)||null,pe:viPernas(x.legroom),min:viN(x.duration),cl:String(x.travel_class||"").slice(0,20)||null,de:String(x.departure_airport&&x.departure_airport.id||"").slice(0,3),para:String(x.arrival_airport&&x.arrival_airport.id||"").slice(0,3),sai:p?p.h:null,chega:q?q.h:null}}),
      esp:(Array.isArray(f.layovers)?f.layovers:[]).slice(0,3).map(function(x){return {em:String(x&&x.id||"").slice(0,3),min:viN(x&&x.duration)}})}}
  function viPernas(t){var m=/(\d+(?:[.,]\d+)?)\s*(in|cm|pol)/i.exec(String(t||""));if(!m)return null;var n=+m[1].replace(",",".");return Math.round(/cm/i.test(m[2])?n:n*2.54)}
  function viVooId(x){return x&&x.voo?x.voo.join("+"):""}
  function viCiaDe(x){return ((x&&x.cia)||[]).join(" e ")}
  function viGuardar(voos,manter){var v={},n=0;return (voos||[]).filter(function(x,i){var k=viCiaDe(x)+x.de,novo=!v[k];v[k]=1;if((manter||[]).indexOf(viVooId(x))>=0)return true;return (i<14||novo)&&++n<=24})}
  function viVoos(j){var o=[],visto={};((j&&j.best_flights)||[]).concat((j&&j.other_flights)||[]).forEach(function(f){var x=viVoo(f);if(!x)return;var k=x.voo.join("+")+x.dia+x.sai;if(visto[k])return;visto[k]=1;o.push(x)});
    return o.sort(function(a,b){return a.p-b.p||(a.min||0)-(b.min||0)})}
  function viCias(pref){return Array.isArray(pref&&pref.cias)?pref.cias:[]}
  function viFalta(x,pref,volta){pref=pref||{};var f=[],de=volta?pref.volta_de:pref.ida_de,ate=volta?pref.volta_ate:pref.ida_ate;
    if(pref.direto&&x.esc>0)f.push(x.esc===1?"1 escala":x.esc+" escalas");if(de&&x.sai<de)f.push("sai antes das "+de);if(ate&&x.sai>ate)f.push("sai depois das "+ate);
    var c=viCias(pref).map(norm);if(c.length&&!(x.cia||[]).some(function(n){return c.indexOf(norm(n))>=0}))f.push("outra companhia");return f}
  function viTemPref(pref,volta){pref=pref||{};return !!(pref.direto||(volta?pref.volta_de||pref.volta_ate:pref.ida_de||pref.ida_ate)||viCias(pref).length)}
  function viMelhores(voos,pref){var l=voos||[];return {menor:l[0]||null,jeito:viTemPref(pref)?l.filter(function(x){return !viFalta(x,pref).length})[0]||null:null}}
  function viSerieGoogle(ins){return ((ins&&ins.price_history)||[]).filter(function(x){return Array.isArray(x)&&viN(x[0])>0&&viN(x[1])>0}).map(function(x){return [viBrasilia(x[0]*1000).dia,Math.round(x[1])]}).slice(-90)}
  function viDiasDoMes(agora){var b=viBrasilia(agora);return new Date(Date.UTC(+b.dia.slice(0,4),+b.dia.slice(5,7),0)).getUTCDate()-(+b.dia.slice(8,10))+1}
  function viPorDia(restam,agora){if(viN(restam)==null)return 0;return Math.max(0,Math.min(VI_PLANO.maxDia,Math.floor((restam-VI_PLANO.reserva)/viDiasDoMes(agora))))}
  function viSobra(restam,agora){return Math.max(0,(viN(restam)||0)-VI_PLANO.reserva-VI_PLANO.viagensDia*viDiasDoMes(agora))}
  function viFerParte(porDia,temViagem){return temViagem?Math.floor(porDia/2):porDia}
  function viProxima(viagens,precos,porDia,usadasHoje,agora){var b=viBrasilia(agora),desl=(+b.dia.slice(8,10)*7)%4;
    var ativas=(viagens||[]).filter(function(v){return v.estado==="ativa"&&v.ida>b.dia});if(!ativas.length||!(porDia>0))return null;
    var l=ativas.map(function(v){var k=viChave(v),p=(precos||[]).filter(function(x){return x.viagem_id===v.id&&x.chave===k}),t=function(tipo,ok){return p.filter(function(x){return x.tipo===tipo&&(!ok||x.estado==="ok")}).map(function(x){return Date.parse(x.em)}).sort(function(a,c){return c-a})[0]||0};
      return {v:v,grupo:t("grupo"),okGrupo:t("grupo",1),hist:t("historico")}});
    var nova=l.filter(function(x){return !x.grupo})[0];if(nova&&usadasHoje<Math.min(porDia+3,VI_PLANO.maxDia))return {viagem:nova.v,tipo:"grupo"};   /* viagem nova não espera a vez */
    if(usadasHoje>=Math.floor(porDia*(b.hora+1+desl)/24)||usadasHoje>=porDia)return null;
    var h=l.filter(function(x){return x.okGrupo&&agora-x.hist>3*864e5}).sort(function(a,c){return a.hist-c.hist})[0];if(h)return {viagem:h.v,tipo:"historico"};
    l.sort(function(a,c){return a.grupo-c.grupo});return agora-l[0].grupo<100*6e4?null:{viagem:l[0].v,tipo:"grupo"}}
  function viAviso(v,menor,ant,agora){var av=v.avisado||{},b=viBrasilia(agora);if(!(viN(menor)>0))return null;var alvo=viN(v.alvo),visto=viN(v.menor_visto);ant=viN(ant);
    if(alvo&&menor<=alvo&&!(av.alvo&&av.alvo_de===alvo&&menor>av.alvo*0.99))return {tipo:"alvo",motivo:"alvo",preco:menor,agora:true};
    if(alvo&&menor<=alvo)return null;
    var motivo=visto&&menor<=visto*0.99?"menor":ant&&menor<=ant*0.9?"queda":null;if(!motivo)return null;
    if(av.preco&&av.preco_em&&agora-Date.parse(av.preco_em)<864e5&&menor>av.preco*0.95)return null;
    return {tipo:"preco",motivo:motivo,preco:menor,antes:motivo==="menor"?visto:ant,agora:b.hora>=7}}
  function viPendente(p,ultimo,agora){if(!p||!viN(p.preco)||viBrasilia(agora).hora<7)return null;return viN(ultimo)&&ultimo<=p.preco*1.02&&agora-Date.parse(p.em)<12*36e5?"mandar":"descartar"}
  function viAvisoTexto(v,a,voo){var nome=String(v.titulo).replace(/ em \d\d\/\d\d$/,""),t=a.motivo==="alvo"?"🎯 "+nome+" chegou no seu preço":a.motivo==="menor"?"📉 "+nome+": menor preço até agora":"📉 "+nome+" caiu "+Math.round((1-a.preco/a.antes)*100)+"%";
    var c=viReais(a.preco)+(v.volta?" ida e volta":" só ida")+", total do grupo"+(a.motivo==="alvo"?" (alvo "+viReais(v.alvo)+")":a.antes?", antes "+viReais(a.antes):"")+". "+(voo?voo.cia.join(" e ")+", "+voo.de+" às "+voo.sai+(voo.esc?"":", direto")+".":"");
    return {titulo:t.slice(0,140),corpo:c.trim().slice(0,400),url:"./#viagens/v/"+v.id,tag:"viagem-"+v.id}}
  var VI_CIA={gol:{nome:"Gol",mala:130,malaObs:"",abre:48,fecha:60,checkin:"https://www.voegol.com.br/informacoes/como-fazer-check-in"},
    latam:{nome:"LATAM",mala:150,malaObs:"varia de R$ 100 a R$ 200",abre:48,fecha:120,auto:true,checkin:"https://www.latamairlines.com/br/pt/check-in"},
    azul:{nome:"Azul",mala:200,malaObs:"varia de R$ 175 a R$ 220",abre:72,fecha:90,checkin:"https://www.voeazul.com.br/br/pt/home/azulwebcheckin"}};
  function viCiaRef(nome){var k=norm(String(nome||"")).split(" ")[0];return Object.prototype.hasOwnProperty.call(VI_CIA,k)?VI_CIA[k]:null}
  function viNoites(v){return v.volta?viDias(v.ida,v.volta):0}
  function viCalChave(v,de,para,noites){return ["CAL",de+">"+para,v.volta?"N"+noites:"ida",(+v.adultos||0)+"."+(+v.criancas||0)+"."+(+v.bebes||0)].join("|")}
  function viCalFaixa(v,hoje){var a=viSoma(hoje,1),de=viSoma(v.ida,-45);if(de<a)de=a;var ate=viSoma(de,90),lim=viSoma(hoje,330);return {de:de,ate:ate>lim?lim:ate}}
  function viCalCobre(s,v,hoje){if(!s||!s.de||!s.ate)return false;var f=viCalFaixa(v,hoje),a=viSoma(v.ida,-15),z=viSoma(v.ida,15);return s.de<=(a<f.de?f.de:a)&&s.ate>=(z>f.ate?f.ate:z)}
  function viCalendario(j){var visto={};return ((j&&j.prices)||[]).filter(function(x){return x&&/^\d{4}-\d{2}-\d{2}$/.test(x.outbound_date||"")&&viN(x.price)>0&&!visto[x.outbound_date]&&(visto[x.outbound_date]=1)}).map(function(x){return [x.outbound_date,Math.round(+x.price),/^\d{4}-\d{2}-\d{2}$/.test(x.return_date||"")?x.return_date:null]}).sort(function(a,b){return a[0]<b[0]?-1:1}).slice(0,200)}
  function viPascoa(y){var a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),n=h+l-7*m+114;return y+"-"+("0"+Math.floor(n/31)).slice(-2)+"-"+("0"+(n%31+1)).slice(-2)}
  var VI_FERIADOS=[["ano-novo","Ano Novo","01-01"],["carnaval","Carnaval",-47],["sexta-santa","Sexta-feira Santa",-2],["tiradentes","Tiradentes","04-21"],["trabalho","Dia do Trabalho","05-01"],["corpus","Corpus Christi",60],["nove-julho","9 de Julho","07-09"],["independencia","Independência","09-07"],["aparecida","Nossa Senhora Aparecida","10-12"],["finados","Finados","11-02"],["republica","Proclamação da República","11-15"],["consciencia","Consciência Negra","11-20"],["natal","Natal","12-25"]];
  var VI_EMENDA={1:[-3,0,0,""],2:[-4,0,1,"emendando a segunda"],3:[-1,4,2,"emendando quinta e sexta"],4:[-1,3,1,"emendando a sexta"],5:[-1,2,0,""],6:[-1,1,0,""],0:[-2,0,0,""]};
  function viFeriados(hoje){var o=[],y=+hoje.slice(0,4),fim=viSoma(hoje,365);[y,y+1].forEach(function(a){VI_FERIADOS.forEach(function(f){var dia=typeof f[2]==="number"?viSoma(viPascoa(a),f[2]):a+"-"+f[2],s=new Date(dia+"T12:00:00Z").getUTCDay(),e=VI_EMENDA[s],ida=viSoma(dia,e[0]),volta=viSoma(dia,e[1]);if(viDias(hoje,ida)<3||dia>fim)return;
      o.push({k:a+"-"+f[0],nome:f[1],dia:dia,ida:ida,volta:volta,emenda:e[2],nota:f[0]==="carnaval"?"segunda e terça costumam ser ponto facultativo":e[3]||(f[0]==="nove-julho"?"feriado só no estado de São Paulo":""),fds:(s===0||s===6)&&f[0]!=="natal"&&f[0]!=="ano-novo",abre:viDias(hoje,volta)>330?viSoma(volta,-330):null})})});
    return o.sort(function(a,b){return a.dia<b.dia?-1:1})}
  function viFerBusca(d,f){return {origem:d.origem,destino:d.destino,ida:f.ida,volta:f.volta,adultos:+d.adultos,criancas:+d.criancas,bebes:+d.bebes}}
  function viFerLeitura(leituras,chave,agora){var l=(leituras||[]).filter(function(p){return p.tipo==="feriado"&&p.chave===chave}).sort(function(a,b){return Date.parse(b.em)-Date.parse(a.em)}),p=l.filter(function(x){return x.estado==="ok"||x.estado==="vazio"})[0]||null,t=l[0]||null;
    return {u:p&&p.estado==="ok"&&p.menor!=null?p:null,vazio:!!p&&p.estado==="vazio",ult:p?Date.parse(p.em):0,tentou:t?Date.parse(t.em):0,lendo:!!t&&t.estado==="andamento"&&agora-Date.parse(t.em)<3*6e4}}
  function viFerFila(destinos,leituras,agora){var hoje=viBrasilia(agora).dia,fs=viFeriados(hoje).filter(function(f){return !f.fds&&!f.abre}),o=[],visto={};
    (destinos||[]).slice(0,VI_PLANO.destinos).forEach(function(d,i){fs.forEach(function(f){var b=viFerBusca(d,f),k=viChave(b);if(visto[k]||viConferir(b,hoje).length)return;visto[k]=1;var l=viFerLeitura(leituras,k,agora);if(l.lendo||l.tentou>l.ult&&agora-l.tentou<12*36e5)return;
      if(!l.ult||agora-l.ult>VI_PLANO.relerFeriado*864e5)o.push({busca:b,chave:k,novo:!l.ult,ult:l.ult,i:i,k:f.k})})});
    return o.sort(function(a,b){return a.novo!==b.novo?(a.novo?-1:1):a.novo?a.i-b.i||(a.busca.ida<b.busca.ida?-1:1):a.ult-b.ult})}
  function viFerQuedas(destinos,leituras,agora){var q=viFerQuadro(destinos,leituras,agora),r={},o=[];(destinos||[]).slice(0,VI_PLANO.destinos).forEach(function(d){var velho=d.avisado||{},n={};q.celulas.forEach(function(c){if(c.d!==d||c.f.abre)return;var ref=viN(velho[c.chave]);if(c.p==null){if(ref)n[c.chave]=ref;return}
      if(ref&&c.p<=ref*0.9){n[c.chave]=ref;o.push({d:d,f:c.f,chave:c.chave,de:ref,p:c.p,pct:Math.round((1-c.p/ref)*100)})}else n[c.chave]=ref?Math.max(ref,c.p):c.p});
      if(JSON.stringify(Object.keys(n).sort().map(function(k){return [k,n[k]]}))!==JSON.stringify(Object.keys(velho).sort().map(function(k){return [k,viN(velho[k])]})))r[d.id]=n});
    return {refs:r,quedas:o.sort(function(a,b){return b.pct-a.pct})}}
  function viFerAviso(x){return {titulo:"📉 "+x.d.nome+": passagem de feriado baixou "+x.pct+"%",corpo:"Passagens de ida e volta por "+viReais(x.p)+". Eram "+viReais(x.de)+".",url:"./#viagens/feriados",tag:"feriado-"+x.d.id.slice(0,8)+"-"+x.f.k}}
  function viFerQuadro(destinos,leituras,agora){var fs=viFeriados(viBrasilia(agora).dia),c=[];(destinos||[]).slice(0,VI_PLANO.destinos).forEach(function(d){fs.forEach(function(f){if(f.fds)return;var k=viChave(viFerBusca(d,f)),l=viFerLeitura(leituras,k,agora);c.push({d:d,f:f,chave:k,u:l.u,p:l.u?+l.u.menor:null,vazio:l.vazio,lendo:l.lendo,falhou:!l.ult&&!l.lendo&&l.tentou>0})})});
    var ord=function(a,b){return (a.p==null)-(b.p==null)||(a.p||0)-(b.p||0)||(a.f.dia<b.f.dia?-1:a.f.dia>b.f.dia?1:0)};c.sort(ord);
    return {feriados:fs,celulas:c,melhor:c.length&&c[0].p!=null?c[0]:null,lidos:c.filter(function(x){return x.u||x.vazio}).length,total:c.filter(function(x){return !x.f.abre}).length}}
  function viLugar(t){t=String(t||"").replace(/[\u0000-\u001F\u007F]+/g," ").replace(/\s+/g," ").trim();return t.length>=2&&t.length<=120&&/[A-Za-z\u00C0-\u024F]{2}|\d{5}-?\d{3}/.test(t)&&!/[<>{}]|https?:|www\./i.test(t)&&viEnviavel(t)?t:null}
  function viEnviavel(t){try{encodeURIComponent(t);return true}catch(e){return false}}   /* emoji cortado ao meio não vai para endereço */
  function viHoteis(j){var vis={};return ((j&&j.properties)||[]).map(function(x){var t=x&&x.total_rate&&viN(x.total_rate.extracted_lowest),am=(Array.isArray(x&&x.amenities)?x.amenities:[]).join("|"),pr=(Array.isArray(x&&x.prices)?x.prices:[])[0]||{};if(!(t>0)||!x.name)return null;
      return {n:String(x.name).slice(0,100),t:viR2(+t),d:x.rate_per_night&&viN(x.rate_per_night.extracted_lowest)>0?viR2(+x.rate_per_night.extracted_lowest):null,nota:viN(x.overall_rating)>0?Math.round(x.overall_rating*10)/10:null,av:viN(x.reviews)>0?Math.round(x.reviews):null,est:viN(x.extracted_hotel_class)>0?+x.extracted_hotel_class:null,casa:/vacation rental/i.test(x.type||""),canc:x.free_cancellation===true,
        tem:[[/free breakfast|caf[ée] da manh[ãa] (gr[áa]tis|inclu)/i,"café da manhã"],[/free parking|estacionamento gr[áa]tis/i,"estacionamento grátis"],[/\bpool|piscina/i,"piscina"],[/kid-friendly|crian[çc]a/i,"bom para crianças"],[/kitchen|cozinha/i,"cozinha"]].filter(function(y){return y[0].test(am)}).map(function(y){return y[1]}),
        quem:pr.source?String(pr.source).slice(0,40):null,url:/^https:\/\/[^\s"<>]{4,480}$/.test(x.link||"")?x.link:null}}).filter(function(x){if(!x||vis[x.n])return false;return vis[x.n]=true}).sort(function(a,b){return a.t-b.t}).slice(0,20)}
  function viPernasDe(v){var c=(v.pref||{}).comprado||{},w=c.volta||{},f=function(k,dia,x,de,para){return {k:k,dia:dia,sai:/^\d\d:\d\d$/.test(x.sai||"")?x.sai:"",chega:x.chega||"",mais:!!(x.sai&&x.chega&&x.chega<x.sai),de:x.de||de,para:x.para||para,cia:x.cia||c.cia||[],voo:x.voo||[]}};
    return [f("ida",v.ida,c,(v.origem||[])[0],(v.destino||[])[0])].concat(v.volta?[f("volta",v.volta,w,c.para||(v.destino||[])[0],c.de||(v.origem||[])[0])]:[])}
  function viCheckin(p,agora){var r=viCiaRef((p.cia||[])[0]);if(!r)return {estado:"sem",ref:null};var t=Date.parse(p.dia+"T"+(p.sai||"23:59")+":00-03:00"),a=t-r.abre*36e5,z=p.sai?t-r.fecha*6e4:Date.parse(p.dia+"T00:00:00-03:00"),q=function(ms){var x=new Date(ms-3*36e5).toISOString();return {dia:x.slice(0,10),h:x.slice(11,16)}};
    return {estado:agora<a?"antes":agora<z?"aberto":"fechado",abre:q(a),fecha:p.sai?q(z):null,ref:r}}
  function viLembretes(v,agora,feito){if(v.estado!=="comprada")return [];var b=viBrasilia(agora),ja=(v.avisado||{}).viagem||{},nome=String(v.titulo).replace(/ em \d\d\/\d\d$/,""),o=[],url="./#viagens/v/"+v.id;feito=feito||{};if(b.hora<7||b.hora>=22)return o;
    viPernasDe(v).forEach(function(p){var c=viCheckin(p,agora),m=p.dia+" "+p.sai;if(c.estado!=="aberto"||feito["ck_"+p.k]||ja[p.k]===m)return;o.push({k:p.k,marca:m,titulo:("🎫 Check-in aberto: "+(p.k==="volta"?"volta de ":"")+nome).slice(0,140),corpo:"Já dá para fazer o check-in na "+c.ref.nome+". O RAC tem o link e o código da reserva.",url:url,tag:"viagem-"+v.id+"-"+p.k})});
    if(viSoma(b.dia,1)===v.ida&&ja.vespera!==v.ida)o.push({k:"vespera",marca:v.ida,titulo:("🧳 "+nome+": está chegando").slice(0,140),corpo:"Confira no RAC a hora de sair, os documentos e as malas.",url:url,tag:"viagem-"+v.id+"-vespera"});return o}
  function viParecerEntrada(v,voo,serie,faixa,hoje,hist){var dias=viDias(hoje,v.ida),l=["Viagem de "+(voo?voo.de:v.origem.join(" ou "))+" para "+v.destino.join(" ou ")+", ida "+v.ida+(v.volta?", volta "+v.volta:", só ida")+", "+viQuem(v)+".","Faltam "+dias+" dias para a ida.","Preço de hoje para o grupo: "+viReais(voo&&voo.p)+(voo?" ("+voo.cia.join(" e ")+")":"")+"."];
    var s=(serie||[]).filter(function(x){return x&&viN(x[1])>0});
    if(s.length>1){var vs=s.map(function(x){return x[1]}),u=vs[vs.length-1],d7=vs[Math.max(0,vs.length-8)];l.push("Últimos "+s.length+" dias destas datas (1 adulto): menor "+viReais(Math.min.apply(null,vs))+", maior "+viReais(Math.max.apply(null,vs))+", há 7 dias "+viReais(d7)+", último "+viReais(u)+".")}
    var tp=viTipico(v,voo,hist);if(tp)l.push("Faixa que o Google considera normal para estas datas, no total do grupo: de "+viReais(tp.de)+" a "+viReais(tp.ate)+". O preço de hoje está "+{abaixo:"abaixo dela",piso:"dentro dela, perto do menor valor",normal:"dentro dela",acima:"acima dela"}[tp.nivel]+".");
    if(faixa)l.push("No ano, a rota: tarifa por adulto e trecho hoje "+viReais(viTrecho(voo.p,v))+"; menor "+viReais(faixa.menor)+", 10% mais baratas até "+viReais(faixa.otimo)+", 25% até "+viReais(faixa.bom)+", meio "+viReais(faixa.meio)+", 25% mais caras acima de "+viReais(faixa.caro)+". Faixa de hoje: "+VI_FAIXA[faixa.faixa].n+" (percentil "+faixa.pct+").");
    if(viN(v.alvo)>0)l.push("Preço-alvo do dono: "+viReais(v.alvo)+".");return l.join("\n")}
export { viVoos, viVooId, viGuardar, viVendas, viDetalhes, viDetalheDe, viPorDetalhe, viConferir, viMelhores, viFalta, viSerieGoogle, viPorDia, viProxima, viAviso, viPendente, viAvisoTexto, viChave, viCalChave, viCalFaixa, viCalCobre, viCalendario, viNoites, viFerFila, viFerQuedas, viFerAviso, viSobra, viFerParte, viLugar, viHoteis, viLembretes, viParecerEntrada, viFaixa, viTrecho, viPar, viBrasilia, VI_PLANO };
