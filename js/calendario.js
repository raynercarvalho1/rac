/* Dia a Dia RAC — Calendário do iPhone (Lote 7 da excelência, 22/12/2026; docs/agenda.md). Cartão da Agenda, só do dono. Cria um endereço secreto que o app Calendário do iPhone
   assina: ele mostra a Agenda do RAC, só para ver. O site guarda apenas a impressão digital (SHA-256) do segredo em pessoal.calendario; o endereço aparece uma vez, na hora de criar.
   Quem tem o endereço vê a agenda sem login: por isso contas e boletos ficam de fora (NUCLEO.agendaCalendario) e dá para desligar ou trocar com um toque. */
  function calEndereco(tok){return ((window.RACdados||{}).url||"")+"/functions/v1/garmin?cal="+tok}
  function calSegredo(){var b=new Uint8Array(32);crypto.getRandomValues(b);var tok=btoa(String.fromCharCode.apply(null,b)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
    return crypto.subtle.digest("SHA-256",new TextEncoder().encode(tok)).then(function(d){return {tok:tok,hash:Array.prototype.map.call(new Uint8Array(d),function(x){return ("0"+x.toString(16)).slice(-2)}).join("")}})}
  function calLigado(){var c=PESSOAL.calendario;return c&&c.hash?c:null}
  function calCartao(alvo){if(!alvo||!isOwner())return;var corpo=h("div",{class:"rac-pilha"});alvo.innerHTML="";
    corpo.appendChild(h("p",{class:"rac-t-sec",text:"Uma cópia da sua agenda dentro do app Calendário, só para ver. Para criar, mudar ou pôr alerta, use + Novo compromisso aqui no RAC; o iPhone copia sozinho, às vezes só depois de algumas horas. Contas e boletos ficam de fora."}));
    var dentro=h("div");corpo.appendChild(dentro);alvo.appendChild(rkRecolher("Ver também no Calendário do iPhone",calLigado()?rkSelo("ok","Ligado"):null,corpo));calDesenhar(dentro,null)}
  function calDesenhar(corpo,novo){var c=calLigado(),st=h("p",{class:"rac-t-sec",role:"status"}),ac=h("div",{class:"asg-acoes"});corpo.innerHTML="";
    function criar(){var antes=c;b.disabled=true;calSegredo().then(function(s){pessoalGravar("calendario",{hash:s.hash,criado:new Date().toISOString()},function(erro){
      if(erro){PESSOAL.calendario=antes||{};b.disabled=false;st.textContent="⚠ O endereço não ficou pronto: "+erro+" Toque em Criar de novo quando a conexão voltar; se já havia um calendário, ele pode ter parado.";return}calDesenhar(corpo,s.tok)})},function(e){b.disabled=false;logErro("calendário",e);st.textContent="⚠ Não consegui criar o endereço agora."})}
    var b=rkBtn(c?"sec":"pri",c?"Criar outro endereço":"Criar o endereço");
    b.onclick=function(){if(calLigado()&&!confirm("Criar outro endereço? O calendário que usa o atual para de atualizar até você assinar o novo."))return;criar()};
    if(novo){var url=calEndereco(novo),cop=rkBtn("sec","Copiar o endereço");
      cop.onclick=function(){Promise.resolve().then(function(){return navigator.clipboard.writeText(url)}).then(function(){cop.textContent="✓ Copiado"},function(){st.textContent="Não consegui copiar: use o botão Assinar."})};
      corpo.appendChild(h("p",{class:"rac-t-texto",text:"Pronto. Toque em Assinar no iPhone e confirme. O endereço só aparece agora: não mande para ninguém, porque quem o tem vê a sua agenda."}));
      ac.appendChild(h("a",{class:"rac-btn rac-btn--pri",href:url.replace(/^https:/,"webcal:"),text:"Assinar no Calendário"}));ac.appendChild(cop)}
    else{if(c)st.textContent="Ligado desde "+dataBR(String(c.criado).slice(0,10))+". O endereço só aparece ao criar.";ac.appendChild(b)}
    if(c||novo){var des=rkBtn("ter","Desligar");des.onclick=function(){if(!confirm("Desligar? O calendário do iPhone para de atualizar."))return;des.disabled=true;st.textContent="Desligando…";var antes=PESSOAL.calendario;
      pessoalGravar("calendario",{},function(erro){if(erro){PESSOAL.calendario=antes;des.disabled=false;st.textContent="⚠ Ainda NÃO desligou: "+erro;return}calDesenhar(corpo,null)})};ac.appendChild(des)}
    corpo.appendChild(ac);corpo.appendChild(st)}
