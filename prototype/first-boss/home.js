const rootHome=$('home'), combat=$('combat'),beast=18
const tales={
 6:'打喷嚏时会自动自拍，醒来总能发现一整排自己的鼻孔。',
 0:'尾巴是冲水开关。它追着尾巴跑时，整个浴室都得穿雨衣。',
 5:'背上长着薄荷冰峰，最怕有人替它把头顶的樱桃摘走。',
 12:'小短手够不着星星，干脆把飞碟穿在了腰上。',
 3:'接电话先张嘴。一听到推销，就咔嚓一声挂断。',
 13:'池塘里的水突然开始打转？快把你的拖鞋捞起来。',
 14:'它把最后一个脆筒扣在头上，伸出焦糖舌头偷吃下一球。',
 15:'舷窗其实是眼睛。飞到一半打个盹，就会偏航到鱼塘里。',
 16:'能同时接通八路来电，八个听筒里传出的都是咕噜声。',
 17:'每根触手吹一个泡泡，刚好能给全队撑起一把伞。',
 11:'它总是多挤一圈芋泥，直到冰淇淋遮住自己的眼睛。',
 1:'深夜在海面巡逻，专门打捞没赶上许愿的流星。',
 18:'它的脊背曾是一座沉睡的火山。如今，听到你呼唤它的名字，火山就会开出金色的花。'
}
let specimen=99,look=0,rarity=0,hatchTime=0,hatching=false,homeYaw=-.22
const plus=()=>'<span class="plus">＋</span>'
function resources(){
 $('wallet').innerHTML=token('egg')+save.eggs+'<i></i>'+token('shell')+save.shards+'/2'
 $('noStore').hidden=savedOK
}
function tabs(){
 resources()
 $('tabs').innerHTML=[['lab','实验室'],['battle','战斗'],['atlas','图鉴']].map(([k,n])=>'<button data-a="'+k+'" aria-pressed="'+(k===section)+'">'+token(k)+n+(k==='atlas'?'<small>'+found(save)+'/12</small>':'')+'</button>').join('')
}
function objective(){
 let n=found(save),goal=n<3?3:n<4?4:n<8?8:12
 const rack='<div class="rack">'+[0,1,2].map(i=>team[i]===undefined?token('egg'):pic(team[i])).join('')+'</div>'
 let title=n<3?(n?'再孵 '+(3-n)+' 只，组建小队':'孵化 3 只，组建小队'):n<4?'再发现 1 种，解锁飞碟':n<8?'再发现 '+(8-n)+' 种，唤醒神兽':!save.book[18]?'神兽已现身 · 前往挑战':n<12?'收服成功 · 继续集齐图鉴':'全图鉴达成！'
 return '<button class="quest" data-a="'+(n>=8&&!save.book[18]?'chief':'atlas')+'">'+(n<3?rack:token(n>=4?'boss':'atlas'))+'<span><b>'+title+'</b><i><u style="width:'+n/goal*100+'%"></u></i></span><strong>'+n+'/'+goal+'  ›</strong></button>'
}
function chamber(id=99,aff=0,stars=0){
 specimen=id;look=aff;rarity=stars;homeYaw=id===99?-.15:-.37
 return '<div id="vessel" class="vessel '+(id===18?'volcano ':'')+'glow'+aff+'">'+room()+'<div id="halo"></div><div id="display"></div><div id="sparks"></div><span class="plateName">'+(id===99?'融合舱':id===18?'传说神兽':'NO. '+String(baseIDs.indexOf(id)+1).padStart(3,'0'))+'</span><div class="tiny">'+(id===99?'点击下方按钮，孵化新物种':'左右拖动，旋转查看')+'</div></div>'
}
function attach(){
 $('display').append(viewCanvas);viewCanvas.hidden=false;angle=homeYaw
 const n=specimen===99?8:6+rarity*4
 $('sparks').innerHTML=Array.from({length:n},(_,i)=>'<i style="--x:'+(13+73*i%76)+'%;--y:'+(20+67*i%52)+'%;--t:'+(-i*.37)+'s;--s:'+(9+5*(i%4))+'px">'+(look===1?'ϟ':look===2?'❄':'✦')+'</i>').join('')
}
function drawHome(now,dt){
 if(!$('display'))return
 const t=now/1000
 if(hatching&&now-hatchTime>1270){showBirth();return}
 const egg=specimen===99
 if(!rot)angle+=dt*(egg?.08:.18)
 const progress=hatching?Math.min(1,(now-hatchTime)/1270):0
 const yaw=egg?homeYaw+.34*Math.sin(t*1.3)+progress*progress*12.57:angle
 V3.inspect(specimen,yaw,t,(egg?1.01:specimen===18?1.10:1.19)*(1+Math.sin(t*2.45)*.014+progress*.14))
}
function pickers(arr,key,val){
 return '<div class="ingredients '+key+'">'+arr.map((name,i)=>{
  const locked=key==='obj'&&i===3&&found(save)<4
  return '<button data-a="'+key+i+'" aria-pressed="'+(val===i)+'" class="'+(locked?'locked':'')+'">'+token(locked?'lock':name)+'<span>'+name+'</span>'+(locked?'<small>4 种解锁</small>':'')+'</button>'
 }).join('')+'</div>'
}
function formula(){
 const id=baseIDs[material*4+partner],known=knows(save,id)
 $('recipe').innerHTML='<div class="recipeTitle"><h2>融合配方</h2>'+button('shuffle',icon('swap')+'换一对','random')+'</div><div class="pickRow"><h3>生命亲本</h3>'+pickers(rows,'life',material)+'</div><div class="pickRow"><h3>搭档</h3>'+pickers(cols,'obj',partner)+'</div><div class="pickRow"><h3>催化剂 <small>可选</small></h3>'+pickers(catalysts,'cat',cat)+'</div><div class="make">'+button(!save.eggs?'battle':known&&found(save)<3?'newMix':'make',!save.eggs?icon('play')+'对战赢蛋':known&&found(save)<3?'已发现，换个新配方':(known?'再次融合':'开始融合')+'<span>'+token('egg')+'× 1</span>','primary')+'</div>'
 if($('mixName'))$('mixName').remove()
 $('vessel').insertAdjacentHTML('beforeend','<div id="mixName">'+rows[material]+plus()+cols[partner]+(cat?plus()+catalysts[cat]:'')+'</div>')
 $('vessel').className='vessel glow'+cat
 look=cat;attach()
 if(!save.eggs)textAt($('vessel').querySelector('.tiny'),'蛋用完了，赢一场可得 2 颗蛋')
}
function combatView(){
 section='battle';rootHome.hidden=true;rootHome.innerHTML='';combat.hidden=false;tabs()
}
function home(key='lab'){
 close();phase='home';section=key;hatching=false;grade.hidden=cue.hidden=pad.hidden=true
 document.body.dataset.view='home';combat.hidden=true;rootHome.hidden=false
 tabs()
 if(key==='lab'){
  rootHome.innerHTML='<div class="experiment"><div class="bay">'+chamber()+objective()+'</div><section class="recipe" id="recipe"></section></div>'
  formula()
 }else if(key==='atlas')atlas()
 window.scrollTo(0,0)
}
function doMix(){
 if(!hatch(save,baseIDs[material*4+partner],cat,Math.random()))return
 team=save.squad.slice();close();persist();resources()
 window.scrollTo(0,0);hatchTime=performance.now();hatching=true
 const v=$('vessel');v.classList.add('incubating')
 v.insertAdjacentHTML('beforeend','<div class="flying left">'+token(rows[material])+'</div><div class="flying right">'+token(cols[partner])+'</div><svg class="crack" viewBox="0 0 100 30"><path d="M3 12 17 16 26 7 38 22 52 11 63 19 77 6 84 14 97 10" /></svg><div class="flash"></div>')
 textAt(v.querySelector('.tiny'),'融合中…')
 $('recipe').inert=true;document.body.dataset.view='hatching'
 sound('opportunity');sound('tier')
}
function showBirth(){
 const v=save.pending
 if(!v)return
 save.pending=null;persist();hatching=false
 reveal(v.id,v.cat,v.stars,v.fresh?'新物种发现':'再次相遇')
 sound(v.stars===5?'perfect':'win')
}
function reveal(id,aff=save.book[id]?.cat||0,stars=save.book[id]?.stars||0,title='物种档案'){
 home('detail');section='atlas';tabs()
 const n=found(save),fresh=title==='新物种发现',isBoss=id===18,bossHere=!!save.book[18]
 let line=fresh?(n<3?'已加入小队 · '+n+'/3':n===3?'小队集齐，出发赢蛋！':n===4?'新搭档「飞碟」已解锁！':n===8?'检测到火山深处的生命信号！':'图鉴进度 · '+n+'/12'):isBoss?(team.includes(id)?'熔冠岛已通关 · 神兽已上场':'熔冠岛已通关 · 神兽可入队'):'已收录 · '+n+'/12'
 const variant=Object.entries(save.book[id]?.looks||{}).map(([k,v])=>button('look'+k,catalysts[k]+' '+v+'★',+k===aff?'selected':'')).join('')
 let next=n>=8&&!bossHere?button('signal',token('boss')+'查看神兽','primary'):isBoss&&!team.includes(id)?button('equip'+id,'让神兽加入小队','primary'):!save.eggs||n===3&&fresh?button('battle','出发对战','primary'):button('newMix','再融合一只','primary')
 let other=n<3?button('atlas','查看图鉴','alt'):(!team.includes(id)&&!isBoss?button('equip'+id,'换上场','alt'):button('atlas','查看图鉴','alt'))
 rootHome.innerHTML='<div class="experiment discovery '+(title==='物种档案'?'archive':'birth')+'"><div class="bay">'+chamber(id,aff,stars)+objective()+'</div><section class="recipe profile"><div class="eyebrow">'+title+'</div><h2>'+(aff?catalysts[aff]+'·':'')+catalog[id][0]+'</h2><div class="rating">'+(isBoss?'传说神兽':'★'.repeat(stars)+'<span>'+'★'.repeat(5-stars)+'</span>')+'</div><small>'+catalog[id][1]+'</small><p>'+tales[id]+'</p><div class="moveInfo"><b>'+icon('bolt')+catalog[id][2]+' · '+labels[kindOf(id)]+'</b><p>'+catalog[id][3]+'</p></div>'+(Object.keys(save.book[id].looks).length>1?'<div class="variants">'+variant+'</div>':'')+'<b class="unlocked">'+line+'</b><div>'+next+'<div class="bar">'+other+button('lab','回实验室','alt')+'</div></div></section></div>'
 attach()
 if(fresh&&n===8&&!save.notified){
  save.notified=true;persist()
  setTimeout(()=>{if(phase==='home'&&specimen===id&&$('vessel')&&!sheet.open&&found(save)>=8)signal()},1550)
 }
}
function atlas(){
 const n=found(save)
 let tiles=baseIDs.map((id,i)=>{
 const b=save.book[id],lock=!opened(save,id)
 return button('spec'+id,'<small>'+String(i+1).padStart(2,'0')+'</small>'+(b?pic(id):lock?token('lock'):'<i>?</i>')+'<b>'+(b?catalog[id][0]:lock?'未解锁':'尚未发现')+'</b><span>'+catalog[id][1]+'</span>'+(b?'<strong>'+'★'.repeat(b.stars)+'</strong>':'<em>'+(lock?'收集 4 种':'去研究')+'</em>'),b?'known':lock?'locked':'unknown')
 }).join('')
 rootHome.innerHTML='<section class="collection"><div class="row"><h2>物种图鉴　'+n+' / 12</h2>'+button('lab','回实验室')+'</div><div class="bossEntry">'+(save.book[18]?pic(18):token('boss'))+'<div><b>'+(save.book[18]?'熔冠岛通关 · 神兽已收服':n>=8?'熔冠暴君已现身':'神兽的足迹')+'</b><p>'+(n<8?'再发现 '+(8-n)+' 种，开启首次挑战':'神兽单独收藏，不占基础物种进度')+'</p></div>'+(n>=8?button(save.book[18]?'spec18':'signal',save.book[18]?'查看神兽':'挑战','miniBtn'):'')+'</div><div class="tiles">'+tiles+'</div></section>'
}
function signal(){
 if(found(save)<8)return
 openSheet('发现神兽','<div class="omen">'+pic(18)+'<h2>熔冠暴君</h2><b>霸王龙 × 火山</b></div><p>熔冠岛苏醒了！带三只伙伴迎战，击倒它或把它推出场，就能收服这只神兽。小心地面的熔岩红圈。</p>'+button('chief','前往挑战','primary')+button('close','稍后再说','alt'))
 sound('alarm')
}

