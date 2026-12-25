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
assert.ok(E.validate('réât',letters,lengths,false,easy,new Map()).message.includes('niveau choisi'));
for(let n=4;n<=7;n++)for(const lens of [[2],[3],[4],[n],Array.from({length:n-1},(_,i)=>i+2)])for(const strict of [false,true])for(let level=1;level<=5;level++){
 const d=E.draw(n,lens,strict,level);assert.equal(d.letters.length,n);assert.ok(d.solutions.size);for(const [key,variants] of d.solutions){assert.ok(lens.includes(DefiMoteur.fold(key).length));for(const w of variants)assert.ok(E.minLevel.get(w)<=level);}
}
console.log('Tests moteur réussis :',found.size,'mots du joueur,',9/solutions.size*100,'%');
console.log([...solutions.values()].map(v=>v.join('/')).sort().join(', '));
