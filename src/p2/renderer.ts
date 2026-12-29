import type { Geometry, Mesh } from "../model/mesh";
import { bake } from "../model/index";
import { Form } from "./sculpt";
import { incubator } from "./egg";
import { lion } from "./lion";
import { dragon } from "./dragon";
import { vertex, fragment } from "./shader";
export function geometry(id: string, star = 1, low = false) {
  const g = new Form(low);
  if (id === "caldera") dragon(g);
  else if (id === "eclipse") lion(g);
  else if (id === "egg" || id === "pod") incubator(g, id === "egg");
  else return bake(id, star, low);
  return g.finish();
}
export function renderer(
  canvas: HTMLCanvasElement,
  make = geometry,
  vertexSource = vertex,
  isGiant: (id: string) => boolean = (id: string) =>
    id === "caldera" || id === "eclipse",
) {
  const context = canvas.getContext("webgl", {
    antialias: true,
    alpha: true,
    depth: true,
  });

  if (!context) throw Error("WebGL 不可用");
  const gl = context;
  const program = gl.createProgram()!;
  for (const [type, src] of [
    [gl.VERTEX_SHADER, vertexSource],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      throw Error(gl.getShaderInfoLog(shader) || "编译失败");
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(program) || "着色器链接失败");
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  const [pose, frame, outline, powerUp] = [
    "clockPose",
    "frame",
    "outline",
    "powerUp",
  ].map((n) => gl.getUniformLocation(program, n));
  const attributes = ["position", "normal", "paint", "tags"].map((n) =>
    gl.getAttribLocation(program, n),
  );
  for (const at of attributes) gl.enableVertexAttribArray(at);
  const upload = (type: number, data: Float32Array | Uint16Array) => {
    const b = gl.createBuffer()!;
    gl.bindBuffer(type, b);
    gl.bufferData(type, data, gl.STATIC_DRAW);
    return b;
  };
  function uploadMesh({ vertices, indices }: Geometry) {
    return {
      v: upload(gl.ARRAY_BUFFER, vertices),
      i: upload(gl.ELEMENT_ARRAY_BUFFER, indices),
      count: indices.length,
    };
  }

  const silhouette = gl.getUniformLocation(program, "silhouette");
  const kind = gl.getUniformLocation(program, "kind");
  const elapsed = gl.getUniformLocation(program, "elapsed"),
    center = gl.getUniformLocation(program, "center");
  const cache = new Map<string, ReturnType<typeof uploadMesh>>();
  const meshKey = (id: string, star: number, low: boolean) =>
    `${id}:${star}:${low}`;
  function dispose(key: string) {
    const m = cache.get(key)!;
    gl.deleteBuffer(m.v);
    gl.deleteBuffer(m.i);
    cache.delete(key);
  }
  function remember(key: string, geometry: Geometry) {
    if (cache.size >= 8) dispose(cache.keys().next().value!);
    const mesh = uploadMesh(geometry);
    cache.set(key, mesh);
    return mesh;
  }

  // A hatch only has one pending model. Drawing it early consumes its
  // remaining rows, never rebuilding the rows already sampled.
  let pending: { key: string; rows: ReturnType<Mesh["build"]> } | undefined;
  function advance(deadline: number) {
    if (!pending) return;
    do {
      const part = pending.rows.next();
      if (part.done) {
        const cached = remember(pending.key, part.value);
        pending = undefined;
        return cached;
      }
    } while (performance.now() < deadline);
  }
  function prepare(
    id: string,
    star: number,
    create: () => Mesh,
    budgetMs: number,
  ) {
    const key = meshKey(id, star, false);
    if (cache.has(key)) return true;
    const deadline = performance.now() + budgetMs;
    if (pending?.key !== key) {
      pending = { key, rows: create().build() };
      if (performance.now() >= deadline) return false;
    }
    return !!advance(deadline);
  }
  function start() {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  }
  function draw(
    id: string,
    x: number,
    y: number,
    size: number,
    t: number,
    yaw: number,
    pitch: number,
    act = 0,
    skill = 0,
    star = 1,
    low = false,
    shade = false,
  ) {
    const key = meshKey(id, star, low);
    const m =
      cache.get(key) ??
      (pending?.key === key ? advance(Infinity) : undefined) ??
      remember(key, make(id, star, low));
    cache.delete(key);
    cache.set(key, m);
    const boss = isGiant(id);
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.bindBuffer(gl.ARRAY_BUFFER, m.v);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i);
    attributes.forEach((a, i) =>
      gl.vertexAttribPointer(a, i === 3 ? 2 : 3, gl.FLOAT, false, 44, i * 12),
    );
    gl.uniform4f(pose, t, act, yaw, pitch);
    gl.uniform4f(
      frame,
      (2 * x) / w - 1,
      1 - (2 * y) / h,
      (2 * size) / w,
      (2 * size) / h,
    );
    gl.uniform1f(kind, id === "caldera" ? 1 : id === "eclipse" ? 0 : 2);
    gl.uniform1f(elapsed, t);
    gl.uniform1f(center, boss ? 2 : 1.26);
    gl.uniform1f(powerUp, skill);
    gl.uniform1i(silhouette, shade ? 1 : 0);
    for (const width of shade ? [0] : [0, low ? 0.031 : boss ? 0.018 : 0.017]) {
      gl.uniform1f(outline, width);
      gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_SHORT, 0);
    }
  }
  return {
    start,
    draw,
    prepare,
    clear() {
      pending = undefined;
      for (const k of cache.keys()) dispose(k);
    },
  };
}
