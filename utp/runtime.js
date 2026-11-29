(() => {
"use strict";
const started=Date.now(),modules=new Map(),listeners=new Map(),logs=[],tasks=[];
let activeTask=null,completedTasks=0,failedTasks=0;
const now=()=>new Date().toISOString(),MAX=120;
function escapeHtml(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function log(level,module,message,details=null){
 const item={at:now(),level,module,message,details};logs.push(item);if(logs.length>MAX)logs.shift();
 window.dispatchEvent(new CustomEvent("utp:log",{detail:item}));renderHome();return item;
}
function register(name,d={}){
 if(!/^[a-z][a-z0-9._-]{1,49}$/.test(name))throw Error("Nom de module UTP invalide.");
 const old=modules.get(name)||{};
 const m={name,version:d.version||old.version||"1.15.0",description:d.description||old.description||"Module de traitement",status:"ready",registeredAt:old.registeredAt||now(),lastRun:old.lastRun||null,runCount:old.runCount||0};
 modules.set(name,m);return m;
}
function on(topic,fn){if(typeof fn!=="function")throw TypeError("Gestionnaire invalide.");if(!listeners.has(topic))listeners.set(topic,new Set());listeners.get(topic).add(fn);return()=>listeners.get(topic)?.delete(fn)}
function emit(topic,payload={}){const e={topic,payload,at:now(),source:"investor-lab-utp"};for(const fn of listeners.get(topic)||[]){try{fn(e)}catch(err){log("error","event-bus","Erreur abonné "+topic,{error:String(err)})}}window.dispatchEvent(new CustomEvent("utp:event",{detail:e}));return e}
function run(name,worker,payload={}){
 const m=modules.get(name)||register(name,{description:"Tâche coordonnée par le noyau UTP"});
 const start=Date.now(),task={id:"UTP-"+(tasks.length+1),name,status:"running",startedAt:now(),payload};activeTask=name;m.status="running";m.runCount++;m.lastRun=task.startedAt;tasks.unshift(task);if(tasks.length>30)tasks.pop();
 log("info","orchestrator","Démarrage : "+name,{payload});
 const finish=(status,result)=>{task.status=status;task.durationMs=Date.now()-start;task.finishedAt=now();activeTask=null;m.status=status==="success"?"ready":"warning";if(status==="success")completedTasks++;else failedTasks++;log(status==="success"?"info":"error",name,status==="success"?"Tâche terminée":"Tâche en échec",{durationMs:task.durationMs});emit("utp.task.completed",{name,status,durationMs:task.durationMs});return result};
 try{const result=typeof worker==="function"?worker():worker;return result&&typeof result.then==="function"?result.then(v=>finish("success",v),e=>{finish("failed",null);throw e}):finish("success",result)}
 catch(e){finish("failed",null);throw e}
}
function health(){const all=[...modules.values()],warnings=all.filter(m=>m.status==="warning").length;return{name:"UTP · coordination Investor Lab",status:warnings?"attention":"operational",startedAt:new Date(started).toISOString(),uptimeSeconds:Math.floor((Date.now()-started)/1000),moduleCount:all.length,eventTopics:listeners.size,completedTasks,failedTasks,activeTask,modules:all,recentLogs:logs.slice(-12).reverse(),recentTasks:tasks.slice(0,10)}}
function renderHome(){const s=health(),status=document.getElementById("utpHomeStatus"),detail=document.getElementById("utpHomeDetail"),last=document.getElementById("utpHomeLast"),counts=document.getElementById("utpHomeTasks");if(status)status.textContent=s.status==="operational"?"Actif · "+s.moduleCount+" modules":"À vérifier · "+s.moduleCount+" modules";if(detail)detail.textContent=s.activeTask?"Traitement en cours : "+s.activeTask:"Coordination active · "+s.completedTasks+" tâches terminées · "+s.failedTasks+" erreurs.";if(last)last.textContent=s.recentLogs[0]?new Date(s.recentLogs[0].at).toLocaleTimeString("fr-FR"):"—";if(counts)counts.textContent=s.recentLogs[0]?s.recentLogs[0].module+" · "+s.recentLogs[0].message:"En attente d'activité."}
function renderPanel(){const s=health(),status=document.getElementById("utpStatus"),list=document.getElementById("utpModules"),logList=document.getElementById("utpLogs");if(status)status.textContent=(s.status==="operational"?"Noyau opérationnel":"Attention requise")+" · "+s.moduleCount+" modules · "+s.completedTasks+" tâches · "+s.failedTasks+" erreurs";if(list)list.innerHTML=s.modules.map(m=>"<li><b>"+escapeHtml(m.name)+"</b> — "+escapeHtml(m.description)+" <small>("+escapeHtml(m.status)+" · "+m.runCount+" exécutions)</small></li>").join("");if(logList)logList.innerHTML=s.recentLogs.map(l=>"<li><small>"+escapeHtml(new Date(l.at).toLocaleTimeString("fr-FR"))+"</small> · <b>"+escapeHtml(l.module)+"</b> — "+escapeHtml(l.message)+"</li>").join("")||"<li>Aucun événement.</li>"}
[
["interface","Navigation et affichage"],["data-store","Sauvegarde locale et intégrité des données"],["portfolio","Portefeuille virtuel et positions"],["research-core","Dossiers de recherche et preuves contradictoires"],["decision-core","Comparaison multicritère"],["simulation-core","Simulation économique et financière"],["market-radar","Collecte et classement exploratoire des entreprises"],["news-core","Actualités institutionnelles et veille thématique"],["knowledge-core","Base de connaissances et provenance"],["company-intelligence","Ratios et données fondamentales"],["economic-engine","Analyse des hypothèses macroéconomiques"],["psychology-engine","Revue des biais de décision"],["strategy-engine","Analyse stratégique"],["risk-engine","Concentration et scénarios de portefeuille"],["update-manager","Contrôle des versions"],["android-bridge","Fonctions natives Android"]
].forEach(([name,description])=>register(name,{description}));
on("app.data.saved",e=>log("info","data-store","Données utilisateur sauvegardées",e.payload));
on("market.radar.updated",e=>log("info","market-radar","Radar actualisé",e.payload));
on("news.feed.refreshed",e=>log("info","news-core","Flux d'actualités actualisés",e.payload));
on("news.snapshot.loaded",e=>log("info","news-core","Instantané institutionnel chargé",e.payload));
on("app.page.changed",e=>{if(e.payload.page==="utp")renderPanel()});
document.addEventListener("DOMContentLoaded",()=>{document.getElementById("utpRefresh")?.addEventListener("click",()=>run("utp-supervisor",()=>{renderPanel();return health()}));window.addEventListener("utp:log",()=>{renderHome();if(!document.getElementById("utp")?.hidden)renderPanel()});renderHome();renderPanel();run("startup-check",()=>({storage:!!window.localStorage,fetch:typeof fetch==="function",serviceWorker:"serviceWorker" in navigator}),{phase:"startup"})});
window.InvestorLabUTP=Object.freeze({register,on,emit,health,log,run});
})();