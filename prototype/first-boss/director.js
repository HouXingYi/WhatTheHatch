const switches=[['slow','慢动作'],['zoom','镜头拉近'],['focus','目标高亮'],['tips','时机提示']]
const options={slow:true,zoom:true,focus:true,tips:true}
let focusX=0,focusY=0,camZoom=1,record=[],replaying=false,playIndex=0
function currentShot(){
 let f=null
 for(const v of fx)if(v.type==='cast'&&(!f||!v.p.side||f.p.side))f=v
 return f
}
function rate(){
 const f=currentShot()
 if(!options.slow)return 1
 if(f){
  const a=f.age
  if(a<.19)return .52
  if(Math.abs(a-([.68,.74,.1,.29,.76,.31,.54,0,.3,0,0,.77][f.p.id]))<.105)return .47
 }
 if(w.pets.some(v=>v.charge&&!v.dead&&v.charge.until-w.t<.46))return .68
 return 1
}
function focusShot(w,dt){
 const f=currentShot(),q=f?limit(f.age/f.d,0,1):0
 let k=f?Math.min(1,q*8,(1-q)*3.7):0
 const factor=options.zoom?k:0
 let x=0,y=0
 if(f){
 const t=f.targets.length===1?f.targets[0]:f.center
 x=(f.p.x+t.x)*.5;y=(Y(f.p,56)+Y(t,56))*.5-350
 }
 const r=Math.min(1,dt*17)
 camZoom+=(1+.178*factor-camZoom)*r
 focusX+=(x*factor-focusX)*r;focusY+=(y*factor-focusY)*r
 const zoom=phase==='lobby'||!options.zoom?1:camZoom
 const style='translate('+(-focusX*(zoom-1)/8)+'%,'+(-focusY*(zoom-1)/7)+'%) scale('+zoom+')'
 field.style.transform=overlay.style.transform=style
 const dim=k*(options.focus?.86:0)
 document.querySelector('.sky').style.filter=dim?'brightness('+(1-.45*dim)+')':''
 return {f,dim,q}
}
function reticle(p,hero,alpha,t){
 const c=ctx;c.save();c.globalAlpha=alpha;c.translate(X(p),Y(p)+4);c.scale(1,.54)
 const col=hero?'#ffe654':p.side?'#ff4860':'#38f8eb'
 c.rotate(t*2)
 for(let j=0;j<4;j++){
 c.rotate(PI/2)
 c.beginPath();c.arc(0,0,64,.18,1.18);fill(null,col,7)
 path([67,-9,56,0,67,9],col,'#fff',2)
 }
 c.restore()
}
function impact(f,q){
 const c=ctx,s=1-q,u=X(f.at),v=Y(f.at,53)
 c.save();c.translate(u,v);c.rotate(f.angle)
 c.globalAlpha=s
 const halo=c.createRadialGradient(0,0,0,0,0,134)
 halo.addColorStop(0,'#fff');halo.addColorStop(.32,f.color+'a2');halo.addColorStop(1,f.color+'00')
 ellipse(0,0,134,134,halo)
 for(let i=0;i<13;i++){
 const a=i*TAU/13,r=(46+(i%4)*21)*Math.sqrt(q)
 c.save();c.rotate(a)
 path([r,-6*s,r+74*s,0,r,6*s],i%2?'white':'#fff076')
 if(i%3===0)star(r+31,0,17*s,'white')
 c.restore()
 }
 c.lineWidth=6*s;c.strokeStyle='#fffcce'
 for(let i=0;i<2;i++)ellipse(28+q*80-i*30,0,22*s,(34+i*28)*s,null,i?'#fff':f.color,7*s)
 c.restore()
}
function cinematic({f,q}){
 const c=ctx,x=X(f.p),y=Y(f.p,70)
 c.save()
 let t=f.targets.length===1?f.targets[0]:null
 if(t&&t!==f.p&&!t.dead&&q<.54){
   const u=X(t),v=t.drawY||Y(t,65),l=norm(u-x,v-y)
   if(l>100){
   c.save();c.translate(x,y);c.rotate(Math.atan2(v-y,u-x))
   c.globalAlpha=1-q
   for(let i=50+(q*190)%24;i<l-45;i+=24)path([i,-8,i+10,0,i,8],null,'#fff873',5)
   c.restore()
   }
 }
 const intensity=Math.max(0,1-q*2.85)
 if(intensity>0){
 c.translate(400,350)
 c.globalAlpha=intensity*.78
 for(let i=0;i<44;i++){
  let a=i*2.39996,l=315+53*sn(i*8.21)-intensity*68
  c.save();c.rotate(a);path([510,-10,l,0,510,7],i%3?'#fff':f.p.s.color);c.restore()
 }
 }
 c.restore()
}
function resultLine(p){
 if(p.miss)return '落空'
 if(!p.used)return p.dead?'未放招':'未使用'
 if(p.canceled)return '被打断'
 if(p.id===2){
  if(p.savedSkill)return '挡下 '+p.savedSkill+' 次冲击'
  if(p.pulls)return '回拉 '+p.pulls+' 只'
  if(p.blocked)return '挡下 '+p.blocked+' 击'
  if(p.heal)return '回血 +'+Math.round(p.heal)
  return p.guard?'护盾生效中':'未挡到攻击'
 }
 if(p.kills.length)return '淘汰 ×'+p.kills.length
 if(p.stop)return '打断'+catalog[p.stop.form][0]
 if(p.hits.length){
 if(p.id===6)return '连击 ×'+p.contacts
 if(p.id===1)return '抛飞'+catalog[p.hits[0].form][0]
 if(p.id===8)return '拉回'+catalog[p.hits[0].form][0]
 return '命中 '+p.hits.length+' 只'
 }
 return w.t-p.castAt<1.15&&!w.done?'发动中…':'未命中'
}
function battleHud(w,scene){
 const a=w.pets.find(p=>p.charge&&!p.dead)
 if(a){
 let k=(a.charge.until-w.t)/(a.boss?1.9:a.id===11?1.52:1.32)
 let x=X(a),y=Math.max(112,Y(a,147))
 ctx.save();ctx.translate(x,y)
 path([-58,-8,58,-8,58,8,-58,8],'#43193b','#fff',3)
 path([-55,-5,-55+110*(1-k),-5,-55+110*(1-k),5,-55,5],'#ff4360')
 label(0,-25,'蓄力中',22,'#fff','#bd1f45',6)
 ctx.restore()
 }
 for(let side of [0,1]){
 const f=fx.slice().reverse().find(e=>e.type==='cast'&&e.p.side===side)
 const root=$(side?'redCast':'cyanCast')
 const caster=f?f.p:(side?a:null)
 root.hidden=!caster
 if(caster){
  if(root.dataset.id!==String(caster.form)){
   root.dataset.id=caster.form
   root.innerHTML=pic(caster.form)+'<div><small></small><b></b></div>'
  }
  const name=catalog[caster.form]
  textAt(root.querySelector('small'),f?name[0]:'蓄力中')
  let value=name[2]
  if(f&&f.age>.87&&!side)value=resultLine(caster)
  textAt(root.querySelector('b'),value)
 }
 }
}

function parry(p,q){
 const c=ctx,x=X(p),y=Y(p,56),s=1-q
 c.save()
 c.translate(x,y);c.scale(1+.36*q,1+.36*q)
 const wall=c.createRadialGradient(0,0,32,0,0,72)
 wall.addColorStop(0,'#37faff03');wall.addColorStop(.8,'#47deff67');wall.addColorStop(1,'#b8ffffab')
 ellipse(0,0,70,76,wall,'#fff',4*s)
 for(let j=0;j<12;j++){
 const a=j*TAU/12+q*.8,r=77+sn(q*PI)*13
 star(co(a)*r,sn(a)*r,j%2?7*s:15*s,j%2?'#8fffeb':'#fff7a9')
 }
 c.rotate(.1)
 path([-24,-48,0,-58,24,-48,21,-20,0,-5,-21,-20],'#048ca7','#fff',4)
 path([-10,-35,-2,-26,11,-42],null,'#ffed63',6)
 c.restore()
}