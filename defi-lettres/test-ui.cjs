const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1280,height:850}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('file://'+path.resolve(__dirname,'defi-lettres.html'));
 await page.locator('#start').waitFor(); assert.ok(await page.locator('#start').isEnabled());
 await page.screenshot({path:'/tmp/defi-config.png',fullPage:true});
 await page.locator('input[name=draw][value=manual]').check();await page.locator('#manual').fill('PARTE');
 await page.locator('input[name=length][value="5"]').check();
 await page.locator('#start').click(); assert.equal((await page.locator('#tiles').innerText()).replace(/\s/g,''),'PARTE');
 for(const word of ['part','pare','tare','par','râpe','art','prêt','rapt','raté']){
  await page.locator('#entry').fill(word);await page.locator('#entry').press('Enter');assert.ok((await page.locator('#feedback').innerText()).includes('Bravo'));
 }
 assert.equal((await page.locator('#score').innerText()).split(' / ')[0],'9');
 await page.locator('#entry').fill('paré');await page.locator('#entry').press('Enter');assert.ok((await page.locator('#feedback').innerText()).includes('déjà'));
 await page.locator('#entry').fill('tarte');await page.locator('#entry').press('Enter');assert.equal(await page.locator('#errors').innerText(),'1');
 await page.locator('#rulesBtn').click();assert.ok(await page.locator('#rules').isVisible());const clock=await page.locator('#clock').innerText();await page.waitForTimeout(1300);assert.equal(await page.locator('#clock').innerText(),clock);await page.locator('#closeRules').click();
 await page.locator('#hintBtn').click();assert.ok((await page.locator('#hintText').innerText()).includes('Indice'));
 await page.screenshot({path:'/tmp/defi-jeu.png',fullPage:true});
 await page.locator('#finish').click();assert.ok(await page.locator('#missedSection').isVisible());assert.ok((await page.locator('#resultDetails').innerText()).includes('9 sur'));
 await page.screenshot({path:'/tmp/defi-resultat.png',fullPage:true});await page.locator('#settings').click();assert.ok((await page.locator('#history').innerText()).includes('PARTE'));
 await page.locator('input[name=length][value="2"]').uncheck();await page.locator('input[name=length][value="3"]').uncheck();await page.locator('input[name=length][value="4"]').uncheck();
 await page.locator('#start').click();assert.ok(await page.locator('#game').isVisible());await page.locator('#entry').fill('part');await page.locator('#entry').press('Enter');assert.ok((await page.locator('#feedback').innerText()).includes('longueur'));
 await page.locator('#finish').click();await page.locator('#settings').click();
 await page.setViewportSize({width:768,height:1024});await page.screenshot({path:'/tmp/defi-ipad.png',fullPage:true});
 assert.deepEqual(errors,[]);await browser.close();console.log('Tests navigateur : réussite (configuration, saisie, erreurs, doublons, indices, rappel et pause, résultats, historique, longueur).');
})().catch(e=>{console.error(e);process.exit(1);});
