// GERADO de nucleo.js por scripts/nucleo_servidor.mjs. Não edite aqui: mude o núcleo e rode o script.
/* eslint-disable */
// deno-lint-ignore-file
// @ts-nocheck
  function norm(t){return String(t||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase()}
  function csvLinhas(txt,sep){sep=sep||",";var out=[],linha=[],campo="",q=false;txt=String(txt||"").replace(/^﻿/,"");
    for(var i=0;i<txt.length;i++){var c=txt[i];if(q){if(c==='"'){if(txt[i+1]==='"'){campo+='"';i++}else q=false}else campo+=c}
      else if(c==='"')q=true;else if(c===sep){linha.push(campo);campo=""}else if(c==="\n"||c==="\r"){if(c==="\r"&&txt[i+1]==="\n")i++;linha.push(campo);campo="";if(linha.length>1||linha[0])out.push(linha);linha=[]}else campo+=c}
    if(campo||linha.length){linha.push(campo);out.push(linha)}return out}
  var NAPPER_TIPOS={NURSING:"peito",BOTTLE:"mamadeira",NAP:"sono",CHANGED_DIAPER:"fralda",NIGHT_WAKING:"despertar",BED_TIME:"dormir",WOKE_UP:"acordar",PUMPING:"ordenha",MEDICINE:"remedio",SOLIDS:"papinha",TEMPERATURE:"temperatura",BATH:"banho"};
  function csvSep(txt){var l=String(txt||"").split(/[\r\n]/)[0];return l.indexOf(",")>=0?",":l.indexOf(";")>=0?";":l.indexOf("\t")>=0?"\t":","}
  var NAPPER_DURA=/^(NAP|NURSING|NIGHT_WAKING)$/;
  function napperLer(txt){
    var l=csvLinhas(txt,csvSep(txt));if(!l.length)return [];var cab=l[0].map(function(x){return x.trim().toLowerCase()}),ix={};cab.forEach(function(c,i){ix[c]=i});
    if(ix.category==null||ix.start==null)throw new Error("esse arquivo não parece uma exportação do Napper (faltam as colunas start e category)");
    function v(r,k){k=k.toLowerCase();var x=ix[k]==null?"":r[ix[k]];return x==null||x===""?null:x}
    function num(r,k){var x=v(r,k);x=x==null?NaN:+String(x).replace(",",".");return isFinite(x)?x:null}
    function dt(x){return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(x||"")&&!isNaN(Date.parse(x))}
    return l.slice(1).filter(function(r){return v(r,"category")&&dt(v(r,"start"))&&(v(r,"end")?dt(v(r,"end")):!NAPPER_DURA.test(v(r,"category")))}).map(function(r){
      var cat=v(r,"category"),d={};
      if(cat==="NURSING"){d.esq=num(r,"breastLeftSeconds");d.dir=num(r,"breastRightSeconds")}
      if(cat==="BOTTLE"){d.ml=num(r,"feedingAmount");d.leite=v(r,"bottleFeedingType")==="BREAST_MILK"?"materno":v(r,"bottleFeedingType")==="FORMULA"?"formula":null}
      if(cat==="CHANGED_DIAPER")d.conteudo=({WET:"xixi",DIRTY:"coco",MIXED:"xixi e coco"})[v(r,"diaperContent")]||null;
      if(cat==="PUMPING"){d.esq=num(r,"amountPumpedLeft");d.dir=num(r,"amountPumpedRight")}
      if(cat==="NAP"){d.como=v(r,"howBabySlept");d.acordou=v(r,"howBabyWoke")}
      if(cat==="TEMPERATURE")d.temp=num(r,"temperature");
      if(v(r,"comment"))d.obs=v(r,"comment");
      Object.keys(d).forEach(function(k){if(d[k]==null)delete d[k]});
      return {chave:"napper:"+cat+":"+v(r,"start")+":"+(v(r,"createdAt")||""),tipo:NAPPER_TIPOS[cat]||cat.toLowerCase(),inicio:v(r,"start"),fim:v(r,"end")||v(r,"start"),dados:d}})}
  function napperMedidas(txt){
    txt=String(txt||"");var l=csvLinhas(txt,csvSep(txt));if(l.length<2)return null;
    var cab=l[0].map(function(x){return norm(x).replace(/[^a-z]/g,"")}),out={};
    if(cab.some(function(c){return /pound|inch|lbs|ounce|libra|polegada/.test(c)}))return null;
    function col(re){for(var i=0;i<cab.length;i++)if(re.test(cab[i])&&!/unit|unidade|percent|created|updated/.test(cab[i]))return i;return -1}
    var cd=col(/^(date|data|day|dia|start|time|measuredat|measurementdate|datetime|timestamp)/),cp=col(/^(weight|peso|babyweight)/),ca=col(/^(height|length|altura|comprimento|estatura|babyheight)/),cc=col(/^(head|cabeca|perimetrocefalico|circumference)/),
      ct=col(/^(category|type|tipo|categoria|measurement|medida)/),cv=col(/^(value|valor|amount|quantity)/),cu=-1;cab.forEach(function(c,i){if(/^(unit|unidade)/.test(c))cu=i});
    if(cd<0||(cp<0&&ca<0&&cc<0&&(ct<0||cv<0)))return null;
    function n(v){v=String(v==null?"":v).trim();var m=/^(\d+(?:[.,]\d+)?)\s*(kg|g|cm|mm|m)?$/i.exec(v);return m?{v:parseFloat(m[1].replace(",",".")),u:(m[2]||"").toLowerCase()}:null}
    function dia(v){v=String(v||"").trim();var m=/^(\d{4}-\d{2}-\d{2})(?:$|[T ](.*)$)/.exec(v);if(!m||isNaN(Date.parse(m[1]))||new Date(m[1]+"T12:00:00Z").toISOString().slice(0,10)!==m[1])return null;
      if(m[2]&&/(Z|[+-]\d{2}:?\d{2})$/.test(m[2])){var d=new Date(v.replace(" ","T"));return isNaN(d)?null:new Date(d.getTime()-3*36e5).toISOString().slice(0,10)}return m[1]}
    function por(k,x,un){if(!x)return;var u=x.u||un||"",v=x.v;if(/^(lb|lbs|oz|in|inch)/.test(u)){out.__ruim=1;return}
      if(k==="peso"){if(u==="g"||(!u&&v>=1000))v=v/1000;if(v>=1&&v<=40)return Math.round(v*1000)/1000}
      else{if(u==="mm"||(!u&&v>=250))v=v/10;else if(u==="m"||(!u&&v<2))v=v*100;if(k==="altura"?v>=30&&v<=130:v>=25&&v<=60)return Math.round(v*10)/10}
      out.__ruim=1}
    l.slice(1).forEach(function(r){var d=dia(r[cd]);if(!d){if(r.join("").trim())out.__ruim=1;return}
      var un=cu>=0?String(r[cu]||"").trim().toLowerCase():"",o=out[d]||{};function p(k,i,u){var x=por(k,n(r[i]),u);if(x)o[k]=x}
      if(cp>=0)p("peso",cp,"");if(ca>=0)p("altura",ca,"");if(cc>=0)p("cabeca",cc,"");
      if(cp<0&&ca<0&&cc<0){var t=norm(r[ct]),k=/weight|peso/.test(t)?"peso":/head|cabec|cefal/.test(t)?"cabeca":/height|length|altura|compriment/.test(t)?"altura":null;if(k)p(k,cv,un)}
      if(o.peso||o.altura||o.cabeca)out[d]=o});
    if(out.__ruim)return null;
    var ds=Object.keys(out).sort();return ds.length?ds.map(function(d){return Object.assign({data:d},out[d])}):null}
  function napperArquivo(txt){
    var c=(csvLinhas(String(txt||"").slice(0,4000),csvSep(txt))[0]||[]).map(function(x){return x.trim().toLowerCase()}),ev;
    if(c.indexOf("category")>=0&&c.indexOf("start")>=0&&c.some(function(x){return /^(breastleftseconds|feedingamount|diapercontent|howbabyslept|bottlefeedingtype)$/.test(x)})){ev=napperLer(txt);return ev.length?{tipo:"registros",eventos:ev}:null}
    var m=napperMedidas(txt);if(!m)return null;var k={};m.forEach(function(x){["peso","altura","cabeca"].forEach(function(y){if(x[y])k[y]=1})});return {tipo:"medidas",medidas:m,certo:Object.keys(k).length>1}}
export { napperArquivo };
