const P=.73,Y0=376
function renderer(canvas){
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,preserveDrawingBuffer:false})
 if(!gl)throw Error('请在支持 WebGL 的浏览器中打开本页')
 const pr=gl.createProgram()
 function shader(t,s){let a=gl.createShader(t);gl.shaderSource(a,s);gl.compileShader(a);if(!gl.getShaderParameter(a,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(a));gl.attachShader(pr,a)}
 shader(gl.VERTEX_SHADER,`
 attribute vec3 pos,nor;attribute vec4 rgba;attribute vec2 style;
 uniform vec4 origin,pose,act,view,custom;
 uniform float stroke;
 varying vec3 N;varying vec4 paint;varying float mat;
 mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
 void main(){
 vec3 p=pos,n=nor;mat=style.x;paint=rgba;
 float g=style.y,t=act.x,a=act.y;
 if(g==1.)p.y-=nor.y*.08*act.w;
 if(g==2.)p.x+=.049*sin(5.*t+pos.z*4.);
 if(g==3.){float k=sign(p.x)*(.12*sin(t*5.)+.52*a);vec2 h=vec2(sign(p.x)*.34,1.41);p.xy=rot(k)*(p.xy-h)+h;n.xy=rot(k)*n.xy;}
 if(g==4.||g==5.)p.y+=max(0.,sin(15.*t)*(g==4.?1.:-1.))*act.z*.17;
 if(g==6.)p.y+=.032*sin(t*5.)+a*.37;
 if(g==7.){mat2 m=rot(a*1.01+.038*sin(4.*t));vec2 h=vec2(.92,.16);p.yz=m*(p.yz-h)+h;n.yz=m*n.yz;}
 p+=n*stroke;p.y*=pose.y;p.y-=pose.w;
 if(origin.w>24.&&origin.w<87.&&pose.w==0.&&mat<5.5){
  mat2 up=rot(-.39);vec2 pivot=vec2(.76,0.);
  p.yz=up*(p.yz-pivot)+pivot+vec2(.06,-.17);n.yz=up*n.yz;
 }
 mat2 yaw=rot(-pose.x),pitch=rot(view.x),tilt=rot(pose.z);
 p.xy=tilt*p.xy;n.xy=tilt*n.xy;p.xz=yaw*p.xz;n.xz=yaw*n.xz;
 p=p*origin.w+origin.xyz;
 p.yz=pitch*p.yz;n.yz=pitch*n.yz;N=n;
 gl_Position=vec4((p.xy+view.zw)*vec2(.0025,view.y),-p.z*.00093+stroke*origin.w*.00138,1.);
 }`)
 shader(gl.FRAGMENT_SHADER,`
 precision highp float;
 varying vec3 N;varying vec4 paint;varying float mat;
 uniform vec4 custom;uniform float stroke;uniform float spot;
 vec3 grade(vec3 c){return mix(c,vec3(.065,.052,.195)+c*.18,clamp(-spot,0.,1.));}
 void main(){
 vec3 n=normalize(N);if(n.z<0.)n=-n;
 vec3 base=paint.rgb;
 if(mat>5.){gl_FragColor=vec4(grade(mat>6.5?custom.rgb:base),1.);return;}
 if(stroke>0.){if(mat>.5&&mat<2.5||N.z>.03)discard;
 if(spot>.04){gl_FragColor=vec4(mix(vec3(.22,.1,.19),custom.rgb,spot),1.);return;}
 gl_FragColor=vec4(mix(vec3(.166,.086,.174),vec3(.42,.15,.07),max(0.,base.r-base.b)),1.);return;}
 float a=dot(n,normalize(vec3(-.48,.81,.51)));
 vec3 shade=base*vec3(.81,.65,.77);
 vec3 c=mix(shade,base,.76*smoothstep(-.065,.022,a)+.24*smoothstep(-.51,.64,a));
 c*=mix(vec3(.86,.83,.94),vec3(1.),smoothstep(-.63,-.55,a));
 c+=.039*smoothstep(.61,.7,a)+.045*(1.-n.z);
 float spec=dot(n,normalize(vec3(-.43,.57,.76)));
 if(mat>2.5)c+=.25*smoothstep(.9,.94,spec);
 if(mat<.5)c+=.076*smoothstep(.95,.98,spec);
 if(mat>1.5&&mat<2.5)c=base;
 gl_FragColor=vec4(grade(mix(c,vec3(1.,.92,.75),custom.w)+custom.rgb*max(spot,0.)*.31*(1.-n.z)),1.);
 }`)
 gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr))
 gl.useProgram(pr);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL)
 const uniform=n=>gl.getUniformLocation(pr,n),[o,p,a,v,c,s]=['origin','pose','act','view','custom','stroke'].map(uniform)
 const at=['pos','nor','rgba','style'].map((key,i)=>{let n=gl.getAttribLocation(pr,key);gl.enableVertexAttribArray(n);return n})
 const cache={},types=gl.ARRAY_BUFFER,ix=gl.ELEMENT_ARRAY_BUFFER
 const spot=uniform('spot');let faces=0,calls=0
 function upload(key,m){
 const buf=(type,data)=>{let b=gl.createBuffer();gl.bindBuffer(type,b);gl.bufferData(type,data,gl.STATIC_DRAW);return b}
 cache[key]={b:buf(types,m.v),i:buf(ix,m.t),n:m.t.length,lo:m.lo,hi:m.hi,center:m.center,radius:m.radius}
 }
 function begin(pitch=P,off=350-Y0,x=0,h=700){
 faces=calls=0;gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform4f(v,pitch,2/h,x,off)
 }
 function draw(key,x,y,z,size,yaw=0,stretch=1,tilt=0,center=0,time=0,action=0,walk=0,flash=0,line=0,color=[1,1,1],light=0){gl.uniform1f(spot,light);
 const m=cache[key];gl.bindBuffer(types,m.b);gl.bindBuffer(ix,m.i)
 at.forEach((q,i)=>gl.vertexAttribPointer(q,[3,3,4,2][i],gl.FLOAT,false,56,[0,3,6,10][i]*4))
 gl.uniform4f(o,x,y,z,size);gl.uniform4f(p,yaw,stretch,tilt,center)
 gl.uniform4f(a,time,action,walk,Math.max(0,Math.sin(time*2.12)-.969)*23);gl.uniform4f(c,...color,flash)
 function run(k){gl.uniform1f(s,k);gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_SHORT,0);faces+=m.n/3;calls++}
 run(0);if(line)run(line)
 }
 function plate(rows,n=96){return atelier(g=>{for(const [r,h,b,j,col] of rows){
 g.surface(n,1,(u,v)=>{let a=u*TAU,l=v?b:r;return[sn(a)*l,v?j:h,co(a)*l]},col,6)}})}
 upload('stage',plate([[.04,-.32,.83,-.29,'#5164aa'],[.83,-.29,.95,-.18,'#42538d'],[.95,-.18,.96,-.135,'#85f1ec'],[.96,-.135,1.04,-.12,'#424677'],[1.04,-.12,1.065,-.055,'#e58b53'],[1.065,-.055,1.064,-.025,'#ffb642'],[1.064,-.025,1.052,0,'#ffde74'],[1.052,0,1.006,0,'#fff4c9'],[1.006,0,.988,0,'#ec7147'],[.988,0,.954,0,'#ffc675'],[.954,0,.936,0,'#fff4d0'],[.936,0,.59,0,'#ffdb86'],[.59,0,.575,0,'#ffeeba'],[.575,0,.295,0,'#ffdf8e'],[.295,0,.274,0,'#fff1c4'],[.274,0,0,0,'#ffcf70']]))
 upload('stripe',atelier(g=>{
 for(let j=0;j<40;j++)g.surface(2,1,(u,v)=>{let l=.954+.034*v,a=TAU*(j+.6*u+.25*v)/40;return [sn(a)*l,.001,co(a)*l]},j%2?'#fff2be':'#f5854f',6)
 for(let j of [-1,1])g.surface(1,1,(u,v)=>[j*(.295+u*.64),.002,v*.016-.008],'#fff1c4',6)
 g.surface(10,1,(u,v)=>[v*sn(u*TAU)*(.23-.122*(Math.round(u*10)%2)),.003,v*co(u*TAU)*(.23-.122*(Math.round(u*10)%2))],'#fff4ce',6)
 }))
 for(let n of [0,1])upload('pad'+n,plate([[1,0,.92,0,'#fff9ee'],[.92,0,.77,0,n?'#ee504b':'#008da3'],[.77,0,0,0,n?'#fd9880':'#51ddce']],32))
 upload('shadow',plate([[1,0,0,0,'#c48c5c']],28))
 for(const [key,fn] of Object.entries({
 ball:g=>g.e([0,0,0],1,'#ffffff',0,0,0,7,10),
 shard:g=>g.surface(5,2,(u,v)=>[sn(TAU*u)*sn(v*PI)*.36,v*2,co(TAU*u)*sn(v*PI)*.36],u=>u<.5?'#aafafa':'#56bade',6),
 whirl:g=>{for(let j=0;j<3;j++)g.surface(32,2,(u,v)=>{let a=u*5+TAU*j/3,r=.28+.65*u;return[r*sn(a),.04+u*.42+sn(PI*u)*v*.22,r*co(a)]},(u,v)=>v>.5?'#edffff':'#18baff',6)},
 parasol:g=>g.surface(32,6,(u,v)=>[v*sn(TAU*u),.48*(1-v*v)+.07*co(8*u*TAU)*v,co(TAU*u)*v],u=>Math.floor(u*16)%2?'#77dcf8':'#fffbf1',6),
 ice:g=>g.surface(32,1,(u,v)=>[sn(TAU*u)*v,0,co(TAU*u)*v],u=>Math.floor(u*12)%2?'#b3efff':'#90daff',6)
 }))upload(key,atelier(fn))
 for(let id of IDS)upload(id,model(id))
 function inspect(id,yaw,t,sz=1,action=0){
 let key='hi'+id
 if(!cache[key])upload(key,model(id,true))
 let m=cache[key];begin(.173,0,0,800)
 draw(key,0,0,0,sz*352/m.radius,yaw,1+.009*sn(t*3),0,m.center[1],t,action,0,0,.018)
 }
 return {draw,begin,inspect,cache,gl,stats:()=>({faces,calls})}
}
