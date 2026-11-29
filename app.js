(() => {
"use strict";
const KEY="investorLab.v1";
const initial={cash:1000,positions:[],watchlist:[],journal:[],market:[],transactions:[],companies:[],userNews:[],theses:[],events:[],insights:[],knowledge:[],research:[],activeResearchId:null,decisionCriteria:[],decisionAlternatives:[],decisionResult:null};
let state;
try{state={...initial,...JSON.parse(localStorage.getItem(KEY)||"{}")}}catch{state={...initial}}
const $=s=>document.querySelector(s);
const money=n=>new Intl.NumberFormat("fr-FR",{maximumFractionDigits:0}).format(Number(n)||0)+" FCFA";
const num=v=>Number(String(v).replace(",","."));
const save=()=>{const persist=()=>localStorage.setItem(KEY,JSON.stringify(state));if(window.InvestorLabUTP?.run)window.InvestorLabUTP.run("data-store",persist,{reason:"state-save"});else persist();render();if(typeof renderIntelligenceHistory==="function")renderIntelligenceHistory();if(typeof renderResearch==="function")renderResearch();if(typeof renderDecision==="function")renderDecision();window.InvestorLabUTP?.emit("app.data.saved",{positions:state.positions.length,companies:state.companies.length,marketObservations:state.market.length})};
function safe(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function nav(){document.querySelectorAll("[data-page]").forEach(b=>b.addEventListener("click",()=>{const page=b.dataset.page;document.querySelectorAll("[data-page]").forEach(x=>x.classList.toggle("active",x.dataset.page===page));document.querySelectorAll("main section").forEach(x=>x.hidden=x.id!==page);document.querySelector(".more-nav")?.removeAttribute("open");window.InvestorLabUTP?.run("navigation",()=>({page}),{page});window.InvestorLabUTP?.emit("app.page.changed",{page});window.dispatchEvent(new CustomEvent("investorlab:page",{detail:{page}}));window.scrollTo({top:0,behavior:"smooth"});}))}
function observationQuality(item){
 const parsed=/^\d{4}-\d{2}-\d{2}$/.test(item.date||"")?new Date(item.date+"T00:00:00"):null;
 if(!parsed||Number.isNaN(parsed.getTime()))return {score:0,label:"Date invalide",age:null};
 const today=new Date();today.setHours(0,0,0,0);
 const age=Math.floor((today-parsed)/86400000);
 const source=String(item.source||"").trim(),hasSource=!!source,https=/^https:\/\//i.test(source);
 if(age<0)return {score:0,label:"Date future",age};
 const recency=age<=1?50:age<=7?40:age<=30?25:age<=90?10:0;
 const score=Math.min(100,recency+(https?25:hasSource?15:0)+(hasSource?25:0));
 const label=age<=7&&https?"Référence récente":age>90?"Ancienne":age<=30&&hasSource?"À vérifier":"Référence limitée";
 return {score,label,age};
}


function formatMarketValue(value){return new Intl.NumberFormat("fr-FR",{maximumFractionDigits:4}).format(Number(value)||0)}
function renderMarketLineChart(items,mode){
 const node=$("#marketPriceChart");if(!node)return;
 if(!items.length){node.innerHTML='<p class="muted">Aucune observation pour cet actif.</p>';return}
 const data=items.slice().sort((a,b)=>String(a.date).localeCompare(String(b.date)));
 const width=760,height=270,left=62,right=24,top=18,bottom=48;
 const values=data.map(x=>Number(x.price)).filter(Number.isFinite);
 if(!values.length){node.innerHTML='<p class="muted">Valeurs non exploitables.</p>';return}
 let min=Math.min(...values),max=Math.max(...values);
 if(min===max){const pad=Math.max(Math.abs(min)*.05,1);min-=pad;max+=pad}
 const x=i=>data.length===1?(left+width-right)/2:left+i*(width-left-right)/Math.max(1,data.length-1);
 const y=v=>top+(max-v)*(height-top-bottom)/(max-min);
 const ticks=Array.from({length:5},(_,i)=>max-(max-min)*i/4);
 const grid=ticks.map(v=>'<line x1="'+left+'" y1="'+y(v)+'" x2="'+(width-right)+'" y2="'+y(v)+'" class="chart-grid"/><text x="'+(left-9)+'" y="'+(y(v)+4)+'" text-anchor="end" class="chart-axis">'+formatMarketValue(v)+'</text>').join("");
 let marks="";
 if(mode==="bar"){
  const slot=(width-left-right)/Math.max(1,data.length),barW=Math.max(5,Math.min(34,slot*.58));
  marks=data.map((d,i)=>'<rect x="'+(x(i)-barW/2)+'" y="'+y(d.price)+'" width="'+barW+'" height="'+Math.max(1,height-bottom-y(d.price))+'" rx="3" class="chart-bar"><title>'+safe(d.date)+' · '+formatMarketValue(d.price)+'</title></rect>').join("");
 }else{
  const points=data.map((d,i)=>x(i)+","+y(d.price)).join(" ");
  marks='<polyline points="'+points+'" class="chart-line"/>'+data.map((d,i)=>'<circle cx="'+x(i)+'" cy="'+y(d.price)+'" r="4" class="chart-point"><title>'+safe(d.date)+' · '+formatMarketValue(d.price)+'</title></circle>').join("");
 }
 const labels=data.map((d,i)=>((i===0||i===data.length-1||data.length<=6)?'<text x="'+x(i)+'" y="'+(height-17)+'" text-anchor="middle" class="chart-axis">'+safe(d.date.slice(5))+'</text>':"")).join("");
 node.innerHTML='<svg viewBox="0 0 '+width+' '+height+'" role="img" aria-label="Historique des valeurs saisies">'+grid+marks+labels+'</svg>';
}
function renderCategoryBars(items){
 const node=$("#marketCategoryChart");if(!node)return;
 if(!items.length){node.innerHTML='<p class="muted">Aucune observation.</p>';return}
 const counts={};items.forEach(x=>{const k=x.category||"Action";counts[k]=(counts[k]||0)+1});
 const rows=Object.entries(counts).sort((a,b)=>b[1]-a[1]),max=Math.max(...rows.map(x=>x[1]),1);
 node.innerHTML='<div class="category-bars">'+rows.map(x=>'<div class="category-row"><span>'+safe(x[0])+'</span><div class="category-track"><i style="width:'+(x[1]/max*100)+'%"></i></div><b>'+x[1]+'</b></div>').join("")+'</div>';
}
function renderAllocation(nodeId,positions){
 const node=$(nodeId);if(!node)return;
 const total=positions.reduce((s,p)=>s+p.qty*p.price,0);
 if(!positions.length||total<=0){node.innerHTML='<p class="muted">Aucune position virtuelle valorisée.</p>';return}
 const palette=["#49d6c5","#78a9ff","#e5b85c","#d6a3ff","#ff8d8d","#91c98b","#e99dca","#9ab3c5"];
 let offset=0;
 const circles=positions.map((p,i)=>{
  const share=p.qty*p.price/total,circ=2*Math.PI*42,dash=share*circ,part='<circle cx="54" cy="54" r="42" fill="none" stroke="'+palette[i%palette.length]+'" stroke-width="15" stroke-dasharray="'+dash+' '+(circ-dash)+'" stroke-dashoffset="'+(-offset)+'" transform="rotate(-90 54 54)"/>';
  offset+=dash;return part;
 }).join("");
 const legend=positions.map((p,i)=>'<div class="allocation-item"><i style="background:'+palette[i%palette.length]+'"></i><span>'+safe(p.symbol)+'</span><b>'+((p.qty*p.price/total)*100).toFixed(1)+' %</b></div>').join("");
 node.innerHTML='<div class="allocation-layout"><svg viewBox="0 0 108 108" role="img" aria-label="Répartition du portefeuille">'+circles+'<text x="54" y="52" text-anchor="middle" class="donut-total">'+positions.length+'</text><text x="54" y="64" text-anchor="middle" class="donut-caption">actifs</text></svg><div class="allocation-legend">'+legend+'</div></div>';
}
function renderPortfolioRisk(){
 const node=$("#portfolioRiskChart");if(!node)return;
 const total=state.positions.reduce((s,p)=>s+p.qty*p.price,0);
 if(!state.positions.length||total<=0){node.innerHTML='<p class="muted">Ajoute des positions virtuelles valorisées.</p>';return}
 const rows=state.positions.map(p=>({symbol:p.symbol,weight:p.qty*p.price/total*100})).sort((a,b)=>b.weight-a.weight);
 const hhi=rows.reduce((s,p)=>s+(p.weight/100)**2,0)*10000;
 node.innerHTML='<p><b>Concentration HHI :</b> '+hhi.toFixed(0)+' / 10 000</p><p><b>Nombre effectif de positions :</b> '+(10000/hhi).toFixed(2)+'</p>'+rows.map(p=>'<div class="category-row"><span>'+safe(p.symbol)+'</span><div class="category-track"><i style="width:'+p.weight+'%"></i></div><b>'+p.weight.toFixed(1)+' %</b></div>').join("")+'<p class="muted">Indicateurs descriptifs de concentration, pas une mesure complète du risque.</p>';
}
function renderMarketCharts(){
 const items=Array.isArray(state.market)?state.market:[];
 const symbols=[...new Set(items.map(x=>String(x.symbol||"").trim()).filter(Boolean))].sort();
 const select=$("#marketChartSymbol"),type=$("#marketChartType");
 if(select){const current=select.value;select.innerHTML=symbols.map(s=>'<option value="'+safe(s)+'">'+safe(s)+'</option>').join("")||'<option value="">Aucun actif</option>';select.value=symbols.includes(current)?current:(symbols[0]||"")}
 const chosen=select?.value||symbols[0];
 renderMarketLineChart(items.filter(x=>x.symbol===chosen),type?.value||"line");
 const note=$("#marketChartNote"),series=items.filter(x=>x.symbol===chosen).sort((a,b)=>String(a.date).localeCompare(String(b.date)));
 if(note){
  if(series.length>1){const first=Number(series[0].price),last=Number(series[series.length-1].price),change=first?((last/first)-1)*100:null;note.textContent=series.length+" observations · "+series[0].date+" → "+series[series.length-1].date+" · variation entre la première et la dernière valeur saisie : "+(change===null?"—":(change>=0?"+":"")+change.toFixed(2)+" %")+". Ce n'est pas une performance officielle."}
  else note.textContent=series.length?"Une seule observation : la courbe ne permet pas de calculer une variation.":"Aucune série disponible.";
 }
 renderCategoryBars(items);
 const count=$("#marketCount"),assets=$("#marketAssets"),last=$("#marketLastDate"),summary=$("#dashboardMarketSummary");
 if(count)count.textContent=String(items.length);
 if(assets)assets.textContent=String(symbols.length);
 const latest=items.map(x=>x.date).filter(Boolean).sort().slice(-1)[0]||"—";
 if(last)last.textContent=latest;
 if(summary)summary.textContent=items.length?items.length+" observation(s) sur "+symbols.length+" actif(s). Dernière date saisie : "+latest+". Les cours automatiques BRVM ne sont pas connectés.":"Aucune observation enregistrée. Le terminal officiel BRVM est accessible dans l'onglet Marchés.";
 const changeNode=$("#marketChangeTable");
 if(changeNode){
  const changes=symbols.map(symbol=>{
   const rows=items.filter(x=>x.symbol===symbol).sort((a,b)=>String(a.date).localeCompare(String(b.date)));
   if(rows.length<2)return {symbol,category:rows[0]?.category||"—",from:"—",to:formatMarketValue(rows[0]?.price),change:null};
   const a=Number(rows[0].price),b=Number(rows[rows.length-1].price);
   return {symbol,category:rows[0].category||"Action",from:formatMarketValue(a),to:formatMarketValue(b),change:a?((b/a)-1)*100:null};
  });
  changeNode.innerHTML=changes.length?'<table><thead><tr><th>Actif</th><th>Catégorie</th><th>Première valeur</th><th>Dernière valeur</th><th>Variation saisie</th></tr></thead><tbody>'+changes.map(x=>'<tr><td>'+safe(x.symbol)+'</td><td>'+safe(x.category)+'</td><td>'+x.from+'</td><td>'+x.to+'</td><td>'+(x.change===null?"—":(x.change>=0?"+":"")+x.change.toFixed(2)+" %")+'</td></tr>').join("")+'</tbody></table>':'<p class="muted">Aucune observation.</p>';
 }
}

function render(){
const value=state.positions.reduce((a,p)=>a+p.qty*p.price,0);
$("#cash").textContent=money(state.cash);$("#portfolioValue").textContent=money(value);$("#invested").textContent=money(state.positions.reduce((a,p)=>a+p.qty*p.avg,0));
$("#positions").innerHTML=state.positions.length?state.positions.map((p,i)=>`<tr><td>${safe(p.symbol)}</td><td>${p.qty}</td><td>${money(p.avg)}</td><td>${money(p.price)}</td><td><button data-sell="${i}" class="small danger">Vendre</button></td></tr>`).join(""):'<tr><td colspan="5">Aucune position. Ajoute une position virtuelle ci-dessous.</td></tr>';
const qualityItems=state.market.map(observationQuality);
const averageQuality=qualityItems.length?Math.round(qualityItems.reduce((sum,q)=>sum+q.score,0)/qualityItems.length):null;
const staleCount=qualityItems.filter(q=>q.age!==null&&q.age>30).length;
const futureCount=qualityItems.filter(q=>q.label==="Date future").length;
const qSummary=$("#marketQualitySummary");
if(qSummary)qSummary.textContent=averageQuality===null?"Aucune observation enregistrée.":"Score moyen indicatif : "+averageQuality+"/100 · "+staleCount+" observation(s) de plus de 30 jours · "+futureCount+" date(s) future(s). Ce score ne vérifie pas l'authenticité des sources.";

$("#marketRows").innerHTML=state.market.length?state.market.slice().sort((a,b)=>String(b.date).localeCompare(String(a.date))).map(m=>{const q=observationQuality(m);return `<tr><td>${safe(m.symbol)}</td><td>${safe(m.name)}</td><td>${safe(m.category||"Action")}</td><td>${formatMarketValue(m.price)} ${safe(m.unit||"FCFA")}</td><td>${safe(m.date)}</td><td>${safe(m.source)}</td><td>${q.score}/100 · ${safe(q.label)}</td></tr>`}).join(""):'<tr><td colspan="7">Aucune donnée saisie. Ne pas considérer les exemples comme des cours actuels.</td></tr>';
renderMarketCharts();
renderAllocation("#portfolioAllocationChart",state.positions);
renderAllocation("#dashboardPortfolioChart",state.positions);
renderPortfolioRisk();
$("#journalRows").innerHTML=state.journal.slice().reverse().map(j=>`<li><b>${safe(j.date)}</b> — ${safe(j.text)}</li>`).join("")||"<li>Ton journal est vide.</li>";
$("#txRows").innerHTML=state.transactions.slice().reverse().map(t=>`<li>${safe(t.date)} — ${safe(t.type)} ${safe(t.symbol)} : ${money(t.amount)}</li>`).join("")||"<li>Aucune transaction virtuelle.</li>";

const pct=(a,b)=>b?((a/b)*100).toFixed(2)+" %":"—";
const ratio=(a,b)=>b?(a/b).toFixed(2):"—";
const metrics=c=>({margin:pct(c.profit,c.revenue),roe:pct(c.profit,c.equity),debt:ratio(c.debt,c.equity),eps:c.profit/c.shares,per:c.profit>0&&c.shares>0?(c.price/(c.profit/c.shares)).toFixed(2):"—",yield:pct(c.dividend,c.price)});
$("#companyRows").innerHTML=state.companies.length?state.companies.map(c=>{const m=metrics(c);return "<tr><td><b>"+safe(c.symbol)+"</b><br>"+safe(c.name)+"<br><small>"+safe(c.year)+"</small></td><td>"+money(c.revenue)+"</td><td>"+money(c.profit)+"</td><td>"+m.margin+"</td><td>"+m.roe+"</td><td>"+m.debt+"</td><td>"+m.per+"</td><td>"+m.yield+"</td><td>"+safe(c.source)+"</td></tr>"}).join(""):'<tr><td colspan="9">Aucune fiche entreprise enregistrée.</td></tr>';
const options=state.companies.map(c=>'<option value="'+safe(c.symbol)+'">'+safe(c.symbol)+' — '+safe(c.name)+'</option>').join("");
$("#compareA").innerHTML=options;$("#compareB").innerHTML=options;

$("#userNewsRows").innerHTML=state.userNews.slice().reverse().map(n=>"<li><b>"+safe(n.date)+" · "+safe(n.category)+"</b><br>"+safe(n.title)+"<br>"+safe(n.summary)+"<br><small>"+safe(n.source)+"</small></li>").join("")||"<li>Aucune information personnelle enregistrée.</li>";
const total=state.positions.reduce((a,p)=>a+p.qty*p.price,0);
const cost=state.positions.reduce((a,p)=>a+p.qty*p.avg,0);
const largest=state.positions.slice().sort((a,b)=>(b.qty*b.price)-(a.qty*a.price))[0];
$("#labValue").textContent=money(total);$("#labCost").textContent=money(cost);
$("#labPnL").textContent=money(total-cost);
$("#labConcentration").textContent=largest&&total>0?largest.symbol+" · "+((largest.qty*largest.price/total)*100).toFixed(1)+" %":"—";
$("#labRiskNote").textContent=state.positions.length?"La position dominante représente la part la plus importante de la valeur suivie. Une concentration élevée peut amplifier le risque spécifique.":"Ajoute des positions virtuelles pour activer les indicateurs.";
const weights=total>0?state.positions.map(p=>({symbol:p.symbol,value:p.qty*p.price,weight:p.qty*p.price/total})).sort((a,b)=>b.weight-a.weight):[];
const hhi=weights.reduce((sum,p)=>sum+p.weight*p.weight,0)*10000;
const effective=hhi>0?10000/hhi:0;
const topThree=weights.slice(0,3).reduce((sum,p)=>sum+p.weight,0)*100;
const band=hhi>=2500?"Très concentré":hhi>=1800?"Concentré":hhi>=1000?"Modérément concentré":"Concentration plus répartie";
$("#labHhi").textContent=weights.length?hhi.toFixed(0)+" / 10 000":"—";
$("#labEffective").textContent=weights.length?effective.toFixed(2):"—";
$("#labTopThree").textContent=weights.length?topThree.toFixed(1)+" %":"—";
$("#labBand").textContent=weights.length?band:"—";
$("#labWeights").innerHTML=weights.map(p=>"<tr><td>"+safe(p.symbol)+"</td><td>"+money(p.value)+"</td><td>"+(p.weight*100).toFixed(1)+" %</td></tr>").join("")||"<tr><td colspan=\"3\">Aucune position virtuelle.</td></tr>";

$("#thesisRows").innerHTML=state.theses.slice().reverse().map(t=>'<article class="thesis-item"><b>'+safe(t.symbol)+' · '+safe(t.horizon)+'</b><p><b>Hypothèse :</b> '+safe(t.claim)+'</p><p><b>Arguments :</b> '+safe(t.evidence)+'</p><p><b>Risques :</b> '+safe(t.risks)+'</p><p><b>Invalidation :</b> '+safe(t.invalidation)+'</p><small>'+safe(t.date)+'</small></article>').join("")||'<p class="muted">Aucune thèse enregistrée.</p>';
$("#eventRows").innerHTML=state.events.slice().sort((a,b)=>a.date.localeCompare(b.date)).map(v=>'<li><b>'+safe(v.date)+' · '+safe(v.type)+'</b><br>'+safe(v.entity)+' — '+safe(v.detail)+'<br><small>'+safe(v.source)+'</small></li>').join("")||'<li>Aucun événement enregistré.</li>';


}
function log(text){state.journal.push({date:new Date().toLocaleString("fr-FR"),text});}

function showRuleFindings(target,result){
 const node=$(target);if(!node)return;
 const rows=(result.findings||[]).map(item=>'<div class="rule-result '+safe(item.status)+'"><b>'+safe(item.rule_id||item.check||"Contrôle")+' · '+safe(item.status)+'</b><br>'+safe(item.message)+'</div>').join("");
 node.innerHTML='<p><b>État : '+safe(result.status)+'</b></p>'+rows+'<p class="muted">'+safe(result.disclaimer||"")+'</p>';
}
$("#observationRulesForm").addEventListener("submit",e=>{
 e.preventDefault();
 const date=$("#ruleDate").value,source=$("#ruleSource").value.trim();
 const parsed=/^\d{4}-\d{2}-\d{2}$/.test(date)?new Date(date+"T00:00:00"):null;
 const today=new Date();today.setHours(0,0,0,0);
 const future=parsed&&parsed>today,valid=parsed&&!Number.isNaN(parsed.getTime());
 const findings=[
  {rule_id:"IL-DATA-002",status:!valid||future?"blocked":"pass",message:!valid?"Date absente ou invalide.":future?"La date saisie est dans le futur.":"Date valide et non future."},
  {rule_id:"IL-DATA-001",status:source?"pass":"blocked",message:source?"Référence renseignée.":"Une source est obligatoire."},
  {rule_id:"IL-DATA-003",status:"review",message:source.toLowerCase().startsWith("https://")?"Lien HTTPS présent : vérifier l'identité du site et le document exact.":"Vérifier que la source est primaire et institutionnelle."}
 ];
 const blocked=findings.some(x=>x.status==="blocked");
 showRuleFindings("#ruleObservationResult",{status:blocked?"blocked":"review_required",findings,disclaimer:"Contrôle documentaire uniquement ; il ne certifie ni l'exactitude du prix ni la conformité juridique."});
});
$("#legalReviewForm").addEventListener("submit",e=>{
 e.preventDefault();
 const checks=[
  ["IL-LAW-001","Juridiction",!!$("#legalJurisdiction").value.trim(),"Précise le pays, l'union ou l'espace juridique."],
  ["IL-LAW-002","Publication",!!$("#legalPublication").value,"Renseigne la date de publication."],
  ["IL-LAW-002","Entrée en vigueur",!!$("#legalEffective").value,"Vérifie la date d'entrée en vigueur."],
  ["IL-LAW-002","Version actuelle",$("#legalVersion").checked,"Vérifie les modifications et abrogations."],
  ["IL-LAW-003","Champ d'application",$("#legalScope").checked,"Identifie les personnes, activités et opérations visées."],
  ["IL-DATA-001","Source officielle",$("#legalSource").value.trim().toLowerCase().startsWith("https://"),"Utilise le texte ou portail officiel."]
 ];
 showRuleFindings("#legalReviewResult",{status:"review_required",findings:checks.map(x=>({rule_id:x[0],check:x[1],status:x[2]?"pass":"review",message:x[2]?"Information renseignée.":x[3]})),disclaimer:"Cette grille organise une revue documentaire ; elle ne détermine pas la validité ou l'applicabilité du texte."});
});

const intelligenceDomains={
finance:{label:"Finance",focus:"capital, trésorerie, rentabilité, financement et risques",questions:["Quels revenus, coûts et flux de trésorerie sont vérifiables ?","Quelles hypothèses de financement et de liquidité sont nécessaires ?","Quel scénario défavorable reste supportable ?"],indicators:["revenu","marge","trésorerie","endettement","sensibilité"],risks:["données financières incomplètes","croissance surestimée","manque de liquidité"]},
psychology:{label:"Psychologie & comportement",focus:"besoins humains, motivation, biais cognitifs, confiance et expérience",questions:["Quels besoins réels des personnes sont concernés ?","Quels biais peuvent fausser la décision (ancrage, confirmation, excès de confiance) ?","Le dispositif respecte-t-il l'autonomie, le consentement et la dignité ?"],indicators:["compréhension","satisfaction","retours qualitatifs","taux d'abandon"],risks:["biais de confirmation","pression sociale","conception manipulatrice ou collecte excessive"]},
commerce:{label:"Commerce & stratégie",focus:"clients, proposition de valeur, concurrence, prix et distribution",questions:["Quel problème concret est résolu et pour quel segment ?","Comment la valeur est-elle délivrée et distribuée ?","Quelles preuves montrent une demande réelle ?"],indicators:["coût d'acquisition","rétention","conversion","marge brute"],risks:["demande surestimée","dépendance fournisseur","marge insuffisante"]},
technology:{label:"Technologie & ingénierie",focus:"architecture, faisabilité, performance, maintenabilité et sécurité",questions:["Le système peut-il être construit avec les ressources disponibles ?","Quelles dépendances et quels points de défaillance existent ?","Comment tester, maintenir et faire évoluer la solution ?"],indicators:["disponibilité","latence","taux d'erreur","coût d'exploitation","tests"],risks:["dette technique","dépendance fournisseur","faille de sécurité","obsolescence"]},
economics:{label:"Économie & politiques publiques",focus:"inflation, taux, emploi, productivité, monnaie et commerce extérieur",questions:["Quels facteurs macroéconomiques influencent le sujet ?","Quels effets indirects peuvent apparaître ?","Qui supporte les coûts et qui bénéficie des gains ?"],indicators:["inflation","taux d'intérêt","emploi","productivité","change"],risks:["choc macroéconomique","corrélation confondue avec causalité","effets distributifs ignorés"]},
law:{label:"Droit & conformité",focus:"juridiction, textes applicables, obligations, contrats et données",questions:["Quelle juridiction et quelles autorités sont compétentes ?","Quels textes précis, versions et articles doivent être consultés ?","Quelles autorisations et responsabilités peuvent exister ?"],indicators:["textes cités","dates d'effet","obligations identifiées","contrôles documentés"],risks:["texte obsolète","mauvaise juridiction","champ d'application mal compris"]},
geopolitics:{label:"Géopolitique",focus:"acteurs, institutions, dépendances, stabilité et chaînes d'approvisionnement",questions:["Quels acteurs et intérêts sont en présence ?","Quelles dépendances transfrontalières sont critiques ?","Quels scénarios politiques changeraient les hypothèses ?"],indicators:["concentration géographique","délais logistiques","exposition réglementaire"],risks:["rupture d'approvisionnement","instabilité institutionnelle","changement de politique commerciale"]},
environment:{label:"Environnement & durabilité",focus:"ressources, énergie, émissions, déchets et résilience",questions:["Quelles ressources le projet consomme-t-il ?","Quels impacts directs et indirects doivent être mesurés ?","Comment prévenir et réduire ces impacts ?"],indicators:["énergie","eau","émissions","déchets","durée de vie"],risks:["externalités ignorées","rareté des ressources","risques climatiques"]},
science:{label:"Sciences & recherche",focus:"hypothèses, protocoles, mesures, reproductibilité et incertitude",questions:["Quelle hypothèse peut être réfutée ?","Quelles mesures permettent de la tester ?","Quelles limites expérimentales doivent être publiées ?"],indicators:["qualité des mesures","reproductibilité","marge d'erreur","taille d'échantillon"],risks:["biais de mesure","causalité injustifiée","résultats non reproductibles"]},
security:{label:"Cybersécurité & données",focus:"confidentialité, intégrité, disponibilité, accès et sauvegardes",questions:["Quelles données sont réellement nécessaires ?","Qui peut accéder à quoi et pourquoi ?","Comment détecter, contenir et corriger un incident ?"],indicators:["droits d'accès","incidents","sauvegardes testées","vulnérabilités corrigées"],risks:["fuite de données","accès non autorisé","perte ou altération"]},
operations:{label:"Opérations & organisation",focus:"processus, compétences, capacités, qualité, délais et continuité",questions:["Quelles étapes sont nécessaires pour délivrer le résultat ?","Quelles ressources et compétences sont critiques ?","Quel plan de continuité existe en cas de panne ?"],indicators:["délais","taux de défaut","capacité","coût unitaire","charge de travail"],risks:["goulot d'étranglement","dépendance à une personne clé","qualité instable"]},

agriculture:{label:"Agriculture & agro-industrie",focus:"production, intrants, eau, stockage, transformation et débouchés",questions:["Quelles contraintes saisonnières, foncières et hydriques influencent la production ?","Comment réduire les pertes après récolte et sécuriser le stockage ?","Quels débouchés et circuits de distribution sont accessibles ?"],indicators:["rendement","coût des intrants","pertes post-récolte","accès à l'eau","prix producteur"],risks:["aléas climatiques","volatilité des intrants","pertes de stockage","dépendance à un débouché"]},
education:{label:"Éducation & formation",focus:"apprentissage, compétences, accessibilité, pédagogie et évaluation",questions:["Quelle compétence observable doit être acquise ?","Comment mesurer la progression réelle ?","Le dispositif est-il accessible aux publics visés ?"],indicators:["progression","achèvement","rétention des connaissances","accessibilité","coût par apprenant"],risks:["fracture numérique","évaluation biaisée","contenu inadapté au niveau"]},
energy:{label:"Énergie & ressources",focus:"production, réseau, stockage, accès, coût et continuité énergétique",questions:["Quelle est la demande énergétique réelle ?","Quelles sources et solutions de stockage sont disponibles ?","Quels coûts de cycle de vie et de maintenance faut-il comparer ?"],indicators:["kWh consommés","coût par kWh","disponibilité","pertes réseau","autonomie"],risks:["intermittence","dépendance aux combustibles","coût de maintenance","panne"]},
infrastructure:{label:"Infrastructures & villes",focus:"transport, eau, télécommunications, bâtiments et services essentiels",questions:["Quels besoins de capacité et d'accès sont documentés ?","Quelles interfaces entre réseaux et services doivent fonctionner ?","Quels coûts de maintenance et effets sur les populations sont prévus ?"],indicators:["capacité","disponibilité","temps de trajet","coût de maintenance","couverture"],risks:["dépassement de coûts","maintenance insuffisante","exclusion territoriale","impact environnemental"]}
};
function renderIntelligenceHistory(){
 const node=$("#intelligenceHistory");if(!node)return;
 const rows=Array.isArray(state.insights)?state.insights:[];
 node.innerHTML=rows.length?rows.map((x,i)=>'<div class="insight-history-item"><b>'+safe(x.topic)+'</b><small>'+safe(x.date)+' · '+safe(x.domains.map(k=>intelligenceDomains[k]?.label||k).join(", "))+'</small><button type="button" class="small" data-insight="'+i+'">Afficher</button></div>').join(""):'<p class="muted">Aucune analyse enregistrée sur cet appareil.</p>';
 node.querySelectorAll("[data-insight]").forEach(btn=>btn.addEventListener("click",()=>{const item=rows[Number(btn.dataset.insight)];if(item)renderIntelligenceResult(item)}));
}
function renderIntelligenceResult(item){
 const node=$("#intelligenceResult");if(!node)return;
 const sections=item.domains.map(key=>{const d=intelligenceDomains[key];if(!d)return "";return '<article class="insight-domain"><h4>'+safe(d.label)+'</h4><p class="muted">'+safe(d.focus)+'</p><b>Questions à examiner</b><ul>'+d.questions.map(q=>'<li>'+safe(q)+'</li>').join("")+'</ul><b>Indicateurs à rechercher</b><p>'+d.indicators.map(safe).join(" · ")+'</p><b>Risques à surveiller</b><ul>'+d.risks.map(q=>'<li>'+safe(q)+'</li>').join("")+'</ul></article>'}).join("");
 node.innerHTML='<p><b>'+safe(item.topic)+'</b></p>'+(item.context?'<p>'+safe(item.context)+'</p>':'')+sections+'<article class="insight-domain"><h4>Contrôles transversaux</h4><ul><li>Les hypothèses d’un domaine sont-elles compatibles avec celles des autres ?</li><li>Les coûts, bénéfices, risques et effets indirects sont-ils répartis entre les parties prenantes ?</li><li>Quelles données primaires, datées et vérifiables soutiennent chaque affirmation ?</li><li>Quelles observations conduiraient à modifier ou abandonner la conclusion ?</li></ul></article><p class="muted">Grille de réflexion locale : aucune donnée externe n’a été recherchée et aucune prédiction ou recommandation professionnelle n’est produite.</p>';
}
$("#intelligenceForm").addEventListener("submit",e=>{
 e.preventDefault();
 const topic=$("#intelligenceTopic").value.trim(),context=$("#intelligenceContext").value.trim();
 const domains=[...document.querySelectorAll('input[name="intelligenceDomain"]:checked')].map(x=>x.value);
 if(!topic||!domains.length){alert("Ajoute un sujet et sélectionne au moins une discipline.");return}
 const item={topic,context,domains,date:new Date().toLocaleDateString("fr-FR")};
 renderIntelligenceResult(item);
 if(!Array.isArray(state.insights))state.insights=[];
 state.insights.unshift(item);state.insights=state.insights.slice(0,20);save();
});

const knowledgeDomains=["finance","psychology","commerce","technology","economics","law","geopolitics","environment","science","security","operations","agriculture","education","energy","infrastructure"];
const knowledgeKindLabels={fact:"Fait sourcé",hypothesis:"Hypothèse",question:"Question",rule:"Règle à vérifier",definition:"Définition",observation:"Observation"};
function knowledgeMetadataScore(item){
 let score=0;
 if(item.source_name)score+=25;
 if(item.source_url)score+=25;
 if(item.source_date)score+=20;
 if(item.tags&&item.tags.length)score+=15;
 if(item.jurisdiction||item.domain!=="law")score+=15;
 return score;
}

function researchAssessment(dossier){
 const sources=Array.isArray(dossier.sources)?dossier.sources:[];
 const counts={supports:0,contradicts:0,context:0};
 let incomplete=0;const hosts=new Set();
 sources.forEach(s=>{if(counts[s.stance]!==undefined)counts[s.stance]++;try{const u=new URL(s.url);if(u.protocol==="https:")hosts.add(u.host);else incomplete++}catch{incomplete++}if(!s.title||!s.publication_date||!s.source_type)incomplete++});
 let status="Insuffisance d'éléments",note="Aucun élément favorable ou contradictoire n'a été déclaré.";
 if(counts.supports&&counts.contradicts){status="Éléments mixtes";note="Le dossier contient des éléments favorables et contradictoires. Examine leurs méthodes, dates et périmètres."}
 else if(counts.supports){status="Éléments favorables consignés";note="Des éléments favorables ont été consignés, sans démontrer la proposition."}
 else if(counts.contradicts){status="Éléments contradictoires consignés";note="Des éléments contradictoires ont été consignés, sans suffire à réfuter la proposition."}
 return {counts,status,note,incomplete,hosts:hosts.size};
}
function renderResearch(){
 const list=Array.isArray(state.research)?state.research:[];
 const count=$("#researchCount"),sourceCount=$("#researchSourceCount"),listTarget=$("#researchDossierList"),workspace=$("#researchWorkspace");
 if(!listTarget||!workspace)return;
 if(count)count.textContent=String(list.length);
 if(sourceCount)sourceCount.textContent=String(list.reduce((n,d)=>n+(d.sources||[]).length,0));
 if(!list.some(d=>d.id===state.activeResearchId))state.activeResearchId=list[0]?.id||null;
 listTarget.innerHTML=list.length?list.map(d=>'<article class="knowledge-entry"><div class="knowledge-entry-head"><b>'+safe(d.title)+'</b><span class="knowledge-pill">'+safe(d.domain)+'</span></div><p class="muted">'+safe(d.created_at)+' · '+(d.sources||[]).length+' source(s)</p><p>'+safe(d.question)+'</p><div class="actions"><button type="button" class="small" data-research-open="'+safe(d.id)+'">Ouvrir</button><button type="button" class="small danger" data-research-delete="'+safe(d.id)+'">Supprimer</button></div></article>').join(""):'<p class="muted">Aucun dossier pour le moment.</p>';
 listTarget.querySelectorAll("[data-research-open]").forEach(b=>b.addEventListener("click",()=>{state.activeResearchId=b.dataset.researchOpen;renderResearch()}));
 listTarget.querySelectorAll("[data-research-delete]").forEach(b=>b.addEventListener("click",()=>{if(!confirm("Supprimer ce dossier de recherche local ?"))return;state.research=state.research.filter(d=>d.id!==b.dataset.researchDelete);if(state.activeResearchId===b.dataset.researchDelete)state.activeResearchId=null;save()}));
 const d=list.find(x=>x.id===state.activeResearchId);
 if(!d){workspace.innerHTML='<p class="muted">Crée ou sélectionne un dossier pour commencer.</p>';return}
 const assessment=researchAssessment(d);
 const sources=(d.sources||[]).map((s,i)=>'<article class="knowledge-entry"><div class="knowledge-entry-head"><b>'+safe(s.title)+'</b><span class="knowledge-pill">'+(s.stance==="supports"?"Favorable":s.stance==="contradicts"?"Contradictoire":"Contexte")+'</span></div><p class="muted">'+safe(s.source_type)+' · '+safe(s.publication_date)+' · '+safe(s.url)+'</p>'+(s.excerpt?'<p>'+safe(s.excerpt)+'</p>':"")+'<button type="button" class="small danger" data-research-source-delete="'+i+'">Retirer cette source</button></article>').join("");
 workspace.innerHTML='<h4>'+safe(d.title)+'</h4><p class="muted">'+safe(d.domain)+' · créé le '+safe(d.created_at)+'</p><p><b>Question :</b> '+safe(d.question)+'</p>'+(d.hypothesis?'<p><b>Hypothèse initiale :</b> '+safe(d.hypothesis)+'</p>':"")+'<div class="research-assessment"><b>'+safe(assessment.status)+'</b><p>'+safe(assessment.note)+'</p><p class="muted">Favorables : '+assessment.counts.supports+' · Contradictoires : '+assessment.counts.contradicts+' · Contexte : '+assessment.counts.context+' · Hôtes HTTPS distincts : '+assessment.hosts+' · Métadonnées à compléter : '+assessment.incomplete+'</p></div><h4>Ajouter une source</h4><form id="researchSourceForm"><label>Titre de la source<input id="researchSourceTitle" maxlength="180" required></label><label>Type<select id="researchSourceType"><option value="official">Institutionnel / officiel</option><option value="academic">Académique</option><option value="media">Média</option><option value="other">Autre</option></select></label><label>Rôle dans le dossier<select id="researchSourceStance"><option value="supports">Soutient la proposition</option><option value="contradicts">La contredit / la nuance</option><option value="context">Apporte du contexte</option></select></label><label>Date de publication<input id="researchSourceDate" type="date" required></label><label style="grid-column:1/-1">URL HTTPS<input id="researchSourceUrl" type="url" maxlength="1000" required placeholder="https://…"></label><label style="grid-column:1/-1">Extrait ou note (facultatif)<textarea id="researchSourceExcerpt" maxlength="2000" placeholder="Résume avec tes mots le passage pertinent."></textarea></label><button class="primary">Ajouter à ce dossier</button></form><h4>Sources consignées ('+(d.sources||[]).length+')</h4>'+(sources||'<p class="muted">Aucune source pour le moment.</p>')+'<p class="muted">Cette synthèse compte les positions que tu as attribuées. Elle n’évalue pas l’autorité, la méthode, l’exactitude ou l’indépendance des sources.</p>';
 workspace.querySelectorAll("[data-research-source-delete]").forEach(b=>b.addEventListener("click",()=>{d.sources.splice(Number(b.dataset.researchSourceDelete),1);save()}));
 $("#researchSourceForm")?.addEventListener("submit",e=>{
  e.preventDefault();
  const item={title:$("#researchSourceTitle").value.trim(),source_type:$("#researchSourceType").value,stance:$("#researchSourceStance").value,publication_date:$("#researchSourceDate").value,url:$("#researchSourceUrl").value.trim(),excerpt:$("#researchSourceExcerpt").value.trim()};
  try{const u=new URL(item.url);if(u.protocol!=="https:")throw Error()}catch{return alert("La source doit utiliser une URL HTTPS valide.")}
  const day=new Date(item.publication_date+"T00:00:00");if(Number.isNaN(day.getTime())||day.toISOString().slice(0,10)!==item.publication_date||item.publication_date>new Date().toISOString().slice(0,10))return alert("Date de publication invalide ou future.");
  if(!Array.isArray(d.sources))d.sources=[];if(d.sources.length>=200)return alert("Limite de 200 sources par dossier.");
  d.sources.push(item);log("Source ajoutée au dossier : "+d.title);save();
 });
}
function renderKnowledge(){
 const list=Array.isArray(state.knowledge)?state.knowledge:[];
 const count=$("#knowledgeCount");if(count)count.textContent=String(list.length);
 const query=($("#knowledgeQuery")?.value||"").trim().toLocaleLowerCase("fr");
 const domain=$("#knowledgeFilterDomain")?.value||"",kind=$("#knowledgeFilterKind")?.value||"";
 const rows=list.filter(x=>(!domain||x.domain===domain)&&(!kind||x.kind===kind)&&(!query||[x.title,x.content,x.source_name,(x.tags||[]).join(" ")].join(" ").toLocaleLowerCase("fr").includes(query))).sort((a,b)=>(b.source_date||b.created_at||"").localeCompare(a.source_date||a.created_at||""));
 const target=$("#knowledgeResults");if(!target)return;
 target.innerHTML=rows.length?rows.map(x=>{
  const score=knowledgeMetadataScore(x),source=x.source_url?'<a href="'+safe(x.source_url)+'" target="_blank" rel="noopener noreferrer">Ouvrir la source</a>':'<span class="muted">Aucune source externe déclarée</span>';
  return '<article class="knowledge-entry"><div class="knowledge-entry-head"><b>'+safe(x.title)+'</b><span class="knowledge-pill">'+safe(knowledgeKindLabels[x.kind]||x.kind)+'</span></div><p class="muted">'+safe(x.domain)+' · ajouté le '+safe(x.created_at||"date inconnue")+'</p><p>'+safe(x.content)+'</p><p class="muted">Source : '+safe(x.source_name||"non renseignée")+' · Date source : '+safe(x.source_date||"non renseignée")+(x.jurisdiction?' · Juridiction : '+safe(x.jurisdiction):"")+'</p><p class="knowledge-tags">'+(x.tags||[]).map(t=>'<span>#'+safe(t)+'</span>').join(" ")+'</p><p class="muted">Complétude des métadonnées : '+score+'/100 — ne vérifie pas la véracité.</p><div class="actions">'+source+' <button type="button" class="small" data-knowledge-relations="'+safe(x.id)+'">Relations</button><button type="button" class="small danger" data-knowledge-delete="'+safe(x.id)+'">Supprimer</button></div></article>';
 }).join(""):'<p class="muted">Aucun résultat. Essaie une autre recherche ou ajoute une connaissance.</p>';
 target.querySelectorAll("[data-knowledge-relations]").forEach(btn=>btn.addEventListener("click",()=>renderKnowledgeRelations(btn.dataset.knowledgeRelations)));
 target.querySelectorAll("[data-knowledge-delete]").forEach(btn=>btn.addEventListener("click",()=>{if(!confirm("Supprimer cette entrée de la base locale ?"))return;state.knowledge=state.knowledge.filter(x=>x.id!==btn.dataset.knowledgeDelete);save();renderKnowledge()}));
 renderKnowledgeGraph();
}

function renderKnowledgeGraph(){
 const target=$("#knowledgeGraph");if(!target)return;
 const summary=$("#knowledgeGraphSummary"),detail=$("#knowledgeGraphDetail");
 const nodes=(state.knowledge||[]).slice(0,24);
 if(!nodes.length){target.innerHTML='<p class="muted">Ajoute des connaissances pour construire le graphe.</p>';if(summary)summary.textContent="0 entrée · 0 relation";if(detail)detail.textContent="Aucune entrée à afficher.";return}
 const width=760,height=440,cx=width/2,cy=height/2,rx=nodes.length>1?Math.min(300,130+nodes.length*5):0,ry=nodes.length>1?Math.min(165,80+nodes.length*3):0;
 const positioned=nodes.map((item,index)=>{const angle=-Math.PI/2+(2*Math.PI*index/nodes.length);return {...item,x:cx+rx*Math.cos(angle),y:cy+ry*Math.sin(angle)}});
 const byId=new Map(positioned.map(x=>[x.id,x]));
 const edges=[];
 for(let i=0;i<positioned.length;i++)for(let j=i+1;j<positioned.length;j++){
  const left=positioned[i],right=positioned[j],shared=(left.tags||[]).filter(t=>(right.tags||[]).includes(t)),same=left.domain===right.domain;
  if(shared.length||same)edges.push({left,right,weight:shared.length*2+(same?1:0)});
 }
 edges.sort((a,b)=>b.weight-a.weight);
 const kept=edges.slice(0,48);
 const lines=kept.map(e=>'<line x1="'+e.left.x.toFixed(1)+'" y1="'+e.left.y.toFixed(1)+'" x2="'+e.right.x.toFixed(1)+'" y2="'+e.right.y.toFixed(1)+'" stroke="currentColor" stroke-opacity="'+Math.min(.62,.18+e.weight*.08).toFixed(2)+'" stroke-width="'+Math.min(4,1+e.weight*.35).toFixed(1)+'"><title>'+safe(e.left.title)+' ↔ '+safe(e.right.title)+' · force du lien '+e.weight+'</title></line>').join("");
 const circles=positioned.map((n,index)=>'<g class="knowledge-node" data-knowledge-node="'+safe(n.id)+'" tabindex="0" role="button" aria-label="Ouvrir '+safe(n.title)+'"><circle cx="'+n.x.toFixed(1)+'" cy="'+n.y.toFixed(1)+'" r="12" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="2"/><text x="'+n.x.toFixed(1)+'" y="'+(n.y+29).toFixed(1)+'" text-anchor="middle">'+safe(n.title.length>20?n.title.slice(0,18)+"…":n.title)+'</text></g>').join("");
 target.innerHTML='<svg viewBox="0 0 '+width+' '+height+'" role="img" aria-label="Réseau de '+positioned.length+' connaissances et '+kept.length+' liens">'+lines+circles+'</svg>';
 if(summary)summary.textContent=positioned.length+" entrées représentées · "+kept.length+" liens thématiques"+(nodes.length>positioned.length?" · affichage limité aux 24 plus récentes":"")+(edges.length>kept.length?" · liens limités":"");
 const selectNode=id=>{const item=byId.get(id);if(!item||!detail)return;detail.innerHTML='<div class="knowledge-entry"><b>'+safe(item.title)+'</b><p class="muted">'+safe(item.domain)+' · '+safe(knowledgeKindLabels[item.kind]||item.kind)+'</p><p>'+safe(item.content)+'</p><p class="muted">Étiquettes : '+(item.tags||[]).map(safe).join(", ")+'</p><button type="button" class="small" data-graph-relations="'+safe(item.id)+'">Afficher les relations détaillées</button></div>';detail.querySelector("[data-graph-relations]")?.addEventListener("click",()=>renderKnowledgeRelations(item.id));target.querySelectorAll(".knowledge-node").forEach(g=>g.classList.toggle("selected",g.dataset.knowledgeNode===id))};
 target.querySelectorAll("[data-knowledge-node]").forEach(g=>{g.addEventListener("click",()=>selectNode(g.dataset.knowledgeNode));g.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();selectNode(g.dataset.knowledgeNode)}})});
}
function renderKnowledgeRelations(id){
 const target=$("#knowledgeRelations");if(!target)return;
 const current=(state.knowledge||[]).find(x=>x.id===id);if(!current){target.textContent="Entrée introuvable.";return}
 const ranked=(state.knowledge||[]).filter(x=>x.id!==id).map(x=>{const shared=(current.tags||[]).filter(t=>(x.tags||[]).includes(t));const same=x.domain===current.domain;return {item:x,shared,same,score:shared.length*2+(same?1:0)}}).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).slice(0,8);
 target.innerHTML=ranked.length?'<p>Relations proposées pour <b>'+safe(current.title)+'</b> :</p>'+ranked.map(x=>'<article class="knowledge-entry"><b>'+safe(x.item.title)+'</b><p class="muted">'+safe(x.item.domain)+' · '+safe(knowledgeKindLabels[x.item.kind]||x.item.kind)+'</p><p class="muted">'+(x.same?'Même domaine. ':"")+(x.shared.length?'Étiquettes communes : '+x.shared.map(safe).join(", "):"")+'</p></article>').join(""):'<p class="muted">Aucun rapprochement thématique trouvé. Ajoute des étiquettes communes pour relier les concepts.</p>';
}
$("#knowledgeForm").addEventListener("submit",e=>{
 e.preventDefault();
 const item={kind:$("#knowledgeKind").value,domain:$("#knowledgeDomain").value,title:$("#knowledgeTitle").value.trim(),content:$("#knowledgeContent").value.trim(),source_name:$("#knowledgeSourceName").value.trim(),source_url:$("#knowledgeSourceUrl").value.trim(),source_date:$("#knowledgeSourceDate").value,jurisdiction:$("#knowledgeJurisdiction").value.trim(),tags:[...new Set($("#knowledgeTags").value.split(/[,;]/).map(x=>x.trim().toLocaleLowerCase("fr")).filter(Boolean))],created_at:new Date().toISOString().slice(0,10),id:"k-"+Date.now()+"-"+Math.random().toString(36).slice(2,8)};
 const message=$("#knowledgeFormMessage");
 if(!knowledgeDomains.includes(item.domain)||!knowledgeKindLabels[item.kind]||!item.title||!item.content)return alert("Vérifie le type, le domaine, le titre et le contenu.");
 if(item.tags.length>20||item.tags.some(x=>x.length>32))return alert("Limite : 20 étiquettes de 32 caractères maximum.");
 if(item.source_url){try{const u=new URL(item.source_url);if(u.protocol!=="https:")throw Error()}catch{return alert("L'URL de source doit être valide et utiliser HTTPS.")}}
 if(item.source_date){const d=new Date(item.source_date+"T00:00:00");if(Number.isNaN(d.getTime())||d.toISOString().slice(0,10)!==item.source_date||item.source_date>new Date().toISOString().slice(0,10))return alert("La date de source est invalide ou future.")}
 if(item.kind==="fact"&&(!item.source_name||!item.source_url||!item.source_date))return alert("Un fait doit avoir un nom de source, une URL HTTPS et une date. Sans ces éléments, classe-le comme hypothèse ou observation.");
 if(item.kind==="rule"&&(!item.jurisdiction||!item.source_name||!item.source_url||!item.source_date))return alert("Une règle doit préciser sa juridiction, sa source officielle, son URL HTTPS et sa date.");
 if(!Array.isArray(state.knowledge))state.knowledge=[];
 state.knowledge.unshift(item);state.knowledge=state.knowledge.slice(0,500);
 log("Connaissance ajoutée : "+item.title);save();renderKnowledge();renderKnowledgeRelations(item.id);e.target.reset();
 if(message)message.textContent="Entrée enregistrée localement. La complétude des métadonnées ne certifie pas son exactitude.";
});

