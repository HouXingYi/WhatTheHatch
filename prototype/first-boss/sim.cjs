const {world,step,cast,startPos,engage,pulse,available,BATTLE}=require('./fight'),{offer,schedule,afterOffer}=require('./chance'),assert=require('node:assert/strict')
const {powers,tiers,timing,rankFor}=require('./ranks')
const pool=[1,4,6,0,8,2]
const policies={scrape:[1],hit:[2],strong:[3],perfect:[4],mixed:[2,3,2,3,3,2],one:[2,4,2,2,4,2],skilled:[3,4,3,4,3,3],clumsy:[0,1,2,1,2,1]}
function run(team,seed,policy,foes){
 const w=world(1,team,foes,startPos(),seed,foes.length===1?1:0),round=schedule()
 let tries=0,perfect=0
 while(!w.done){
 const v=offer(w,round)
 if(!v){step(w);continue}
 const p=v.p
 for(let i=0;i<5&&!w.done;i++)step(w)
 if(!available(w,p))continue
 const lv=p.uses,g=policy[(tries+seed)%policy.length],kind=p.id===0||p.id===6?'mash':p.id===1||p.id===2||p.id===3?'quick':'ring'
 const raw=Math.sin(seed*12.98+p.id*7.56+lv*49.31)*43758.545
 const {target,limit}=timing(kind,lv,raw-Math.floor(raw))
 const cut=tiers[lv][kind],ms=kind==='mash'?(g===4?2260:2600):g?target+((cut[g-1]+(cut[g]||0))/2)*(kind==='ring'&&seed%2?-1:1):limit
 const frames=Math.ceil(ms*.012)
 const taps=kind==='mash'&&g?cut[g-1]:0
 engage(w,p)
 for(let i=0;i<frames&&!p.dead&&!w.done;i++){
 if(taps&&Math.floor((i+1)*taps/frames)>Math.floor(i*taps/frames))pulse(w,p)
 if(p.id===6&&p.control.targets[0]?.dead)break
 step(w)
 }
 if(!p.dead&&!w.done){
 const r=taps?rankFor('mash',p.control.n,lv):g
 if(cast(w,p,null,powers[r])){tries++;perfect+=+(r===4);afterOffer(w,round,p,true);round.next=w.t+2.55}
 }
 step(w)
 }
 assert(w.pets.every(p=>Number.isFinite(p.hp+p.x+p.y)&&(p.boss||p.uses<=2)&&p.energy<=100&&(!p.dead||p.reason)))
 return [+(w.win===0),w.t,tries,perfect,+(w.t>=BATTLE.limit)]
}
const ids=[6,0,5,12,3,13,14,15,16,17,11,1]
let z=481
function draw(){const set=ids.slice();return Array.from({length:3},()=>set.splice((z=(z*16807)%2147483647)%set.length,1)[0])}
const cases=Array.from({length:+process.argv[2]||80},(_,j)=>[draw(),931+j*23,draw()])
for(let boss of [false,true])for(let k of ['clumsy','hit','strong','perfect']){
 const rs=cases.map(([team,seed,foes])=>run(team,seed,policies[k],boss?[18]:foes))
 console.log(boss?'BOSS':'3v3',k,rs.length,rs[0].map((v,j)=>+(rs.reduce((s,a)=>s+a[j],0)/rs.length).toFixed(2)))
}