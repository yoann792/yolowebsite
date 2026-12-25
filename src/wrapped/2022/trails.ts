/** Each picture is made of the one before, a little larger, turned and faded: what music players did in the dark. */
const VERTEX = `#version 300 es
in vec2 place;
out vec2 uv;
void main() { uv = place * 0.5 + 0.5; gl_Position = vec4(place, 0, 1); }`;

const WARP = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 color;
uniform sampler2D past, drawing;
uniform vec2 size, focus;
uniform float time, beat, pull, calm;
uniform int mode;
uniform vec3 ink, second;
vec3 shift(vec3 c, float a) {
  const vec3 k = vec3(0.57735);
  return c * cos(a) + cross(k, c) * sin(a) + k * dot(k, c) * (1.0 - cos(a));
}
void main() {
  vec2 p = (uv - focus) * vec2(size.x / size.y, 1);
  float r = length(p);
  float a = atan(p.y, p.x);
  float zoom = 0.975 - beat * 0.02 - pull;
  if (mode == 0) { a += 0.012 * sin(time * 0.3); r *= zoom; r += 0.0035 * sin(a * 6.0 + time * 2.0); }
  else if (mode == 1) { a += 0.05 * exp(-r * 1.4) + 0.008; r *= zoom + 0.006; }
  else if (mode == 2) { r *= zoom; a += 0.02 * sin(r * 26.0 - time * 3.0); }
  else { p += 0.006 * vec2(sin(p.y * 11.0 + time), cos(p.x * 11.0 + time * 1.3)); r = length(p) * (zoom + 0.012); a = atan(p.y, p.x); }
  vec2 from = vec2(cos(a), sin(a)) * r / vec2(size.x / size.y, 1) + focus;
  vec3 old = texture(past, from).rgb;
  old = shift(old, 0.035) * (0.955 - calm * 0.1) - 0.004;
  vec4 here = texture(drawing, vec2(uv.x, 1.0 - uv.y));
  float fold = 6.0;
  if (mode == 3) {
    float w = 6.28318 / fold;
    float b = abs(mod(atan(p.y, p.x) + time * 0.1, w) - w * 0.5);
    vec2 k = vec2(cos(b), sin(b)) * length(p) / vec2(size.x / size.y, 1) + focus;
    here = max(here, 0.55 * texture(drawing, vec2(k.x, 1.0 - k.y)));
  }
  vec3 glow = mix(ink, second, 0.5 + 0.5 * sin(time * 0.7 + r * 5.0));
  color = vec4(max(old, here.rgb * glow * 0.9 * here.a), 1);
}`;

const SHOW = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 color;
uniform sampler2D past;
uniform vec2 focus;
uniform vec3 ink, second;
void main() {
  vec3 c = texture(past, uv).rgb;
  vec3 night = mix(second, ink, uv.y) * 0.13 + vec3(0.015, 0.015, 0.04);
  c = night + c * 0.82;
  c *= 0.93 + 0.07 * sin(gl_FragCoord.y * 2.1);
  color = vec4(c, 1);
}`;

export interface Mood {
  time: number;
  beat: number;
  /** Speed of the visitor */
  pull: number;
  calm: number;
  mode: number;
  focus: [number, number];
  ink: number[];
  second: number[];
}

export function createTrails(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false });
  if (!gl) return;
  const build = (source: string) => {
    const program = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, source]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
    }
    gl.bindAttribLocation(program, 0, 'place');
    gl.linkProgram(program);
    const places = new Map<string, WebGLUniformLocation | null>();
    return { program, at: (name: string) => places.get(name) ?? (places.set(name, gl.getUniformLocation(program, name)), places.get(name)!) };
  };
  const warp = build(WARP);
  const show = build(SHOW);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const texture = () => {
    const made = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, made);
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
    for (const way of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, way, gl.LINEAR);
    return made;
  };
  const drawn = texture();
  let pair = [0, 1].map(() => ({ image: texture(), frame: gl.createFramebuffer() }));
  let [w, h] = [0, 0];

  return (drawing: HTMLCanvasElement, mood: Mood) => {
    if (canvas.width !== w || canvas.height !== h) {
      [w, h] = [canvas.width, canvas.height];
      for (const { image, frame } of pair) {
        gl.bindTexture(gl.TEXTURE_2D, image);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, image, 0);
      }
      gl.viewport(0, 0, w, h);
    }
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, drawn);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, drawing);
    gl.activeTexture(gl.TEXTURE0);
    const [past, next] = pair;
    for (const { program, at } of [warp, show]) {
      const last = program === show.program;
      gl.useProgram(program);
      gl.bindFramebuffer(gl.FRAMEBUFFER, last ? null : next.frame);
      gl.bindTexture(gl.TEXTURE_2D, last ? next.image : past.image);
      gl.uniform1i(at('past'), 0);
      gl.uniform2f(at('focus'), mood.focus[0], 1 - mood.focus[1]);
      gl.uniform3fv(at('ink'), mood.ink);
      gl.uniform3fv(at('second'), mood.second);
      if (!last) {
        gl.uniform1i(at('drawing'), 1);
        gl.uniform2f(at('size'), w, h);
        gl.uniform1f(at('time'), mood.time);
        gl.uniform1f(at('beat'), mood.beat);
        gl.uniform1f(at('pull'), mood.pull);
        gl.uniform1f(at('calm'), mood.calm);
        gl.uniform1i(at('mode'), mood.mode);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    pair = [next, past];
  };
}