$("#researchDossierForm")?.addEventListener("submit",e=>{
 e.preventDefault();
 const dossier={id:"r-"+Date.now()+"-"+Math.random().toString(36).slice(2,8),title:$("#researchTitle").value.trim(),domain:$("#researchDomain").value,question:$("#researchQuestion").value.trim(),hypothesis:$("#researchHypothesis").value.trim(),created_at:new Date().toISOString().slice(0,10),sources:[]};
 if(!dossier.title||!dossier.question)return alert("Le titre et la question sont obligatoires.");
 if(!Array.isArray(state.research))state.research=[];
 if(state.research.length>=100)return alert("Limite de 100 dossiers de recherche locaux.");
 state.research.unshift(dossier);state.activeResearchId=dossier.id;log("Dossier de recherche créé : "+dossier.title);save();e.target.reset();
});

function renderDecision(){
 const criteria=Array.isArray(state.decisionCriteria)?state.decisionCriteria:[];
 const alternatives=Array.isArray(state.decisionAlternatives)?state.decisionAlternatives:[];
 const countC=$("#decisionCriteriaCount"),countA=$("#decisionAlternativesCount");
 if(countC)countC.textContent=String(criteria.length);
 if(countA)countA.textContent=String(alternatives.length);
 const criterionRows=$("#decisionCriterionRows"),valueFields=$("#decisionValueFields"),alternativeRows=$("#decisionAlternativeRows");
 if(!criterionRows||!valueFields||!alternativeRows)return;
 criterionRows.innerHTML=criteria.length?criteria.map(c=>'<article class="knowledge-entry"><b>'+safe(c.label)+'</b> · poids '+c.weight+' · '+(c.direction==="higher"?"plus élevé préféré":"plus faible préféré")+' <button type="button" class="small danger" data-decision-criterion-delete="'+safe(c.id)+'">Retirer</button></article>').join(""):'<p class="muted">Aucun critère défini.</p>';
 valueFields.innerHTML=criteria.length?criteria.map(c=>'<label>'+safe(c.label)+'<input type="number" step="any" id="decision-value-'+safe(c.id)+'" placeholder="Valeur numérique"></label>').join(""):'<p class="muted">Ajoute d’abord des critères.</p>';
 alternativeRows.innerHTML=alternatives.length?alternatives.map(x=>'<article class="knowledge-entry"><b>'+safe(x.label)+'</b><p class="muted">'+criteria.map(c=>safe(c.label)+': '+(x.values[c.id]===null||x.values[c.id]===undefined?"non renseigné":safe(x.values[c.id]))).join(" · ")+'</p><button type="button" class="small danger" data-decision-alternative-delete="'+safe(x.id)+'">Retirer</button></article>').join(""):'<p class="muted">Aucun scénario enregistré.</p>';
 criterionRows.querySelectorAll("[data-decision-criterion-delete]").forEach(b=>b.addEventListener("click",()=>{const id=b.dataset.decisionCriterionDelete;state.decisionCriteria=criteria.filter(c=>c.id!==id);state.decisionAlternatives=alternatives.map(x=>({...x,values:Object.fromEntries(Object.entries(x.values||{}).filter(([k])=>k!==id))}));state.decisionResult=null;save()}));
 alternativeRows.querySelectorAll("[data-decision-alternative-delete]").forEach(b=>b.addEventListener("click",()=>{state.decisionAlternatives=alternatives.filter(x=>x.id!==b.dataset.decisionAlternativeDelete);state.decisionResult=null;save()}));
 const target=$("#decisionResult");
 if(target&&state.decisionResult){
  const result=state.decisionResult;
  target.innerHTML='<p><b>Résultat calculé localement</b></p>'+result.map((r,i)=>'<article class="rule-result '+(r.status==="scorable"?"pass":"review")+'"><b>'+(r.rank?"#"+r.rank+" · ":"")+safe(r.label)+'</b><p>Score : '+(r.score===null?"Non classé":r.score.toFixed(2)+"/100")+' · Couverture : '+Math.round(r.coverage*100)+' %</p>'+(r.missing.length?'<p class="muted">Données manquantes : '+r.missing.map(safe).join(", ")+'</p>':"")+'</article>').join("")+'<p class="muted">Score relatif, dépendant des critères, des poids et des options fournies. Ce n’est ni une probabilité ni une recommandation.</p>';
 }
}
$("#decisionCriterionForm")?.addEventListener("submit",e=>{
 e.preventDefault();
 const label=$("#decisionCriterionLabel").value.trim(),weight=num($("#decisionCriterionWeight").value),direction=$("#decisionCriterionDirection").value;
 if(!label||!Number.isFinite(weight)||weight<=0)return alert("Saisis un nom et un poids strictement positif.");
 if(state.decisionCriteria.length>=12)return alert("Limite de 12 critères.");
 state.decisionCriteria.push({id:"dc-"+Date.now()+"-"+Math.random().toString(36).slice(2,7),label,weight,direction});
 state.decisionResult=null;log("Critère Decision Core ajouté : "+label);save();e.target.reset();$("#decisionCriterionWeight").value="1";
});
$("#decisionAlternativeForm")?.addEventListener("submit",e=>{
 e.preventDefault();
 const label=$("#decisionAlternativeLabel").value.trim();
 if(!label)return alert("Donne un nom au scénario.");
 if(!state.decisionCriteria.length)return alert("Ajoute au moins un critère.");
 if(state.decisionAlternatives.length>=10)return alert("Limite de 10 scénarios.");
 const values={};
 for(const c of state.decisionCriteria){const raw=$("#decision-value-"+c.id)?.value.trim()??"";if(raw===""){values[c.id]=null;continue}const value=num(raw);if(!Number.isFinite(value))return alert("Une valeur de critère est invalide.");values[c.id]=value}
 state.decisionAlternatives.push({id:"da-"+Date.now()+"-"+Math.random().toString(36).slice(2,7),label,values});
 state.decisionResult=null;log("Scénario ajouté : "+label);save();e.target.reset();
});
$("#decisionEvaluateBtn")?.addEventListener("click",()=>{
 const criteria=state.decisionCriteria,alternatives=state.decisionAlternatives;
 if(!criteria.length||alternatives.length<2)return alert("Il faut au moins un critère et deux scénarios.");
 const total=criteria.reduce((sum,c)=>sum+c.weight,0);
 const ranges={};
 for(const c of criteria){const vals=alternatives.map(a=>a.values[c.id]).filter(v=>Number.isFinite(v));ranges[c.id]=vals.length?{min:Math.min(...vals),max:Math.max(...vals)}:null}
 const results=alternatives.map(a=>{
  let weighted=0,observed=0;const missing=[];
  for(const c of criteria){const v=a.values[c.id],range=ranges[c.id];if(!Number.isFinite(v)||!range){missing.push(c.label);continue}
   let score=range.max===range.min?100:(v-range.min)/(range.max-range.min)*100;if(c.direction==="lower")score=100-score;
   weighted+=score*c.weight/total;observed+=c.weight;
  }
  const coverage=observed/total,eligible=coverage>=.6;
  return {id:a.id,label:a.label,score:eligible&&coverage>0?weighted/coverage:null,coverage,missing,status:eligible?"scorable":"insufficient_data",rank:null};
 });
 const ranked=results.filter(r=>r.score!==null).sort((a,b)=>b.score-a.score||a.label.localeCompare(b.label));
 ranked.forEach((r,i)=>r.rank=i+1);state.decisionResult=results;log("Comparaison Decision Core calculée");save();
});

