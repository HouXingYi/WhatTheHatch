import { bake, samples } from "./index";
import { vertex, fragment } from "./shaders";
export function stage(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("webgl", {
    antialias: true,
    alpha: true,
    depth: true,
  });

  if (!context) throw Error("WebGL 不可用");
  const gl = context;
  const program = gl.createProgram()!;
  for (const [type, src] of [
    [gl.VERTEX_SHADER, vertex],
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
  const [pose, frame, outline, rarity] = [
    "clockPose",
    "frame",
    "outline",
    "rarity",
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
  function load(id: string, star: number, low: boolean) {
    const start = performance.now();
    const { vertices, indices } = bake(id, star, low);
    const v = upload(gl.ARRAY_BUFFER, vertices),
      i = upload(gl.ELEMENT_ARRAY_BUFFER, indices);
    return {
      v,
      i,
      id,
      star,
      count: indices.length,
      bytes: vertices.byteLength + indices.byteLength,
      ms: performance.now() - start,
    };
  }
  const meshes: ReturnType<typeof load>[] = [];
  function clear() {
    for (const m of meshes) {
      gl.deleteBuffer(m.v);
      gl.deleteBuffer(m.i);
    }
    meshes.length = 0;
  }
  function select(id: string, star: number, six = false) {
    clear();
    for (const key of six ? Object.keys(samples) : [id])
      meshes.push(load(key, star, six));
    return meshes.map(({ id, count, bytes, ms }) => ({
      id,
      triangles: count / 3,
      bytes,
      ms,
    }));
  }
  function draw(t: number, yaw: number, pitch: number, age: number) {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const six = meshes.length > 1;
    for (let j = 0; j < (six ? 6 : 1); j++) {
      const m = meshes[j % meshes.length];
      if (!m) break;
      const local = six ? t + j : t;
      const phase = six ? local % 1.6 : age;
      const active =
        phase >= 0 && phase < 1 ? Math.sin(Math.PI * phase) ** 2 : 0;
      const floating = m.id === "octo-umbrella";
      const hit = m.id === "croc-phone" ? Math.min(1, active * 2) : active;
      const lift = floating
        ? 0.04 * Math.sin(3 * local) + 0.065 * hit - 0.042
        : m.id === "clock-panda"
          ? 0.062 * Math.abs(Math.sin(local * 19)) * hit
          : 0;
      const tilt = floating
        ? 0.036 * Math.sin(local * 2) + hit * 0.12
        : 0.064 * hit * Math.sin(local * 26);
      gl.bindBuffer(gl.ARRAY_BUFFER, m.v);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i);
      attributes.forEach((a, i) =>
        gl.vertexAttribPointer(a, i === 3 ? 2 : 3, gl.FLOAT, false, 44, i * 12),
      );
      gl.uniform4f(
        pose,
        local,
        hit,
        six ? Math.sin(local) * 0.75 : yaw,
        six ? 0.29 : pitch,
      );
      const scale = m.id === "croc-phone" ? 0.56 : floating ? 0.577 : 0.601;
      if (six)
        gl.uniform4f(
          frame,
          ((j % 3) - 1) * 0.635 + 0.051 * Math.sin(local * 4),
          j < 3 ? 0.38 : -0.38,
          tilt,
          0.21,
        );
      else gl.uniform4f(frame, 0, lift, tilt, scale);
      gl.uniform1f(rarity, m.star);
      for (const width of [0, six ? 0.032 : 0.019]) {
        gl.uniform1f(outline, width);
        gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_SHORT, 0);
      }
    }
  }
  return {
    select,
    draw,
    clear,
    dispose() {
      clear();
      gl.deleteProgram(program);
    },
  };
}
