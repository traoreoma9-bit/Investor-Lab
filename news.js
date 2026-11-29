(() => {
"use strict";
const $=s=>document.querySelector(s), KEY="investorLab.newsFeeds.v1", DATA_KEY="investorLab.newsItems.v1";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let saved={};try{saved=JSON.parse(localStorage.getItem(KEY)||"{}")}catch{}
const api=$("#newsApiBase"),feeds=$("#newsFeedUrls"),form=$("#newsFeedForm"),status=$("#newsFeedStatus"),results=$("#newsFeedResults"),button=$("#newsFeedRefresh");
const themes=[
 {id:"monetary",name:"Politique monétaire & inflation",re:/\b(taux directeur|taux d'intérêt|taux d’interet|inflation|politique monétaire|bceao|prix à la consommation|prix a la consommation)\b/i,questions:["La publication modifie-t-elle les conditions de financement ?","Quelle période et quelle zone géographique sont concernées ?"]},
 {id:"debt",name:"Dette publique & trésor",re:/\b(trésor|tresor|adjudication|obligation|bon du trésor|bon du tresor|dette publique|emprunt obligataire|rendement)\b/i,questions:["Quel État émet et quelle est l'échéance ?","Le taux annoncé est-il un résultat d'adjudication ou une prévision ?"]},
 {id:"banking",name:"Banques & crédit",re:/\b(banque|bancaire|crédit|credit|liquidité|liquidite|refinancement|prêt|pret|microfinance)\b/i,questions:["Quel indicateur bancaire est concerné ?","Faut-il vérifier le coût du risque, les dépôts ou la qualité des actifs ?"]},
 {id:"companies",name:"Entreprises & résultats",re:/\b(résultat|resultat|bénéfice|benefice|chiffre d'affaires|dividende|assemblée générale|assemblee generale|émetteur|emetteur|société|societe)\b/i,questions:["Les états financiers complets confirment-ils le titre ?","Le chiffre concerne-t-il un trimestre, un semestre ou un exercice ?"]},
 {id:"regulation",name:"Réglementation & supervision",re:/\b(réglement|reglement|règlement|instruction|circulaire|supervision|conformité|conformite|sanction|agrément|agrement|norme prudentielle)\b/i,questions:["Quel texte officiel est cité et quelle est sa date d'entrée en vigueur ?","Quels acteurs et quelles juridictions sont concernés ?"]},
 {id:"markets",name:"Marchés financiers",re:/\b(brvm|cotation|indice|volume|marché financier|marche financier|bourse|suspension de cotation|introduction en bourse)\b/i,questions:["S'agit-il d'un cours, d'un avis ou d'une actualité institutionnelle ?","La date de marché et la date de publication sont-elles distinctes ?"]},
 {id:"commodities",name:"Matières premières & énergie",re:/\b(pétrole|petrole|énergie|energie|cacao|café|cafe|coton|or|gaz naturel|carburant|engrais)\b/i,questions:["Quel prix de référence, quelle devise et quelle période ?","L'information concerne-t-elle l'offre, la demande ou la logistique ?"]},
 {id:"digital",name:"Paiements & innovation",re:/\b(paiement|fintech|monétique|monetique|numérique|numerique|mobile money|système de paiement|systeme de paiement|cybersécurité|cybersecurite|api)\b/i,questions:["Quelle technologie ou infrastructure est concernée ?","L'annonce décrit-elle un projet, une homologation ou un service opérationnel ?"]}
];
function classify(item){
 const title=String(item.title||"");
 const found=themes.filter(t=>t.re.test(title));
 return {theme:found[0]||{id:"general",name:"Autre / à examiner",questions:["Ouvre la publication et identifie son sujet principal.","Sépare les faits publiés des commentaires et interprétations."]},matches:found.length};
}
function renderAnalysis(items,retrievedAt){
 const stats=$("#newsAnalysisStats"),box=$("#newsAnalysisThemes");if(!stats||!box)return;
 const classified=items.map(item=>({item,...classify(item)}));
 const counts={};classified.forEach(x=>counts[x.theme.name]=(counts[x.theme.name]||0)+1);
 const ordered=Object.entries(counts).sort((a,b)=>b[1]-a[1]);
 const latest=retrievedAt?new Date(retrievedAt):null;
 stats.innerHTML='<div><b>'+items.length+'</b><span>Titres analysés</span></div><div><b>'+esc(ordered[0]?.[0]||"—")+'</b><span>Thème dominant</span></div><div><b>'+esc(latest&&!Number.isNaN(latest.getTime())?latest.toLocaleString("fr-FR"):"—")+'</b><span>Dernière collecte</span></div>';
 if(!classified.length){box.innerHTML='<p class="muted">Aucun titre exploitable. Vérifie la connexion au flux.</p>';return;}
 box.innerHTML=ordered.map(([name,count])=>'<section class="news-theme"><div class="news-theme-head"><b>'+esc(name)+'</b><span>'+count+' titre(s)</span></div><div class="news-theme-bar"><i style="width:'+Math.round(count/items.length*100)+'%"></i></div><ul>'+classified.filter(x=>x.theme.name===name).map(x=>{
 const d=x.item.published_at?new Date(x.item.published_at):null;
 const date=d&&!Number.isNaN(d.getTime())?d.toLocaleDateString("fr-FR"):"Date absente";
 const host=(()=>{try{return new URL(x.item.url).hostname}catch{return "source inconnue"}})();
 return '<li><b>'+esc(x.item.title)+'</b><small>'+esc(date)+' · '+esc(host)+'</small><p class="muted">À vérifier : '+x.theme.questions.map(esc).join(" ")+'</p></li>';
 }).join("")+'</ul></section>').join("");
}
function restore(){
 try{const cache=JSON.parse(localStorage.getItem(DATA_KEY)||"null");if(cache&&Array.isArray(cache.items)){renderAnalysis(cache.items,cache.retrieved_at);if(results&&!results.innerHTML)results.innerHTML=cache.items.map(renderItem).join("")||'<p class="muted">Aucun titre en cache.</p>';}}
 catch{}
}
async function loadScheduledSnapshot(){
 try{
  const response=await fetch("./data/news-latest.json?ts="+Date.now(),{cache:"no-store"});
  if(!response.ok)throw Error("Snapshot HTTP "+response.status);
  const data=await response.json();
  const items=Array.isArray(data.items)?data.items:[];
  results.innerHTML=items.map(renderItem).join("")||'<p class="muted">Aucune publication dans la dernière collecte programmée.</p>';
  renderAnalysis(items,data.retrieved_at||data.generated_at);
  try{localStorage.setItem(DATA_KEY,JSON.stringify({items,retrieved_at:data.retrieved_at||data.generated_at,feeds_ok:data.feeds_ok,feeds_checked:data.feeds_checked}));}catch{}
  const stamp=data.retrieved_at||data.generated_at;
  status.textContent=(data.feeds_ok||0)+"/"+(data.feeds_checked||0)+" flux institutionnel(s) accessibles · "+items.length+" titres · collecte "+(stamp?new Date(stamp).toLocaleString("fr-FR",{timeZone:"UTC"})+" UTC":"date indisponible")+". Mise à jour planifiée par GitHub Actions.";
  if(data.errors?.length)status.textContent+=" Dernière erreur : "+data.errors.map(x=>x.error).join("; ");
  window.InvestorLabUTP?.run("news-core",()=>({items:items.length,feeds_ok:data.feeds_ok||0}),{source:"scheduled-snapshot"});window.InvestorLabUTP?.emit("news.snapshot.loaded",{items:items.length,feeds_ok:data.feeds_ok||0,retrieved_at:stamp});const homeCount=document.getElementById("homeNewsCount"),homeStatus=document.getElementById("homeNewsStatus");if(homeCount)homeCount.textContent=String(items.length)+" titres";if(homeStatus)homeStatus.textContent=(data.feeds_ok||0)+"/"+(data.feeds_checked||0)+" flux · instantané institutionnel";
 }catch(err){status.textContent="Snapshot programmé indisponible : "+String(err)+". Le cache local ou l’actualisation API peut prendre le relais.";}
}
function renderItem(x){
 const d=x.published_at?new Date(x.published_at):null,t=d&&!Number.isNaN(d.getTime())?d.toLocaleString("fr-FR",{timeZone:"UTC"})+" UTC":"Date absente";
 const url=typeof x.url==="string"&&x.url.startsWith("https://")?x.url:"#";
 return '<article class="news-item card"><small>'+esc(t)+'</small><h3>'+esc(x.title)+'</h3><a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer nofollow">Publication originale</a></article>';
}
if(!form)return;
api.value=saved.apiBase||"https://investor-lab-api.onrender.com";
feeds.value=Array.isArray(saved.feedUrls)&&saved.feedUrls.length?saved.feedUrls.join("\n"):"https://www.bceao.int/rss.xml";
status.textContent="Flux BCEAO préconfiguré. Appuie sur « Actualiser les titres » pour charger les dernières publications.";
restore();
loadScheduledSnapshot();
form.addEventListener("submit",async e=>{
 e.preventDefault();const base=api.value.trim().replace(/\/+$/,""),urls=feeds.value.split("\n").map(x=>x.trim()).filter(Boolean);
 try{if(new URL(base).protocol!=="https:")throw Error();}catch{status.textContent="Le serveur API doit avoir une adresse HTTPS valide.";return;}
 if(urls.length<1||urls.length>10||urls.some(x=>{try{return new URL(x).protocol!=="https:"}catch{return true}})){status.textContent="Entre 1 à 10 URL de flux HTTPS valides.";return;}
 localStorage.setItem(KEY,JSON.stringify({apiBase:base,feedUrls:urls}));
 button.disabled=true;button.textContent="Actualisation…";status.textContent="Lecture des flux via le serveur…";
 try{
  const response=await fetch(base+"/v1/news/feeds/refresh",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({feed_urls:urls})});
  const data=await response.json();if(!response.ok)throw Error(data.detail||"Erreur HTTP "+response.status);
  const items=Array.isArray(data.items)?data.items:[];
  results.innerHTML=items.map(renderItem).join("")||'<p class="muted">Aucun titre reçu.</p>';
  if(data.errors?.length)results.innerHTML+='<div class="notice"><b>Flux en erreur</b><ul>'+data.errors.map(x=>'<li>'+esc(x.feed_url)+": "+esc(x.error)+'</li>').join("")+'</ul></div>';
  renderAnalysis(items,data.retrieved_at);
  try{localStorage.setItem(DATA_KEY,JSON.stringify({items,retrieved_at:data.retrieved_at,feeds_ok:data.feeds_ok,feeds_checked:data.feeds_checked}));}catch{}
  status.textContent=(data.feeds_ok||0)+"/"+(data.feeds_checked||0)+" flux accessibles · "+items.length+" titres · "+new Date(data.retrieved_at).toLocaleString("fr-FR")+" UTC. Vérifie chaque publication originale.";
  window.InvestorLabUTP?.log("info","news-core","Flux institutionnels actualisés",{items:items.length,feeds_ok:data.feeds_ok||0});
  window.InvestorLabUTP?.emit("news.feed.refreshed",{items:items.length,feeds_ok:data.feeds_ok||0,retrieved_at:data.retrieved_at});
 }catch(err){status.textContent="Connexion impossible : "+String(err)+". Vérifie le serveur Python et son accès HTTPS.";window.InvestorLabUTP?.log("warn","news-core","Échec actualisation des flux",{error:String(err)});}
 finally{button.disabled=false;button.textContent="Actualiser les titres";}
});
// Collecte automatique à l’ouverture, puis toutes les 30 minutes tant que l’application reste ouverte.
const autoRefresh=()=>{if(!document.hidden&&!button.disabled)form.requestSubmit();};
if(document.readyState==="complete")setTimeout(autoRefresh,900);else window.addEventListener("load",()=>setTimeout(autoRefresh,900),{once:true});
setInterval(autoRefresh,30*60*1000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)autoRefresh();});
})();