function battleSelector(){
 return '<div class="practice"><button data-a="battle" aria-pressed="'+!bossMode+'">普通对战</button><button data-a="chief" aria-pressed="'+bossMode+'">'+(found(save)<8?'神兽 '+found(save)+'/8':'神兽挑战')+'</button></div><small class="subrule">'+(bossMode?(save.book[18]?'已收服 · 可再次挑战':'40 秒内击败神兽 · 首胜收服'):'胜利 +2 蛋　·　失败 +1 蛋壳')+'</small>'
}
function enterBattle(chief){
 if(chief&&found(save)<8){openSheet('神兽未现身','<p>再发现 '+(8-found(save))+' 种基础物种，就能挑战神兽。</p>'+button('atlas','查看图鉴','primary'));return}
 if(team.length!==3){openSheet('组建第一支小队','<p>先孵化 3 种不同的动物。你的小队还缺 '+(3-team.length)+' 只。</p>'+button('newMix','继续融合','primary'));return}
 bossMode=chief;seed+=19;init();window.scrollTo(0,0)
}
function manual(){
 openSheet('研究手册','<h3>先造 3 只不同的动物</h3><p>每次融合消耗 1 颗蛋。选生命亲本、搭档和可选的催化剂，前三只自动入队。星级随机，外观和星级都不影响战斗。相同配方不增加图鉴进度，各外观保留最高星。</p><h3>对战赢蛋</h3><p>战斗不消耗蛋。赢了拿两颗蛋，落败或平局得一片蛋壳，集齐两片自动合成一颗蛋。点高亮的发动条，再按提示点擂台，或按空格。战斗页可查看判定和单独试招。</p><h3>探索熔冠岛</h3><p>发现 4 种解锁飞碟，8 种解锁神兽挑战。首胜收服熔冠暴君，可以带它参加下一场。</p><p>已对战 '+save.matches+' 次 · 胜利 '+save.wins+' 次 · 挑战神兽 '+save.duels+' 次</p><small>进度保存在当前浏览器。换设备或移动离线文件可能无法延续。</small>'+button('close','继续研究','primary')+button('restartAsk','重新开始试玩','alt'))
}
function homeAction(k){
 if(hatching)return true
 const n=+k.replace(/\D/g,'')
 if(k==='manual'){manual();return true}
 if(k==='wallet'){openSheet('融合蛋仓库','<div class="stash">'+token('egg')+' × '+save.eggs+'　'+token('shell')+' '+save.shards+'/2</div><p>普通战斗赢一场拿 2 颗蛋，输了拿 1 片蛋壳。2 片自动合成 1 颗蛋。战斗不需要消耗蛋。</p>'+button(team.length===3?'battle':'newMix',team.length===3?'去赢蛋':'继续融合','primary'));return true}
 if(k==='restartAsk'){openSheet('重新开始试玩？','<p>这会清除当前试玩的图鉴、神兽、小队和资源，回到三颗蛋。操作无法撤销。</p>'+button('close','保留进度','primary')+button('restartYes','清空并重新开始','alt'));return true}
 if(k==='restartYes'){save=initial();team=[];pos=startPos();material=partner=cat=0;persist();home();return true}
 if(k==='lab'||k==='atlas'){home(k);return true}
 if(k==='battle'||k==='chief'){enterBattle(k==='chief');return true}
 if(k==='signal'){signal();return true}
 if(k==='beast'){reveal(18,0,5,'熔冠岛 · 首次收服');return true}
 if(k==='newMix'){nextRecipe();home();return true}
 if(k.startsWith('equip')){
  if(!knows(save,n)||team.length!==3)return true
  openSheet('换上'+catalog[n][0],'<p>选择一只下场休息。</p>'+choices(team,'bench'+n+'-'));return true
 }
 if(k.startsWith('bench')){
  let [id,old]=k.slice(5).split('-').map(Number)
  if(knows(save,id)&&team.includes(old)&&!team.includes(id)){team[team.indexOf(old)]=id;storeTeam();enterBattle(false)}
  return true
 }
 if(phase!=='home')return false
 if(k==='make'){
  if(knows(save,baseIDs[4*material+partner]))openSheet('已发现这个物种','<p>再次融合会消耗 1 颗蛋。可以收集其他外观和更高星级，图鉴进度保持不变。</p>'+button('confirmMix','继续融合','primary')+button('newMix','换个配方','alt'))
  else doMix()
  return true
 }
 if(k==='confirmMix'){doMix();return true}
 if(k==='shuffle'){
  const pool=baseIDs.filter(id=>opened(save,id)&&id!==baseIDs[4*material+partner])
  const first=pool.filter(id=>!knows(save,id)),set=first.length?first:pool
  const i=baseIDs.indexOf(set[Math.floor(Math.random()*set.length)])
  material=Math.floor(i/4);partner=i%4;formula();return true
 }
 if(k.startsWith('life')||k.startsWith('obj')||k.startsWith('cat')){
  if(k==='obj3'&&found(save)<4){openSheet('飞碟尚未解锁','<p>再收集 '+(4-found(save))+' 种不同的动物，就能用飞碟融合。</p>'+button('close','知道了','primary'));return true}
  if(k.startsWith('life'))material=n
  if(k.startsWith('obj'))partner=n
  if(k.startsWith('cat'))cat=n
  formula();return true
 }
 if(k.startsWith('look')){reveal(specimen,n,save.book[specimen].looks[n]);return true}
 if(k.startsWith('spec')){
  if(knows(save,n))reveal(n)
  else if(opened(save,n)){let i=baseIDs.indexOf(n);material=Math.floor(i/4);partner=i%4;home()}
  else openSheet('飞碟尚未解锁','<p>先发现 4 种基础物种。</p>'+button('close','知道了','primary'))
  return true
 }
 return false
}
$('brand').innerHTML=token('egg')
el('manual').innerHTML=icon('help')
refreshSwitches()
if(save.pending)showBirth()
else{nextRecipe();home()}
requestAnimationFrame(loop)
