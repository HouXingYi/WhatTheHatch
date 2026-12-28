const skills={3:'quick',5:'ring',11:'ring',18:'ring',1:'quick',4:'ring',2:'quick',0:'mash',8:'ring',6:'mash'}
const labels={quick:'变绿点',ring:'圈重合',mash:'连续点'}
const tell={quick:'变绿后点一下',ring:'两圈重合时点',mash:'尽快连续点击'}
const actions={1:'抓住它',2:'撑伞',4:'砸下去',6:'闪击',0:'卷起水浪',8:'收钩'}
const pad=$('actionPad'),grade=$('grade'),cue=$('cue'),meter=$('meter'),rail=$('track')
let round,qte=null,opportunity=null,streak=0,peak=0,gradeTime=0,coolTap=0,events=[],practiceLevel=0,practiceCount=0
const kindOf=id=>skills[roleOf(id)]
const levelOf=p=>training()?practiceLevel:Math.min(1,p.uses)
function instruction(p){
 const kind=kindOf(p.id)
 return kind==='mash'?'连点 '+tiers[levelOf(p)].mash[3]+' 下满档':tell[kind]
}
function resetCue(){
 round=schedule();qte=opportunity=null;pad.hidden=grade.hidden=cue.hidden=true
 streak=peak=gradeTime=coolTap=0
 if(!replaying)events=[]
}
function mark(p,kind,waiting=false){
 if(training())return
 for(const [i,card] of [...slots.children].entries()){
  card.classList.toggle('now',!!p&&p.i===i)
  card.classList.toggle('waiting',!!p&&p.i!==i&&!waiting)
  card.dataset.hot=waiting?'发动！':(labels[kind]||'')
 }
}
function dismiss(skip=false){
 if(skip&&opportunity)afterOffer(w,round,opportunity.p,false)
 opportunity=null;cue.hidden=true;mark(null)
}
function suggest(dt){
 if(qte||replaying||phase!=='fight')return
 if(!options.tips||w.done){if(opportunity)dismiss();return}
 if(opportunity){
  opportunity.left-=dt
  if(opportunity.left<=0||!available(w,opportunity.p))dismiss(true)
  else cue.style.setProperty('--left',opportunity.left/3.8)
  return
 }
 if(sheet.open||!grade.hidden)return
 const v=offer(w,round)
 if(!v)return
 opportunity={...v,left:3.8}
 clearTimeout(hover);pop.hidden=true
 cue.hidden=false;cue.disabled=false;cue.style.setProperty('--left',1)
 cue.innerHTML=pic(v.p.form)+'<span><small>'+(v.p.uses?'进阶 · ':'')+catalog[v.p.form][2]+' · '+v.reason+'</small><b>'+instruction(v.p)+'</b></span><em>点我发动</em>'
 mark(v.p,kindOf(v.p.id),true);sound('opportunity')
}
function stamp(type,p,extra={}){
 const event={type,tick:w.tick,i:p.i,...extra}
 events.push(event);applyEvent(event)
}
function applyEvent(e){
 const p=w.pets[e.i]
 if(e.type==='begin')engage(w,p)
 if(e.type==='pulse')pulse(w,p)
 if(e.type==='fire')launch(e)
}
function present(p){
 dismiss()
 pop.hidden=true;clearTimeout(hover);clearTimeout(press)
 const kind=kindOf(p.id),level=levelOf(p)
 // Training varies the cue on retries. In battle it is stable for same-seed runs.
 const raw=Math.sin(seed*12.98+p.id*7.56+level*49.31+(training()?++practiceCount:0))*43758.545
 const {target,limit}=timing(kind,level,raw-Math.floor(raw))
 stamp('begin',p)
 qte={p,targets:plan(w,p).targets,kind,level,n:0,start:performance.now(),age:0,green:target/1000,limit,target,last:-1000,ms:0,cut:tiers[level][kind],rank:0}
 grade.hidden=true;pad.hidden=false;pad.className=kind
 $('badge').innerHTML=pic(p.form)
 textAt($('actionName'),catalog[p.form][2]+(level?' · 进阶':''))
 mark(p,kind);sound('click');setupTrack();paintPrompt()
 textAt($('heading'),'战场慢放')
 textAt(el('change'),'点擂台任意位置')
 drawWorld(w,time,0)
}
function setupTrack(){
 const {kind,cut,target,limit}=qte
 const cells=[],marks=[]
 if(kind==='mash'){
  for(let i=1;i<=cut[3];i++)cells.push('<i class="part rank'+rankFor(kind,i,qte.level)+'"></i>')
  cut.forEach((v,i)=>marks.push('<span class="rank'+(i+1)+'" style="left:'+((v-.5)*100/cut[3])+'%">'+v+' '+gradeNames[i+1]+'</span>'))
 }else if(kind==='ring'){
  const x=target/limit*100
  cut.forEach((v,i)=>cells.push('<i class="zone rank'+(i+1)+'" style="left:'+((target-v)/limit*100)+'%;width:'+2*v/limit*100+'%"></i>'))
  marks.push('<span style="left:'+x+'%">完美</span>')
 }else{
  for(let i=3;i>=0;i--)cells.push('<i class="zone rank'+(i+1)+'" style="left:0;width:'+cut[i]/cut[0]*100+'%;z-index:'+i+'"></i>')
  marks.push('<span style="left:0">完美</span><span style="left:100%">落空</span>')
 }
 rail.innerHTML=cells.join('')
 $('marks').innerHTML=marks.join('')
 meter.style.setProperty('--pointer','0%')
 pad.dataset.rank=0
}
function paintPrompt(){
 const q=qte,{ms,kind,n,limit:duration,target,level,cut}=q
 const d=ms-target,dist=Math.abs(d),quick=kind==='quick',mash=kind==='mash'
 const active=quick?d>=0:kind==='ring'&&dist<=cut[3]
 const rank=rankFor(kind,mash?n:quick?d:dist,level)
 if(active&&!q.sounded){sound('opportunity');q.sounded=true}
 if(mash&&rank!==q.rank){
  if(rank>=2)sound('tier')
  for(let i=0;i<rail.children.length;i++)rail.children[i].classList.toggle('on',i<n)
 }
 q.rank=rank;q.match=active
 q.scale=kind==='ring'?1+(target-ms)*.00058:1
 pad.classList.toggle('match',active)
 pad.classList.toggle('wait',quick&&d<0)
 pad.dataset.rank=rank
 $('countdown').style.transform='scaleX('+Math.max(0,1-ms/duration)+')'
 meter.style.setProperty('--pointer',(quick?Math.max(0,d/cut[0]):ms/duration)*100+'%')
 let line,read
 if(mash){
  line=n?gradeNames[rank]+' · 再点 '+(cut[rank]-n)+' 下升档':'连点！越快越强'
  read=n+'/'+cut[3]
 }else if(quick){
  line=d<0?'等变绿再点':'现在点！'
  read=d<0?'等绿灯':gradeNames[rank]
 }else {
  line=active?'现在点！':d>0?'快点！':'两圈重合时点'
  read=rank?gradeNames[rank]:'瞄准'
 }
 textAt($('actionLine'),line);textAt($('reading'),read)
 textAt($('seconds'),quick&&d<0?'准备':((duration-ms)/1000).toFixed(1)+'s')
}
function launch(r){
 const p=w.pets[r.i]
 if(!cast(w,p,null,r.power))return
 if(training()){textAt($('heading'),'单招练习');textAt($('hint').firstChild,'点击「再练一次」继续')}
 if(!replaying){record.push(r);afterOffer(w,round,p,true);round.next=w.t+2.55}
 streak=r.streak;peak=Math.max(peak,streak)
 grade.hidden=false;grade.className='rank'+r.g;gradeTime=1.55
 grade.innerHTML='<b>'+gradeNames[r.g]+(streak>1?' ×'+streak:'')+'</b><small>'+r.detail+' · 威力 '+Math.round(100*r.power)+'%</small>'
 if(r.g===4)sound('perfect')
 else if(!r.g)sound('miss')
 else if(r.g===3)sound('tier')
}
function clearAction(){
 qte=null;pad.hidden=true;mark(null);coolTap=performance.now()+360
}
function finishPrompt(g,detail){
 const {p,kind,level}=qte
 clearAction()
 stamp('fire',p,{kind,level,g,detail,power:powers[g],streak:g===4?streak+1:0})
}
function settleMash(q){
 const g=rankFor('mash',q.n,q.level)
 finishPrompt(g,q.n+'/'+q.cut[3]+' 连点')
}
function advancePrompt(){
 if(!qte||sheet.open)return
 const q=qte
 if(q.p.dead||w.done){clearAction();return}
 q.ms=Math.max(0,Math.round(performance.now()-q.start))
 q.age=q.ms/1000
 if(q.ms<=q.limit){paintPrompt();return}
 if(q.kind==='mash')settleMash(q)
 else finishPrompt(0,'超时')
}
function tapPrompt(){
 if(sheet.open||replaying||phase!=='fight'&&!training())return
 if(!qte){if(opportunity)requestSkill(opportunity.p);return}
 advancePrompt()
 if(!qte)return
 const q=qte,t=q.ms
 if(t<160&&q.kind!=='mash')return
 if(q.kind==='mash'){
  if(t-q.last<58)return
  q.n++;q.last=t
  stamp('pulse',q.p)
  if(q.n>=q.cut[3]||q.p.id===6&&q.targets[0]?.dead)settleMash(q)
  else {paintPrompt();$('reading').animate?.([{transform:'scale(1.23)'},{transform:'scale(1)'}],{duration:100})}
 }else if(q.kind==='quick'){
  const d=t-q.target
  finishPrompt(rankFor('quick',d,q.level),d<0?'抢早了':d+' ms')
 }else {
  const d=Math.abs(t-q.target)
  finishPrompt(rankFor('ring',d,q.level),(t<q.target?'早 ':'晚 ')+d+' ms')
 }
}
function requestSkill(p){
 if(qte){if(qte.p===p)tapPrompt();return}
 if(!available(w,p)||performance.now()<coolTap)return
 present(p)
}
document.querySelector('.scene').addEventListener('pointerdown',e=>{
 if((!qte&&!opportunity)||e.button!==0||sheet.open)return
 e.preventDefault();unlock();tapPrompt()
})
pad.onclick=cue.onclick=e=>{if(!e.detail)tapPrompt()}
