// Browser smoke test. Advance the frame clock for combat, without injecting progress.
const {chromium}=require('playwright-core'), assert=require('node:assert/strict'), path=require('node:path')
const file=require('node:url').pathToFileURL(path.resolve(process.argv[2]||'index.html')).href
;(async()=>{
 const b=await chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'})
 try{
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)})
 p.setDefaultTimeout(5000)
 const click=async k=>{await p.locator('[data-a="'+k+'"]:visible').last().tap()}
 const read=()=>p.evaluate(()=>({n:found(save),eggs:save.eggs,shards:save.shards,team,phase,boss:!!save.book[18],matches:save.matches,duels:save.duels}))
 const snap=async n=>{
 await p.waitForTimeout(210)
 if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,'sky-'+n+'.png'),fullPage:true})
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),n+' overflows')
 }
 const play=async(good=true)=>{
 const battle=await p.evaluate(good=>{
 const raf=requestAnimationFrame,render=drawWorld,clock=performance.now.bind(performance)
 let now=clock(),frames=0
 try{
 window.requestAnimationFrame=()=>0;drawWorld=()=>{};performance.now=()=>now
 lastFrame=now
 while(phase!=='result'&&frames++<2500){
 now+=70
 loop(now)
 if(good&&!replaying){
 if(opportunity&&!qte)tapPrompt()
 if(qte&&(qte.kind==='mash'?(now-qte.start>qte.n*155):(now-qte.start>=qte.target)))tapPrompt()
 }
 if(frames%148===3)render(w,time,.01)
 }
 if(phase!=='result')throw Error('stalled '+phase+' tick '+w.tick)
 return [seed,w.win,w.tick,record.map(v=>v.g).join(''),replaying?'replay':document.querySelector('.loot').textContent]
 }finally{window.requestAnimationFrame=raf;drawWorld=render;delete performance.now;lastFrame=0}
 },good)
 console.log('match',battle)
 return battle[1]
 }
 await p.goto(file)
 assert.equal((await read()).eggs,3)
 await click('sound')
 await click('obj3');await click('close')
 await click('battle');await click('newMix')
 await click('cat1');await click('make')
 await p.reload()
 assert.equal((await read()).n,1)
 await click('lab');await click('life0');await click('obj0')
 assert.equal(await p.locator('[data-a=make]:visible').count(),0)
 await click('newMix');await click('cat2');await click('make')
 await click('newMix');await click('cat0');await click('make')
 await p.locator('[data-a=battle].primary').waitFor()
 assert.deepEqual((await read()).team,[6,3,11])
 await p.evaluate(()=>{seed=7})
 await click('battle');await snap('lobby19')
 await click('chief');await click('atlas');await snap('atlas19')
 await click('battle');await click('go');await click('go');await click('close')
 await play(false)
 let before=await read()
 await click('watch');await play(false);assert.deepEqual(await read(),before)
 for(let i=0;i<8&&!(await read()).eggs;i++){
 await click('retry');await play(false)
 }
 assert((await read()).eggs>0)
 let n=3
 while(n<8){
 if(!(await read()).eggs){
 await click('battle');await click('go');await play()
 if(!(await read()).eggs){await click('retry');await play()}
 }
 await click('newMix')
 await click('make')
 await p.waitForFunction(()=>!hatching&&!!document.querySelector('.moveInfo'))
 n++;assert.equal((await read()).n,n)
 if(n===4){await snap('four19');await click('atlas');await snap('fly19');await click('lab')}
 }
 await p.locator('dialog[open] [data-a=chief]').waitFor()
 await snap('omen19');await click('close')
 await click('atlas');await click('signal');await click('chief');await snap('boss19')
 await click('go');await snap('bossfight19');await play(false)
 for(let i=0;i<14&&!(await read()).boss;i++){
 await click('reset');await click('go');await play()
 }
 console.log(await read());assert((await read()).boss)
 await snap('bosswin19')
 await click('beast');await snap('birth19')
 await click('equip18');await click('bench18-6')
 await click('go');await play()
 const end=await read()
 assert(end.team.includes(18))
 await p.reload();assert.deepEqual((await read()).team,end.team)
 await click('atlas');await snap('after19')
 await click('spec18');await click('manual');await click('restartAsk');await click('restartYes')
 assert.equal((await read()).n,0);assert.equal((await read()).eggs,3)
 assert.deepEqual(errors,[])
 console.log('PASS',end)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
