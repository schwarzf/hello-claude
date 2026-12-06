/**
 * FRAKTALSTURM – animierte Fraktale zu Hardstyle mit Punk-Einschlag (WebGL2).
 * Musik: 3 Minuten euphorischer Hardstyle mit 150 BPM von Googles Musik-KI
 * Lyria 3.5, mit verzerrten Gitarren und Punk-Drums (FraktalsturmMusik).
 *   Intro      – Tauchfahrt ins Seepferdchental der Mandelbrot-Menge
 *   Aufbau     – eine Julia-Menge, die sich mit jedem Melodieton verwandelt
 *   Drop 1     – Mandelbulb: das 3D-Fraktal pumpt bei jeder Kick
 *   Break      – Apollonische Kreispackung, die langsam atmet
 *   Drop 2     – Sierpinski-Fraktal, das sich bei jeder Kick neu faltet
 *   Anti-Climax– Burning-Ship-Fraktal im Kopierer-Look (Punk-Fanzine)
 *   Finale     – Newton-Fraktal: fünf kreisende Wurzeln, Kaleidoskop
 *   Outro      – zurück aus der Tiefe der Mandelbrot-Menge, das Logo erscheint
 * Text gibt es nur als Logo (im Erpresserbrief-Stil). Helle Blitze nur beim
 * Einsetzen der Drops. Jedes Bild ist eine reine Funktion der Zeit.
 */
