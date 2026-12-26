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
assert.equal(E.validate('tarte',letters,lengths,false,solutions,new Map()).message,'La lettre T est utilisée trop de fois dans ce mot.');
for(const mode of [false,true]){
 const found=new Map(), solutions=E.solve('prets',[3,4],mode);
 for(const word of ['prêt','pré','près']){const r=E.validate(word,'prets',[3,4],mode,solutions,found);assert.equal(r.type,'valid',word);found.set(r.key,r.word);}
 assert.equal(E.validate('près','preta',[3,4],mode,E.solve('preta',[3,4],mode),new Map()).message,'La lettre S est absente du tirage.');
}
assert.equal(E.validate('tarte','tarte',[5],false,E.solve('tarte',[5],false),new Map()).type,'valid');
assert.equal(E.validate('ta','tarte',[2],false,E.solve('tarte',[2],false),new Map()).type,'valid');
assert.equal(E.validate('cœur','coeur',[5],true,E.solve('coeur',[5],true),new Map()).type,'valid');
assert.equal(solutions.size,37);assert.equal(strict.size,44);
let previous=new Map();
for(let level=2;level<=5;level++){
 const current=E.solve(letters,lengths,false,level);
 for(const key of previous.keys())assert.ok(current.has(key));
 for(const variants of current.values())for(const w of variants)assert.ok(E.minLevel.get(w)<=level);
 console.log('PARTE niveau',level,current.size,[...current.values()].map(v=>v.join('/')).join(', '));
 previous=current;
}
const easy=E.solve(letters,lengths,false,2);
assert.ok(!easy.has('reat'));
assert.equal(easy.size,12);
for(const w of ['chat','pomme','tarte','rat','prêt','près','aime','aimais','aimera'])assert.equal(E.minLevel.get(w),2,w);
for(const w of ['aimât','prêta','réât','épar','épart','are','pâtre','gémie'])assert.ok(E.minLevel.get(w)>2,w);
assert.equal(E.minLevel.get('aimât'),4);assert.equal(E.minLevel.get('réât'),5);
for(const [level,forms] of [[2,5800],[3,11424],[4,31972],[5,64366]]){
 assert.equal([...E.minLevel.values()].filter(x=>x<=level).length,forms);
 assert.equal(NIVEAUX.levels.find(l=>l.level===level).forms,forms);
}
for(const strict of [false,true]){
 const full=E.solve('aimat',[5],strict,5),target=E.solve('aimat',[5],strict,2);
 assert.equal(E.validate('aimât','aimat',[5],strict,target,new Map(),new Map(),full).type, 'bonus');
}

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

for(let n=5;n<=7;n++)for(const lens of [[2],[3],[4],[n],Array.from({length:n-1},(_,i)=>i+2)])for(const strict of [false,true])for(let level=2;level<=5;level++){
 const d=E.draw(n,lens,strict,level);assert.equal(d.letters.length,n);assert.ok(d.solutions.size>=2);for(const [key,variants] of d.solutions){assert.ok(lens.includes(DefiMoteur.fold(key).length));for(const w of variants)assert.ok(E.minLevel.get(w)<=level);}
}
console.log('Tests moteur réussis :',found.size,'mots du joueur,',9/solutions.size*100,'%');
console.log([...solutions.values()].map(v=>v.join('/')).sort().join(', '));

