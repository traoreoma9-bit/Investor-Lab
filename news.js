(() => {
"use strict";
const $=s=>document.querySelector(s), KEY="investorLab.newsFeeds.v1";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let saved={};try{saved=JSON.parse(localStorage.getItem(KEY)||"{}")}catch{}
const api=$("#newsApiBase"),feeds=$("#newsFeedUrls"),form=$("#newsFeedForm"),status=$("#newsFeedStatus"),results=$("#newsFeedResults"),button=$("#newsFeedRefresh");
if(!form)return;
api.value=saved.apiBase||"https://investor-lab-api.onrender.com";feeds.value=Array.isArray(saved.feedUrls)&&saved.feedUrls.length?saved.feedUrls.join("\n"):"https://www.bceao.int/rss.xml";
status.textContent="Flux BCEAO préconfiguré. Appuie sur « Actualiser les titres » pour charger les dernières publications. Le serveur API doit être disponible.";
form.addEventListener("submit",async e=>{
 e.preventDefault();const base=api.value.trim().replace(/\/+$/,""),urls=feeds.value.split("\n").map(x=>x.trim()).filter(Boolean);
 try{const parsed=new URL(base);if(parsed.protocol!=="https:")throw Error();}catch{status.textContent="Le serveur API doit avoir une adresse HTTPS valide.";return;}
 if(urls.length<1||urls.length>10||urls.some(x=>{try{return new URL(x).protocol!=="https:"}catch{return true}})){status.textContent="Entre 1 à 10 URL de flux HTTPS valides.";return;}
 localStorage.setItem(KEY,JSON.stringify({apiBase:base,feedUrls:urls}));
 button.disabled=true;button.textContent="Actualisation…";status.textContent="Lecture des flux via le serveur…";results.innerHTML="";
 try{
  const response=await fetch(base+"/v1/news/feeds/refresh",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({feed_urls:urls})});
  const data=await response.json();if(!response.ok)throw Error(data.detail||"Erreur HTTP "+response.status);
  const items=Array.isArray(data.items)?data.items:[];
  results.innerHTML=items.map(x=>{const d=x.published_at?new Date(x.published_at):null,t=d&&!Number.isNaN(d.getTime())?d.toLocaleString("fr-FR",{timeZone:"UTC"})+" UTC":"Date absente",url=typeof x.url==="string"&&x.url.startsWith("https://")?x.url:"#";return '<article class="news-item card"><small>'+esc(t)+'</small><h3>'+esc(x.title)+'</h3><a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer nofollow">Publication originale</a></article>'}).join("")||'<p class="muted">Aucun titre reçu.</p>';
  if(data.errors?.length)results.innerHTML+='<div class="notice"><b>Flux en erreur</b><ul>'+data.errors.map(x=>'<li>'+esc(x.feed_url)+": "+esc(x.error)+'</li>').join("")+'</ul></div>';
  status.textContent=(data.feeds_ok||0)+"/"+(data.feeds_checked||0)+" flux accessibles · "+items.length+" titres · "+new Date(data.retrieved_at).toLocaleString("fr-FR")+" UTC. Vérifie chaque publication originale.";
 }catch(err){status.textContent="Connexion impossible : "+String(err)+". Le backend Python doit être déployé en HTTPS et autoriser l'origine de l'application.";}
 finally{button.disabled=false;button.textContent="Actualiser les titres";}
});
})();