/* Moteur du défi des lettres, V1.3. */
(function(root){
'use strict';
const fold=w=>w.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/œ/g,'oe').replace(/æ/g,'ae');
const signature=w=>[...fold(w)].sort().join('');
const clean=w=>w.trim().toLowerCase().normalize('NFC');
const compare=(a,b)=>a.localeCompare(b,'fr',{sensitivity:'variant'});
function init(words,seeds,difficulty){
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
 function draw(n,lengths,strict,level=5){
  let best=null,bestScore=-1;const all=seeds[String(n)], filtered=all.filter(w=>minLevel.get(w)<=level), pool=filtered.length?filtered:all;
  for(let i=0;i<100;i++){
   const w=pool[Math.floor(Math.random()*pool.length)], a=[...w];
   for(let k=a.length-1;k>0;k--){const j=Math.floor(Math.random()*(k+1));[a[k],a[j]]=[a[j],a[k]];}
   const letters=a.join(''), solutions=solve(letters,lengths,strict,level);
   const counts=lengths.map(len=>[...solutions.keys()].filter(x=>fold(x).length===len).length);
   const score=counts.filter(x=>x>0).length*1000+Math.min(40,solutions.size);
   if(score>bestScore){bestScore=score;best={letters,solutions};}
   if(counts.every(c=>c>=2)&&solutions.size>=Math.max(5,lengths.length*3))break;
  }
  if(!best?.solutions.size){for(const w of pool){const solutions=solve(w,lengths,strict,level);if(solutions.size)return {letters:w,solutions};}}
  return best;
 }
 function validate(raw,letters,lengths,strict,solutions,accepted,bonuses=new Map(),fullSolutions=solutions){
  const w=clean(raw);if(!w)return {type:'empty',message:'Inscris un mot.'};
  const n=fold(w);if(!/^[a-z]+$/.test(n)||!/^\p{L}+$/u.test(w))return {type:'error',message:'Utilise seulement des lettres, sans espace ni trait d’union.'};
  if(!lengths.includes(n.length))return {type:'error',message:'La longueur de ce mot n’est pas sélectionnée.'};
  let t=letters;for(const c of n){const i=t.indexOf(c);if(i<0)return {type:'error',message:'Cette lettre manque ou est utilisée trop de fois.'};t=t.slice(0,i)+t.slice(i+1);}
  const k=strict?w:n;
  const target=solutions.get(k),all=fullSolutions.get(k);
  if(!all||(!strict&&w!==n&&!all.includes(w))){
   const exists=strict?exact.has(w):(w===n?normalized.has(n):exact.has(w));
   return {type:'error',message:exists?'Ce mot figure dans le lexique complet, mais pas dans le niveau choisi.':'Ce mot ou cette orthographe ne figure pas dans le lexique.'};
  }
  if(accepted.has(k)||bonuses.has(k))return {type:'duplicate',message:'Tu as déjà trouvé cette combinaison !'};
  // En accents facultatifs, le groupe normalisé est unique : s'il contient une
  // graphie du niveau, il contribue à l'objectif, quelle que soit la variante valide.
  const preferred=target||all;
  const word=preferred.includes(w)||w!==n&&all.includes(w)?w:preferred[0];
  return {type:target?'valid':'bonus',key:k,word,variants:target?[...new Set([...target,word])]:all};
 }
 return {solve,draw,validate,exact,normalized,minLevel};
}
root.DefiMoteur={fold,signature,clean,compare,init};
})(typeof window!=='undefined'?window:globalThis);
