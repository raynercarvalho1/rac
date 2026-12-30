// GERADO de nucleo.js por scripts/nucleo_servidor.mjs. Não edite aqui: mude o núcleo e rode o script.
/* eslint-disable */
// deno-lint-ignore-file
// @ts-nocheck
  function norm(t){return String(t||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase()}
  function somaDiasISO(iso,n){var d=new Date(iso+"T12:00:00Z");d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)}
  var CT_TIPOS=[["energia","Energia","⚡"],["agua","Água","💧"],["gas","Gás","🔥"],["internet","Internet","📶"],["telefone","Celular e telefone","📱"],["condominio","Condomínio","🏢"],
    ["moradia","Aluguel ou financiamento","🏠"],["seguro","Seguro","🛡️"],["assinatura","Assinatura","🔁"],["escola","Escola","🎒"],["imposto","Imposto ou taxa","🏛️"],["outro","Outra conta","📄"]];
  function ctTipo(k){for(var i=0;i<CT_TIPOS.length;i++)if(CT_TIPOS[i][0]===k)return {k:k,n:CT_TIPOS[i][1],ico:CT_TIPOS[i][2]};return {k:"outro",n:"Outra conta",ico:"📄"}}
  function ctMesOk(m){return /^\d{4}-(0[1-9]|1[0-2])$/.test(String(m||""))}
  function ctValor(v){if(v===""||v==null)return null;
    if(typeof v!=="number"&&!/\d/.test(String(v)))return null;
    var n=typeof v==="number"?v:Number(String(v).replace(/[^\d,.-]/g,"").replace(/\.(?=\d{3}(\D|$))/g,"").replace(",","."));
    return isFinite(n)&&n>=0&&n<1e7?Math.round(n*100)/100:null}
  function ctNorm(raw){var o=raw&&typeof raw==="object"&&!Array.isArray(raw)?raw:{},ids={},contas=[],pag={};
    (Array.isArray(o.contas)?o.contas:[]).forEach(function(c){if(!c||typeof c!=="object")return;var id=String(c.id||"").slice(0,40),nome=String(c.nome||"").replace(/\s+/g," ").trim().slice(0,80);
      if(!id||id.indexOf("|")>=0||!nome||ids[id])return;ids[id]=1;var dia=Math.round(+c.dia);
      contas.push({id:id,nome:nome,tipo:ctTipo(c.tipo).k,dia:dia>=1&&dia<=31?dia:10,valor:ctValor(c.valor),auto:!!c.auto,ativa:c.ativa!==false,desde:ctMesOk(c.desde)?c.desde:"2000-01"})});
    var P=o.pag&&typeof o.pag==="object"&&!Array.isArray(o.pag)?o.pag:{};
    Object.keys(P).forEach(function(k){var m=/^(.+)\|(\d{4}-\d{2})$/.exec(k),p=P[k];if(!m||!ids[m[1]]||!ctMesOk(m[2])||!p||typeof p!=="object")return;var v=ctValor(p.v);
      pag[k]={v:v==null?0:v,em:/^\d{4}-\d{2}-\d{2}$/.test(String(p.em||""))?p.em:m[2]+"-01"}});
    return {contas:contas,pag:pag}}
  function ctUltimoDia(mes){return new Date(Date.UTC(+mes.slice(0,4),+mes.slice(5,7),0)).getUTCDate()}
  function ctVenc(dia,mes){return mes+"-"+("0"+Math.min(dia,ctUltimoDia(mes))).slice(-2)}
  function ctMesSoma(mes,n){var a=+mes.slice(0,4),m=+mes.slice(5,7)-1+n;a+=Math.floor(m/12);m=((m%12)+12)%12;return a+"-"+("0"+(m+1)).slice(-2)}
  function ctDias(a,b){return Math.round((Date.parse(b+"T12:00:00Z")-Date.parse(a+"T12:00:00Z"))/864e5)}
  var CT_ORDEM={atrasada:0,hoje:1,perto:2,aberta:3,debito:4,paga:5};
  function ctMes(raw,mes,hoje){var d=ctNorm(raw),itens=[],t={previsto:0,pago:0,aberto:0,atrasadas:0,semValor:0,pagas:0,n:0};
    d.contas.forEach(function(c){var k=c.id+"|"+mes,p=d.pag[k]||null;if(!p&&(!c.ativa||c.desde>mes))return;
      var venc=ctVenc(c.dia,mes),dias=ctDias(hoje,venc),sit=p?"paga":c.auto?"debito":dias<0?"atrasada":dias===0?"hoje":dias<=3?"perto":"aberta",valor=p?p.v:c.valor;
      itens.push({conta:c,mes:mes,chave:k,venc:venc,dias:dias,situacao:sit,pago:p,valor:valor,estimado:!p&&valor!=null});
      t.n++;if(p){t.pagas++;t.pago+=p.v}else{if(valor==null)t.semValor++;else t.aberto+=valor;if(sit==="atrasada")t.atrasadas++}
      if(valor!=null)t.previsto+=valor});
    itens.sort(function(a,b){return CT_ORDEM[a.situacao]-CT_ORDEM[b.situacao]||a.venc.localeCompare(b.venc)||a.conta.nome.localeCompare(b.conta.nome)});
    ["previsto","pago","aberto"].forEach(function(x){t[x]=Math.round(t[x]*100)/100});
    return {mes:mes,itens:itens,total:t}}
  function ctAgenda(raw,hoje){var mes=String(hoje).slice(0,7),out=[];
    [ctMesSoma(mes,-1),mes,ctMesSoma(mes,1)].forEach(function(m){ctMes(raw,m,hoje).itens.forEach(function(i){if(i.situacao==="paga"||i.situacao==="debito")return;
      out.push({id:"conta|"+i.chave,data:i.venc,t:i.conta.nome,sub:"conta da casa"+(i.valor!=null?" · "+(i.estimado?"cerca de ":"")+hojeReais(i.valor):""),valor:i.valor,estimado:i.estimado})})});
    return out}
  var MED_QUEM=[["casa","Casa (todos)"],["rayner","Rayner"],["fernanda","Fernanda"],["olivia","Olivia"],["eddie","Eddie"]];
  var MED_AVISO_DIAS=30;
  function medRotulo(lista,k){for(var i=0;i<lista.length;i++)if(lista[i][0]===k)return lista[i][1];return ""}
  function medDias(a,b){return Math.round((Date.parse(b+"T12:00:00Z")-Date.parse(a+"T12:00:00Z"))/864e5)}
  function medValidade(m,hoje){var v=m&&String(m.validade||"").slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(v))return {estado:"sem",dias:null};
    var d=medDias(hoje,v);return {estado:d<0?"vencido":d<=MED_AVISO_DIAS?"vence":"ok",dias:d}}
  function medAtivo(m){return !!m&&(m.situacao==="guardado"||m.situacao==="em_uso"||!m.situacao)}
  var ASS_RITMOS={mensal:[1,"Mensal","por mês"],bimestral:[2,"A cada 2 meses","a cada 2 meses"],trimestral:[3,"Trimestral","por trimestre"],semestral:[6,"Semestral","por semestre"],anual:[12,"Anual","por ano"]};
  var ASS_MOEDAS=["BRL","USD","EUR"];
  function assDia(d){return /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(String(d||""))?String(d):null}
  function assMoeda(m){return ASS_MOEDAS.indexOf(m)>=0?m:"BRL"}
  function assDinheiro(v,m){return ({BRL:"R$",USD:"US$",EUR:"€"})[assMoeda(m)]+"\u00a0"+Number(v).toFixed(2).replace(".",",").replace(/\B(?=(\d{3})+(?!\d))/g,".")}
  function assRoda(data,meses,hoje){var d=data,n=0;while(hoje&&d<hoje&&n<600){n++;d=coMaisMeses(data,meses*n)}return d}
  function assNorm(raw){var o=raw&&typeof raw==="object"&&!Array.isArray(raw)?raw:{},ids={},itens=[];function txts(l,n){return (Array.isArray(l)?l:[]).filter(function(x){return typeof x==="string"&&x}).slice(-n)}
    (Array.isArray(o.itens)?o.itens:[]).forEach(function(i){if(!i||typeof i!=="object")return;var id=String(i.id||"").slice(0,120),nome=String(i.nome||"").replace(/\s+/g," ").trim().slice(0,60);if(!id||!nome||ids[id])return;ids[id]=1;
      var vistos={},pagos=(Array.isArray(i.pagos)?i.pagos:[]).map(function(p){var v=ctValor(p&&p.valor),d=assDia(p&&p.data);return v>0&&d&&p.id?{id:String(p.id),data:d,valor:v,moeda:assMoeda(p.moeda)}:null}).filter(function(p){if(!p||vistos[p.id])return false;vistos[p.id]=1;return true})
        .sort(function(a,b){return b.data.localeCompare(a.data)});
      itens.push({id:id,nome:nome,chaves:txts(i.chaves,20),valor:ctValor(i.valor)||null,moeda:assMoeda(i.moeda),ritmo:ASS_RITMOS[i.ritmo]?i.ritmo:"mensal",supos:!!i.supos,proxima:assDia(i.proxima),avisar:i.avisar!==false,
        estado:i.estado==="encerrada"?"encerrada":"ativa",desde:assDia(i.desde),encerradaEm:i.estado==="encerrada"?assDia(i.encerradaEm):null,pagos:pagos})});
    return {itens:itens,aceitos:txts(o.aceitos,200),fora:txts(o.fora,400)}}
  function assProxima(i,hoje){return i&&i.estado==="ativa"&&i.proxima?assRoda(i.proxima,ASS_RITMOS[i.ritmo][0],hoje):null}
  function assAgenda(raw,hoje){var out=[],lim=maisDiasLocal(hoje,62);assNorm(raw).itens.forEach(function(i){var p=i.avisar?assProxima(i,hoje):null,n=0,ini=p;
      while(p&&p<=lim&&n<4){out.push({id:"ass|"+i.id+"|"+p,data:p,t:i.nome,sub:"renovação da assinatura"+(i.valor>0?" · "+assDinheiro(i.valor,i.moeda):"")});n++;p=coMaisMeses(ini,ASS_RITMOS[i.ritmo][0]*n)}});return out}
  function medAgenda(itens,hoje){var out=[];
    (itens||[]).forEach(function(m){if(!medAtivo(m))return;var v=medValidade(m,hoje);if(v.estado!=="vencido"&&v.estado!=="vence")return;if(v.dias<-MED_AVISO_DIAS)return;
      var q=medRotulo(MED_QUEM,m.quem);out.push({id:"med|"+m.id,data:String(m.validade).slice(0,10),t:m.nome,sub:"validade do remédio"+(q&&m.quem!=="casa"?" · "+q:""),quem:m.quem})});
    return out.sort(function(a,b){return a.data.localeCompare(b.data)})}
  function hojeReais(v){v=Math.round((+v||0)*100)/100;var s=Math.abs(v).toFixed(2).split("."),i=s[0].replace(/\B(?=(\d{3})+(?!\d))/g,".");return (v<0?"-":"")+"R$ "+i+","+s[1]}
  function hojeDias(de,ate){return Math.round((Date.parse(ate+"T12:00:00Z")-Date.parse(de+"T12:00:00Z"))/864e5)}
  var PRI_VALIDADE_CALC=10,PRI_NIVEL_HOJE={urgente:"alta",importante:"média",informativo:"baixa"};
  function regPendFeita(r,campo){var d=r&&r.dados||{},p=(d.pend||{})[campo],v=campo==="p"?r&&r.proxima:campo==="v"?d.vigenciaFim:d.garantiaAte;return !!(p&&v&&p.data===String(v).slice(0,10))}
  function priFollowup(c,hoje){var nada={estado:"nenhum",data:null,dias:null,desde:null};
    if(!c||c.coluna!=="candidatei"||c.followup||c.resultado)return nada;
    var d=String((c.datas||{}).candidatei||"").slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(d))return nada;
    var data=String(c.followupEm||"").slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(data))data=somaDiasISO(d,5);
    var dias=hojeDias(hoje,data);return {estado:dias<-PRI_VALIDADE_CALC?"sem_retorno":"ativo",data:data,dias:dias,desde:d}}
  function coMaisMeses(iso,n){var y=+iso.slice(0,4),m=+iso.slice(5,7)-1+n,d=+iso.slice(8,10);y+=Math.floor(m/12);m=((m%12)+12)%12;var fim=new Date(Date.UTC(y,m+1,0)).getUTCDate();
    return y+"-"+(m<9?"0":"")+(m+1)+"-"+(Math.min(d,fim)<10?"0":"")+Math.min(d,fim)}
  function lembFim(l){if(!l.hora||!l.dur)return "";var m=(+l.hora.slice(0,2)*60+ +l.hora.slice(3)+l.dur)%1440;return ("0"+Math.floor(m/60)).slice(-2)+":"+("0"+m%60).slice(-2)}
  function lembSub(l){return "lembrete"+(l.hora?" · "+(lembFim(l)?l.hora+" às "+lembFim(l):"às "+l.hora):"")+(l.obs?" · "+String(l.obs).replace(/\s+/g," ").slice(0,80):"")}
  function lembAvisoCorpo(l,hoje){var n=hojeDias(hoje,l.data);return (n===0?"Hoje":n===1?"Amanhã":dataBRDe(l.data).slice(0,5))+(l.hora?" às "+l.hora:"")}
  function maisDiasLocal(iso,n){var d=new Date(iso+"T12:00:00");d.setDate(d.getDate()+n);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
  function dataBRDe(iso){var p=String(iso).split("-");return p[2]+"/"+p[1]+"/"+p[0]}
  function reaisDe(v){return v.toLocaleString("pt-BR",{style:"currency",currency:"BRL"})}
  function mbaAulasDe(mba,links){var L=links||{};return ((mba||{}).aulas||[]).map(function(a){return Object.assign({},a,{link:L[a.id]||a.link||""})}).sort(function(a,b){return (a.data+a.hora).localeCompare(b.data+b.hora)})}
  function mbaAvalsDe(mba,feito,hoje){var f=feito||{};return ((mba||{}).avaliacoes||[]).map(function(a){return Object.assign({},a,{feita:!!f["av:"+a.id],vencida:a.ate<hoje})}).sort(function(a,b){return a.ate.localeCompare(b.ate)})}
  function mbaFinDe(mba,feito,hoje){var F=(mba||{}).financeiro;if(!F||!(F.parcelas||[]).length)return null;var f=feito||{};
    var ps=F.parcelas.map(function(p){return Object.assign({},p,{paga:!!f["pg:"+p.k],atrasada:!f["pg:"+p.k]&&p.venc<hoje})});
    var abertas=ps.filter(function(p){return !p.paga});
    return {F:F,ps:ps,pagas:ps.length-abertas.length,prox:abertas[0]||null,atrasadas:abertas.filter(function(p){return p.atrasada}),
      pago:ps.filter(function(p){return p.paga}).reduce(function(s,p){return s+p.v},0),falta:abertas.reduce(function(s,p){return s+p.v},0)}}
  function agendaItens(e){
    var hoje=e.hoje,ev=[],regs=e.regs||[],FAM=e.fam||{},ICO=e.ico||{},visto={};
    function add(data,t,sub,tipo,href,extra){if(data)ev.push(Object.assign({data:String(data).slice(0,10),t:t,sub:sub||"",tipo:tipo,href:href||""},extra||{}))}
    regs.forEach(function(r){var F=FAM[r.quem];if(!F)return;var k=r.quem+"|"+r.tipo,tipo=F.veic?"veiculo":F.docs?"docs":"familia",href=F.veic?"#veiculos/"+r.quem:F.docs?"#documentos":"#"+r.quem,d=r.dados||{};
      /* vale só o registro mais novo de cada tipo: um mais novo sem "próxima" (ex.: revisão feita) substitui o aviso do anterior. Os do mesmo dia com outro nome valem juntos
         (duas vacinas tomadas no mesmo dia são duas próximas doses); a data que a pessoa já respondeu (regPendFeita) não avisa mais */
      function vale(c){var K=k+c,v=visto[K],n=norm(r.titulo);if(!v){v=visto[K]={d:r.data,t:{}};v.t[n]=1;return true}if(v.d!==r.data||v.t[n])return false;v.t[n]=1;return true}
      function com(c){return Object.assign({rc:c},ex)}
      var ex={reg:r,ico:ICO[r.quem],pre:F.n},cv=d.cicloVida&&d.cicloVida.estado,fechado=cv==="resolvido"||cv==="arquivado";
      /* registro finalizado ou arquivado (botão Finalizar da tela da família) não gera mais aviso de próxima data, fim de vigência nem garantia; segue valendo como o mais novo do tipo */
      if(fechado){vale("p");vale("v");vale("g");return}
      if(vale("p")){if(r.proxima&&r.proxima>=maisDiasLocal(hoje,-60)&&!regPendFeita(r,"p"))add(r.proxima,r.titulo,F.n+" · "+e.tipoInfo(r.tipo)[1]+(r.proxima<hoje?" · estava previsto para "+dataBRDe(r.proxima):""),tipo,href,com("p"))}
      if(d.vigenciaFim&&vale("v")&&!regPendFeita(r,"v"))add(d.vigenciaFim,"Fim do "+r.titulo,F.n+" · renovar antes",tipo,href,com("v"));
      if(d.garantiaAte&&d.garantiaAte>=hoje&&vale("g")&&!regPendFeita(r,"g"))add(d.garantiaAte,"Fim da garantia de "+r.titulo,F.n,tipo,href,com("g"))});
    /* rede em Sorocaba: contatos de RH com os posts sem olhar há 7 dias ou mais viram um lembrete só */
    var rede=regs.filter(function(r){return r.quem==="rede"&&r.tipo==="contato"}),atras=rede.filter(function(r){var v=(r.dados||{}).visto;return !v||String(v).slice(0,10)<=maisDiasLocal(hoje,-7)});
    if(atras.length)add(hoje,"Olhar os posts de "+atras.length+(atras.length===1?" contato":" contatos")+" de RH",atras.slice(0,4).map(function(r){return r.titulo+" ("+r.valor+")"}).join(", ")+(atras.length>4?"…":""),"carreira","#rede",{ico:"🤝",pre:"Rede",prazo:"calculado"});
    /* IPVA de SP: vence em janeiro pelo final da placa (cota única com desconto ou 1ª parcela); aparece de novembro até quitar.
       Some quando houver um registro "Licenciamento e impostos" com IPVA do ano. */
    var ano=+hoje.slice(0,4)+(+hoje.slice(5,7)>=11?1:0),dIpva=ano+"-01-09";
    if(dIpva>=maisDiasLocal(hoje,-60)&&dIpva<=maisDiasLocal(hoje,75))Object.keys(FAM).forEach(function(q){var F=FAM[q];if(!F.veic||/antigo/i.test(F.n))return;
      if(regs.some(function(r){return r.quem===q&&r.tipo==="documento"&&/ipva/i.test(r.titulo||"")&&(String(r.titulo).indexOf(String(ano))>=0||r.data>=(ano-1)+"-12-01")}))return;
      add(dIpva,"IPVA "+ano,F.n+" · vence em janeiro conforme o final da placa · veja a data na Sefaz-SP","veiculo","https://portal.fazenda.sp.gov.br/servicos/ipva",{ext:true,ico:ICO[q],pre:F.n,ipva:ano,iq:q})});
    if(e.dono){
      (e.aulas||[]).forEach(function(a){if(a.data>=hoje)add(a.data,a.t,"aula às "+a.hora+(a.prof?" · "+a.prof:""),"mba","#mba",{pre:"Aula"})});
      (e.avals||[]).forEach(function(a){if(!a.feita)add(a.ate,a.t+(a.disc?" ("+a.disc+")":""),"responder a avaliação do MBA","mba",a.link||"#mba",{ext:!!a.link,pre:"Responder",mk:a.id?"av:"+a.id:null})});
      if(e.fin)e.fin.ps.forEach(function(q){if(!q.paga)add(q.venc,q.n,"boleto do MBA · "+reaisDe(q.v),"mba","#mba",{pre:"Boleto",mk:q.k?"pg:"+q.k:null})});
      /* Finanças: contas da casa ainda não pagas (NUCLEO.ctAgenda; só o dono) */
      (e.contas||[]).forEach(function(c){add(c.data,c.t,c.sub,"financas","#financas",{id:c.id,pre:"Conta",ico:"💳"})});
      /* Assinaturas confirmadas: a próxima renovação (NUCLEO.assAgenda; só o dono) */
      (e.assinaturas||[]).forEach(function(a){add(a.data,a.t,a.sub,"financas","#assinaturas",{id:a.id,pre:"Renovação",ico:"🔁"})});
      /* Remédios em casa: validade nos próximos 30 dias ou vencida (NUCLEO.medAgenda; dono e casa) */
      (e.remedios||[]).forEach(function(m){add(m.data,m.t,m.sub,"remedio","#remedios",{id:m.id,pre:"Validade",ico:"💊"})});
      (e.aniversarios||[]).forEach(function(x){if(e.niverTodos||x.dias<=7||(x.fav&&x.dias<=30))add(maisDiasLocal(hoje,x.dias),x.nome,"aniversário"+(x.fav?" · marcado":""), "niver","#aniversarios",{pre:"Aniversário de"})});
      (e.lembretes||[]).forEach(function(l){if(!l.feito)add(l.data,l.t,lembSub(l),"lembrete","",{lembrete:l})});
      /* carreira: 5 dias depois de se candidatar sem resposta, hora do follow-up. É um prazo CALCULADO (priFollowup): vale até 10 dias depois de vencer;
         depois vira "sem retorno" (só apresentação: o resultado real da candidatura não é tocado). Resultado preenchido ou follow-up feito: nada. */
      (e.candidaturas||[]).forEach(function(c){var f=priFollowup(c,hoje);if(f.estado==="nenhum")return;
        var ex={pre:"Follow-up",prazo:"calculado",acao:"followup",cid:c.id,id:"cand:"+c.id},t=c.t+(c.e?" · "+c.e:"");
        if(f.estado==="sem_retorno")add(f.data,t,"sem retorno · candidatura de "+dataBRDe(f.desde),"carreira","#carreira/editar/"+c.id,Object.assign(ex,{pre:"Sem retorno",prazo:"informativo",semRetorno:true}));
        else add(f.data,t,"candidatura de "+dataBRDe(f.desde),"carreira","#carreira/editar/"+c.id,ex)});
      if(!e.ultimoBackup||e.ultimoBackup<maisDiasLocal(hoje,-30))add(hoje,"Baixar um backup do site",e.ultimoBackup?"o último foi em "+dataBRDe(e.ultimoBackup):"nunca foi feito","sistema","#sistema",{prazo:"calculado"});
      /* o backup automático de domingo (no cofre privado do servidor): se o mais novo tiver mais de 9 dias, alguma coisa parou */
      if(e.backup&&e.backup.lido){var ult=e.backup.ultimo;if(!ult||ult<maisDiasLocal(hoje,-9))add(hoje,"O backup automático de domingo não rodou",ult?"o último é de "+dataBRDe(ult):"ainda não há nenhum no servidor","sistema","#sistema",{prazo:"calculado"})}}
    /* no mesmo dia, os compromissos com hora em ordem de hora, depois do que é do dia inteiro */
    function hh(x){return x.lembrete&&x.lembrete.hora||""}return ev.sort(function(a,b){return a.data.localeCompare(b.data)||hh(a).localeCompare(hh(b))})}
  var AGA_FAM={eddie:{n:"Eddie"},olivia:{n:"Olivia"},civic:{n:"Civic",veic:true},moto:{n:"Moto",veic:true},docs:{n:"Documentos",docs:true}};   /* igual a FAM (js/fonte-familia.js); há teste */
  function agendaAvisoTexto(e){var p=String(e.sub||"").split(" · "),x=e.pre||"";
    if(e.tipo==="familia"||e.tipo==="veiculo"||e.tipo==="docs")return x+": "+String(e.t).replace(/^Fim d/,"fim d");
    if(x==="Aula")return "MBA: "+p[0].replace(/^aula /,"aula "+e.t+" ");
    if(x==="Responder")return "MBA: responder "+e.t;
    if(x==="Boleto")return "MBA: boleto "+e.t+(p[1]?" ("+p[1]+")":"");
    if(e.tipo==="financas")return (x==="Renovação"?"Assinatura renova: ":"Conta: ")+e.t+(p[1]?" ("+p[1]+")":"");
    if(e.tipo==="remedio")return "Validade do remédio "+e.t+(p[1]?" ("+p[1]+")":"");
    if(e.tipo==="niver")return "Aniversário de "+e.t;
    if(e.lembrete)return e.t+(e.lembrete.hora?" às "+e.lembrete.hora:"");
    if(e.acao==="followup")return "Follow-up da candidatura: "+e.t;
    if(e.tipo==="sistema")return e.t+" (Sistema → Exportar tudo)";
    return e.t}
  function agendaDoBanco(o,de,ate,nivDias){var P=o.pessoal||{},hoje=o.hoje,f=P.mbaFeito||{},ano=+hoje.slice(0,4);
    var niver=(Array.isArray(P.aniversarios)?P.aniversarios:[]).map(function(b){var fim="-"+String(b.mes).padStart(2,"0")+"-"+String(b.dia).padStart(2,"0"),d=ano+fim;if(d<hoje)d=(ano+1)+fim;return {nome:b.nome,fav:b.fav,dias:hojeDias(hoje,d)}}).filter(function(b){return b.dias>=0&&b.dias<=nivDias});
    return agendaItens({hoje:hoje,dono:true,regs:(o.regs||[]).filter(function(r){return r.quem!=="rede"}),fam:AGA_FAM,tipoInfo:function(){return ["",""]},aulas:mbaAulasDe(P.mba,P.mbaLinks),avals:mbaAvalsDe(P.mba,f,hoje),fin:mbaFinDe(P.mba,f,hoje),
      contas:ctAgenda(P.contas,hoje),assinaturas:assAgenda(P.assinaturas,hoje),remedios:medAgenda(o.meds,hoje),aniversarios:niver,niverTodos:true,lembretes:P.lembretes,candidaturas:P.candidaturas,ultimoBackup:P.ultimoBackup}).filter(function(e){return !e.semRetorno&&e.data>=de&&e.data<=ate})}
  function agendaFinanceiro(e){return e.tipo==="financas"||e.pre==="Boleto"}
  function agendaAviso(o){o=o||{};return agendaDoBanco(o,maisDiasLocal(o.hoje,-7),maisDiasLocal(o.hoje,3),1).map(function(e){
        var r={data:e.data,t:agendaAvisoTexto(e).replace(/\u00a0/g," ")},h=e.ext?"#agenda":e.href;if(h)r.href="./"+h;if(e.reg||e.tipo==="remedio")r.casa=true;if(agendaFinanceiro(e))r.financeiro=true;return r})}
  function icsTexto(t){return String(t==null?"":t).replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g,"").replace(/\\/g,"\\\\").replace(/;/g,"\\;").replace(/,/g,"\\,").replace(/\r?\n/g,"\\n")}
  function icsDobrar(l){var out=[],atual="",n=0,max=75;Array.from(l).forEach(function(c){var p=c.codePointAt(0),b=p<128?1:p<2048?2:p<65536?3:4;if(n+b>max){out.push(atual);atual=" ";n=1}atual+=c;n+=b});out.push(atual);return out.join("\r\n")}
  function icsId(t){var a=5381,b=52711;for(var i=0;i<t.length;i++){var c=t.charCodeAt(i);a=(a*33^c)>>>0;b=(b*31^c)>>>0}return a.toString(36)+b.toString(36)}
  function agendaCalendario(o){o=o||{};var agora=new Date(o.agora).toISOString().replace(/[-:]|\.\d{3}/g,""),vistos={};
    var L=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//RAC//Agenda//PT-BR","CALSCALE:GREGORIAN","METHOD:PUBLISH","X-WR-CALNAME:RAC","X-WR-TIMEZONE:America/Sao_Paulo","REFRESH-INTERVAL;VALUE=DURATION:PT1H","X-PUBLISHED-TTL:PT1H"];
    agendaDoBanco(o,maisDiasLocal(o.hoje,-30),maisDiasLocal(o.hoje,365),365).forEach(function(e){if(agendaFinanceiro(e)||e.tipo==="sistema"||e.tipo==="remedio"||!/^\d{4}-\d{2}-\d{2}$/.test(e.data)||isNaN(Date.parse(e.data)))return;
      var hora=e.lembrete&&/^([01]\d|2[0-3]):[0-5]\d$/.test(String(e.lembrete.hora||""))?e.lembrete.hora:"",t=hora?String(e.t):agendaAvisoTexto(e).replace(/\u00a0/g," "),id=icsId(e.lembrete&&e.lembrete.id?"lembrete|"+e.lembrete.id:e.data+"|"+hora+"|"+t);   /* pelo id, mudar o compromisso move o evento em vez de criar outro */
      if(vistos[id])return;vistos[id]=1;L.push("BEGIN:VEVENT","UID:"+id+"@rac","DTSTAMP:"+agora);
      if(hora){var ini=Date.parse(e.data+"T"+hora+":00-03:00"),z=function(x){return new Date(x).toISOString().replace(/[-:]|\.\d{3}/g,"")};L.push("DTSTART:"+z(ini),"DTEND:"+z(ini+(e.lembrete.dur||30)*6e4))}
      else L.push("DTSTART;VALUE=DATE:"+e.data.replace(/-/g,""),"DTEND;VALUE=DATE:"+maisDiasLocal(e.data,1).replace(/-/g,""));
      if(e.lembrete&&e.lembrete.obs)L.push("DESCRIPTION:"+icsTexto(e.lembrete.obs));
      L.push("SUMMARY:"+icsTexto(t),"TRANSP:TRANSPARENT","END:VEVENT")});
    L.push("END:VCALENDAR");return L.map(icsDobrar).join("\r\n")+"\r\n"}
export { agendaAviso, agendaCalendario, lembAvisoCorpo };
