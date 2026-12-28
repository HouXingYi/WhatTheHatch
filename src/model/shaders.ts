export const motion = ` if(group==1.){
   vec2 h=vec2(0.,.716);
   mat2 m=rot(-.10472*floor(mod(t,60.))+6.283185*act);
   p.xy=m*(p.xy-h)+h; n.xy=m*n.xy;
 }else if(group==2.){
   p.y+=act*abs(p.x)*.07;
 }else if(group==3.){
   mat2 m=rot(sin(t*34.)*(act*.75+.034));
   p.xy=m*(p.xy-vec2(0.,2.1))+vec2(0.,2.1);n.xy=m*n.xy;
 }else if(group==4.){
   p.y+=.055*act*sin(42.*t+p.x*6.);
 }else if(group>=5.&&group<=7.){
   float curl=clamp((1.5-p.y)*1.1,0.,1.);
   float k=1.-act*.38+curl*(.064*sin(t*4.+group*3.)+act*.16);
   p.xz*=k;p.y+=act*(p.y-1.55)*.16+curl*.088*sin(t*4.+group*3.);
   n.xz/=k;
 }else if(group==8.){p.y+=act*.25;}
 else if(group==9.){p.x+=.122*sin(t*3.7+p.z*2.)*max(0.,-p.z-.49);}
 else if(group==10.){
   mat2 m=rot(-1.19+.043*sin(t*3.)+act*1.1);
   vec2 pivot=vec2(.843,-.058);
   p.yz=m*(p.yz-pivot)+pivot;n.yz=m*n.yz;
 }else if(group==11.){
   mat2 m=rot(2.27*act);
   vec2 h=vec2(.645,1.18);
   p.xy=m*(p.xy-h)+h;n.xy=m*n.xy;
   p.z+=.15*act;
 }
`;
export const vertex = `
attribute vec3 position,normal,paint;
attribute vec2 tags;
uniform vec4 clockPose,frame;
uniform mediump float outline;
varying vec3 N,C;
varying float finish;
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
void main(){
 vec3 p=position,n=normal;
 float t=clockPose.x,act=clockPose.y,yaw=clockPose.z,pitch=clockPose.w;
 float group=tags.y;
${motion} p.y*=1.+.017*sin(2.85*t)+.018*sin(act*6.283);
 p.y-=1.26;
 mat2 ry=rot(-yaw),rx=rot(pitch),rz=rot(frame.z);
 p.xz=ry*p.xz;n.xz=ry*n.xz;
 p.yz=rx*p.yz;n.yz=rx*n.yz;
 p.xy=rz*p.xy;n.xy=rz*n.xy;
 p+=normalize(n)*outline;
 gl_Position=vec4(p.xy*frame.w+frame.xy,-p.z*.21+outline*.29,1.);
 N=n; C=paint; finish=tags.x;
}
`;
export const fragment = `
precision mediump float;
varying vec3 N,C;
varying float finish;
uniform mediump float outline,rarity;
void main(){
 vec3 n=normalize(N);
 if(outline>0.){
   if(n.z>.08 || (finish>.5&&finish<1.5))discard;
   gl_FragColor=vec4(vec3(.144,.077,.176)+C*.089,1.);return;
 }
 if(n.z<0.) n=-n;
 float key=dot(n,vec3(-.49,.73,.475));
 float spec=dot(n,vec3(-.29,.43,.854));
 float rim=1.-max(0.,n.z);
 vec3 c=C*mix(vec3(.79,.65,.8),vec3(1.),smoothstep(-.09,-.015,key));
 c*=.88+.12*smoothstep(-.5,.55,key);
 c+=vec3(.036,.019,.052)*(1.-smoothstep(-.28,.23,key));
 c+=vec3(.21,.16,.105)*rim*rim*max(0.,n.x+.26);
 if(finish<.5)c+=.043*smoothstep(.71,.75,key)+.114*smoothstep(.962,.975,spec);
 if(finish>1.5)c+=.4*smoothstep(.89,.932,spec)+.14*rim+.1*smoothstep(.6,.65,n.y);
 if(rarity>=4. && finish!=1.)c+=vec3(.18,.126,.32)*rim*rim+.12*smoothstep(.9,.94,spec);
 gl_FragColor=vec4(c,1.);
}
`;