$("#knowledgeGraphRefresh")?.addEventListener("click",renderKnowledgeGraph);
$("#knowledgeSearchForm").addEventListener("submit",e=>{e.preventDefault();renderKnowledge()});
$("#knowledgeQuery").addEventListener("input",renderKnowledge);
$("#knowledgeFilterDomain").addEventListener("change",renderKnowledge);
$("#knowledgeFilterKind").addEventListener("change",renderKnowledge);
nav();render();
renderKnowledge();
renderIntelligenceHistory();
renderResearch();
renderDecision();


$("#businessSimulationForm")?.addEventListener("submit",e=>{
 e.preventDefault();
 const p={initial_revenue:num($("#simRevenue").value),operating_margin_pct:num($("#simMargin").value),annual_growth_pct:num($("#simGrowth").value),tax_rate_pct:num($("#simTax").value),capex_pct_revenue:num($("#simCapex").value),initial_debt:num($("#simDebt").value),interest_rate_pct:num($("#simInterest").value),years:Number($("#simYears").value)};
 if(Object.values(p).some(v=>!Number.isFinite(v))||p.initial_revenue<0||p.operating_margin_pct< -100||p.operating_margin_pct>100||p.annual_growth_pct< -100||p.annual_growth_pct>300||p.tax_rate_pct<0||p.tax_rate_pct>100||p.capex_pct_revenue<0||p.capex_pct_revenue>200||p.initial_debt<0||p.interest_rate_pct<0||p.interest_rate_pct>100||p.years<1||p.years>10)return alert("Vérifie les paramètres de la simulation.");
 let revenue=p.initial_revenue;let cumulative=0;
 const rows=[];
 for(let year=1;year<=p.years;year++){
  revenue*=1+p.annual_growth_pct/100;
  const op=revenue*p.operating_margin_pct/100,interest=p.initial_debt*p.interest_rate_pct/100,tax=Math.max(0,op-interest)*p.tax_rate_pct/100,net=op-interest-tax,investment=revenue*p.capex_pct_revenue/100,after=net-investment;
  cumulative+=after;
  rows.push({year,revenue,op,interest,tax,net,investment,after,cumulative});
 }
 const fmt=v=>money(v);
 $("#simulationResults").innerHTML='<table><thead><tr><th>Année</th><th>CA</th><th>Résultat opérationnel</th><th>Intérêts</th><th>Impôt</th><th>Résultat net</th><th>Investissement</th><th>Après investissement*</th></tr></thead><tbody>'+rows.map(r=>'<tr><td>'+r.year+'</td><td>'+fmt(r.revenue)+'</td><td>'+fmt(r.op)+'</td><td>'+fmt(r.interest)+'</td><td>'+fmt(r.tax)+'</td><td>'+fmt(r.net)+'</td><td>'+fmt(r.investment)+'</td><td>'+fmt(r.after)+'</td></tr>').join("")+'</tbody></table><p><b>Cumul indicatif sur la période :</b> '+fmt(cumulative)+'</p><p class="muted">* Indicateur simplifié = résultat net moins investissements. Dette maintenue constante. Les montants sont issus des seules hypothèses saisies.</p>';
 if(window.InvestorLabUTP){window.InvestorLabUTP.log("info","simulation-core","Scénario d’entreprise calculé",{years:p.years});window.InvestorLabUTP.emit("simulation.completed",{years:p.years,assumptions:p});}
});

