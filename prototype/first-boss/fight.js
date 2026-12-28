// Simulation units are independent of pixels. All combat runs in 1/60 s steps.
const HZ=60,DT=1/HZ,R=300,limit=(x,a,b)=>Math.min(b,Math.max(a,x)),norm=Math.hypot
const BATTLE={limit:40,shrinkAt:16,shrinkRate:7.5,normalDamage:.62,recoil:.39,enemySpecial:1.19,enemyBasic:1.035}
const ENERGY={perSecond:6.3,onHit:3.5,onHurt:2,perfect:9,max:2}
function gain(p,n){if(p.boss||p.uses<ENERGY.max)p.energy=Math.min(100,p.energy+n)}
function spend(w,p,power){
 p.uses++;p.energy=p.uses===ENERGY.max&&!p.boss?0:power>=1.44?ENERGY.perfect:0
 p.bot=w.t+(p.boss?4.3:9+p.i*.65);p.used=true
}
function available(w,p){return p&&!w.done&&!p.dead&&p.energy>=100&&(p.boss||p.uses<ENERGY.max)&&w.t>=p.ready&&p.air<=0&&p.stun<=.35&&!p.ice}
const SPEC=[
 ['重装','冲水漩涡','把所有敌人卷到身边，再用水浪震开',157,90,14,1.27,0,'#269fed'],
 ['控制','星际抛投','用光束抓起最近的敌人，向外抛飞',112,116,12,.97,1,'#905deb'],
 ['辅助','晴天伞','全队回血并撑伞，大幅减伤、抗击退',108,111,11,.98,1,'#299fce'],
 ['突袭','一键挂断','猛咬最近的敌人，令其眩晕 2 秒',169,130,14,1.05,0,'#f07c34'],
 ['重装','温泉坐墩','跳到敌群中间，落地震飞附近敌人',166,83,13,1.22,0,'#f28f29'],
 ['控制','冰激凌雪崩','冰冻全体敌人 1.4 秒，随后减速',153,109,13,1,0,'#269fc3'],
 ['突袭','像素闪击','连撞血量最低的敌人三次',125,124,12,.94,0,'#ed6152'],
 ['远攻','三球连发','向每名敌人发射一颗弹力冰球',117,105,13,.95,1,'#d65b9a'],
 ['控制','尺钩回收','拉回最远的敌人，甩到自己身后',132,112,14,1.11,0,'#d79717'],
 ['辅助','全队快充','全队 4 秒内提高移速和普攻频率',114,125,11,.96,1,'#9561db'],
 ['辅助','圣光回流','全队回血或降低失衡，并向场心回撤',113,101,10,1,1,'#e79817'],
 ['远攻','芋泥爆弹','轰炸敌人最密集处，黏住附近敌人',136,113,14,.9,1,'#ba69ae']
].map(([role,skill,desc,hp,speed,atk,mass,ranged,color])=>({role,skill,desc,hp,speed,atk,mass,ranged,color}))
const roleOf=id=>({12:4,13:0,14:8,15:1,16:6,17:2})[id]??id
SPEC[18]={role:'神兽',skill:'焰冠喷发',hp:163,speed:106,atk:15,mass:1.29,ranged:0,color:'#ff6332'}
const chiefSpec={...SPEC[18],hp:425,speed:104,atk:24,mass:3.05}
const startPos=()=>[[-161,154],[0,111],[161,154]]
const distance=(a,b)=>norm(a.x-b.x,a.y-b.y),origin={x:0,y:0}
function dir(a,b){let n=distance(a,b)||1;return [(b.x-a.x)/n,(b.y-a.y)/n]}
function world(mode,team,foes,positions,seed,level,effect=()=>{}){
 let W={mode,t:0,tick:0,r:R,pets:[],queue:[],done:false,win:null,effect,level,seed}
 W.rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 ;[team,foes].forEach((arr,side)=>arr.forEach((id,i)=>{
 const form=id,boss=side===1&&id===18&&foes.length===1
 id=roleOf(form)
 if(boss)W.boss=true
 const [x,y]=boss?[0,120]:(side?startPos():positions)[i],s=boss?chiefSpec:SPEC[id]
 W.pets.push({side,form,boss,id,i,s,x,y:side?-y:y,vx:0,vy:0,dx:0,dy:0,hp:s.hp,stress:0,energy:100,uses:0,power:1,cd:.4+.35*W.rand(),used:false,ready:1.55+i*.53,
 stun:0,ice:0,guard:0,slow:0,haste:0,air:0,dead:false,bot:side?(boss?2.8:level===0?3.65:level===1?3.25:3)+i*3.2+W.rand()*2.2:Infinity,
 swing:0,flash:0,count:0,credit:0,ko:0,damage:0,action:0,target:null,think:0,phase:W.rand()*6})
 }))
 return W
}
function living(w,a,friendly=false){return w.pets.filter(b=>!b.dead&&((a.side===b.side)===friendly))}
function later(w,time,fn){w.queue.push({at:w.t+time,fn})}
function force(p,x,y,k){p.vx+=x*k;p.vy+=y*k}
function hit(w,a,b,damage,k,vec,stun=.19,magic=false,skill=false,direct=false){
 if(b.dead)return
 let [x,y]=vec||dir(a,b)
 const boost=skill?a.power:1
 const resist=b.guard?.22:1,d=damage*resist*boost*(skill?1:BATTLE.normalDamage)*(a.side&&w.level===0?.96:a.side&&!skill?BATTLE.enemyBasic:1)
 const weakness=1+1.5*Math.pow(1-b.hp/b.s.hp,1.55)
 let f=k*resist/b.s.mass*BATTLE.recoil*weakness*(magic?1.09:1)*boost
 if(!direct){if(!skill)gain(a,ENERGY.onHit);gain(b,ENERGY.onHurt)}
  if(w.mode&&a.side&&w.level===0)f*=.97
 b.hp=Math.max(0,b.hp-d);b.stress=100*(1-b.hp/b.s.hp)
 if(b.guard&&b.savior&&!b.savior.dead){
 const hero=b.savior
 hero.blocked++;if(skill)hero.savedSkill++
 if(!a.dead){const bounce=(skill?229:91)*Math.sqrt(hero.power);force(a,-x,-y,bounce/a.s.mass);a.flash=.1}
 if(hero.blocked===1||skill)w.effect('parry',b,{hero,d:.62})
}
if(skill){a.contacts++;if(!a.hits.includes(b))a.hits.push(b)}
b.finisher=skill&&b.guard<=0?a:null;b.lastTime=w.t
b.last=a;b.flash=.14;b.stun=Math.max(b.stun,stun*resist)
 a.damage+=d;force(b,x,y,f)
 w.effect('hit',b,{x,y,n:Math.ceil(d),big:magic,side:a.side,skill,direct,protected:b.guard>0,src:a})
 if(b.hp<=0)out(w,b,'hp')
}
function out(w,b,reason='edge'){
 b.reason=reason
 if(b.dead)return
 b.dead=true;b.time=w.t
 if(b.last)b.last.ko++
 if(b.finisher&&w.t-b.lastTime<.9)b.finisher.kills.push(b)
 w.effect('out',b,{})
}
function jumpTo(a,x,y,d){
 a.air=d;a.hang=d;a.jump={x,y,sx:a.x,sy:a.y};a.vx=a.vy=a.dx=a.dy=0
}
function plan(w,a){
 const set=living(w,a).sort((b,c)=>distance(b,a)-distance(c,a))
 const near=set[0],far=set[set.length-1]
 if(!near)return {targets:[],center:a}
 const charging=set.find(p=>p.charge)
 let targets=[near],center=near
 switch(a.id){
 case 1:targets=[charging||near];break
 case 2:targets=living(w,a,true);break
 case 4:{
   let n=0
   const candidates=[...set]
   for(let i=0;i<set.length;i++)for(let j=i+1;j<set.length;j++)candidates.push({x:(set[i].x+set[j].x)/2,y:(set[i].y+set[j].y)/2})
   for(const p of candidates){
    let k=Math.min(1,w.r*.7/(distance(origin,p)||1)),pt={x:p.x*k,y:p.y*k}
    let zone=set.filter(b=>distance(b,pt)<156)
    const weight=zone.length*1000-zone.reduce((s,b)=>s+distance(b,pt),0)
    if(weight>n){n=weight;center=pt;targets=zone}
   }
   break}
 case 0:targets=set.filter(b=>distance(a,b)<236);center=a;break
 case 6:targets=[set.slice().sort((b,c)=>b.hp-c.hp||distance(c,origin)-distance(b,origin))[0]];break
 case 8:targets=[far];break
 case 5:case 11:case 18:targets=set;break
 }
 return {targets,center,charging,near,far}
}
// All hints are computed from current game state. They never modify hit strength or probability.
function windowFor(w,a){
 const {targets,charging}=plan(w,a),b=targets[0],n=targets.length
 const edge=p=>w.r-distance(origin,p)
 if(!b)return ['等对手靠近',false]
 if(a.id===18||a.id===11||a.id===5)return [n>1?'覆盖敌群':'锁定目标',n>1]
 if(a.id===3)return [distance(a,b)<160?'近身控制':'锁定最近的',distance(a,b)<160]
 if(a.id===1)return charging?['可打断蓄力',true]:[edge(b)<94?'对手在边缘':'抓最近的',edge(b)<94]
 if(a.id===2){
 const danger=targets.some(p=>edge(p)<86&&p.x*p.vx+p.y*p.vy>8000)
 const soon=charging&&charging.charge.until-w.t<.85
 return [danger?'队友要出界':soon?'大招将至':'保护全队',!!(danger||soon)]
 }
 if(a.id===4||a.id===0)return [n>1?n+' 只聚在一起':'范围内 1 只',n>=2]
 if(a.id===8){
 const [x,y]=dir(b,a),good=edge(a)<118&&x*a.x+y*a.y>120
 return [good?'背靠边线':'钩最远的',good]
 }
 return [b.stress>=37?'残血追击':'锁定低血量',b.stress>=37]
}
function prepare(w,a){
 const d=a.boss?1.9:a.id===11?1.52:1.32
 const {near,targets}=plan(w,a)
 if(!near)return
 const info={until:w.t+d,points:targets.map(b=>({x:b.x,y:b.y})),near}
 a.charge=info
 if(a.boss)for(let pt of info.points)w.effect('mark',pt,{d,r:155,color:'#ff4829'})
 w.effect('warning',a,{info,d})
 later(w,d,()=>{
  if(!a.dead&&a.charge===info){a.charge=null;cast(w,a,info,a.boss?1:w.level===0?1.09:BATTLE.enemySpecial)}
 })
}
// Direct control uses deterministic input events on simulation ticks.
const pulseDamage=2.75
function engage(w,p){
 const {targets,center}=plan(w,p)
 p.control={start:w.tick,targets,center:{x:center.x,y:center.y},from:{x:p.x,y:p.y},n:0,last:-100}
 p.dx=p.dy=0
 if(p.id===4){p.vx=p.vy=0;p.air=p.hang=1}
}
function pulse(w,p){
 const h=p.control
 if(!h||p.dead||h.n>=14)return
 h.n++;h.last=w.tick
 if(p.id===6){
  const b=h.targets[0]
  if(!b||b.dead)return
  p.swing=.25
  w.effect('shutter',p,{end:b,d:.056})
  hit(w,p,b,pulseDamage/BATTLE.normalDamage,12,dir(p,b),.09,false,false,true)
 }else if(p.id===0){
  w.effect('swirl',p,{d:.115})
  for(let t of living(w,p))if(distance(t,p)<236){
   const [x,y]=dir(t,p);force(t,x,y,Math.min(65,distance(t,p)*.41));t.stun=.09
  }
 }
}
function cast(w,a,info=null,power=1){
 const hand=a.control
 if(hand){a.control=null;if(a.id===4)a.air=0}
 if(hand?(a.dead||w.done):!available(w,a))return false
 if(hand&&power===0){
  // Consume the attempt but do not interrupt, heal, grab or deal a finishing hit.
  spend(w,a,0)
  Object.assign(a,{castAt:w.t,frame:w.tick,power:0,miss:true,stun:0,targets:[],hits:[],kills:[],contacts:0})
  return true
 }
 a.miss=false
 const enemies=()=>living(w,a)
 let {targets,near,center}=plan(w,a)
 if(!near&&hand&&a.id===6&&hand.targets[0]?.dead){spend(w,a,power);Object.assign(a,{castAt:w.t,hits:hand.targets,kills:hand.targets,contacts:hand.n});return true}
 if(!near)return false
 if(hand&&[1,6,8].includes(a.id)&&hand.targets[0]&&!hand.targets[0].dead)targets=hand.targets
 const id=a.id,color=a.s.color,b=targets[0]
 spend(w,a,power)
 Object.assign(a,{power,stop:null,canceled:false,heal:0,castAt:w.t,frame:w.tick,used:true,action:.7,stun:0,hits:[],kills:[],contacts:0,blocked:0,savedSkill:0,pulls:0,targets})
 const pop=(p,r)=>w.effect('wave',p,{r,color,src:a})
 const smash=(b,amt,k,v,st=.3)=>hit(w,a,b,amt,k,v,st,true,true)
 w.effect('cast',a,{targets,center:{x:center.x,y:center.y}})
 switch(id){
 case 0:
  w.effect('swirl',a,{d:.82})
  targets.forEach(p=>{let [x,y]=dir(p,a);force(p,x,y,Math.min(770,distance(p,a)*3.1));p.stun=.65})
  later(w,.68,()=>{if(a.dead)return;pop(a,208);enemies().forEach(p=>{if(distance(a,p)<207)smash(p,13,targets.length>1?560:365)})});break
 case 1:{
  if(b.charge){
   b.charge=null;spend(w,b,1);b.canceled=true;a.stop=b
   w.effect('break',b,{d:.69,hero:a})
  }
  let v=dir(a,b);w.effect('tractor',a,{end:b,d:.74})
  b.stun=.76;b.air=b.hang=.74;b.vx=b.vy=b.dx=b.dy=0
  later(w,.74,()=>{if(!a.dead){pop(b,96);smash(b,9,a.stop?835:650,v,.42)}});break}
 case 2:targets.forEach(p=>{
   const heal=Math.min(p.s.hp-p.hp,15*power);p.hp+=heal;a.heal+=heal;if(heal>=1)w.effect('heal',p,{n:Math.round(heal),d:.76});p.stress=100*(1-p.hp/p.s.hp)
   p.guard=2.3*Math.sqrt(power);p.savior=a;pop(p,72)
   if(p.x*p.vx+p.y*p.vy>4500){let [x,y]=dir(p,origin);p.vx=x*183*Math.sqrt(power);p.vy=y*183*Math.sqrt(power);p.stun=0;a.pulls++}
 });break
 case 3:{
  const prey=info?info.near:near
  w.effect('aim',a,{end:prey,d:.4});a.stun=.31
  later(w,.29,()=>{if(!a.dead&&!prey.dead){w.effect('beam',a,{end:prey,d:.32,color});pop(prey,97);smash(prey,25,473,null,1.6)}});break}
 case 4:{
  if(hand){a.x=hand.center.x;a.y=hand.center.y;a.vx=a.vy=0}
  else{jumpTo(a,center.x,center.y,.75);w.effect('mark',a.jump,{d:.75,r:172,color:'#00acca'})}
  later(w,hand?0:.76,()=>{if(a.dead)return;pop(a,176);enemies().forEach(p=>{if(distance(a,p)<172)smash(p,14,targets.length>1?575:346)})});break}
 case 5:{
  const pt={x:near.x*.81,y:near.y*.81}
  w.effect('mark',pt,{d:.31,r:180,color:'#ef5759'})
  later(w,.31,()=>{if(a.dead)return;w.frost={...pt,side:a.side,until:w.t+3};w.effect('ice',pt,{d:3})
   enemies().filter(p=>distance(p,pt)<180).forEach(p=>smash(p,11,224))});break}
 case 6:{
  const v=dir(a,b),push=Math.min(219,75+b.stress*2)
  if(hand){
   a.contacts=hand.n; a.directFlash=true
   if(hand.targets[0].dead){a.hits.push(hand.targets[0]);break}
   w.effect('shutter',a,{end:b,d:.32});a.swing=.25
   smash(b,Math.max(0,45-pulseDamage*hand.n/power),push,v)
  }else for(let i=0;i<3;i++)later(w,i*.265,()=>{if(!a.dead&&!b.dead){w.effect('shutter',a,{end:b,d:.28});a.swing=.25;smash(b,15,i===2?push:38,v)}})
  break}
 case 8:{
  w.effect('tape',a,{end:b,d:.91})
  later(w,hand?0:.29,()=>{if(!a.dead&&!b.dead){b.air=b.hang=.4;smash(b,16,Math.min(2210,705+distance(a,b)*4.6),dir(b,a),.76)}});break}
 case 18:{
  const points=info?info.points:targets.map(p=>({x:p.x,y:p.y}))
  w.effect('wave',a,{r:216,color:'#ff6525',src:a})
  for(const pt of points)w.effect('eruption',pt,{d:.81})
  later(w,.17,()=>{
   if(a.dead)return
   for(const enemy of enemies()){
    const hitSpot=points.some(pt=>distance(pt,enemy)<155)
    if(hitSpot||distance(a,enemy)<182)smash(enemy,a.boss?30:21,a.boss?468:490,dir(a,enemy),.38)
   }
  });break}
 case 11:{
  targets.forEach((victim,i)=>{let pt={x:victim.x,y:victim.y}
   w.effect('mark',pt,{d:.68+i*.19,r:117,color:'#f24668'})
   later(w,.19*i,()=>{if(a.dead)return;w.effect('scoop',a,{end:pt,d:.68})
    later(w,.68,()=>{pop(pt,117);enemies().forEach(p=>{if(distance(pt,p)<117){if(!p.guard)p.slow=1.92;smash(p,13,258,dir(a,p),.34)}})})})
   });break}
 }
 return true
}
function step(w){
 if(w.done)return
 w.t=++w.tick*DT
 w.r=R-limit((w.t-BATTLE.shrinkAt)*BATTLE.shrinkRate,0,170)
 let tasks=w.queue;w.queue=[]
 for(const q of tasks)if(q.at<=w.t)q.fn();else w.queue.push(q)
 let list=w.pets.filter(p=>!p.dead)
 for(const p of list){
  const {s}=p
  for(const f of ['cd','stun','slow','guard','haste','flash','ice','think','air','action','swing'])p[f]=Math.max(0,p[f]-DT)
  if(p.control&&p.id===4){
   const h=p.control,u=limit((w.tick-h.start)/22,0,1)
   p.x=h.from.x+(h.center.x-h.from.x)*u;p.y=h.from.y+(h.center.y-h.from.y)*u
   continue
  }
  if(p.air>0&&p.jump){
   let q=1-p.air/p.hang;p.x=p.jump.sx*(1-q)+p.jump.x*q;p.y=p.jump.sy*(1-q)+p.jump.y*q;continue
  }else if(!p.air)p.jump=null
  gain(p,DT*(p.boss?26:ENERGY.perSecond))
  if(p.side&&p.bot<=w.t&&!p.charge&&available(w,p))prepare(w,p)
  if(!p.think||!p.target||p.target.dead){
   const choices=living(w,p)
   if(!choices.length)continue
   let best=1e6
   for(const b of choices){
    const cost=distance(p,b)+w.rand()*45+(b.i===p.i?-22:0)+(p.target===b?-28:0)
    if(cost<best){best=cost;p.target=b}
   }
   p.think=.48
  }
  const b=p.target,d=distance(p,b),[x,y]=dir(p,b),attack=s.ranged?213:p.boss||b.boss?142:112
  let mx=0,my=0
  if(!p.stun&&!p.ice&&!p.air&&!p.charge&&!p.control){
   const v=s.speed*(p.haste?1.46:1)*(p.slow?.52:1)
   const f=d>attack*.9?1:s.ranged&&d<128?-.28:p.cd>.5?-.55:.32
   const lat=Math.sin(p.phase+w.t*2.4)*(d<attack*1.13?.72:.19)
   mx=(x*f+y*lat)*v;my=(y*f-x*lat)*v
   const rad=distance(origin,p),edge=w.r-104
   if(rad>edge){
    const k=limit((rad-edge)/86,0,1)
    mx=mx*(1-k)-p.x/rad*k*v*1.17;my=my*(1-k)-p.y/rad*k*v*1.17
   }
   if(!p.cd&&d<=attack&&!b.air){
    p.count++;p.swing=.27
    const strong=p.count%3===0
    p.cd=(p.boss?.68:1)*(1.45+w.rand()*.46)*(p.haste?.55:1)*(p.slow?1.38:1)*(s.ranged?1.1:1)
    const delay=s.ranged?.27:.13
    if(s.ranged)w.effect('ball',p,{end:b,d:delay,color:p.side?'#ff714d':'#1fb99e',small:true})
    else force(p,x,y,117)
    later(w,delay,()=>{
     if(!b.dead&&(s.ranged||!p.dead&&distance(p,b)<160)){
      const k=(s.ranged?166:208)*(strong?1.6:1)
      hit(w,p,b,s.atk*(strong?1.38:1),k,[x,y],strong?.36:.2,strong)
      if(!s.ranged)force(p,-x,-y,142)
     }
    })
   }
  }
  p.dx+=(mx-p.dx)*.17;p.dy+=(my-p.dy)*.17
  p.x+=(p.dx+p.vx)*DT;p.y+=(p.dy+p.vy)*DT
  const icy=w.frost&&w.frost.until>w.t&&p.side!==w.frost.side&&!p.guard&&distance(p,w.frost)<180
  if(icy)p.slow=.12
  const damp=icy?.98:.947;p.vx*=damp;p.vy*=damp
 }
 for(let n=0;n<2;n++)for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
  let a=list[i],b=list[j],d=distance(a,b)
  const gap=a.boss||b.boss?106:88
  if(d>=gap||a.air||b.air)continue
  const [x,y]=d?dir(a,b):[1,0],wgt=b.s.mass/(a.s.mass+b.s.mass)
  const k=(gap-d)*.9
  a.x-=x*k*wgt;a.y-=y*k*wgt;b.x+=x*k*(1-wgt);b.y+=y*k*(1-wgt)
  const f=(a.vx-b.vx)*x+(a.vy-b.vy)*y
  if(f>0){force(a,-x,-y,f*wgt*1.22);force(b,x,y,f*(1-wgt)*1.22)}
 }
 for(const p of list){
  let r=distance(origin,p)
  if(r>w.r&&!p.air)out(w,p)

 }
 const alive=[0,1].map(i=>w.pets.filter(p=>p.side===i&&!p.dead))
 if(!alive[0].length||!alive[1].length||w.t>=BATTLE.limit){
  const score=arr=>arr.length*1000+arr.reduce((v,p)=>v+(100*p.hp/p.s.hp),0)
  const diff=score(alive[0])-score(alive[1])
  w.done=true;w.win=w.boss&&alive[1].length?1:Math.abs(diff)<.01?2:diff>0?0:1
 }
}
if(typeof module!=='undefined')module.exports={roleOf,world,step,engage,pulse,cast,startPos,SPEC,windowFor,plan,available,ENERGY,BATTLE}

