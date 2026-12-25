const assert=require('node:assert/strict');global.window=globalThis;require('./lexique.js');require('./niveaux.js');require('./moteur.js');
const E=DefiMoteur.init(LEXIQUE,TIRAGES,NIVEAUX);
const letters='parte', lengths=[2,3,4,5], solutions=E.solve(letters,lengths,false), strict=E.solve(letters,lengths,true), found=new Map();
console.log('PARTE :',solutions.size,'combinaisons,',strict.size,'graphies exactes');
for(const w of ['part','pare','tare','par','râpe','art','prêt','rapt','raté']){
 const r=E.validate(w,letters,lengths,false,solutions,found);assert.equal(r.type,'valid',w);found.set(r.key,r.word);
}
assert.equal(E.validate('paré',letters,lengths,false,solutions,found).type,'duplicate');
assert.equal(E.validate('pàre',letters,lengths,false,solutions,new Map()).type,'error');
assert.equal(E.validate('paré',letters,lengths,true,strict,new Map()).type,'valid');
assert.equal(E.validate('parte',letters,[2,3,4],false,solutions,new Map()).type,'error');
assert.equal(E.validate('tarte',letters,lengths,false,solutions,new Map()).type,'error');
assert.equal(E.validate('tarte','tarte',[5],false,E.solve('tarte',[5],false),new Map()).type,'valid');
assert.equal(E.validate('ta','tarte',[2],false,E.solve('tarte',[2],false),new Map()).type,'valid');
assert.equal(E.validate('cœur','coeur',[5],true,E.solve('coeur',[5],true),new Map()).type,'valid');
assert.equal(solutions.size,37);assert.equal(strict.size,44);
let previous=new Map();
for(let level=1;level<=5;level++){
 const current=E.solve(letters,lengths,false,level);
 for(const key of previous.keys())assert.ok(current.has(key));
 for(const variants of current.values())for(const w of variants)assert.ok(E.minLevel.get(w)<=level);
 console.log('PARTE niveau',level,current.size,[...current.values()].map(v=>v.join('/')).join(', '));
 previous=current;
}
const easy=E.solve(letters,lengths,false,1);
assert.ok(!easy.has('reat'));
const easyAccepted=new Map(),easyBonus=new Map();
const bonus=E.validate('réât',letters,lengths,false,easy,easyAccepted,easyBonus,solutions);
assert.equal(bonus.type,'bonus');easyBonus.set(bonus.key,bonus.word);
assert.equal(E.validate('réât',letters,lengths,false,easy,easyAccepted,easyBonus,solutions).type,'duplicate');
assert.equal(E.validate('tarte',letters,lengths,false,easy,easyAccepted,easyBonus,solutions).type,'error');
assert.equal(E.validate('pàre',letters,lengths,false,easy,easyAccepted,easyBonus,solutions).type,'error');
assert.equal(E.validate('râpe',letters,[2,3],false,easy,easyAccepted,easyBonus,solutions).type,'error');
const level3=E.solve(letters,lengths,false,3),level3Strict=E.solve(letters,lengths,true,3);
const group=E.validate('raté',letters,lengths,false,level3,new Map(),new Map(),solutions);assert.equal(group.type,'valid');
const accented=E.validate('raté',letters,lengths,true,level3Strict,new Map(),new Map(),strict);assert.equal(accented.type,'bonus');
const r=E.validate('râpe',letters,lengths,false,easy,new Map(),easyBonus,solutions);assert.equal(r.type,'bonus');easyBonus.set(r.key,r.word);
assert.equal(E.validate('râpé',letters,lengths,false,easy,new Map(),easyBonus,solutions).type,'duplicate');

for(let n=4;n<=7;n++)for(const lens of [[2],[3],[4],[n],Array.from({length:n-1},(_,i)=>i+2)])for(const strict of [false,true])for(let level=1;level<=5;level++){
 const d=E.draw(n,lens,strict,level);assert.equal(d.letters.length,n);assert.ok(d.solutions.size);for(const [key,variants] of d.solutions){assert.ok(lens.includes(DefiMoteur.fold(key).length));for(const w of variants)assert.ok(E.minLevel.get(w)<=level);}
}
console.log('Tests moteur réussis :',found.size,'mots du joueur,',9/solutions.size*100,'%');
console.log([...solutions.values()].map(v=>v.join('/')).sort().join(', '));

// Toute la réserve, pas seulement les mots de base ou les tirages présélectionnés.
const sig=DefiMoteur.signature;
for(const [n,expected] of [[4,200],[5,1440]]){
 const saved=new Map(),storage={load:k=>saved.get(k),save:(k,v)=>saved.set(k,[...v])};
 let engine=DefiMoteur.init(LEXIQUE,TIRAGES,NIVEAUX,storage);
 const pool=new Set(engine.drawPool(n,[4],1));assert.equal(pool.size,expected);
 const seen=new Set();let last='';
 for(let i=0;i<expected;i++){
  // Simule une fermeture/réouverture à mi-cycle et un changement du mode accents.
  if(i===Math.floor(expected/2))engine=DefiMoteur.init(LEXIQUE,TIRAGES,NIVEAUX,storage);
  const d=engine.draw(n,[4],i%2===0,1),key=sig(d.letters);
  assert.ok(d.solutions.size>0);assert.ok(pool.has(key));assert.ok(!seen.has(key),'Tirage répété : '+key);
  assert.equal(d.poolSize,expected);seen.add(key);last=key;
 }
 assert.deepEqual(seen,pool);
 const next=engine.draw(n,[4],false,1);assert.notEqual(sig(next.letters),last);
 // Vérification indépendante contre une résolution complète, pour tous les groupes disponibles.
 const brute=new Set([...new Set(LEXIQUE.map(sig).filter(s=>s.length===n))].filter(s=>engine.solve(s,[4],false,1).size));
 assert.deepEqual(pool,brute);
 console.log('Niveau 1 :',n,'lettres, mots de 4 lettres :',seen.size,'tirages uniques, cycle et reprise vérifiés.');
}
