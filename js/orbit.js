/**
 * ORBIT – minimalistische Linien im Schwarz (WebGL2).
 * Musik: Googles Musik-KI Lyria 3.5 (OrbitMusik) – eine Minute Weltraum-Stille
 * mit Orgel und Ticken, dann kippt der Track in Hardstyle mit Punk-Gitarren.
 *   Intro       – ein Lichtpunkt, eine Umlaufbahn; jedes Ticken schiebt den
 *                 Begleiter einen Schritt weiter
 *   Gravitation – ein feines Gitter krümmt sich um eine wachsende Masse
 *   Horizont    – ein Schwarzes Loch als Linienzeichnung: Photonenring,
 *                 Akkretionsscheibe, gebogenes Licht
 *   Drop        – die Konturlinien der Mandelbrot-Menge, dann ein endloser
 *                 Zoom in ein Sierpinski-Dreieck
 *   Break       – mehrere Umlaufbahnen, die Planeten kreisen nach Kepler
 *   Aufbau      – ein Tesserakt (4D-Würfel) dreht sich immer schneller
 *   Finale      – Konturlinien einer Julia-Menge, mit Bernstein als einziger Farbe
 *   Outro       – zurück zum einzelnen Lichtpunkt
 * Linien in Weiß und Silber, erst im Finale eine Akzentfarbe. Texte wie bei
 * SINGULARITY: klein, weiß, weit gesperrt. Jedes Bild ist eine reine Funktion der Zeit.
 */
