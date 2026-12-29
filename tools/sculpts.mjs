// Off-line contact sheets, verification and release thumbnails. No test bridge ships.
import { chromium } from "playwright-core";
import { buildSync } from "esbuild";
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const area = process.argv[2] || "all",
  solo = ["aqua", "land"].includes(area);
assert(["aqua", "land", "all", "gods"].includes(area));
const src = solo
  ? `import {${area} as make,${area}View as pose} from './src/creatures/${area}'
const mesh=(id,s,low)=>{let g=new Form(low);make(g,Number(id),s);return g.finish()}
const items=cards.filter(c=>${area === "aqua" ? "c.slot>1&&c.slot<=24&&![8,21].includes(c.slot)||c.slot>=49&&c.slot<=66" : "c.slot>=25&&c.slot<=48||c.slot>=67&&c.slot<=76"}).map(c=>({...c,id:String(c.slot)}))
const giant=()=>false;const angle=c=>pose(c.slot)`
  : area === "gods"
    ? `import {deer,owl} from './src/creatures/guardians'
const mesh=(id,s,low)=>{let g=new Form(low);(id==='tide'?deer:owl)(g);return g.finish()}
const items=cards.filter(c=>[78,79].includes(c.slot));const giant=()=>true;const angle=c=>[c.slot===78?.8:-.21,.09]`
    : `import {geometry as mesh,pose,giant} from './src/creatures'; const items=cards;const angle=c=>pose(c.id)`;
const js = buildSync({
  stdin: {
    contents: `
 import {Form} from './src/p2/sculpt';import {cards} from './src/content'
 import {vertex} from './src/creatures/motion';import {renderer} from './src/p2/renderer'
 ${src}
 const c=document.querySelector('canvas'),report=[]
 const graphics=renderer(c,(id,star,low)=>{
   const t=performance.now(),res=mesh(id,star,low)
   if(!res.vertices.length||!res.vertices.every(Number.isFinite)||!res.indices.every(i=>i<res.vertices.length/11))throw Error(id+' '+star)
   report.push({id,star,low,ms:performance.now()-t,vertices:res.vertices.length/11,triangles:res.indices.length/3})
   return res
 },vertex,giant)
 const sheet=document.createElement('canvas'),ctx=sheet.getContext('2d')
 window.catalog=items;window.report=report
 window.layout=(n,w)=>{sheet.width=5*w;sheet.height=Math.ceil(n/5)*(w+26);ctx.fillStyle='#e4f4f6';ctx.fillRect(0,0,sheet.width,sheet.height);ctx.textAlign='center';ctx.font='bold 15px Microsoft YaHei'}
 window.photo=(i,j,w,star,yaw,act,low,save)=>{
   const a=items[i],g=giant(a.id),s=w/(g?6.22:3.61)
   c.width=c.height=w*2;c.style.width=c.style.height=w+'px'
   const [rot,pitch]=angle(a)
   graphics.start()
   graphics.draw(a.id,w*.5,w*.5,s,2.1,yaw??rot,pitch,act,0,star,low)
   const x=j%5*w,y=Math.floor(j/5)*(w+26)
   ctx.drawImage(c,x,y,w,w)
   ctx.fillStyle='#103549';ctx.fillText(a.slot+' '+a.name,x+w/2,y+w+12)
   if(save&&star>1){
     graphics.start()
     graphics.draw(a.id,w*.5,w*.5,s,2.1,rot,pitch,0,0,star,low)
   }
   return save?c.toDataURL('image/webp',.9):''
 }
 window.save=()=>sheet.toDataURL()
`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
}).outputFiles[0].text;
mkdirSync("test-results", { recursive: true });
const thumb = "game/art/thumb";
if (area === "all") mkdirSync(thumb, { recursive: true });
const b = await chromium.launch(
  process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : { channel: "chrome" },
);
try {
  const p = await b.newPage();
  p.on("pageerror", console.error);
  await p.setContent('<body style="margin:0"><canvas></canvas></body>');
  await p.addScriptTag({ content: js });
  const items = await p.evaluate(() => catalog);
  const sets =
    area === "all"
      ? [
          [1, null, 0, false],
          [2, 0, 0.35, false],
          [3, 1.57, 0.67, false],
          [4, 3.24, 0, false],
          [5, null, 1, false],
          [1, null, 1, true],
          [2, 0.4, 0, true],
          [3, -0.41, 0, true],
          [4, 0, 0, true],
          [5, null, 1, true],
        ]
      : [
          [1, null, 0, false],
          [5, null, 1, false],
          [1, 3.14, 0, true],
        ];
  const width = area === "gods" ? 520 : area === "all" ? 123 : 192;
  for (const params of sets) {
    const [star, , , low] = params;
    const key = area + "-" + star + (low ? "-low" : "");
    await p.evaluate(([n, w]) => layout(n, w), [items.length, width]);
    for (let i = 0; i < items.length; i++) {
      const data = await p.evaluate(
        (args) => photo(...args),
        [
          i,
          i,
          width,
          ...params,
          area === "all" && !low && (star === 1 || !items[i].gate),
        ],
      );
      if (data)
        writeFileSync(
          thumb + "/" + items[i].id + (star === 1 ? "" : "-" + star) + ".webp",
          Buffer.from(data.split(",")[1], "base64"),
        );
    }
    const sheet = await p.evaluate(() => save());
    writeFileSync(
      "test-results/" + key + ".png",
      Buffer.from(sheet.split(",")[1], "base64"),
    );
    console.log(key, items.length);
  }
  const stats = await p.evaluate(() => report);
  writeFileSync("test-results/" + area + ".json", JSON.stringify(stats));
  console.log("max vertices", Math.max(...stats.map((r) => r.vertices)));
} finally {
  await b.close();
}
