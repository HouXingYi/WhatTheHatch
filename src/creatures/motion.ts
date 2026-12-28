import { baseMotion, animateVertex } from "../p2/shader";
export const motion =
  baseMotion +
  `
 if(group==21.||group==36.||group==38.){
   vec2 h=vec2(0.,1.51);
   mat2 m=rot(.042*sin(t*2.64)+.169*act*sin(10.*t));
   p.xy=m*(p.xy-h)+h;n.xy=m*n.xy;
   if(group==36.){p.y-=.09*act;p.z+=.05*act;}
   if(group==38.){
     float side=sign(position.x);
     vec2 ear=vec2(side*.237,1.664);
     m=rot(side*(.28*act+.031*sin(t*3.7)));
     p.xy=m*(p.xy-ear)+ear;n.xy=m*n.xy;
   }
 }else if(group==22.)p.y+=.046*sin(t*3.6)+.191*act;
 else if(group==23.){
   vec2 h=vec2(sign(p.x)*.51,1.296);
   mat2 m=rot(sign(p.x)*(.057*sin(4.*t)+.29*act*sin(12.*t)));
   p.xy=m*(p.xy-h)+h;n.xy=m*n.xy;
 }else if(group==24.){
   float r=smoothstep(.27,1.24,length(p.xz));
   p.x+=r*(.089+.192*act)*sin(3.69*t+p.z*1.65);p.y+=r*.077*act;
 }else if(group==25.){
   mat2 m=rot(.134*sin(t*2.66)+6.283*act);
   p.xz=m*p.xz;n.xz=m*n.xz;
 }else if(group==26.){
   p.y-=n.y*.075*smoothstep(.982,1.,sin(2.42*t));
 }else if(group==27.)p.z+=.031*sin(2.27*t)+.238*act;
 else if(group==28.){
   p.xz*=1.+.022*sin(t*3.)+.119*act;p.y+=(p.y-1.24)*.081*act;
 }else if(group==29.||group==30.){
   vec2 h=vec2(sign(p.x)*.51,2.14);
   mat2 m=rot(sign(p.x)*(.084*sin(t*2.99)+act*.41*sin(10.*t)+powerUp*.26));
   p.xy=m*(p.xy-h)+h;n.xy=m*n.xy;
 }else if(group==31.||group==32.){
   vec2 h=vec2(.427*sign(p.x),2.623);
   mat2 m=rot(-t*(group==31.?.323:.045)+act*6.283*sign(p.x));
   p.xy=m*(p.xy-h)+h;n.xy=m*n.xy;
 }else if(group==33.){
   float a=.039*sin(t*2.41)+act*.239;
   vec2 pivot=vec2(2.69,.916);mat2 m=rot(a);
   p.yz=m*(p.yz-pivot)+pivot;n.yz=m*n.yz;
 }else if(group==34.){
   p.y+=.071*sin(t*3.74+p.x*4.)+powerUp*.192;
 }else if(group==35.){
   mat2 m=rot(.061*sin(t*1.849)+act*.437);
   p.xz=m*p.xz;n.xz=m*n.xz;
 }else if(group==39.){
   p.y+=.041*sin(11.*t+p.z*5.)+.125*act;
   p.x*=1.+.13*act;
 }else if(group==37.){
   mat2 m=rot(6.283*act+.041*sin(t*2.37));
   p.xy=m*(p.xy-vec2(0.,.93))+vec2(0.,.93);n.xy=m*n.xy;
 }
`;
export const vertex = animateVertex(motion);
