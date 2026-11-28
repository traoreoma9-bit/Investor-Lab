(() => {
"use strict";
const $=s=>document.querySelector(s);
const grades=[
 {min:90,grade:"SSS",label:"Très complet"},{min:80,grade:"SS",label:"Complet+"},
 {min:70,grade:"S",label:"Complet"},{min:60,grade:"A",label:"Bien documenté"},
 {min:50,grade:"B",label:"Assez documenté"},{min:40,grade:"C",label:"Partiel+"},
 {min:30,grade:"D",label:"Partiel"},{min:20,grade:"E",label:"Faible"},
 {min:0,grade:"F",label:"Très incomplet"}
];
function escapeHtml(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function evaluate(c){
 const fields=[
  ["Chiffre d'affaires",Number.isFinite(Number(c.revenue))&&c.revenue>=0],
  ["Résultat net",Number.isFinite(Number(c.profit))],
  ["Capitaux propres",Number.isFinite(Number(c.equity))&&c.equity>=0],
  ["Dette financière",Number.isFinite(Number(c.debt))&&c.debt>=0],
  ["Nombre d'actions",Number.isFinite(Number(c.shares))&&c.shares>0],
  ["Prix de référence",Number.isFinite(Number(c.price))&&c.price>=0],
  ["Dividende par action",Number.isFinite(Number(c.dividend))&&c.dividend>=0],
  ["Exercice financier",!!String(c.year||"").trim()],
  ["Source du rapport",!!String(c.source||"").trim()],
  ["Identité de l'émetteur",!!String(c.name||"").trim()&&!!String(c.symbol||"").trim()]
 ];
 const score=Math.round(fields.filter(x=>x[1]).length/fields.length*100);
 const tier=grades.find(x=>score>=x.min)||grades[grades.length-1];
 return {score,...tier,missing:fields.filter(x=>!x[1]).map(x=>x[0])};
}
function render(){
 let state={};try{state=JSON.parse(localStorage.getItem("investorLab.v1")||"{}")}catch{}
 const companies=Array.isArray(state.companies)?state.companies:[];
 const evaluated=companies.map(c=>({company:c,...evaluate(c)})).sort((a,b)=>b.score-a.score||String(a.company.symbol).localeCompare(String(b.company.symbol)));
 const count=$("#rankCount"),strong=$("#rankStrong"),best=$("#rankBest"),rows=$("#rankingRows"),scale=$("#gradeScale");
 if(!count||!rows||!scale)return;
 count.textContent=String(evaluated.length);
 strong.textContent=String(evaluated.filter(x=>x.score>=60).length);
 best.textContent=evaluated.length?evaluated[0].grade:"—";
 scale.innerHTML=grades.slice().reverse().map((g,i)=>'<div class="grade-chip"><b class="grade-'+g.grade.toLowerCase()+'">'+g.grade+'</b><span>'+g.min+'–'+(i===8?100:grades.slice().reverse()[i+1].min-1)+'</span></div>').join("");
 rows.innerHTML=evaluated.length?evaluated.map(x=>'<tr><td><b>'+escapeHtml(x.company.symbol)+'</b><br>'+escapeHtml(x.company.name)+'</td><td><span class="grade-tag grade-'+x.grade.toLowerCase()+'">'+x.grade+'</span><br><small>'+x.label+'</small></td><td>'+x.score+'/100</td><td>'+(x.missing.length?x.missing.map(escapeHtml).join(", "):"Aucune")+'</td></tr>').join(""):'<tr><td colspan="4">Aucune fiche entreprise enregistrée. Ajoute des fiches dans Analyse.</td></tr>';
}
document.querySelector('[data-page="ranking"]')?.addEventListener("click",render);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)render()});
render();
})();