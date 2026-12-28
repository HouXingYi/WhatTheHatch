const SAVE_KEY='unseen.firstBoss.v1'
const rows=['霸王龙','鳄鱼','章鱼'],cols=['手机','马桶','冰淇淋','飞碟'],catalysts=['不添加','闪电','冰晶']
const initial=()=>({version:1,eggs:3,shards:0,book:{},squad:[],wins:0,matches:0,duels:0,pending:null,partyPos:null,notified:false})
const found=s=>baseIDs.filter(id=>s.book[id]).length
const knows=(s,id)=>IDS.includes(id)&&!!s.book[id]
const opened=(s,id)=>baseIDs.includes(id)&&(baseIDs.indexOf(id)%4!==3||found(s)>=4)
function starsFor(u){return u<.3?1:u<.6?2:u<.82?3:u<.95?4:5}
function hatch(s,id,cat,r){
 if(s.pending||!s.eggs||!opened(s,id)||![0,1,2].includes(cat))return false
 let old=s.book[id]
 if(old&&found(s)<3)return false
 const stars=starsFor(r),fresh=!old
 s.eggs--
 const best=old&&old.stars>stars?old:{stars,cat}
 s.book[id]={...best,order:old?.order||found(s)+1,looks:{...old?.looks,[cat]:Math.max(old?.looks?.[cat]||0,stars)}}
 if(fresh&&s.squad.length<3)s.squad.push(id)
 s.pending={id,cat,stars,fresh}
 return true
}
function prize(s,win,boss){
 if(boss){
  s.duels++
  if(win===0&&!s.book[18]){s.book[18]={stars:5,cat:0,order:13,looks:{0:5}};return '神兽已收服'}
  return win===0?'再次击败熔冠暴君':'挑战未完成 · 随时可再战'
 }
 s.matches++
 if(win===0){s.wins++;s.eggs+=2;return '融合蛋 +2'}
 if(s.shards===1){s.shards=0;s.eggs++;return '两片合成 · 融合蛋 +1'}
 s.shards=1;return '蛋壳 +1 · 再战一场就有蛋'
}
function legal(s){return s?.version===1&&s.book&&Number.isSafeInteger(s.eggs)&&s.eggs>=0&&[0,1].includes(s.shards)&&Array.isArray(s.squad)&&s.squad.length===Math.min(found(s),3)&&new Set(s.squad).size===s.squad.length&&s.squad.every(id=>knows(s,id))&&(found(s)>=3||found(s)+s.eggs===3)}
let savedOK=true
function restore(){
 try{const s=JSON.parse(localStorage.getItem(SAVE_KEY));if(legal(s))return s}catch{savedOK=false}
 return initial()
}
let save=restore(),bossMode=false,resultPaid=false,section='lab',material=0,partner=0,cat=0
function persist(){
 try{localStorage.setItem(SAVE_KEY,JSON.stringify(save));savedOK=true}catch{savedOK=false}
}
function opponents(){
 let nums=baseIDs.slice(),seeded=seed
 return Array.from({length:3},()=>nums.splice((seeded=seeded*16807%2147483647)%nums.length,1)[0])
}
function nextRecipe(){
 let choices=baseIDs.filter(id=>opened(save,id)&&!knows(save,id))
 const preferred=[6,3,11,0,1][found(save)]
 const id=choices.includes(preferred)?preferred:choices.find(n=>Math.floor(baseIDs.indexOf(n)/4)===material)??choices[0]
 if(id!==undefined){const n=baseIDs.indexOf(id);material=Math.floor(n/4);partner=n%4}
}
