(() => {
"use strict";
const $=s=>document.querySelector(s);
const KEY="investorLab.v1";
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const clean=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const fmt=n=>n==null||!Number.isFinite(Number(n))?"—":new Intl.NumberFormat("fr-FR",{maximumFractionDigits:2}).format(Number(n));
const money=n=>n==null?"—":fmt(n)+" FCFA";
const state={market:[],news:[],saved:[],positions:[],filter:"all",loaded:false,loading:false};
function local(){try{const x=JSON.parse(localStorage.getItem(KEY)||"{}");state.saved=Array.isArray(x.companies)?x.companies:[];state.positions=Array.isArray(x.positions)?x.positions:[]}catch{}}
function log(level,message,details){window.InvestorLabUTP&&window.InvestorLabUTP.log(level,"unified-explorer",message,details||{})}
function emit(name,data){window.InvestorLabUTP&&window.InvestorLabUTP.emit(name,data||{})}
async function load(){
 if(state.loading)return;state.loading=true;
 const status=$("#explorerStatus");if(status)status.textContent="Chargement des données…";
 const work=async()=>{
  const get=async path=>{const r=await fetch(path+"?t="+Date.now(),{cache:"no-store"});if(!r.ok)throw Error(path+" HTTP "+r.status);return r.json()};
  const results=await Promise.allSettled([get("./data/market-latest.json"),get("./data/news-latest.json")]);
  if(results[0].status==="fulfilled")state.market=results[0].value.items||[];
  if(results[1].status==="fulfilled")state.news=(results[1].value.items||[]).map(x=>({title:x.title,url:x.url,date:x.published_at,source:"BCEAO"}));
  local();state.loaded=true;
  const errors=results.filter(x=>x.status==="rejected").length;
  if(status)status.textContent=(errors?"Une source est indisponible. ":"Données chargées. ")+"Les instantanés peuvent être différés.";
  render();log("info","Recherche unifiée prête",{companies:state.market.length,news:state.news.length,errors});
  emit("explorer.loaded",{companies:state.market.length,news:state.news.length});
 };
 try{if(window.InvestorLabUTP&&window.InvestorLabUTP.run)await window.InvestorLabUTP.run("unified-explorer",work,{task:"load-data"});else await work()}
 catch(e){if(status)status.textContent="Erreur : "+String(e);log("error","Échec du chargement",{error:String(e)})}
 finally{state.loading=false}
}
function allCompanies(){
 const m=new Map();state.market.forEach(x=>m.set(String(x.symbol||x.company).toUpperCase(),x));
 state.saved.forEach(x=>{const k=String(x.symbol||x.name).toUpperCase();m.set(k,Object.assign({},m.get(k)||{},x,{company:x.name||(m.get(k)||{}).company||x.symbol,saved:true}))});
 return Array.from(m.values());
}
function related(c){const terms=[c.symbol,c.company,c.name].filter(Boolean).map(clean).filter(x=>x.length>2);return state.news.filter(n=>terms.some(t=>clean(n.title).includes(t))).slice(0,4)}
function pageButtons(root){root.querySelectorAll("[data-page]").forEach(b=>b.addEventListener("click",()=>{const t=document.querySelector('[data-page="'+b.dataset.page+'"]');if(t)t.click()}))}
function newsCard(n){const d=n.date?new Date(n.date):null;const date=d&&!isNaN(d.getTime())?d.toLocaleDateString("fr-FR"):"Date inconnue";const link=/^https:\/\//i.test(n.url||"")?'<a href="'+esc(n.url)+'" target="_blank" rel="noopener noreferrer">Publication originale</a>':"";return '<article class="explorer-item"><h4>'+esc(n.title)+'</h4><p class="explorer-item-meta">'+esc(n.source)+" · "+date+'</p><div class="explorer-item-actions">'+link+'<button data-page="news">Ouvrir la veille</button></div></article>'}
function companyCard(c){const rel=related(c);const vals=[["Cours snapshot",money(c.price_fcfa||c.price)],["PER",fmt(c.pe_ratio||c.per)],["Variation annuelle",c.ytd_change_pct==null?"—":fmt(Number(c.ytd_change_pct)*100)+" %"],["Actualités rapprochées",rel.length]];return '<article class="explorer-item"><div class="explorer-item-head"><div><h4>'+esc(c.company||c.name||c.symbol)+'</h4><span class="explorer-item-meta">'+esc(c.symbol||"")+(c.saved?" · fiche personnelle":" · BRVM Prestige")+'</span></div></div><div class="explorer-detail-grid">'+vals.map(v=>'<div class="explorer-detail-metric"><span class="muted">'+v[0]+'</span><b>'+esc(v[1])+'</b></div>').join("")+'</div><div class="explorer-item-actions"><button data-exp-company="'+esc(c.symbol||c.company)+'">Fiche réunie</button><button data-page="radar">Radar</button><button data-page="analysis">Analyse</button></div></article>'}
function showDetail(c){
 const box=$("#explorerDetail");if(!box)return;box.hidden=false;
 const rel=related(c),vals=[["Cours",money(c.price_fcfa||c.price)],["PER",fmt(c.pe_ratio||c.per)],["Capitalisation",money(c.market_cap_fcfa)],["Variation du jour",c.daily_change_pct==null?"—":fmt(Number(c.daily_change_pct)*100)+" %"],["Variation annuelle",c.ytd_change_pct==null?"—":fmt(Number(c.ytd_change_pct)*100)+" %"],["Chiffre d'affaires saisi",money(c.revenue)],["Résultat net saisi",money(c.profit)]];
 box.innerHTML='<div class="explorer-results-head"><h3>'+esc(c.company||c.name||c.symbol)+'</h3><button id="explorerClose">Fermer</button></div><p class="muted">'+esc(c.symbol||"")+' · données '+(c.saved?"locales":"BRVM Prestige")+'</p><div class="explorer-detail-grid">'+vals.map(v=>'<div class="explorer-detail-metric"><span class="muted">'+v[0]+'</span><b>'+esc(v[1])+'</b></div>').join("")+'</div><h4>Actualités associées</h4>'+(rel.length?rel.map(newsCard).join(""):'<p class="muted">Aucune correspondance dans les titres chargés.</p>')+'<p><a href="https://www.brvm.org/fr/rapports-societes-cotees" target="_blank" rel="noopener noreferrer">Rapports des sociétés cotées</a></p><p class="muted">Instantané différé, univers partiel. Vérifie les documents originaux.</p>';
 box.querySelector("#explorerClose").onclick=()=>{box.hidden=true;box.innerHTML=""};pageButtons(box)
}
function render(){
 const cs=allCompanies(),q=clean($("#explorerQuery")&&$("#explorerQuery").value);
 ["explorerCompanyCount","explorerNewsCount","explorerSavedCount"].forEach((id,i)=>{const e=$("#"+id);if(e)e.textContent=[cs.length,state.news.length,state.saved.length][i]});
 const c=cs.filter(x=>!q||clean([x.symbol,x.company,x.name].join(" ")).includes(q));
 const n=state.news.filter(x=>!q||clean(x.title).includes(q));
 const p=state.positions.filter(x=>!q||clean(x.symbol).includes(q));
 let cards=[];
 if(state.filter==="all"||state.filter==="companies")cards=cards.concat(c.map(companyCard));
 if(state.filter==="all"||state.filter==="news")cards=cards.concat(n.map(newsCard));
 if(state.filter==="all"||state.filter==="portfolio")cards=cards.concat(p.map(x=>'<article class="explorer-item"><h4>'+esc(x.symbol)+'</h4><p>Position virtuelle · '+fmt(x.qty)+' unité(s) · '+money((Number(x.qty)||0)*(Number(x.price)||0))+'</p><button data-page="portfolio">Gérer</button></article>'));
 if(state.filter==="all"&&!q)cards=cards.slice(0,18);
 const out=$("#explorerResults");if(out)out.innerHTML=cards.length?cards.join(""):'<p class="explorer-empty">Aucun résultat. Essaie un autre terme.</p>';
 const count=$("#explorerResultCount");if(count)count.textContent=cards.length+" résultat(s)";
 out&&out.querySelectorAll("[data-exp-company]").forEach(b=>b.addEventListener("click",()=>{const c=cs.find(x=>String(x.symbol||x.company)===b.dataset.expCompany);if(c){showDetail(c);emit("explorer.company.opened",{symbol:c.symbol||""})}}));
 if(out)pageButtons(out);
 if(q)log("info","Recherche effectuée",{query:q,filter:state.filter,results:cards.length});
}
function init(){
 if(!$("#explorerQuery"))return;
 const input=$("#explorerQuery");input.addEventListener("input",render);
 $("#explorerClear").onclick=()=>{input.value="";render();input.focus()};
 document.querySelectorAll("[data-exp-filter]").forEach(b=>b.addEventListener("click",()=>{state.filter=b.dataset.expFilter;document.querySelectorAll("[data-exp-filter]").forEach(x=>x.classList.toggle("active",x===b));render();emit("explorer.filter.changed",{filter:state.filter})}));
 document.addEventListener("investorlab:page",e=>{if(e.detail&&e.detail.page==="explorer"){local();if(!state.loaded)load();else render()}});
 local();load();log("info","Module Explorer initialisé",{version:"1.16.0"});
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
window.InvestorLabExplorer={refresh:load,status:()=>({companies:allCompanies().length,news:state.news.length,loaded:state.loaded})};
})();