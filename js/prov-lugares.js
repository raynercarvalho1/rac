/* Dia a Dia RAC — provedor do Mapa e dos Lugares (Lote 6 do novo RAC; docs/planejamento/15, seção 6; N-22). Módulo leve, sem tela. É a ÚNICA leitura para o Mapa (js/mapa.js), para o widget mapa.percursos e para a Busca:
   as fontes ORIGINAIS continuam donas do dado (treinos = garmin_ativ/garmin_rotas pela fonte da Saúde; compras = a visão "compras" e mercados; lugares = tabela lugares). Nada é copiado: o Mapa só junta e desenha.
   Tudo lê com a sessão de quem vê (RLS é a autoridade). Escreve SÓ em lugares, no cache de geocodificação e no vínculo mercados.lugar_id (uma coluna): marcar um lugar nunca altera compra, nota nem treino.
   Privacidade: casa e trabalho voltam do banco borrados pela função lug_publicos (leitura "publico"); só o autor lê o ponto exato, pela tabela, e só para editar. Depende de js/prov.js e js/fonte-saude.js. */
  var MPD={ultimaGeo:0,espacos:null};
  /* ---------- leitura (cada camada isolada: uma falha não esconde as outras) ---------- */
  /* os espaços da pessoa (rac_iniciar_espacos); o pessoal é onde os lugares novos nascem */
  function mpdEspacos(){if(MPD.espacos)return Promise.resolve(MPD.espacos);
    return Promise.resolve().then(function(){return SB.rpc("rac_iniciar_espacos")}).then(sbOk).then(function(l){MPD.espacos=l||[];return MPD.espacos})}
  function mpdEspacoPessoal(){return mpdEspacos().then(function(l){var e=l.filter(function(x){return x.tipo==="pessoal"})[0];if(!e)throw new Error("não achei o seu espaço pessoal");return e.id})}
  /* LUGARES: publico=true (widgets e qualquer leitura que possa ser vista por outros) usa lug_publicos: casa e trabalho SEMPRE borrados e sem endereço; publico=false (a página do dono) lê a tabela,
     onde casa e trabalho só vêm para quem os criou. Nos dois casos a posição de casa e trabalho que chega à TELA DO MAPA é desenhada como área (ver mapa.js). */
  function mpdLugares(publico){
    if(publico)return Promise.resolve().then(function(){return SB.rpc("lug_publicos",{p_espaco:null})}).then(sbOk).then(function(l){return (l||[]).map(function(x){return {id:x.id,espaco_id:x.espaco_id,nome:x.nome,tipo:x.tipo,lat:Number(x.lat),lon:Number(x.lon),precisao:x.precisao,origem:x.origem,borrado:!!x.borrado,endereco:null}})});
    return Promise.resolve().then(function(){return SB.from("lugares").select("id,espaco_id,criado_por,nome,tipo,lat,lon,precisao,endereco,origem,origem_ref,lat_borrada,lon_borrada,atualizado_em").order("nome").limit(1000)}).then(sbOk)
      .then(function(l){return l.map(function(x){return {id:x.id,espaco_id:x.espaco_id,nome:x.nome,tipo:x.tipo,lat:Number(x.lat),lon:Number(x.lon),precisao:x.precisao,origem:x.origem,origem_ref:x.origem_ref,endereco:x.endereco,
        borrado:false,borrada:NUCLEO.lugPrivado(x.tipo)?{lat:Number(x.lat_borrada),lon:Number(x.lon_borrada)}:null}})})}
  /* PERCURSOS: os treinos do período (fonte da Saúde, só leitura) e a rota de cada um (garmin_rotas, em blocos de ids). Treino sem linha em garmin_rotas = "rota ainda não buscada"; com linha vazia = sem GPS. */
  function mpdRotas(ids){var blocos=[],i;for(i=0;i<ids.length;i+=100)blocos.push(ids.slice(i,i+100));var rotas={},achados={};
    return blocos.reduce(function(p,b){return p.then(function(){return Promise.resolve().then(function(){return SB.from("garmin_rotas").select("id,pontos").in("id",b)}).then(sbOk).then(function(l){l.forEach(function(x){achados[x.id]=1;rotas[x.id]=x.pontos})})})},Promise.resolve()).then(function(){return {rotas:rotas,achados:achados}})}
  function mpdPercursos(p,opc){
    return saudeColetarLeitura({semDias:true,desdeAtiv:p.de||undefined,colsAtiv:"id,inicio,tipo,dados"}).then(function(r){
      if(r.estado==="falha")throw new Error("a leitura dos treinos falhou");
      var ativs=r.ativs.filter(function(a){var d=NUCLEO.sauDataDe(a&&a.inicio);return d&&(!p.de||d>=p.de)&&d<=p.ate});
      if(opc&&opc.tipos&&opc.tipos.length)ativs=ativs.filter(function(a){return opc.tipos.indexOf(a.tipo)>=0});
      return mpdRotas(ativs.map(function(a){return a.id})).then(function(x){
        var per=NUCLEO.lugPercursos(ativs,x.rotas,{de:p.de,ate:p.ate}),semRota=ativs.filter(function(a){return !x.achados[a.id]}).length;
        return {percursos:per,semRota:semRota,treinos:ativs.length,parcial:r.estado==="parcial"}})})}
  /* ESTABELECIMENTOS: compras (visão "compras", uma linha por item) + mercados + lugares; só entra quem tem lugar CONFIRMADO. O filtro por área usa a configuração de áreas de consumo da Central de Compras. */
  function mpdAreas(){var cfg=NUCLEO.arConfig(typeof PESSOAL!=="undefined"?PESSOAL["mercado-areas"]:null);return {cfg:cfg,lista:cfg.areas.map(function(a){return {id:a.id,nome:a.nome}})}}
  function mpdEstabelecimentos(p,opc,lugares){var ar=mpdAreas();
    return Promise.all([dadosPaginar(function(f){var q=SB.from("compras").select("data,mercado,numero,categoria,valor_total");if(p.de)q=q.gte("data",p.de);return q.lte("data",p.ate).order("data",{ascending:true}).range(f,f+999)}),
      Promise.resolve().then(function(){return SB.from("mercados").select("id,nome,lugar_id")}).then(sbOk)]).then(function(r){
      var e=NUCLEO.lugEstabelecimentos(r[0],r[1],lugares,{de:p.de,ate:p.ate,area:opc&&opc.area||"",areaDe:function(c){return NUCLEO.arAreaDe(ar.cfg,c)}});
      return {estabelecimentos:e.estabelecimentos,semLugar:e.semLugar,semLugarNomes:e.semLugarNomes,mercados:r[1],areas:ar.lista,comprasLidas:r[0].length}})}
  /* a leitura completa do Mapa. op = {periodo, camadas:{percursos,estabelecimentos,lugares}, area, publico, tipos}. Devolve {percursos, estabelecimentos, lugares, semRota, semLugar, areas, mercados, falhas:[{camada, erro}], parcial}. */
  function mpdLer(op){op=op||{};var p=op.janela||NUCLEO.lugPeriodo(op.periodo,hojeISO()),c=op.camadas||{percursos:true,estabelecimentos:true,lugares:true},falhas=[],R={periodo:p,percursos:[],estabelecimentos:[],lugares:[],semRota:0,semLugar:0,areas:[],mercados:[]};
    function falha(k,e){falhas.push({camada:k,erro:provMsgErro(e)});try{logErro("mapa "+k,e)}catch(x){}}
    var pL=(c.lugares||c.estabelecimentos?mpdLugares(!!op.publico):Promise.resolve([])).catch(function(e){falha("lugares",e);return []});
    var pP=c.percursos?mpdPercursos(p,op).then(function(x){R.percursos=x.percursos;R.semRota=x.semRota;R.treinos=x.treinos;if(x.parcial)falhas.push({camada:"percursos",erro:"leitura parcial"})},function(e){falha("percursos",e)}):Promise.resolve();
    var pE=pL.then(function(lugares){R.lugares=lugares;
      return c.estabelecimentos?mpdEstabelecimentos(p,op,lugares).then(function(x){R.estabelecimentos=x.estabelecimentos;R.semLugar=x.semLugar;R.semLugarNomes=x.semLugarNomes;R.areas=x.areas;R.mercados=x.mercados},function(e){falha("estabelecimentos",e)}):null});
    return Promise.all([pP,pE]).then(function(){R.falhas=falhas;R.parcial=falhas.length>0;R.vazio=!R.percursos.length&&!R.estabelecimentos.length&&!R.lugares.length;return R})}
  /* ---------- escrita (só lugares, cache e vínculo) ---------- */
  function mpdPayload(e){var v=NUCLEO.lugNormalizar(e);if(!v.ok)return Promise.reject(new Error(v.erro));return Promise.resolve(v.lugar)}
  /* cria (sem id) ou atualiza um lugar. Casa e trabalho só o autor altera (o banco decide). Devolve o id. */
  function mpdSalvar(e){return mpdPayload(e).then(function(l){
    if(e.id)return Promise.resolve().then(function(){return SB.from("lugares").update(l).eq("id",e.id).select("id")}).then(sbOk).then(function(r){if(!r.length)throw new Error("você não pode alterar este lugar");return e.id});
    return mpdEspacoPessoal().then(function(esp){return SB.from("lugares").insert(Object.assign({espaco_id:esp},l)).select("id")}).then(sbOk).then(function(r){return r[0].id})})}
  function mpdRemover(id){return Promise.resolve().then(function(){return SB.from("lugares").delete().eq("id",id).select("id")}).then(sbOk).then(function(r){if(!r.length)throw new Error("você não pode apagar este lugar");return true})}
  /* o único toque em dados de negócio: o vínculo do mercado com o lugar (lugar_id). Nada mais do mercado, das notas ou das compras muda. */
  function mpdVincular(mercadoId,lugarId){return Promise.resolve().then(function(){return SB.from("mercados").update({lugar_id:lugarId||null}).eq("id",mercadoId).select("id")}).then(sbOk).then(function(r){if(!r.length)throw new Error("não consegui vincular o mercado");return true})}
  /* ---------- geocodificação sob demanda, com cache (resultado e falha) e o ritmo do Nominatim ---------- */
  function mpdGeoCacheLer(chave){return Promise.resolve().then(function(){return SB.from("lugares_geocache").select("chave,texto,lat,lon,fonte,falhou,criado_em").eq("chave",chave).limit(1)}).then(sbOk).then(function(l){return l[0]||null}).catch(function(){return null})}
  function mpdGeoCacheGravar(chave,r,falhou){var o=falhou?{chave:chave,falhou:true,fonte:"nominatim"}:{chave:chave,falhou:false,lat:r.lat,lon:r.lon,texto:String(r.nome||"").slice(0,240),fonte:NUCLEO.lugCep(chave.replace(/^cep:/,""))?"viacep":"nominatim"};
    return Promise.resolve().then(function(){return SB.from("lugares_geocache").upsert(o,{onConflict:"user_id,chave"})}).then(function(x){return x&&x.error?null:true},function(){return null})}
  /* devolve {lat, lon, nome, doCache} ou lança com a mensagem para o dono. Só o texto digitado sai do navegador (ViaCEP, Nominatim); nenhum nome de compra, treino ou coordenada. */
  function mpdGeocodificar(texto,refazer){var ok=NUCLEO.lugGeoPodeBuscar(texto);if(!ok.ok)return Promise.reject(new Error(ok.erro));var chave=NUCLEO.lugGeoChave(texto);
    return mpdGeoCacheLer(chave).then(function(linha){var c=NUCLEO.lugGeoCache(linha,hojeISO(),refazer);
      if(c&&c.falhou)throw new Error("Já procurei esse endereço e não achei. Confira o texto, toque no mapa ou use “Tentar de novo”.");
      if(c)return {lat:c.lat,lon:c.lon,nome:c.texto||texto,doCache:true};
      var espera=NUCLEO.lugGeoAguardar(MPD.ultimaGeo,Date.now());
      return new Promise(function(ok2){setTimeout(ok2,espera)}).then(function(){MPD.ultimaGeo=Date.now();return saudeGeocodificar(texto)}).then(function(r){mpdGeoCacheGravar(chave,r,false);return {lat:r.lat,lon:r.lon,nome:r.nome,doCache:false}},function(e){
        if(/^(Não achei|CEP não encontrado)/.test(String(e&&e.message)))mpdGeoCacheGravar(chave,null,true);throw e})})}
  /* o nome da REGIÃO de um ponto (fotos da Caixa e de Memórias): "região|cidade|estado|país" (NUCLEO.memLocalLer) ou null se não achou. Só o ponto ARREDONDADO (2 casas, cerca de 1 km) sai do navegador,
     para o Nominatim; o resultado e a falha ficam no mesmo cache. Lança só quando a rede falha (quem chama tenta outra vez depois). */
  function mpdRegiao(p){var r=NUCLEO.memPontoRedondo(p);if(!r)return Promise.resolve(null);
    return mpdGeoCacheLer(r.chave).then(function(c){if(c&&!c.falhou)return c.texto;if(c&&NUCLEO.lugGeoCache(c,hojeISO(),false))return null;
      return new Promise(function(ok){setTimeout(ok,NUCLEO.lugGeoAguardar(MPD.ultimaGeo,Date.now()))}).then(function(){MPD.ultimaGeo=Date.now();
        return fetch("https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=14&addressdetails=1&accept-language=pt-BR&lat="+r.lat+"&lon="+r.lon)}).then(function(x){if(!x.ok)throw new Error("O OpenStreetMap não respondeu ("+x.status+").");return x.json()}).then(function(j){
        var t=j&&!j.error?NUCLEO.memLocalDe(j.address):null,o=t?{chave:r.chave,falhou:false,lat:+r.lat,lon:+r.lon,texto:t,fonte:"nominatim"}:{chave:r.chave,falhou:true,fonte:"nominatim"};
        return Promise.resolve().then(function(){return SB.from("lugares_geocache").upsert(o,{onConflict:"user_id,chave"})}).then(function(){return t},function(){return t})})})}
  /* marcações novas da Saúde (PESSOAL.saudeLugares.mercados) que ainda não viraram lugar: o dono importa com um botão; nunca sozinho */
  function mpdPendentesSaude(lugares){var m=(typeof PESSOAL!=="undefined"&&PESSOAL.saudeLugares&&PESSOAL.saudeLugares.mercados)||{},ja={};lugares.forEach(function(l){if(l.origem_ref)ja[l.origem_ref]=1});
    return Object.keys(m).filter(function(n){return NUCLEO.lugValida(m[n])&&!ja["saudeLugares:mercados:"+n]}).map(function(n){return {nome:n,lat:m[n].lat,lon:m[n].lon}})}
  function mpdImportarSaude(p,mercados){return mpdEspacoPessoal().then(function(esp){return Promise.resolve().then(function(){return SB.from("lugares").insert({espaco_id:esp,nome:p.nome.slice(0,120),tipo:"estabelecimento",lat:NUCLEO.lugCinco(p.lat),lon:NUCLEO.lugCinco(p.lon),precisao:"exata",origem:"importado",origem_ref:"saudeLugares:mercados:"+p.nome}).select("id")}).then(sbOk)}).then(function(r){
    var m=(mercados||[]).filter(function(x){return x.nome===p.nome})[0];if(r[0]&&m&&!m.lugar_id)return mpdVincular(m.id,r[0].id).then(function(){return true});return true},function(e){if(/23505|duplicate key/.test(String(e&&(e.code||e.message))))return true;throw e})}
  /* ---------- Busca global: lugares por nome. Só nome e tipo; nunca coordenada nem endereço (sem acesso para espaço compartilhado: compartilhavel false) ---------- */
  provRegistrar({dominio:"lugares",rotulo:"Lugares",categoria:"casa",tipos:[],espaco:"pessoal",compartilhavel:false,
    buscar:function(op){return provFiltroBusca(SB.from("lugares").select("id,nome,tipo"),["nome"],op.termos).order("nome").limit(op.limite).then(sbOk).then(function(l){
      return {itens:l.filter(function(x){return !NUCLEO.lugPrivado(x.tipo)}).map(function(x){return {id:"lugares:lugares:"+x.id,tipo:"lugares.lugar",titulo:x.nome,resumo:NUCLEO.LUG_TIPO_ROTULO[x.tipo]||"Lugar",link:"#mapa/lugares/"+x.id}})}})}});
