(() => {
"use strict";
const $=s=>document.querySelector(s);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt=n=>n==null?"—":new Intl.NumberFormat("fr-FR",{maximumFractionDigits:2}).format(n);
const money=n=>n==null?"—":fmt(n)+" FCFA";
const state={market:null,news:[],growth:-2,base:5,optimistic:10,refreshing:false};
function log(level,message,details={}){window.InvestorLabUTP?.log(level,"market-radar",message,details);}
function emit(topic,payload={}){window.InvestorLabUTP?.emit(topic,payload);}
function scoreRows(items){
 const valid=items.filter(x=>Number.isFinite(x.price_fcfa)&&x.price_fcfa>0);
 const pes=valid.map(x=>x.pe_ratio).filter(x=>Number.isFinite(x)&&x>0).sort((a,b)=>a-b);
 const ys=valid.filter(x=>Number.isFinite(x.ytd_change_pct)).map(x=>x.ytd_change_pct);
 const minY=ys.length?Math.min(...ys):0,maxY=ys.length?Math.max(...ys):0;
 return valid.map(x=>{
  const peOk=Number.isFinite(x.pe_ratio)&&x.pe_ratio>0,yOk=Number.isFinite(x.ytd_change_pct),dOk=Number.isFinite(x.daily_change_pct);
  const peRank=peOk?(pes.length<=1?50:100-(pes.indexOf(x.pe_ratio)/Math.max(1,pes.length-1))*100):null;
  const momentum=yOk?(maxY===minY?50:(x.ytd_change_pct-minY)/(maxY-minY)*100):null;
  const daily=dOk?Math.max(0,Math.min(100,50+x.daily_change_pct*8)):null;
  const parts=[[peRank,.5],[momentum,.3],[daily,.2]].filter(p=>p[0]!==null);
  const weight=parts.reduce((s,p)=>s+p[1],0);
  const raw=weight?parts.reduce((s,p)=>s+p[0]*p[1],0)/weight:0;
  const coverage=Math.round(weight*100),score=Math.round(raw*(.65+.35*weight));
  const grade=score>=90?"SSS":score>=80?"SS":score>=70?"S":score>=60?"A":score>=50?"B":score>=40?"C":score>=30?"D":score>=20?"E":"F";
  const eps=peOk?x.price_fcfa/x.pe_ratio:null;
  const valuation=eps&&eps>0?{
   conservative:eps*Math.pow(1+state.growth/100,3)*x.pe_ratio,
   base:eps*Math.pow(1+state.base/100,3)*x.pe_ratio,
   optimistic:eps*Math.pow(1+state.optimistic/100,3)*x.pe_ratio
  }:null;
  return Object.assign({},x,{score,grade,coverage,valuation_3y:valuation});
 }).sort((a,b)=>b.score-a.score||String(a.symbol).localeCompare(String(b.symbol)));
}
function newsFor(item){
 return state.news.filter(n=>{
  const title=String(n.title||"").toLowerCase();
  return title.includes(String(item.symbol||"").toLowerCase())||(String(item.company||"").length>7&&title.includes(String(item.company).toLowerCase()));
 }).slice(0,3);
}
function render(){
 const items=Array.isArray(state.market?.items)?state.market.items:[];
 const rows=scoreRows(items),status=$("#radarStatus"),table=$("#radarRows"),summary=$("#radarSummary"),news=$("#radarNews");
 if(status){
  const d=state.market?.retrieved_at?new Date(state.market.retrieved_at):null;
  status.textContent=state.market?((state.market.count||items.length)+" valeur(s) · instantané "+(d&&!Number.isNaN(d.getTime())?d.toLocaleString("fr-FR"):"date inconnue")+" · "+(state.market.source_name||"source inconnue")):"Aucun instantané marché disponible.";
  if(state.market?.last_error)status.textContent+=" · Dernière erreur : "+state.market.last_error;
 }
 if(summary){
  const vals=[[rows.length,"Valeurs analysées"],[rows.filter(x=>x.score>=60).length,"Signaux exploratoires ≥ 60"],[rows.filter(x=>x.pe_ratio>0).length,"PER disponibles"],[state.news.length,"Titres de veille chargés"]];
  summary.innerHTML=vals.map(x=>'<div class="radar-stat"><b>'+x[0]+'</b><span>'+x[1]+'</span></div>').join("");
 }
 if(table)table.innerHTML=rows.length?rows.map((x,i)=>{
  const v=x.valuation_3y;
  const scen=v?("Bas "+money(v.conservative)+"<br>Central "+money(v.base)+"<br>Haut "+money(v.optimistic)):"Données insuffisantes";
  return "<tr><td>"+(i+1)+"</td><td><b>"+esc(x.symbol)+"</b><br><small>"+esc(x.company)+"</small></td><td><b class='grade-tag grade-"+x.grade.toLowerCase()+"'>"+x.grade+"</b><br>"+x.score+"/100</td><td>"+money(x.price_fcfa)+"</td><td>"+fmt(x.pe_ratio)+"</td><td>"+(x.ytd_change_pct==null?"—":(x.ytd_change_pct>=0?"+":"")+fmt(x.ytd_change_pct)+" %")+"</td><td>"+x.coverage+"%</td><td><small>"+scen+"</small></td></tr>";
 }).join(""):'<tr><td colspan="8">Aucune donnée exploitable. Le collecteur programmé doit réussir au moins une fois.</td></tr>';
 if(news){
  const matches=rows.flatMap(x=>newsFor(x).map(n=>({company:x.company,symbol:x.symbol,item:n})));
  news.innerHTML=matches.length?matches.map(n=>'<article class="news-item"><b>'+esc(n.symbol)+' · '+esc(n.company)+'</b><p>'+esc(n.item.title)+'</p><small>'+esc(n.item.published_at||"Date non fournie")+'</small><br><a href="'+esc(n.item.url)+'" target="_blank" rel="noopener noreferrer">Publication originale</a></article>').join(""):'<p class="muted">Aucun titre de veille ne mentionne explicitement les sociétés de cet univers. Cela ne signifie pas qu’elles n’ont aucune actualité.</p>';
 }
 emit("market.radar.updated",{companies:rows.length,news:state.news.length,source:state.market?.source_url||null});
}
async function load(){
 const status=$("#radarStatus");
 if(state.refreshing)return;
 state.refreshing=true;
 const task=async()=>{
  try{
   const responses=await Promise.all([
    fetch("./data/market-latest.json?ts="+Date.now(),{cache:"no-store"}),
    fetch("./data/news-latest.json?ts="+Date.now(),{cache:"no-store"}).catch(()=>null)
   ]);
   if(!responses[0].ok)throw Error("Instantané marché HTTP "+responses[0].status);
   state.market=await responses[0].json();
   const newsResponse=responses[1];
   const newsData=newsResponse&&newsResponse.ok?await newsResponse.json():{items:[]};
   state.news=Array.isArray(newsData.items)?newsData.items:[];
   log("info","Instantanés marché et actualités chargés",{companies:state.market.items?.length||0,news:state.news.length});
   render();
   const homeCount=$("#homeMarketCount");
   const count=Number(state.market.count)||state.market.items?.length||0;
   if(homeCount)homeCount.textContent=count+" valeurs";
  }catch(e){
   if(status)status.textContent="Chargement impossible : "+String(e);
   log("error","Échec du chargement du radar",{error:String(e)});
  }finally{state.refreshing=false;}
 };
 try{
  if(window.InvestorLabUTP?.run)await window.InvestorLabUTP.run("market-radar",task,{source:"scheduled-snapshot"});
  else await task();
 }catch(e){
  state.refreshing=false;
  log("error","Orchestration UTP du radar interrompue",{error:String(e)});
 }
}
function readAssumptions(){
 const vals=["radarGrowthLow","radarGrowthBase","radarGrowthHigh"].map(id=>Number($("#"+id)?.value));
 if(vals.some(x=>!Number.isFinite(x)||x<=-100||x>100))return false;
 [state.growth,state.base,state.optimistic]=vals;return true;
}
document.addEventListener("DOMContentLoaded",()=>{
 $("#radarRefresh")?.addEventListener("click",load);
 $("#radarRecalculate")?.addEventListener("click",()=>{
  if(!readAssumptions()){alert("Entre des taux annuels entre -100 % et +100 %.");return;}
  render();log("info","Scénarios de valorisation recalculés",{growth:state.growth,base:state.base,optimistic:state.optimistic});
 });
 ["radarGrowthLow","radarGrowthBase","radarGrowthHigh"].forEach(id=>$("#"+id)?.addEventListener("change",readAssumptions));
 window.InvestorLabUTP?.register("market-radar",{version:"1.13.0",description:"Classement exploratoire BRVM Prestige et rapprochement des actualités"});
 window.InvestorLabUTP?.register("valuation-scenarios",{version:"1.13.0",description:"Scénarios mécaniques à trois ans selon des hypothèses de croissance explicites"});
 load();
});
})();