$("#marketSimulationForm")?.addEventListener("submit",e=>{
 e.preventDefault();
 const p={initial_price:num($("#msPrice").value),base_demand:num($("#msDemand").value),base_supply:num($("#msSupply").value),demand_elasticity:num($("#msDemandElasticity").value),supply_elasticity:num($("#msSupplyElasticity").value),demand_shock_pct:num($("#msDemandShock").value),supply_shock_pct:num($("#msSupplyShock").value),adjustment_speed:num($("#msSpeed").value),periods:Number($("#msPeriods").value)};
 if(Object.values(p).some(v=>!Number.isFinite(v))||p.initial_price<=0||p.base_demand<=0||p.base_supply<=0||p.demand_elasticity<0||p.demand_elasticity>5||p.supply_elasticity<0||p.supply_elasticity>5||p.demand_shock_pct< -90||p.demand_shock_pct>300||p.supply_shock_pct< -90||p.supply_shock_pct>300||p.adjustment_speed<0.01||p.adjustment_speed>1||p.periods<1||p.periods>24)return alert("Vérifie les paramètres du marché simulé.");
 let price=p.initial_price;const rows=[];
 for(let period=1;period<=p.periods;period++){
  const ratio=price/p.initial_price,demand=p.base_demand*(1+p.demand_shock_pct/100)*Math.pow(ratio,-p.demand_elasticity),supply=p.base_supply*(1+p.supply_shock_pct/100)*Math.pow(ratio,p.supply_elasticity),traded=Math.min(demand,supply),shortage=Math.max(0,demand-supply),surplus=Math.max(0,supply-demand),imbalance=(demand-supply)/Math.max(demand,supply);
  rows.push({period,price,demand,supply,traded,shortage,surplus,imbalance});
  price=Math.min(1e12,Math.max(0.01,price*Math.max(0.01,1+p.adjustment_speed*imbalance)));
 }
 const fmt=v=>new Intl.NumberFormat("fr-FR",{maximumFractionDigits:2}).format(v);
 $("#marketSimulationResults").innerHTML='<table><thead><tr><th>Période</th><th>Prix</th><th>Demande</th><th>Offre</th><th>Échanges</th><th>Pénurie</th><th>Excédent</th></tr></thead><tbody>'+rows.map(r=>'<tr><td>'+r.period+'</td><td>'+fmt(r.price)+'</td><td>'+fmt(r.demand)+'</td><td>'+fmt(r.supply)+'</td><td>'+fmt(r.traded)+'</td><td>'+fmt(r.shortage)+'</td><td>'+fmt(r.surplus)+'</td></tr>').join("")+'</tbody></table><p><b>Prix calculé pour la période suivante :</b> '+fmt(price)+'</p><p class="muted">Résultat issu uniquement des paramètres saisis. Quantités abstraites ; aucune donnée de marché réelle.</p>';
 if(window.InvestorLabUTP){window.InvestorLabUTP.log("info","market-simulation","Simulation offre-demande calculée",{periods:p.periods});window.InvestorLabUTP.emit("market.simulation.completed",{periods:p.periods,assumptions:p});}
});

