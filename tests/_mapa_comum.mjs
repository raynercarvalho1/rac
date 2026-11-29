// Auxiliar dos testes de tela do Mapa (Lote 6): abre o site como a Timeline (tests/_timeline_comum.mjs), troca o Leaflet por um mapa FALSO que registra tudo o que é desenhado (ou usa o Leaflet de verdade, se RAC_LEAFLET apontar
// para a pasta "dist" do pacote leaflet@1.9.4, para as capturas), simula o ViaCEP e o Nominatim (contando e cronometrando as consultas) e põe um banco falso só para lugares, mercados e cache. Tudo fictício: as
// coordenadas abaixo são ARTIFICIAIS (nenhuma é de um lugar real). Não é um teste (o nome começa com "_").
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { semSri } from "./_sem_sri.mjs";
import { abrir as abrirBase, pular, pw, iso, utc, PESSOAL, CASA, raiz, base } from "./_timeline_comum.mjs";

createRequire(import.meta.url)("../nucleo.js");
export const N = globalThis.RACnucleo;
export { pular, pw, iso, utc, PESSOAL, CASA, raiz };

/* ---- os dados de exemplo ---- */
export const CASA_EXATA = { lat: -10.12345, lon: -20.98765 }, TRAB_EXATO = { lat: -11.22222, lon: -21.33333 }, ENDERECO_CASA = "Rua Fictícia das Flores, 100", ENDERECO_TRAB = "Avenida Inventada, 7";
const bor = (p) => { const b = N.lugBorrar(p.lat, p.lon); return { lat_borrada: b.lat, lon_borrada: b.lon }; };
export const LUGARES = () => [
  { id: "lg-a", espaco_id: "e-pessoal", criado_por: "u-dono", nome: "Mercado Alfa", tipo: "estabelecimento", lat: -10.5, lon: -20.5, precisao: "exata", endereco: null, origem: "importado", origem_ref: "saudeLugares:mercados:Mercado Alfa", ...bor({ lat: -10.5, lon: -20.5 }) },
  { id: "lg-casa", espaco_id: "e-pessoal", criado_por: "u-dono", nome: "Minha casa", tipo: "casa", ...CASA_EXATA, precisao: "exata", endereco: ENDERECO_CASA, origem: "manual", origem_ref: null, ...bor(CASA_EXATA) },
  { id: "lg-trab", espaco_id: "e-pessoal", criado_por: "u-dono", nome: "Meu trabalho", tipo: "trabalho", ...TRAB_EXATO, precisao: "exata", endereco: ENDERECO_TRAB, origem: "manual", origem_ref: null, ...bor(TRAB_EXATO) },
  { id: "lg-praia", espaco_id: "e-pessoal", criado_por: "u-dono", nome: "Praia inventada", tipo: "outro", lat: -12.0, lon: -22.0, precisao: "aproximada", endereco: "Orla fictícia", origem: "geocodificado", origem_ref: null, ...bor({ lat: -12, lon: -22 }) },
];
export const MERCADOS = () => [{ id: "m-a", nome: "Mercado Alfa", lugar_id: "lg-a" }, { id: "m-b", nome: "Mercado Beta", lugar_id: null }, { id: "m-c", nome: "Mercado Gama", lugar_id: null }];
const nota = (d, mercado, numero, cat, v) => ({ data: iso(d), mercado, numero, categoria: cat, valor_total: v });
export const COMPRAS = () => [nota(-3, "Mercado Alfa", "1", "Hortifruti", 40), nota(-3, "Mercado Alfa", "1", "Limpeza", 22.5), nota(-20, "Mercado Alfa", "2", "Hortifruti", 31), nota(-12, "Mercado Alfa", "4", "Automotivo", 80), nota(-5, "Mercado Beta", "9", "Bebidas", 58.9), nota(-400, "Mercado Gama", "3", "Limpeza", 12)];
/* rotas: 101 sai e volta perto da casa (dentro de 900 m do centro borrado), 102 não tem GPS (linha vazia), 103 ainda não foi buscada (sem linha) */
const perto = (dl, dn) => [CASA_EXATA.lat + dl, CASA_EXATA.lon + dn];
export const ROTAS = () => [
  { user_id: "u-dono", id: 101, pontos: [perto(0.0003, 0.0002), perto(0.0006, 0.0004), [-10.2, -21.0], [-10.25, -21.05], [-10.3, -21.1], perto(0.0005, 0.0003), perto(0.0002, 0.0001)] },
  { user_id: "u-dono", id: 102, pontos: [] },
];
export const ATIVS = () => [
  { user_id: "u-dono", id: 101, inicio: iso(-5) + "T07:10:00", tipo: "running", dados: { distancia: 5200, duracao: 1750, local: "Parque Fictício" } },
  { user_id: "u-dono", id: 102, inicio: iso(-9) + "T18:00:00", tipo: "strength_training", dados: { distancia: 0, duracao: 3000 } },
  { user_id: "u-dono", id: 103, inicio: iso(-60) + "T06:30:00", tipo: "cycling", dados: { distancia: 21000, duracao: 3600 } },
];
export const DADOS = () => ({ garmin_ativ: ATIVS(), garmin_rotas: ROTAS(), compras: COMPRAS() });

