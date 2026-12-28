const $=id=>document.getElementById(id),field=$('field'),overlay=$('fx'),ctx=overlay.getContext('2d')
const R3=renderer(field),viewCanvas=$('model'),V3=renderer(viewCanvas)
const shot={}
for(const id of IDS){V3.inspect(id,-.34,.5,1.046);shot[id]=viewCanvas.toDataURL('image/webp',.9)}
let sceneDim=0,ac,audio=true,quiet=0,shake=0,fx=[],freeze=0
function sound(kind){
 if(!audio||!ac)return
 const t=ac.currentTime
 const tone=(f,end,span,amp=.07,type='sine',lag=0)=>{
 const o=ac.createOscillator(),v=ac.createGain(),q=t+lag
 o.type=type;o.frequency.setValueAtTime(f,q);o.frequency.exponentialRampToValueAtTime(end,q+span)
 v.gain.setValueAtTime(.0001,q);v.gain.linearRampToValueAtTime(amp,q+.012);v.gain.exponentialRampToValueAtTime(.0001,q+span)
 o.connect(v);v.connect(ac.destination);o.start(q);o.stop(q+span+.02)
 }
 if(kind==='tier'){tone(660,990,.09,.05);tone(1046,1318,.1,.042,'triangle',.055)}
 else if(kind==='miss')tone(275,120,.24,.075,'triangle')
 else if(kind==='perfect')[740,988,1480,1976].forEach((n,i)=>tone(n,n,.24,.065,'triangle',.061*i))
 else if(kind==='opportunity'){tone(785,790,.17,.079);tone(1175,1194,.26,.084,'sine',.079);tone(1568,1568,.21,.024,'triangle',.103)}
 else if(kind==='alarm'){tone(295,325,.23,.036,'square');tone(354,390,.23,.027,'square',.24)}
 else if(kind==='break'){tone(790,160,.38,.071,'sawtooth');tone(1000,338,.33,.036,'square',.07)}
 else if(kind==='parry'){tone(984,1780,.3,.045);tone(1302,1900,.4,.04,'sine',.06)}
 else if(kind==='hit'){if(t>quiet){quiet=t+.05;tone(308,58,.127,.082,'triangle')}}
 else if(kind==='boom'){tone(178,34,.39,.16,'triangle');tone(480,92,.12,.05,'square')}
 else if(kind==='bye')tone(800,76,.69,.065,'triangle')
 else if(kind==='click')tone(594,808,.12,.04)
 else if(kind==='win'||kind==='lose')(kind==='win'?[523,659,784,1046,1318]:[392,330,294,196]).forEach((n,i)=>tone(n,n,.48,.08,'triangle',i*.104))
 else if(kind===4||kind===0||kind===11)for(let i=0;i<9;i++)tone(280+i*46,496+i*89,.135,.044,'sine',i*.062)
 else if(kind===1)tone(184,1192,.86,.053,'triangle')
 else if(kind===6||kind===3){for(let i=0;i<(kind===3?1:3);i++)tone(1330,86,.095,.034,'square',i*.34)}
 else if(kind===8)tone(1264,125,.51,.066,'triangle')
 else [698,988,1397].forEach((n,i)=>tone(n,n*1.02,.36,.045,'sine',i*.085))
}
function visual(type,p,d){
 if(type==='cast'&&p.id===18)sound('boom')
 if(type==='warning')sound('alarm')
 if(type==='break')sound('break')
 if(type==='parry')sound('parry')
 if(type==='hit'&&d.skill&&!d.protected){
    freeze=.062;shake=.186
    fx.push({type:'impact',p,at:{x:p.x,y:p.y},age:0,d:.44,angle:Math.atan2(d.y*sn(P),d.x),color:d.src.s.color,id:d.src.id})
 }
 let dur=d.d||({hit:.39,out:.82,wave:.54,cast:1.16})[type]
 if(type==='hit'&&d.direct)dur=.074
 if(type==='hit'){sound(d.big?'boom':'hit');if(d.big&&!d.skill){freeze=.027;shake=.06}}
 if(type==='cast'){sound(p.id);fx=fx.filter(f=>f.type!=='cast'||f.p.side!==p.side)}
 if(type==='out'){sound('bye');shake=.155}
 fx.push({p,type,x:p.x,y:p.y,age:0,...d,d:dur,dir:type==='hit'?[d.x,d.y]:null,at:{x:p.x,y:p.y}})
}
function ellipse(x,y,w,h,c,stroke,l=1){ctx.beginPath();ctx.ellipse(x,y,Math.abs(w),Math.abs(h),0,0,TAU);fill(c,stroke,l)}
function fill(c,s,l){if(c){ctx.fillStyle=c;ctx.fill()}if(s){ctx.strokeStyle=s;ctx.lineWidth=l;ctx.stroke()}}
function path(list,c,s,l){ctx.beginPath();for(let i=0;i<list.length;i+=2)ctx.lineTo(list[i],list[i+1]);if(c)ctx.closePath();fill(c,s,l)}
function star(x,y,r,c){
 let a=[];for(let i=0;i<8;i++){let d=i*PI/4,l=r*(i%2?.31:1);a.push(x+co(d)*l,y+sn(d)*l)}
 path(a,c)
}
function label(x,y,msg,s,c='#fff',o='#2a2156',l=6){
 ctx.font='1000 '+s+'px "Microsoft YaHei",system-ui';ctx.textAlign='center';ctx.textBaseline='middle'
 ctx.strokeStyle=o;ctx.lineWidth=l;ctx.strokeText(msg,x,y);ctx.fillStyle=c;ctx.fillText(msg,x,y)
}
const X=p=>400+p.x,Y=(p,h=0)=>Y0+p.y*sn(P)-h*co(P)
function drawWorld(w,time,dt){
 const {draw}=R3
 let sx=shake*co(103*time)*34,sy=shake*sn(132*time)*39
 shake=Math.max(0,shake-dt)
 R3.begin(P,350-Y0-sy,sx)
 const scene=focusShot(w,dt),preview=qte&&options.focus,dim=preview?.72:scene.dim;sceneDim=dim
 draw('stage',0,0,0,w.r,0,1,0,0,0,0,0,0,0,[1,1,1],-dim*.82);draw('stripe',0,.1,0,w.r,w.t>BATTLE.shrinkAt?(w.t-BATTLE.shrinkAt)*.33:0)
 let c=ctx;c.setTransform(overlay.width/800,0,0,overlay.height/700,0,0);c.clearRect(0,0,800,700)
 c.save();c.translate(sx,sy);c.lineCap=c.lineJoin='round'
 for(let f of fx){
 let q=f.age/f.d,p=f.p,u=f.end
 switch(f.type){
 case 'ice':
  draw('ice',p.x,1,p.y,180*Math.min(1,q*14,(1-q)*6))
  for(let i=0;i<9;i++){let a=i*TAU/9;draw('shard',p.x+150*co(a),0,p.y+150*sn(a),Math.max(0,1-2.6*q)*38,a,1,co(a)*.32)}
  break
 case 'swirl':draw('whirl',p.x,0,p.y,207,10*q);break
 case 'scoop':draw('ball',p.x*(1-q)+u.x*q,65*(1-q)+195*sn(PI*q),p.y*(1-q)+u.y*q,24,0,1,0,0,0,0,0,0,.04,[.83,.4,.98]);break
 case 'mark':
  ellipse(X(p),Y(p),f.r,f.r*sn(P),f.color+'20',f.color,4)
  ellipse(X(p),Y(p),f.r*q,f.r*sn(P)*q,null,'#ffffffbd',4)
  break
 }
 }
 for(const p of w.pets){
 const isCaster=preview?qte.p===p:scene.f&&scene.f.p===p,locked=preview?qte.targets.includes(p):scene.f&&scene.f.targets.includes(p)
 const strength=isCaster||locked?dim:-dim*.86
 let b=w.t-p.time
 if(p.dead&&b>.85)continue
 let hop=p.air?sn(PI*p.air/p.hang):0
 let move=norm(p.dx,p.dy)/134,age=p.miss?10:w.t-p.castAt
 let jump=p.dead?0:hop*(p.jump?179:115)
 let x=p.x,z=p.y,h=jump+Math.abs(sn(time*7.5))*move*8
 let lean=limit(-p.dx*.001,-.14,.14)+sn(time*4+p.phase)*.025
 if(p.control&&!p.dead){
  const m=p.control,d=w.tick-m.last,t=(w.tick-m.start)/12
  if(p.id===4){h=128*Math.sin(Math.min(1,t)*PI/2)+sn(time*7)*4;lean=.12*sn(t*3)}
  if(p.id===6&&m.targets[0]){
   const v=dir(p,m.targets[0]),k=52*Math.max(0,1-d/3)
   x+=v[0]*k;z+=v[1]*k;lean-=k*.008
  }
  if(p.id===0)lean+=sn(t*28)*.15
 }
 let scale=p.boss?(w.t?202:219):(w.t?110:139)*(p.s.mass*.116+.89)
 let action=Math.max(0,sn(Math.min(1,p.swing/.27)*PI))
 if(p.id===3&&age>.55&&age<.99)action=sn(PI*(age-.55)/.44)
 if(p.id===4&&age>.73&&age<1.24)action=sn(PI*(age-.73)/.51)
 if(p.id===1&&age<.87)h+=36*sn(PI*age/.87)
 if(p.id===2||p.id===1)h+=6+sn(3*time+p.phase)*5
 if(p.dead){
 if(p.reason==='hp'){h=Math.max(0,54-95*b);scale*=Math.max(.001,1-1.7*b);lean+=Math.min(1.47,b*6)}
 else{x*=1+b*.71;z*=1+b*.71;h=74+240*b-754*b*b;scale*=1-b;lean+=b*7}
 }else{
 draw('shadow',x+4,2,z+6,54)
 draw('pad'+p.side,x,3,z,55,0,1,0,0,0,0,0,0,0,[1,1,1],Math.min(strength,0)*.78)
 }
 if(p.target&&action){const vec=dir(p,p.target);x+=action*vec[0]*14;z+=action*vec[1]*14}
 if(p.id===6&&age<(p.directFlash?.265:.795)&&p.targets?.[0]){let v=dir(p,p.targets[0]),k=sn((age%.265)/.265*PI)*56;x+=v[0]*k;z+=v[1]*k}
 let yaw=p.target?limit((p.target.x-p.x)/97,-1,1)*1.12:-p.x*.0026
 p.yaw=p.yaw==null?yaw:p.yaw+limit(dt*14,0,1)*(yaw-p.yaw)
 let m=R3.cache[p.form],size=scale/Math.max(m.hi[1],m.hi[0]-m.lo[0])
 let stretch=1+sn(time*3.7+p.phase)*.023-action*.119+p.flash*.89
 if(p.stun>.4)lean+=.154*sn(23*time)
 draw(p.form,x,h+4,z,size,p.yaw,stretch,lean,0,time,action,move,p.flash*3.9,.025+Math.max(0,strength)*.035,isCaster?[1,.91,.25]:p.side?[1,.32,.25]:[.32,1,.92],strength)
 p.drawY=Y(p,h+scale*.52)
 if(p.boss||p.form===18){
 for(let j=0;j<6;j++)star(X(p)+sn(time*4+j*5)*scale*.38,Y(p,scale*(.8+((time*.72+j/6)%1)*.49)),(j%3+2)*1.6,j%2?'#ff7526':'#ffdf45')
 }
 if(strength>0)reticle(p,isCaster,strength,time)
 if(p.guard)draw('parasol',x,scale+11+h,z,66,.35*time)
 if(p.dead)continue
 let speed=norm(p.vx,p.vy)
 if(speed>198){
 for(let j=-1;j<2;j++){
 let u=x+400+j*p.vy/speed*22,v=Y(p,56)-j*p.vx/speed*23
 path([u,v,u-p.vx*.19,v-p.vy*.12],null,'#ffffffe0',j?3:7)
 }}
 if(p.stun>.49)for(let j=0;j<3;j++)star(X(p)+32*sn(time*6+j*2.09),Y(p,h+scale+10)+6*co(time*6+j*2.09),10,'#ffe33b')
 if(!w.t&&p.i!==1)path([X(p)-14,Y(p)+35,X(p)+14,Y(p)+35,X(p),Y(p)+51],p.side?'#f45352':'#059694','white',3)
 else if(w.t){
 c.globalAlpha=1+Math.min(0,strength)*.83
 const hx=X(p)-43,hy=Y(p)+24
 c.save();c.translate(hx,hy)
 c.fillStyle='#fff';c.fillRect(-5,-5,96,22)
 c.fillStyle='#29213f';c.fillRect(-3,-3,92,18)
 c.fillStyle=p.side?'#ff465b':'#11dfb1';c.fillRect(0,0,86*p.hp/p.s.hp,12)
 c.fillStyle='#28214e88';for(let i=1;i<4;i++)c.fillRect(21.5*i,0,2,12)
 c.restore()
 if(distance(origin,p)>w.r-38)ellipse(X(p),Y(p),52,35,null,'#ff4c51',4+sn(time*24)*2);c.globalAlpha=1
 }
 }
 for(let f of fx)if(f.type!=='cast')drawEffect(f)
 if(qte){
  const {p,targets,kind,match,scale,age}=qte,first=targets[0]
  const on=match?'#49ffd1':'#ffd53e'
  const target=p.id===4?p.control.center:p.id===2?p:first
  if(target&&!target.dead){
   const u=X(target),v=p.id===4?Y(target):target.drawY
   if(kind==='ring'){
    if(p.id===8){
     const t=Math.min(1,age/qte.green)
     const to=[X(p),p.drawY,X(p)+(u-X(p))*t,p.drawY+(v-p.drawY)*t]
     path(to,null,'#673622',17);path(to,null,'#ffdd56',11)
    }
    const rad=p.id===4?104:64,ry=p.id===4?rad*.62:rad
    ellipse(u,v,rad,ry,'#41217c33','#44365f',11)
    ellipse(u,v,rad,ry,null,'#fff',6)
    ellipse(u,v,rad*scale,ry*scale,null,'#713620',13)
    ellipse(u,v,rad*scale,ry*scale,null,on,8)
   }else if(kind==='quick'){
    const color=match?'#31ff99':'#ff6b75'
    if(p.id===1)path([X(p),p.drawY,u,v],null,color,5)
    c.save();c.translate(u,v);c.rotate(match?0:age*2)
    for(let k=0;k<4;k++){
     c.rotate(PI/2);path([23,60,60,60,60,23],null,'#3e2557',14)
     path([23,60,60,60,60,23],null,color,9)
    }
    c.restore()
   }
  }
 }else if(scene.f)cinematic(scene)
 battleHud(w,scene)
 c.restore()
}
function drawEffect(f){
 const {p,type,at,end}=f,q=limit(f.age/f.d,0,1),s=1-q,x=X(at),y=Y(at,57),c=ctx
 c.save();c.globalAlpha=Math.min(1,s*4)
 if(type==='impact')impact(f,q)
 else if(type==='parry'){parry(p,q)}
 else if(type==='break'){const u=clip(X(p)+(p.x>0?-94:94),112,688),v=clip(Y(p,107)-q*25,180,490);label(u,v,'打断！',37,'#ffe041')}
 else if(type==='ice'){
 for(let i=0;i<12;i++){
 let a=i*TAU/12+.45*q,r=128+28*sn(4*i)
 star(x+r*co(a),y+33+.68*r*sn(a),7+5*sn(q*17+i),'white')
 }
 }else if(type==='swirl'){
 for(let i=0;i<14;i++){let a=i*TAU/14+8*q,r=225*(1-q)+31
 ellipse(x+r*co(a),y+30+sn(a)*r*.7,5+i%5,5+i%5,'#51d8ffbc','white',2)}
 }else if(type==='eruption'){
  let r=Math.sqrt(q)*112
  ellipse(x,y+34,r,r*.62,'#ff561055','#ff9325',9*s)
  for(let j=0;j<15;j++){
   let a=j*2.4,h=(86+60*sn(j*1.36))*sn(PI*q),u=x+r*sn(a),v=y+28+r*.5*co(a)
   path([u-16*s,v,u,v-h,u+17*s,v],j%3?'#ff532c':'#ffdf49','#a52a17',2)
   star(u,v-h,13*s,'#fff466')
  }
 }else if(type==='wave'){
 let r=f.r*Math.sqrt(q)
 ellipse(x,y+40,r,r*.65,f.color+'29',f.color,12*s)
 ellipse(x,y+40,r*.91,r*.6,null,'#fff',6*s)
 for(let j=0;j<14;j++){let a=j*TAU/14,dx=x+co(a)*r,dy=y+40+sn(a)*r*.65-sn(PI*q)*(32+j%3*24)
 ellipse(dx,dy,9*s,14*s,f.color,'white',2)}
 }else if(type==='cast'){
 let u=p.side?645:155,v=136-15*q
 path([u-130,v+21,u-111,v-23,u+127,v-23,u+112,v+21],p.side?'#df425e':'#087e91','#fff',4)
 label(u,v,catalog[p.form][2],25,'#fff','#302752',3)
 }else if(type==='out'||type==='hit'){
 let big=f.big||type==='out';if(sceneDim&&!f.skill&&type==='hit')c.globalAlpha*=.18
 for(let j=0;j<10;j++){
 let a=j*TAU/10,r=(big?95:45)*Math.sqrt(q),u=x+co(a)*r,v=y+sn(a)*r
 if(j%2)star(u,v,(big?25:13)*s,'#fff')
 else path([u,v,u+co(a+.31)*32*s,v+sn(a+.31)*32*s,u+co(a)*60*s,v+sn(a)*60*s],'#ffef67','#ff9241',2)}
 if(type==='out')label(clip(x,82,718),y-50*q,p.reason==='hp'?'击倒！':'出界！',42,p.reason==='hp'?'#ffa99e':'#ffeb70')
 else if((f.skill||f.direct)&&f.src.id===6&&!p.dead)label(clip(x+47,48,750),y-44-67*q,'−'+f.n,34,'#fff5af','#b1254a',7)
 }else if(type==='heal'){
 label(clip(x,48,750),y-48-55*q,'+'+f.n,32,'#b2ffae','#146859',7)
 }else if(type==='tractor'){
 let u=X(end),v=Y(end)
 const ray=c.createLinearGradient(u,v-206,u,v);ray.addColorStop(0,'#fff');ray.addColorStop(.7,'#7cfff535');ray.addColorStop(1,'#4ffbff77')
 path([u-22,v-206,u-76,v,u+76,v,u+22,v-206],ray)
 for(let i=0;i<12;i++)star(u+sn(i*10)*58,v-202*((q+i*.123)%1),7,'white')
 path([u-22,v-206,u-64,v,u+64,v,u+22,v-206],'#fff59b17','#fffdb2',3)
 ellipse(u,v-206,31,11,'#fff7a7','#a465e5',6)
 for(let i=0;i<3;i++){let k=(q*2+i/3)%1;ellipse(u,v-k*202,65-42*k,14,null,'#fff',3)}
 }else if(type==='aim'||type==='shutter'){
 let u=X(end),v=Y(end,62),r=62-27*q
 if(type==='aim'){ellipse(u,v,r,r,null,'#f3474d',5)
 for(let j=0;j<4;j++){let a=j*PI/2;path([u+co(a)*r*.6,v+sn(a)*r*.6,u+co(a)*r*1.2,v+sn(a)*r*1.2],null,'#ed4141',5)}}
 else {c.save();c.translate(u,v);c.rotate(q*.7);for(let i=0;i<4;i++){c.rotate(PI*.5);path([32,56,56,56,56,32],null,'#fff',6)}c.restore();star(u,v,s*100,'white');for(let i=0;i<7;i++){let k=(q+i*.09)%1;c.fillStyle=i%2?'#ff8743':'#fff8ad';c.fillRect(x*(1-k)+u*k,y*(1-k)+v*k+i*6-22,13,13)}}
 }else if(type==='beam'||type==='ball'||type==='tape'){
 let u=X(end),v=Y(end,61)
 if(type==='ball'){let m=x*s+u*q,n=y*s+v*q-sn(PI*q)*36;ellipse(m,n,11,11,f.color,'#fff',3);star(m,n,9,'white')}
 else if(type==='beam'){path([x,y,u,v],null,'#ffeeaa',10);for(let i=-2;i<3;i++)for(let sig of [-1,1])path([u+i*18-9,v+sig*(29-16*q),u+i*18,v+sig*(13-16*q),u+i*18+9,v+sig*(29-16*q)],'#fffadb','#df3455',3)}
 else{
 let k=Math.min(1,q*3),a=X(p),b=Y(p,53),l=norm(u-a,v-b)*k
 c.translate(a,b);c.rotate(Math.atan2(v-b,u-a))
 c.fillStyle='#ffce35';c.fillRect(0,-9,l,18);c.fillStyle='#49315a'
 for(let i=0;i<l;i+=10)c.fillRect(i,-9,3,8)
 c.fillRect(l,-11,7,22);c.strokeStyle='#fff';c.lineWidth=2;c.strokeRect(0,-10,l,20)
 }
 }
 c.restore()
}
