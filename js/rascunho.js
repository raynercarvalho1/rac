/* Dia a Dia RAC — RAC Mobile · Lote 4: rascunho de formulário (docs/rac-mobile.md, "Lote 4").
   O iPhone pode RECARREGAR o app instalado enquanto a câmera ou a galeria estão abertas (falta de memória): o que estava digitado e as fotos já escolhidas se perdiam.
   Aqui o formulário guarda um rascunho NESTE aparelho: o texto em localStorage (na hora em que a câmera ou a galeria vão abrir, a cada digitação e quando o app sai da frente)
   e as fotos escolhidas em IndexedDB. Ao voltar, o formulário reabre com tudo e um aviso "Recuperei o que você tinha preenchido". O rascunho só sai com o Salvar confirmado
   pelo banco ou com "Descartar" (ou Cancelar) da própria pessoa; nunca vai ao banco nem a outro aparelho; vence em 7 dias; ao sair da conta, é apagado.
   Regras puras (chave, sujo, validade, limite, aviso) em nucleo.js (NUCLEO.rasc*). A foto que a câmera estava tirando no instante do recarregamento o iPhone não entrega: tire de novo.
   Uso: var r=RACrascunho.ligar("abast:novo:carro",{raiz:form,campos:{km:inp,...},arquivos:{painel:fileInput},abre:[botao],extra:fn,aplicar:fn,aviso:host});
        r.arquivos("painel") → os arquivos do input (ou os recuperados, se o navegador não deixar repô-los no input); r.limpar() depois de salvo; r.salvar() a qualquer momento. */