/* ---- o Leaflet falso: tudo o que é desenhado fica em window.__mapa ---- */
const LEAFLET_FALSO = `(function(){
  var reg=window.__mapa={mapas:0,linhas:[],pontos:[],circulos:[],tooltips:[],tiles:0,remocoes:0,cliques:null,vistas:[]};
  function B(a,b){var o={pts:[],extend:function(x){if(x&&x.pts)o.pts=o.pts.concat(x.pts);else if(x)o.pts.push(x);return o},isValid:function(){return o.pts.length>0},getSouthWest:function(){return o.pts[0]},getNorthEast:function(){return o.pts[o.pts.length-1]},getCenter:function(){return o.pts[0]}};
    if(Array.isArray(a)&&Array.isArray(a[0])){o.pts=a.slice()}else{if(a)o.pts.push(a);if(b)o.pts.push(b)}return o}
  function cam(tipo,pos,op,extra){var o=Object.assign({tipo:tipo,pos:pos,op:op||{}},extra||{});o.addTo=function(m){return o};o.bindTooltip=function(t){reg.tooltips.push(String(t));o.tip=t;return o};o.on=function(ev,fn){(o.h=o.h||{})[ev]=fn;return o};
    o.getBounds=function(){return B(Array.isArray(pos[0])?pos:[pos])};o.getLatLng=function(){return pos};o.setStyle=function(s){Object.assign(o.op,s);return o};o.bringToFront=function(){return o};o.openTooltip=function(){return o};return o}
  window.L={map:function(div,op){reg.mapas++;var m={div:div,h:{},on:function(ev,fn){m.h[ev]=fn;if(ev==="click")reg.cliques=fn;return m},setView:function(c,z){reg.vistas.push([c,z]);return m},fitBounds:function(){return m},invalidateSize:function(){},
      removeLayer:function(l){l.removido=true},getZoom:function(){return 10},remove:function(){reg.remocoes++}};div.setAttribute("data-leaflet-falso","1");return m},
    tileLayer:function(){reg.tiles++;return {addTo:function(){}}},latLngBounds:B,
    polyline:function(pts,op){var o=cam("linha",pts,op);reg.linhas.push(o);return o},
    circleMarker:function(pos,op){var o=cam("ponto",pos,op);reg.pontos.push(o);return o},
    circle:function(pos,op){var o=cam("circulo",pos,op);reg.circulos.push(o);return o}};
  window.__mapaClique=function(la,lo){if(reg.cliques)reg.cliques({latlng:{lat:la,lng:lo}})};
})();`;
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGN49OIeAAVYAqnU05S5AAAAAElFTkSuQmCC", "base64");   // quadro neutro no lugar dos tiles do OpenStreetMap (sem rede)

