/* Moteur du défi des lettres, V1.5. */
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
 // Chaque combinaison de lettres du lexique complet apparaît une seule fois.
 // Le niveau impose seulement l'existence d'au moins un mot ciblé.
 const minimumBySignature=new Map(), availability=new Map(), signaturesByLength=new Map();
 for(const [key,variants] of index){
  minimumBySignature.set(key,Math.min(...variants.map(w=>minLevel.get(w))));
  if(!signaturesByLength.has(key.length))signaturesByLength.set(key.length,[]);
  signaturesByLength.get(key.length).push(key);
 }
 // Les signatures sont déjà triées : supprimer une lettre conserve cet ordre.
 // Mémoïser la difficulté minimale par longueur de mot évite de résoudre
 // toutes les combinaisons à chaque changement de paramètres.
 function minima(key){
  if(availability.has(key))return availability.get(key);
  const levels=new Uint8Array(key.length+1).fill(6);
  levels[key.length]=minimumBySignature.get(key)||6;
  if(key.length>2)for(let i=0;i<key.length;i++){
   if(i&&key[i]===key[i-1])continue;
   const sub=minima(key.slice(0,i)+key.slice(i+1));
   for(let len=2;len<key.length;len++)if(sub[len]<levels[len])levels[len]=sub[len];
  }
  availability.set(key,levels);return levels;
 }
 const pools=new Map(), cycles=new Map();
 function poolKey(n,lengths,level){return [n,[...new Set(lengths)].sort((a,b)=>a-b).join(','),level].join('|');}
 function drawPool(n,lengths,level=5){
  const key=poolKey(n,lengths,level);
  if(!pools.has(key))pools.set(key,(signaturesByLength.get(n)||[]).filter(s=>lengths.some(len=>minima(s)[len]<=level)));
  return pools.get(key);
 }
 function shuffle(a){
  for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
  return a;
 }
 function draw(n,lengths,strict,level=5){
  const pool=drawPool(n,lengths,level), key=poolKey(n,lengths,level);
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
  let t=letters;for(const c of n){const i=t.indexOf(c);if(i<0)return {type:'error',message:'Cette lettre manque ou est utilisée trop de fois.'};t=t.slice(0,i)+t.slice(i+1);}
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