$("#scenarioForm").addEventListener("submit",e=>{e.preventDefault();const shock=num($("#scenarioShock").value);if(!Number.isFinite(shock)||shock< -100||shock>300)return alert("La variation doit être comprise entre -100 % et +300 %.");const current=state.positions.reduce((a,p)=>a+p.qty*p.price,0),after=current*(1+shock/100),delta=after-current;$("#scenarioValue").textContent=money(after);$("#scenarioDelta").textContent=(delta>0?"+":"")+money(delta);$("#scenarioExplanation").textContent="Scénario purement mécanique : toutes les positions subissent la même variation de "+shock+" %. Il ignore les différences entre entreprises, les dividendes, frais, liquidité et réactions du marché."});
$("#thesisForm").addEventListener("submit",e=>{e.preventDefault();const t={symbol:$("#thesisSymbol").value.trim().toUpperCase(),horizon:$("#thesisHorizon").value,claim:$("#thesisClaim").value.trim(),evidence:$("#thesisEvidence").value.trim(),risks:$("#thesisRisks").value.trim(),invalidation:$("#thesisInvalidation").value.trim(),date:new Date().toLocaleDateString("fr-FR")};if(!t.symbol||!t.claim||!t.evidence||!t.risks||!t.invalidation)return alert("Complète tous les champs de la thèse.");state.theses.push(t);log("Thèse analytique créée pour "+t.symbol);save();e.target.reset()});
$("#eventForm").addEventListener("submit",e=>{e.preventDefault();const v={type:$("#eventType").value,date:$("#eventDate").value,entity:$("#eventEntity").value.trim(),source:$("#eventSource").value.trim(),detail:$("#eventDetail").value.trim()};if(!v.date||!v.entity||!v.source||!v.detail)return alert("Complète tous les champs de l'événement.");state.events.push(v);log("Événement ajouté au calendrier : "+v.entity+" — "+v.type);save();e.target.reset()});