// La totalité de la réserve est vérifiée contre le solveur, dans les deux modes d’accents.
const sig=DefiMoteur.signature;
assert.equal(E.draw(4,[3,4],false,2),null);
for(const [n,expected,strict] of [[5,1079,false],[5,1224,true]]){
 const saved=new Map(),storage={load:k=>saved.get(k),save:(k,v)=>saved.set(k,[...v])};
 let engine=DefiMoteur.init(LEXIQUE,TIRAGES,NIVEAUX,storage);
 const pool=new Set(engine.drawPool(n,[4],2,strict));assert.equal(pool.size,expected);
 const seen=new Set();let last='';
 for(let i=0;i<expected;i++){
  // Simule une fermeture/réouverture à mi-cycle.
  if(i===Math.floor(expected/2))engine=DefiMoteur.init(LEXIQUE,TIRAGES,NIVEAUX,storage);
  const d=engine.draw(n,[4],strict,2),key=sig(d.letters);
  assert.ok(d.solutions.size>=2);assert.ok(pool.has(key));assert.ok(!seen.has(key),'Tirage répété : '+key);
  assert.equal(d.poolSize,expected);seen.add(key);last=key;
 }
 assert.deepEqual(seen,pool);
 const next=engine.draw(n,[4],strict,2);assert.notEqual(sig(next.letters),last);
 const brute=new Set([...new Set(LEXIQUE.map(sig).filter(s=>s.length===n))].filter(s=>engine.solve(s,[4],strict,2).size>=2));
 assert.deepEqual(pool,brute);
 console.log('Niveau 2 :',n,'lettres, mots de 4 lettres, accents',strict?'stricts :':'facultatifs :',seen.size,'tirages uniques, cycle et reprise vérifiés.');
}
// Tester chaque sous-ensemble de longueurs, pour tous les niveaux et modes.
let configs=0,smallest=Infinity;
for(let n=5;n<=7;n++)for(let mask=1;mask<(1<<(n-1));mask++){
 const lens=Array.from({length:n-1},(_,i)=>i+2).filter((_,i)=>mask&(1<<i));
 for(let level=2;level<=5;level++)for(const strict of [false,true]){
  const d=E.draw(n,lens,strict,level);
  assert.ok(d && d.solutions.size>=2,JSON.stringify({n,lens,level,strict}));
  assert.ok(d.solutions.size===E.solve(d.letters,lens,strict,level).size);
  smallest=Math.min(smallest,d.poolSize);configs++;
 }
}
console.log(configs,'configurations admissibles vérifiées ; plus petite réserve :',smallest);
// Vérifier la somme sur plusieurs longueurs et les mots bonus qui n'entrent pas dans le minimum.
for(const [n,lens,level,strict] of [[5,[3,4],2,false],[6,[4,5],3,true],[7,[2,7],5,false]]){
 const actual=new Set(E.drawPool(n,lens,level,strict));
 const brute=new Set([...new Set(LEXIQUE.map(sig).filter(s=>s.length===n))].filter(s=>E.solve(s,lens,strict,level).size>=2));
 assert.deepEqual(actual,brute);
}
assert.equal(E.solve('abbee',[4],false,2).size,1);
assert.ok(!E.drawPool(5,[4],2,false).includes(sig('abbee')));
// Une graphie absente ne peut jamais être affichée comme une orthographe attestée.
assert.ok(!E.exact.has('pret'));assert.ok(!E.exact.has('rape'));
const v=E.validate('pret',letters,lengths,false,easy,new Map(),new Map(),solutions);
assert.equal(v.type,'valid');assert.equal(v.word,'prêt');assert.ok(v.corrected);assert.ok(E.exact.has(v.word));
const b=E.validate('rape',letters,lengths,false,easy,new Map(),new Map(),solutions);
assert.equal(b.type,'bonus');assert.ok(b.corrected);assert.ok(E.exact.has(b.word));
assert.equal(E.validate('pret',letters,lengths,true,E.solve(letters,lengths,true,2),new Map(),new Map(),strict).type,'error');
for(const fake of ['pàre','râpè','prét','zztz']){
 const n=DefiMoteur.fold(fake),injected=new Map([[n,[fake]]]);
 assert.ok(!E.exact.has(fake));
 assert.equal(E.validate(fake,n,[n.length],false,injected,new Map(),new Map(),injected).type,'error');
}
assert.equal(E.validate('zztz','zztz',[4],true,new Map([['zztz',['zztz']]]),new Map()).type,'error');
for(let level=2;level<=5;level++)for(const mode of [false,true]){
 const d=E.solve(letters,lengths,mode,level);
 for(const variants of d.values())for(const w of variants){
  const r=E.validate(w,letters,lengths,mode,d,new Map());
  assert.equal(r.type,'valid');assert.ok(E.exact.has(r.word));assert.ok(r.variants.every(v=>E.exact.has(v)));
 }
}
console.log('Graphies de référence, accents facultatifs, bonus et refus des mots non référencés : vérifiés.');
