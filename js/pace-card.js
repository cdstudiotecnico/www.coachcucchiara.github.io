'use strict';
const MI=1.609344;
const MODES={km1:{step:1,unit:'km',factor:1},km5:{step:5,unit:'km',factor:1},mi1:{step:MI,unit:'mi',factor:MI},mi5:{step:5*MI,unit:'mi',factor:MI}};
function plan({distance,target,basis='net',delay=0,strategy=0,mode='km5'}){
 if(!Number.isFinite(distance)||distance<1||distance>100||!Number.isInteger(target)||target<1||target>172799||!Number.isInteger(delay)||delay<0||delay>3600||!['net','gun'].includes(basis)||![-4,-2,0,2,4].includes(strategy)||!Object.hasOwn(MODES,mode))throw new Error('invalid');
 const net=basis==='gun'?target-delay:target;
 if(net<1)throw new Error('target');
 const {step,unit,factor}=MODES[mode];const half=distance/2,ratio=1+strategy/100;
 const t1=net/(1+ratio),t2=net-t1;
 const elapsed=x=>x<=half?t1*x/half:t1+t2*(x-half)/half;
 const marks=[];for(let i=1;i*step<distance-1e-8;i++)marks.push(i*step);
 if(!marks.some(x=>Math.abs(x-half)<1e-8))marks.push(half);
 marks.push(distance);marks.sort((a,b)=>a-b);
 let prev=0;
 const first=Math.round(t1),uniformHalf=Math.round(net/2);
 const rows=marks.map(km=>{
 const officialFinish=Math.abs(km-distance)<1e-8,isHalf=Math.abs(km-half)<1e-8;
 // Keep the summary, the splits and the export on the same rounded second.
 const even=officialFinish?net:isHalf?uniformHalf:Math.round(net*km/distance);
 const e=officialFinish?net:isHalf?first:strategy===0?even:Math.round(elapsed(km));
 const segment=e-prev;
 const row={km,display:km/factor,isHalf,finish:officialFinish,net:e,gun:e+delay,segment,pace:Math.round((km<=half?t1:t2)/half*factor),delta:e-even};
 prev=e;return row});
 return {distance,net,gun:net+delay,delay,strategy,unit,factor,avg:Math.round(net/distance*factor),first,second:net-first,firstPace:Math.round(t1/half*factor),secondPace:Math.round(t2/half*factor),uniformHalf,rows};
}
function time(t){const h=Math.floor(t/3600),m=Math.floor(t%3600/60),s=t%60;return (h?h+':':'')+(h?String(m).padStart(2,'0'):m)+':'+String(s).padStart(2,'0')}
function signed(t){return t===0?'0:00':(t>0?'+':'−')+time(Math.abs(t))}
function csv(r){return ['km;elapsed_net_s;elapsed_gun_s;segment_s;pace_s_per_'+r.unit+';delta_even_s',...r.rows.map(x=>[Number(x.km.toFixed(7)),x.net,x.gun,x.segment,x.pace,x.delta].join(';'))].join('\r\n')}
const T={
it:{skip:'Vai al contenuto',home:'Home',method:'Metodo',eyebrow:'STRUMENTI PER LA CORSA · GRATUITO',lead:'Non inseguire soltanto un tempo. Conosci ogni passaggio.',intro:'Costruisci la tua strategia, confronta due metà di gara e porta con te una scheda semplice da leggere.',configure:'Imposta la gara',distance:'Distanza ufficiale o personalizzata',half:'Mezza maratona · 21,0975 km',marathon:'Maratona · 42,195 km',custom:'Personalizzata',customKm:'Distanza in km (1–100)',target:'Tempo obiettivo',hours:'Ore',minutes:'Minuti',seconds:'Secondi',basis:'Quale tempo vuoi raggiungere?',netBasis:'Netto / chip time',gunBasis:'Dallo sparo / gun time',delay:'Ritardo ipotizzato tra sparo e partenza (secondi)',delayHint:'Usalo solo se serve confrontare i due cronometri.',strategy:'Distribuzione del passo',even:'Uniforme',neg2:'Seconda metà: passo 2% più rapido',neg4:'Seconda metà: passo 4% più rapido',pos2:'Seconda metà: passo 2% più lento',pos4:'Seconda metà: passo 4% più lento',strategyHint:'Sono scenari matematici, non raccomandazioni per la tua gara.',split:'Unità e passaggi',mile1:'1 miglio (mi)',mile5:'5 miglia (mi)',refresh:'Aggiorna Pace Card',raceGoal:'OBIETTIVO NETTO',avg:'Passo medio',gun:'Tempo dallo sparo',first:'Prima metà',second:'Seconda metà',compare:'Strategia a confronto',compareText:'Scarto rispetto al passo uniforme all’esatta metà della gara.',uniform:'Uniforme',selected:'Scenario scelto',card:'La tua scheda',copy:'Copia',download:'Scarica CSV',print:'Stampa / PDF',mark:'Passaggio',netSplit:'Netto',clockSplit:'Sparo',segment:'Tratto',segmentPace:'Passo tratto',difference:'Δ uniforme',rounding:'I tempi progressivi sono arrotondati al secondo; l’arrivo coincide sempre con l’obiettivo. L’ultimo tratto può essere frazionario. Δ positivo = più tardi dell’uniforme.',coachKicker:'IL METODO SILENCE. RUN.',coachTitle:'Il tempo è un riferimento. Il corpo è la guida.',coachText:'Una tabella non è una prescrizione. Il percorso individuale considera il livello reale, l’allenamento, il recupero e gli obiettivi.',coachLink:'Scopri il Running Coaching a pagamento',coachScope:'Coaching online in Italia. Gli strumenti gratuiti non richiedono registrazione.',disclaimer:'Questo strumento esegue soltanto calcoli di tempo e distanza. Non stima la tua capacità, non tiene conto di dislivello, condizioni ambientali, soste o salute e non sostituisce le indicazioni del coach o del medico. I dati inseriti sono elaborati nel browser, senza invio, memorizzazione o tracciamento di questa pagina.',privacy:'Privacy e cookie',finish:'Arrivo',mid:'Metà',invalid:'Controlla distanza, tempo e ritardo: il tempo netto deve essere positivo.',copied:'Scheda copiata.',noCopy:'Copia non disponibile: puoi selezionare la tabella o scaricare il CSV.',downloaded:'File CSV preparato.',delta:'Scarto alla metà:',targetLabel:'Netto',gunLabel:'Sparo',strategyLabel:'Strategia'},
en:{skip:'Skip to content',home:'Home',method:'Method',eyebrow:'RUNNING TOOLS · FREE',lead:'Do not just chase a time. Know every split.',intro:'Build a scenario, compare the two halves of the race and carry an easy-to-read split card.',configure:'Set your race',distance:'Official or custom distance',half:'Half marathon · 21.0975 km',marathon:'Marathon · 42.195 km',custom:'Custom',customKm:'Distance in km (1–100)',target:'Target finish time',hours:'Hours',minutes:'Minutes',seconds:'Seconds',basis:'Which time are you targeting?',netBasis:'Net / chip time',gunBasis:'Gun time',delay:'Assumed delay from gun to start line (seconds)',delayHint:'Use this only to compare the two clocks.',strategy:'Pace distribution',even:'Even pace',neg2:'Second half: 2% faster pace',neg4:'Second half: 4% faster pace',pos2:'Second half: 2% slower pace',pos4:'Second half: 4% slower pace',strategyHint:'Mathematical scenarios, not race recommendations.',split:'Units and splits',mile1:'1 mile (mi)',mile5:'5 miles (mi)',refresh:'Update Pace Card',raceGoal:'NET TIME TARGET',avg:'Average pace',gun:'Gun time',first:'First half',second:'Second half',compare:'Strategy comparison',compareText:'Difference from even pacing at the exact halfway point.',uniform:'Even pace',selected:'Selected scenario',card:'Your race card',copy:'Copy',download:'Download CSV',print:'Print / PDF',mark:'Marker',netSplit:'Net',clockSplit:'Gun',segment:'Segment',segmentPace:'Segment pace',difference:'Δ even',rounding:'Cumulative splits are rounded to the nearest second; the finish always matches the target. The last segment may be fractional. A positive Δ is later than even pace.',coachKicker:'THE SILENCE. RUN. METHOD',coachTitle:'Time is a reference. Your body is the guide.',coachText:'A split card is not a prescription. Individual coaching considers your current fitness, training, recovery and goals.',coachLink:'Explore paid Running Coaching',coachScope:'Online coaching in Italy; the application form is in Italian. The free tools require no registration.',disclaimer:'This tool only calculates time and distance. It does not estimate fitness, account for elevation, weather, stops or health, or replace advice from your coach or clinician. Inputs are processed in your browser without transmission, storage or tracking by this page.',privacy:'Privacy and cookies',finish:'Finish',mid:'Halfway',invalid:'Check distance, target and delay: net time must be positive.',copied:'Card copied.',noCopy:'Copy unavailable: select the table or download CSV.',downloaded:'CSV file prepared.',delta:'Halfway difference:',targetLabel:'Net',gunLabel:'Gun',strategyLabel:'Strategy'}
};
if(typeof module!=='undefined')module.exports={plan,time,signed,csv,MI};
if(typeof document!=='undefined'){
 const $=id=>document.getElementById(id);let lang='it',current=null,copyText='';
 function pretty(x,digits=4){return x.toLocaleString(lang==='it'?'it-IT':'en-GB',{maximumFractionDigits:digits})}
 function label(r,x){return pretty(x.display,x.finish&&r.unit==='km'?4:3)+' '+r.unit+(x.isHalf?' · '+T[lang].mid:'')+(x.finish?' · '+T[lang].finish:'')}
 function read(){
  const controls=['h','m','s','delay'];const raw=controls.map(id=>$(id).value);const v=raw.map(Number);
  if(raw.some(x=>x==='')||v.some(x=>!Number.isInteger(x))||v[0]<0||v[0]>47||v[1]<0||v[1]>59||v[2]<0||v[2]>59||v[3]<0||v[3]>3600)throw new Error('invalid');
  const custom=$('distance').value==='custom';const distance=Number(custom?$('custom').value:$('distance').value);
  return plan({distance,target:v[0]*3600+v[1]*60+v[2],delay:v[3],basis:$('basis').value,strategy:Number($('strategy').value),mode:$('split').value});
 }
 function render(){
  const custom=$('distance').value==='custom';$('customWrap').hidden=!custom;$('custom').disabled=!custom;
  let r;try{r=read()}catch{current=null;$('error').textContent=T[lang].invalid;$('result').hidden=true;$('summary').hidden=true;return}
  current=r;$('result').hidden=false;$('summary').hidden=false;$('error').textContent='';$('status').textContent='';
  const unit=' /'+r.unit;
  $('net').textContent=time(r.net);$('gun').textContent=time(r.gun);$('race').textContent=pretty(r.distance)+' km';
  $('avg').textContent=time(r.avg)+unit;$('first').textContent=time(r.first);$('second').textContent=time(r.second);
  $('firstP').textContent=time(r.firstPace)+unit;$('secondP').textContent=time(r.secondPace)+unit;
  $('uniform').textContent=time(r.uniformHalf);$('selected').textContent=time(r.first);$('delta').textContent=T[lang].delta+' '+signed(r.first-r.uniformHalf);
  $('barA').style.width=(r.first/r.net*100)+'%';$('barB').style.width=(r.second/r.net*100)+'%';
  const opt=$('strategy').selectedOptions[0].textContent;
  $('cardMeta').textContent=pretty(r.distance)+' km · '+T[lang].targetLabel+' '+time(r.net)+' · '+T[lang].gunLabel+' '+time(r.gun)+' · '+opt;
  const rows=$('rows');rows.replaceChildren();copyText='Silence. Run. · Pace Card\n'+$('cardMeta').textContent+'\n';
  for(let x of r.rows){const tr=document.createElement('tr');if(x.isHalf)tr.className='mid';if(x.finish)tr.className='finish';
   const vals=[label(r,x),time(x.net),time(x.gun),time(x.segment),time(x.pace)+unit,signed(x.delta)];
   vals.forEach((value,i)=>{const td=document.createElement(i===0?'th':'td');if(i===0)td.scope='row';td.textContent=value;tr.appendChild(td)});rows.appendChild(tr);copyText+=vals.join(' | ')+'\n';
  }
  $('coachLink').setAttribute('href','candidatura-coaching.html');
 }
 $('settings').addEventListener('submit',e=>{e.preventDefault();render()});
 ['distance','custom','h','m','s','delay','basis','strategy','split'].forEach(id=>$(id).addEventListener('input',render));
 $('lang').onclick=()=>{lang=lang==='it'?'en':'it';document.documentElement.lang=lang;
 document.querySelector('nav').setAttribute('aria-label',lang==='it'?'Navigazione':'Navigation');
 $('lang').lang=lang==='it'?'en':'it';
 document.querySelectorAll('[data-i]').forEach(x=>x.textContent=T[lang][x.dataset.i]);$('lang').textContent=lang==='it'?'EN':'IT';$('lang').setAttribute('aria-label',lang==='it'?'Switch to English':'Passa all’italiano');render()};
 $('copy').onclick=async()=>{if(current)try{await navigator.clipboard.writeText(copyText);$('status').textContent=T[lang].copied}catch{$('status').textContent=T[lang].noCopy}};
 $('download').onclick=()=>{if(!current)return;const url=URL.createObjectURL(new Blob([csv(current)],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='silence-run-pace-card.csv';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);$('status').textContent=T[lang].downloaded};
 $('print').onclick=()=>{if(current)window.print()};
 render();
}