$("#newsForm").addEventListener("submit",e=>{e.preventDefault();const n={category:$("#newsCategory").value,date:$("#newsDate").value,title:$("#newsTitle").value.trim(),source:$("#newsSource").value.trim(),summary:$("#newsSummary").value.trim()};if(!n.date||!n.title||!n.source||!n.summary)return alert("Complète tous les champs.");state.userNews.push(n);log("Ajout à la veille : "+n.title);save();e.target.reset()});
$("#companyForm").addEventListener("submit",e=>{e.preventDefault();const c={symbol:$("#coSymbol").value.trim().toUpperCase(),name:$("#coName").value.trim(),price:num($("#coPrice").value),revenue:num($("#coRevenue").value),profit:num($("#coProfit").value),equity:num($("#coEquity").value),debt:num($("#coDebt").value),shares:num($("#coShares").value),dividend:num($("#coDividend").value||0),year:$("#coYear").value.trim(),source:$("#coSource").value.trim()};if(!c.symbol||!c.name||c.price<0||c.revenue<0||c.equity<0||c.debt<0||c.shares<=0||c.dividend<0||!c.year||!c.source)return alert("Vérifie les données saisies.");const i=state.companies.findIndex(x=>x.symbol===c.symbol);if(i>=0){if(!confirm("Une fiche existe déjà pour ce symbole. La remplacer ?"))return;state.companies[i]=c}else state.companies.push(c);log("Fiche fondamentale enregistrée : "+c.symbol+" ("+c.year+")");save();e.target.reset()});
$("#compareForm").addEventListener("submit",e=>{e.preventDefault();const a=state.companies.find(c=>c.symbol===$("#compareA").value),b=state.companies.find(c=>c.symbol===$("#compareB").value);if(!a||!b||a.symbol===b.symbol)return alert("Choisis deux entreprises différentes.");const ma=metrics(a),mb=metrics(b);$("#compareNameA").textContent=a.symbol;$("#compareNameB").textContent=b.symbol;const rows=[["Chiffre d'affaires",money(a.revenue),money(b.revenue)],["Résultat net",money(a.profit),money(b.profit)],["Marge nette",ma.margin,mb.margin],["Rentabilité des capitaux propres (ROE)",ma.roe,mb.roe],["Dette / capitaux propres",ma.debt,mb.debt],["Bénéfice par action (BPA)",money(ma.eps),money(mb.eps)],["PER indicatif",ma.per,mb.per],["Rendement du dividende",ma.yield,mb.yield],["Exercice",safe(a.year),safe(b.year)]];$("#compareRows").innerHTML=rows.map(r=>"<tr><td>"+r[0]+"</td><td>"+r[1]+"</td><td>"+r[2]+"</td></tr>").join("")});