(function(){
  var RASC_DB=null,RASC_VIVOS={},RASC_ATIVOS={},RASC_AVISO={},RASC_MARCA="rac-rasc-reabrir";
  function rascUsuario(){return typeof EU!=="undefined"&&EU&&EU.id||null}
  function rascLs(k,v){try{if(v===undefined)return JSON.parse(localStorage.getItem(k)||"null");if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return v===undefined?null:false}}
  function rascIdb(){if(RASC_DB)return RASC_DB;
    RASC_DB=new Promise(function(ok,no){try{var r=indexedDB.open("rac-rascunho",1);r.onupgradeneeded=function(){r.result.createObjectStore("arquivos",{keyPath:"k"})};r.onsuccess=function(){ok(r.result)};r.onerror=function(){no(r.error)};r.onblocked=function(){no(new Error("bloqueado"))}}catch(e){no(e)}});
    RASC_DB.catch(function(){RASC_DB=null});return RASC_DB}
  function rascIdbOp(modo,fn){return rascIdb().then(function(db){return new Promise(function(ok,no){var t=db.transaction("arquivos",modo),r=fn(t.objectStore("arquivos"));t.oncomplete=function(){ok(r&&r.result)};t.onerror=function(){no(t.error)};t.onabort=function(){no(t.error)}})})}
  function rascValor(el){return el.type==="checkbox"?(el.checked?"1":""):el.value}
  function rascPor(el,v){if(el.type==="checkbox")el.checked=v==="1";else el.value=v==null?"":v}
  /* devolve os arquivos ao <input type=file> (Safari 14.1+, Chrome); sem DataTransfer, o formulário usa r.arquivos(nome) */
  function rascRepor(inp,files){try{if(typeof DataTransfer==="undefined")return false;var dt=new DataTransfer();files.forEach(function(f){dt.items.add(f)});inp.files=dt.files;return inp.files.length===files.length}catch(e){return false}}
  function rascArquivoDe(x){try{return new File([x.blob],x.nome||"foto.jpg",{type:x.tipo||x.blob.type||""})}catch(e){var b=x.blob;try{b.name=x.nome}catch(_){}return b}}
  function ligar(chave,o){o=o||{};
    /* a mesma tela redesenhada: o controle anterior guarda o que tinha (sem esperar a digitação parar) e se desliga */
    var ant=RASC_ATIVOS[chave];if(ant){ant.salvar(true);ant.desligar()}
    var k=NUCLEO.rascChave(rascUsuario(),chave),campos=o.campos||{},arqs=o.arquivos||{},inicial={},rec={},pend=null,ativo=!!k,restaurando=false;
    Object.keys(campos).forEach(function(n){if(campos[n])inicial[n]=rascValor(campos[n])});var ini0=JSON.parse(JSON.stringify(inicial));
    /* o extra (tanque, pessoas, id da tentativa) só suja o rascunho se mudou desde que a tela abriu ou foi limpa: depois do Salvar, o estado que ficou na tela não volta como rascunho */
    function extraJ(){try{return o.extra?JSON.stringify(o.extra()):""}catch(e){return ""}}var baseX=extraJ();
    function valores(){var v={};Object.keys(campos).forEach(function(n){if(campos[n])v[n]=rascValor(campos[n])});return v}
    function arquivosDe(n){var inp=arqs[n],l=inp&&inp.files&&inp.files.length?[].slice.call(inp.files):[];return l.length?l:(rec[n]||[])}
    function nArq(){return Object.keys(arqs).reduce(function(s,n){return s+arquivosDe(n).length},0)}
    function salvar(forcar){if(!ativo||restaurando)return false;   /* no meio da restauração, guardar agora apagaria o que ainda vai voltar */
      if(forcar!==true&&o.raiz&&o.raiz.isConnected===false)return false;   /* o formulário já saiu da tela (salvo, cancelado ou fechado): nada a guardar; só o redesenho força */
      clearTimeout(pend);pend=null;var v=valores(),x=o.extra?o.extra():null;
      if(!NUCLEO.rascSujo(inicial,v,nArq())&&!(x&&x.sujo&&JSON.stringify(x)!==baseX)){rascLs(k,null);return false}
      RASC_VIVOS[k]=1;return rascLs(k,{t:Date.now(),v:v,x:x,a:Object.keys(arqs).filter(function(n){return arquivosDe(n).length})})}
    function adiar(){if(!ativo)return;clearTimeout(pend);pend=setTimeout(salvar,400)}
    /* foto escolhida: vai já para o IndexedDB (até o limite somado; vídeo grande fica de fora e o aviso pede para escolher de novo) */
    function guardarArquivos(n,fica){var l=arquivosDe(n),ok=NUCLEO.rascCabem(l.map(function(f){return f.size}),NUCLEO.RASC_MAX_ARQ),vai=ok.map(function(i){return {blob:l[i],nome:l[i].name||"foto.jpg",tipo:l[i].type||""}});
      rec[n]=fica||null;salvar();
      return rascIdbOp("readwrite",function(s){return vai.length?s.put({k:k+"|"+n,itens:vai,fora:l.length-vai.length}):s["delete"](k+"|"+n)}).then(function(){return true},function(){return false})}
    function desligar(){ativo=false;clearTimeout(pend);document.removeEventListener("visibilitychange",fora);window.removeEventListener("pagehide",fora);if(RASC_ATIVOS[chave]===ctl)delete RASC_ATIVOS[chave]}
    /* depois de salvo (ou descartado): apaga o rascunho; a tela continua ligada para a próxima entrada, com o estado de agora como ponto de partida */
    function limpar(){clearTimeout(pend);pend=null;rascLs(k,null);delete RASC_VIVOS[k];delete RASC_AVISO[k];var m=rascLs(RASC_MARCA);if(m&&m.c===chave)rascLs(RASC_MARCA,null);
      if(aviso&&aviso.parentNode)aviso.parentNode.removeChild(aviso);aviso=null;rec={};
      Object.keys(arqs).forEach(function(n){if(arqs[n])try{arqs[n].value=""}catch(e){}rascIdbOp("readwrite",function(s){return s["delete"](k+"|"+n)}).catch(function(){})});
      inicial=valores();baseX=extraJ();return true}
    function marcar(){salvar();rascLs(RASC_MARCA,{u:rascUsuario(),c:chave,t:Date.now(),h:location.hash})}
    /* arquivos que chegaram por fora do formulário (a câmera do botão +): entram no campo junto dos que já estavam e ficam guardados como se tivessem sido escolhidos nele */
    function juntar(n,novos){return ctl.restaurado.then(function(){var l=arquivosDe(n).concat(novos||[]),fica=rascRepor(arqs[n],l)?null:l;rec[n]=fica;
      return ativo?guardarArquivos(n,fica).then(function(){return l.length}):l.length})}
    var aviso=null,ctl={chave:chave,salvar:salvar,limpar:limpar,juntar:juntar,desligar:desligar,arquivos:arquivosDe,marcar:marcar,sujo:function(){var x=o.extra?o.extra():null;return NUCLEO.rascSujo(inicial,valores(),nArq())||!!(x&&x.sujo&&JSON.stringify(x)!==baseX)}};
    if(!k){ctl.restaurado=Promise.resolve(null);return ctl}
    RASC_ATIVOS[chave]=ctl;
    Object.keys(campos).forEach(function(n){var el=campos[n];if(!el)return;el.addEventListener("input",adiar);el.addEventListener("change",adiar)});
    Object.keys(arqs).forEach(function(n){var el=arqs[n];if(el)el.addEventListener("change",function(){if(ativo)guardarArquivos(n)})});
    /* a câmera ou a galeria VÃO abrir: guarda agora (o recarregamento pode vir antes de qualquer outro evento) */
    function vaiAbrir(ev){var t=ev.target,el=t&&t.closest?t.closest("input[type=file],label,[data-rasc-abre]"):null;if(!el)return;
      if(el.matches&&el.matches("input[type=file],[data-rasc-abre]")||el.querySelector&&el.querySelector("input[type=file]"))marcar()}
    if(o.raiz){o.raiz.addEventListener("pointerdown",vaiAbrir,true);o.raiz.addEventListener("click",vaiAbrir,true)}
    (o.abre||[]).forEach(function(b){if(b){b.setAttribute("data-rasc-abre","");if(!o.raiz||!o.raiz.contains(b)){b.addEventListener("pointerdown",marcar,true);b.addEventListener("click",marcar,true)}}});
    function fora(ev){if(ev&&ev.type==="pagehide"||document.visibilityState==="hidden")salvar()}
    document.addEventListener("visibilitychange",fora);window.addEventListener("pagehide",fora);
    /* restaurar: silencioso se o rascunho nasceu nesta mesma abertura do app (a tela só foi redesenhada); com aviso se veio de antes */
    var reg=rascLs(k),agora=Date.now();
    if(!NUCLEO.rascValido(reg,agora)){if(reg)rascLs(k,null);ctl.restaurado=Promise.resolve(null);return ctl}
    var silencioso=!!RASC_VIVOS[k];restaurando=true;
    Object.keys(reg.v).forEach(function(n){if(campos[n])rascPor(campos[n],reg.v[n])});
    ctl.restaurado=Promise.all((reg.a||[]).filter(function(n){return arqs[n]}).map(function(n){
      return rascIdbOp("readonly",function(s){return s.get(k+"|"+n)}).then(function(r){var fs=(r&&r.itens||[]).map(rascArquivoDe);
        if(fs.length&&!rascRepor(arqs[n],fs))rec[n]=fs;return {n:fs.length,fora:r?r.fora||0:1}},function(){return {n:0,fora:1}})})).then(function(l){
      var n=0,f=0;l.forEach(function(x){n+=x.n;f+=x.fora});restaurando=false;
      if(o.aplicar)try{o.aplicar(reg.x||null,{arquivos:n})}catch(e){}
      RASC_VIVOS[k]=1;
      /* o aviso fica até salvar ou descartar, mesmo que a tela se redesenhe */
      var txt=silencioso?RASC_AVISO[k]:NUCLEO.rascAviso(reg,n,f,Date.now());
      if(txt&&o.aviso){RASC_AVISO[k]=txt;var des=rkBtn("sec","Descartar o rascunho");
        des.onclick=function(){if(!confirm("Descartar o que foi recuperado? O formulário volta em branco."))return;Object.keys(ini0).forEach(function(n){rascPor(campos[n],ini0[n])});limpar();if(o.descartado)o.descartado()};
        aviso=rkEstado("aviso",txt,des);aviso.classList.add("rasc-aviso");o.aviso.insertBefore(aviso,o.aviso.firstChild)}
      return {silencioso:silencioso,arquivos:n,fora:f,extra:reg.x||null}});
    return ctl}
  function existe(chave){var k=NUCLEO.rascChave(rascUsuario(),chave);return !!(k&&NUCLEO.rascValido(rascLs(k),Date.now()))}
  /* o app voltou depois de a câmera ou a galeria abrir? (marca de até 30 min, da mesma pessoa); consumir apaga a marca */
  function reabrir(consumir){var m=rascLs(RASC_MARCA),c=NUCLEO.rascReabrir(m,rascUsuario(),Date.now());if(consumir||!c&&m)rascLs(RASC_MARCA,null);return c}
  window.RACrascunho={ligar:ligar,existe:existe,reabrir:reabrir};
})();
