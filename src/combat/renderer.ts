import { geometry } from "../creatures";
import { motion } from "../creatures/motion";
import { fragment } from "../p2/shader";
import { species } from "./profiles";
import { buildArena } from "./arena.js";

// Preserve the V19 800 x 700 camera. Character animation and materials come
// from the same sculpture and shader source as the laboratory.
export const P = 0.73,
  Y0 = 376;
const vertex = `
attribute vec3 position,normal,paint;
attribute vec2 tags;
varying vec3 N,C,P;
varying float finish;
uniform vec4 origin,pose,view; uniform float ringDepth,cameraFit;
uniform mediump float outline,powerUp,kind;
uniform float elapsed;
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
void main(){
  vec3 p=position,n=normal;
  float t=elapsed,act=powerUp,group=tags.y;
  float yaw=pose.x,pitch=view.x;
  if(kind>=0.){
   ${motion}
      if(group==41.){vec2 joint=vec2(1.12,.05-.29*sign(p.x));mat2 r=rot(sign(p.x)*.69*act*sin(17.*t));p.yz=joint+r*(p.yz-joint);n.yz=r*n.yz;}
      if(group==42.){p.y=1.48+(p.y-1.48)*(1.-.68*act);p.z-=.4*act;}
  }
  p+=n*outline;
  p.y=p.y*pose.y-pose.w;
  mat2 ry=rot(-yaw),rx=rot(pitch),tilt=rot(pose.z);
  p.xy=tilt*p.xy;n.xy=tilt*n.xy;
  p.xz=ry*p.xz;n.xz=ry*n.xz;
  if(kind>=0.&&pose.w==0.){
   // Raise faces toward the camera as in the miniature V19 view.
   vec2 pivot=vec2(kind==2.?1.:1.55,0.);
   mat2 up=rot(-.39);
   p.yz=up*(p.yz-pivot)+pivot+vec2(.08,-.15);n.yz=up*n.yz;
  }
  p=p*origin.w+origin.xyz;
            if(kind<0. && powerUp<-.5) p.z*=ringDepth;
            if(kind<0. && powerUp>100.)p.xz*=min(1.,powerUp/max(1.,length(vec2(p.x,p.z/ringDepth))));
  p.yz=rx*p.yz;n.yz=rx*n.yz;
  if(group==18.){
    vec3 eclipse=origin.xyz;
    eclipse.y-=pose.w*origin.w;
    eclipse.yz=rx*eclipse.yz;
    eclipse+=vec3(sin(yaw),2.73,-2.)*origin.w;
    p=eclipse+origin.w*vec3(rot(t*.074+powerUp*.63)*position.xy,position.z);
    n=normal;
  }
  gl_Position=vec4((p.xy+view.zw)*vec2(.0025,view.y),-p.z*.00093+outline*origin.w*.00138,1.);
  gl_Position.xy*=cameraFit; N=n; C=paint; P=position; finish=tags.x;
}`;
const battleFragment =
  fragment.replace("void main()", "void surface()") +
  `
uniform vec4 custom;
uniform float spot;
uniform mediump float kind;
void main(){
  if(kind<0.){
    vec3 paint=finish>6.5?custom.rgb:C;
    // Colour the inlaid floor only. Keep the warning rope and side wall intact.
    if(kind< -1.5 && P.y>-.001){
      float r=length(P.xz);
      if(r<.936){
        float light=.26-.29*r-.04*P.z;
        float line=smoothstep(.89,.93,C.g);
        float rim=1.-smoothstep(.001,.007,abs(r-.877));
        vec3 floorColor=mix(custom.rgb,vec3(1.,.99,.94),light);
        paint=mix(floorColor,vec3(1.,.97,.84),.54*line+.24*rim);
      }
    }
    gl_FragColor=vec4(paint,1.);
  }
  else{
    surface();
    if(outline>0.&&spot>.04)gl_FragColor.rgb=mix(vec3(.22,.1,.19),custom.rgb,spot);
    if(outline==0.)gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.,.92,.75),custom.w)+custom.rgb*max(spot,0.)*.31*(1.-abs(normalize(N).z));
  }
  vec3 c=gl_FragColor.rgb;
  gl_FragColor.rgb=mix(c,vec3(.065,.052,.195)+c*.18,clamp(-spot,0.,1.));
}
`;
type MeshData = { vertices: Float32Array; indices: Uint16Array };
type BufferInfo = {
  v: WebGLBuffer;
  i: WebGLBuffer;
  count: number;
  kind: number;
  span: number;
  center: number;
  radius: number;
};
export function renderer(canvas: HTMLCanvasElement, themed = false) {
  const context = canvas.getContext("webgl", { alpha: true, antialias: true });
  if (!context) throw Error("请在支持 WebGL 的浏览器中打开本页");
  const gl = context;
  const program = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, battleFragment],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      throw Error(gl.getShaderInfoLog(shader) || "编译失败");
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(program) || "链接失败");
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  const [origin, pose, view, tint, outline, spot, kind, elapsed, power] = [
    "origin",
    "pose",
    "view",
    "custom",
    "outline",
    "spot",
    "kind",
    "elapsed",
    "powerUp",
  ].map((n) => gl.getUniformLocation(program, n));
  const attributes = ["position", "normal", "paint", "tags"].map((n) =>
    gl.getAttribLocation(program, n),
  );
  for (const index of attributes) gl.enableVertexAttribArray(index);
  const cache: Record<string, BufferInfo> = {};
  const upload = (type: number, data: Float32Array | Uint16Array) => {
    const b = gl.createBuffer()!;
    gl.bindBuffer(type, b);
    gl.bufferData(type, data, gl.STATIC_DRAW);
    return b;
  };
  function insert(
    key: string,
    { vertices, indices }: MeshData,
    kind = themed && key === "stage" ? -2 : -1,
  ) {
    let height = 0,
      left = 0,
      right = 0,
      depth = 0;
    for (let i = 0; i < vertices.length; i += 11) {
      const x = vertices[i];
      height = Math.max(height, vertices[i + 1]);
      left = Math.min(left, x);
      right = Math.max(right, x);
      depth = Math.max(depth, Math.abs(vertices[i + 2]));
    }
    const span = Math.max(height, right - left, depth * 1.47);
    cache[key] = {
      v: upload(gl.ARRAY_BUFFER, vertices),
      i: upload(gl.ELEMENT_ARRAY_BUFFER, indices),
      count: indices.length,
      kind,
      span,
      center: height / 2,
      radius: Math.max(height / 2, depth, Math.abs(left), right),
    };
  }
  function free(key: string) {
    const p = cache[key];
    gl.deleteBuffer(p.v);
    gl.deleteBuffer(p.i);
    delete cache[key];
  }
  buildArena(insert);
  let stars: Record<string, number> = {},
    detailed = false;
  function load(handle: number, high = false) {
    const key = high ? "inspect" + handle : String(handle);
    const { id } = species(handle);
    if (!cache[key])
      insert(
        key,
        geometry(id, stars[id] || 1, !high && !detailed),
        id === "eclipse" ? 0 : id === "caldera" ? 1 : 2,
      );
    return cache[key];
  }
  function prepare(
    handles: number[],
    ranks: Record<string, number>,
    closeUp = false,
  ) {
    for (const key of Object.keys(cache)) {
      if (cache[key].kind < 0) continue;
      const h = Number(key);
      if (
        detailed !== closeUp ||
        !handles.includes(h) ||
        stars[species(h).id] !== ranks[species(h).id]
      )
        free(key);
    }
    detailed = closeUp;
    stars = ranks;
    for (const handle of handles) load(handle);
  }
  const depth = gl.getUniformLocation(program, "ringDepth");
  const fit = gl.getUniformLocation(program, "cameraFit");
  function setRingDepth(ratio = 1, scale = 1) {
    gl.uniform1f(depth, ratio);
    gl.uniform1f(fit, scale);
  }
  setRingDepth();
  function begin(pitch = P, off = 350 - Y0, x = 0, h = 700) {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform4f(view, pitch, 2 / h, x, off);
  }
  function draw(
    key: string | number,
    x: number,
    y: number,
    z: number,
    size: number,
    yaw = 0,
    stretch = 1,
    tilt = 0,
    center = 0,
    time = 0,
    action = 0,
    _walk = 0,
    flash = 0,
    line = 0,
    color = [1, 1, 1],
    light = 0,
  ) {
    const m = cache[key];
    gl.bindBuffer(gl.ARRAY_BUFFER, m.v);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i);
    attributes.forEach((a, i) =>
      gl.vertexAttribPointer(a, i === 3 ? 2 : 3, gl.FLOAT, false, 44, i * 12),
    );
    gl.uniform1f(spot, light);
    gl.uniform1f(kind, m.kind);
    gl.uniform1f(elapsed, time);
    gl.uniform1f(power, key === "stage" || key === "stripe" ? -1 : action);
    gl.uniform4f(origin, x, y, z, size);
    gl.uniform4f(pose, yaw, stretch, tilt, center);
    gl.uniform4f(tint, color[0], color[1], color[2], flash);
    gl.uniform1f(outline, 0);
    gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_SHORT, 0);
    if (line) {
      gl.uniform1f(outline, line);
      gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_SHORT, 0);
    }
  }
  function inspect(id: number, yaw: number, t: number) {
    const key = "inspect" + id;
    if (!cache[key])
      for (const prev of Object.keys(cache))
        if (prev.startsWith("inspect")) free(prev);
    const m = load(id, true);
    begin(0.173, 0, 0, 800);
    draw(
      key,
      0,
      0,
      0,
      352 / m.radius,
      yaw,
      1 + 0.009 * Math.sin(t * 3),
      0,
      m.center,
      t,
      0,
      0,
      0,
      0.018,
    );
  }
  function clear() {
    for (const key of Object.keys(cache)) if (cache[key].kind >= 0) free(key);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  }
  function dispose() {
    for (const key of Object.keys(cache)) free(key);
    gl.useProgram(null);
    gl.deleteProgram(program);
  }
  return {
    begin,
    draw,
    cache,
    prepare,
    inspect,
    clear,
    insert,
    setRingDepth,
    dispose,
  };
}
