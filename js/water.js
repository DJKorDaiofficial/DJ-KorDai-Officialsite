/* Water layer: a fixed WebGL canvas behind the page.
   Moving caustic light, light shafts from the surface, and ripples where the pointer moves or clicks.
   Seen through the deep-blue "windows" of the page (hero, video, footer). */
(function () {
  'use strict';
  var canvas = document.getElementById('water');
  if (!canvas) return;
  var gl = null;
  try { gl = canvas.getContext('webgl', { antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: 'low-power' }); } catch (e) {}
  if (!gl) { canvas.remove(); return; }
  document.documentElement.classList.add('gl');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  var FS = [
    'precision mediump float;',
    'uniform vec2 uRes;uniform float uTime;uniform float uScroll;uniform vec3 uRip[8];',
    '#define TAU 6.28318530718',
    // tileable water caustic (sin-warp iteration); the -250 offset keeps the values sane
    'float caustic(vec2 uv,float time){',
    '  vec2 p=mod(uv*TAU,TAU)-250.0; vec2 i=p; float c=1.0; float inten=.005;',
    '  for(int n=0;n<4;n++){ float t=time*(1.0-(3.5/float(n+1)));',
    '    i=p+vec2(cos(t-i.x)+sin(t+i.y),sin(t-i.y)+cos(t+i.x));',
    '    c+=1.0/length(vec2(p.x/(sin(i.x+t)/inten),p.y/(cos(i.y+t)/inten))); }',
    '  c/=4.0; c=1.17-pow(c,1.4); return clamp(pow(abs(c),7.0),0.0,1.0); }',
    'void main(){',
    '  vec2 frag=gl_FragCoord.xy; vec2 uv=frag/uRes.y; float top=frag.y/uRes.y;',   // top: 0 bottom → 1 top
    '  vec2 disp=vec2(0.0); float ring=0.0;',
    '  for(int k=0;k<8;k++){ vec3 r=uRip[k]; float age=uTime-r.z; if(age<0.0||age>3.0) continue;',
    '    vec2 d=uv-r.xy; float dist=length(d); float front=age*0.42;',
    '    float w=sin((dist-front)*46.0)*exp(-abs(dist-front)*9.0)*exp(-age*1.25);',
    '    disp+=normalize(d+1e-4)*w*0.018; ring+=max(w,0.0)*0.55; }',
    '  vec2 q=uv+disp+vec2(0.0,uScroll*0.00012);',
    '  float t=uTime*0.32+23.0;',
    '  float c1=caustic(q*0.62+vec2(t*0.012,0.0),t);',
    '  float c2=caustic(q*1.05+vec2(0.37,t*0.009),t*1.13+4.0);',
    '  float c=c1*0.75+c2*0.45;',
    // light shafts from the surface (upper left), fading with depth
    '  float ang=frag.x/uRes.x*1.0+(1.0-top)*0.42;',
    '  float rays=0.5+0.5*sin(ang*13.0+uTime*0.25)*sin(ang*7.3-uTime*0.17);',
    '  rays=pow(rays,3.0)*smoothstep(0.0,1.0,top)*0.55;',
    '  vec3 deep=vec3(0.020,0.075,0.250); vec3 mid=vec3(0.055,0.230,0.640); vec3 sky=vec3(0.18,0.50,0.95);',
    '  vec3 col=mix(deep,mid,smoothstep(0.0,0.75,top)); col=mix(col,sky,smoothstep(0.55,1.1,top)*0.6);',
    '  col+=vec3(0.35,0.78,1.0)*c*(0.30+0.40*top);',
    '  col+=vec3(0.55,0.85,1.0)*rays*0.35;',
    '  col+=vec3(0.75,0.95,1.0)*ring*0.35;',
    // fine moving sparkle on the caustic ridges
    '  float sp=pow(c1*c2,2.0)*1.6; col+=vec3(0.9,1.0,1.0)*sp*0.35;',
    '  gl_FragColor=vec4(col,1.0); }'
  ].join('\n');

  function sh(type, src) {
    var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  var prog;
  try {
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  } catch (e) {
    document.documentElement.classList.remove('gl'); canvas.remove(); return;
  }
  gl.useProgram(prog);
  var buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  var uRes = gl.getUniformLocation(prog, 'uRes'), uTime = gl.getUniformLocation(prog, 'uTime');
  var uScroll = gl.getUniformLocation(prog, 'uScroll'), uRip = gl.getUniformLocation(prog, 'uRip');

  var rip = new Float32Array(24), ripI = 0;
  for (var k = 0; k < 8; k++) rip[k * 3 + 2] = -99;
  var scale = 1;
  function resize() {
    var w = window.innerWidth, h = window.innerHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);
    scale = Math.min(1, Math.sqrt(650000 / (w * h * dpr * dpr))) * dpr;
    canvas.width = Math.max(2, Math.round(w * scale));
    canvas.height = Math.max(2, Math.round(h * scale));
    gl.viewport(0, 0, canvas.width, canvas.height);
    if (reduce) draw(30);
  }
  var t0 = performance.now(), now = 0;
  function addRipple(cx, cy, strong) {
    // in shader units: x / height, y measured from the bottom
    var x = cx * scale / canvas.height, y = (window.innerHeight - cy) * scale / canvas.height;
    rip[ripI * 3] = x; rip[ripI * 3 + 1] = y; rip[ripI * 3 + 2] = now - (strong ? 0.0 : 0.15);
    ripI = (ripI + 1) % 8;
  }
  function draw(t) {
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uTime, t);
    gl.uniform1f(uScroll, window.scrollY * scale);
    gl.uniform3fv(uRip, rip);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  var running = true, raf = 0;
  function loop(ts) {
    now = (ts - t0) / 1000;
    draw(now);
    raf = requestAnimationFrame(loop);
  }
  window.addEventListener('resize', resize);
  resize();
  if (reduce) { draw(30); return; }

  var lastX = -999, lastY = -999, lastT = 0;
  window.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    var dx = e.clientX - lastX, dy = e.clientY - lastY;
    if (dx * dx + dy * dy > 90 * 90 && now - lastT > 0.12) { addRipple(e.clientX, e.clientY, false); lastX = e.clientX; lastY = e.clientY; lastT = now; }
  }, { passive: true });
  window.addEventListener('pointerdown', function (e) { addRipple(e.clientX, e.clientY, true); }, { passive: true });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { cancelAnimationFrame(raf); running = false; }
    else if (!running) { running = true; raf = requestAnimationFrame(loop); }
  });
  raf = requestAnimationFrame(loop);
})();
