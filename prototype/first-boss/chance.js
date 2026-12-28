function offer(w,round){
 if(w.t<round.next||w.done)return null
 let best=-1,pick=null
 for(let p of w.pets.slice(0,3)){
  if(!available(w,p)||w.t<round.hold[p.i])continue
  const [reason,ideal]=windowFor(w,p)
  const wait=w.t-round.last
  let rank=ideal?(reason==='可打断蓄力'||reason==='队友要出界'?8:reason==='大招将至'?7:4):1
  if(!ideal&&wait<3.6)continue
  rank-=p.uses*.3
  if(rank>best){best=rank;pick={p,reason,ideal}}
 }
 return pick
}
function schedule(){return {hold:[0,0,0],last:0,next:2.25}}
function afterOffer(w,round,p,played){
 round.last=w.t;round.next=w.t+(played?1.95:1.6);round.hold[p.i]=w.t+(played?0:4.5)
}
if(typeof module!=='undefined'){
 var {available,windowFor}=require('./fight')
 module.exports={offer,schedule,afterOffer}
}