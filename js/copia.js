/* Dia a Dia RAC — Cópia fora do RAC (Lote 8 da excelência, 22/12/2026; docs/seguranca.md). Só o dono, em Segurança.
   Cópia: todo domingo a função garmin (copia.ts) cifra o backup com a chave PÚBLICA guardada em pessoal.backupChave e manda para o Cloudflare R2. A chave que abre nasce neste aparelho, é baixada
   num arquivo e nunca vai para a conta nem para o servidor: sem o arquivo, ninguém abre a cópia, nem o RAC. O ensaio baixa a cópia, abre aqui e mostra a prévia da restauração, sem gravar. */
  var COP_CAB="RAC · chave de recuperação da cópia externa";
  function copMarca(x){return "-----"+x+" PRIVATE "+"KEY-----"}   /* em partes: inteiro, o detector de segredos do CI toma o modelo por uma chave */
  function copB64(u){var s="";for(var i=0;i<u.length;i++)s+=String.fromCharCode(u[i]);return btoa(s)}
  function copBytes(t){var s=atob(String(t).replace(/\s+/g,"")),u=new Uint8Array(s.length);for(var i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u}
  function copId(jwk){return crypto.subtle.digest("SHA-256",new TextEncoder().encode(String(jwk.n))).then(function(d){return Array.prototype.map.call(new Uint8Array(d),function(x){return ("0"+x.toString(16)).slice(-2)}).join("").slice(0,16)})}
  /* {id, publica (jwk só com n e e), arquivo (texto para baixar)} */
  function copGerar(){return crypto.subtle.generateKey({name:"RSA-OAEP",modulusLength:3072,publicExponent:new Uint8Array([1,0,1]),hash:"SHA-256"},true,["encrypt","decrypt"]).then(function(k){
    return Promise.all([crypto.subtle.exportKey("jwk",k.publicKey),crypto.subtle.exportKey("pkcs8",k.privateKey)]).then(function(r){var pub={kty:"RSA",n:r[0].n,e:r[0].e};return copId(pub).then(function(id){
      return {id:id,publica:pub,arquivo:[COP_CAB,"id: "+id,"criada em: "+hojeISO(),"","Guarde este arquivo em DOIS lugares fora do RAC (por exemplo, o app Senhas e um pen drive).","Sem ele, as cópias do Cloudflare R2 não abrem. Com ele e uma cópia, qualquer pessoa lê os seus dados.","",copMarca("BEGIN"),copB64(new Uint8Array(r[1])).replace(/(.{64})/g,"$1\n").trim(),copMarca("END"),""].join("\n")}})})})}
  function copLerChave(txt){var m=/-----BEGIN PRIVATE KEY-----([A-Za-z0-9+\/=\s]+)-----END PRIVATE KEY-----/.exec(String(txt));if(!m)return Promise.reject(new Error("este arquivo não é a chave de recuperação do RAC"));
    var der;try{der=copBytes(m[1])}catch(e){return Promise.reject(new Error("o arquivo da chave está danificado"))}
    return crypto.subtle.importKey("pkcs8",der,{name:"RSA-OAEP",hash:"SHA-256"},true,["decrypt"]).then(function(k){return crypto.subtle.exportKey("jwk",k).then(copId).then(function(id){return {chave:k,id:id}})},function(){throw new Error("o arquivo da chave está danificado")})}
  /* bytes + chave → conteúdo; qualquer byte trocado (no cabeçalho ou nos dados) é recusado pela cifra */
  function copDecifrar(u8,ch,tipo){var nao=tipo==="copia"?"uma cópia do RAC":"uma foto ou um PDF guardado pelo RAC",f=u8.indexOf(10);if(f<0||f>4096)return Promise.reject(new Error("este arquivo não é "+nao));var cab=u8.slice(0,f),j;try{j=JSON.parse(new TextDecoder().decode(cab))}catch(e){j=null}
    if(!j||j.rac!==tipo||j.v!==1)return Promise.reject(new Error("este arquivo não é "+nao));
    if(j.chave!==ch.id)return Promise.reject(new Error("esta cópia foi feita com outra chave (id "+String(j.chave).slice(0,16)+"); use o arquivo daquela época"));
    return Promise.resolve().then(function(){return crypto.subtle.decrypt({name:"RSA-OAEP"},ch.chave,copBytes(j.ek))}).then(function(crua){return crypto.subtle.importKey("raw",crua,"AES-GCM",false,["decrypt"])})
      .then(function(k){return crypto.subtle.decrypt({name:"AES-GCM",iv:copBytes(j.iv),additionalData:cab},k,u8.slice(f+1))}).catch(function(){throw new Error("a cópia não abriu: arquivo incompleto ou alterado")})}
  function copAbrir(u8,ch){return copDecifrar(u8,ch,"copia").then(function(z){return new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream("gzip"))).text()})}
  /* as fotos, os PDFs e os vídeos do Drive (.racarq, 122): abre um por vez, junta as partes dos vídeos (só da mesma versão) e devolve {prontos:[{caminho,blob}], avisos:[texto]}.
     Duas versões do mesmo arquivo: a mais nova fica com o nome e a antiga ganha a data do envio */
  function copAbrirArquivos(lista,ch,andamento){var g={},avisos=[],n=0;
    return Array.prototype.reduce.call(lista,function(p,f){return p.then(function(){andamento(++n,lista.length);return f.arrayBuffer()}).then(function(b){return copDecifrar(new Uint8Array(b),ch,"arquivo")}).then(function(z){var u=new Uint8Array(z),i=u.indexOf(10),m=JSON.parse(new TextDecoder().decode(u.slice(0,i))),c=m.origem+"/"+m.caminho,k=JSON.stringify([c,m.versao,m.tamanho,m.partes]);
      if(!g[k])g[k]={caminho:c,total:m.partes,tamanho:m.tamanho,enviado:"",partes:[]};g[k].partes[m.parte]=new Blob([u.slice(i+1)]);if(String(m.enviado)>g[k].enviado)g[k].enviado=String(m.enviado)}).catch(function(e){avisos.push(f.name+": "+e.message)})},Promise.resolve()).then(function(){
      var prontos=[],vistos={};Object.keys(g).map(function(k){return g[k]}).sort(function(a,b){return a.caminho<b.caminho?-1:a.caminho>b.caminho?1:a.enviado>b.enviado?-1:1}).forEach(function(x){var tem=x.partes.filter(Boolean).length,bl=new Blob(x.partes.filter(Boolean)),c=x.caminho;
        if(tem<x.total){avisos.push(c+": "+(x.total-tem===1?"falta 1 parte":"faltam "+(x.total-tem)+" partes")+" de "+x.total);return}if(bl.size!==x.tamanho){avisos.push(c+": o tamanho não bate");return}
        vistos[c]=(vistos[c]||0)+1;if(vistos[c]>1)c=c.replace(/(\.[^.\/]*)?$/," (versão antiga "+x.enviado.slice(0,10)+(vistos[c]>2?", "+(vistos[c]-1):"")+")$1");prontos.push({caminho:c,blob:bl})});return {prontos:prontos,avisos:avisos}})}
  /* mostra o que abriu: um link por arquivo e, no computador, tudo numa pasta com os caminhos de origem */
  function copMostrarArquivos(r,S){function el(t,x){var e=document.createElement(t);if(x)e.textContent=x;return e}function limpo(p){return p.replace(/[\\:*?"<>|]/g,"_").split("/").filter(function(x){return x&&x!=="."&&x!==".."})}
    S.textContent="";S.appendChild(el("p",(r.prontos.length===1?"1 arquivo aberto":r.prontos.length+" arquivos abertos")+(r.avisos.length?"; "+r.avisos.length+" com problema":"")+"."));
    if(window.showDirectoryPicker&&r.prontos.length>1){var b=el("button","Salvar todos numa pasta");b.type="button";b.className="rac-btn rac-btn--sec";b.onclick=function(){window.showDirectoryPicker({mode:"readwrite"}).then(function(raiz){b.disabled=true;
      return r.prontos.reduce(function(p,a){return p.then(function(){var c=limpo(a.caminho),nome=c.pop();return c.reduce(function(d,x){return d.then(function(y){return y.getDirectoryHandle(x,{create:true})})},Promise.resolve(raiz)).then(function(d){return d.getFileHandle(nome,{create:true})}).then(function(h){return h.createWritable()}).then(function(w){return w.write(a.blob).then(function(){return w.close()})})})},Promise.resolve())})
      .then(function(){b.textContent="Salvos"},function(e){b.disabled=false;if(e.name!=="AbortError")b.textContent="Não consegui salvar. Tentar de novo"})};S.appendChild(b)}
    var ul=el("ul");ul.className="cop-abertos";r.prontos.forEach(function(a){var l=el("a",a.caminho),li=el("li");l.href=URL.createObjectURL(a.blob);l.download=limpo(a.caminho).slice(-2).join("-");li.appendChild(l);ul.appendChild(li)});r.avisos.forEach(function(t){ul.appendChild(el("li","⚠ "+t))});S.appendChild(ul)}
  /* o abridor: uma página sozinha, que funciona sem internet, sem login e sem o RAC. Leva estas mesmas funções, então abre tudo o que o ensaio abre */
  function copAbridor(){function pagina(){var A=document.getElementById("a"),K=document.getElementById("k"),S=document.getElementById("s");document.getElementById("b").onclick=function(){if(!A.files[0]||!K.files[0]){S.textContent="Escolha os dois arquivos.";return}S.textContent="Abrindo…";
      if(/\.racarq$/i.test(A.files[0].name)){K.files[0].text().then(copLerChave).then(function(c){return copAbrirArquivos(A.files,c,function(i,n){S.textContent="Abrindo "+i+" de "+n+"…"})}).then(function(r){copMostrarArquivos(r,S)}).catch(function(e){S.textContent="Não abriu: "+e.message});return}
      Promise.all([A.files[0].arrayBuffer(),K.files[0].text().then(copLerChave)]).then(function(r){return copAbrir(new Uint8Array(r[0]),r[1])}).then(function(t){var j=JSON.parse(t),n=Object.keys(j.tabelas||{}),u=document.createElement("a");u.href=URL.createObjectURL(new Blob([t],{type:"application/json"}));u.download="rac-backup-aberto.json";u.textContent="Baixar os dados abertos (JSON)";
        S.textContent="Abriu: "+n.length+" tabelas. ";S.appendChild(u)}).catch(function(e){S.textContent="Não abriu: "+e.message})}}
    return "<!doctype html><html lang=\"pt-BR\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>Abrir uma cópia do RAC</title><style>body{font:17px/1.5 system-ui;max-width:34rem;margin:2rem auto;padding:0 1rem;color-scheme:light dark;overflow-wrap:anywhere}label{display:block;margin:1rem 0}input{display:block;margin-top:.3rem}button{font:inherit;padding:.6rem 1.2rem}</style><h1>Abrir uma cópia do RAC</h1><p>Funciona sem internet. Nada sai deste aparelho.</p><label>1. A cópia dos dados (.racbkp), ou as fotos e os PDFs (.racarq, pode escolher vários)<input type=\"file\" id=\"a\" multiple></label><label>2. A chave de recuperação (.txt)<input type=\"file\" id=\"k\"></label><button id=\"b\">Abrir</button><div id=\"s\" role=\"status\"></div><scr"+"ipt>"+[copBytes,copId,copLerChave,copDecifrar,copAbrir,copAbrirArquivos,copMostrarArquivos,pagina].map(String).join("\n")+"\npagina();</scr"+"ipt></html>"}
  function copBaixarAbridor(){baixarArquivo(new Blob([copAbridor()],{type:"text/html"}),"rac-abrir-copia.html")}
  function copChamar(corpo){return SB.functions.invoke("garmin",{body:corpo}).then(function(r){if(!r.error)return r.data;var cx=r.error.context;
    return (cx&&cx.json?cx.json().catch(function(){return null}):Promise.resolve(null)).then(function(j){throw new Error(j&&j.erro||"o servidor não respondeu agora")})})}
  function copArquivo(rot,aceita,pronto){var i=h("input",{type:"file",accept:aceita,hidden:""}),b=rkBtn("sec",rot);b.onclick=function(){i.click()};i.onchange=function(){var f=i.files[0];i.value="";if(f)pronto(f)};return h("span",null,b,i)}
  function copPainel(area){var corpo=h("div",{class:"rac-pilha"});copDesenhar(corpo,area,null);
    return rkCard("Cópia fora do RAC",corpo,{sub:"Todo domingo, o backup sai cifrado para o Cloudflare R2. Se o RAC ou o Supabase sumirem, os dados continuam seus."})}
  function copDesenhar(corpo,area,nova){var c=PESSOAL.backupChave,st=h("p",{class:"rac-t-sec",role:"status"}),ac=h("div",{class:"asg-acoes"});corpo.innerHTML="";
    function criar(){if(c&&c.id&&!confirm("Criar outra chave? As cópias novas só abrem com ela; as antigas continuam precisando do arquivo antigo."))return;
      st.textContent="Criando a chave…";copGerar().then(function(k){copDesenhar(corpo,area,k)},function(e){logErro("cópia externa",e);st.textContent="Não consegui criar a chave neste aparelho."})}
    if(nova){   /* só vale depois de baixar o arquivo e provar que ele abre: chave perdida deixaria toda cópia inútil */
      corpo.appendChild(h("ol",{class:"cop-passos rac-t-texto"},h("li",{text:"Baixe o arquivo da chave."}),h("li",{text:"Guarde em dois lugares fora do RAC (app Senhas e pen drive, por exemplo), junto com o abridor: ele abre a cópia mesmo sem o RAC."}),h("li",{text:"Escolha o arquivo guardado, para provar que ele abre. Só então a chave passa a valer."})));
      var bx=rkBtn("pri","Baixar a chave");bx.onclick=function(){baixarArquivo(new Blob([nova.arquivo],{type:"text/plain"}),"rac-chave-de-recuperacao-"+nova.id+".txt");st.textContent="Guarde o arquivo e depois toque em Conferir."};
      var ab=rkBtn("sec","Baixar o abridor");ab.onclick=copBaixarAbridor;ac.appendChild(bx);ac.appendChild(ab);ac.appendChild(copArquivo("Conferir o arquivo guardado",".txt,text/plain",function(f){f.text().then(copLerChave).then(function(k){if(k.id!==nova.id)throw new Error("este é o arquivo de outra chave");
        st.textContent="Guardando…";pessoalGravar("backupChave",{id:nova.id,publica:nova.publica,criado:new Date().toISOString()},function(erro){if(erro){   /* sem deixar pendência: uma chave que a tela recusou não pode passar a valer sozinha depois */
          PESSOAL.backupChave=c;try{localStorage.removeItem("rac-p-backupChave")}catch(x){}st.textContent="⚠ Não consegui confirmar a chave ("+erro+"). Não apague o arquivo e tente de novo.";return}copDesenhar(corpo,area,null)})}).catch(function(e){st.textContent="⚠ "+e.message})}));
      var des=rkBtn("ter","Cancelar");des.onclick=function(){copDesenhar(corpo,area,null)};ac.appendChild(des);corpo.appendChild(ac);corpo.appendChild(st);return}
    if(!c||!c.id){corpo.appendChild(rkEstado("vazio","Ainda sem chave de recuperação. Sem ela, nenhuma cópia sai."));var b=rkBtn("pri","Criar a chave");b.onclick=criar;ac.appendChild(b);ac.appendChild(ensaio(null));corpo.appendChild(ac);corpo.appendChild(st);return}
    var ul=h("ul",{class:"wl"}),ag=rkBtn("pri","Copiar agora"),ot=rkBtn("ter","Criar outra chave");ot.onclick=criar;ag.disabled=true;
    corpo.appendChild(h("p",{class:"rac-t-legenda",text:"Chave "+c.id+", criada em "+dataBR(String(c.criado).slice(0,10))+"."}));corpo.appendChild(ul);
    function ensaio(nome,ler){return copArquivo(nome?"Ensaiar":"Abrir uma cópia baixada",nome?".txt,text/plain":".racbkp,application/octet-stream",function(f){
      if(nome){f.text().then(copLerChave).then(function(k){st.textContent="Baixando e abrindo a cópia…";return ler().then(function(u){return copAbrir(u,k)})}).then(mostrar.bind(null,nome)).catch(falhou);return}
      f.arrayBuffer().then(function(a){st.textContent="Agora escolha o arquivo da chave.";var q=copArquivo("Escolher a chave",".txt,text/plain",function(g){g.text().then(copLerChave).then(function(k){return copAbrir(new Uint8Array(a),k)}).then(mostrar.bind(null,f.name)).then(function(){q.remove()}).catch(falhou)});ac.appendChild(q)}).catch(falhou)})}
    function falhou(e){st.textContent="⚠ "+(e&&e.message||e);segEvento("teste_restauracao",{arquivo:"cópia externa",ok:false,problemas:[String(e&&e.message||e).slice(0,160)]})}
    function mostrar(nome,texto){var j=JSON.parse(texto);st.textContent="✓ A cópia abriu. Veja a prévia em Restaurar um backup.";segEvento("teste_restauracao",{arquivo:"r2/"+nome,ok:true,problemas:[]});
      pessoalGravar("ensaioCopia",{quando:new Date().toISOString(),arquivo:nome});segPrevia({nome:"cópia externa/"+nome,ler:function(){return {json:j,anexos:[]}}},area);area.scrollIntoView({behavior:"auto",block:"start"})}
    function listar(){ul.innerHTML="";ul.appendChild(h("li",null,h("span",{class:"sub",text:"Vendo as cópias…"})));copChamar({tipo:"copia_estado"}).then(function(r){ul.innerHTML="";ag.disabled=!r.configurado;
      var velha=r.copias.length&&r.copias[0].nome.slice(0,10)<maisDias(hojeISO(),-9);if(velha)ul.appendChild(h("li",{class:"alerta"},h("span",{class:"sub",text:"⚠ A última cópia tem mais de 9 dias. Veja as falhas em Sistema ou toque em Copiar agora."})));
      if(!r.configurado){ul.appendChild(h("li",null,h("span",{class:"sub",text:"Falta ligar o Cloudflare R2: crie o balde privado rac-backup e cadastre COPIA_R2_ACCESS_KEY_ID e COPIA_R2_SECRET_ACCESS_KEY no Supabase (Edge Functions → Secrets)."})));return}
      if(!r.copias.length)ul.appendChild(h("li",null,h("span",{class:"sub",text:"Nenhuma cópia ainda. A primeira sai no domingo, ou toque em Copiar agora."})));
      r.copias.slice(0,4).forEach(function(x){ul.appendChild(h("li",null,h("span",{class:"grow"},h("b",{text:dataBR(x.nome.slice(0,10))}),h("span",{class:"sub",text:sisKb(x.tamanho)+" · cifrada"})),
        ensaio(x.nome,function(){return copChamar({tipo:"copia_baixar",nome:x.nome}).then(function(b){return b instanceof Blob?b.arrayBuffer():b}).then(function(a){return new Uint8Array(a)})})))});
      if(r.copias.length>4)ul.appendChild(h("li",null,h("span",{class:"sub",text:"e mais "+(r.copias.length-4)+" guardadas"})))},function(e){ul.innerHTML="";ul.appendChild(h("li",null,h("span",{class:"sub",text:"Não consegui ver as cópias: "+e.message})))})}
    ag.onclick=function(){ag.disabled=true;st.textContent="Cifrando e enviando…";copChamar({tipo:"copia_agora"}).then(function(r){st.textContent="✓ Cópia de "+dataBR(r.copia.nome.slice(0,10))+" guardada e conferida ("+sisKb(r.copia.tamanho)+").";listar()},function(e){ag.disabled=false;st.textContent="⚠ "+e.message})};
    [ag,ensaio(null),ot].forEach(function(x){ac.appendChild(x)});corpo.appendChild(ac);corpo.appendChild(st);
    var ab2=rkBtn("ter","Baixar o abridor");ab2.onclick=copBaixarAbridor;ac.appendChild(ab2);var en=PESSOAL.ensaioCopia;corpo.appendChild(h("p",{class:"rac-t-legenda",text:(en&&en.quando?"Último ensaio que abriu: "+dataBR(en.quando.slice(0,10))+". ":"Faça um ensaio: abrir a cópia com a chave é a única prova de que ela serve. ")+"Esta cópia leva os dados; fotos, PDFs, Inbox e Minhas Finanças vão só na do Google Drive."}));listar()}
  /* ---- Cópia no Google Drive (01/01/2027, pedido do dono): a cada 3 dias o servidor manda o mesmo arquivo cifrado para a pasta RAC Backup do Drive (garmin/drive.ts, migration 121).
     A autorização é só dos arquivos que o RAC cria, fica no cofre do servidor e nunca chega aqui: a tela lê o estado em drive_backup e pede pela função. ---- */
  var DRV_COLS="estado,conta,conectado_em,ultimo_em,ultimo_dia,ultimo_tamanho,guardadas,tentado_em,erro,arquivos_total,arquivos_prontos,arquivos_bytes,arquivos_em,arquivos_erro",DRV_API="https://console.cloud.google.com/apis/library/drive.googleapis.com";
  var DRV_ERROS={api_desligada:"Falta ligar a Google Drive API no projeto do Google Cloud. Ligue, espere uns minutos e toque em Copiar agora.",sem_permissao:"A caixa do Google Drive não foi marcada na tela do Google. Conecte de novo e marque.",
    sem_espaco:"O seu Google Drive está sem espaço.",autorizacao:"O Google não aceita mais a autorização. Conecte de novo.",indisponivel:"O Google Drive não respondeu na última tentativa. O RAC tenta de novo amanhã.",nao_bateu:"A cópia chegou diferente e foi descartada. O RAC tenta de novo amanhã.",
    recusado:"O Google Drive recusou a cópia. O RAC tenta de novo amanhã.",incompleto:"O backup saiu incompleto e não foi enviado. Veja as falhas em Sistema.",sem_chave:"Falta a chave de recuperação, em Cópia fora do RAC.",sem_segredos:"O Google não está configurado no servidor."};
  /* fotos, PDFs e vídeos (122): vão uma vez só, aos poucos */
  function drvArquivos(d){if(d.arquivos_total==null)return "começam depois da próxima cópia";var f=d.arquivos_total-d.arquivos_prontos;
    return (f>0?d.arquivos_prontos+" de "+d.arquivos_total+" guardados":segN(d.arquivos_total,"guardado","guardados"))+" · "+sisKb(d.arquivos_bytes||0)+(f>0?" · o resto vai sozinho, aos poucos":"")}
  function drvLer(){return Promise.resolve().then(function(){return SB.from("drive_backup").select(DRV_COLS).eq("dono",EU.id).maybeSingle()}).then(function(r){if(r.error)throw r.error;return r.data||null})}
  /* começou há mais de 5 minutos e não deixou nem cópia nem erro: o servidor parou no meio */
  function drvCaiu(d){var t=Date.parse(d.tentado_em||"");return !d.erro&&t>0&&Date.now()-t>3e5&&!(Date.parse(d.ultimo_em||"")>=t)}
  function drvPainel(){var corpo=h("div",{class:"rac-pilha"}),ret=typeof OAUTH_RETORNO!=="undefined"&&OAUTH_RETORNO&&OAUTH_RETORNO.drive?OAUTH_RETORNO:null;
    if(ret){OAUTH_RETORNO=null;drvConcluir(corpo,ret);setTimeout(function(){corpo.scrollIntoView({behavior:"auto",block:"center"})},80)}else drvDesenhar(corpo,null);
    return rkCard("Cópia no Google Drive",corpo,{sub:"A cada 3 dias, um backup novo e cifrado vai sozinho para a pasta RAC Backup do seu Drive, com Minhas Finanças e Inbox. Ficam as 30 cópias mais novas. Fotos, PDFs e vídeos vão uma vez só."})}
  /* dois toques: os arquivos baixados do Drive e a chave; abre neste aparelho, sem enviar nada */
  function drvAbrirArquivos(st){var cx=h("span"),i=h("input",{type:"file",accept:".racarq,application/octet-stream",multiple:"",hidden:""}),b=rkBtn("ter","Abrir fotos e PDFs baixados");b.onclick=function(){i.click()};
    i.onchange=function(){var l=Array.prototype.slice.call(i.files);i.value="";if(!l.length)return;st.textContent=segN(l.length,"arquivo escolhido","arquivos escolhidos")+". Agora escolha o arquivo da chave.";
      var q=copArquivo("Escolher a chave",".txt,text/plain",function(f){f.text().then(copLerChave).then(function(ch){return copAbrirArquivos(l,ch,function(n,t){st.textContent="Abrindo "+n+" de "+t+"…"})}).then(function(r){q.remove();copMostrarArquivos(r,st)}).catch(function(e){st.textContent="⚠ "+e.message})});Array.prototype.slice.call(cx.querySelectorAll("span")).forEach(function(x){x.remove()});cx.appendChild(q)};
    cx.appendChild(b);cx.appendChild(i);return cx}
  function drvConcluir(corpo,ret){
    if(ret.erro||!ret.code){drvDesenhar(corpo,{tipo:"aviso",t:"A conexão foi cancelada na tela do Google. Nada mudou."});return}
    corpo.innerHTML="";corpo.appendChild(rkEstado("carregando","Concluindo a conexão com o Google…"));
    atuDurante("a conexão com o Google Drive",function(){return copChamar({tipo:"drive_concluir",state:ret.state,code:ret.code})}).then(function(r){
      if(r.falta==="api_desligada"){drvDesenhar(corpo,null,r.projeto);return}
      return drvAgora(corpo,"Conectado. Enviando a primeira cópia…")},function(e){drvDesenhar(corpo,{tipo:"erro",t:"Não conectou: "+e.message+"."})})}
  /* pede a cópia e acompanha pelo estado no banco: quem envia é o servidor, então sair da tela não interrompe */
  function drvAgora(corpo,texto){var antes=null,fim=Date.now()+15e4;corpo.innerHTML="";corpo.appendChild(rkEstado("carregando",texto));
    function espera(){return new Promise(function(ok){setTimeout(ok,4000)}).then(ver)}
    function ver(){if(!corpo.isConnected)return;return drvLer().then(function(d){
      if(d&&d.ultimo_em&&d.ultimo_em!==antes.ultimo_em)return drvDesenhar(corpo,{tipo:"ok",t:"Cópia guardada no Drive e conferida."});
      if(d&&d.tentado_em!==antes.tentado_em&&d.erro)return drvDesenhar(corpo,null);
      if(Date.now()>fim)return drvDesenhar(corpo,{tipo:"aviso",t:"A cópia ainda não terminou. Volte daqui a pouco para conferir."});
      return espera()},function(){if(Date.now()>fim)return drvDesenhar(corpo,null);return espera()})}
    return atuDurante("a cópia no Google Drive",function(){return drvLer().then(function(d){antes=d||{};return SB.rpc("drive_backup_agora")}).then(function(r){if(r.error)throw r.error;
      if(r.data!==true){drvDesenhar(corpo,{tipo:"aviso",t:"Já há uma cópia pedida há pouco. Espere uns 3 minutos."});return}return espera()})})
      .catch(function(e){logErro("cópia no Drive",e);drvDesenhar(corpo,{tipo:"erro",t:"Não consegui pedir a cópia agora."})})}
  function drvDesenhar(corpo,aviso,projeto){corpo.innerHTML="";corpo.appendChild(rkEstado("carregando","Vendo a conexão com o Drive…"));
    return drvLer().then(function(d){var ac=h("div",{class:"asg-acoes"}),st=h("p",{class:"rac-t-sec",style:"margin:0",role:"status"}),b;st.className+=" cop-saida";corpo.innerHTML="";
      function falhou(e){st.textContent="⚠ "+e.message;Array.prototype.forEach.call(ac.querySelectorAll("button"),function(x){x.disabled=false})}
      function conectar(tipo,rot){var x=rkBtn(tipo,rot);x.onclick=function(){x.disabled=true;st.textContent="Abrindo o Google…";
        copChamar({tipo:"drive_iniciar"}).then(function(r){if(!/^https:\/\/accounts\.google\.com\//.test(r.url||""))throw new Error("resposta inesperada do servidor");window.location.assign(r.url)}).catch(falhou)};return x}
      if(aviso)corpo.appendChild(rkEstado(aviso.tipo,aviso.t));
      if(!d){var c=PESSOAL.backupChave;
        if(!c||!c.id)corpo.appendChild(rkEstado("vazio","Crie antes a chave de recuperação, em Cópia fora do RAC. É ela que abre as cópias."));
        else{corpo.appendChild(h("p",{class:"rac-t-texto",style:"margin:0",text:"O Google vai pedir a sua permissão uma vez. Escolha a conta do Drive e marque a caixa do Google Drive. O RAC só enxerga os arquivos que ele mesmo criar, nunca o resto do seu Drive."}));
          ac.appendChild(conectar("pri","Conectar o Google Drive"))}
        corpo.appendChild(ac);corpo.appendChild(st);return}
      var ruim=d.estado==="invalida",atras=d.ultimo_dia&&d.ultimo_dia<maisDias(hojeISO(),-4),caiu=drvCaiu(d),ul=h("ul",{class:"wl"});
      if(d.erro)corpo.appendChild(rkEstado("aviso",DRV_ERROS[d.erro]||"A última tentativa não deu certo. O RAC tenta de novo amanhã."));
      else if(caiu)corpo.appendChild(rkEstado("aviso","A última tentativa foi interrompida antes do fim. Toque em Copiar agora."));
      else if(atras)corpo.appendChild(rkEstado("aviso","A última cópia tem mais de 4 dias. Toque em Copiar agora."));
      ul.appendChild(h("li",null,h("span",{class:"grow"},h("b",{text:d.ultimo_dia?"Última cópia: "+dataBR(d.ultimo_dia):"Nenhuma cópia ainda"}),
        h("span",{class:"sub",text:d.ultimo_dia?sisKb(d.ultimo_tamanho||0)+" · "+segN(d.guardadas||1,"guardada","guardadas")+(ruim?"":" · próxima em "+dataBR(d.ultimo_dia<maisDias(hojeISO(),-3)?maisDias(hojeISO(),1):maisDias(d.ultimo_dia,3))):"a primeira sai na próxima manhã, ou toque em Copiar agora"}))));
      if(d.arquivos_erro&&!d.erro&&!ruim)corpo.appendChild(rkEstado("aviso",d.arquivos_erro==="arquivo"?"Alguns arquivos não foram para o Drive. O RAC tenta de novo sozinho.":DRV_ERROS[d.arquivos_erro]||"O envio das fotos e dos PDFs parou. O RAC tenta de novo amanhã."));
      ul.appendChild(h("li",null,h("span",{class:"grow"},h("b",{text:"Fotos, PDFs e vídeos"}),h("span",{class:"sub",text:drvArquivos(d)}))));
      ul.appendChild(h("li",null,h("span",{class:"grow"},h("b",{text:"Conta do Google"}),h("span",{class:"sub",text:d.conta}))));corpo.appendChild(ul);
      if(ruim)ac.appendChild(conectar("pri","Conectar de novo"));
      else{b=rkBtn("pri","Copiar agora");b.onclick=function(){drvAgora(corpo,"Montando, cifrando e enviando…")};ac.appendChild(b)}
      if(d.erro==="api_desligada")ac.appendChild(h("a",{class:"rac-btn rac-btn--sec",href:DRV_API+(/^\d{6,20}$/.test(projeto||"")?"?project="+projeto:""),target:"_blank",rel:"noopener",text:"Ligar a Drive API"}));
      b=rkBtn("ter","Desligar");b.onclick=function(){if(!confirm("Parar as cópias no Google Drive? As que já estão lá continuam."))return;
        b.disabled=true;copChamar({tipo:"drive_desligar"}).then(function(){drvDesenhar(corpo,{tipo:"ok",t:"Cópia no Drive desligada. O RAC apagou a autorização."})}).catch(falhou)};ac.appendChild(b);
      if(d.arquivos_prontos)ac.appendChild(drvAbrirArquivos(st));
      corpo.appendChild(ac);corpo.appendChild(st);
      corpo.appendChild(h("p",{class:"rac-t-legenda",style:"margin:0",text:"Tudo vai cifrado. Para abrir os dados, baixe o arquivo do Drive e use Abrir uma cópia baixada, em Cópia fora do RAC, com a sua chave de recuperação. As fotos e os PDFs ficam na subpasta Arquivos; fora do RAC, use o abridor baixado de 01/01/2027 em diante. O que você apagar no RAC continua no Drive. Se você remover o acesso do RAC na sua conta Google, o Gmail do Inbox também desconecta."}))},
      function(e){logErro("cópia no Drive",e);corpo.innerHTML="";var t=rkBtn("sec","Tentar de novo");t.onclick=function(){drvDesenhar(corpo,null)};corpo.appendChild(rkEstado("erro","Não consegui ver a conexão com o Drive.",t))})}
