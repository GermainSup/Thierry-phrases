/* Moteur du défi des lettres, V1.8. */
(function(root){
'use strict';
const fold=w=>w.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/œ/g,'oe').replace(/æ/g,'ae');
const signature=w=>[...fold(w)].sort().join('');
const clean=w=>w.trim().toLowerCase().normalize('NFC');
const compare=(a,b)=>a.localeCompare(b,'fr',{sensitivity:'variant'});
function init(words,seeds,difficulty,drawStorage={}){
 const index=new Map(), exact=new Set(words), normalized=new Map(), minLevel=new Map();
 if(!difficulty||typeof difficulty.minimum!=='string'||difficulty.minimum.length!==words.length)throw Error('Le classement des niveaux est manquant ou incompatible.');
 words.forEach((w,i)=>minLevel.set(w,Number(difficulty.minimum[i])));
 for(const w of words){const k=signature(w), n=fold(w);if(!index.has(k))index.set(k,[]);index.get(k).push(w);if(!normalized.has(n))normalized.set(n,[]);normalized.get(n).push(w);}
 function solve(letters,lengths,strict,level=5){
  const found=new Map(), used=new Set(), a=[...letters];
  for(let mask=1;mask<(1<<a.length);mask++){
   let t='';for(let i=0;i<a.length;i++)if(mask&(1<<i))t+=a[i];
   if(!lengths.includes(t.length))continue;
   const key=signature(t);if(used.has(key))continue;used.add(key);
   for(const w of index.get(key)||[]){if(minLevel.get(w)>level)continue;const k=strict?w:fold(w);if(!found.has(k))found.set(k,[]);found.get(k).push(w);}
  }
  for(const v of found.values())v.sort(compare);
  return found;
 }
 // Deux mots ciblés au minimum, en comptant les graphies selon le mode
 // d'accents. Chaque ensemble de lettres intervient une fois dans la réserve.
 const pairsBySignature=new Map(), availability=new Map(), signaturesByLength=new Map();
 function addPair(pair,i,value){
  if(value<pair[i]){pair[i+1]=pair[i];pair[i]=value;}
  else if(value<pair[i+1])pair[i+1]=value;
 }
 for(const [key,variants] of index){
  const pair=new Uint8Array(4).fill(6),grouped=new Map();
  for(const w of variants){
   const l=minLevel.get(w),k=fold(w);
   addPair(pair,2,l);
   grouped.set(k,Math.min(grouped.get(k)||6,l));
  }
  for(const l of grouped.values())addPair(pair,0,l);
  pairsBySignature.set(key,pair);
  if(!signaturesByLength.has(key.length))signaturesByLength.set(key.length,[]);
  signaturesByLength.get(key.length).push(key);
 }
 // Pour chaque longueur, retenir les deux niveaux minimaux d'admission de
 // groupes distincts (facultatif) ou de graphies distinctes (strict).
 // Les sous-ensembles sont dédoublonnés, y compris les lettres répétées.
 function minima(key){
  if(availability.has(key))return availability.get(key);
  const levels=new Uint8Array((key.length+1)*4).fill(6),used=new Set();
  for(let mask=1;mask<(1<<key.length);mask++){
   let sub='';for(let i=0;i<key.length;i++)if(mask&(1<<i))sub+=key[i];
   if(sub.length<2||used.has(sub))continue;used.add(sub);
   const pair=pairsBySignature.get(sub);if(!pair)continue;
   const i=sub.length*4;
   addPair(levels,i,pair[0]);addPair(levels,i,pair[1]);
   addPair(levels,i+2,pair[2]);addPair(levels,i+2,pair[3]);
  }
  availability.set(key,levels);return levels;
 }
 const pools=new Map(), cycles=new Map();
 function poolKey(n,lengths,level,strict=false){return [n,[...new Set(lengths)].sort((a,b)=>a-b).join(','),level,strict?'strict':'optional'].join('|');}
 function drawPool(n,lengths,level=5,strict=false){
  if(![5,6,7].includes(n))return [];
  const key=poolKey(n,lengths,level,strict),offset=strict?2:0,uniqueLengths=[...new Set(lengths)];
  if(!pools.has(key))pools.set(key,(signaturesByLength.get(n)||[]).filter(s=>{
   const levels=minima(s);let count=0;
   for(const len of uniqueLengths){
    const i=len*4+offset;
    if(levels[i]<=level)count++;
    if(levels[i+1]<=level)count++;
    if(count>=2)return true;
   }
   return false;
  }));
  return pools.get(key);
 }
 function shuffle(a){
  for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
  return a;
 }
 function draw(n,lengths,strict,level=5){
  const pool=drawPool(n,lengths,level,strict), key=poolKey(n,lengths,level,strict);
  if(!pool.length)return null;
  let state=cycles.get(key);
  if(!state){
   let saved=[];try{saved=drawStorage.load?.(key)||[];}catch(e){}
   const allowed=new Set(pool), used=Array.isArray(saved)?[...new Set(saved.filter(s=>allowed.has(s)))]:[];
   const usedSet=new Set(used);
   state={used,remaining:shuffle(pool.filter(s=>!usedSet.has(s)))};
   cycles.set(key,state);
  }
  if(!state.remaining.length){
   const last=state.used.at(-1);
   state.used=[];state.remaining=shuffle([...pool]);
   // Éviter deux tirages identiques de part et d'autre d'une fin de cycle.
   const i=state.remaining.length-1;
   if(i>0&&state.remaining[i]===last)[state.remaining[i],state.remaining[0]]=[state.remaining[0],state.remaining[i]];
  }
  const selected=state.remaining.pop();
  state.used.push(selected);
  try{drawStorage.save?.(key,state.used);}catch(e){}
  const letters=shuffle([...selected]).join('');
  return {letters,solutions:solve(letters,lengths,strict,level),poolSize:pool.length};
 }
 function validate(raw,letters,lengths,strict,solutions,accepted,bonuses=new Map(),fullSolutions=solutions){
  const w=clean(raw);if(!w)return {type:'empty',message:'Inscris un mot.'};
  const n=fold(w);if(!/^[a-z]+$/.test(n)||!/^\p{L}+$/u.test(w))return {type:'error',message:'Utilise seulement des lettres, sans espace ni trait d’union.'};
  if(!lengths.includes(n.length))return {type:'error',message:'La longueur de ce mot n’est pas sélectionnée.'};
  let t=letters;for(const c of n){const i=t.indexOf(c);if(i<0)return {type:'error',message:letters.includes(c)?'La lettre '+c.toUpperCase()+' est utilisée trop de fois dans ce mot.':'La lettre '+c.toUpperCase()+' est absente du tirage.'};t=t.slice(0,i)+t.slice(i+1);}
  const k=strict?w:n;
  // La seule source d’admission est la liste des graphies réellement présentes
  // dans Grammalecte. Une saisie sans accents peut désigner une graphie attestée,
  // mais ne devient jamais elle-même une nouvelle entrée du lexique.
  const all=(fullSolutions.get(k)||[]).filter(v=>exact.has(v)&&(strict?v===w:fold(v)===n));
  const target=(solutions.get(k)||[]).filter(v=>all.includes(v));
  const exactMatch=exact.has(w)&&all.includes(w);
  const alias=!strict&&w===n&&all.length>0;
  if(!exactMatch&&!alias){
   const exists=exact.has(w)||(!strict&&w===n&&normalized.has(n));
   return {type:'error',message:exists?'Ce mot n’est pas admis pour ce tirage.':'Ce mot ou cette orthographe ne figure pas dans le lexique Grammalecte 7.7 utilisé par le jeu.'};
  }
  if(accepted.has(k)||bonuses.has(k))return {type:'duplicate',message:'Tu as déjà trouvé cette combinaison !'};
  // En accents facultatifs, le groupe normalisé est unique : s'il contient une
  // graphie du niveau, il contribue à l'objectif.
  const preferred=target.length?target:all;
  const word=exactMatch?w:preferred[0];
  return {type:target.length?'valid':'bonus',key:k,word,corrected:word!==w,variants:target.length?[...new Set([...target,word])]:all};
 }
 return {solve,draw,drawPool,validate,exact,normalized,minLevel};
}
root.DefiMoteur={fold,signature,clean,compare,init};
})(typeof window!=='undefined'?window:globalThis);
