const sheet=$('sheet'),pop=$('bubble'),slots=$('slots')
const icon=n=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="'+(['bolt','play'].includes(n)?'currentColor':'none')+'" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="'+({
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 11v6 M12 7h.01',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 4 2.9Q12 12 12 14M12 17h.01',
 sound:'M3 9h4l5-5v16l-5-5H3z M16 8q4 4 0 8 M19 5q7 7 0 14',
 mute:'M3 9h4l5-5v16l-5-5H3z M16 9l6 6 M22 9l-6 6',
 bolt:'M14 2L4 14h7l-1 8 10-13h-7z',play:'M6 3l14 9-14 9z',close:'M5 5l14 14M5 19 19 5',swap:'M3 8h17l-5-5M21 16H4l5 5',
 book:'M12 6Q7 3 2 5v15q6-2 10 0 4-2 10 0V5q-6-2-10 1v14',
 move:'M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3',pause:'M8 5v14M16 5v14'
 })[n]+'"/></svg>'
const el=a=>document.querySelector('[data-a="'+a+'"]'),button=(a,t,cls='')=>'<button data-a="'+a+'" class="'+cls+'">'+t+'</button>',pic=id=>'<img draggable="false" alt="'+catalog[id][0]+'" src="'+shot[id]+'">'
el('help').innerHTML=icon('help');el('sound').innerHTML=icon('sound');el('guide').innerHTML=icon('book')+'技能图鉴'
$('flags').innerHTML=[0,1].map(i=>'<g transform="translate('+i*800+' 0) scale('+(1-2*i)+' 1)">'+[0,1,2,3,4,5].map((n)=>'<path transform="translate('+(5+n*36)+' '+(14+23*n-2.44*n*n)+') rotate('+(31-n*8)+')" d="M0 0H26L12 35Z" fill="'+['#ff6c80','#fff7da','#ffda40'][n%3]+'"/>').join('')+'</g>').join('')
let team=save.squad.slice(),pos=save.partyPos||startPos(),seed=1+Math.floor(Math.random()*100000),w,phase='home',time=0,delay=0,dr,rot,angle=-.34,showID=null,acc=0,lastFrame=0,demoID,back,press,suppress=0,hover=0
if(save.audio===false){audio=false;el('sound').innerHTML=icon('mute')}
Object.assign(options,save.options||{})
function storeTeam(){save.partyPos=pos;save.audio=audio;save.options={...options};if(team.length===3)save.squad=team.slice();persist()}
function textAt(e,v){if(e.textContent!==String(v))e.textContent=v}
function toggles(){
 return switches.map(([k,v])=>'<button data-a="toggle'+k+'" aria-pressed="'+!!options[k]+'"><i></i>'+v+'</button>').join('')
}
function refreshSwitches(){
 $('switches').innerHTML=toggles()
 if($('controls'))$('controls').innerHTML=toggles()
 
}
let elapsed=0,pausedAt=0
function update(dt=0){
 const live=s=>w.pets.filter(p=>p.side===s&&!p.dead).length
 textAt($('our'),live(0));textAt($('opp'),live(1));textAt($('timer'),phase==='lobby'?'VS':phase==='demo'?'试':Math.max(0,Math.ceil(BATTLE.limit-w.t)))
 if(bossMode&&phase!=='demo'){
 const enemy=w.pets[3],pct=enemy.dead?0:Math.max(0,Math.ceil(enemy.hp*100/enemy.s.hp))
 $('bossMeter').style.setProperty('--hp',pct+'%')
 textAt($('bossMeter').firstChild,'熔冠暴君  '+pct+'%')
}
 if(phase!=='fight'&&phase!=='end')return
 for(let p of w.pets.slice(0,3)){
  let card=slots.children[p.i],ready=available(w,p)
  let state=p.dead?(p.reason==='hp'?'被击倒':'已出界'):p.uses>=ENERGY.max?'已用完':p.ready>w.t?Math.ceil(p.ready-w.t)+' 秒':p.energy<100?'充能 '+Math.floor(p.energy)+'%':ready?labels[kindOf(p.id)]+' · 放招':'受控中'
  card.classList.toggle('ready',ready||qte?.p===p);card.classList.toggle('used',p.dead||p.uses>=ENERGY.max)
  card.style.setProperty('--pct',(p.dead?0:p.energy)+'%')
  textAt(card.querySelector('b'),ready||qte?.p===p?catalog[p.form][0]:state)
  textAt(card.querySelector('.stock'),p.dead?'':('●'.repeat(2-p.uses)+'○'.repeat(p.uses)))
 }
 suggest(dt)
 if(phase!=='fight')return
 textAt($('heading'),replaying?'本局回放':qte?'战场慢放':'点头像选招')
 textAt(el('change'),qte?'点擂台任意位置':replaying?'按原时机播放':'每只最多 2 次')
 textAt($('stats'),replaying?'回放中':'完美连击 × '+streak)
 const enemy=w.pets.find(p=>p.charge&&!p.dead),line=$('hint').firstChild
 let str=w.t<BATTLE.shrinkAt-2?(options.tips?'等高亮，也可主动点头像':'点亮起的头像放大招'):w.t<BATTLE.shrinkAt?'即将缩圈！':'擂台缩小中 · 小心边缘'
 if(enemy)str=catalog[enemy.form][0]+'蓄力中！'
 else if(fx.some(f=>f.type==='parry'))str='守护伞 · 弹开攻击！'
 else if(fx.some(f=>f.type==='break'))str='抓取成功 · 对方大招被打断！'
 else {
  const last=w.pets.slice(0,3).filter(p=>p.used&&w.t-p.castAt>.83&&w.t-p.castAt<2.58).sort((a,b)=>b.castAt-a.castAt)[0]
  if(last)str=catalog[last.form][2]+' · '+resultLine(last)
 }
 if(replaying)str='回放中 · '+(enemy?catalog[enemy.form][2]+' 蓄力':'已跳过操作等待')
 line.classList.toggle('danger',!!enemy)
 textAt(line,str)
}
function training(){return phase==='demo'}
function practiceTips(id){
 const kind=kindOf(id),cut=tiers[practiceLevel][kind]
 const goal=kind==='mash'?'2.6 秒内连续点擂台':kind==='quick'?'等变绿再点，抢点会落空':'等金圈和白圈重合，点一下擂台'
 return '<div class="drill"><h2>'+catalog[id][0]+' · '+catalog[id][2]+'</h2><p>'+goal+'</p>'+button('repeat','开始试招','primary')+'<div class="totals">'+cut.map((v,i)=>'<span class="rank'+(i+1)+'">'+gradeNames[i+1]+'<b>'+(kind==='ring'?'±':'')+v+(kind==='mash'?' 下':' ms')+'</b></span>').join('')+'</div></div>'
}
function layout(){
 resetCue()
 document.body.dataset.view=phase
 $('bossMeter').hidden=!(bossMode&&phase!=='demo')
 $('combat').classList.toggle('boss',!$('bossMeter').hidden)
 let lobby=phase==='lobby',demo=phase==='demo'
 $('ranks').innerHTML=lobby?battleSelector():training()?'<div class="practice">'+[0,1].map(i=>'<button data-a="try'+i+'" aria-pressed="'+(practiceLevel===i)+'">'+(i?'第二招 · 进阶':'第一招 · 标准')+'</button>').join('')+'</div>':demo?'':'<div class="liveMode"><b>实时操控</b><span id="stats"></span></div>'
 $('score').classList.toggle('compact',!lobby&&!demo)
 slots.classList.toggle('fighting',!lobby&&!demo)
 $('heading').textContent=lobby?(bossMode?'神兽挑战':'出战小队'):demo?(training()?'单招练习':'招式演示'):replaying?'本局回放':'点头像选招'
 el('change').innerHTML=lobby?icon('swap')+'更换队员':demo?'换个招式':replaying?'按原时机播放':'每只最多 2 次'
 el('change').disabled=!(lobby||demo)
 $('hint').innerHTML=lobby?'<span>'+icon('move')+'拖动我方布阵</span>'+button('foes','查看对手'):'<span>'+(demo?(training()?instruction(w.pets[0]):catalog[demoID][2]+' · 慢放'):'血量越低，越容易被击飞')+'</span>'
 slots.innerHTML=training()?practiceTips(demoID):demo?'<div class="demoText"><h2>'+catalog[demoID][0]+' · '+catalog[demoID][2]+'</h2><p>'+catalog[demoID][3]+'</p><div class="tip">'+catalog[demoID][4]+'</div>'+button('repeat','再看一次','alt')+'</div>':team.map((id,i)=>'<div class="card" style="--tone:'+['#d9f7ff','#ffe8d6','#f5e3ff'][i]+'">'+button('unit'+i,pic(id)+'<span><b>'+catalog[id][0]+'</b><small>'+icon('bolt')+catalog[id][2]+'</small></span>','who')+button('detail'+id,icon('info')+'说明','detail')+(lobby?'<i class="kind '+kindOf(id)+'">'+labels[kindOf(id)]+'</i>':'<i class="energy"></i><i class="stock"></i>')+'</div>').join('')
 el('go').innerHTML=lobby?icon('play')+(bossMode?'挑战熔冠暴君':'开始对战'):demo?'返回布阵':icon('pause')+'暂停'
 el('go').className=lobby?'primary':'alt'
 $('word').textContent='';update()
}
function resetCamera(){
 $('cyanCast').hidden=$('redCast').hidden=true
 camZoom=1;focusX=focusY=0
}
function init(fight=false,replay=false){
 if(team.length!==3){home('lab');return}
 combatView();window.scrollTo(0,0)
 if(!replay)resultPaid=false
 if(!fight)FOES=bossMode?[18]:opponents()
 resetCamera()
 replaying=replay;playIndex=0
 elapsed=0;if(!replay)record=[]

 close();w=world(1,team,FOES,pos,seed,bossMode?1:0,visual);phase=fight?'fight':'lobby'
 acc=freeze=shake=delay=0;fx=[];dr=null;layout();storeTeam()
 if(fight){delay=.63;$('word').textContent='开战！';sound(2)}
}
function demo(id){
 if(id!==demoID||phase!=='demo')practiceLevel=0
 resetCamera();replaying=false;
 close();demoID=id;phase='demo'
 const allies=[id,...baseIDs.filter(x=>x!==id).slice(0,2)]
 w=world(1,allies,[5,3,11],[[0,115],[-188,112],[188,112]],78,1,visual)
 for(let p of w.pets){p.bot=Infinity;p.cd=10;p.ready=.35;p.stun=.49;if(p.side){p.y=-144;if(p.i===1)p.y=-68}}

 acc=delay=freeze=shake=0;fx=[];record=[];layout()
 if(training()){
  for(const p of w.pets){p.stun=0;p.ready=0;if(!p.side&&roleOf(id)===2)p.hp-=30}
  w.pets[0].y=64
  drawWorld(w,time,.016)
 }
}
function close(){if(sheet.open){if(qte)qte.start+=performance.now()-pausedAt;sheet.close()}showID=null;rot=null;pop.hidden=true;lastFrame=0}
function openSheet(title,html,cb='close'){
 showID=null;rot=null;pop.hidden=true;clearTimeout(hover);press=null
 sheet.innerHTML='<div class="row"><h2>'+title+'</h2>'+button(cb,icon('close'),'close')+'</div>'+html
 sheet.querySelector('.close').ariaLabel='关闭'
 if(!sheet.open){pausedAt=performance.now();sheet.showModal()}
 sheet.scrollTop=0
}
function unitSheet(id,from='close'){
 let [name,base,skill,desc,tips]=catalog[id],inTeam=team.indexOf(id),allowed=phase==='lobby'&&knows(save,id)
 openSheet(name+' · '+SPEC[roleOf(id)].role,'<div class="pedestal"><div id="mount"></div>'+base+'　·　左右拖动旋转</div><h2>'+skill+'</h2><p>'+desc+'</p><div class="tip">'+tips+'</div><small>'+(SPEC[roleOf(id)].ranged?'远程':'近战')+'　·　重量 '+Math.round(SPEC[roleOf(id)].mass*100)+'　·　最多两次　·　'+(!knows(save,id)?'自动蓄力':labels[kindOf(id)])+'</small><div class="bar">'+((phase==='lobby'||phase==='demo')&&knows(save,id)?button('demo'+id,'单独试招','alt'):'')+button(allowed&&inTeam===-1?'replace'+id:from,allowed&&inTeam===-1?'换上场':phase==='fight'?'继续对战':'返回','primary')+'</div>',from)
 showID=id;angle=-.36;viewCanvas.hidden=false;$('mount').append(viewCanvas)
}
function choices(ids,op){
 return '<div class="pool">'+ids.map(id=>button(op+id,pic(id)+catalog[id][0]+(!['opponent','guideItem'].includes(op)&&team.includes(id)?'<i>已上场</i>':''),team.includes(id)?'on':'')).join('')+'</div>'
}
function guide(foes=false){
 const cb=foes?'opponent':'guideItem'
 openSheet(foes?'对手小队':'技能图鉴','<p>点头像查看模型和招式。'+(phase==='fight'?'战斗已暂停。':'可单独试招。')+'</p>'+(foes?'':'<h3>我方候选</h3>'+choices(IDS.filter(id=>knows(save,id)),cb)+'<h3>对手</h3>')+choices(FOES,cb))
}
function choose(slot=-1){
 back=slot
 openSheet('更换队员','<p>'+(slot<0?'点选替补，再指定换下的队员。':'替换 '+catalog[team[slot]][0]+'，也可以交换站位。')+'</p>'+choices(IDS.filter(id=>knows(save,id)),'pick')+button('close','完成','primary'))
}
function replace(id){
 openSheet('换上'+catalog[id][0],'<p>选择要换下的队员</p>'+choices(team,'drop'+id+'-'))
}
function help(){
 openSheet('实时操控 · 判定规则','<p>点「发动」或亮起的头像后，擂台会以五分之一速度继续战斗。点擂台任意位置，或按空格键。错过推荐保留能量，主动发动后失误会消耗一次大招。</p><div class="totals">'+gradeNames.map((s,i)=>'<span class="rank'+i+'">'+s+'<b>'+Math.round(100*powers[i])+'%</b></span>').join('')+'</div><h3>同一只的第二招更难</h3><p>下面记录每档的最低连点数或最大时间误差。每格依次是第一招和第二招。</p><table><thead><tr><th>判定</th><th>连点次数</th><th>变绿后</th><th>合圈误差</th></tr></thead><tbody>'+gradeNames.slice(1).map((s,i)=>'<tr><th>'+s+'</th>'+['mash','quick','ring'].map(k=>'<td>'+tiers[0][k][i]+' / '+tiers[1][k][i]+'</td>').join('')+'</tr>').join('')+'</tbody></table><p>连点限时 2.6 秒。变绿后越快点击越好，抢点会落空。合圈时看金圈靠近白圈，也可以看指针进入金色区。时间单位为毫秒。</p><h3>怎么获胜</h3><p>我方每只最多放两次大招。击倒对方或将其推出场。第 16 秒开始缩圈。普通战到第 40 秒先比存活数，再比剩余血量比例总和。神兽战须在 40 秒内击败首领，首领可以多次喷发。</p>'+button('close','知道了','primary'))
}
function pause(){
 openSheet('已暂停','<p>点头像查看能力。也可切换演出，继续后生效。</p>'+choices(team,'detail')+'<div id="controls" style="margin-top:12px">'+toggles()+'</div>'+button('close','继续对战','primary')+button('retry','同局重试','alt')+button('reset','返回布阵','alt'))
}
function result(){
 phase='result'
 const captured=!replaying&&!resultPaid&&bossMode&&!save.book[18]&&w.win===0
 let payout=''
 if(!replaying&&!resultPaid){
  resultPaid=true;payout=prize(save,w.win,bossMode);persist();resources()
 }
 const foes=w.pets.slice(3),count=v=>foes.filter(p=>p.reason===v).length
 const detail=w.pets.slice(0,3).map(p=>{
  const own=record.filter(r=>r.i===p.i)
  return '<div>'+pic(p.form)+catalog[p.form][0]+'<small>'+p.uses+' 次</small><b>'+(own.map(r=>gradeNames[r.g]).join(' / ')||'未释放')+'</b></div>'
 }).join('')
 const action=captured?button('beast','查看神兽 · 加入小队','primary'):w.win===0&&!bossMode||!bossMode&&save.eggs>0?button('newMix','去融合新物种','primary'):button('retry','再战一场','primary')
 const extra=replaying?'回放不结算奖励':payout
 openSheet(replaying?'回放结束':captured?'熔冠岛 · 挑战成功':bossMode?'神兽挑战':'普通对战','<div class="result"><h2>'+['胜利！','惜败','平局'][w.win]+'</h2><div class="loot">'+(captured?pic(18):token(bossMode?'boss':save.eggs?'egg':'shell'))+extra+'</div><p>融合蛋 × '+save.eggs+'　·　蛋壳 '+save.shards+'/2</p><small>战斗 '+w.t.toFixed(1)+' 秒 · 击倒 '+count('hp')+' 只 · 出界 '+count('edge')+' 只</small></div><div class="summary">'+detail+'</div><div class="totals">'+gradeNames.map((s,i)=>'<span class="rank'+i+'">'+s+'<b>'+record.filter(r=>r.g===i).length+'</b></span>').join('')+'</div>'+action+'<div class="bar">'+button('watch','看回放','alt')+button('reset','调整小队','alt')+'</div>'+(!bossMode&&save.eggs?button('again','再战一场','alt'):button('lab','回实验室','alt')),'reset')
}
function act(k){
 if(homeAction(k))return
 if(k==='try0'||k==='try1'){practiceLevel=Number(k.at(-1));demo(demoID);return}
 const n=+k.replace(/\D/g,'')
 if(k.startsWith('toggle')){let v=k.slice(6);options[v]=!options[v];storeTeam();refreshSwitches();if(phase==='fight')update();return}

 if(k==='watch'){init(true,true);return}
 
 if(k==='retry'){init(true);return}
 if(k==='sound'){audio=!audio;el(k).innerHTML=icon(audio?'sound':'mute');storeTeam();return}
 if(k==='reset'){if(phase==='result'){seed+=19}init();return}
 if(k==='close'){close();return}
 if(k==='again'){seed+=19;FOES=bossMode?[18]:opponents();init(true);return}
 if(phase==='end'||phase==='result')return
 if(k==='guide'||k==='foes'){guide(k==='foes');return}
 if(k==='help'){help();return}
 if(k==='go'){if(phase==='fight')pause();else init(phase==='lobby');return}
 if(k==='change'){if(phase==='demo')guide();else if(phase==='lobby')choose();return}
 if(k==='repeat'){
  demo(demoID)
  if(training()){requestSkill(w.pets[0]);el('repeat').textContent='再练一次';textAt(el('change'),'换个招式');el('change').disabled=false}
  return
 }
 if(k.startsWith('demo')){demo(n);return}
 if(k.startsWith('guideItem')||k.startsWith('opponent')){unitSheet(n,phase==='fight'?'close':k.startsWith('guideItem')?'guide':'foes');return}
 if(k.startsWith('detail')){unitSheet(n);return}
 if(k.startsWith('unit')){
 if(phase==='lobby')choose(n)
 else if(phase==='fight'&&!replaying){requestSkill(w.pets[n]);update();pop.hidden=true}
 return
 }
 if(k.startsWith('replace')){replace(n);return}
 if(k.startsWith('drop')){let [a,b]=k.slice(4).split('-').map(Number);team[team.indexOf(b)]=a;init();return}
 if(k.startsWith('pick')){
 const other=team.indexOf(n)
 if(back===-1){if(other<0)replace(n);else choose(other)}
 else {if(other>=0)team[other]=team[back];team[back]=n;init()}
 }
}

