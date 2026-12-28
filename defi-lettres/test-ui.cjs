const {chromium,devices}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1280,height:850}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route(/https:\/\/fr\.wiktionary\.org\/w\/api\.php\?/, async route=>{
  const word=new URL(route.request().url()).searchParams.get('page');
  const fixture=process.env.WIKI_FIXTURES&&{'râpe':'/tmp/defi-wiki.json','râpé':'/tmp/defi-wiki-r%C3%A2p%C3%A9.json','taper':'/tmp/defi-wiki-taper.json'}[word];
  if(word==='art')return route.abort('failed');
  const json=fixture&&fs.existsSync(fixture)?JSON.parse(fs.readFileSync(fixture,'utf8')):word==='réât'?{error:{code:'missingtitle'}}:{parse:{text:'<div class="mw-parser-output"><h2 id="Français"><span id="fr">Français</span></h2><h3><span class="titredef">Nom commun</span></h3><ol><li>Définition de test : '+word+'<ul><li>Exemple à omettre</li></ul></li></ol><h2 id="Anglais">Anglais</h2><h3><span class="titredef">Nom commun</span></h3><ol><li>Non français</li></ol></div>'}};
  await route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(json)});
 });
 await page.goto('file://'+path.resolve(__dirname,'defi-lettres.html'));
 await page.waitForFunction(()=>!document.querySelector('#start').disabled); assert.ok(await page.locator('#start').isEnabled());assert.ok(await page.locator('#back').isDisabled());
 assert.equal(await page.locator('#hints, #hintBtn, #hintText').count(),0);
 assert.deepEqual(await page.locator('input[name=level]').evaluateAll(es=>es.map(e=>e.value)),['2','3','4','5']);assert.equal(await page.locator('#levelRules tr').count(),4);assert.deepEqual(await page.locator('input[name=letters]').evaluateAll(es=>es.map(e=>e.value)),['5','6','7']);
 await page.screenshot({path:'/tmp/defi-config.png',fullPage:true});
 assert.match(await page.locator('#levelChoices').innerText(),/Primaire/);assert.match(await page.locator('#levelDescription').innerText(),/primaire québécois/);
 const autoTarget=parseInt(await page.locator('#targetCount').innerText());assert.ok(autoTarget>=2);assert.match(await page.locator("#targetReserve").innerText(),/Réserve totale :/);
 await page.locator('#start').click();assert.equal(Number((await page.locator('#score').innerText()).split(' / ')[1]),autoTarget);
 page.once('dialog',async d=>await d.accept());await page.locator('#returnSettings').click();
 await page.locator('input[name=draw][value=manual]').check();
 await page.locator('input[name=length][value="2"]').uncheck();await page.locator('input[name=length][value="3"]').uncheck();
 await page.locator('#manual').fill('ABBEE');
 assert.equal(await page.locator('#targetCount').innerText(),'1 mot à trouver');assert.ok(await page.locator('#start').isDisabled());assert.match(await page.locator('#targetHelp').innerText(),/au moins 2 mots/);
 await page.locator('input[name=length][value="2"]').check();await page.locator('input[name=length][value="3"]').check();await page.locator('#manual').fill('PARTE');
 await page.locator('input[name=length][value="5"]').check();
 let last=0;
 for(let level=2;level<=5;level++){await page.locator('input[name=level][value="'+level+'"]').check();const n=parseInt(await page.locator('#targetCount').innerText());assert.ok(n>=last);last=n;}
 assert.equal(last,37);assert.ok((await page.locator('#targetBreakdown').innerText()).includes('5 lettres : 6'));
 await page.locator('input[name=level][value="2"]').check();const easy=parseInt(await page.locator('#targetCount').innerText());assert.ok(easy<37);
 await page.locator('#start').click();assert.equal(Number((await page.locator('#score').innerText()).split(' / ')[1]),easy);
 await page.locator('#entry').fill('réât');await page.locator('#entry').press('Enter');assert.ok((await page.locator('#feedback').innerText()).includes('Mot bonus'));
 assert.equal(await page.locator('#bonusCount').innerText(),'1');
 assert.equal(await page.locator('#score').innerText(),'0 / 12');assert.equal(await page.locator('#errors').innerText(),'0');
 assert.ok(await page.locator('#bonusWords').getByRole('button',{name:'Définition : réât',exact:true}).isVisible());
 await page.locator('#entry').fill('rape');await page.locator('#entry').press('Enter');assert.equal(await page.locator('#bonusCount').innerText(),'2');assert.match(await page.locator('#feedback').innerText(),/Graphie du lexique : râpe/);
 await page.locator('#entry').fill('râpé');await page.locator('#entry').press('Enter');assert.ok((await page.locator('#feedback').innerText()).includes('déjà'));assert.equal(await page.locator('#bonusCount').innerText(),'2');
 for(const w of ['par','ta','art','rat','part','et','te','pâte','tape','pret','rate','taper']){await page.locator('#entry').fill(w);await page.locator('#entry').press('Enter');}
 assert.equal(await page.locator('#score').innerText(),'12 / 12');assert.ok(await page.locator('#entryArea').isVisible());assert.equal(await page.locator('#hintBtn').count(),0);
 await page.locator('#entry').fill('are');await page.locator('#entry').press('Enter');assert.equal(await page.locator('#bonusCount').innerText(),'3');assert.equal(await page.locator('#pct').innerText(),'100 %');
 await page.screenshot({path:'/tmp/defi-bonus.png',fullPage:true});await page.locator('#finish').click();
 assert.ok((await page.locator('#resultDetails').innerText()).includes('3 mot(s) bonus'));await page.locator('#settings').click();
 assert.equal(await page.locator('#history tbody tr').count(),1);assert.equal(await page.locator('#history tbody tr td').nth(5).innerText(),'3');
 await page.locator('input[name=level][value="5"]').check();assert.equal(parseInt(await page.locator('#targetCount').innerText()),37);
 await page.locator('#start').click(); assert.equal((await page.locator('#tiles').innerText()).replace(/\s/g,''),'PARTE');
 for(const word of ['part','pare','tare','par','râpe','art','prêt','rapt','raté']){
  await page.locator('#entry').fill(word);await page.locator('#entry').press('Enter');assert.ok((await page.locator('#feedback').innerText()).includes('Bravo'));
 }
 assert.equal((await page.locator('#score').innerText()).split(' / ')[0],'9');
 await page.locator('#entry').fill('paré');await page.locator('#entry').press('Enter');assert.ok((await page.locator('#feedback').innerText()).includes('déjà'));
 await page.locator('#entry').fill('tarte');await page.locator('#entry').press('Enter');assert.equal(await page.locator('#errors').innerText(),'1');assert.match(await page.locator('#feedback').innerText(),/La lettre T est utilisée trop de fois/);
 await page.locator('#rulesBtn').click();assert.ok(await page.locator('#rules').isVisible());assert.ok(await page.locator('#technicalRules').isVisible());assert.equal(await page.locator('#technicalRules tbody tr').count(),6);assert.match(await page.locator('#technicalRules').innerText(),/Navigation privée : à éviter/);const clock=await page.locator('#clock').innerText();await page.waitForTimeout(1300);assert.equal(await page.locator('#clock').innerText(),clock);await page.locator('#closeRules').click();
 await page.locator('#accepted').getByRole('button',{name:'Définition : râpe',exact:true}).click();
 await page.locator('#definitionContent li').first().waitFor();assert.ok(await page.locator('#definition').isVisible());
 assert.ok(!(await page.locator('#definitionContent').innerText()).includes('Non français'));
 assert.ok(!(await page.locator('#definitionContent').innerText()).includes('Exemple à omettre'));
 const defClock=await page.locator('#clock').innerText();await page.waitForTimeout(1300);assert.equal(await page.locator('#clock').innerText(),defClock);
 await page.locator('#definitionChoices').getByRole('button',{name:'râpé',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('#definitionTitle').textContent.includes('râpé')&&document.querySelector('#definitionContent li'));
 await page.screenshot({path:'/tmp/defi-definition.png'});await page.locator('#closeDefinition').click();
 assert.equal((await page.locator('#score').innerText()).split(' / ')[0],'9');
 await page.locator('#accepted').getByRole('button',{name:'Définition : art',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#definitionStatus').textContent.includes('n’a pas pu'));
 assert.ok((await page.locator('#definitionLink').getAttribute('href')).includes('/art#'));await page.locator('#closeDefinition').click();
 page.once('dialog',async d=>await d.dismiss());await page.locator('#returnSettings').click();assert.ok(await page.locator('#game').isVisible());
 assert.equal(await page.locator('#hintBtn, #hintText').count(),0);
 await page.screenshot({path:'/tmp/defi-jeu.png',fullPage:true});
 await page.locator('#finish').click();assert.ok(await page.locator('#missedSection').isVisible());assert.ok((await page.locator('#resultDetails').innerText()).includes('9 sur'));assert.doesNotMatch(await page.locator('#resultDetails').innerText(),/indice/i);
 await page.locator('#missed').getByRole('button',{name:'Définition : taper',exact:true}).click();await page.locator('#definitionContent li').first().waitFor();await page.locator('#closeDefinition').click();
 await page.locator('#missed').getByRole('button',{name:'Définition : réât',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#definitionStatus').textContent.includes('Aucune entrée'));assert.match(await page.locator('#lexiconStatus').innerText(),/graphie présente/);await page.locator('#closeDefinition').click();
 await page.screenshot({path:'/tmp/defi-resultat.png',fullPage:true});await page.locator('#settings').click();assert.ok((await page.locator('#history').innerText()).includes('PARTE'));
 await page.locator('input[name=length][value="2"]').uncheck();await page.locator('input[name=length][value="3"]').uncheck();await page.locator('input[name=length][value="4"]').uncheck();
 await page.locator('#start').click();assert.ok(await page.locator('#game').isVisible());await page.locator('#entry').fill('part');await page.locator('#entry').press('Enter');assert.ok((await page.locator('#feedback').innerText()).includes('longueur'));
 page.once('dialog',async d=>await d.accept());await page.locator('#returnSettings').click();
 assert.ok(await page.locator('#setup').isVisible());assert.equal(await page.locator('#history tbody tr').count(),2);
 assert.equal(await page.locator('input[name=length]:checked').count(),1);
 await page.locator('#start').click();await page.locator('#finish').click();await page.locator('#settings').click();
 assert.equal(await page.locator('#history tbody tr').count(),3);
 await page.evaluate(()=>{const k='thierry.defi-lettres.v1.history',h=JSON.parse(localStorage.getItem(k));h.push({date:'2026-12-25T12:00:00Z',letters:'parte',score:11,total:11,bonus:0,pct:100,used:10,settings:{level:2}});localStorage.setItem(k,JSON.stringify(h));});
 await page.reload();await page.waitForFunction(()=>!document.querySelector('#start').disabled);assert.match(await page.locator('#history').innerText(),/2 \(ancien\)/);assert.match(await page.locator('#record').innerText(),/non comparés/);
 await page.setViewportSize({width:768,height:1024});await page.screenshot({path:'/tmp/defi-ipad.png',fullPage:true});
 assert.deepEqual(errors,[]);
 // Un cycle de tirages reste distinct même en revenant aux paramètres et en rechargeant la page.
 for(const device of ['iPhone 13 Mini','iPad (gen 7)','iPad (gen 7) landscape']){
  const context=await browser.newContext({...devices[device]});
  const mobile=await context.newPage(),mobileErrors=[];mobile.on('pageerror',e=>mobileErrors.push(e.message));
  const url='file://'+path.resolve(__dirname,'defi-lettres.html');
  await mobile.goto(url);await mobile.waitForFunction(()=>!document.querySelector('#start').disabled);
  const checkFit=async()=>assert.ok(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),device+' : débordement horizontal');
  const configure=async()=>{
   await mobile.locator('input[name=letters][value="5"]').check();
   await mobile.locator('input[name=length][value="2"]').uncheck();
   await mobile.locator('input[name=length][value="3"]').uncheck();
   await mobile.locator('input[name=level][value="2"]').check();
   assert.match(await mobile.locator('#targetReserve').innerText(),/1[\s\u00a0\u202f]?079 tirages différents/);
  };
  await configure();await checkFit();
  await mobile.screenshot({path:'/tmp/defi-v18-'+device.replace(/[^a-z0-9]+/gi,'-')+'-parametres.png',fullPage:true});
  const seen=new Set();
  for(let i=0;i<5;i++){
   if(i===3){await mobile.reload();await mobile.waitForFunction(()=>!document.querySelector('#start').disabled);await configure();}
   const target=parseInt(await mobile.locator('#targetCount').innerText());assert.ok(target>=2);
   await mobile.locator('#start').tap();await checkFit();
   const letters=(await mobile.locator('#tiles').innerText()).replace(/\s/g,'').split('').sort().join('');
   assert.ok(!seen.has(letters));seen.add(letters);
   assert.equal(Number((await mobile.locator('#score').innerText()).split(' / ')[1]),target);
   await mobile.locator('#tiles .tile').first().tap();assert.equal((await mobile.locator('#entry').inputValue()).length,1);
   const answer=await mobile.evaluate(()=>{const m=DefiMoteur.init(LEXIQUE,TIRAGES,NIVEAUX),letters=[...document.querySelectorAll('.tile')].map(t=>t.textContent.toLowerCase()).join('');return [...m.solve(letters,[4],false,2).values()][0][0];});
   await mobile.locator('#entry').fill(answer);await mobile.getByRole('button',{name:'Vérifier',exact:true}).tap();
   assert.ok((await mobile.locator('#score').innerText()).startsWith('1 /'));
   if(i===0)await mobile.screenshot({path:'/tmp/defi-v18-'+device.replace(/[^a-z0-9]+/gi,'-')+'-jeu.png',fullPage:true});
   if(await mobile.locator('#finish').isVisible())await mobile.locator('#finish').tap();
   await mobile.locator('#settings').tap();await checkFit();
  }
  await mobile.locator('#rulesBtn').tap();assert.ok(await mobile.locator('#rules').isVisible());assert.ok(await mobile.locator('#technicalRules').isVisible());assert.ok(await mobile.locator('#rules').evaluate(d=>d.scrollWidth<=d.clientWidth+2));await mobile.locator('#closeRules').tap();
  assert.deepEqual(mobileErrors,[]);await context.close();console.log('Tests tactiles et format écran :',device,'réussis.');
 }

 const integration=await browser.newPage();
 await integration.route('https://portail-test.invalid/**',async route=>{
  const url=new URL(route.request().url());
  if(url.pathname==='/version.json')return route.fulfill({json:{pages:{'defi-lettres/defi-lettres.html':{build:'20261228-01',integrated:true}}}});
  if(url.pathname==='/index.html')return route.fulfill({contentType:'text/html',body:'<h1>Portail test</h1>'});
  const name=url.pathname.split('/').pop();
  const file=path.resolve(__dirname,name);
  if(!fs.existsSync(file))return route.abort();
  return route.fulfill({path:file,contentType:name.endsWith('.js')?'application/javascript':'text/html'});
 });
 await integration.goto('https://portail-test.invalid/defi-lettres/defi-lettres.html');
 await integration.waitForFunction(()=>!document.querySelector('#back').disabled);
 await integration.locator('#back').click();assert.ok((await integration.locator('h1').innerText()).includes('Portail test'));
 await browser.close();console.log('Tests navigateur : réussite (configuration, saisie, erreurs, doublons, absence des indices, rappel et pause, résultats, historique, longueur, retour aux paramètres, définitions, variantes, pause et secours réseau, difficulté, objectif réservé et décompte par longueur, bonus et accès conditionnel au portail).');
})().catch(e=>{console.error(e);process.exit(1);});
