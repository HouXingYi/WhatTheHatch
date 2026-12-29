// Deterministic field gallery uses the production meshes, skill timings, world
// and director. The off-line target changes no aspect of the release client.
import { chromium } from "playwright-core";
import { buildSync } from "esbuild";
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const root = "test-results/show/";
mkdirSync(root, { recursive: true });
const bundle = buildSync({
  stdin: {
    contents: `
import {all} from './src/combat/roster';
import {renderer} from './src/combat/renderer';
import {createDirector} from './src/combat/stageDirector';
import {practice} from './src/combat/field/practice';
import {game,step,release,DT} from './src/combat/field/physics';
import {activate} from './src/combat/field/skills';
const ground=document.getElementById("field"),fx=document.getElementById("fx");
const R=renderer(ground),noop=()=>{};
const options={focus:true,reduced:false};
const catalog={};
for(const c of all)catalog[c.form]=[c.name,c.pair,c.move,c.short,c.story,c.id];
const dir=createDirector({root:document,renderer:R,sound:noop,pic:()=>"",catalog,textAt:noop,options});
const out=document.createElement('canvas');
const c=out.getContext("2d");
const w=284,h=232;
out.width=w*4;out.height=h*5;
const animals=all.slice().sort((a,b)=>a.slot-b.slot);
let tick;
const emit=(type,p,d)=>{if(type!=="launch"&&type!=="windup")dir.visual(type,p,d)};
// Reject invalid coordinates even if the software canvas would ignore them.
for(const name of ["ellipse","arc","lineTo","translate","rotate","scale","quadraticCurveTo","moveTo"]){
 const orig=CanvasRenderingContext2D.prototype[name];
 CanvasRenderingContext2D.prototype[name]=function(...params){
  if(params.some(p=>typeof p==="number"&&!isFinite(p)))throw Error("Non-finite "+name+" at "+tick);
  return orig.apply(this,params)
 }
}
const oldDraw=R.draw;
R.draw=(...args)=>{if(args.some(p=>typeof p==="number"&&!isFinite(p)))throw Error("Non-finite GL at "+tick);
 oldDraw(...args)};
const cam=(world,i,k,card)=>{
 tick=card.id+" f"+k;
 dir.drawWorld(world,world.t,DT,"fight",null);
 const x=(i%4)*w,y=Math.floor(i/4)*h;
 for(const layer of [ground,fx])c.drawImage(layer,40,88,560,464,x,y,w,h);
 c.fillStyle="#dae5fa";c.font="bold 13px system-ui";c.fillText(String(card.slot)+" "+card.name,x+9,y+18);
};
window.fieldSheet=(offset,frame)=>{
 c.fillStyle="#2c4560";c.fillRect(0,0,out.width,out.height);
 for(let i=0;i<20;i++){
  const card=animals[offset+i];
  dir.reset();
  const world=practice(card.n,emit);
  if(!release(world,world.pets[0],4))throw Error("Can't release "+card.id);
  R.prepare(world.pets.map(p=>p.form),{});
  for(let k=1;k<=frame;k++){
    if(!world.done)step(world);
    dir.advance(DT);
    if(k===frame)cam(world,i,k,card)
  }
 }
 return out.toDataURL("image/jpeg",.90);
};
window.guardians=()=>{
 c.fillStyle="#2c4560";c.fillRect(0,0,out.width,out.height);
 for(let i=0;i<4;i++){
  const boss=animals[76+i];dir.reset();
  const world=game([9,13,14],[boss.n],24,emit,undefined,{boss:boss.id});
  world.botAt=Infinity;
  R.prepare(world.pets.map(p=>p.form),{});
  activate(world,world.pets[3],4);
  for(let k=1;k<=81;k++){
    if(!world.done)step(world);dir.advance(DT);
    if([9,27,48,63,80].includes(k))cam(world,i+4*[9,27,48,63,80].indexOf(k),k,boss)
  }
 }
 R.dispose();
 return out.toDataURL("image/jpeg",.92);
}
`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  target: ["chrome61", "es2017"],
}).outputFiles[0].text;
const browser = await chromium.launch(
  process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : { channel: "chrome" },
);
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setContent(
    '<body><div class="sky"></div><canvas id="field" width="640" height="640"></canvas><canvas id="fx" width="640" height="640"></canvas><div id="cyanCast"></div><div id="redCast"></div></body>',
  );
  await page.addScriptTag({ content: bundle });
  function save(name, bytes) {
    writeFileSync(
      root + name + ".jpg",
      Buffer.from(bytes.split(",")[1], "base64"),
    );
  }
  for (const time of [14, 31, 55, 79])
    for (let i = 0; i < 80; i += 20) {
      save(
        "field-" + time + "-" + i,
        await page.evaluate(
          ([i, frame]) => window.fieldSheet(i, frame),
          [i, time],
        ),
      );
    }
  save("guardians", await page.evaluate(() => window.guardians()));
  assert.deepEqual(errors, []);
  console.log(
    "80 live moves at four ticks and four wild guardian tells. See " + root,
  );
} finally {
  await browser.close();
}