function unlock(){
 try{if(!ac)ac=new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume()}catch(e){}
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-a]');if(!b)return
 if(b.classList.contains('who')&&performance.now()<suppress)return
 unlock();clearTimeout(hover);pop.hidden=true
 act(b.dataset.a);if(phase!=='fight')sound('click')
})
slots.onpointerdown=e=>{
 const b=e.target.closest('.who');if(!b||qte)return
 clearTimeout(press);suppress=0;let i=+b.dataset.a.slice(4)
 press=setTimeout(()=>{suppress=performance.now()+900;unitSheet(team[i])},430)
}
slots.oncontextmenu=e=>e.preventDefault()
document.addEventListener('pointerup',()=>{clearTimeout(press);rot=null})
document.addEventListener('pointercancel',()=>{clearTimeout(press);rot=null})
slots.onpointerover=e=>{
 if(e.pointerType!=='mouse'||sheet.open||phase==='demo')return
 const b=e.target.closest('.card');if(!b||b.contains(e.relatedTarget))return
 const id=team[[...slots.children].indexOf(b)],a=catalog[id]
 clearTimeout(hover)
 hover=setTimeout(()=>{
 if(sheet.open||qte||opportunity||!b.isConnected)return
 pop.innerHTML='<b>'+a[0]+' · '+a[2]+'</b>'+a[3]+'<small>'+a[4]+'</small>'
 pop.hidden=false
 let r=b.getBoundingClientRect();if(phase==='fight'&&innerWidth>=800)r={left:r.left+286,top:Math.max(10,r.top-pop.offsetHeight-7)}
 pop.style.left=clip(r.left-285,8,innerWidth-285)+'px'
 pop.style.top=clip(r.top+(r.left<285?-pop.offsetHeight-9:0),8,innerHeight-pop.offsetHeight-8)+'px'
 },phase==='fight'?630:240)
}
slots.onpointerout=e=>{let b=e.target.closest('.card');if(b&&!b.contains(e.relatedTarget)){clearTimeout(hover);pop.hidden=true}}
sheet.oncancel=e=>{e.preventDefault();phase==='result'?init():close()}
viewCanvas.onpointerdown=e=>{rot=[e.clientX,angle];viewCanvas.setPointerCapture(e.pointerId)}
viewCanvas.onpointermove=e=>{if(rot)angle=rot[1]+(e.clientX-rot[0])*.018}
document.addEventListener('keydown',e=>{
 if(sheet.open||e.repeat||phase!=='fight'&&!training())return
 if(e.code==='Space'){e.preventDefault();tapPrompt();return}
 if(training()){if(e.key==='Escape')init();return}
 if(e.key==='Escape'){e.preventDefault();pause()}
 if(/^[123]$/.test(e.key))act('unit'+(+e.key-1))
})
function coords(e){
 const r=field.getBoundingClientRect()
 return{x:(e.clientX-r.left)*800/r.width-400,y:((e.clientY-r.top)*700/r.height-Y0)/sn(P)}
}
field.onpointerdown=e=>{
 if(phase!=='lobby'||dr)return
 let q=coords(e),p=w.pets.slice().sort((a,b)=>distance(a,{x:q.x,y:q.y+77})-distance(b,{x:q.x,y:q.y+77}))[0]
 if(distance(p,{x:q.x,y:q.y+77})>103)return
 dr={p,q,x:p.x,y:p.y,id:e.pointerId};field.setPointerCapture(e.pointerId)
}
field.onpointermove=e=>{
 if(!dr||e.pointerId!==dr.id||dr.p.side)return
 let q=coords(e),x=q.x-dr.q.x+dr.x,y=Math.max(70,q.y-dr.q.y+dr.y),k=Math.min(1,247/norm(x,y))
 dr.p.x=x*k;dr.p.y=Math.max(65,y*k)
}
field.onpointerup=e=>{
 if(!dr||e.pointerId!==dr.id)return
 let {p,x,y}=dr;dr=null
 if(distance(p,{x,y})<6){p.x=x;p.y=y;unitSheet(p.form);return}
 let other=w.pets.find(b=>!b.side&&b!==p&&distance(p,b)<123)
 if(other){pos[p.i]=pos[other.i];pos[other.i]=[x,y]}
 else pos[p.i]=[p.x,p.y]
 init()
}
field.onpointercancel=()=>{if(dr)init()}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!sheet.open){if(phase==='fight')pause();else if(training()&&qte)demo(demoID)}lastFrame=0})
function loop(now){
 requestAnimationFrame(loop)
 if(now-lastFrame<(phase==='fight'||phase==='demo'?15:31))return
 let real=lastFrame?(now-lastFrame)/1000:.016,dt=Math.min(.097,real);lastFrame=now
 if(sheet.open){if(showID!==null){if(!rot)angle+=dt*.235;V3.inspect(showID,angle,now/1000)}return}
 if(phase==='result')return
 if(phase==='home'){drawHome(now,dt);return}
 if(phase==='fight'||training()){
  elapsed+=real
  if(qte){
   advancePrompt()
   if(!qte)return
  }
  if(!grade.hidden&&(gradeTime-=dt)<=0){grade.hidden=true;if(training())textAt($('heading'),'单招练习')}
  if(training()&&!qte&&!w.pets[0].used){drawWorld(w,time+=dt,dt);return}
 }
 if(freeze>0&&!qte){freeze-=dt;return}
 time+=dt
 let pace=qte?.p?.control ? .2 : phase==='demo'?(options.slow?.68:1):phase==='end'?.58:opportunity ? .16 : rate()
 fx.forEach(f=>f.age+=dt*pace);fx=fx.filter(f=>f.age<f.d)
 if(delay>0){
 delay-=dt
 if(phase==='end')w.t+=dt*.58
 if(delay<=0){if(phase==='end'){w.t=w.final;result();return}$('word').textContent=''}
 }else if(phase==='fight'||phase==='demo'){
 acc+=dt*pace
 while(acc>=DT&&!w.done){
 if(replaying)while(events[playIndex]&&events[playIndex].tick===w.tick)applyEvent(events[playIndex++])
 if(phase==='demo'&&!training()&&w.t>.51&&!w.pets[0].used)cast(w,w.pets[0])
 step(w);acc-=DT
 }
 if(qte&&(w.done||qte.p.dead))clearAction()
 update(real)
 if(phase==='demo'&&(w.done||w.t>(training()?2.6:4.25))){demo(demoID);return}
 if(w.done){dismiss();grade.hidden=true;phase='end';w.final=w.t;delay=1.3;$('word').textContent=['胜利！','惜败','平局'][w.win];sound(w.win?'lose':'win')}
 }
 drawWorld(w,time,dt*pace)
}

