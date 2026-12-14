/* Dia a Dia RAC — módulo carregado quando a seção abre. Sistema: backup e restauração, a régua e os cartões da Agenda (a página Agenda é js/agenda.js), busca global e a página Sistema.
   Usa as funções do núcleo (js/app.js), que ficam no escopo global. */
  /* ---------- zip sem dependências (para o backup) ---------- */
  var CRC=(function(){var t=[];for(var n=0;n<256;n++){var c=n;for(var k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
  function crc32(u){var c=0xFFFFFFFF;for(var i=0;i<u.length;i++)c=CRC[(c^u[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0}
  function zipCriar(arqs){
    var partes=[],dir=[],off=0,enc=new TextEncoder();
    arqs.forEach(function(a){var nome=enc.encode(a.nome),d=a.dados,crc=crc32(d),lh=new DataView(new ArrayBuffer(30));
      lh.setUint32(0,0x04034b50,true);lh.setUint16(4,20,true);lh.setUint16(6,0x0800,true);lh.setUint32(14,crc,true);lh.setUint32(18,d.length,true);lh.setUint32(22,d.length,true);lh.setUint16(26,nome.length,true);
      partes.push(lh.buffer,nome,d);
      var ch=new DataView(new ArrayBuffer(46));ch.setUint32(0,0x02014b50,true);ch.setUint16(4,20,true);ch.setUint16(6,20,true);ch.setUint16(8,0x0800,true);ch.setUint32(16,crc,true);ch.setUint32(20,d.length,true);ch.setUint32(24,d.length,true);ch.setUint16(28,nome.length,true);ch.setUint32(42,off,true);
      dir.push(ch.buffer,nome);off+=30+nome.length+d.length});
    var tam=dir.reduce(function(s,b){return s+(b.byteLength||b.length)},0),fim=new DataView(new ArrayBuffer(22));
    fim.setUint32(0,0x06054b50,true);fim.setUint16(8,arqs.length,true);fim.setUint16(10,arqs.length,true);fim.setUint32(12,tam,true);fim.setUint32(16,off,true);
    return new Blob(partes.concat(dir,[fim.buffer]),{type:"application/zip"})}
  function zipLer(u){
    var dv=new DataView(u.buffer,u.byteOffset,u.byteLength),e=u.length-22;while(e>=0&&dv.getUint32(e,true)!==0x06054b50)e--;if(e<0)return Promise.reject(new Error("não é um .zip"));
    var n=dv.getUint16(e+10,true),p=dv.getUint32(e+16,true),dec=new TextDecoder(),saida=[];
    for(var i=0;i<n;i++){var met=dv.getUint16(p+10,true),cs=dv.getUint32(p+20,true),nl=dv.getUint16(p+28,true),xl=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),lo=dv.getUint32(p+42,true);
      var nome=dec.decode(u.subarray(p+46,p+46+nl)),ini=lo+30+dv.getUint16(lo+26,true)+dv.getUint16(lo+28,true);saida.push({nome:nome,met:met,dados:u.subarray(ini,ini+cs)});p+=46+nl+xl+cl}
    return Promise.all(saida.map(function(a){if(a.met===0||/\/$/.test(a.nome))return a;
      return new Response(new Blob([a.dados]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer().then(function(b){a.dados=new Uint8Array(b);return a})}))}
  function baixarArquivo(blob,nome){var u=URL.createObjectURL(blob),a=h("a",{href:u,download:nome});document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(u);a.remove()},4000)}

  /* ---------- backup: exportar e restaurar ---------- */
  /* as tabelas pessoais vêm do núcleo (NUCLEO.SEG_TABELAS), as mesmas da Central de Segurança */
  var BKP_TABELAS=NUCLEO.SEG_TABELAS.map(function(d){return d.t});
  function lerTabela(t){var acc=[];function pag(de){return SB.from(t).select("*").range(de,de+999).then(function(r){if(r.error)throw new Error(t+": "+r.error.message);acc=acc.concat(r.data||[]);return (r.data||[]).length===1000?pag(de+1000):acc})}return Promise.resolve().then(function(){return pag(0)})}
  function paraCsv(l){if(!l.length)return "";var cols=[];l.forEach(function(r){Object.keys(r).forEach(function(k){if(cols.indexOf(k)<0)cols.push(k)})});
    function cel(v){if(v==null)return "";if(typeof v==="object")v=JSON.stringify(v);v=String(v);return /[";\n\r]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}
    return "﻿"+cols.join(";")+"\n"+l.map(function(r){return cols.map(function(c){return cel(r[c])}).join(";")}).join("\n")}
  /* pacote .zip (JSON + CSV e, se pedir, as fotos e PDFs). Os segredos saem antes (NUCLEO.segLimpar). */
  function exportarTudo(comAnexos,st){
    var enc=new TextEncoder(),arqs=[],man={versao:1,criado:new Date().toISOString(),dono:EU.id,site:"Dia a Dia RAC",tabelas:{},fora:[]},regs=[];
    return BKP_TABELAS.reduce(function(p,t){return p.then(function(){st("Lendo "+t+"…");return lerTabela(t).then(function(l0){
      var c=NUCLEO.segLimpar(t,l0),l=c.linhas;man.fora=man.fora.concat(c.fora);
      man.tabelas[t]=l.length;if(t==="registros"||t==="pedidos"||t==="compras_online_docs"||t==="notas_fiscais_docs"||t==="notas_fiscais_tentativas")regs=regs.concat(l);
      arqs.push({nome:"dados/"+t+".json",dados:enc.encode(JSON.stringify(l))},{nome:"dados/"+t+".csv",dados:enc.encode(paraCsv(l))})}).catch(function(e){var d=NUCLEO.segDef(t);man.tabelas[t]=d&&d.dep&&NUCLEO.segTabelaAusente(e.message)?"ainda não existe (migration "+d.dep+")":"não lida: "+e.message})})},Promise.resolve())
    .then(function(){
      if(!comAnexos)return;
      /* os anexos dos registros, dos pedidos (Alimentação) e os originais da Central de Compras, no mesmo caminho do cofre */
      var paths=[];regs.forEach(function(r){(r.arquivos||[]).forEach(function(a){if(a.path)paths.push(a.path)});if(typeof r.path==="string"&&r.sha256)paths.push(r.path);if(r.origem&&Array.isArray(r.docs))r.docs.forEach(function(a){if(a&&a.path)paths.push(a.path)})});paths=paths.filter(function(x,i){return paths.indexOf(x)===i});man.anexos=paths.length;
      var feitos=0;
      return paths.reduce(function(p,path){return p.then(function(){return SB.storage.from("familia").download(path).then(function(r){
        feitos++;st("Baixando anexos… "+feitos+" de "+paths.length);if(r.error||!r.data)return;
        return r.data.arrayBuffer().then(function(b){arqs.push({nome:"anexos/"+path,dados:new Uint8Array(b)})})})})},Promise.resolve())})
    .then(function(){
      arqs.unshift({nome:"manifesto.json",dados:enc.encode(JSON.stringify(man,null,1))},{nome:"LEIAME.txt",dados:enc.encode(
        "Backup do Dia a Dia RAC ("+man.criado+")\n\nCada tabela está em dados/ duas vezes: .json (para restaurar no site ou levar para outro banco) e .csv (abre no Excel).\n"+
        "anexos/ tem as fotos e PDFs dos registros, no mesmo caminho do cofre do Supabase.\nSenhas, chaves e tokens não entram no backup.\nPara restaurar: Segurança → Restaurar um backup, e escolha este .zip (nada é gravado sem a sua confirmação).\n")});
      st("Montando o arquivo…");
      baixarArquivo(zipCriar(arqs),"rac-backup-"+hojeISO()+(comAnexos?"-completo":"")+".zip");
      pessoalGravar("ultimoBackup",hojeISO());
      return man})}
  /* lê um backup (.json do formato 2 ou do servidor, ou o .zip) sem gravar nada: devolve o JSON no formato que NUCLEO.segLer entende
     e os anexos do .zip. Quem confere e grava é a Central de Segurança (js/seguranca.js), sempre depois da prévia e da confirmação. */
  function bkpLerArquivo(arquivo){
    return arquivo.arrayBuffer().then(function(b){var u=new Uint8Array(b);
      if(/\.json$/i.test(arquivo.name)||u[0]===123){var j;try{j=JSON.parse(new TextDecoder().decode(u))}catch(e){throw new Error("o arquivo não é um JSON válido")}return {json:j,anexos:[]}}
      return zipLer(u).then(function(l){var dec=new TextDecoder(),man=null,tab={},anexos=[];
        l.forEach(function(a){if(a.nome==="manifesto.json")man=JSON.parse(dec.decode(a.dados));else if(/^dados\/[\w-]+\.json$/.test(a.nome))tab[a.nome.slice(6,-5)]=JSON.parse(dec.decode(a.dados));else if(/^anexos\/.+[^/]$/.test(a.nome))anexos.push(a)});
        if(!man)throw new Error("esse .zip não é um backup do site (falta o manifesto.json)");return {json:{versao:1,dono:man.dono,criado:man.criado,tabelas:tab},anexos:anexos}})})}

  /* ---------- agenda única: tudo que tem data no site ---------- */
  var AGENDA_TIPOS={familia:["🐾","Família"],veiculo:["🚗","Veículos"],mba:["🎓","MBA"],niver:["🎂","Aniversário"],lembrete:["📌","Lembrete"],sistema:["🛟","Sistema"],carreira:["💼","Carreira"],docs:["📄","Documentos"],saude:["❤️","Saúde"]};
  /* a área de cada item aparece só como ícone (o título fica curto e cabe no celular); "pre" é a área por extenso, usada no briefing falado.
     O ícone de cada integrante (AGENDA_ICO) mora na fonte da Família (js/fonte-familia.js, Fase 2 · A4) */
  function agendaIco(e){return e.ico||(AGENDA_TIPOS[e.tipo]||["•"])[0]}
  /* a leitura da Agenda (agendaColetarLeitura, agendaColetar) mora na fonte da Agenda (js/fonte-agenda.js, Fase 2 · A4) e a escolha dos itens
     no núcleo (NUCLEO.agendaItens, A5); aqui fica o que é da tela */
  function agendaAviso(r){return r&&r.falhas&&r.falhas.length?"Leitura parcial da agenda ("+r.falhas.map(function(f){var i=String(f).indexOf(": ");return i>0?String(f).slice(0,i)+": "+NUCLEO.erroHumano(String(f).slice(i+2)):NUCLEO.erroHumano(f)}).join("; ")+"): o que aparece vem do que o site já tinha na memória e pode estar incompleto.":""}
  /* ===== Próxima melhor ação: só o que pede algo de você, agora =====
     A régua é uma só e mora no núcleo (NUCLEO.pri*, docs/hoje.md "Régua de prioridades"): prazo real > prazo calculado (follow-up, com validade de 10 dias) > informativo (vaga, treino).
     Fontes: a Agenda (nunca relida: é a mesma leitura da Agenda), vagas muito compatíveis ainda fora do funil e a prontidão para treinar (só com dado de ontem ou de hoje).
     O cartão mostra 1 destaque e até 3 secundárias; o que ele mostra sai das primeiras linhas da Agenda do Início (as duas telas concordam). */
  var PROX_TITULO="Próxima melhor ação",PROX_EXIBIDOS={ids:[]};
  var PROX_NIVEIS={urgente:["Urgente","Prazo real vencido ou para hoje."],importante:["Importante","Prazo real em até 3 dias, ou follow-up sem resposta ainda dentro dos 10 dias de validade."],informativo:["Informativo","Oportunidade ou sugestão: não exige ação."]};
  var PROX_ROTULOS={feito:"Feito",adiar:"Adiar 3 dias",semretorno:"Sem retorno"};
  /* o resultado da seleção: {destaque, secundarias, mostrados, ids, mais, acoes, vazio} (NUCLEO.priSelecionar) */
  function proximasSelecao(){
    var hoje=hojeISO();
    var pAg=agendaColetar().catch(function(){return []});
    var pVg=(typeof vgPronto!=="undefined"&&vgPronto?vgPronto:Promise.resolve()).then(function(){return VG.all||[]}).catch(function(){return []});
    /* a fonte única da Saúde (js/fonte-saude.js): só o que é seu; leitura incompleta não vira cartão (null, como antes) */
    var pSa=fonteLer("saude",{desdeDias:maisDias(hoje,-61),desdeAtiv:maisDias(hoje,-61),colsDia:"data,dados",colsAtiv:"inicio,tipo"}).then(function(c){return c.ok&&!c.parcial?[c.v.dias,c.v.ativs]:null});
    return Promise.all([pAg,pVg,pSa]).then(function(r){
      var itens=r[0].map(function(e){return NUCLEO.priItem(e,hoje)}).filter(Boolean);
      /* vagas: só as novas (até 7 dias), bem compatíveis e que ainda não estão no funil nem escondidas; sempre informativas */
      var meus=((PESSOAL.perfilCarreira||{}).skills)||["sql","powerbi","excel","negocio","estat"],noFunil=(PESSOAL.candidaturas||[]).map(function(c){return c.vagaId});
      r[1].filter(function(v){return v.d<=7&&noFunil.indexOf(v.id)<0&&!(typeof vgHidden!=="undefined"&&vgHidden[v.id])}).map(function(v){return [v,NUCLEO.compatVaga(v.t+" "+(v.nv||""),meus).nota]})
        .filter(function(x){return x[1]!=null&&x[1]>=70}).sort(function(a,b){return b[1]-a[1]}).slice(0,2)
        .forEach(function(x){itens.push(NUCLEO.priOportunidade({id:"vaga:"+x[0].id,area:"carreira",ico:"💼",titulo:x[0].t,pre:"Vaga "+x[1]+"% compatível",
          motivo:x[1]+"% compatível"+(x[0].e?" · "+x[0].e:"")+(x[0].d<=1?" · publicada hoje":" · há "+x[0].d+" dias"),href:"#vagas",extra:Math.round((x[1]-70)/2)}))});
      /* treino: a regra de relevância é a do núcleo (NUCLEO.priSaude): sem dado de ontem ou de hoje, não recomenda nada */
      if(r[2]&&r[2][0].length){var sg=NUCLEO.priSaude(NUCLEO.hojeSaude({ok:true,v:{dias:r[2][0],ativs:r[2][1].filter(function(a){return NUCLEO.TREINO_OCULTOS.indexOf(a.tipo)<0})}},hoje));
        if(sg&&sg.tipo==="recuperacao")itens.push(NUCLEO.priOportunidade({id:"saude:recuperacao",area:"saude",ico:"❤️",titulo:"Hoje é dia de recuperação",motivo:"prontidão "+sg.prontidao+(sg.alertas[0]?" · "+sg.alertas[0]:""),href:"#saude",extra:15}));
        else if(sg)itens.push(NUCLEO.priOportunidade({id:"saude:treino",area:"saude",ico:"🏃",titulo:sg.forte?"Bom dia para treinar forte":"Que tal um treino moderado?",motivo:"prontidão "+sg.prontidao+" · "+sg.semTreino+" dias sem treino",href:"#saude",extra:sg.forte?8:3}))}
      return NUCLEO.priSelecionar(itens)})}
  /* gravação das ações rápidas: os mesmos caminhos do funil e da Agenda (pessoalGravar), sem estado novo
     feito = follow-up feito (o mesmo do editor da candidatura); adiar = "fazer follow-up em" +3 dias (como o botão do editor);
     semretorno = resultado "sem retorno" (opção que já existe no editor) + uma linha no histórico. Nada é apagado. */
  function proxCand(cid,mudar){pessoalGravar("candidaturas",(PESSOAL.candidaturas||[]).map(function(c){return c.id===cid?Object.assign({},c,mudar(c)):c}))}
  function proximaAcao(tipo,it,depois){var hj=hojeISO();
    if(it.cid){
      if(tipo==="feito")proxCand(it.cid,function(c){return {followup:c.followup||hj}});
      else if(tipo==="adiar")proxCand(it.cid,function(c){var f=NUCLEO.priFollowup(c,hj),base=f.data&&f.data>hj?f.data:hj;return {followupEm:maisDias(base,3)}});
      else if(tipo==="semretorno")proxCand(it.cid,function(c){return c.resultado?{}:{resultado:"sem retorno",interacoes:(c.interacoes||[]).concat([{d:hj,tipo:"Outro",t:"Marcada como sem retorno"}])}})}
    else if(it.lid&&tipo==="feito")pessoalGravar("lembretes",(PESSOAL.lembretes||[]).map(function(l){return l.id===it.lid?Object.assign({},l,{feito:hj}):l}));
    document.dispatchEvent(new Event("rac-proxima"));if(depois)depois()}
  /* as ações de um evento da Agenda (a "sem retorno" só oferece encerrar) */
  function proximaAcoesDe(e){return e.semRetorno?["semretorno"]:e.acao==="followup"?["feito","adiar","semretorno"]:e.lembrete?["feito"]:[]}
  function proximaBotoes(it,acoes,depois,encerrar){if(!acoes.length)return null;
    return h("span",{class:"proxac"},acoes.map(function(a){var b=h("button",{type:"button",class:"ghostbtn",text:a==="semretorno"&&encerrar?"Encerrar":PROX_ROTULOS[a]});
      b.onclick=function(ev){ev.stopPropagation();proximaAcao(a,it,depois)};return b}))}
  function proximaLinha(it,top){
    var n=PROX_NIVEIS[it.nivel],li=h("li",{class:"prox prox-"+it.nivel+(top?" top":"")+(it.nivel==="urgente"?" alerta":"")},
      h("span",{class:"agico","aria-hidden":"true"},window.RACcat?window.RACcat.emoji(it.ico||"•"):(it.ico||"•")),
      h("span",{class:"grow"},h("b",{text:(it.cid?"Follow-up: ":"")+it.titulo}),h("span",{class:"sub",text:it.motivo}),top?proximaBotoes(it,it.acoes||[]):null),
      h("span",{class:"proxn proxn-"+it.nivel,title:n[1],text:n[0]}));
    if(it.href){li.classList.add("clic");li.tabIndex=0;li.onclick=function(){if(it.ext)window.open(it.href,"_blank","noopener");else location.hash=it.href};li.onkeydown=function(e){if(e.key==="Enter"&&e.target===li)li.onclick()}}
    return li}
  function wProxima(){
    PROX_EXIBIDOS={ids:[]};
    var p=wCard(PROX_TITULO,"alvo","#E5484D",["#agenda","agenda"],"w5 wprox"),box=h("div",{class:"proxbox"},h("p",{class:"sub",text:"Pensando…"})),visto=false;p.appendChild(box);
    function desenhar(){proximasSelecao().then(function(s){box.innerHTML="";PROX_EXIBIDOS={ids:s.ids};
      if(s.vazio)box.appendChild(h("p",{class:"proxok",role:"status",text:"Tudo em dia. Nenhuma ação urgente agora."}));
      if(s.mostrados.length)box.appendChild(h("ul",{class:"wl agl proxl"},s.mostrados.map(function(it){return proximaLinha(it,it===s.destaque)})));
      if(s.mais>0)box.appendChild(h("a",{href:"#agenda",class:"link proxmais",text:"e mais "+s.mais+" na Agenda"}));
      document.dispatchEvent(new Event("rac-proxima-exibida"))
    }).catch(function(e){box.innerHTML="";PROX_EXIBIDOS={ids:[]};box.appendChild(h("p",{class:"sub",text:"Não consegui montar agora."}));logErro("próxima ação",e)})}
    function ouvir(){if(p.isConnected)visto=true;else if(visto){document.removeEventListener("rac-proxima",ouvir);return}desenhar()}
    document.addEventListener("rac-proxima",ouvir);desenhar();
    return p}
  function agendaLinha(e,redesenhar){
    var hoje=hojeISO(),dd=Math.round((new Date(e.data+"T12:00:00")-new Date(hoje+"T12:00:00"))/864e5);
    var quando=dd<0?"há "+(-dd)+(dd===-1?" dia":" dias"):dd===0?"hoje":dd===1?"amanhã":new Date(e.data+"T12:00:00").toLocaleDateString("pt-BR",{weekday:"short",day:"2-digit",month:"2-digit"});
    var li=h("li",{class:(dd<0&&!e.semRetorno?"alerta":"")+(e.href?" clic":"")||null},h("span",{class:"agico","aria-hidden":"true",text:agendaIco(e)}),h("span",{class:"grow"},h("b",{text:e.t}),e.sub?h("span",{class:"sub",text:e.sub}):null),h("span",{class:"end",text:quando}));
    if(e.href){li.tabIndex=0;li.onclick=function(){if(e.ext)window.open(e.href,"_blank","noopener");else location.hash=e.href}}
    /* ações rápidas: na página Agenda todas (Feito, Adiar, Sem retorno/Encerrar); no cartão do Início só o "Feito" do lembrete, como sempre */
    var ac=proximaAcoesDe(e);if(!redesenhar)ac=ac.filter(function(a){return !!e.lembrete&&a==="feito"});
    var bt=proximaBotoes({cid:e.cid||null,lid:e.lembrete&&e.lembrete.id||null},ac,redesenhar,!!e.semRetorno);if(bt)li.appendChild(bt);
    return li}
  function wAgenda(){
    var p=wCard("Agenda","bolo","#2E8BD8",["#agenda","ver tudo"],"w5"),ul=h("ul",{class:"wl agl"},h("li",null,h("span",{class:"sub",text:"Carregando…"}))),visto=false;p.appendChild(ul);
    /* o que a Próxima melhor ação já mostra não se repete aqui (a menos que o cartão esteja recolhido); a tela Agenda segue completa */
    function proxOculta(){return typeof recolhidos==="function"&&!!recolhidos()[PROX_TITULO]}
    function desenhar(){agendaColetarLeitura().then(function(r){var hoje=hojeISO(),fora=proxOculta()?[]:PROX_EXIBIDOS.ids,
      ev=r.eventos.filter(function(e){return e.data<=maisDias(hoje,7)&&!e.semRetorno}),l=ev.filter(function(e){return fora.indexOf(NUCLEO.priId(e))<0}),escondidos=ev.length-l.length;ul.innerHTML="";
      if(r.falhas.length)ul.appendChild(h("li",null,h("span",{class:"sub",role:"note",text:"⚠ "+agendaAviso(r)})));
      if(!l.length){ul.appendChild(h("li",null,h("span",{class:"sub",text:r.falhas.length?"Nenhum item de 7 dias na parte que foi lida.":escondidos?"O que vence nos próximos 7 dias já está em "+PROX_TITULO+".":"Nada vencendo nos próximos 7 dias."})));return}
      l.slice(0,7).forEach(function(e){ul.appendChild(agendaLinha(e))});
      if(l.length>7)ul.appendChild(h("li",null,h("a",{href:"#agenda",class:"link",text:"e mais "+(l.length-7)})));
      if(escondidos)ul.appendChild(h("li",null,h("span",{class:"sub",text:"+"+escondidos+" em "+PROX_TITULO}))) }).catch(function(e){logErro("agenda",e)})}
    function ouvir(){if(p.isConnected)visto=true;else if(visto){["rac-proxima","rac-proxima-exibida","rac-recolher"].forEach(function(n){document.removeEventListener(n,ouvir)});return}desenhar()}
    ["rac-proxima","rac-proxima-exibida","rac-recolher"].forEach(function(n){document.addEventListener(n,ouvir)});desenhar();
    return p}
  /* A página Agenda (renderAgenda: abertura, indicadores, próxima ação, grupos, 14 dias e o novo lembrete) mora em js/agenda.js desde a DS-4.1. Aqui ficam, sem mudança, o que o Início, o
     resumo falado e a própria página usam: a régua da Próxima melhor ação (proximasSelecao), as ações rápidas (proximaAcao, proximaAcoesDe) e os cartões do Início (wProxima, wAgenda). */
  /* ---------- busca global: conteúdo, não só nomes de seções ---------- */
  var BUSCA={idx:null,carregando:null,fontes:null,tmr:null};
  function buscaIndice(){
    if(BUSCA.idx)return Promise.resolve(BUSCA.idx);if(BUSCA.carregando)return BUSCA.carregando;
    BUSCA.carregando=buscaMontar().then(function(m){buscaTrocar(m);BUSCA.carregando=null;return m.idx});
    return BUSCA.carregando}
  /* o índice novo no lugar do antigo (vale 10 minutos) */
  function buscaTrocar(m){BUSCA.idx=m.idx;BUSCA.fontes=m.fontes;clearTimeout(BUSCA.tmr);BUSCA.tmr=setTimeout(function(){BUSCA.idx=null},10*60e3)}
  /* monta o índice sem mexer em BUSCA; fontes diz o que cada leitura deu (a busca segue sem a que falhou; o ↻ não troca por um índice com buraco) */
  function buscaMontar(opc){var semBanco=!!(opc&&opc.semBanco);   /* semBanco (Lote 3): só o que vem da memória e dos arquivos do site; registros, treinos e produtos vêm dos provedores (js/prov-*.js), que consultam o banco */
    var MES=["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
    function datas(s){if(!s)return "";s=String(s).slice(0,10);var p=s.split("-");return p.length===3?p[2]+"/"+p[1]+"/"+p[0]+" "+p[2]+"/"+p[1]+" "+MES[+p[1]-1]+" "+p[0]:""}
    var idx=[];function add(tipo,t,sub,extra,alvo){idx.push(Object.assign({tipo:tipo,t:t,sub:sub||"",txt:norm([tipo,t,sub,extra].join(" "))},alvo))}
    var ps=[],fontes={};
    /* cada fonte é independente: se uma falhar, a busca segue com as outras */
    function tenta(nome,f){var p;try{p=Promise.resolve(f())}catch(e){p=Promise.reject(e)}
      return p.then(function(){fontes[nome]={ok:true}},function(e){logErro("busca",e);fontes[nome]={ok:false,erro:e&&e.message||String(e)}})}
    if(isOwner()){
      if(!semBanco)ps.push(tenta("registros",function(){return SB.from("registros").select("id,quem,tipo,data,titulo,detalhes,valor,proxima").then(sbOk).then(function(l){l.forEach(function(r){var F=FAM[r.quem];if(!F)return;
        add(F.n,r.titulo,tipoInfo(r.tipo)[1]+" · "+dataBR(r.data),[r.detalhes,r.valor,datas(r.data),datas(r.proxima)].join(" "),{reg:r})})})}));
      if(!semBanco)ps.push(tenta("treinos",function(){return fonteOuErro("saude",{semDias:true,limiteAtiv:1000}).then(function(c){var esc=NUCLEO.sauPrefs(PESSOAL.saudePrefs).esconderLocal;c.v.ativs.forEach(function(a){var T=ativTipo(a.tipo);   /* só treinos seus; o dono pode esconder o local */
        add("Treino",a.dados.nome||T[0],T[0]+" · "+dataBR(a.inicio.slice(0,10)),[T[0],esc?"":a.dados.local,datas(a.inicio)].join(" "),{href:"#saude/treino/"+a.id})})})}));
      mbaAulas().forEach(function(a){add("MBA",a.t,"aula · "+dataBR(a.data)+" "+a.hora,[a.prof,datas(a.data)].join(" "),{href:"#mba"})});
      mbaAvals().forEach(function(a){add("MBA",a.t+(a.disc?" · "+a.disc:""),"avaliação até "+dataBR(a.ate),datas(a.ate),{href:a.link||"#mba",ext:!!a.link})});
      var finB=mbaFin();if(finB)finB.ps.forEach(function(q){add("MBA","Boleto: "+q.n,BRL(q.v)+" · vence "+dataBR(q.venc)+(q.paga?" · pago":""),datas(q.venc),{href:"#mba"})});
      ((PESSOAL.mba||{}).disciplinas||[]).forEach(function(d){(d.roteiro||[]).forEach(function(r){add("MBA",r.t,d.nome,r.sub,{href:"#mba"})});(d.materiais||[]).forEach(function(m){add("MBA",m.n,"material · "+d.nome,"",{href:m.url,ext:true})});(d.cola||[]).forEach(function(c){add("MBA",c.t,"fórmula · "+d.nome,c.f+" "+(c.d||""),{href:"#mba"})})});
      ((PESSOAL.mba||{}).materiaisGerais||[]).forEach(function(m){add("MBA",m.n,"material do curso",m.sub,{href:m.url,ext:true})});
      items.forEach(function(x){add("Aniversário",x.nome,String(x.dia).padStart(2,"0")+"/"+String(x.mes).padStart(2,"0"),MES[x.mes-1],{href:"#aniversarios"})});
      (PESSOAL.projetos||[]).forEach(function(p){add("Projeto",p.t,"",p.txt,{href:"#conexoes/projeto/"+p.id})});
      (PESSOAL.salvos||[]).forEach(function(s){add("Guardado",s.t,s.f,s.tema,{href:s.u,ext:true})});
      (PESSOAL.lembretes||[]).forEach(function(l){add("Lembrete",l.t,dataBR(l.data),datas(l.data),{href:"#agenda"})});
      ps.push(tenta("vagas",function(){return getJson("vagas.json").then(function(v){(v.vagas||[]).forEach(function(x){add("Vaga",x.t,[x.e,x.m,x.nv].filter(Boolean).join(" · "),x.cidade,{href:x.ap||x.pl,ext:true})})})}));
      ps.push(tenta("tecnologia",function(){return getJson("tecdados.json").then(function(v){(v.noticias||[]).forEach(function(x){add("Notícia",x.t,x.f,datas(x.d),{href:x.u,ext:true})})})}));
      ps.push(tenta("notícias",function(){return getJson("noticias.json").then(function(v){(v.noticias||[]).forEach(function(x){add("Notícia",x.t,x.f,datas(x.d),{href:x.u,ext:true})})})}));
      /* Newsletter: cada acontecimento uma vez (com a categoria e quantos veículos cobriram), link original */
      ps.push(tenta("newsletter",function(){return getJson("newsletter.json").then(function(v){(v.grupos||[]).forEach(function(x){add("Notícia",x.t,x.f+" · "+NUCLEO.nlCat(x.c).n+(x.n>1?" · "+x.n+" veículos":""),[x.r,datas(x.d)].join(" "),{href:x.u,ext:true})})})}))}
    /* Mercado: produtos (todo mundo da casa vê) */
    if(!semBanco)ps.push(tenta("produtos",function(){return SB.from("produtos").select("nome,categoria").then(sbOk).then(function(l){l.forEach(function(p){add("Mercado",p.nome,p.categoria||"produto","",{produto:p.nome})})})}));
    return Promise.all(ps).then(function(){return {idx:idx,fontes:fontes}})}
  /* botão de atualizar: o índice inteiro de novo; troca só se nenhuma fonte que respondia passou a falhar, e a busca digitada roda nele */
  atuModulo("busca",{
    buscar:buscaMontar,
    fontes:function(m){return m.fontes},
    antes:function(){return BUSCA.idx?NUCLEO.atuEstado(BUSCA.fontes):{}},
    trocar:buscaTrocar});
  function buscar(q){var ts=norm(q).split(/\s+/).filter(Boolean);return buscaIndice().then(function(idx){return idx.filter(function(x){return ts.every(function(t){return x.txt.indexOf(t)>=0})})})}
  function abrirResultado(x){
    if(x.reg){var r=x.reg,F=FAM[r.quem];famVista[r.quem]="linha";famFiltro[r.quem]="";famAlvo[r.quem]={id:r.id};var alvo=F.veic?"#veiculos/"+r.quem:F.docs?"#documentos":"#"+r.quem;
      if(location.hash===alvo)route();else location.hash=alvo;return}
    if(x.produto){if(window.RACmercado)window.RACmercado.verProduto(x.produto);return}
    if(x.ext)window.open(x.href,"_blank","noopener");else location.hash=x.href}
  function linhaResultado(x,aoAbrir){var li=h("li",{class:"clic",tabindex:"0",role:"button"},h("span",{class:"grow"},h("b",{text:x.t}),h("span",{class:"sub",text:x.tipo+(x.sub?" · "+x.sub:"")})));
    li.onclick=function(){if(aoAbrir)aoAbrir();abrirResultado(x)};li.onkeydown=function(e){if(e.key==="Enter")li.onclick()};return li}
  function renderBusca(q){
    var root=$("#busca-view");root.innerHTML="";var inp=h("input",{type:"search",value:q||"",placeholder:"Busque em tudo: registros, treinos, MBA, vagas, notícias, produtos, datas…"});
    var p=panel("Busca"),box=h("div");p.appendChild(inp);p.appendChild(box);root.appendChild(p);
    var tmr;function ir(){clearTimeout(tmr);tmr=setTimeout(function(){var v=inp.value.trim();history.replaceState(history.state,"","#busca/"+encodeURIComponent(v));box.innerHTML="";if(v.length<2)return;
      box.appendChild(h("p",{class:"sub",text:"Procurando…"}));
      buscar(v).then(function(l){box.innerHTML="";if(!l.length){box.appendChild(h("p",{class:"empty",text:"Nada encontrado para “"+v+"”."}));return}
        var G={};l.forEach(function(x){(G[x.tipo]=G[x.tipo]||[]).push(x)});box.appendChild(h("p",{class:"sub",text:l.length+(l.length===1?" resultado":" resultados")}));
        Object.keys(G).forEach(function(k){box.appendChild(h("h3",{class:"mbag",text:k+" ("+G[k].length+")"}));box.appendChild(h("ul",{class:"wl"},G[k].slice(0,40).map(function(x){return linhaResultado(x)})))})})},250)}
    inp.addEventListener("input",ir);ir();setTimeout(function(){inp.focus()},50)}

  /* ---------- página Sistema ---------- */
  /* ===== Notificações push neste aparelho: a inscrição fica em push_inscricoes e a rotina das 6h manda os avisos ===== */
  /* opc.casa (Fernanda, Entrega 5): o mesmo painel na Segurança dela, com o resumo da casa (família, veículos, documentos, chuva e lista) na chave 'resumos-casa' */
  function pushPainel(opc){opc=opc||{};
    var p=panel("Notificações neste aparelho",opc.casa?"O resumo da casa de manhã (Olivia, Eddie, veículos, documentos, chuva e, no dia de mercado, o que pode estar acabando) e a prévia de amanhã, à noite. Nada financeiro e nada pessoal do Rayner. Só sai quando há algo útil. No iPhone, funciona com o site instalado na tela de início (Compartilhar → Adicionar à Tela de Início).":"O resumo da manhã (seu dia: agenda, atrasados, chuva, mercado, treino e pendências do RAC; no domingo, a semana) e a prévia de amanhã, à noite. Só sai quando há algo útil. No iPhone, funciona com o site instalado na tela de início (Compartilhar → Adicionar à Tela de Início).");
    var st=h("p",{class:"sub",role:"status",text:"Conferindo…"}),at=h("button",{type:"button",text:"Ativar neste aparelho",hidden:""}),te=h("button",{type:"button",class:"ghostbtn",text:"Mandar um teste",hidden:""}),de=h("button",{type:"button",class:"ghostbtn",text:"Desativar",hidden:""});
    p.appendChild(h("div",{class:"vfil"},at,te,de));p.appendChild(st);
    var pode="serviceWorker" in navigator&&"PushManager" in window&&"Notification" in window;
    function reg(){return Promise.race([navigator.serviceWorker.ready,new Promise(function(_,n){setTimeout(function(){n(new Error("o app ainda está se instalando; recarregue a página"))},5000)})])}
    function chamar(corpo){return SB.functions.invoke("garmin",{body:corpo}).then(function(r){
      if(r.error){var c=r.error.context;return (c&&c.json?c.json().catch(function(){return {}}):Promise.resolve({})).then(function(j){throw new Error(j.erro||r.error.message)})}
      if(r.data&&r.data.erro)throw new Error(r.data.erro);return r.data})}
    function bytes(b64){var s=atob(b64.replace(/-/g,"+").replace(/_/g,"/")+"===".slice((b64.length+3)%4)),u=new Uint8Array(s.length);for(var i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u}
    function estado(){
      if(!pode){st.textContent="Este navegador não recebe notificações do site."+(/iPhone|iPad/.test(navigator.userAgent)?" No iPhone, instale o site na tela de início e abra por lá.":"");return}
      reg().then(function(r){return r.pushManager.getSubscription()}).then(function(s){at.hidden=!!s;te.hidden=de.hidden=!s;at.disabled=false;
        st.textContent=s?"✓ Ativas neste aparelho.":Notification.permission==="denied"?"As notificações do site estão bloqueadas nas configurações do navegador. Libere lá e volte aqui.":"Desligadas neste aparelho."})
        .catch(function(e){st.textContent="Não consegui conferir ("+e.message+")."})}
    at.onclick=function(){at.disabled=true;st.textContent="Pedindo permissão…";
      /* o pedido de permissão precisa sair direto do toque (exigência do iPhone) */
      Notification.requestPermission().then(function(perm){if(perm!=="granted")throw new Error("a permissão não foi dada");return Promise.all([reg(),chamar({tipo:"push_chave"})])})
        .then(function(r){return r[0].pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes(r[1].publica)})})
        .then(function(s){var j=s.toJSON();return SB.from("push_inscricoes").upsert({endpoint:j.endpoint,p256dh:j.keys.p256dh,auth:j.keys.auth,aparelho:navigator.userAgent.slice(0,160)},{onConflict:"endpoint"}).then(sbOk)})
        .then(function(){estado()},function(e){at.disabled=false;logErro("notificações",e);
          st.textContent=/push_inscricoes|relation|schema cache/i.test(e.message)?"Falta rodar o supabase/011_push.sql no Supabase.":"Não consegui ativar: "+e.message})};
    te.onclick=function(){te.disabled=true;st.textContent="Mandando…";chamar({tipo:"push_teste"}).then(function(d){st.textContent="Teste enviado para "+d.resultado+". Deve chegar em alguns segundos."},function(e){st.textContent="Não consegui mandar: "+e.message}).then(function(){te.disabled=false})};
    de.onclick=function(){reg().then(function(r){return r.pushManager.getSubscription()}).then(function(s){if(!s)return;return SB.from("push_inscricoes").delete().eq("endpoint",s.endpoint).then(function(){return s.unsubscribe()})}).then(estado,function(e){st.textContent="Não consegui desativar: "+e.message})};
    estado();p.appendChild(resumosPrefs(opc.casa?"resumos-casa":"resumos"));return p}
  /* Resumos da manhã e da noite: liga, desliga e escolhe a hora (Brasília); guardado em PESSOAL.resumos e lido pela rotina "resumo" da função garmin */
  function resumosPrefs(chave){chave=chave||"resumos";var casa=chave==="resumos-casa";
    var cfg=NUCLEO.rsmConfig(PESSOAL[chave]),env=casa?null:PESSOAL.resumosEnviados||{},st=h("p",{class:"sub",role:"status"}),box=h("div",{class:"stack rsm-prefs"});
    function salvar(){pessoalGravar(chave,cfg,function(m){st.textContent=m});st.textContent="✓ Guardado. Vale a partir da próxima hora."}
    [["manha","Resumo da manhã",casa?"a casa hoje":"seu dia"],["noite","Prévia de amanhã","à noite"]].forEach(function(x){var k=x[0],c=cfg[k];
      var cb=h("input",{type:"checkbox","aria-label":x[1]});cb.checked=c.ativo;
      var sel=h("select",{"aria-label":"Hora do "+x[1].toLowerCase()},NUCLEO.rsmHoras(k).map(function(hr){var o=h("option",{value:String(hr),text:hr+"h"});if(hr===c.hora)o.selected=true;return o}));
      sel.disabled=!c.ativo;cb.onchange=function(){c.ativo=cb.checked;sel.disabled=!c.ativo;salvar()};sel.onchange=function(){c.hora=+sel.value;salvar()};
      box.appendChild(h("div",{class:"rsm-linha"},h("label",{class:"rsm-rot"},cb,h("span",{text:x[1]+" ("+x[2]+")"})),sel,env?h("span",{class:"sub rsm-ult",text:"Último: "+NUCLEO.rsmUltimo(env,k,hojeISO())}):null))});
    return h("div",null,h("h3",{class:"mbag",text:"Resumos diários"}),box,st)}
  /* ===== Saúde do RAC: um quadro só com o estado do próprio sistema (cada linha carrega por conta própria) ===== */
  function sisHa(iso){if(!iso)return "nunca";var m=Math.round((Date.now()-new Date(iso).getTime())/6e4);return m<60?"há "+Math.max(1,m)+" min":m<2880?"há "+Math.round(m/60)+" h":"há "+Math.round(m/1440)+" dias"}
  function sisKb(n){return n>=1048576?fmtN(Math.round(n/104857.6)/10)+" MB":fmtN(Math.round(n/1024))+" KB"}
  var SIS_TABS=["pessoal","registros","garmin_dia","garmin_ativ","mercados","produtos","notas","itens","orcamentos","lista","bebe"];
  function sisContar(t){return Promise.resolve().then(function(){return SB.from(t).select("*",{count:"exact",head:true})}).then(function(r){return r.error?null:r.count},function(){return null})}
  function sisQ(f){return Promise.resolve().then(f)}
  function sisSaude(){
    var p=panel("Saúde do RAC","O estado do próprio site: sincronização, coletas, fontes que falharam, notificações, backup, espaço e dados incompletos."),ul=h("ul",{class:"wl sissaude"});p.appendChild(ul);
    function linha(rot){var li=h("li",null,h("span",{class:"sisdot",text:"…"}),h("span",{class:"grow"},h("b",{text:rot}),h("span",{class:"sub",text:"Conferindo…"})));ul.appendChild(li);
      return function(nivel,txt,extra){li.querySelector(".sisdot").textContent=nivel==="ok"?"✓":nivel==="aviso"?"⚠":"✗";li.className=nivel==="ok"?null:"alerta";li.querySelector(".sub").textContent=txt;if(extra)li.querySelector(".grow").appendChild(extra)}}
    /* 1. sincronização */
    var l1=linha("Sincronização"),np=pendentes().length,fila=0;try{fila=(JSON.parse(localStorage.getItem("rac-fila")||"[]")||[]).length}catch(e){}
    l1(SIS.falhaSinc||Object.keys(SIS.conflitos).length?"erro":np||fila?"aviso":"ok",(SIS.ultimaSinc?"Última sincronização bem-sucedida "+sisHa(SIS.ultimaSinc):"Ainda não sincronizou nesta sessão")+(np?" · "+np+" alterações esperando":"")+(fila?" · "+fila+" itens na fila sem internet":"")+(SIS.falhaSinc?" · ⚠ "+SIS.falhaSinc:""));
    /* 2. coletas */
    var l2=linha("Coletas (vagas, notícias, relógio e rotina)");
    Promise.all([["vagas.json",30],["noticias.json",8],["tecdados.json",8],["rumores.json",8],["newsletter.json",14]].map(function(x){return getJson(x[0]+"?v="+Date.now()).then(function(d){return [x[0],d.coletado,x[1]]},function(){return [x[0],null,x[1]]})})
      .concat([sisQ(function(){return SB.from("garmin_dia").select("atualizado").order("atualizado",{ascending:false}).limit(1)}).then(sbOk).then(function(l){return ["relógio",l[0]&&l[0].atualizado,30]},function(){return ["relógio",null,30]}),
        sisQ(function(){return SB.from("rotina_log").select("quando,ok").order("quando",{ascending:false}).limit(1)}).then(sbOk).then(function(l){return ["rotina das 6h",l[0]&&l[0].quando,26,l[0]&&l[0].ok]},function(){return ["rotina das 6h",null,26]})])).then(function(r){
      var NOME={"vagas.json":"vagas","noticias.json":"notícias de Sorocaba","tecdados.json":"notícias de tecnologia","rumores.json":"rumores da MLB","newsletter.json":"newsletter"},velhas=r.filter(function(x){return !x[1]||(Date.now()-new Date(x[1]))/36e5>x[2]||x[3]===false});
      l2(velhas.length?"aviso":"ok",r.map(function(x){return (NOME[x[0]]||x[0])+" "+sisHa(x[1])+(x[3]===false?" (com falha)":"")}).join(" · "))});
    /* 3. fontes que falharam */
    var l3=linha("Fontes que falharam (30 dias)");
    Promise.resolve().then(function(){return SB.from("erros").select("quando,origem").gte("quando",new Date(Date.now()-30*864e5).toISOString()).order("quando",{ascending:false})}).then(sbOk).then(function(l){
      var g={};l.forEach(function(x){var k=x.origem.replace(/\s*\(.*\)$/,"");(g[k]=g[k]||{n:0,ult:x.quando}).n++});var ks=Object.keys(g);
      l3(!ks.length?"ok":ks.some(function(k){return Date.now()-new Date(g[k].ult)<2*864e5})?"aviso":"ok",ks.length?ks.map(function(k){return k+": "+g[k].n+"× (a última "+sisHa(g[k].ult)+")"}).join(" · "):"Nenhuma falha registrada.")},function(e){l3("aviso","Não consegui ler as falhas ("+e.message+").")});
    /* 4. notificações */
    var l4=linha("Notificações");
    Promise.all([sisContar("push_inscricoes"),sisQ(function(){return SB.from("rotina_log").select("resumo").order("quando",{ascending:false}).limit(1)}).then(sbOk).catch(function(){return []}),
      ("serviceWorker" in navigator&&"PushManager" in window?Promise.race([navigator.serviceWorker.ready.then(function(r){return r.pushManager.getSubscription()}),new Promise(function(ok){setTimeout(function(){ok(undefined)},3000)})]):Promise.resolve(undefined))]).then(function(r){
      var al=((r[1][0]||{}).resumo||{}).alertas||{},push=al.push||"",tg=al.telegram||"",rm=(PESSOAL.resumosEnviados||{}).manha||{},ruim=/^0 de|erro/i.test(rm.push||"");
      l4(r[0]===0||ruim?"aviso":"ok",(r[0]==null?"":r[0]+(r[0]===1?" aparelho inscrito":" aparelhos inscritos"))+(r[2]?" · este aparelho recebe":r[2]===null?" · este aparelho não está inscrito":"")+" · resumo da manhã: "+NUCLEO.rsmUltimo(PESSOAL.resumosEnviados,"manha",hojeISO())+" · prévia de amanhã: "+NUCLEO.rsmUltimo(PESSOAL.resumosEnviados,"noite",hojeISO())+(tg&&!/sem Telegram/.test(tg)?" · Telegram: "+tg:""))});
    /* 5. backup e teste de restauração */
    var l5=linha("Backup e restauração"),tr=PESSOAL.testeRestauracao;
    Promise.resolve().then(function(){return SB.storage.from("backups").list(EU.id,{sortBy:{column:"name",order:"desc"}})}).then(function(r){
      var l=(r&&r.data)||[],ult=l[0],tam=l.reduce(function(s,f){return s+((f.metadata||{}).size||0)},0),dt=ult&&ult.name.slice(0,10);
      var bt=h("button",{type:"button",class:"ghostbtn",text:"Testar restauração agora"});bt.onclick=function(){bt.disabled=true;bt.textContent="Testando…";sisTesteRestauracao(ult).then(function(){renderSistema()},function(e){bt.disabled=false;bt.textContent="Falhou: "+e.message})};
      var velho=!dt||dt<maisDias(hojeISO(),-9),testeVelho=!tr||tr.quando<maisDias(hojeISO(),-35);
      l5(velho||(tr&&!tr.ok)?"aviso":testeVelho?"aviso":"ok",(dt?"Último backup automático: "+dataBR(dt)+" ("+l.length+" guardados, "+sisKb(tam)+")":"Nenhum backup automático ainda")+" · baixado à mão: "+(PESSOAL.ultimoBackup?dataBR(PESSOAL.ultimoBackup):"nunca")+
        " · teste de restauração: "+(tr?dataBR(tr.quando.slice(0,10))+(tr.ok?" ✓ ok":" ⚠ "+(tr.problemas||[]).join("; ")):"nunca feito"),ult?h("div",{class:"vfil"},bt):null)},function(e){l5("aviso","Não consegui ver os backups ("+NUCLEO.erroHumano(e)+").")});
    /* 6. espaço */
    var l6=linha("Espaço utilizado");
    Promise.all([Promise.all(SIS_TABS.map(sisContar)),sisQ(function(){return SB.from("registros").select("arquivos")}).then(sbOk).catch(function(){return []})]).then(function(r){
      var tot=r[0].reduce(function(s,n){return s+(n||0)},0),arq=0,bytes=0;r[1].forEach(function(x){(x.arquivos||[]).forEach(function(a){arq++;bytes+=a.tamanho||0})});
      var maiores=SIS_TABS.map(function(t,i){return [t,r[0][i]]}).filter(function(x){return x[1]}).sort(function(a,b){return b[1]-a[1]}).slice(0,4);
      l6(bytes>800*1048576?"aviso":"ok",fmtN(tot)+" registros no banco ("+maiores.map(function(x){return x[0]+" "+fmtN(x[1])}).join(", ")+") · "+arq+" arquivos no cofre ("+sisKb(bytes)+" de 1 GB do plano grátis)")});
    /* 7. dados incompletos */
    var l7=linha("Dados incompletos");
    Promise.all([sisQ(function(){return SB.from("registros").select("quem,tipo,titulo,dados,valor")}).then(sbOk).catch(function(){return []}),
      Promise.resolve().then(function(){return SB.from("notas").select("id,data,total")}).then(sbOk).catch(function(){return []}),
      Promise.resolve().then(function(){return SB.from("compras").select("nota_id,valor_total").range(0,9999)}).then(sbOk).catch(function(){return []}),
      Promise.resolve().then(function(){return SB.from("produtos").select("categoria")}).then(sbOk).catch(function(){return []})]).then(function(r){
      var regs=r[0],soma={};r[2].forEach(function(x){soma[x.nota_id]=(soma[x.nota_id]||0)+(+x.valor_total||0)});
      var achados=[],c=(PESSOAL.candidaturas||[]);
      function add(n,txt,href){if(n)achados.push(h("li",null,h("a",{href:href,class:"link",text:n+" "+txt})))}
      add(r[1].filter(function(n){return soma[n.id]!=null&&n.total!=null&&Math.abs(soma[n.id]-(+n.total))>1}).length,"notas do Mercado em que os itens não somam o total (resposta cortada?)","#mercado/notas");
      add(r[3].filter(function(x){return !x.categoria||/^outros?$/i.test(x.categoria)}).length,"produtos do Mercado sem categoria","#mercado/produtos");
      /* a km é opcional no abastecimento (decisão do dono, 14/12/2026): sem km não é pendência; sem litros ainda é */
      add(regs.filter(function(x){var d=x.dados||{};return x.tipo==="abastecimento"&&!d.litros}).length,"abastecimentos sem litros","#veiculos");
      add(regs.filter(function(x){return x.tipo==="peso"&&!x.valor&&!(x.dados||{}).peso}).length,"pesagens sem o peso","#olivia");
      add(c.filter(function(x){return !x.e}).length,"candidaturas sem empresa","#carreira/funil");
      add(c.filter(function(x){return x.coluna!=="salva"&&!(x.datas||{}).candidatei}).length,"candidaturas sem a data em que você se candidatou","#carreira/funil");
      add(regs.filter(function(x){return x.quem==="rede"&&x.tipo==="contato"&&!(x.dados||{}).perfil}).length,"contatos da Rede sem o link do perfil","#rede");
      l7(achados.length?"aviso":"ok",achados.length?"Toque para corrigir:":"Nada incompleto encontrado.",achados.length?h("ul",{class:"clean"},achados):null)});
    return p}
  /* ===== Monitor de integrações (M1 e M2; docs/planejamento/05-integracoes-e-automacoes.md, seção 4). A página #monitor (renderMonitor) e o resumo
     da página Sistema leem a MESMA coleta (sisMonColetar, guardada 60 s). Só leitura: rotina_log, newsletter_edicoes, radar_coletas,
     notas_fiscais_entradas, inbox_sincronizacao (só o dono), garmin_dia, os JSON dos robôs e as execuções públicas do GitHub (só as da main,
     sem login, 4 consultas guardadas 15 min neste aparelho; o limite é de 60 por hora). Cada processo mostra o estado e DE ONDE vem cada dado;
     sem evidência, diz "não registrado" em vez de inventar. Horários sempre no fuso de Brasília. ===== */
  var SIS_GH="https://api.github.com/repos/raynercarvalho1/rac/actions/",SIS_MON={quando:0,p:null};
  function sisGithub(){var k="rac-monitor-gh",c=null;try{c=JSON.parse(localStorage.getItem(k)||"null")}catch(e){}
    if(c&&c.dados&&Date.now()-c.quando<15*6e4){c.dados.cache=true;return Promise.resolve(c.dados)}
    function pedir(u){return fetch(SIS_GH+u).then(function(r){if(!r.ok)throw new Error(r.status===403||r.status===429?"limite de consultas do GitHub":"GitHub HTTP "+r.status);return r.json()})}
    var wfs=NUCLEO.MON_PROCESSOS.filter(function(p){return p.workflow});
    return Promise.all([pedir("workflows?per_page=50")].concat(wfs.map(function(p){return pedir("workflows/"+p.workflow+"/runs?branch=main&per_page=30")}))).then(function(r){
      var dados={quando:Date.now(),estados:{},runs:{}};((r[0]||{}).workflows||[]).forEach(function(w){dados.estados[String(w.path||"").split("/").pop()]=w.state});
      wfs.forEach(function(p,i){dados.runs[p.workflow]=((r[i+1]||{}).workflow_runs||[]).map(function(x){return {status:x.status,conclusion:x.conclusion,event:x.event,created_at:x.created_at,run_started_at:x.run_started_at,updated_at:x.updated_at}})});
      try{localStorage.setItem(k,JSON.stringify({quando:dados.quando,dados:dados}))}catch(e){}dados.cache=false;return dados},
    /* sem resposta agora: a cópia deste aparelho, se for do mesmo dia (a tela diz de quando é) */
    function(e){if(c&&c.dados&&Date.now()-c.quando<24*36e5){c.dados.cache=true;c.dados.antigo=true;return c.dados}throw e})}
  function sisQuando(ms){return ms?new Date(ms).toLocaleString("pt-BR",{timeZone:"America/Sao_Paulo",day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"}):"—"}
  function sisMin(m){return m<90?Math.round(m)+" min":Math.round(m/60)+" h"}
  function sisDur(s){return s<90?String(s%1?s:Math.round(s)).replace(".",",")+" s":sisMin(s/60)}
  /* uma coleta única: lê tudo, normaliza e classifica. Cada fonte é isolada (a que falhar vira "sem informação", as outras seguem) */
  function sisMonColetar(forcar){
    if(!forcar&&SIS_MON.p&&Date.now()-SIS_MON.quando<60e3)return SIS_MON.p;
    var agora=Date.now(),dono=isOwner(),PROC=NUCLEO.MON_PROCESSOS.filter(function(pr){return !pr.donoSo||dono}),nada=Promise.resolve({ok:true,v:[]});
    function json(a){return getJson(a+"?v="+Date.now()).then(function(d){return d},function(){return null})}
    var pr=Promise.all([
      atuLer(function(){return SB.from("rotina_log").select("quando,ok,resumo").order("quando",{ascending:false}).limit(40).then(sbOk)}),
      atuLer(function(){return SB.from("newsletter_edicoes").select("data,turno,origem,criado_em,atualizado_em").order("atualizado_em",{ascending:false}).limit(6).then(sbOk)}),
      atuLer(function(){return SB.from("radar_coletas").select("iniciada_em,terminada_em,status,ofertas_lidas,precos_gravados,falhas,erro_mensagem").eq("origem","rotina").order("iniciada_em",{ascending:false}).limit(80).then(sbOk)}),
      atuLer(function(){return SB.from("notas_fiscais_entradas").select("atualizado_em").order("atualizado_em",{ascending:false}).limit(60).then(sbOk)}),
      atuLer(function(){return SB.from("garmin_dia").select("atualizado").order("atualizado",{ascending:false}).limit(1).then(sbOk)}),
      atuLer(sisGithub),
      Promise.all(["noticias.json","tecdados.json","rumores.json","newsletter.json","vagas.json"].map(json)),
      dono?atuLer(function(){return SB.from("inbox_sincronizacao").select("conta_id,ultima_ok_em,ultima_tentativa_em,falhas_seguidas,duracao_ms,erro").order("ultima_tentativa_em",{ascending:false}).limit(40).then(sbOk)}):nada,
      dono?atuLer(function(){return SB.from("inbox_contas").select("id,sync_auto,estado").limit(20).then(sbOk)}):nada,
      dono?atuLer(function(){return SB.from("sinais").select("entidade,estado,severidade,fatos,historico,detectado_em,encerrado_em,encerramento,notificado_em").eq("tipo","monitor.processo").order("detectado_em",{ascending:false}).limit(12).then(sbOk)}):nada]).then(function(r){
      var gh=r[5].ok?r[5].v:null,js=r[6],dados={};
      dados.rotina=r[0].ok?NUCLEO.monDeRotina(r[0].v,agora):{erroLeitura:r[0].erro};
      dados.newsletter=r[1].ok?NUCLEO.monDeNewsletter(r[1].v):{erroLeitura:r[1].erro};
      dados.radar=r[2].ok?NUCLEO.monDeRadar(r[2].v,agora):{erroLeitura:r[2].erro};
      dados.fiscal_entradas=r[3].ok?NUCLEO.monDeFiscal(r[3].v.map(function(x){return {t:x.atualizado_em}}),agora,"notas_fiscais_entradas"):{erroLeitura:r[3].erro};
      dados.inbox=r[7].ok?NUCLEO.monDeInbox(r[7].v,r[8].ok?r[8].v:[]):{erroLeitura:r[7].erro};
      var robos={noticias:NUCLEO.monRobos([{nome:"Sorocaba",d:js[0],campo:"noticias",idadeMax:8},{nome:"tecnologia",d:js[1],campo:"noticias",idadeMax:8},{nome:"rumores da MLB",d:js[2],campo:"liga",idadeMax:8},{nome:"Newsletter",d:js[3],campo:"grupos",idadeMax:14}],agora),
        vagas:NUCLEO.monRobos([{nome:"vagas",d:js[4],campo:"vagas",idadeMax:30}],agora)};
      PROC.filter(function(p){return p.onde==="github"}).forEach(function(p){var rb=robos[p.id],runs=gh&&gh.runs[p.workflow],d;
        if(runs&&runs.length)d=NUCLEO.monDeGithub(runs,p.crons,agora,gh.estados[p.workflow]);
        else if(rb&&rb.ultimo)d={ultima_execucao:rb.ultimo,ultimo_sucesso:rb.ultimo,ultima_ok:true,origem:"arquivo"};
        else d={erroLeitura:"execuções do GitHub indisponíveis"+(r[5].erro?": "+r[5].erro:"")};
        if(rb){d.registros=rb.texto;d.avisos=rb.avisos}dados[p.id]=d});
      var lista=PROC.map(function(p){var x=NUCLEO.monAvaliar(p,dados[p.id],agora);x.oque=p.oque;x.fonte=p.fonte;return x}),rot=dados.rotina&&dados.rotina.backup;
      return {quando:agora,lista:lista,gh:gh,ghErro:r[5].ok?"":r[5].erro,sinais:dono&&r[9].ok?r[9].v:null,relogio:r[4].ok&&r[4].v[0]?r[4].v[0].atualizado:null,backup:rot||null}});
    SIS_MON={quando:Date.now(),p:pr};pr.then(null,function(){SIS_MON={quando:0,p:null}});return pr}
  var SIS_MON_NOME={ok:"ok",atrasado:"atrasado",falhou:"falhou",desligado:"desligado",desconhecido:"sem informação"},SIS_MON_ICO={ok:"✓",atrasado:"⚠",falhou:"✗",desligado:"○",desconhecido:"?"};
  /* "falhas em 7 dias" só quando as execuções lidas cobrem os 7 dias; senão o rótulo diz a janela real (o GitHub devolve as 30 mais novas) */
  function sisMonFalhas(x,agora){if(x.falhas==null)return "falhas em 7 dias: não registradas";
    if(x.onde==="github"&&x.janela_desde&&x.execucoes_lidas>=30&&x.janela_desde>agora-NUCLEO.MON_JANELA_MS)return "falhas nas últimas "+x.execucoes_lidas+" execuções (desde "+sisQuando(x.janela_desde)+"): "+x.falhas;
    return "falhas em 7 dias: "+x.falhas}
  function sisMonLinha(x,R){var agora=R.quando,t=[],det=[],b=x.processo==="rotina"&&R.backup,li=h("li",x.estado==="ok"?null:{class:"alerta"+(x.estado==="falhou"?" falhou":"")}),g=h("span",{class:"grow"}),link=x.workflow?"https://github.com/raynercarvalho1/rac/actions/workflows/"+x.workflow:"";
    li.appendChild(h("span",{class:"sisdot",text:SIS_MON_ICO[x.estado]}));li.appendChild(g);
    g.appendChild(h("b",{text:x.nome+" · "+SIS_MON_NOME[x.estado]+(x.rodando?" (rodando agora)":"")}));
    g.appendChild(h("span",{class:"sub",style:"display:block",text:x.oque}));
    if(x.motivo)g.appendChild(h("span",{class:"sub",style:"display:block",text:x.motivo+(x.esperada?" (previsto para "+sisQuando(x.esperada)+")":"")}));
    g.appendChild(h("span",{class:"sub",style:"display:block",text:x.rotulo+": "+(x.ultima_execucao?sisQuando(x.ultima_execucao)+" ("+sisHa(new Date(x.ultima_execucao).toISOString())+")":"não registrada")+(x.duracao!=null?" · duração "+sisDur(x.duracao):"")+(x.registros?" · "+x.registros:"")}));
    if(x.historico&&x.historico.length){var fita=h("span",{class:"monhist",role:"img","aria-label":"Últimas "+x.historico.length+" execuções: "+x.historico.map(function(e){return e.e}).reverse().join(", ")});
      x.historico.slice().reverse().forEach(function(e){var s=h("i",{class:"mh "+e.e});racDica.ligar(s,function(){return [sisQuando(e.t),({ok:"execução com sucesso",falha:"execução com falha",rodando:"em execução"})[e.e]]});fita.appendChild(s)});g.appendChild(fita)}
    t.push("Último sucesso: "+(x.ultimo_sucesso?sisQuando(x.ultimo_sucesso):"não registrado")+" · "+sisMonFalhas(x,agora));
    if(x.estado==="falhou")t.push("Falha em "+sisQuando(x.ultima_falha||x.ultima_execucao)+(x.ultimo_sucesso?"; o último sucesso foi antes dela, sem execução bem-sucedida depois":"; sem nenhum sucesso registrado")+".");
    else if(x.recuperou)t.push("Falhou em "+sisQuando(x.ultima_falha)+" e recuperou em "+sisQuando(x.ultimo_sucesso)+".");
    if(x.erro&&x.estado!=="falhou")t.push("Erro: "+x.erro);
    if(x.processo==="rotina"&&R.relogio)t.push("Relógio: último dado "+sisHa(R.relogio));
    if(b)t.push("Backup de domingo: "+sisQuando(b.quando)+(b.ok?" ok":" com falha ("+b.erro+")")+" (vale o resumo da rotina; o arquivo no Storage não é conferido aqui)");
    t.push("Próxima prevista: "+(x.onde==="github"?"a partir de ":"")+sisQuando(x.proxima_prevista)+(x.onde!=="github"?"":x.atraso_tipico!=null?" (nas últimas, o GitHub começou cerca de "+sisMin(x.atraso_tipico)+" depois do horário)":" (o GitHub pode atrasar ou pular rodadas)"));
    t.push("Onde roda: "+(x.onde==="github"?"GitHub Actions":"Supabase (pg_cron)")+" · fonte da informação: "+x.fonte+(x.origem==="arquivo"?" · sem as execuções do GitHub agora: vale a data do arquivo do robô":""));
    t.push("Agendamento: "+x.crons.join(" e ")+" (UTC) · "+x.arquivo+(x.onde==="github"&&R.gh&&R.gh.cache?" · execuções do GitHub de "+sisQuando(R.gh.quando):""));
    t.forEach(function(z){det.push(h("span",{class:"sub",style:"display:block",text:z}))});
    if(link)det.push(h("span",{class:"sub",style:"display:block"},ext(link,"Ver este robô no GitHub","ghostbtn")));
    g.appendChild(h("details",{class:"mondet"},[h("summary",{text:"Detalhes"})].concat(det)));return li}
  /* uma ocorrência (incidente da tabela sinais): quando abriu, se já fechou, e se o push já saiu ou está esperando (silêncio das 22h às 7h ou limite de 3 por dia) */
  function sisMonOcorrencia(o){var f=o.fatos||{},fechada=o.estado==="fechado",t=[],q=function(x){return sisQuando(Date.parse(x))},urgente=o.severidade==="urgente",
      li=h("li",{class:fechada?"":urgente?"falha":"atraso"}),g=h("span",{class:"grow"});
    li.appendChild(h("span",{class:"sisdot",text:fechada?"✓":urgente?"✗":"⚠"}));li.appendChild(g);
    g.appendChild(h("b",{text:(f.nome||o.entidade)+" · "+(fechada?"resolvida":f.estado==="falhou"?"falhou":"atrasado")}));
    t.push("Aberta em "+q(o.detectado_em)+(fechada?" · resolvida em "+q(o.encerrado_em)+(o.encerramento==="desligado"?" (processo desligado)":""):" · ainda aberta"));
    t.push(o.notificado_em?"Aviso por push em "+q(o.notificado_em):fechada?"Sem push: resolvida antes do aviso":"Aviso por push ainda não enviado (silêncio das 22h às 7h ou limite de 3 por dia): sai no próximo envio permitido");
    if(f.motivo)t.push(f.motivo);
    if((o.historico||[]).length>1)t.push("Sequência: "+o.historico.map(function(e){return e.estado}).join(" → "));
    t.forEach(function(z){g.appendChild(h("span",{class:"sub",style:"display:block",text:z}))});return li}
  function sisMonitor(){
    var p=panel("Monitor de integrações","Cada rotina agendada: estado, última e próxima execução e de onde vem cada informação. Os robôs rodam no GitHub, que costuma atrasar e às vezes pula rodadas. Sem evidência, o painel diz que não dá para verificar."),
      barra=h("div",{class:"monbar"}),cards=h("div",{class:"moncards"}),alertas=h("div",{class:"monalertas"}),ul=h("ul",{class:"wl sissaude monint"}),oco=h("div",{class:"monocor"}),filtro="todos",R=null;
    p.appendChild(barra);p.appendChild(cards);p.appendChild(alertas);p.appendChild(ul);p.appendChild(oco);
    p.appendChild(h("div",{class:"vfil"},ext("https://github.com/raynercarvalho1/rac/actions","Ver os robôs no GitHub","ghostbtn")));
    function desenhar(){var P=NUCLEO.monPainel(R.lista),c=P.cartoes,gh=R.gh,bt=h("button",{type:"button",class:"ghostbtn",text:"Atualizar"});
      bt.onclick=function(){barra.textContent="Conferindo…";carregar(true)};
      barra.innerHTML="";barra.appendChild(h("span",{class:"sub",text:"Consultado em "+sisQuando(R.quando)+" · GitHub: "+(gh?(gh.cache?"cópia de "+sisQuando(gh.quando)+(gh.antigo?" (a consulta nova falhou)":" (renovada a cada 15 min)"):"consulta nova"):"indisponível"+(R.ghErro?" ("+R.ghErro+")":""))}));barra.appendChild(bt);
      cards.innerHTML="";[["todos","Monitoradas",c.todos,"processos agendados"],["normais","Normais",c.normais,"no horário, sem falha"],["atencao","Exigem atenção",c.atencao,"falhas e atrasos"],["semverif","Sem verificação",c.semverif,"desligados ou sem registro"]].forEach(function(x){
        var b=h("button",{type:"button",class:"moncard "+x[0]+(filtro===x[0]?" on":""),"aria-pressed":filtro===x[0]?"true":"false"},h("span",{class:"kl",text:x[1]}),h("b",{class:"kv",text:String(x[2])}),h("span",{class:"ksub",text:x[3]}));
        b.onclick=function(){filtro=filtro===x[0]?"todos":x[0];desenhar()};cards.appendChild(b)});
      alertas.innerHTML="";if(P.alertas.length){var ua=h("ul",{class:"wl sissaude monalert"});
        P.alertas.forEach(function(a){var rp=R.lista.filter(function(x){return x.processo===a.processo})[0],lk=rp&&rp.workflow?"https://github.com/raynercarvalho1/rac/actions/workflows/"+rp.workflow:"";
          ua.appendChild(h("li",{class:a.nivel},h("span",{class:"sisdot",text:a.nivel==="falha"?"✗":a.nivel==="atraso"?"⚠":"ℹ"}),h("span",{class:"grow"},h("b",{text:a.nome}),
            h("span",{class:"sub",style:"display:block",text:(a.nivel==="falha"?"Falhou em "+sisQuando(a.quando)+": ":"")+a.motivo}),a.erro?h("span",{class:"sub",style:"display:block",text:"Erro: "+a.erro}):null,
            h("span",{class:"sub",style:"display:block",text:"Onde: "+a.componente+" · fonte: "+a.fonte+(a.nivel==="info"?"":" · última execução registrada: "+sisQuando(a.quando))}),lk?ext(lk,"Investigar no GitHub","ghostbtn"):null)))});
        alertas.appendChild(h("h3",{class:"monh",text:"Alertas e observações"}));alertas.appendChild(ua)}
      ul.innerHTML="";var l=NUCLEO.monFiltro(R.lista,filtro);if(!l.length)ul.appendChild(h("li",null,h("span",{class:"sub",text:"Nenhum processo nesta categoria."})));
      l.forEach(function(x){ul.appendChild(sisMonLinha(x,R))});
      oco.innerHTML="";if(R.sinais){oco.appendChild(h("h3",{class:"monh",text:"Ocorrências recentes"}));
        if(!R.sinais.length)oco.appendChild(h("p",{class:"sub",text:"Nenhuma ocorrência registrada pelo vigia."}));
        else{var uo=h("ul",{class:"wl sissaude monalert"});R.sinais.forEach(function(o){uo.appendChild(sisMonOcorrencia(o))});oco.appendChild(uo)}}}
    function carregar(forcar){sisMonColetar(forcar).then(function(r){R=r;desenhar()},function(e){barra.textContent="Não consegui montar o monitor ("+(e&&e.message||e)+").";logErro("monitor de integrações",e)})}
    barra.appendChild(h("span",{class:"sub",text:"Conferindo…"}));carregar(false);return p}
  /* o resumo de uma linha na página Sistema: a mesma coleta, sem repetir a leitura */
  function sisMonitorResumo(){var p=panel("Monitor de integrações","As rotinas agendadas do RAC, uma a uma."),t=h("p",{class:"sub",text:"Conferindo…"});p.appendChild(t);
    p.appendChild(h("div",{class:"vfil"},h("a",{class:"ghostbtn",href:"#monitor",text:"Abrir o Monitor"})));
    sisMonColetar(false).then(function(r){var c=NUCLEO.monPainel(r.lista).cartoes;t.textContent=c.todos+" processos: "+c.normais+" normais, "+c.atencao+" exigem atenção, "+c.semverif+" sem verificação."},
      function(){t.textContent="Não consegui conferir agora. Abra o Monitor para tentar de novo."});return p}
  function renderMonitor(){var root=$("#monitor-view");root.innerHTML="";root.appendChild(h("a",{class:"ghostbtn",href:"#sistema",text:"← Sistema"}));
    try{root.appendChild(sisMonitor())}catch(e){logErro("monitor de integrações",e)}}
  /* baixa o backup automático mais novo e confere se ele restauraria tudo (sem gravar nada): JSON íntegro, todas as tabelas, sem ids repetidos e com a quantidade de hoje */
  function sisTesteRestauracao(arq){
    return SB.storage.from("backups").download(EU.id+"/"+arq.name).then(function(r){if(r.error)throw r.error;return r.data.text()}).then(function(txt){
      var j=JSON.parse(txt),tab=j.tabelas||{},probs=[],det={};
      return Promise.all(SIS_TABS.map(sisContar)).then(function(agora){
        SIS_TABS.forEach(function(t,i){var l=tab[t];if(!Array.isArray(l)){if(["lista","bebe"].indexOf(t)<0||agora[i])probs.push(t+" fora do backup");return}
          var ids={},rep=0;l.forEach(function(x){var k=x.id!=null?x.id:x.chave||x.data;if(k!=null){if(ids[k])rep++;ids[k]=1}});if(rep)probs.push(t+": "+rep+" ids repetidos");
          det[t]=[l.length,agora[i]];if(agora[i]!=null&&l.length<agora[i]*0.8&&agora[i]-l.length>5)probs.push(t+": "+l.length+" no backup, "+agora[i]+" hoje")});
        var res={quando:new Date().toISOString(),arquivo:arq.name,ok:!probs.length,problemas:probs,tabelas:det};pessoalGravar("testeRestauracao",res);return res})})}
  /* ===== RAC Intelligence: gasto do mês (reservado, estimado pelo RAC, cobrado), alertas, modo, chamadas incertas e preços.
     Só o dono altera; a casa vê. A estimativa do RAC não é a fatura: a cobrança efetiva vem do Console da Anthropic. */
  function sisIA(){
    var p=panel("RAC Intelligence","Quanto a IA já usou neste mês e o que precisa da sua atenção."),corpo=h("div",null,h("p",{class:"sub",text:"Carregando…"}));p.appendChild(corpo);
    var usd=NUCLEO.iaUsd;
    /* um indicador: rótulo, valor e, se houver, uma linha menor embaixo (ex.: o valor em reais) */
    function kpi(rot,val,sub){return h("div",null,h("span",{class:"kl",text:rot}),h("b",{class:"kv",text:val}),sub?h("span",{class:"ksub",text:sub}):null)}
    function iaQuando(iso){return new Date(iso).toLocaleString("pt-BR",{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"})}
    /* histórico das chamadas pagas (o DEMO não grava): só leitura de ia_uso. O banco limita o que cada um vê: o dono, a casa
       toda; quem é da casa, só as próprias chamadas. O filtro e a contagem ficam entre um desenho e outro */
    var HIST={mes:"",modulo:"",n:20},HIST_COLS="id,criado_em,enviado_em,modulo,acao,idempotencia,modelo,estado,reservado_usd,estimado_usd,tokens_entrada,tokens_saida,ms,erro_codigo,reconciliado_cobrado,reconciliado_usd,reconciliado_em";
    function historico(mesAtual){
      if(!HIST.mes)HIST.mes=mesAtual;
      function opc(v,t,sel){var o=h("option",{value:v,text:t});if(v===sel)o.selected=true;return o}
      var sm=h("select",{"aria-label":"Mês do histórico"},NUCLEO.iaCompetencias(mesAtual,12).map(function(m){return opc(m,NUCLEO.iaNomeMes(m),HIST.mes)})),
        sd=h("select",{"aria-label":"Módulo do histórico"},[["","Todos os módulos"],["abastecimento","Abastecimento"],["mercado","Nota do mercado"],["newsletter","Newsletter"]].map(function(x){return opc(x[0],x[1],HIST.modulo)})),
        lista=h("div",null,h("p",{class:"sub",text:"Carregando…"}));
      sm.onchange=function(){HIST.mes=sm.value;HIST.n=20;carregar()};sd.onchange=function(){HIST.modulo=sd.value;HIST.n=20;carregar()};
      /* a Newsletter diz de qual edição é a chamada (data da chave e turno pela hora), para o custo por edição */
      function item(u){var x=NUCLEO.iaUsoLinha(u,Date.now()),ed=u.acao==="newsletter.resumo"?NUCLEO.nlDataDaChave(u.idempotencia):"",
          det=[ed?"edição de "+dataBR(ed).slice(0,5)+" das "+NUCLEO.NL_TURNOS[NUCLEO.nlTurno(Date.parse(u.criado_em))]:"",iaQuando(u.criado_em),u.modelo||""];
        if(u.tokens_entrada!=null)det.push(NUCLEO.iaNum(u.tokens_entrada,0)+" → "+NUCLEO.iaNum(u.tokens_saida||0,0)+" tokens");
        if(u.reconciliado_em)det.push("conferida em "+new Date(u.reconciliado_em).toLocaleDateString("pt-BR"));
        return h("li",null,h("span",{class:"grow"},h("b",{text:NUCLEO.iaModulo(u.modulo)+" · "+x.estado}),h("span",{class:"sub",text:det.filter(Boolean).join(" · ")})),
          h("span",{class:"end",text:x.custo==null?"—":usd(x.custo)+" · "+x.custoTxt}))}
      function carregar(){
        var q=SB.from("ia_uso").select(HIST_COLS,{count:"exact"}).eq("mes",HIST.mes);if(HIST.modulo)q=q.eq("modulo",HIST.modulo);
        q.order("criado_em",{ascending:false}).range(0,HIST.n-1).then(function(r){if(r.error)throw new Error(r.error.message);
          var l=r.data||[],tot=r.count==null?l.length:r.count;lista.innerHTML="";
          if(!l.length){lista.appendChild(h("p",{class:"empty",text:"Nenhuma chamada paga em "+NUCLEO.iaNomeMes(HIST.mes)+(HIST.modulo?" neste módulo":"")+"."}));return}
          lista.appendChild(h("p",{class:"sub",text:"Mostrando "+l.length+" de "+tot+(tot===1?" chamada":" chamadas")+", da mais nova para a mais antiga."}));
          lista.appendChild(h("ul",{class:"wl iahist"},l.map(item)));
          if(l.length<tot){var mais=h("button",{type:"button",class:"ghostbtn",text:"Ver mais"});mais.onclick=function(){HIST.n+=20;carregar()};lista.appendChild(h("div",{class:"vfil"},mais))}})
        .catch(function(e){lista.innerHTML="";lista.appendChild(h("p",{class:"empty",text:"Não consegui carregar o histórico ("+e.message+")."}))})}
      carregar();
      return h("div",null,
        h("p",{class:"sub",text:isOwner()?"Todas as chamadas pagas da casa. Leituras em demonstração não aparecem: elas não usam a IA de verdade.":"As suas chamadas pagas (o dono vê as da casa toda). Leituras em demonstração não aparecem."}),
        h("div",{class:"vfil"},sm,sd),lista)}
    /* conferência das chamadas incertas, dentro do painel: o campo começa vazio (nada de aceitar a reserva como cobrança),
       o valor é validado antes e cada decisão pede confirmação. O banco só aceita "incerta" ou "parada há mais de 10 minutos",
       da casa do dono, uma vez (o estado muda para "reconciliado") */
    function conferir(l){
      var ul=h("ul",{class:"wl iahist"});
      l.forEach(function(u){
        var x=NUCLEO.iaUsoLinha(u,Date.now()),acoes=h("div",{class:"vfil iaconf"}),msg=h("p",{class:"sub",role:"status"});
        var li=h("li",null,h("span",{class:"grow"},h("b",{text:NUCLEO.iaModulo(u.modulo)+" · "+x.estado}),
          h("span",{class:"sub",text:iaQuando(u.criado_em)+" · "+(u.modelo||"")+" · reserva "+usd(u.reservado_usd)+" · id "+u.id})),acoes,msg);
        function inicio(){acoes.innerHTML="";msg.textContent="";
          if(!x.conferir){msg.textContent="Ainda em andamento: dá para conferir 10 minutos depois do envio.";return}
          var sim=h("button",{type:"button",class:"ghostbtn",text:"Foi cobrada"}),nao=h("button",{type:"button",class:"ghostbtn",text:"Não foi cobrada"});
          sim.onclick=cobrada;nao.onclick=naoCobrada;acoes.appendChild(sim);acoes.appendChild(nao)}
        function enviar(cobrado,valor,botoes){botoes.forEach(function(b){b.disabled=true});msg.textContent="Gravando…";
          SB.rpc("ia_reconciliar",{p_id:u.id,p_cobrado:cobrado,p_valor_usd:cobrado?valor:0}).then(sbOk)
          .then(function(okr){if(okr){desenhar();return}msg.textContent="Esta chamada não pode mais ser conferida (talvez já tenha sido). Recarregue o painel.";botoes.forEach(function(b){b.disabled=false})})
          .catch(function(e){msg.textContent="Não consegui gravar: "+e.message;botoes.forEach(function(b){b.disabled=false})})}
        function cobrada(){acoes.innerHTML="";msg.textContent="";
          var v=h("input",{type:"text",inputmode:"decimal",placeholder:"ex.: 0,0021","aria-label":"Valor cobrado por esta chamada, em US$"}),
            ok=h("button",{type:"button",text:"Confirmar"}),volta=h("button",{type:"button",class:"ghostbtn",text:"Cancelar"});
          ok.onclick=function(){var r=NUCLEO.iaValorUsd(v.value,100);if(!r.ok){msg.textContent=r.motivo;return}enviar(true,r.valor,[ok,volta])};volta.onclick=inicio;
          acoes.appendChild(h("label",null,"Quanto foi cobrado, em US$",v));acoes.appendChild(ok);acoes.appendChild(volta);
          msg.textContent="Veja no Console da Anthropic (uso do dia desta chamada). Na dúvida, cancele: a reserva continua contando, que é o lado seguro.";v.focus()}
        function naoCobrada(){acoes.innerHTML="";
          var ok=h("button",{type:"button",text:"Confirmar: não foi cobrada"}),volta=h("button",{type:"button",class:"ghostbtn",text:"Cancelar"});
          ok.onclick=function(){enviar(false,0,[ok,volta])};volta.onclick=inicio;acoes.appendChild(ok);acoes.appendChild(volta);
          msg.textContent="Confirme só se o Console não mostrar cobrança: a reserva de "+usd(u.reservado_usd)+" deixa de contar no mês."}
        inicio();ul.appendChild(li)});
      return h("div",null,h("h3",{class:"dayh",text:"Chamadas para conferir"}),
        h("p",{class:"sub",text:"A IA pode ter cobrado ou não (tempo esgotado, falha de rede). Até você conferir, a reserva de cada uma continua contando no mês."}),
        ul,l.length>=50?h("p",{class:"sub",text:"Mostrando as 50 mais novas."}):null)}
    /* uso dos últimos meses para o comparativo: lido em páginas (o Supabase devolve até 1.000 linhas por consulta).
       Passando de 10 páginas, avisa que é parcial em vez de mostrar um total errado */
    function usoDesde(desde){var tudo=[],PAG=1000,MAX=10;
      function pag(i){return SB.from("ia_uso").select("mes,estado,estimado_usd,reservado_usd,reconciliado_cobrado,reconciliado_usd").gte("mes",desde)
        .order("criado_em",{ascending:true}).order("id",{ascending:true}).range(i*PAG,i*PAG+PAG-1)
        .then(function(r){if(r.error)throw new Error(r.error.message);var l=r.data||[];tudo=tudo.concat(l);return l.length===PAG&&i+1<MAX?pag(i+1):{linhas:tudo,parcial:l.length===PAG}})}
      return pag(0)}
    /* custos por mês: o que o RAC registrou × o que foi cobrado no Console (copiado pelo dono), com a diferença.
       Mês sem cobrança registrada fica "não conferido"; nada é inventado */
    function custos(mesAtual,cobs){
      var box=h("div",null,h("p",{class:"sub",text:"Carregando…"})),meses=NUCLEO.iaCompetencias(mesAtual,12);
      usoDesde(meses[meses.length-1]).then(function(u){
        var l=NUCLEO.iaMeses(u.linhas,cobs).filter(function(x){return x.mes>=meses[meses.length-1]});box.innerHTML="";
        if(u.parcial)box.appendChild(h("p",{class:"qrwarn",text:"⚠ Há chamadas demais para somar aqui: os totais abaixo são parciais."}));
        if(!l.length){box.appendChild(h("p",{class:"empty",text:"Ainda não há chamadas pagas nem cobranças registradas."}));return}
        var mx=Math.max.apply(null,l.map(function(x){return Math.max(x.rac,x.cobrado||0)}).concat([0]))||1;
        function barra(x,tipo){var v=tipo==="rac"?x.rac:x.cobrado,nome=(tipo==="rac"?"RAC":"Console")+" · "+NUCLEO.iaNomeMes(x.mes),
            txt=tipo==="rac"?usd(x.rac):x.cobrado==null?"não conferido":usd(x.cobrado),
            b=h("button",{type:"button",class:"hb"},h("span",{class:"hbl"},tipo==="rac"?"Pelo RAC":"No Console",h("small",{text:NUCLEO.iaNomeMes(x.mes)})),
              h("span",{class:"hbt"},h("span",{class:"hbf"+(tipo==="rac"?"":" iacons"),style:"width:"+(v?Math.max(2,v/mx*100):0).toFixed(1)+"%"})),h("span",{class:"hbv",text:txt}));
          racDica.ligar(b,function(){return [nome,tipo==="rac"?x.n+(x.n===1?" chamada":" chamadas")+(x.aberto?" · "+usd(x.aberto)+" ainda em aberto":""):x.difTxt+(x.cobradoBrl!=null?" · "+NUCLEO.iaReais(x.cobradoBrl)+" pagos":"")]});return b}
        box.appendChild(h("div",{class:"hbars"},l.slice(0,6).map(function(x){return [barra(x,"rac"),barra(x,"cons")]})));
        box.appendChild(h("ul",{class:"wl iahist"},l.map(function(x){
          return h("li",null,h("span",{class:"grow"},h("b",{text:NUCLEO.iaNomeMes(x.mes)}),
            h("span",{class:"sub",text:"RAC "+usd(x.rac)+" · Console "+(x.cobrado==null?"não conferido":usd(x.cobrado)+(x.cobradoBrl!=null?" ("+NUCLEO.iaReais(x.cobradoBrl)+")":""))+(x.aberto?" · em aberto "+usd(x.aberto):"")+(x.obs?" · "+x.obs:"")})),
            h("span",{class:"end",text:x.difTxt}))})))})
      .catch(function(e){box.innerHTML="";box.appendChild(h("p",{class:"empty",text:"Não consegui somar os meses ("+e.message+")."}))});
      /* registrar o que o Console cobrou, por competência (o mês da fatura), com confirmação antes de substituir */
      var mes=h("input",{type:"month",value:String(mesAtual||"").slice(0,7),"aria-label":"Mês da cobrança"}),
        vu=h("input",{type:"text",inputmode:"decimal",placeholder:"ex.: 0,42","aria-label":"Valor cobrado em US$"}),
        vb=h("input",{type:"text",inputmode:"decimal",placeholder:"opcional","aria-label":"Valor pago em R$ (opcional)"}),
        ob=h("input",{type:"text",maxlength:"300",placeholder:"opcional (ex.: inclui outros usos da conta)","aria-label":"Observação"}),
        gr=h("button",{type:"button",text:"Registrar cobrança"}),msg=h("p",{class:"sub",role:"status"}),conf=h("div",{class:"vfil"});
      function gravar(o){gr.disabled=true;msg.textContent="Gravando…";conf.innerHTML="";
        SB.from("ia_cobranca").upsert(o).then(sbOk).then(function(){desenhar()}).catch(function(e){gr.disabled=false;msg.textContent="Não consegui gravar: "+e.message})}
      gr.onclick=function(){conf.innerHTML="";var m=NUCLEO.iaMesIso(mes.value),a=NUCLEO.iaValorUsd(vu.value,1000),r=vb.value.trim()?NUCLEO.iaValorUsd(vb.value,100000,true):{ok:true,valor:null};
        if(!m){msg.textContent="Escolha o mês da cobrança.";return}if(m>NUCLEO.iaMesIso(mesAtual)){msg.textContent="Esse mês ainda não chegou.";return}
        if(!a.ok){msg.textContent=a.motivo;return}if(!r.ok){msg.textContent=r.motivo;return}
        var o={dono:EU.id,mes:m,valor_usd:a.valor,valor_brl:r.valor,observacao:ob.value.trim().slice(0,300)||null,informado_em:new Date().toISOString()},
          ja=cobs.filter(function(x){return NUCLEO.iaMesIso(x.mes)===m})[0];
        if(!ja){gravar(o);return}
        var sim=h("button",{type:"button",text:"Substituir"}),nao=h("button",{type:"button",class:"ghostbtn",text:"Cancelar"});
        sim.onclick=function(){gravar(o)};nao.onclick=function(){conf.innerHTML="";msg.textContent=""};
        msg.textContent=NUCLEO.iaNomeMes(m)+" já tem "+(ja.valor_usd==null?"um registro":usd(ja.valor_usd))+". Substituir por "+usd(a.valor)+"?";conf.appendChild(sim);conf.appendChild(nao)};
      return h("div",null,
        h("p",{class:"sub",text:"\"Pelo RAC\" é o que o RAC registrou (estimativa das leituras e valores já conferidos). \"No Console\" é o que você copiou do Console da Anthropic, que mostra a conta inteira: outros usos da mesma conta aparecem lá e não aqui."}),
        box,h("div",{class:"wform iacob"},h("div",{class:"two"},h("label",null,"Mês da cobrança",mes),h("label",null,"Cobrado no Console (US$)",vu)),
          h("div",{class:"two"},h("label",null,"Pago em reais (R$)",vb),h("label",null,"Observação",ob))),
        h("div",{class:"vfil"},gr),conf,msg)}
    /* seção recolhível; com uma função, o conteúdo só é montado (e só consulta o banco) quando a pessoa abre */
    function secao(titulo,conteudo){var d=h("details",{class:"famvals iasec"},h("summary",{text:titulo})),feito=false;
      if(typeof conteudo!=="function")d.appendChild(conteudo);
      else d.addEventListener("toggle",function(){if(d.open&&!feito){feito=true;d.appendChild(conteudo())}});
      return d}
    function iaDias(iso){return Math.round((Date.now()-new Date(iso+"T12:00:00"))/864e5)}
    function desenhar(){
      Promise.all([SB.rpc("ia_totais_mes").then(sbOk),SB.from("ia_config").select("*").maybeSingle().then(sbOk),SB.from("ia_precos").select("*").then(sbOk),
        isOwner()?SB.from("ia_uso").select("id,criado_em,modulo,acao,modelo,estado,reservado_usd,erro_codigo,enviado_em").in("estado",["incerto","enviando"]).order("criado_em",{ascending:false}).limit(50).then(sbOk):Promise.resolve([]),
        isOwner()?SB.from("ia_cobranca").select("*").order("mes",{ascending:false}).limit(24).then(sbOk):Promise.resolve([])])
      .then(function(r){
        var t=r[0]||{},semConfig=!r[1],cfg=r[1]||{modo:"DEMO",limite_brl:50,cambio_brl_usd:6,margem_impostos:0.12,margem_seguranca:0.1},s=NUCLEO.iaResumo(t,cfg),al=NUCLEO.iaAlerta(s);
        function brl(v){return "≈ "+NUCLEO.iaBrl(v,cfg)}
        var cobMes=(r[4]||[]).filter(function(x){return NUCLEO.iaMesIso(x.mes)===NUCLEO.iaMesIso(s.mes)})[0],mesAtual=s.mes||NUCLEO.iaCompetencias(hojeISO(),1)[0];
        /* modo por leitura, como o servidor decide: casa em REAL + leitura liberada (acoes_reais, 016) + papel; o Mercado fica sempre em DEMO nesta fase */
        var reais=cfg.modo==="REAL"&&Array.isArray(cfg.acoes_reais)?cfg.acoes_reais:[],reaisCasa=Array.isArray(cfg.acoes_reais_casa)?cfg.acoes_reais_casa:[];
        corpo.innerHTML="";
        /* 1) o que pede atenção primeiro: alerta do limite, configuração faltando, preço desatualizado */
        if(al)corpo.appendChild(h("p",{class:al.forte?"qrwarn":"sub",text:al.texto}));
        if(semConfig)corpo.appendChild(h("p",{class:"qrwarn",text:"A configuração da IA desta casa ainda não foi criada (é feita uma vez no SQL Editor; docs/rac-intelligence.md, Fase B). Até lá, tudo funciona só em DEMONSTRAÇÃO."}));
        (r[2]||[]).filter(function(x){return iaDias(x.conferido_em)>30}).forEach(function(x){
          corpo.appendChild(h("p",{class:"qrwarn",text:"⚠ O preço de "+x.modelo+" foi conferido há "+iaDias(x.conferido_em)+" dias. Confira na página oficial e atualize no SQL Editor."}))});
        /* 2) a situação do mês: quatro números grandes; o resto em uma linha */
        corpo.appendChild(h("h3",{class:"dayh",text:"Situação de "+(NUCLEO.iaNomeMes(s.mes)||"este mês")}));
        corpo.appendChild(h("div",{class:"kgasto iakpi"},
          kpi("Disponível no mês",usd(s.disponivel),brl(s.disponivel)),
          kpi("Usado no mês",usd(s.comprometido),s.pct+"% do limite · "+brl(s.comprometido)),
          kpi("Limite do mês",usd(s.teto),brl(s.teto)+" de "+NUCLEO.iaReais(cfg.limite_brl)),
          kpi("Modo",cfg.modo==="REAL"?"REAL":"DEMO",cfg.modo==="REAL"?"leituras de verdade, pagas":"leituras simuladas, sem custo")));
        corpo.appendChild(h("p",{class:"sub",text:NUCLEO.iaEstados(t.por_estado)}));
        corpo.appendChild(h("p",{class:"sub",text:"Estimado pelo RAC "+usd(s.estimado)+" (leituras concluídas) · reservado em aberto "+usd(s.aberto)+" · cobrado no Console: "+
          (cobMes&&cobMes.valor_usd!=null?usd(cobMes.valor_usd)+(cobMes.valor_brl!=null?" ("+NUCLEO.iaReais(cobMes.valor_brl)+")":""):"não conferido")+"."}));
        corpo.appendChild(h("p",{class:"sub",text:"Por leitura: Abastecimento "+(reais.indexOf("abastecimento.interpretar")>=0?"REAL ("+(reaisCasa.indexOf("abastecimento.interpretar")>=0?"dono e casa":"só o dono; a casa em DEMO")+")":"DEMO")+" · Nota do mercado DEMO (fixo nesta fase) · Newsletter "+(reais.indexOf("newsletter.resumo")>=0?"REAL (resumo automático às 6h, 12h e 18h; só o dono)":"DEMO")+"."}));
        var pm=t.por_modulo||{};if(Object.keys(pm).length)corpo.appendChild(h("p",{class:"sub",text:"Usado por módulo: "+Object.keys(pm).map(function(k){return NUCLEO.iaModulo(k)+" "+usd(pm[k])}).join(" · ")}));
        /* 3) o que o dono precisa decidir: chamadas incertas (quem confere de verdade é o banco, ia_reconciliar) */
        if(isOwner()&&r[3].length)corpo.appendChild(conferir(r[3]));
        /* 4) o resto, recolhido */
        corpo.appendChild(secao("Histórico de chamadas pagas",function(){return historico(mesAtual)}));
        if(isOwner())corpo.appendChild(secao("Custos por mês: RAC × Console",function(){return custos(mesAtual,r[4]||[])}));
        corpo.appendChild(secao("Preços dos modelos",h("div",null,(r[2]||[]).map(function(x){var dias=iaDias(x.conferido_em);
            return h("p",{class:dias>30?"qrwarn":"sub",text:x.modelo+": "+usd(x.entrada_usd_mtok)+" / "+usd(x.saida_usd_mtok)+" por milhão de tokens (entrada / saída), conferido em "+dataBR(x.conferido_em)+(dias>30?". Confira o preço de novo na página oficial.":".")})}),
          h("p",{class:"sub",text:"Os preços ficam numa tabela do banco, com a fonte e a data da conferência, e só mudam pelo SQL Editor."}))));
        corpo.appendChild(secao("Como funciona",h("div",null,
          h("p",{class:"sub",text:"DEMONSTRAÇÃO ou REAL: em DEMONSTRAÇÃO a leitura é simulada, não custa nada e não pode ser salva. Em REAL o Claude lê de verdade, usa o orçamento e nada é gravado antes de você tocar em Salvar. O modo é decidido pelo servidor e não pode ser trocado pelo site: o modo REAL e as leituras liberadas mudam só pelo SQL Editor."}),
          h("p",{class:"sub",text:"Reserva: antes de cada leitura REAL, o RAC separa o máximo que ela pode custar. Se não couber no limite do mês, a leitura é recusada e nada é cobrado."}),
          h("p",{class:"sub",text:"Usado no mês = leituras concluídas (pela estimativa) + reservas em aberto + valores já conferidos. Disponível = limite do mês − usado."}),
          h("p",{class:"sub",text:"A estimativa do RAC (uso informado pela API × tabela de preços) não é a fatura: a cobrança efetiva está no Console da Anthropic. O limite do mês (o teto interno do RAC) é do RAC: quando acaba, o RAC não faz novas leituras REAL. O limite de gasto da conta na Anthropic é outro e é configurado no Console."}),
          h("p",{class:"sub",text:"Chamada incerta: quando não deu para saber se a Anthropic cobrou (tempo esgotado, falha de rede). A reserva dela continua contando até você conferir."}))));
        /* 5) configuração (só o dono, e só os campos de limite: o banco não deixa o site mudar o modo nem as leituras liberadas, 016) */
        if(!isOwner()||semConfig)return;
        function campo(rot,k,passo){var i=h("input",{type:"number",step:passo,value:String(cfg[k]),"aria-label":rot});i.dataset.k=k;return h("label",null,rot,i)}
        var form=h("div",{class:"wform"},h("div",{class:"two"},campo("Limite mensal (R$)","limite_brl","1"),campo("Câmbio (R$ por US$)","cambio_brl_usd","0.01")),
          h("div",{class:"two"},campo("Margem de impostos (0,12 = 12%)","margem_impostos","0.01"),campo("Margem de segurança (0,10 = 10%)","margem_seguranca","0.01")));
        var salvar=h("button",{type:"button",text:"Salvar limites"});salvar.onclick=function(){var o={};form.querySelectorAll("input").forEach(function(i){o[i.dataset.k]=parseFloat(i.value)});gravar(o)};
        corpo.appendChild(secao("Configurações do limite",h("div",null,
          h("p",{class:"sub",text:"O limite do mês em dólar sai destes campos: limite em reais ÷ (câmbio × (1 + impostos)) × (1 − margem de segurança). O modo não muda por aqui."}),
          form,h("div",{class:"vfil"},salvar))))})
      .catch(function(e){corpo.innerHTML="";corpo.appendChild(h("p",{class:"empty",text:"O RAC Intelligence ainda não está disponível ("+e.message+")."}))})}
    /* só altera a linha que já existe (UPDATE); se nada mudou, a linha não existe ou a pessoa não é o dono.
       Só os campos de limite passam: o modo nunca é enviado pelo site */
    var SIS_IA_CAMPOS=["limite_brl","cambio_brl_usd","margem_impostos","margem_seguranca"];
    function gravar(mud){var o={atualizado_em:new Date().toISOString()};SIS_IA_CAMPOS.forEach(function(k){if(typeof mud[k]==="number"&&isFinite(mud[k]))o[k]=mud[k]});
      SB.from("ia_config").update(o).eq("dono",EU.id).select("dono").then(sbOk)
      .then(function(l){if(!l||!l.length)alert("Não salvei: a configuração da IA desta casa ainda não existe ou só o dono pode alterar.");desenhar()})
      .catch(function(e){alert("Não consegui salvar: "+e.message)})}
    desenhar();return p}
  function renderSistema(){
    var root=$("#sistema-view");root.innerHTML="";
    /* a versão que este aparelho está usando: se não for a mais nova, é só fechar e abrir o site de novo */
    root.appendChild(h("p",{class:"sub sisversao",text:"Versão do site neste aparelho: "+MOD_VERSAO}));
    try{root.appendChild(sisSaude())}catch(e){logErro("saúde do RAC",e)}
    try{root.appendChild(sisMonitorResumo())}catch(e){logErro("monitor de integrações",e)}
    if(typeof iaLigada==="function"&&iaLigada())try{root.appendChild(sisIA())}catch(e){logErro("RAC Intelligence",e)}
    /* sincronização e conflitos */
    var ps=panel("Sincronização","Os dados pessoais ficam na sua conta e com uma cópia neste aparelho. Se o mesmo dado mudar em dois lugares, você escolhe qual vale.");
    var np=pendentes(),nc=Object.keys(SIS.conflitos);
    ps.appendChild(h("div",{class:"kgasto"},h("div",null,h("span",{class:"kl",text:"Situação"}),h("b",{class:"kv",text:nc.length?"conflito":SIS.falhaSinc?"sem conexão":np.length?"pendente":"sincronizado"})),
      h("div",null,h("span",{class:"kl",text:"Última sincronização"}),h("b",{class:"kv",text:SIS.ultimaSinc?new Date(SIS.ultimaSinc).toLocaleString("pt-BR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"}):"—"})),
      h("div",null,h("span",{class:"kl",text:"Alterações pendentes"}),h("b",{class:"kv",text:String(np.length)}))));
    if(SIS.falhaSinc)ps.appendChild(h("p",{class:"qrwarn",text:"⚠ "+SIS.falhaSinc}));
    if(np.length)ps.appendChild(h("p",{class:"sub",text:"Pendentes: "+np.map(function(k){return NOMES_CHAVE[k]||k}).join(", ")+". Sobem sozinhas quando a conta responder."}));
    nc.forEach(function(ch){var c=SIS.conflitos[ch],b1=h("button",{type:"button",text:"Manter a deste aparelho"}),b2=h("button",{type:"button",class:"ghostbtn",text:"Ficar com a da conta"});
      b1.onclick=function(){SIS.versao[ch]=c.tConta;delete SIS.conflitos[ch];pessoalGravar(ch,c.local,function(){renderSistema()})};
      b2.onclick=function(){PESSOAL[ch]=c.conta;copiaGravar(ch,c.conta,true,c.tConta);SIS.versao[ch]=c.tConta;delete SIS.conflitos[ch];syncSelo();renderSistema()};
      ps.appendChild(h("div",{class:"conx"},h("b",{text:"⚠ "+(NOMES_CHAVE[ch]||ch)+" mudou aqui e em outro lugar"}),
        h("p",{class:"sub",text:"Neste aparelho: "+resumoValor(c.local)+" (mudou em "+new Date(c.tLocal).toLocaleString("pt-BR")+") · Na conta: "+resumoValor(c.conta)+" (mudou em "+new Date(c.tConta).toLocaleString("pt-BR")+")"}),h("div",{class:"vfil"},b1,b2)))});
    var sinc=h("button",{type:"button",class:"ghostbtn",text:"Sincronizar agora"});sinc.onclick=function(){sinc.disabled=true;pessoalCarregar().then(function(){SIS.falhaSinc=null}).catch(function(e){SIS.falhaSinc=e.message;logErro("sincronização",e)}).then(function(){reenviarPendentes();renderSistema()})};
    ps.appendChild(h("div",{class:"vfil"},sinc));root.appendChild(ps);
    /* backup e restauração ficam na Central de Segurança */
    var pb=panel("Backup e segurança","Exportar, restaurar com prévia, histórico dos backups, verificação em duas etapas e a auditoria das permissões.");
    pb.appendChild(h("p",null,h("b",{text:"Último backup baixado: "}),PESSOAL.ultimoBackup?dataBR(PESSOAL.ultimoBackup):"nunca"));
    pb.appendChild(h("div",{class:"vfil"},h("a",{class:"ghostbtn pri",href:"#seguranca",text:"Abrir a Central de Segurança"})));
    root.appendChild(pb);
    root.appendChild(pushPainel());
    /* rotina automática */
    var pr=panel("Rotina automática","Todo dia às 6h o servidor atualiza a Garmin, avisa os alertas de preço do Mercado e, aos domingos, guarda um backup. Se a Garmin falhar, tenta de novo às 8h15, 10h15, 13h15 e 18h15. A notificação da manhã e a prévia da noite saem na hora escolhida em Resumos diários, acima.");
    var lr=h("ul",{class:"wl"},h("li",null,h("span",{class:"sub",text:"Carregando…"})));pr.appendChild(lr);root.appendChild(pr);
    Promise.resolve().then(function(){return SB.from("rotina_log").select("quando,ok,resumo").order("quando",{ascending:false}).limit(10)}).catch(function(e){return {error:e}}).then(function(r){lr.innerHTML="";
      if(r.error){lr.appendChild(h("li",null,h("span",{class:"qrwarn",text:/rotina_log|relation|schema cache/i.test(r.error.message)?"A rotina ainda não está ligada: falta rodar o supabase/008_sistema.sql.":"Não consegui ler ("+r.error.message+")."})));return}
      if(!r.data.length){lr.appendChild(h("li",null,h("span",{class:"sub",text:"Ainda não rodou. A primeira vez é amanhã às 6h."})));return}
      r.data.forEach(function(x){var s=x.resumo||{},partes=[];if(s.garmin_dias&&s.garmin_dias.salvos!=null)partes.push(s.garmin_dias.salvos+" dias da Garmin");if(s.garmin_treinos&&s.garmin_treinos.salvas!=null)partes.push(s.garmin_treinos.salvas+" treinos conferidos");
        if(s.alertas&&s.alertas.itens!=null)partes.push(s.alertas.itens+" avisos"+(s.alertas.telegram?" (Telegram: "+s.alertas.telegram+(s.alertas.push?"; notificação: "+s.alertas.push:"")+")":""));if(typeof s.chuva==="string"&&s.chuva!=="sem chuva")partes.push("chuva");if(s.backup&&!s.backup.erro)partes.push("backup feito");
        Object.keys(s).forEach(function(k){if(s[k]&&s[k].erro)partes.push("⚠ "+k+": "+s[k].erro)});
        lr.appendChild(h("li",{class:x.ok?null:"alerta"},h("span",{class:"grow"},h("b",{text:new Date(x.quando).toLocaleString("pt-BR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})+(x.ok?" · ok":" · com falha")}),h("span",{class:"sub",text:partes.join(" · ")}))))})});
    /* falhas */
    var pf=panel("Falhas recentes","O que deu errado no site ou na rotina, com a mensagem, para não depender do console do navegador.");var lf=h("ul",{class:"wl"});pf.appendChild(lf);root.appendChild(pf);
    Promise.resolve().then(function(){return SB.from("erros").select("id,quando,origem,mensagem,aparelho").order("quando",{ascending:false}).limit(30)}).catch(function(e){return {error:e}}).then(function(r){
      var l=(r.data||[]).map(function(x){return {quando:x.quando,origem:x.origem,mensagem:x.mensagem,onde:x.aparelho==="servidor"?"servidor":"conta"}});
      if(r.error)l=SIS.erros.map(function(x){return Object.assign({onde:"este aparelho"},x)});
      if(!l.length){lf.appendChild(h("li",null,h("span",{class:"sub",text:"Nenhuma falha registrada. 🎉"})));return}
      l.forEach(function(x){lf.appendChild(h("li",null,h("span",{class:"grow"},h("b",{text:x.origem+": "+x.mensagem}),h("span",{class:"sub",text:new Date(x.quando).toLocaleString("pt-BR")+" · "+x.onde}))))});
      if(!r.error){var lim=h("button",{type:"button",class:"ghostbtn",text:"Limpar as falhas"});lim.onclick=function(){SB.from("erros").delete().gte("id",0).then(function(){SIS.erros=[];try{localStorage.removeItem("rac-erros")}catch(e){}renderSistema()})};pf.appendChild(lim)}});
    /* os robôs do GitHub (itens, fontes fora do ar, parados) ficam no Monitor de integrações, logo abaixo da Saúde do RAC */
    /* testes automáticos */
    var pt=panel("Testes automáticos","A cada mudança publicada, o GitHub roda os testes do site: leitura de nota fiscal e de abastecimento, leitor de arquivos do relógio, importação sem duplicar e o bloqueio de quem não fez login.");
    pt.appendChild(h("a",{href:"https://github.com/raynercarvalho1/rac/actions/workflows/testes.yml",target:"_blank",rel:"noopener"},h("img",{src:"https://github.com/raynercarvalho1/rac/actions/workflows/testes.yml/badge.svg",alt:"Situação dos testes",loading:"lazy"})));
    root.appendChild(pt)}
