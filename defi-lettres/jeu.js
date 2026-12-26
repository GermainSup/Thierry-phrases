(function(){
'use strict';
const $=id=>document.getElementById(id);
const el=(tag,cls,text)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(text!==undefined)x.textContent=text;return x;};
const {fold,compare,init}=window.DefiMoteur;
const storageKey='thierry.defi-lettres.v1.history';
const drawStorageKey='thierry.defi-lettres.v1.6.tirages.';
const drawStorage={load:key=>JSON.parse(localStorage.getItem(drawStorageKey+key)||localStorage.getItem('thierry.defi-lettres.v1.4.tirages.'+key.split('|').slice(0,3).join('|'))||'[]'),save:(key,used)=>localStorage.setItem(drawStorageKey+key,JSON.stringify(used))};
let engine=null, history=[], game=null, timer=null, preview=null;
const levelNames=['','Ancien niveau','Courant','Intermédiaire','Avancé','Complet'];
const availableLevels=[2,3,4,5];
const formatNumber=n=>n.toLocaleString('fr-CA');
let localAvailable=true;
let definitionRequest=null, definitionId=0, definitionReturn=null;
const definitionCache=new Map();
try{history=JSON.parse(localStorage.getItem(storageKey)||'[]');if(!Array.isArray(history))history=[];}catch(e){localAvailable=false;history=[];}
function choice(parent,name,v,label,type='radio',checked=false){
 const l=el('label','choice'),i=el('input');i.type=type;i.name=name;i.value=v;i.checked=checked;l.append(i,document.createTextNode(' '+label));parent.append(l);return i;
}
function selected(name){return document.querySelector('input[name="'+name+'"]:checked')?.value;}
function lengthOptions(reset=false){
 const n=Number(selected('letters'));let old=[...document.querySelectorAll('input[name="length"]:checked')].map(i=>Number(i.value));
 if(reset)old=[2,3,4];$('lengthChoices').replaceChildren();
 for(let i=2;i<=n;i++)choice($('lengthChoices'),'length',i,i+' lettres','checkbox',old.includes(i));
 if(!$('lengthChoices').querySelector(':checked'))$('lengthChoices').querySelector('input').checked=true;
 $('manual').placeholder='Ex. '+({5:'PARTE',6:'PLANTE',7:'POMMIER'}[n]);
}
for(let n=5;n<=7;n++)choice($('letterChoices'),'letters',n,n+' lettres','radio',n===5);
lengthOptions(true);
for(const info of (window.NIVEAUX?.levels||[]).filter(info=>availableLevels.includes(info.level))){
 const l=el('label','choice'),i=el('input');i.type='radio';i.name='level';i.value=info.level;i.checked=info.level===2;
 const label=el('span','level-label','N'+info.level+' · '+levelNames[info.level]);
 label.append(el('small','',formatNumber(info.lemmas)+' mots de base'));
 l.append(i,label);$('levelChoices').append(l);
 const tr=el('tr');[info.level+' · '+levelNames[info.level],formatNumber(info.lemmas),formatNumber(info.forms)].forEach(value=>tr.append(el('td','',value)));$('levelRules').append(tr);
}
for(const [s,label] of [[60,'1 min'],[120,'2 min'],[180,'3 min'],[300,'5 min'],[600,'10 min'],[0,'Sans limite']])choice($('durationChoices'),'duration',s,label,'radio',s===180);
$('letterChoices').addEventListener('change',()=>lengthOptions());
document.querySelectorAll('input[name="draw"]').forEach(i=>i.addEventListener('change',()=>{$('manual').hidden=selected('draw')!=='manual';if(!$('manual').hidden)$('manual').focus();}));
function showMessage(target,message,type=''){const o=$(target);o.textContent=message;o.className='message '+type;}
function timeFormat(s){return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');}
function percent(a,b){return b?Math.round(a/b*1000)/10:0;}
function displayPct(n){return n.toLocaleString('fr-CA',{maximumFractionDigits:1})+' %';}
function historyRender(){
 const box=$('history');box.replaceChildren();$('clearHistory').disabled=!history.length;
 if(!history.length){box.append(el('p','empty',localAvailable?'Aucune partie enregistrée.':'Le navigateur ne permet pas l’enregistrement local.'));$('record').textContent='';return;}
 const t=el('table'), head=el('tr');['Date','Lettres','Niv.','Durée','Mots','Bonus','Réussite'].forEach(x=>head.append(el('th','',x)));const h=el('thead');h.append(head);t.append(h);const b=el('tbody');
 for(const r of history.slice(0,20)){const tr=el('tr');[new Date(r.date).toLocaleDateString('fr-CA'),r.letters.toUpperCase(),(r.settings?.level===1?'1 (ancien)':r.settings?.level||5),timeFormat(r.used),r.score+'/'+r.total,r.bonus||0,displayPct(r.pct)].forEach(s=>tr.append(el('td','',s)));b.append(tr);}
 t.append(b);box.append(t);
 const level=Number(selected('level')||2),same=history.filter(r=>(r.settings?.level||5)===level);
 const best=same.reduce((a,b)=>!a||b.pct>a.pct?b:a,null);
 $('record').textContent=(best?'Meilleur au niveau '+level+' : '+displayPct(best.pct)+' ('+best.score+'/'+best.total+' mots). ':'Aucun résultat au niveau '+level+'. ')+history.length+' partie(s) conservée(s).'+(!localAvailable?' Stockage local indisponible.':'');
}
function saveHistory(r){history.unshift(r);history=history.slice(0,200);try{localStorage.setItem(storageKey,JSON.stringify(history));}catch(e){localAvailable=false;}historyRender();}
$('clearHistory').addEventListener('click',()=>{if(confirm('Effacer toutes les parties enregistrées sur cet appareil ?')){history=[];try{localStorage.removeItem(storageKey);}catch(e){localAvailable=false;}historyRender();}});
historyRender();
function config(){
 const n=Number(selected('letters')), lengths=[...document.querySelectorAll('input[name=length]:checked')].map(i=>Number(i.value)),duration=Number(selected('duration')),strict=selected('accents')==='strict',manual=selected('draw')==='manual',hints=$('hints').checked,level=Number(selected('level'));
 if(![5,6,7].includes(n))throw Error('Sélectionne 5, 6 ou 7 lettres proposées.');
 if(!availableLevels.includes(level))throw Error('Sélectionne un niveau de difficulté de 2 à 5.');
 if(!lengths.length)throw Error('Sélectionne au moins une longueur de mot.');
 const letters=fold($('manual').value.replace(/\s/g,''));
 if(manual&&(!/^[a-z]+$/.test(letters)||letters.length!==n))throw Error('Inscris exactement '+n+' lettres (les espaces sont facultatifs).');
 return {n,lengths,duration,strict,manual,hints,letters,level};
}
function configKey(cfg){return JSON.stringify([cfg.n,cfg.lengths,cfg.strict,cfg.level,cfg.manual,cfg.manual?cfg.letters:'']);}
function refreshPreview(force=false){
 if(!engine)return null;
 const selectedLevel=Number(selected('level')),info=window.NIVEAUX.levels.find(x=>x.level===selectedLevel);
 if(info)$('levelDescription').textContent=formatNumber(info.lemmas)+' mots de base · '+formatNumber(info.forms)+' formes admises (toutes longueurs de 2 à 7).';
 $('redraw').hidden=selected('draw')==='manual';
 try{
  const cfg=config(),key=configKey(cfg);
  if(force||!preview||preview.key!==key){
   const result=cfg.manual?{letters:cfg.letters,solutions:engine.solve(cfg.letters,cfg.lengths,cfg.strict,cfg.level)}:engine.draw(cfg.n,cfg.lengths,cfg.strict,cfg.level);
   preview={key,result};
  }
  const result=preview.result,total=result?.solutions.size||0;
  $('targetCount').textContent=total+' mot'+(total===1?'':'s')+' à trouver';
  $('targetBreakdown').textContent=cfg.lengths.map(n=>n+' lettres : '+[...(result?.solutions.keys()||[])].filter(k=>fold(k).length===n).length).join(' · ');
  $('targetHelp').textContent=total>=2?(cfg.manual?'Objectif exact pour ce tirage manuel.':'Les lettres seront révélées au départ.'):(cfg.manual?'Il faut au moins 2 mots du niveau. Modifie les lettres ou choisis un tirage automatique.':'Aucun tirage offrant au moins 2 mots du niveau. Modifie les longueurs, le nombre de lettres ou le niveau.');
  $('targetReserve').hidden=cfg.manual||!result;
  $('targetReserve').textContent=!cfg.manual&&result?'Réserve totale : '+formatNumber(result.poolSize)+' tirages différents pour les paramètres sélectionnés (sans répétition par cycle).':'';
  $('start').disabled=total<2;return total>=2?result:null;
 }catch(e){preview=null;$('targetCount').textContent='Objectif à déterminer';$('targetBreakdown').textContent='';$('targetHelp').textContent=e.message;$('targetReserve').hidden=true;$('targetReserve').textContent='';$('start').disabled=true;return null;}
}
$('setup').addEventListener('change',e=>{refreshPreview();if(e.target.name==='level')historyRender();});
$('manual').addEventListener('input',()=>refreshPreview());
$('redraw').addEventListener('click',()=>refreshPreview(true));
function start(fresh=false){
 if(!engine)return;
 try{
  const cfg=config(),result=refreshPreview(fresh===true);
  if(!result||result.solutions.size<2)throw Error('Il faut au moins deux mots du niveau pour commencer. Modifie les paramètres du tirage.');
  clearInterval(timer);game={...cfg,...result,fullSolutions:cfg.level===5?result.solutions:engine.solve(result.letters,cfg.lengths,cfg.strict,5),accepted:new Map(),bonuses:new Map(),rejected:[],errors:0,duplicates:0,hintsUsed:0,hintKeys:new Set(),started:Date.now(),paused:0,pauseStart:0,done:false};
  $('setup').hidden=true;$('game').hidden=false;$('entryArea').hidden=false;$('resultActions').hidden=true;$('banner').hidden=true;$('missedSection').hidden=true;
  $('tiles').replaceChildren();for(const c of game.letters){const tile=el('button','tile',c.toUpperCase());tile.type='button';tile.setAttribute('aria-label','Ajouter '+c.toUpperCase());tile.addEventListener('click',()=>{if(game.done)return;$('entry').value+=c;$('entry').focus();});$('tiles').append(tile);}
  $('hintBtn').hidden=!game.hints;$('hintBtn').disabled=false;$('hintText').textContent='';$('entry').value='';showMessage('feedback','');$('configSummary').textContent='Niveau '+game.level+' — '+levelNames[game.level]+' · '+game.n+' lettres proposées · mots de '+game.lengths.join(', ')+' lettres · '+(game.duration?game.duration/60+' min':'sans limite')+' · accents '+(game.strict?'obligatoires':'facultatifs')+'.';
  render();tick();timer=setInterval(tick,150);$('entry').focus();window.scrollTo(0,0);
 }catch(e){$('setup').hidden=false;$('game').hidden=true;showMessage('setupMessage',e.message,'err');}
}
function usedMs(){return Math.max(0,(game.pauseStart||Date.now())-game.started-game.paused);}
function remainingMs(){return game.duration?game.duration*1000-usedMs():Infinity;}
function tick(){if(!game||game.done)return;const ms=remainingMs();if(ms<=0){finish('Temps écoulé');return;}
 const s=game.duration?Math.ceil(ms/1000):Math.floor(usedMs()/1000);
 $('timeLabel').textContent=game.duration?'Temps restant':'Temps écoulé';$('clock').textContent=timeFormat(s);$('clock').classList.toggle('time-low',game.duration>0&&s<=10);}
function groupRender(id,entries,miss=false){
 const node=$(id);node.replaceChildren();
 for(const n of game.lengths){
  const group=el('div','group');group.append(el('b','',n+' lettres'));const list=el('div','words');
  const arr=entries.filter(([k])=>fold(k).length===n).sort((a,b)=>compare(a[0],b[0]));
  if(!arr.length)list.append(el('span','empty',miss?'Aucun':'—'));
  for(const [k,value] of arr){
   const variants=miss?(game.solutions.get(k)||[String(value)]):(game.fullSolutions.get(k)||[String(value)]), label=miss?(Array.isArray(value)?value.join(' / '):value):value;
   const button=el('button','word',label);button.type='button';button.title='Consulter la définition de '+label;button.setAttribute('aria-label','Définition : '+label);
   button.addEventListener('click',()=>openDefinition(variants,miss?variants[0]:value,button));list.append(button);
  }group.append(list);node.append(group);
 }
}
function render(){
 const total=game.solutions.size,a=game.accepted.size;
 $('score').textContent=a+' / '+total;$('pct').textContent=displayPct(percent(a,total));$('errors').textContent=game.errors;$('bonusCount').textContent=game.bonuses.size;
 groupRender('accepted',[...game.accepted]);
 $('bonusSection').hidden=!game.bonuses.size;groupRender('bonusWords',[...game.bonuses]);
 $('hintBtn').disabled=a===total;
 const node=$('progress');node.replaceChildren();
 for(const n of game.lengths){
  const max=[...game.solutions.keys()].filter(k=>fold(k).length===n).length, done=[...game.accepted.keys()].filter(k=>fold(k).length===n).length;
  const stat=el('div','statline'), label=el('strong');label.append(el('span','',n+' lettres'),el('span','',done+' / '+max));
  const p=el('div','progress'),fill=el('div');p.setAttribute('role','progressbar');p.setAttribute('aria-label','Mots de '+n+' lettres');p.setAttribute('aria-valuenow',String(done));p.setAttribute('aria-valuemin','0');p.setAttribute('aria-valuemax',String(Math.max(1,max)));fill.style.width=(max?done/max*100:0)+'%';p.append(fill);stat.append(label,p);node.append(stat);
 }
 node.append(el('p','sub',a===total?'Objectif du niveau atteint !':(total-a)+' mot(s) du niveau à découvrir.'));
 const rejected=$('rejected');rejected.replaceChildren();
 if(!game.rejected.length)rejected.append(el('p','empty','Aucun essai refusé.'));
 else{const list=el('ul');for(const r of game.rejected.slice().reverse())list.append(el('li','',r.word+' — '+r.message));rejected.append(list);}
}
function add(e){
 e.preventDefault();if(!game||game.done||game.pauseStart)return;if(remainingMs()<=0){finish('Temps écoulé');return;}
 const raw=$('entry').value, result=engine.validate(raw,game.letters,game.lengths,game.strict,game.solutions,game.accepted,game.bonuses,game.fullSolutions);
 if(result.type==='valid'||result.type==='bonus'){
  const isBonus=result.type==='bonus',map=isBonus?game.bonuses:game.accepted;
  map.set(result.key,result.word);
  const reached=game.accepted.size===game.solutions.size;
  showMessage('feedback',(isBonus?'⭐ Bravo ! Mot bonus : ':'Bravo ! ')+(result.corrected?'Graphie du lexique : ':'')+result.word+(result.variants.length>1&&!game.strict?' ('+result.variants.join(' / ')+')':'')+' ✓'+(reached&&game.fullSolutions.size>game.accepted.size+game.bonuses.size?' · Objectif atteint ! Continue pour les bonus ou termine.':''),isBonus?'bonus':'ok');
  $('entry').value='';$('hintText').textContent='';render();
  if(game.accepted.size+game.bonuses.size===game.fullSolutions.size){finish('Tous les mots trouvés !');return;}
 }else if(result.type==='duplicate'){game.duplicates++;showMessage('feedback',result.message,'err');}
 else if(result.type==='error'){game.errors++;game.rejected.push({word:raw.trim(),message:result.message});showMessage('feedback',result.message,'err');render();}
 else showMessage('feedback',result.message,'err');
 $('entry').focus();if(result.type!=='valid'&&result.type!=='bonus')$('entry').select();
}
function finish(title){
 if(!game||game.done)return;game.done=true;clearInterval(timer);
 const elapsed=Math.min(game.duration||Infinity,Math.floor(usedMs()/1000));
 $('clock').textContent=timeFormat(elapsed);$('clock').classList.remove('time-low');$('timeLabel').textContent='Temps utilisé';
 $('entryArea').hidden=true;$('resultActions').hidden=false;$('banner').hidden=false;$('missedSection').hidden=false;
 $('resultTitle').textContent=title;
 const count=game.accepted.size,total=game.solutions.size;
 $('resultDetails').textContent=count+' sur '+total+' mots · '+displayPct(percent(count,total))+' de réussite · '+game.bonuses.size+' mot(s) bonus · '+game.errors+' erreur(s) · '+game.duplicates+' doublon(s) · '+game.hintsUsed+' indice(s) · '+timeFormat(elapsed)+' utilisé.';
 groupRender('missed',[...game.solutions].filter(([k])=>!game.accepted.has(k)),true);render();
 document.querySelectorAll('.tile').forEach(t=>t.disabled=true);
 saveHistory({date:new Date().toISOString(),letters:game.letters,score:count,total,bonus:game.bonuses.size,pct:percent(count,total),used:elapsed,errors:game.errors,duplicates:game.duplicates,hints:game.hintsUsed,settings:{n:game.n,lengths:game.lengths,duration:game.duration,strict:game.strict,level:game.level}});
 $('again').focus();
}
$('wordForm').addEventListener('submit',add);
$('finish').addEventListener('click',()=>finish('Partie terminée'));
$('hintBtn').addEventListener('click',()=>{
 if(!game||game.done||!game.hints)return;if(remainingMs()<=0){finish('Temps écoulé');return;}
 let list=[...game.solutions.keys()].filter(k=>!game.accepted.has(k)&&!game.hintKeys.has(k));
 if(!list.length)list=[...game.solutions.keys()].filter(k=>!game.accepted.has(k));if(!list.length)return;
 const k=list[Math.floor(Math.random()*list.length)],w=fold(k);game.hintKeys.add(k);game.hintsUsed++;$('hintText').textContent='Indice : un mot de '+w.length+' lettres commence par '+w[0].toUpperCase()+'.';$('entry').focus();
});
function showSettings(){
 if(game&&!game.done&&!confirm('Revenir aux paramètres ? La partie en cours sera abandonnée sans être enregistrée.'))return;
 clearInterval(timer);timer=null;game=null;
 $('game').hidden=true;$('setup').hidden=false;showMessage('setupMessage','');refreshPreview(true);$('start').focus();window.scrollTo(0,0);
}
$('start').addEventListener('click',()=>start());$('again').addEventListener('click',()=>start(true));$('settings').addEventListener('click',showSettings);$('returnSettings').addEventListener('click',showSettings);

// Lecture des définitions françaises uniquement. Le HTML distant reste dans un modèle inerte ;
// seuls les textes sont copiés vers l'interface du jeu, jamais le balisage ni les scripts.
function extractDefinitions(markup){
 const template=document.createElement('template');template.innerHTML=markup;
 const root=template.content.querySelector('.mw-parser-output')||template.content;
 let french=false,category='',groups=[],count=0;
 for(const node of root.children){
  const heading=/^H[234]$/.test(node.tagName)?node:node.classList.contains('mw-heading')?node.querySelector('h2,h3,h4'):null;
  if(heading){
   if(heading.tagName==='H2'){french=heading.id==='Français'||!!heading.querySelector('[id="fr"]');category='';continue;}
   if(!french)continue;
   category=heading.tagName==='H3'&&heading.querySelector('.titredef')?heading.querySelector('.titredef').textContent.trim():'';
   continue;
  }
  if(!french||!category||node.tagName!=='OL')continue;
  const definitions=[];
  for(const li of node.children){
   if(li.tagName!=='LI'||count>=16)continue;
   const copy=li.cloneNode(true);copy.querySelectorAll('ul,ol,dl,table,sup.reference,.reference,.citation').forEach(e=>e.remove());
   const definition=copy.textContent.replace(/\s+/g,' ').trim();
   if(definition){definitions.push(definition);count++;}
  }
  if(definitions.length)groups.push({category,definitions});
 }
 return groups;
}
function definitionRender(groups,missing=false){
 const content=$('definitionContent');content.replaceChildren();
 for(const group of groups){content.append(el('h3','',group.category));const list=el('ol','definition-list');for(const definition of group.definitions)list.append(el('li','',definition));content.append(list);}
 $('definitionStatus').textContent=groups.length?'Définition française trouvée dans le Wiktionnaire.':missing?'Aucune entrée trouvée dans le Wiktionnaire pour cette graphie. Aucune définition ne peut être confirmée.':'Aucune définition française affichable dans le Wiktionnaire pour cette graphie. Aucune définition ne peut être confirmée.';
}
async function lookupDefinition(word){
 const id=++definitionId;if(definitionRequest)definitionRequest.abort();definitionRequest=null;
 $('definitionTitle').textContent='Définition : '+word;$('definitionLink').href='https://fr.wiktionary.org/wiki/'+encodeURIComponent(word)+'#Français';
 $('lexiconStatus').textContent=engine.exact.has(word)?'Grammalecte 7.7 : graphie présente dans le lexique du jeu.':'Grammalecte 7.7 : graphie non référencée dans le lexique du jeu.';
 $('definitionContent').replaceChildren();$('definitionStatus').textContent='Recherche dans le Wiktionnaire…';
 $('definitionChoices').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.word===word)));
 if(definitionCache.has(word)){const cached=definitionCache.get(word);definitionRender(cached.groups,cached.missing);return;}
 const controller=new AbortController();definitionRequest=controller;
 const timeout=setTimeout(()=>controller.abort(),10000);
 try{
  const url=new URL('https://fr.wiktionary.org/w/api.php');
  url.search=new URLSearchParams({action:'parse',page:word,prop:'text',format:'json',formatversion:'2',origin:'*',redirects:'1'}).toString();
  const response=await fetch(url,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'});
  if(!response.ok)throw Error('Service non disponible');
  const data=await response.json();if(id!==definitionId||!$('definition').open)return;
  if(data.error){if(data.error.code!=='missingtitle')throw Error('Service non disponible');definitionCache.set(word,{groups:[],missing:true});definitionRender([],true);return;}
  const groups=extractDefinitions(data.parse?.text||'');definitionCache.set(word,{groups,missing:false});definitionRender(groups);
 }catch(e){if(id===definitionId&&$('definition').open)$('definitionStatus').textContent='La définition n’a pas pu être chargée (connexion Internet ou service indisponible). Tu peux ouvrir l’entrée complète ci-dessous.';}
 finally{clearTimeout(timeout);if(definitionRequest===controller)definitionRequest=null;}
}
function openDefinition(variants,preferred,button){
 if(!game)return;if(!game.done){if(remainingMs()<=0)finish('Temps écoulé');else game.pauseStart=Date.now();}
 definitionReturn=button;
 const words=[...new Set(variants)].filter(w=>engine.exact.has(w));if(!words.length){if(game&&!game.done&&game.pauseStart){game.paused+=Date.now()-game.pauseStart;game.pauseStart=0;tick();}return;}const choiceBox=$('definitionChoices');choiceBox.replaceChildren();choiceBox.hidden=words.length<2;
 for(const word of words){const b=el('button','secondary',word);b.type='button';b.dataset.word=word;b.setAttribute('aria-pressed','false');b.addEventListener('click',()=>lookupDefinition(word));choiceBox.append(b);}
 $('definition').showModal();$('closeDefinition').focus();lookupDefinition(words.includes(preferred)?preferred:words[0]);
}
$('closeDefinition').addEventListener('click',()=>$('definition').close());
$('definition').addEventListener('close',()=>{
 definitionId++;if(definitionRequest)definitionRequest.abort();definitionRequest=null;
 if(game&&!game.done&&game.pauseStart){game.paused+=Date.now()-game.pauseStart;game.pauseStart=0;tick();}
 if(definitionReturn?.isConnected)definitionReturn.focus();else if(game&&!game.done)$('entry').focus();definitionReturn=null;
});
$('rulesBtn').addEventListener('click',()=>{if(game&&!game.done){if(remainingMs()<=0)finish('Temps écoulé');else game.pauseStart=Date.now();}$('rules').showModal();$('closeRules').focus();});
$('closeRules').addEventListener('click',()=>$('rules').close());
$('rules').addEventListener('close',()=>{if(game&&!game.done&&game.pauseStart){game.paused+=Date.now()-game.pauseStart;game.pauseStart=0;tick();$('entry').focus();}});
$('back').addEventListener('click',()=>{if($('back').disabled)return;if(game&&!game.done&&!confirm('Quitter la partie en cours ? Elle ne sera pas enregistrée.'))return;location.href='../index.html';});
try{
 if(!Array.isArray(window.LEXIQUE)||!window.LEXIQUE.length||!window.TIRAGES)throw Error('Le fichier lexique.js est manquant.');
 engine=init(window.LEXIQUE,window.TIRAGES,window.NIVEAUX,drawStorage);$('dictionaryCount').textContent=window.LEXIQUE.length.toLocaleString('fr-CA');refreshPreview();
}catch(e){showMessage('setupMessage','Impossible de charger le dictionnaire : '+e.message,'err');}
})();