$("#buyForm").addEventListener("submit",e=>{e.preventDefault();const symbol=$("#buySymbol").value.trim().toUpperCase(),qty=num($("#buyQty").value),price=num($("#buyPrice").value),fee=num($("#buyFee").value||0),cost=qty*price+fee;if(!symbol||qty<=0||price<=0||fee<0)return alert("Vérifie les valeurs saisies.");if(cost>state.cash)return alert("Solde virtuel insuffisant.");let p=state.positions.find(x=>x.symbol===symbol);if(p){p.avg=(p.qty*p.avg+qty*price)/(p.qty+qty);p.qty+=qty;p.price=price}else state.positions.push({symbol,qty,avg:price,price});state.cash-=cost;state.transactions.push({date:new Date().toLocaleString("fr-FR"),type:"ACHAT VIRTUEL",symbol,amount:cost});log("Achat virtuel de "+qty+" "+symbol);save();e.target.reset()});
$("#positions").addEventListener("click",e=>{const i=e.target.dataset.sell;if(i===undefined)return;const p=state.positions[Number(i)];const q=Number(prompt("Quantité à vendre (maximum "+p.qty+")"));if(!Number.isFinite(q)||q<=0||q>p.qty)return alert("Quantité invalide.");const amount=q*p.price;p.qty-=q;state.cash+=amount;state.transactions.push({date:new Date().toLocaleString("fr-FR"),type:"VENTE VIRTUELLE",symbol:p.symbol,amount});log("Vente virtuelle de "+q+" "+p.symbol);if(p.qty===0)state.positions.splice(Number(i),1);save()});
$("#marketChartSymbol")?.addEventListener("change",renderMarketCharts);
$("#marketChartType")?.addEventListener("change",renderMarketCharts);
$("#marketForm").addEventListener("submit",e=>{e.preventDefault();state.market.push({symbol:$("#mSymbol").value.trim().toUpperCase(),name:$("#mName").value.trim(),category:$("#mCategory").value||"Action",price:num($("#mPrice").value),unit:$("#mUnit").value.trim()||"FCFA",date:$("#mDate").value,source:$("#mSource").value.trim()||"Non précisée"});log("Ajout d'une observation de marché pour "+$("#mSymbol").value);save();e.target.reset()});
$("#compoundForm").addEventListener("submit",e=>{e.preventDefault();const capital=num($("#cCapital").value),rate=num($("#cRate").value)/100,months=num($("#cMonths").value),monthly=num($("#cMonthly").value||0);if(capital<0||rate<=-1||months<1||months>1200)return alert("Valeurs invalides.");let total=capital;for(let i=0;i<months;i++)total=total*(1+rate)+monthly;$("#compoundResult").textContent=money(total);$("#compoundGain").textContent="Écart par rapport aux versements : "+money(total-capital-monthly*months)});
$("#couponForm").addEventListener("submit",e=>{e.preventDefault();const nominal=num($("#nominal").value),rate=num($("#couponRate").value),qty=num($("#couponQty").value);if(nominal<=0||rate<0||qty<=0)return alert("Valeurs invalides.");$("#couponResult").textContent=money(nominal*rate/100*qty)+" par an (estimation brute)"});
$("#journalForm").addEventListener("submit",e=>{e.preventDefault();const t=$("#journalText").value.trim();if(!t)return;log(t);save();e.target.reset()});
$("#exportBtn").addEventListener("click",()=>{const blob=new Blob([JSON.stringify(state,null,2)],{type:"application/json"}),a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="investor-lab-sauvegarde.json";a.click();URL.revokeObjectURL(a.href)});

