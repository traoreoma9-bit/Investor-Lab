(() => {
"use strict";
const KEY="investorLab.v1";
const initial={cash:1000,positions:[],watchlist:[],journal:[],market:[],transactions:[]};
let state;
try{state={...initial,...JSON.parse(localStorage.getItem(KEY)||"{}")}}catch{state={...initial}}
const $=s=>document.querySelector(s);
const money=n=>new Intl.NumberFormat("fr-FR",{maximumFractionDigits:0}).format(Number(n)||0)+" FCFA";
const num=v=>Number(String(v).replace(",","."));
const save=()=>{localStorage.setItem(KEY,JSON.stringify(state));render()};
function safe(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function nav(){document.querySelectorAll("[data-page]").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll("[data-page]").forEach(x=>x.classList.toggle("active",x===b));document.querySelectorAll("main section").forEach(x=>x.hidden=x.id!==b.dataset.page)}))}
function render(){
const value=state.positions.reduce((a,p)=>a+p.qty*p.price,0);
$("#cash").textContent=money(state.cash);$("#portfolioValue").textContent=money(value);$("#invested").textContent=money(state.positions.reduce((a,p)=>a+p.qty*p.avg,0));
$("#positions").innerHTML=state.positions.length?state.positions.map((p,i)=>`<tr><td>${safe(p.symbol)}</td><td>${p.qty}</td><td>${money(p.avg)}</td><td>${money(p.price)}</td><td><button data-sell="${i}" class="small danger">Vendre</button></td></tr>`).join(""):'<tr><td colspan="5">Aucune position. Ajoute une position virtuelle ci-dessous.</td></tr>';
$("#marketRows").innerHTML=state.market.length?state.market.map(m=>`<tr><td>${safe(m.symbol)}</td><td>${safe(m.name)}</td><td>${money(m.price)}</td><td>${safe(m.date)}</td><td>${safe(m.source)}</td></tr>`).join(""):'<tr><td colspan="5">Aucune donnée saisie. Ne pas considérer les exemples comme des cours actuels.</td></tr>';
$("#journalRows").innerHTML=state.journal.slice().reverse().map(j=>`<li><b>${safe(j.date)}</b> — ${safe(j.text)}</li>`).join("")||"<li>Ton journal est vide.</li>";
$("#txRows").innerHTML=state.transactions.slice().reverse().map(t=>`<li>${safe(t.date)} — ${safe(t.type)} ${safe(t.symbol)} : ${money(t.amount)}</li>`).join("")||"<li>Aucune transaction virtuelle.</li>";
}
function log(text){state.journal.push({date:new Date().toLocaleString("fr-FR"),text});}
nav();render();
$("#buyForm").addEventListener("submit",e=>{e.preventDefault();const symbol=$("#buySymbol").value.trim().toUpperCase(),qty=num($("#buyQty").value),price=num($("#buyPrice").value),fee=num($("#buyFee").value||0),cost=qty*price+fee;if(!symbol||qty<=0||price<=0||fee<0)return alert("Vérifie les valeurs saisies.");if(cost>state.cash)return alert("Solde virtuel insuffisant.");let p=state.positions.find(x=>x.symbol===symbol);if(p){p.avg=(p.qty*p.avg+qty*price)/(p.qty+qty);p.qty+=qty;p.price=price}else state.positions.push({symbol,qty,avg:price,price});state.cash-=cost;state.transactions.push({date:new Date().toLocaleString("fr-FR"),type:"ACHAT VIRTUEL",symbol,amount:cost});log("Achat virtuel de "+qty+" "+symbol);save();e.target.reset()});
$("#positions").addEventListener("click",e=>{const i=e.target.dataset.sell;if(i===undefined)return;const p=state.positions[Number(i)];const q=Number(prompt("Quantité à vendre (maximum "+p.qty+")"));if(!Number.isFinite(q)||q<=0||q>p.qty)return alert("Quantité invalide.");const amount=q*p.price;p.qty-=q;state.cash+=amount;state.transactions.push({date:new Date().toLocaleString("fr-FR"),type:"VENTE VIRTUELLE",symbol:p.symbol,amount});log("Vente virtuelle de "+q+" "+p.symbol);if(p.qty===0)state.positions.splice(Number(i),1);save()});
$("#marketForm").addEventListener("submit",e=>{e.preventDefault();state.market.push({symbol:$("#mSymbol").value.trim().toUpperCase(),name:$("#mName").value.trim(),price:num($("#mPrice").value),date:$("#mDate").value,source:$("#mSource").value.trim()||"Non précisée"});log("Ajout d'une observation de marché pour "+$("#mSymbol").value);save();e.target.reset()});
$("#compoundForm").addEventListener("submit",e=>{e.preventDefault();const capital=num($("#cCapital").value),rate=num($("#cRate").value)/100,months=num($("#cMonths").value),monthly=num($("#cMonthly").value||0);if(capital<0||rate<=-1||months<1||months>1200)return alert("Valeurs invalides.");let total=capital;for(let i=0;i<months;i++)total=total*(1+rate)+monthly;$("#compoundResult").textContent=money(total);$("#compoundGain").textContent="Écart par rapport aux versements : "+money(total-capital-monthly*months)});
$("#couponForm").addEventListener("submit",e=>{e.preventDefault();const nominal=num($("#nominal").value),rate=num($("#couponRate").value),qty=num($("#couponQty").value);if(nominal<=0||rate<0||qty<=0)return alert("Valeurs invalides.");$("#couponResult").textContent=money(nominal*rate/100*qty)+" par an (estimation brute)"});
$("#journalForm").addEventListener("submit",e=>{e.preventDefault();const t=$("#journalText").value.trim();if(!t)return;log(t);save();e.target.reset()});
$("#exportBtn").addEventListener("click",()=>{const blob=new Blob([JSON.stringify(state,null,2)],{type:"application/json"}),a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="investor-lab-sauvegarde.json";a.click();URL.revokeObjectURL(a.href)});
$("#importFile").addEventListener("change",async e=>{const f=e.target.files[0];if(!f)return;try{const x=JSON.parse(await f.text());if(typeof x.cash!=="number"||!Array.isArray(x.positions)||!Array.isArray(x.market))throw Error();if(!confirm("Remplacer les données locales par cette sauvegarde ?"))return;state={...initial,...x};save();alert("Sauvegarde importée.")}catch{alert("Fichier invalide.")}e.target.value=""});
$("#resetBtn").addEventListener("click",()=>{if(confirm("Effacer toutes les données locales Investor Lab ? Cette action est irréversible.")){state={...initial};save()}});
if("serviceWorker" in navigator && location.protocol.startsWith("http"))window.addEventListener("load",()=>navigator.serviceWorker.register("./service-worker.js").catch(()=>{}));
})();