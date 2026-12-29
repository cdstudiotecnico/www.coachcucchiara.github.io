/* Consent preferences — local to this website. Basic mode: Google tags load only after opt-in. */
(() => {
  'use strict';
  const config = document.currentScript.dataset;
  const key = 'cd_consent_v1', leadKey = 'cd_lead_success_v1';
  const hasAnalytics = config.analytics === 'yes';
  const duration = 183 * 86400000;
  let choice = null, loaded = false;
  const dl = window.dataLayer = window.dataLayer || [];
  const gtag = window.gtag = function(){ dl.push(arguments); };
  const state = c => ({ad_storage:c?.ads?'granted':'denied',ad_user_data:c?.ads?'granted':'denied',ad_personalization:'denied',analytics_storage:hasAnalytics&&c?.analytics?'granted':'denied'});
  gtag('consent','default',state(null));
  gtag('set','ads_data_redaction',true);
  gtag('set','allow_ad_personalization_signals',false);
  function readChoice() {
    try {
      const x=JSON.parse(localStorage.getItem(key));
      const age=Date.now()-x?.time;
      if(x?.version===1 && age>=0 && age<duration &&
         typeof x.ads==='boolean' && typeof x.analytics==='boolean') return x;
    } catch (_) {}
    return null;
  }
  choice=readChoice();
  let pending = false;
  if(config.success) {
    try {const x=JSON.parse(sessionStorage.getItem(leadKey)); sessionStorage.removeItem(leadKey); pending=!!(x && x.event===config.success && Date.now()-x.time>=0 && Date.now()-x.time<300000); } catch (_) {}
  }
  function start() {
    if(loaded || !config.gtm || config.private==='yes' || (config.success && !pending) || !(choice?.ads || (hasAnalytics&&choice?.analytics))) return;
    loaded=true; dl.push({'gtm.start':Date.now(),event:'gtm.js'});
    const s=document.createElement('script'); s.async=true;s.src='https://www.googletagmanager.com/gtm.js?id='+encodeURIComponent(config.gtm);document.head.appendChild(s);
    if(config.success && pending && choice.ads) {pending=false;dl.push({event:config.success});}
  }
  if(choice) {gtag('consent','update',state(choice));clearCookies(choice);start();} else {clearCookies({ads:false,analytics:false});}
  function clearCookies(c) {
    const host=location.hostname, domains=['',host,'.'+host,host.replace(/^www\./,''),'.'+host.replace(/^www\./,'')];
    const paths=['/']; const seg=location.pathname.split('/').filter(Boolean);for(let i=1;i<seg.length;i++)paths.push('/'+seg.slice(0,i).join('/'));
    for(const n of document.cookie.split(';').map(v=>v.split('=')[0].trim())) {
      if((!c.ads&&/^(_gcl|_gac|_gads|_gpi|FPAU|FPGCL)/i.test(n))||(!c.analytics&&/^(_ga|_gid|_gat)/i.test(n))) for(const d of domains) for(const p of paths) document.cookie=n+'=; Max-Age=0; Path='+p+(d?'; Domain='+d:'')+'; SameSite=Lax';
    }
  }
  window.CDPrivacy={
    adsAllowed:()=>!!choice?.ads,
    markSuccess(event, url) {
      const target=new URL(url,location.href);
      if(target.origin!==location.origin) return url;
      if(choice?.ads) {
        try{sessionStorage.setItem(leadKey,JSON.stringify({event,time:Date.now()}));}catch(_){}
        // Forward only standard ad-click IDs from the current URL, never form data.
        const source=new URL(location.href);
        for(const n of ['gclid','gbraid','wbraid','dclid']) {const v=source.searchParams.get(n);if(v&&/^[A-Za-z0-9_-]{1,250}$/.test(v))target.searchParams.set(n,v);}
      }
      return target.href;
    }
  };
  function mount(){
    const style=document.createElement('style'); style.textContent=`#cd-consent,#cd-cookie-settings{font-family:system-ui,-apple-system,Segoe UI,sans-serif;box-sizing:border-box;color:#182a36}#cd-consent{position:fixed;z-index:2147483646;bottom:14px;left:14px;right:14px;max-width:680px;margin:auto;background:#fff;border:1px solid #b8c5cc;border-radius:14px;box-shadow:0 10px 35px #0003;padding:18px;text-align:left;max-height:85vh;overflow:auto;font-size:14px;line-height:1.45}#cd-consent [hidden],#cd-consent[hidden]{display:none!important}#cd-consent h2{font:700 19px/1.3 system-ui;margin:0 0 8px;color:#183746}#cd-consent p{margin:0 0 12px;color:#233945}#cd-consent a{color:#14536a;text-decoration:underline}#cd-consent .cd-actions{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 0}#cd-consent button,#cd-cookie-settings{font:600 13px/1.3 system-ui;cursor:pointer;border:1px solid #315d70;background:#fff;color:#174454;border-radius:7px;padding:10px 13px;letter-spacing:normal;text-transform:none;min-height:40px;height:auto;width:auto;margin:0;box-shadow:none}#cd-consent .cd-actions button{flex:1 1 130px}#cd-consent .cd-primary{background:#174454;color:#fff}#cd-consent label{display:flex;align-items:flex-start;gap:8px;color:#183746;font:14px/1.5 system-ui;margin:10px 0}#cd-consent input{appearance:auto;position:static;width:18px;height:18px;margin:2px 0;flex:none}#cd-cookie-settings{position:static;min-height:44px;padding:9px 14px;font-size:12px;color:#333;border:1px solid #d2d2ce;border-radius:6px;background:#fff}.coach-cookie-preferences{display:flex;justify-content:center;align-items:center;padding:20px 16px 28px;background:#f6f6f4}#cd-consent button:focus-visible,#cd-cookie-settings:focus-visible{outline:3px solid #1485b0;outline-offset:2px}`;
    document.head.appendChild(style);
    const open=document.createElement('button');open.id='cd-cookie-settings';open.type='button';open.textContent='Preferenze cookie';const preferences=document.createElement('div');preferences.className='coach-cookie-preferences';preferences.appendChild(open);document.body.appendChild(preferences);
    const panel=document.createElement('section'); panel.id='cd-consent';panel.setAttribute('role','region');panel.setAttribute('aria-label','Preferenze cookie');panel.hidden=!!choice;
    panel.innerHTML=`<h2>Privacy e preferenze cookie</h2><p>Utilizziamo strumenti necessari per il funzionamento del sito e, soltanto con il tuo consenso, strumenti Google per misurare ${hasAnalytics?'le visite e ':''}le campagne pubblicitarie. Puoi rifiutare senza limitare i servizi. <a href="privacy.html">Informativa privacy e cookie</a>.</p><div id="cd-options" hidden><label><input id="cd-ads" type="checkbox"> Misurazione pubblicitaria Google Ads</label>${hasAnalytics?'<label><input id="cd-analytics" type="checkbox"> Statistiche di navigazione Google Analytics</label>':''}</div><div class="cd-actions"><button type="button" data-action="reject" class="cd-primary">Rifiuta tutti</button><button type="button" data-action="accept" class="cd-primary">Accetta tutti</button><button type="button" data-action="custom">Personalizza</button><button type="button" data-action="save" hidden>Salva preferenze</button></div>`;
    if (config.syncChoice === 'yes') {
      const info = panel.querySelector('a[href="privacy.html"]');
      if (info) {
        info.target = '_blank';
        info.rel = 'noopener noreferrer';
        info.textContent += ' (nuova scheda)';
      }
    }
    document.body.appendChild(panel);
    const ads=panel.querySelector('#cd-ads'),analytics=panel.querySelector('#cd-analytics'),opts=panel.querySelector('#cd-options'),save=panel.querySelector('[data-action=save]');
    function showOptions(){opts.hidden=false;save.hidden=false;ads.checked=!!choice?.ads;if(analytics)analytics.checked=!!choice?.analytics;}
    open.addEventListener('click',()=>{panel.hidden=false;showOptions();ads.focus();});
    function commit(a,b){const old=choice;choice={version:1,time:Date.now(),ads:a,analytics:hasAnalytics&&b};try{localStorage.setItem(key,JSON.stringify(choice));}catch(_){}gtag('consent','update',state(choice));clearCookies(choice);panel.hidden=true;open.focus({preventScroll:true});if(loaded&&old&&(old.ads!==choice.ads||old.analytics!==choice.analytics)){location.reload();return;}start();}
    panel.addEventListener('click',e=>{const action=e.target.dataset.action;if(action==='custom')showOptions();if(action==='reject')commit(false,false);if(action==='accept')commit(true,true);if(action==='save')commit(ads.checked,!!analytics?.checked);});
  }
  window.addEventListener('storage',e=>{
    if(e.key!==key && e.key!==null) return;
    if(config.private!=='yes' || config.syncChoice!=='yes') {
      location.reload();
      return;
    }
    // The application form does not load tags. Sync preferences in place
    // so a decision in the privacy tab never reloads an unfinished form.
    choice=readChoice();
    gtag('consent','update',state(choice));
    clearCookies(choice || {ads:false,analytics:false});
    const panel=document.getElementById('cd-consent');
    if(!panel) return;
    panel.hidden=!!choice;
    for(const name of ['ads','analytics']) {
      const control=panel.querySelector('#cd-'+name);
      if(control) control.checked=!!choice?.[name];
    }
  });
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
