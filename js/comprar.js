/* Dia a Dia RAC — ponte de compra (comprar.html; docs/viagens.md, "Comprar"). Recebe em #u= o código do voo escolhido e envia ao Google, que abre o vendedor.
   Página sozinha, sem o resto do RAC: não lê login nem dado guardado. O destino do envio é fixo no HTML; daqui só vai o código, conferido. */
(function(){
  var p={},f=document.getElementById("f"),tit=document.getElementById("titulo"),tx=document.getElementById("texto");
  if(!f||!tit||!tx)return;   /* fora de comprar.html não faz nada */
  location.hash.slice(1).split("&").forEach(function(x){var i=x.indexOf("=");if(i>0)try{p[x.slice(0,i)]=decodeURIComponent(x.slice(i+1))}catch(e){/* endereço cortado: cai no aviso abaixo */}});
  /* o nome só aparece se for de uma destas: texto livre no endereço viraria recado falso com a cara do RAC */
  var u=p.u||"",quem=["LATAM","Gol","Azul"].indexOf(p.quem)>=0?p.quem:"site do vendedor",v="";
  if(/^[A-Za-z0-9%_\-.~+\/=]{20,12000}$/.test(u))try{v=decodeURIComponent(u.replace(/\+/g," "))}catch(e){v=""}
  if(!v){tit.textContent="Este link não abre mais";tx.textContent="Volte para a viagem e toque em Atualizar tarifas para receber um link novo.";return}
  f.elements.u.value=v;f.hidden=false;tit.textContent="Abrindo: "+quem;
  tx.textContent="O Google leva você ao site com o voo já escolhido. Se a página não abrir, o link venceu: volte e toque em Atualizar tarifas.";
  /* só envia sozinho na primeira vez: ao voltar do site da companhia, a pessoa fica aqui e não é jogada de novo para lá */
  if(history.state&&history.state.foi)return;history.replaceState({foi:true},"");
  /* depois de a página terminar de abrir: antes disso o navegador troca esta página no histórico e o "voltar" pula por cima dela */
  addEventListener("load",function(){setTimeout(function(){f.submit()},80)});
})();