function nativePlugin(){return window.Capacitor&&window.Capacitor.Plugins&&window.Capacitor.Plugins.InvestorLabNative?window.Capacitor.Plugins.InvestorLabNative:null}
$("#deviceCheckBtn").addEventListener("click",async()=>{const status=$("#nativeStatus"),plugin=nativePlugin();if(!plugin){status.textContent="Mode navigateur/PWA : les fonctions natives Android ne sont pas disponibles ici.";return}try{const info=await plugin.getDeviceInfo();status.textContent="Application Android active · "+info.manufacturer+" "+info.model+" · Android "+info.androidVersion+" (API "+info.sdkInt+")."}catch(error){status.textContent="Diagnostic Android indisponible : "+String(error)}});
$("#shareBackupBtn").addEventListener("click",async()=>{const plugin=nativePlugin(),payload=JSON.stringify({app:"Investor Lab",format:1,exportedAt:new Date().toISOString(),data:state},null,2);if(plugin){try{await plugin.shareText({text:payload});$("#nativeStatus").textContent="La feuille de partage Android a été ouverte.";return}catch(error){$("#nativeStatus").textContent="Partage Android impossible : "+String(error);return}}if(navigator.share){try{await navigator.share({title:"Sauvegarde Investor Lab",text:payload})}catch(error){if(error.name!=="AbortError")$("#nativeStatus").textContent="Partage indisponible : "+String(error)}}else{$("#nativeStatus").textContent="Le partage natif est disponible dans l'application Android. Utilise Exporter ma sauvegarde depuis le navigateur."}});

$("#importFile").addEventListener("change",async e=>{const f=e.target.files[0];if(!f)return;try{const x=JSON.parse(await f.text());if(typeof x.cash!=="number"||!Array.isArray(x.positions)||!Array.isArray(x.market))throw Error();if(!confirm("Remplacer les données locales par cette sauvegarde ?"))return;state={...initial,...x};save();alert("Sauvegarde importée.")}catch{alert("Fichier invalide.")}e.target.value=""});
$("#resetBtn").addEventListener("click",()=>{if(confirm("Effacer toutes les données locales Investor Lab ? Cette action est irréversible.")){state={...initial};save()}});
if("serviceWorker" in navigator && location.protocol.startsWith("http"))window.addEventListener("load",()=>navigator.serviceWorker.register("./service-worker.js").catch(()=>{}));
})();