/* o banco falso de lugares, mercados e cache (o resto vem do banco falso do site) */
function instalarMapa(cfg) {
  const clone = (x) => JSON.parse(JSON.stringify(x)), res = (data, error) => Promise.resolve({ data: data === undefined ? null : data, error: error || null });
  const db = window.__lug = { lugares: clone(cfg.lugares), mercados: clone(cfg.mercados), geocache: clone(cfg.geocache || []), escritas: [], chamadas: [], rpc: [], seq: 0, falhar: cfg.falharLugares || null };
  window.__geo = [];
  const orig = window.SB.from.bind(window.SB), origRpc = window.SB.rpc.bind(window.SB);
  const tabelas = { lugares: db.lugares, mercados: db.mercados, lugares_geocache: db.geocache };
  const borrar = (la, lo) => { const b = window.RACnucleo.lugBorrar(la, lo); return { lat_borrada: b.lat, lon_borrada: b.lon }; };
  function mini(t) {
    const st = { op: "select", f: [], ord: null, lim: null, payload: null, ret: false }, tab = tabelas[t];
    const casa = (r) => st.f.every((f) => (f[0] === "eq" ? r[f[1]] === f[2] : f[0] === "in" ? f[2].includes(r[f[1]]) : true));
    const q = { select: () => { if (st.op !== "select") st.ret = true; return q; }, eq: (c, v) => { st.f.push(["eq", c, v]); return q; }, in: (c, v) => { st.f.push(["in", c, v]); return q; },
      order: (c) => { st.ord = c; return q; }, limit: (n) => { st.lim = n; return q; }, insert: (p) => { st.op = "insert"; st.payload = p; return q; }, update: (p) => { st.op = "update"; st.payload = p; return q; },
      upsert: (p) => { st.op = "upsert"; st.payload = p; return q; }, delete: () => { st.op = "delete"; return q; },
      then: (ok, no) => {
        db.chamadas.push(t + "." + st.op);
        if (db.falhar && db.falhar === t && st.op === "select") return res(null, { message: "tabela fora: " + t, code: "XX000" }).then(ok, no);
        let r;
        if (st.op === "select") { let l = tab.filter(casa).map(clone); if (st.ord) l.sort((a, b) => (a[st.ord] > b[st.ord] ? 1 : -1)); if (st.lim) l = l.slice(0, st.lim); r = res(l); }
        else {
          db.escritas.push({ t, op: st.op, payload: clone(st.payload), f: clone(st.f) });
          if (st.op === "insert") { const p = clone(st.payload); p.id = p.id || "lg-novo-" + (++db.seq); p.criado_por = "u-dono"; if (t === "lugares") Object.assign(p, borrar(p.lat, p.lon)); tab.push(p); r = res(st.ret ? [clone(p)] : null); }
          else if (st.op === "upsert") { const p = clone(st.payload), i = tab.findIndex((x) => x.chave === p.chave); if (i >= 0) Object.assign(tab[i], p); else tab.push(Object.assign({ criado_em: new Date().toISOString() }, p)); r = res(st.ret ? [clone(p)] : null); }
          else if (st.op === "update") { const alvo = tab.filter(casa); alvo.forEach((x) => { Object.assign(x, clone(st.payload)); if (t === "lugares" && "lat" in st.payload) Object.assign(x, borrar(x.lat, x.lon)); }); r = res(st.ret ? alvo.map(clone) : null); }
          else if (st.op === "delete") { const alvo = tab.filter(casa); alvo.forEach((x) => { tab.splice(tab.indexOf(x), 1); if (t === "lugares") db.mercados.forEach((m) => { if (m.lugar_id === x.id) m.lugar_id = null; }); }); r = res(st.ret ? alvo.map(clone) : null); }
        }
        return r.then(ok, no);
      } };
    return q;
  }
  window.SB.from = (t) => (tabelas[t] ? mini(t) : orig(t));
  /* a função do banco: casa e trabalho voltam SEMPRE borrados (centro da célula) e sem endereço, como a lug_publicos da 073 */
  window.SB.rpc = (n, a) => {
    if (n !== "lug_publicos") return origRpc(n, a);
    db.rpc.push(n);
    return res(db.lugares.map((l) => { const priv = l.tipo === "casa" || l.tipo === "trabalho"; return { id: l.id, espaco_id: l.espaco_id, nome: l.nome, tipo: l.tipo, lat: priv ? l.lat_borrada : l.lat, lon: priv ? l.lon_borrada : l.lon, precisao: priv ? "area" : l.precisao, origem: l.origem, borrado: priv, atualizado_em: "2026-11-28T00:00:00Z" }; }));
  };
  const f0 = window.fetch;
  window.fetch = (url, op) => {
    const u = String(url), reg = { url: u, t: Date.now() };
    if (/viacep|nominatim|brasilapi/.test(u)) {
      window.__geo.push(reg);
      const j = (o) => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(o) });
      if (/viacep/.test(u)) return j(/00000000/.test(u) ? { erro: true } : { logradouro: "Rua Inventada", bairro: "Centro", localidade: "Cidade Fictícia", uf: "SP" });
      if (/zzznaoachou/.test(decodeURIComponent(u))) return j([]);
      return j([{ lat: "-13.50000", lon: "-23.50000", display_name: "Endereço fictício encontrado" }]);
    }
    return f0 ? f0(url, op) : Promise.reject(new Error("sem rede"));
  };
}

export async function abrirMapa({ largura = 1280, altura = 900, tema = "light", hash = "#mapa", papel = "dono", cfg = {}, lugares = LUGARES(), mercados = MERCADOS(), tabelas = {}, geocache = [] } = {}) {
  const t = await abrirBase({ ...cfg, tabelas: { ...DADOS(), ...tabelas, ...(cfg.tabelas || {}) } }, { largura, altura, tema, hash: "#componentes", papel });
  const dir = process.env.RAC_LEAFLET;
  await semSri(t.pag);   // o Leaflet daqui é falso (ou o real, de arquivo): o SRI do site o recusaria
  await t.pag.route(/leaflet(\.min)?\.(js|css)/, (r) => {
    const u = r.request().url();
    if (dir && /\.css/.test(u)) return r.fulfill({ contentType: "text/css", body: fs.readFileSync(path.join(dir, "leaflet.css")) });
    if (dir) return r.fulfill({ contentType: "text/javascript", body: fs.readFileSync(path.join(dir, "leaflet.js")) });
    return r.fulfill({ contentType: /\.css/.test(u) ? "text/css" : "text/javascript", body: /\.css/.test(u) ? "" : LEAFLET_FALSO });
  });
  await t.pag.route(/tile\.openstreetmap\.org/, (r) => r.fulfill({ contentType: "image/png", body: PNG }));
  await t.pag.evaluate(new Function("return " + instalarMapa.toString())(), { lugares, mercados, geocache, falharLugares: cfg.falharLugares });
  if (hash) { await t.pag.evaluate((h) => { history.replaceState(null, "", h); route(); }, hash); }
  return t;
}
export const esperarMapa = (pag) => pag.waitForFunction(() => document.querySelector(".mp-mapa[data-leaflet-falso], .mp-mapa .leaflet-container, .mp-mapa.leaflet-container") && !document.querySelector("#mapa-view .rac-estado[aria-busy='true']"), null, { timeout: 15000 });
export { base };