(function () {
  "use strict";

  var M = window.OrbitMusik;
  var out = document.getElementById("demo");
  if (!out || !M) return;
  var octx = out.getContext("2d"), W = out.width, H = out.height;
  var GW = 1280, GH = 720;
  if (/[?&]test=1/.test(location.search)) { GW = 320; GH = 180; }   // Tests: kleine Shader-Auflösung, gleiche Logik
  var glc = document.createElement("canvas"); glc.width = GW; glc.height = GH;
  var gl = glc.getContext("webgl2", { antialias: false, alpha: false, preserveDrawingBuffer: true });
  var FONT = '"Syncopate", "IBM Plex Mono", sans-serif';
  var NE = 32;   // Kanten des Tesserakts

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease(k) { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }

  var VERT = "#version 300 es\nvoid main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}";
  var COMMON = [
    "#version 300 es", "precision highp float;", "const float PI=3.14159265;",
    "mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}",
    "float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}"
  ].join("\n");

  var SCENE = COMMON + "\n" + [
    "uniform vec2 uRes,uC;uniform float uTime,uKick,uProg,uOrb,uMass,uZ,uA,uAmber,uRings,uSel;uniform int uScene;uniform vec4 uE[" + NE + "];out vec4 o;",
    "const vec3 SILVER=vec3(.88,.91,1.),AMBER=vec3(1.,.62,.26);",
    // feine Linie mit Kantenglättung über die Pixelgröße
    "float px;float ln(float d,float w){return smoothstep(w+px,w,d);}",
    "float glow(float d,float w){return exp(-d/w);}",
    "float stars(vec2 p){vec2 g=p*60.,i=floor(g),f=fract(g)-.5;float h=h21(i);float b=step(.985,h)*smoothstep(.12,0.,length(f-vec2(h21(i+3.),h21(i+7.))*.6+.3));return b*(.25+.5*h21(i+1.));}",
    // ---- Umlaufbahnen ----
    "float orbits(vec2 p,out float dots){float c=0.;dots=0.;",
    " for(int i=0;i<4;i++){float fi=float(i);if(fi>=uRings)break;float R=.34+fi*.13,tl=.32-fi*.04;mat2 m=rot(fi*.35-.2);vec2 q=m*p;q.y/=tl;",
    "  float d=abs(length(q)-R)*tl;c+=ln(d,.0009)*(.55-fi*.08);",
    "  float an=uOrb*pow(.34/R,1.5)+fi*1.7;vec2 dp=transpose(m)*(vec2(cos(an),sin(an)*tl)*R);dots+=ln(length(p-dp),.006)+glow(length(p-dp),.012)*.4;}",
    " return c;}",
    "vec3 sceneOrbit(vec2 p){float dots;float c=orbits(p,dots);float r=length(p);",
    " float core=exp(-r*r*3000.)+glow(r,.02)*.25*(1.+uKick);return SILVER*(c*(.8+uKick*.6)+dots+core+stars(p+uTime*.002)*.6);}",
    // ---- Gravitation: Gitter krümmt sich um die Masse ----
    "vec3 sceneGrav(vec2 p){float r0=length(p);vec2 q=p*(1.+uMass*.22/(r0+.08));q=rot(uTime*.01)*q;vec2 g=q*9.;",
    " vec2 f=abs(fract(g)-.5);vec2 w=fwidth(g);float l=max(smoothstep(w.x*1.2,0.,f.x),smoothstep(w.y*1.2,0.,f.y));",
    " float r=length(p);float fade=smoothstep(1.1,.2,r)*smoothstep(.02,.16,r);",
    " return SILVER*(l*.38*fade*(1.+uKick*.5)+exp(-r*r*3000.)+glow(r,.02)*.3*uMass+stars(p)*.4);}",
    // ---- Horizont: Schwarzes Loch als Linienzeichnung ----
    "vec3 sceneHole(vec2 p){float r=length(p),a=atan(p.y,p.x),R0=.11;float c=0.;",
    " c+=ln(abs(r-R0*1.08),.0012)*1.1+glow(abs(r-R0*1.08),.006)*.35;",   // Photonenring
    " for(int i=0;i<6;i++){float fi=float(i),R=.17+fi*.045;vec2 q=p;q.y/=.16;float d=abs(length(q)-R)*.16;",
    "  float dash=.55+.45*sin(atan(q.y,q.x)*(18.+fi*6.)-uTime*(1.4-fi*.15));float hide=(p.y>0.&&r<R0*1.05)?0.:1.;c+=ln(d,.0008)*dash*hide*(.7-fi*.08);",
    "  if(p.y>0.){float dl=abs(r-(R0*1.25+fi*.022));c+=ln(dl,.0008)*.45*smoothstep(.0,.6,p.y/r)*(1.-fi*.12);}}",   // gebogenes Licht über dem Loch
    " c*=p.y<0.?1.:smoothstep(R0*.98,R0*1.02,r);",   // das Loch verdeckt, was dahinter liegt
    " return SILVER*c*(.85+uKick*.5)+SILVER*stars(p*.8)*.5*smoothstep(.15,.4,r);}",
    // ---- Mandelbrot-Konturlinien ----
    "vec3 sceneMandel(vec2 p){vec2 c=uC+rot(uA)*p*uZ,z=vec2(0);float n=0.;const float MX=400.;",
    " for(float i=0.;i<MX;i++){z=vec2(z.x*z.x-z.y*z.y,2.*z.x*z.y)+c;if(dot(z,z)>256.)break;n++;}",
    " if(n>=MX)return vec3(0.);float sn=n-log2(log2(dot(z,z)));float v=sn*.5+uKick*.35;",
    " float l=clamp(1.-abs(fract(v)-.5)/max(fwidth(v)*1.3,1e-4),0.,1.);return SILVER*clamp(l,0.,1.)*smoothstep(4.,30.,sn)*(.55+uKick*.6);}",
    // ---- Sierpinski-Dreieck, endloser Zoom in eine Ecke ----
    "float sdTri(vec2 p){const float k=1.7320508;p.x=abs(p.x)-1.;p.y=p.y+1./k;if(p.x+k*p.y>0.)p=vec2(p.x-k*p.y,-k*p.x-p.y)/2.;p.x-=clamp(p.x,-2.,0.);return -length(p)*sign(p.y);}",
    "vec3 sceneSier(vec2 p){vec2 A=vec2(0.,1.1547);float z=pow(.5,fract(uTime*.22));p=rot(uA)*p*1.9;p=A+(p-A)*z;float s=1.,d=1e3;",
    " vec2 V0=A,V1=vec2(-1.,-.57735),V2=vec2(1.,-.57735);",
    " for(int i=0;i<9;i++){d=min(d,abs(sdTri(p))/s);vec2 v=V0;if(length(p-V1)<length(p-v))v=V1;if(length(p-V2)<length(p-v))v=V2;p=v+(p-v)*2.;s*=2.;}",
    " float pxs=px*1.9*z;return SILVER*smoothstep(pxs*1.2,0.,d)*(.6+uKick*.5);}",
    // ---- Tesserakt ----
    "float seg(vec2 p,vec2 a,vec2 b){vec2 pa=p-a,ba=b-a;return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.));}",
    "vec3 sceneTess(vec2 p){float c=0.,v=0.;for(int i=0;i<" + NE + ";i++){vec4 e=uE[i];float d=seg(p,e.xy,e.zw);c+=ln(d,.0011);v+=ln(length(p-e.xy),.004);}",
    " return SILVER*(min(c,1.4)*(.7+uKick*.5)+min(v,1.)*.8+stars(p)*.3);}",
    // ---- Julia-Konturlinien mit Bernstein ----
    "vec3 sceneJulia(vec2 p){vec2 z=rot(uA)*p*(1.75-uKick*.06);float n=0.;const float MX=220.;",
    " for(float i=0.;i<MX;i++){z=vec2(z.x*z.x-z.y*z.y,2.*z.x*z.y)+uC;if(dot(z,z)>256.)break;n++;}",
    " if(n>=MX)return vec3(0.);float sn=n-log2(log2(dot(z,z)));float v=sn*.3-uTime*.5;",
    " float l=clamp(1.-abs(fract(v)-.5)/max(fwidth(v)*1.3,1e-4),0.,1.);float edge=smoothstep(3.,25.,sn);",
    " return mix(SILVER,AMBER,uAmber*(.45+.55*smoothstep(.2,.8,fract(sn*.05))))*l*edge*(.9+uKick*.7)+AMBER*uAmber*.05*edge;}",
    "void main(){vec2 p=(gl_FragCoord.xy-.5*uRes)/uRes.y;px=1./uRes.y;vec3 c;",
    " if(uScene==0)c=sceneOrbit(p);else if(uScene==1)c=sceneGrav(p);else if(uScene==2)c=sceneHole(p);else if(uScene==3)c=uSel<.5?sceneMandel(p):sceneSier(p);else if(uScene==5)c=sceneTess(p);else c=sceneJulia(p);",
    " o=vec4(c,1.);}"
  ].join("\n");

  // dezentes Leuchten, Körnung, Vignette
  var POST = COMMON + "\n" + [
    "uniform sampler2D uTex;uniform vec2 uRes;uniform float uTime,uFlash,uFade,uZoom;out vec4 o;",
    "void main(){vec2 uv=gl_FragCoord.xy/uRes;vec2 c=(uv-.5)/uZoom+.5;vec3 col=texture(uTex,c).rgb;vec3 b=vec3(0);",
    " for(int i=0;i<8;i++){float a=float(i)*.785;b+=texture(uTex,c+vec2(cos(a),sin(a))*3./uRes).rgb+texture(uTex,c+vec2(cos(a+.4),sin(a+.4))*9./uRes).rgb*.6;}",
    " col+=b/8.*.32;col=1.-exp(-col*1.2);col*=1.-.35*dot(uv-.5,uv-.5)*1.8;col+=(h21(gl_FragCoord.xy+fract(uTime*7.)*100.)-.5)*.025;",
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
    progScene = program(SCENE, ["uRes", "uC", "uTime", "uKick", "uProg", "uOrb", "uMass", "uZ", "uA", "uAmber", "uRings", "uSel", "uScene", "uE"]);
    progPost = program(POST, ["uTex", "uRes", "uTime", "uFlash", "uFade", "uZoom"]);
    tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, GW, GH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindVertexArray(gl.createVertexArray());
  }
  var failEl = document.getElementById("fail");
  function fail(msg) { ok = false; if (failEl) { failEl.hidden = false; failEl.querySelector("span").textContent = msg; } }
  if (!gl) fail("Dein Browser unterstützt kein WebGL2.");
  else { try { setup(); ok = true; } catch (e) { fail("Die Grafik konnte nicht gestartet werden: " + String(e.message).slice(0, 300)); } }

  var SCENES = { intro: 0, gravitation: 1, horizont: 2, drop1: 3, "break": 0, aufbau: 5, finale: 6, outro: 0 };
  var MANDEL = [-0.74529, 0.11307];
  /** Hälfte des Drops: erst Mandelbrot, ab dem Takt nach der Mitte Sierpinski */
  var SPLIT = (function () { var s = M.SECTIONS.filter(function (x) { return x.name === "drop1"; })[0], mid = (s.start + s.end) / 2, b = M.BEATS.filter(function (x) { return x >= mid; }); return b.length ? b[0] : mid; })();

  function beatIdx(t) { var B = M.BEATS, lo = 0, hi = B.length - 1, r = 0; while (lo <= hi) { var m = (lo + hi) >> 1; if (B[m] <= t) { r = m; lo = m + 1; } else hi = m - 1; } return r; }
  /** Der Begleiter auf der Bahn springt mit jedem Schlag einen Schritt weiter (wie ein Sekundenzeiger) */
  function orbAngle(t) { var i = beatIdx(t), b = M.BEATS[i], ph = t >= b ? ease((t - b) / 0.18) : 0; return (i + ph) * (2 * Math.PI / 24); }

  /** Tesserakt: 16 Ecken, in xw- und yz-Ebene gedreht, perspektivisch projiziert */
  var TV = [], TE = [];
  for (var i = 0; i < 16; i++) TV.push([i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1, i & 8 ? 1 : -1]);
  for (i = 0; i < 16; i++) for (var b = 0; b < 4; b++) { var j = i ^ (1 << b); if (j > i) TE.push([i, j]); }
  function tesseract(ang, k) {
    var P = TV.map(function (v) {
      var x = v[0], y = v[1], z = v[2], w = v[3], c = Math.cos(ang), s = Math.sin(ang), c2 = Math.cos(ang * 0.6), s2 = Math.sin(ang * 0.6);
      var x1 = x * c - w * s, w1 = x * s + w * c, y1 = y * c2 - z * s2, z1 = y * s2 + z * c2;
      var c3 = Math.cos(ang * 0.25 + 0.5), s3 = Math.sin(ang * 0.25 + 0.5), x2 = x1 * c3 - z1 * s3, z2 = x1 * s3 + z1 * c3;
      var f4 = 1 / (2.6 - w1), X = x2 * f4, Y = y1 * f4, Z = z2 * f4, f3 = (0.62 + k * 0.03) / (2.4 - Z);
      return [X * f3, Y * f3];
    });
    var E = new Float32Array(NE * 4); TE.forEach(function (e, n) { E.set([P[e[0]][0], P[e[0]][1], P[e[1]][0], P[e[1]][1]], n * 4); }); return E;
  }
  /** Drehwinkel: im Aufbau immer schneller (Integral der Geschwindigkeit) */
  function tessAngle(t) { var T = t - M.sectionStart("aufbau"), L = M.sectionStart("finale") - M.sectionStart("aufbau"); return 0.25 * T + 1.4 * T * T * T / (3 * L * L); }

  /** Julia-Parameter im Finale: wandert am Rand der Hauptkardioide, jeder Melodieton schiebt ihn weiter */
  function juliaC(t) {
    var s = M.sectionStart("finale"), ns = M.notes(s, t + 0.001), a = 0.95 + (t - s) * 0.008;
    ns.forEach(function (n) { a += 0.004 * ease((t - n[0]) / 0.3); });
    return [Math.cos(a) / 2 - Math.cos(2 * a) / 4, Math.sin(a) / 2 - Math.sin(2 * a) / 4];
  }

  // ---------- Texte wie bei SINGULARITY ----------
  // [Abschnitt, von, bis (Sekunden im Abschnitt), Text, Titel?]
  var WORDS = [
    ["intro", 6, 14, "ORBIT", true],
    ["gravitation", 2, 9, "GRAVITY"],
    ["horizont", 3, 10, "EVENT HORIZON"], ["horizont", 15, 21, "TIME"],
    ["drop1", 1.5, 6.5, "ESCAPE VELOCITY"], ["drop1", SPLIT - M.sectionStart("drop1") + 1, SPLIT - M.sectionStart("drop1") + 6, "RECURSION"],
    ["break", 2, 8, "DRIFT"],
    ["aufbau", 2, 8, "DIMENSION"],
    ["finale", 2, 7, "RETURN"],
    ["outro", 3, 10, "ORBIT", true]
  ];
  function spaced(str, x, y, track, align) {
    var w = 0, ws = str.split("").map(function (ch) { var m = octx.measureText(ch).width; w += m + track; return m; }); w -= track;
    var cx = align === "center" ? x - w / 2 : x;
    for (var i = 0; i < str.length; i++) { octx.fillText(str[i], cx, y); cx += ws[i] + track; }
    return w;
  }
  function drawWord(wd, alpha) {
    octx.save(); octx.globalAlpha = alpha; octx.fillStyle = "#fff"; octx.textBaseline = "alphabetic";
    if (wd[4]) { octx.font = "400 17px " + FONT; spaced(wd[3], W / 2 + 9, H * 0.7, 17 * 1.1, "center"); }
    else {
      octx.font = "700 24px " + FONT; var x = W * 0.06, y = H * 0.83, w = spaced(wd[3], x, y, 24 * 0.5, "left");
      octx.globalAlpha = alpha * 0.7; octx.fillRect(x, y - 24 - 12, w, 1);
    }
    octx.restore();
  }

  var current = { section: "intro", scene: 0, word: "", flash: 0, kick: 0, orb: 0, rings: 1, amber: 0, sel: 0, julia: [0, 0], tess: 0 };
  var dry = false;   // nur Zustand berechnen, nichts zeichnen (für schnelle Tests)
  function renderAt(t) {
    t = clamp(t, 0, M.DURATION);
    var a = M.at(t), sec = a.section, scene = SCENES[sec], p = a.progress, T = t - M.sectionStart(sec);
    var hard = a.hard, k = a.kick * (hard ? 1 : 0.35);   // im ruhigen Teil nur ein leiser Puls
    var orb = orbAngle(t), rings = sec === "break" ? 1 + Math.min(3, Math.floor(T / 2.5)) : 1, mass = 0.2 + ease(p) * 1.2;
    var C = [0, 0], Z = 1, A = 0, sel = 0, amber = 0, E = null, tang = 0;
    if (scene === 3) { sel = t >= SPLIT ? 1 : 0; if (!sel) { C = MANDEL; Z = 2.6 * Math.exp(-T * 0.075); A = T * 0.02; } else A = (t - SPLIT) * 0.03; }
    if (scene === 5) { tang = tessAngle(t); E = tesseract(tang, k); }
    if (scene === 6) { C = juliaC(t); A = T * 0.03; amber = ease(T / 6); }
    var flash = 0, fade = 1, zoom = 1 + k * (hard ? 0.025 : 0.006);
    if (sec === "drop1" && T < 1) flash = 0.45 * Math.exp(-T * 3);
    if (sec === "intro") fade = ease((t - 0.5) / 4);
    if (sec === "horizont" && t > M.sectionStart("drop1") - 1.6) fade = clamp((M.sectionStart("drop1") - t) / 1.2, 0, 1);   // Stille vor dem Drop: Schwarz
    fade = Math.min(fade, clamp((M.DURATION - t) / 3, 0, 1));

    if (ok && !dry) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, GW, GH); gl.useProgram(progScene.p); var u = progScene.u;
      gl.uniform2f(u.uRes, GW, GH); gl.uniform2fv(u.uC, C); gl.uniform1f(u.uTime, t); gl.uniform1f(u.uKick, k); gl.uniform1f(u.uProg, p);
      gl.uniform1f(u.uOrb, orb); gl.uniform1f(u.uMass, mass); gl.uniform1f(u.uZ, Z); gl.uniform1f(u.uA, A); gl.uniform1f(u.uAmber, amber);
      gl.uniform1f(u.uRings, rings); gl.uniform1f(u.uSel, sel); gl.uniform1i(u.uScene, scene);
      if (E) gl.uniform4fv(u.uE, E);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, GW, GH); gl.useProgram(progPost.p); u = progPost.u;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(u.uTex, 0); gl.uniform2f(u.uRes, GW, GH);
      gl.uniform1f(u.uTime, t); gl.uniform1f(u.uFlash, flash); gl.uniform1f(u.uFade, fade); gl.uniform1f(u.uZoom, zoom);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      octx.drawImage(glc, 0, 0, W, H);
    } else if (!dry) { octx.fillStyle = "#000"; octx.fillRect(0, 0, W, H); }

    var word = "";
    WORDS.forEach(function (wd) {
      if (wd[0] !== sec || T < wd[1] || T > wd[2]) return;
      var al = Math.min(ease((T - wd[1]) / 1.2), ease((wd[2] - T) / 1.2)) * (wd[4] ? 0.85 : 0.95) * fade;
      if (al > 0.01) { drawWord(wd, al); word = wd[3]; }
    });
    current = { section: sec, scene: scene, word: word, flash: flash, kick: k, orb: orb, rings: rings, amber: amber, sel: sel, julia: C, tess: tang, mass: mass };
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
  var PARTS = { intro: "Orbit", gravitation: "Gravitation", horizont: "Horizont", drop1: "Fraktal", "break": "Umlaufbahnen", aufbau: "Tesserakt", finale: "Julia", outro: "Orbit" };
  function showPart() { var part = document.getElementById("part"); if (part) part.textContent = PARTS[current.section] || ""; }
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
  var still = M.sectionStart("horizont") + 8;
  if (document.fonts && document.fonts.load) Promise.all([document.fonts.load("700 24px " + FONT), document.fonts.load("400 17px " + FONT)]).then(function () { if (!running) renderAt(still); }).catch(function () {});
  renderAt(still);
  requestAnimationFrame(frame);

  window.orbit = {
    renderAt: renderAt, get dry() { return dry; }, set dry(v) { dry = !!v; }, get ok() { return ok; }, get state() { return current; }, get frames() { return frames; }, get running() { return running; },
    setTime: function (t) { withSound = false; if (M.playing) M.stop(); offset = clock - t; }, duration: function () { return M.DURATION; }
  };
})();
