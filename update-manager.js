(() => {
"use strict";
const CURRENT_VERSION = "1.16.0";
const VERSION_URL = "https://raw.githubusercontent.com/traoreoma9-bit/Investor-Lab/main/app-version.json";
const WEB_URL = "https://traoreoma9-bit.github.io/Investor-Lab/";
const $ = (selector) => document.querySelector(selector);
const compare = (a,b) => {
  const aa=String(a||"0").split(".").map(Number),bb=String(b||"0").split(".").map(Number);
  for(let i=0;i<Math.max(aa.length,bb.length);i++){const x=aa[i]||0,y=bb[i]||0;if(x>y)return 1;if(x<y)return -1;}
  return 0;
};
const native = () => Boolean(window.Capacitor?.isNativePlatform?.() || (window.Capacitor?.getPlatform && window.Capacitor.getPlatform()!=="web"));
function status(message){const el=$("#updateStatus");if(el)el.textContent=message;}
function showAvailable(info){
  const panel=$("#updatePanel"),title=$("#updateTitle"),notes=$("#updateNotes"),button=$("#applyUpdateBtn");
  if(!panel||!button)return;
  panel.hidden=false;
  button.hidden=false;
  title.textContent="Version "+info.app_version+" disponible (version installée : "+CURRENT_VERSION+").";
  notes.innerHTML=(Array.isArray(info.notes)?info.notes:[]).map(x=>"<li>"+String(x).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]))+"</li>").join("");
  button.textContent=native()?"Ouvrir la version Web à jour":"Mettre à jour maintenant";
  button.onclick=async()=>{
    if(native()){const target=info.apk_url||WEB_URL;const plugin=window.Capacitor?.Plugins?.InvestorLabNative;if(plugin?.openUrl){try{await plugin.openUrl({url:target});status("Le navigateur Android a été ouvert pour télécharger la mise à jour. Ouvre ensuite le fichier APK et confirme l'installation.");return;}catch(error){status("Ouverture du navigateur impossible : "+String(error));return;}}window.open(target,"_blank","noopener");status("Téléchargement de la nouvelle APK. Ouvre le fichier téléchargé puis confirme l'installation Android.");return;}
    status("Vérification et activation de la nouvelle version…");
    try{
      if("serviceWorker" in navigator){
        const reg=await navigator.serviceWorker.getRegistration();
        if(reg)await reg.update();
        await new Promise(resolve=>setTimeout(resolve,1200));
      }
      status("Mise à jour appliquée. Rechargement…");
      location.reload();
    }catch(error){status("Mise à jour impossible pour le moment : "+String(error));}
  };
}
async function check(){
  try{
    const response=await fetch(VERSION_URL+"?ts="+Date.now(),{cache:"no-store",mode:"cors"});
    if(!response.ok)throw new Error("HTTP "+response.status);
    const info=await response.json();
    if(!info.app_version)throw new Error("Version distante absente");
    const newer=compare(info.app_version,CURRENT_VERSION)>0;
    if(newer){showAvailable(info);status("Mise à jour disponible.");}
    else{status("Application à jour · v"+CURRENT_VERSION);}
    window.InvestorLabUTP?.run("update-manager",()=>({current:CURRENT_VERSION,latest:info.app_version,available:newer,native:native()}),{operation:"version-check"});
    window.InvestorLabUTP?.emit("app.update.checked",{current:CURRENT_VERSION,latest:info.app_version,available:newer,native:native()});
  }catch(error){
    status("Vérification indisponible · utilisation de la version installée.");
    window.InvestorLabUTP?.log("warn","update-manager","Vérification de mise à jour indisponible",{error:String(error)});
  }
}
document.addEventListener("DOMContentLoaded",()=>{
  status("Vérification des mises à jour…");
  $("#updateCheckBtn")?.addEventListener("click",check);
  document.querySelector(".download-app")?.addEventListener("click",async event=>{if(!native())return;const plugin=window.Capacitor?.Plugins?.InvestorLabNative;if(!plugin?.openUrl)return;event.preventDefault();try{await plugin.openUrl({url:"https://traoreoma9-bit.github.io/Investor-Lab/downloads/investor-lab.apk"});}catch(error){status("Téléchargement impossible : "+String(error));}});
  check();
  if(!native() && "serviceWorker" in navigator){
    navigator.serviceWorker.register("./service-worker.js").then(reg=>{
      reg.update().catch(()=>{});
      document.addEventListener("visibilitychange",()=>{if(!document.hidden)reg.update().catch(()=>{});});
    }).catch(error=>window.InvestorLabUTP?.log("warn","update-manager","Service worker indisponible",{error:String(error)}));
  }
  setInterval(()=>{if(document.visibilityState==="visible")check();},30*60*1000);
});
})();
