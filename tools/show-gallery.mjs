// Off-line visual regression sheet. No review controls or exports are bundled.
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
import {makeCutIn} from './src/combat/show/comic';
const notes=[];
const presentation=makeCutIn(document.body,id=>notes.push(id),false);
const layers=document.querySelectorAll(".burst-panel canvas");
const out=document.createElement('canvas');
const c=out.getContext("2d");
const w=245,h=Math.round(326/440*w);
out.width=w*4;out.height=h*5;
const animals=all.slice().sort((a,b)=>a.slot-b.slot);
window.sheet=(offset,star,t)=>{
 c.clearRect(0,0,out.width,out.height);
 for(let i=0;i<20;i++){
  const card=animals[offset+i],p={card,form:card.form};
  presentation.prepare([p],{[card.id]:star});
  if(presentation.start(p,4)<.5) throw Error("No cut-in for "+card.id);
  presentation.draw(t);
  const x=(i%4)*w,y=Math.floor(i/4)*h;
  for(const layer of layers)c.drawImage(layer,x,y,w,h);
  presentation.draw(.92);
  if(notes.length!==1||notes.pop()!=="cast:"+card.id)throw Error("Duplicate or missing sound "+card.id);
  presentation.hide();
 }
 return out.toDataURL("image/jpeg",.9);
};
window.welcome=()=>{
 out.width=880;
 out.height=652;
 for(let j=0;j<4;j++){
  const card=animals[76+j],p={card,form:card.form,boss:true};
  presentation.prepare([p]);
  presentation.start(p,4);
  presentation.draw(.61);
  for(const layer of layers)c.drawImage(layer,j%2*440,Math.floor(j/2)*326,440,326);
  if(notes.pop()!=="cast:"+card.id)throw Error("Missing introduction "+card.id);
  presentation.hide();
 }
 return out.toDataURL("image/png");
};
window.stopShow=()=>presentation.dispose();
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
  await page.setContent("<body></body>");
  await page.addScriptTag({ content: bundle });
  for (const [star, time] of [
    [1, 0.54],
    [5, 0.79],
  ])
    for (let i = 0; i < 80; i += 20) {
      const bytes = await page.evaluate(
        ([i, star, t]) => window.sheet(i, star, t),
        [i, star, time],
      );
      writeFileSync(
        root + "lineup-" + star + "-" + i + ".jpg",
        Buffer.from(bytes.split(",")[1], "base64"),
      );
    }
  const welcome = await page.evaluate(() => window.welcome());
  writeFileSync(
    root + "welcome.png",
    Buffer.from(welcome.split(",")[1], "base64"),
  );
  await page.evaluate(() => window.stopShow());
  assert.deepEqual(errors, []);
  console.log(
    "80 close-ups at two poses and two ranks, one sound cue each. See " + root,
  );
} finally {
  await browser.close();
}
