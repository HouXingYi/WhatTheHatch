import { motion } from "../model/shaders";
export const baseMotion = ` ${motion}
 float breathe=sin(2.57*t);
 if(kind==0.&&group==12.)p=vec3(0.,2.62,1.58)+(p-vec3(0.,2.62,1.58))*vec3(1.102,1.112,1.08);
 if(kind==1.&&(group==12.||group==13.)){
    p.yz=vec2(2.44,2.)+(p.yz-vec2(2.44,2.))*vec2(1.097,1.029);
    p.x*=1.073;
 }
 if(kind==1.&&group==12.){
    float lift=smoothstep(1.85,2.39,position.z)*(1.-smoothstep(2.39,2.84,position.z));
    p.y+=lift*.093;
 }
 if(group==13.){
   vec2 h=vec2(2.15,1.636);mat2 m=rot(.657+.043*breathe+.142*act+.097*powerUp);
   p.yz=m*(p.yz-h)+h;n.yz=m*n.yz;
 }
 if(group==12.||group==13.){
   vec2 h=vec2(2.32,1.36);mat2 m=rot((kind==1.?-.105:-.16)-.026*breathe-.295*act-.143*powerUp);
   p.yz=m*(p.yz-h)+h;n.yz=m*n.yz;
   m=rot(.049*sin(t*1.42)+.165*act*sin(t*12.));
   p.xz=m*(p.xz-vec2(0.,1.))+vec2(0.,1.);n.xz=m*n.xz;
 }else if(group==14.){
   float f=sin(p.y*4.+p.z*2.+t*3.9);
   p.x+=sign(p.x)*.082*sin(p.y*5.+p.z*2.)*(1.-smoothstep(1.35,2.7,p.y));p.z-=(.103*act+.032*f+.198*powerUp)*abs(p.x);
   p.x*=1.+.039*f+.147*powerUp;p.y+=.042*f*abs(p.x)+.072*act;
 }else if(group==15.){
   float d=max(0.,-p.z-1.31);
   p.x+=d*(sin(t*2.1+p.y)*.117+act*.43*sin(t*7.));
   p.y+=d*(sin(t*2.1)*.067+powerUp*.32);
 }else if(group==16.){
   p.y+=act*.247+sin(t*3.+p.x)*.054;
 }else if(group==17.){
   if(tags.x==3.)p.y+=(p.y-3.14)*(.24*sin(13.*t+p.z*9.)+powerUp*1.22);
   else{p.y+=.066*sin(t*3.+p.x*5.)+.277*powerUp;p.x*=1.+.092*sin(t*3.)+.42*powerUp;}
 }
 p.y*=1.+.013*breathe+.039*powerUp;
`;
export const animateVertex = (animation: string) => `
attribute vec3 position,normal,paint;
attribute vec2 tags;
uniform vec4 clockPose,frame;
uniform mediump float outline,powerUp;
uniform float center,kind;
uniform bool silhouette;
varying vec3 N,C,P;
varying float finish;
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
void main(){
 vec3 p=position,n=normal;
 float t=clockPose.x,act=clockPose.y,yaw=clockPose.z,pitch=clockPose.w;
 float group=tags.y;
 ${animation}
 p.y-=center;
 if(group==19.||group==20.){
   float dir=group==19.?1.:-1.;
   mat2 tilt=rot(-dir*act*2.);
   p.xy=tilt*p.xy+vec2(dir*act*1.526,dir*act+.32*act-1.4*act*act);
   n.xy=tilt*n.xy;
 }
 mat2 ry=rot(-yaw),rx=rot(pitch);
 p.xz=ry*p.xz;n.xz=ry*n.xz;
 p.yz=rx*p.yz;n.yz=rx*n.yz;
 if(group==18.){
   vec2 h=ry*vec2(0.,.994);
   p=position;n=normal;
   p.xy=rot(t*.074+powerUp*.63)*p.xy*(1.+.023*breathe+powerUp*.21);
   p.xy+=vec2(h.x,(rx*vec2(2.729-center,h.y)).x);p.z-=3.5;
 }
 p+=normalize(n)*outline;
 gl_Position=vec4(p.xy*frame.zw+frame.xy,-p.z*.19+outline*.33,1.);
 N=n;C=silhouette?vec3(.08,.061,.195):paint;finish=silhouette?1.:tags.x;P=position;
}
`;
export const vertex = animateVertex(baseMotion);
export const fragment = `
precision highp float;
varying vec3 N,C,P;
varying float finish;
uniform mediump float outline,powerUp;
uniform float elapsed;
vec3 hash(vec3 p){
 vec3 a=fract(p*vec3(.1031,.1030,.0973));
 a+=dot(a,a.yxz+33.33);
 return fract((a.xxy+a.yxx)*a.zyx);
}
float cracks(vec3 p){
 vec3 q=floor(p);vec3 r=fract(p);
 float a=5.,b=5.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)for(int k=-1;k<=1;k++){
   vec3 v=vec3(i,j,k);
   vec3 d=v+.2+.6*hash(q+v)-r;
   float f=dot(d,d);
   b=min(b,max(a,f));a=min(a,f);
 }
 return b-a;
}
void main(){
 vec3 n=normalize(N);
 if(outline>0.){
   if(n.z>.06 || abs(finish-1.)<.25 || abs(finish-4.)<.25 || abs(finish-3.)<.25)discard;
   gl_FragColor=vec4(vec3(.082,.035,.123)+C*.09,1.);return;
 }
 if(n.z<0.)n=-n;
 float k=dot(n,vec3(-.49,.73,.475));
 float s=dot(n,vec3(-.29,.43,.854)),rim=1.-max(0.,n.z);
 vec3 c=C*mix(vec3(.73,.615,.8),vec3(1.),smoothstep(-.08,.012,k));
 c*=.88+.12*smoothstep(-.49,.57,k);
 c+=vec3(.23,.16,.124)*rim*rim*max(0.,n.x+.34);
 float pulse=.5+.5*sin(P.y*8.+elapsed*4.+P.z*1.7);
 vec3 hot=mix(vec3(1.,.21,.01),vec3(1.,.92,.19),pulse*.86+powerUp*.35);
 if(finish<.5)c+=.042*smoothstep(.71,.75,k)+.106*smoothstep(.971,.987,s);
 else if(finish<1.5){}
 else if(finish<2.5)c+=vec3(.49,.48,.35)*smoothstep(.84,.91,s)+.17*rim+.144*smoothstep(.56,.61,n.y);
 else if(finish<3.5)c=hot;
 else if(finish<4.5)c=C+vec3(.2,.224,.077)*pulse;
 else if(finish<5.5){
   vec3 q=P*9.1;
   c+=vec3(.023,.038,.114)*sin(P.y*15.+P.z*6.+P.x*4.5);
   vec3 h=hash(floor(q));
   float star=length(fract(q)-.2-.6*h);
   c+=vec3(.074,.126,.32)*smoothstep(.61,.67,k)+vec3(.54,.373,.14)*rim*rim;
   c+=vec3(1.,.89,.53)*(1.-smoothstep(.054,.169,star))*(.84+.18*sin(elapsed*3.+h.z*19.));
 }else if(finish<6.5){
   float f=cracks(P*1.785+.063*sin(9.*P.zxy+2.*P.yzx));
   c+=vec3(.061,.032,.04)*smoothstep(.18,.25,f);
   c+=vec3(.09,.044,.012)*step(.14,n.y)*step(.43,rim)*smoothstep(.1,.195,f);
   c+=vec3(.076,.058,.08)*step(.71,k)+vec3(.305,.012,.0)*exp(-f*10.);
   c=mix(c,hot,1.-smoothstep(.019,.058+powerUp*.062,f));
 }else c=C+vec3(.2,.056,.052)*pow(length(P.xy)*.85,9.);
 gl_FragColor=vec4(c,1.);
}
`;