(function () {
  "use strict";

  var M = window.FraktalsturmMusik;
  var out = document.getElementById("demo");
  if (!out || !M) return;
  var octx = out.getContext("2d"), W = out.width, H = out.height;
  var GW = 960, GH = 540;
  if (/[?&]test=1/.test(location.search)) { GW = 320; GH = 180; }   // Tests: kleine Shader-Auflösung, gleiche Logik
  var glc = document.createElement("canvas"); glc.width = GW; glc.height = GH;
  var gl = glc.getContext("webgl2", { antialias: false, alpha: false, preserveDrawingBuffer: true });
  var FONTS = ['"Anton", Impact, "Arial Black", sans-serif', '"Permanent Marker", "Comic Sans MS", cursive'];

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease(k) { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }
  function hash(n) { var h = Math.sin(n * 127.1 + 31.7) * 43758.5453; return h - Math.floor(h); }

  var VERT = "#version 300 es\nvoid main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}";
  var COMMON = [
    "#version 300 es", "precision highp float;", "const float PI=3.14159265;",
    "mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}",
    "float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}",
    "vec3 pal(float t,vec3 d){return .5+.5*cos(6.2832*(t+d));}"
  ].join("\n");

  var SCENE = COMMON + "\n" + [
    "uniform vec2 uRes,uC,uJ;uniform float uTime,uKick,uNote,uProg,uHue,uZ,uA,uPow,uA1,uA2;uniform int uScene;uniform vec3 uCam;out vec4 o;",
    // ---- 0/7: Mandelbrot-Tauchfahrt ----
    "vec3 mandel(vec2 p){vec2 c=uC+rot(uA)*p*uZ,z=vec2(0);float n=0.;const float MX=320.;",
    " for(float i=0.;i<MX;i++){z=vec2(z.x*z.x-z.y*z.y,2.*z.x*z.y)+c;if(dot(z,z)>256.)break;n++;}",
    " if(n>=MX)return vec3(0.);float sn=n-log2(log2(dot(z,z)))+4.;",
    " return pal(sn*.025+uHue,vec3(0.,.15,.3))*(.35+.65*smoothstep(0.,40.,sn))*(1.+uKick*.5);}",
    // ---- 1: Julia-Menge ----
    "vec3 julia(vec2 p){vec2 z=rot(uA)*p*(1.25-uKick*.08);float n=0.,tr=1e3;const float MX=160.;",
    " for(float i=0.;i<MX;i++){z=vec2(z.x*z.x-z.y*z.y,2.*z.x*z.y)+uJ;tr=min(tr,abs(length(z)-.5));if(dot(z,z)>64.)break;n++;}",
    " if(n>=MX)return pal(tr*3.+uHue+.5,vec3(.1,.2,.3))*.35*exp(-tr*4.);float sn=n-log2(log2(dot(z,z)));",
    " return pal(sn*.04+uHue,vec3(.0,.33,.67))*pow(clamp(sn/30.,0.,1.),.7)*(1.+uNote*.6);}",
    // ---- 2: Mandelbulb ----
    "float bulb(vec3 p,out float tr){vec3 z=p;float dr=1.,r=0.;tr=1e3;",
    " for(int i=0;i<6;i++){r=length(z);if(r>2.)break;float th=acos(clamp(z.y/r,-1.,1.))*uPow+uTime*.25,ph=atan(z.z,z.x)*uPow;",
    "  dr=pow(r,uPow-1.)*uPow*dr+1.;z=pow(r,uPow)*vec3(sin(th)*cos(ph),cos(th),sin(th)*sin(ph))+p;tr=min(tr,length(z));}",
    " return .5*log(r)*r/dr;}",
    // ---- 4: Sierpinski-Faltung (KIFS) ----
    "float sier(vec3 p,out float tr){tr=1e3;for(int i=0;i<9;i++){p.xy=rot(uA1)*p.xy;",
    "  if(p.x+p.y<0.)p.xy=-p.yx;if(p.x+p.z<0.)p.xz=-p.zx;if(p.y+p.z<0.)p.zy=-p.yz;p.xz=rot(uA2)*p.xz;p=p*2.-vec3(1.);tr=min(tr,dot(p,p));}",
    " return (length(p)-1.5)*pow(2.,-9.);}",
    "float de(vec3 p,out float tr){return uScene==2?bulb(p,tr):sier(p,tr);}",
    "vec3 march(vec2 p){vec3 ro=uCam,fw=normalize(-ro),rt=normalize(cross(fw,vec3(0,1,0))),up=cross(rt,fw);vec3 rd=normalize(fw*1.6+p.x*rt+p.y*up);",
    " float t=0.,tr,gl=0.;bool hit=false;for(int i=0;i<96;i++){float d=de(ro+rd*t,tr);gl+=exp(-d*40.)*.012;if(d<.0008*t+.0004){hit=true;break;}t+=d*.9;if(t>8.)break;}",
    " vec3 dcol=uScene==2?vec3(.0,.1,.25):vec3(.6,.3,.0);",
    " vec3 c=pal(uHue+length(p)*.3,dcol)*.08*(1.-length(p)*.6)+pal(uHue+.3,dcol)*gl*(.5+uKick*1.5);",
    " if(hit){vec3 q=ro+rd*t;float e=.0005+t*.0006,tt;vec3 n=normalize(vec3(de(q+vec3(e,0,0),tt)-de(q-vec3(e,0,0),tt),de(q+vec3(0,e,0),tt)-de(q-vec3(0,e,0),tt),de(q+vec3(0,0,e),tt)-de(q-vec3(0,0,e),tt)));",
    "  de(q,tr);vec3 L=normalize(vec3(.6,.8,-.5));float dif=max(dot(n,L),0.),fr=pow(1.-max(dot(-rd,n),0.),3.);",
    "  float ao=0.;for(int k=1;k<5;k++){float h=float(k)*.03;ao+=(h-de(q+n*h,tt))/h;}ao=clamp(1.-ao*.2,0.,1.);",
    "  vec3 base=pal(sqrt(tr)*.9+uHue+uNote*.15,dcol);c=base*(.15+.85*dif)*ao*(1.+uKick*.6)+pal(uHue+.5,dcol)*fr*.7+vec3(1.)*pow(max(dot(reflect(rd,n),L),0.),30.)*.5*ao;}",
    " return c;}",
    // ---- 3: Apollonische Kreispackung ----
    "vec3 apollo(vec2 p){vec2 z=rot(uA)*p*(1.4+.15*sin(uTime*.3));float s=1.,k0=1.12+.06*sin(uTime*.5);vec3 orb=vec3(1e3);",
    " for(int i=0;i<9;i++){z=-1.+2.*fract(.5*z+.5);float r2=dot(z,z);orb=min(orb,vec3(abs(z),r2));float k=k0/r2;z*=k;s*=k;}",
    " float d=.25*abs(z.y)/s;float edge=exp(-d*900.);vec3 c=pal(orb.z*.6+uHue,vec3(.1,.25,.45))*(.25+.5*orb.x)+vec3(1.,.85,.5)*edge*(.6+uNote);",
    " return c;}",
    // ---- 5: Burning Ship ----
    "vec3 ship(vec2 p){vec2 c=uC+rot(uA)*vec2(p.x,-p.y)*uZ,z=vec2(0);float n=0.;const float MX=200.;",
    " for(float i=0.;i<MX;i++){z=abs(z);z=vec2(z.x*z.x-z.y*z.y,2.*z.x*z.y)+c;if(dot(z,z)>64.)break;n++;}",
    " if(n>=MX)return vec3(0.);float sn=n-log2(log2(dot(z,z)));return pal(sn*.05+uHue,vec3(0.,.1,.2))*clamp(sn/12.,0.,1.)*(1.+uKick);}",
    // ---- 6: Newton-Fraktal (5 rotierende Wurzeln, Relaxation uJ) ----
    "vec2 cdiv(vec2 a,vec2 b){return vec2(a.x*b.x+a.y*b.y,a.y*b.x-a.x*b.y)/dot(b,b);}",
    "vec2 cmul(vec2 a,vec2 b){return vec2(a.x*b.x-a.y*b.y,a.x*b.y+a.y*b.x);}",
    "vec3 newton(vec2 p){vec2 z=rot(uA)*p*(1.6-uKick*.25);vec2 R[5];for(int k=0;k<5;k++){float a=float(k)*1.2566+uTime*(k%2==0?.15:-.1);R[k]=vec2(cos(a),sin(a))*(k==4?.35:.9);}",
    " float n=0.;int root=0;for(int i=0;i<40;i++){vec2 s=vec2(0);for(int k=0;k<5;k++)s+=cdiv(vec2(1,0),z-R[k]);z-=cmul(uJ,cdiv(vec2(1,0),s));n++;",
    "  bool done=false;for(int k=0;k<5;k++)if(length(z-R[k])<.01){root=k;done=true;}if(done)break;}",
    " vec3 c=pal(float(root)*.2+uHue,vec3(0.,.33,.67));float v=clamp((n-3.)/16.,0.,1.);return c*(.06+1.3*v)*(1.+uKick*.7)+vec3(1.,.95,.85)*pow(v,4.)*.8;}",
    "void main(){vec2 p=(gl_FragCoord.xy-.5*uRes)/uRes.y;vec3 c;",
    " if(uScene==0)c=mandel(p);else if(uScene==1)c=julia(p);else if(uScene==2||uScene==4)c=march(p);else if(uScene==3)c=apollo(p);else if(uScene==5)c=ship(p);else c=newton(p);",
    " o=vec4(c,1.);}"
  ].join("\n");

  var POST = COMMON + "\n" + [
    "uniform sampler2D uTex;uniform vec2 uRes,uOff;uniform float uTime,uCA,uFlash,uZoom,uFade,uKal,uXerox;out vec4 o;",
    "vec3 samp(vec2 uv){return texture(uTex,uv).rgb;}",
    "vec2 kal(vec2 c,float n){float a=atan(c.y,c.x),r=length(c),seg=2.*PI/n;a=abs(mod(a,seg)-seg*.5);return vec2(cos(a),sin(a))*r;}",
    "void main(){vec2 uv=gl_FragCoord.xy/uRes;vec2 asp=vec2(uRes.x/uRes.y,1.);vec2 c=(uv-.5)*asp+uOff;c/=uZoom;",
    " vec2 ck=mix(c,kal(c,6.),step(.01,uKal));vec2 u0=c/asp+.5,u1=ck/asp+.5;",
    " vec2 dir=(u0-.5)*uCA;vec3 col=vec3(samp(u0+dir).r,samp(u0).g,samp(u0-dir).b);col=mix(col,samp(u1),uKal);",
    " col=1.-exp(-col*1.4);col*=1.-.45*dot(uv-.5,uv-.5)*1.8;",
    // Kopierer-Look: harte Schwelle, Rasterpunkte, Tonerflecken, rote Druckfarbe
    " if(uXerox>0.){float l=dot(col,vec3(.3,.59,.11));vec2 g=gl_FragCoord.xy*rot(.6)/4.;float dots=length(fract(g)-.5);",
    "  float ink=step(dots*1.25,1.-l*1.3)+step(.985,h21(floor(gl_FragCoord.xy/3.)+floor(uTime*8.)));",
    "  vec3 paper=vec3(.93,.9,.82),xc=mix(paper,mix(vec3(.05),vec3(.85,.08,.08),step(.5,l)),clamp(ink,0.,1.));col=mix(col,xc,uXerox);}",
    " col+=(h21(gl_FragCoord.xy+fract(uTime*7.)*100.)-.5)*.04;",
    " col=mix(col,vec3(1.),uFlash);col*=uFade;o=vec4(clamp(col,0.,1.),1.);}"
  ].join("\n");

  var ok = false, progScene, progPost, fbo, tex;
  function compile(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  function program(fs, names) {
    var p = gl.createProgram(); gl.attachShader(p, compile(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    var u = {}; names.forEach(function (n) { u[n] = gl.getUniformLocation(p, n); }); return { p: p, u: u };
  }
  function setup() {
    progScene = program(SCENE, ["uRes", "uC", "uJ", "uTime", "uKick", "uNote", "uProg", "uHue", "uZ", "uA", "uPow", "uA1", "uA2", "uScene", "uCam"]);
    progPost = program(POST, ["uTex", "uRes", "uOff", "uTime", "uCA", "uFlash", "uZoom", "uFade", "uKal", "uXerox"]);
    tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, GW, GH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
    fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindVertexArray(gl.createVertexArray());
  }
  var failEl = document.getElementById("fail");
  function fail(msg) { ok = false; if (failEl) { failEl.hidden = false; failEl.querySelector("span").textContent = msg; } }
  if (!gl) fail("Dein Browser unterstützt kein WebGL2.");
  else { try { setup(); ok = true; } catch (e) { fail("Die Grafik konnte nicht gestartet werden: " + String(e.message).slice(0, 300)); } }

  var SCENES = { intro: 0, aufbau: 1, drop1: 2, "break": 3, drop2: 4, anti: 5, finale: 6, outro: 7 };
  var SEAHORSE = [-0.743643887037151, 0.13182590420533], SHIP = [-1.7615, -0.0285];

  /** Julia-Parameter: wandert am Rand der Hauptkardioide, jeder Melodieton schiebt ihn weiter */
  function juliaC(t) {
    var ns = M.notes(M.sectionStart("aufbau"), t + 0.001), a = 1.2 + (t - M.sectionStart("aufbau")) * 0.04;
    ns.forEach(function (n) { a += 0.06 * ease((t - n[0]) / 0.25); });
    return [Math.cos(a) / 2 - Math.cos(2 * a) / 4, Math.sin(a) / 2 - Math.sin(2 * a) / 4];   // Rand der Hauptkardioide: zusammenhängend, voller Spiralen
  }
  /** Rotationen der Sierpinski-Faltung: springen bei jeder Kick (weich in 0,12 s) */
  function folds(t) {
    var s = M.sectionStart("drop2"), n = 0; M.KICKS.forEach(function (k) { if (k >= s && k <= t) n += ease((t - k) / 0.12); });
    return [0.22 * Math.sin(n * 0.9) + Math.sin(t * 0.3) * 0.04, 0.16 * Math.sin(n * 0.6 + 1)];
  }
  function camOrbit(t, d, sp) { var a = t * sp; return [Math.sin(a) * d, Math.sin(t * 0.13) * 0.6, -Math.cos(a) * d]; }

  /** Logo im Erpresserbrief-Stil: jeder Buchstabe auf einem eigenen, schiefen Papierschnipsel */
  function logo(alpha, t, kick) {
    if (alpha <= 0) return;
    var str = "FRAKTALSTURM", size = 92, x = W / 2 - str.length * size * 0.36, y = H * 0.47, papers = ["#f2eee2", "#e21b1b", "#ffd400", "#111111"];
    octx.save(); octx.globalAlpha = clamp(alpha, 0, 1); octx.textAlign = "center"; octx.textBaseline = "middle";
    for (var i = 0; i < str.length; i++) {
      var f = FONTS[i % 2], pc = Math.floor(hash(i * 3.1) * 4), jig = Math.floor(t * 6.25);   // ruckelt im Takt (150 BPM: 4 Achtel/s)
      var cx = x + i * size * 0.72, cy = y + (hash(i + jig * 0.37) - 0.5) * 10 * (1 + kick * 2), r = (hash(i * 7.7 + jig * 0.13) - 0.5) * 0.35;
      octx.save(); octx.translate(cx, cy); octx.rotate(r); octx.scale(1 + kick * 0.1, 1 + kick * 0.1);
      octx.fillStyle = "rgba(0,0,0,0.5)"; octx.fillRect(-size * 0.34 + 6, -size * 0.52 + 6, size * 0.68, size * 1.04);
      octx.fillStyle = papers[pc]; octx.fillRect(-size * 0.34, -size * 0.52, size * 0.68, size * 1.04);
      octx.font = (i % 2 ? size * 0.78 : size * 0.9) + "px " + f; octx.fillStyle = pc === 3 ? "#f2eee2" : pc === 1 ? "#ffffff" : "#111111";
      octx.fillText(str[i], 0, 4); octx.restore();
    }
    octx.restore();
  }

  var current = { section: "intro", scene: 0, word: "", flash: 0, kick: 0, xerox: 0, kal: 0, zoom: 1 };
  var dry = false;   // nur Zustand berechnen, nichts zeichnen (für schnelle Tests)
  function renderAt(t) {
    t = clamp(t, 0, M.DURATION);
    var a = M.at(t), sec = a.section, scene = SCENES[sec], p = a.progress, T = t - M.sectionStart(sec), k = a.kick;
    var note = a.note ? a.note.v * Math.exp(-a.note.since * 5) : 0;
    var hue = t * 0.02 + (a.note ? a.note.i * 0.02 : 0);
    var C = [0, 0], J = [0, 0], Z = 1, A = 0, pow = 8, f = [0, 0], cam = [0, 0, -3];
    if (scene === 0) { C = SEAHORSE; Z = 2.2 * Math.exp(-T * 0.36); A = t * 0.05; }
    if (scene === 7) { C = SEAHORSE; Z = 2.2 * Math.exp(-(M.DURATION - t) * 0.42); A = t * 0.05; }
    if (scene === 1) { J = juliaC(t); A = t * 0.08; }
    if (scene === 2) { pow = 7 + 1.5 * Math.sin(T * 0.25) + k * 1.2; cam = camOrbit(T, 2.5 - 0.3 * ease(T / 20), 0.18); }
    if (scene === 3) A = t * 0.03;
    if (scene === 4) { f = folds(t); cam = camOrbit(T, 3.0, 0.22); }
    if (scene === 5) { C = SHIP; Z = 0.12 * Math.exp(-T * 0.12); A = Math.sin(T * 0.2) * 0.2; }
    if (scene === 6) { J = [1 + 0.35 * Math.sin(T * 0.21) + k * 0.25, 0.3 * Math.sin(T * 0.13)]; A = T * 0.06; }
    var flash = 0, fade = 1, zoom = 1 + k * (a.hard ? 0.06 : 0.02), ca = 0.002 + k * (a.hard ? 0.012 : 0.003);
    var kal = sec === "finale" ? clamp(k * 1.4, 0, 1) * 0.8 : 0;
    var xerox = sec === "anti" ? (a.barInSection % 2 === 0 ? 1 : 0) : sec === "finale" && a.barInSection % 8 === 7 && a.beat < 2 ? 1 : 0;   // Punk-Fanzine-Look
    var shake = (a.hard ? 0.02 : 0.004) * k, off = [(hash(t * 37.1) - 0.5) * shake * 2, (hash(t * 53.7) - 0.5) * shake * 2];
    if (a.drop && T < 1) flash = 0.8 * Math.exp(-T * 3.5);
    if (sec === "intro") fade = ease(t / 2.5);
    fade = Math.min(fade, clamp((M.DURATION - t) / 2.5, 0, 1));

    if (ok && !dry) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, GW, GH); gl.useProgram(progScene.p); var u = progScene.u;
      gl.uniform2f(u.uRes, GW, GH); gl.uniform2fv(u.uC, C); gl.uniform2fv(u.uJ, J); gl.uniform1f(u.uTime, t); gl.uniform1f(u.uKick, k); gl.uniform1f(u.uNote, note);
      gl.uniform1f(u.uProg, p); gl.uniform1f(u.uHue, hue); gl.uniform1f(u.uZ, Z); gl.uniform1f(u.uA, A); gl.uniform1f(u.uPow, pow);
      gl.uniform1f(u.uA1, f[0]); gl.uniform1f(u.uA2, f[1]); gl.uniform1i(u.uScene, scene); gl.uniform3fv(u.uCam, cam);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, GW, GH); gl.useProgram(progPost.p); u = progPost.u;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(u.uTex, 0); gl.uniform2f(u.uRes, GW, GH); gl.uniform2fv(u.uOff, off);
      gl.uniform1f(u.uTime, t); gl.uniform1f(u.uCA, ca); gl.uniform1f(u.uFlash, flash); gl.uniform1f(u.uZoom, zoom); gl.uniform1f(u.uFade, fade);
      gl.uniform1f(u.uKal, kal); gl.uniform1f(u.uXerox, xerox);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      octx.drawImage(glc, 0, 0, W, H);
    } else if (!dry) { octx.fillStyle = "#050308"; octx.fillRect(0, 0, W, H); }

    var word = "", la = 0;
    if (sec === "intro") la = clamp((t - 4) / 1.5, 0, 1) * clamp((14 - t) / 1.5, 0, 1);
    if (sec === "outro") la = ease((T - 6) / 1.5) * fade;
    if (la > 0) { logo(la, t, k); word = "FRAKTALSTURM"; }
    current = { section: sec, scene: scene, word: word, flash: flash, kick: k, xerox: xerox, kal: kal, zoom: Z, pow: pow, julia: J, folds: f };
    return sec;
  }

  // ---------- Ablauf ----------
  var running = false, withSound = false, clock = 0, last = null, offset = 0, frames = 0, startEl = document.getElementById("start");
  function songTime() { var t = withSound ? M.time() : null; return t === null ? clock - offset : t; }
  function frame(now) {
    requestAnimationFrame(frame);
    if (!running) { last = now; return; }
    clock += last === null ? 0 : Math.min(0.1, (now - last) / 1000); last = now;
    var t = songTime();
    if (t > M.DURATION + 0.3) { running = false; if (M.playing) M.stop(); if (startEl) startEl.hidden = false; var p = document.getElementById("play"); if (p) p.textContent = "▶ NOCHMAL"; return; }
    renderAt(t); frames++;
    showPart();
  }
  var PARTS = { intro: "Mandelbrot-Tauchfahrt", aufbau: "Julia-Menge", drop1: "Mandelbulb", "break": "Kreispackung", drop2: "Sierpinski-Faltung", anti: "Burning Ship", finale: "Newton-Fraktal", outro: "Auftauchen" };
  function showPart() { var part = document.getElementById("part"); if (part) part.textContent = PARTS[current.section] ? PARTS[current.section] + " · " + M.BPM + " BPM" : ""; }
  function begin(sound) { withSound = sound; if (M.playing) M.stop(); if (sound) M.start(); offset = clock; running = true; if (startEl) startEl.hidden = true; showPart(); }
  if (startEl) {
    ["pointerdown", "touchend"].forEach(function (type) { document.getElementById("play").addEventListener(type, function () { if (window.Musik) Musik.unlock(); }); });
    document.getElementById("play").addEventListener("click", function () { begin(true); });
    document.getElementById("play-silent").addEventListener("click", function () { begin(false); });
    document.getElementById("btn-full").addEventListener("click", function () {
      var el = document.getElementById("screen"), req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else if (req) { try { var r = req.call(el); if (r && r.catch) r.catch(function () {}); } catch (e) { /* kein Vollbild */ } }
    });
  }
  var still = M.sectionStart("drop1") + 6;
  if (document.fonts && document.fonts.load) Promise.all(FONTS.map(function (f) { return document.fonts.load("92px " + f); })).then(function () { if (!running) renderAt(still); }).catch(function () {});
  renderAt(still);
  requestAnimationFrame(frame);

  window.fraktalsturm = {
    renderAt: renderAt, get dry() { return dry; }, set dry(v) { dry = !!v; }, get ok() { return ok; }, get state() { return current; }, get frames() { return frames; }, get running() { return running; },
    setTime: function (t) { withSound = false; if (M.playing) M.stop(); offset = clock - t; }, duration: function () { return M.DURATION; }
  };
})();
