/**
 * OVERDRIVE – eine möglichst effekthascherische Hardstyle-Demo (WebGL2).
 * Jede Szene ist ein Fragment-Shader, der im Takt der Musik (OverdriveMusik)
 * pumpt; danach eine Nachbearbeitung mit Farbsäumen, Glitch-Streifen,
 * Kamerawackeln, Scanlines und Vignette. Obendrauf (2D) Logo mit Glitch,
 * Countdown „3 – 2 – 1“, Schlagwörter im Drop und ein Spektrum im Takt.
 *   Intro    – Warp-Streifen aus der Tiefe, das Logo baut sich auf
 *   Aufbau   – Neon-Wabengitter im Kaleidoskop, immer schneller
 *   Drop 1   – Tunnel aus Neonringen, rot/türkis, pumpt bei jedem Kick
 *   Break    – Aurora und schwebende Funken, golden und ruhig
 *   Aufbau 2 – Wirbel, weiße Ringe ziehen sich zusammen
 *   Drop 2   – Kaleidoskop-Tunnel mit Laserfächern, Farbe wechselt pro Takt
 *   Outro    – alles bremst ab, das Logo bleibt
 * Lichtwechsel bleiben unter drei Blitzen pro Sekunde (höchstens einer pro Takt).
 * Jedes Bild ist eine reine Funktion der Zeit (renderAt).
 */
(function () {
  "use strict";

  var M = window.OverdriveMusik;
  var out = document.getElementById("demo");
  if (!out || !M) return;
  var octx = out.getContext("2d"), W = out.width, H = out.height;
  var GW = 960, GH = 540;   // Shader-Auflösung (wird hochskaliert)
  var glc = document.createElement("canvas"); glc.width = GW; glc.height = GH;
  var gl = glc.getContext("webgl2", { antialias: false, alpha: false, preserveDrawingBuffer: true });
  var FONT = '"Orbitron", "Arial Black", sans-serif';

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function ease(k) { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }
  function hash(n) { var h = Math.sin(n * 127.1 + 31.7) * 43758.5453; return h - Math.floor(h); }

  var VERT = "#version 300 es\nvoid main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}";
  var COMMON = [
    "#version 300 es", "precision highp float;", "const float PI=3.14159265;",
    "mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}",
    "float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}",
    "float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}",
    "vec3 hue(float h){return .5+.5*cos(6.2832*(h+vec3(0.,.33,.67)));}"
  ].join("\n");

  var SCENE = COMMON + "\n" + [
    "uniform vec2 uRes;",
    "uniform float uTime,uKick,uProg,uEnergy,uBar,uBeat,uTravel,uHue;",
    "uniform int uScene;",
    "out vec4 o;",
    // Warp-Streifen
    "vec3 warp(vec2 p){float a=atan(p.y,p.x),r=length(p);vec3 c=vec3(0);",
    " for(int i=0;i<3;i++){float n=float(i)*37.;float sec=floor((a/PI*.5+.5)*(90.+n));float h=h21(vec2(sec,n));",
    "  float z=fract(h*7.+uTravel*(.3+h*.6)*(1.+float(i)*.3)-.2/r);float streak=smoothstep(.0,.02,z)*smoothstep(.25,.0,z)*smoothstep(.02,.3,r);",
    "  c+=streak*mix(vec3(.3,.5,1.),vec3(1.,.3,.9),h)*(.6+uEnergy);}",
    " c+=vec3(.4,.5,1.)*.03/(r+.03)*(1.+uKick*2.);return c;}",
    // Wabengitter im Kaleidoskop
    "vec3 hexgrid(vec2 p){float a=atan(p.y,p.x),r=length(p);float seg=PI/3.;a=mod(a,seg)-seg*.5;a=abs(a);p=vec2(cos(a),sin(a))*r;",
    " p*=rot(uTravel*.15);p*=3.+uProg*4.-uKick*.6;p.y+=uTravel*.8;",
    " vec2 s=vec2(1.,1.732);vec2 a1=mod(p,s)-s*.5,b1=mod(p-s*.5,s)-s*.5;vec2 g=dot(a1,a1)<dot(b1,b1)?a1:b1;",
    " vec2 q=abs(g);float d=max(q.x*.866+q.y*.5,q.y);float edge=smoothstep(.06,.0,abs(d-.45));",
    " float cell=h21(floor(p*2.));vec3 col=hue(.55+cell*.25+uProg*.3)*edge*(1.2+uKick*2.);",
    " col+=hue(.9)*smoothstep(.45,.0,d)*.15*step(.85,cell)*(1.+uKick*3.);return col*smoothstep(.0,.25,r);}",
    // Tunnel aus Neonringen
    "vec3 tunnel(vec2 p,float kal){float a=atan(p.y,p.x),r=length(p);",
    " if(kal>0.){float seg=PI*2./kal;a=abs(mod(a+uTravel*.05,seg)-seg*.5);}",
    " r*=1.-uKick*.18;float z=.35/r+uTravel*1.4;float u=a/PI;",
    " float rings=smoothstep(.0,.1,abs(fract(z*2.)-.5)-.4);float grid=smoothstep(.0,.05,abs(fract(u*8.+z*.25)-.5)-.45);",
    " float chk=step(.5,fract(z))*step(.5,fract(u*4.))+step(.5,fract(z+.5))*step(.5,fract(u*4.+.5));",
    " vec3 ca=uHue<0.?vec3(1.,.1,.25):hue(uHue),cb=uHue<0.?vec3(.1,.9,1.):hue(uHue+.5);",
    " vec3 c=ca*rings*1.4+cb*grid*.9+mix(ca,cb,.5)*chk*.08;",
    " c*=smoothstep(.0,.35,r)*(1.+uKick*1.5);c+=ca*.02/(r+.02)*(1.+uKick*3.);return c;}",
    // Laserfächer
    "vec3 lasers(vec2 p){vec3 c=vec3(0);for(int i=0;i<12;i++){float fi=float(i);float an=fi/12.*PI*2.+uTravel*.35*(mod(fi,2.)*2.-1.);",
    " vec2 d=vec2(cos(an),sin(an));float l=abs(dot(p,vec2(-d.y,d.x)));float along=dot(p,d);",
    " c+=hue(uHue+fi*.08)*.004/(l+.004)*step(0.,along)*(.4+uKick*1.2);}return c;}",
    // Aurora
    "vec3 aurora(vec2 p){vec3 c=vec3(.02,.01,.04);for(int i=0;i<4;i++){float fi=float(i);float y=p.y-.3+fi*.12+.12*sin(p.x*2.+uTime*.5+fi)+.08*noise(vec2(p.x*3.+uTime*.3,fi));",
    " c+=mix(vec3(1.,.6,.2),vec3(1.,.3,.6),fi/3.)*.012/(abs(y)+.012)*(.5+.5*noise(vec2(p.x*4.,uTime+fi)));}",
    " for(int i=0;i<40;i++){float fi=float(i);vec2 sp=vec2(h21(vec2(fi,1.))*2.-1.,fract(h21(vec2(fi,2.))+uTime*.03*(.5+h21(vec2(fi,3.))))*1.6-.8);sp.x*=1.8;",
    "  c+=vec3(1.,.8,.4)*.0006/(dot(p-sp,p-sp)+.0002)*(.5+.5*sin(uTime*3.+fi));}return c;}",
    // Wirbel mit zusammenziehenden Ringen
    "vec3 vortex(vec2 p){float a=atan(p.y,p.x),r=length(p);float sp=a+1.2/r*(.5+uProg)+uTravel*.6;",
    " float arms=pow(.5+.5*sin(sp*6.),8.);vec3 c=hue(.75+uProg*.2)*arms*smoothstep(.0,.3,r)*.8;",
    " float ring=fract(r*3.-uTravel*1.5*(1.+uProg*2.));c+=vec3(1.)*smoothstep(.0,.04,abs(ring-.5)-.46)*(.3+uProg)*smoothstep(.0,.2,r);",
    " c+=vec3(.8,.7,1.)*.03/(r+.03)*(1.+uProg*4.);return c;}",
    "void main(){vec2 p=(gl_FragCoord.xy-.5*uRes)/uRes.y;vec3 c;",
    " if(uScene==0)c=warp(p);",
    " else if(uScene==1)c=hexgrid(p)+warp(p)*.25;",
    " else if(uScene==2)c=tunnel(p,0.);",
    " else if(uScene==3)c=aurora(p);",
    " else if(uScene==4)c=vortex(p);",
    " else if(uScene==5)c=tunnel(p*rot(uTravel*.12),8.)+lasers(p);",
    " else c=tunnel(p,0.)*(1.-uProg)+warp(p)*.3*(1.-uProg);",
    " o=vec4(c,1.);}"
  ].join("\n");

  var POST = COMMON + "\n" + [
    "uniform sampler2D uTex;uniform vec2 uRes,uShake;uniform float uTime,uCA,uGlitch,uFlash,uZoom,uFade;out vec4 o;",
    "void main(){vec2 uv=gl_FragCoord.xy/uRes;vec2 c=uv-.5;c/=uZoom;uv=c+.5+uShake;",
    " float band=floor(uv.y*24.);float g=h21(vec2(band,floor(uTime*14.)));if(g<uGlitch*.35)uv.x+=(h21(vec2(band,3.))-.5)*.18*uGlitch;",
    " vec2 dir=(uv-.5)*uCA;vec3 col=vec3(texture(uTex,uv+dir).r,texture(uTex,uv).g,texture(uTex,uv-dir).b);",
    " col+=texture(uTex,uv).rgb*.0;col=1.-exp(-col*1.3);",
    " col*=.92+.08*sin(gl_FragCoord.y*3.14159);col*=1.-.55*dot(c,c)*1.6;",
    " col=mix(col,vec3(1.),uFlash);col*=uFade;o=vec4(col,1.);}"
  ].join("\n");

  var ok = false, progScene, progPost, fbo, tex;
  function compile(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  function program(fs, names) {
    var p = gl.createProgram(); gl.attachShader(p, compile(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    var u = {}; names.forEach(function (n) { u[n] = gl.getUniformLocation(p, n); }); return { p: p, u: u };
  }
  function setup() {
    progScene = program(SCENE, ["uRes", "uTime", "uKick", "uProg", "uEnergy", "uBar", "uBeat", "uTravel", "uHue", "uScene"]);
    progPost = program(POST, ["uTex", "uRes", "uShake", "uTime", "uCA", "uGlitch", "uFlash", "uZoom", "uFade"]);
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

  var SCENES = { intro: 0, aufbau: 1, drop1: 2, "break": 3, aufbau2: 4, drop2: 5, outro: 6, ende: 6 };
  /** zurückgelegte Strecke (Integral der Geschwindigkeit) – damit Tempowechsel nicht springen */
  var SPEED = { intro: 0.4, aufbau: 0.8, drop1: 2.2, "break": 0.3, aufbau2: 1.0, drop2: 2.6, outro: 0.8, ende: 0.1 };
  var travelTable = (function () { var tb = [], tr = 0, dt = 1 / 30; for (var t = 0; t <= M.DURATION + 1; t += dt) { tb.push(tr); var a = M.at(t), sp = SPEED[a.section] * (a.section === "aufbau" || a.section === "aufbau2" ? 0.5 + a.progress * 1.5 : 1) * (a.section === "outro" ? 1 - a.progress * 0.8 : 1); tr += sp * dt * (1 + a.kick * 0.8); } return tb; })();
  function travel(t) { var i = clamp(t * 30, 0, travelTable.length - 1.001), f = i - Math.floor(i); return lerp(travelTable[Math.floor(i)], travelTable[Math.floor(i) + 1], f); }

  // Schlagwörter im Drop (je 4 Takte eins) und im Break
  var WORDS = { drop1: ["LAUTER!", "HÄRTER!", "SCHNELLER!", "OVERDRIVE"], drop2: ["NOCH MAL!", "HÄNDE HOCH!", "VOLLGAS!", "OVERDRIVE"] };

  function glitchText(str, x, y, size, t, amt, color) {
    octx.save(); octx.font = "900 " + size + "px " + FONT; octx.textAlign = "center"; octx.textBaseline = "middle";
    var w = octx.measureText(str).width + 40, h = size * 1.2;
    // Farbsäume
    octx.globalCompositeOperation = "lighter";
    [["#ff2050", -amt * 8, 0], ["#20e0ff", amt * 8, 0]].forEach(function (c) { octx.fillStyle = c[0]; octx.globalAlpha = 0.75; octx.fillText(str, x + c[1], y + c[2]); });
    octx.globalCompositeOperation = "source-over"; octx.globalAlpha = 1; octx.fillStyle = color || "#ffffff"; octx.fillText(str, x, y);
    // horizontal verschobene Streifen
    if (amt > 0.05) for (var i = 0; i < 5; i++) {
      var r = hash(i * 13 + Math.floor(t * 15)); if (r > amt) continue;
      var sy = y - h / 2 + hash(i * 7 + Math.floor(t * 15)) * h, sh = 4 + hash(i * 3) * 14, dx = (hash(i + Math.floor(t * 20)) - 0.5) * 60 * amt;
      octx.drawImage(out, x - w / 2, sy, w, sh, x - w / 2 + dx, sy, w, sh);
    }
    octx.restore();
  }
  function spectrum(a, t) {
    var n = 48, bw = W / n;
    for (var i = 0; i < n; i++) {
      var f = i / n, v = (0.25 + 0.75 * Math.pow(1 - f, 1.5) * a.kick) * (0.5 + 0.5 * hash(i * 3 + Math.floor(t * 12))) * a.energy;
      var h = v * H * 0.22; octx.fillStyle = "hsla(" + (330 + f * 200) % 360 + ",100%,60%,0.55)"; octx.fillRect(i * bw + 2, H - h, bw - 4, h);
    }
  }

  var current = { section: "intro", scene: 0, word: "", count: 0 };
  function renderAt(t) {
    t = clamp(t, 0, M.DURATION);
    var a = M.at(t), sec = a.section, scene = SCENES[sec];
    var drop = a.drop, flash = 0, shake = [0, 0], ca = 0.004 + a.kick * (drop ? 0.02 : 0.008), glitch = 0, zoom = 1 + a.kick * (drop ? 0.06 : 0.025), fade = 1;
    // Blitz nur zum Taktanfang im Drop (höchstens alle 1,6 s) und beim Einsetzen der Drops
    if (drop && a.beat === 0 && a.barInSection % 2 === 0) flash = 0.35 * Math.exp(-a.beatPhase * 6);
    if (drop && a.barInSection === 0 && a.beat === 0) flash = Math.max(flash, 0.85 * Math.exp(-a.beatPhase * 3));
    if (drop) { var s = a.kick * 0.012; shake = [(hash(Math.floor(t * 60)) - 0.5) * s, (hash(Math.floor(t * 60) + 9) - 0.5) * s]; glitch = a.kick > 0.5 ? 0.6 : (a.beat === 3 && a.inBar % 0.25 > 0.15 ? 0.4 : 0); }
    if (sec === "aufbau" || sec === "aufbau2") { glitch = a.progress > 0.85 ? 0.5 : 0; zoom += a.progress * 0.05; }
    if (sec === "intro") fade = clamp(t / 2.5, 0, 1);
    if (sec === "ende") fade = clamp(1 - (t - (M.T0 + M.BARS * M.BAR)) / 1.5, 0, 1);
    if (sec === "outro") fade = 1 - a.progress * 0.5;
    var hueV = sec === "drop2" ? (a.bar * 0.13) % 1 : -1;

    if (ok) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, GW, GH); gl.useProgram(progScene.p); var u = progScene.u;
      gl.uniform2f(u.uRes, GW, GH); gl.uniform1f(u.uTime, t); gl.uniform1f(u.uKick, a.kick); gl.uniform1f(u.uProg, a.progress); gl.uniform1f(u.uEnergy, a.energy);
      gl.uniform1f(u.uBar, a.bar); gl.uniform1f(u.uBeat, a.beat + a.beatPhase); gl.uniform1f(u.uTravel, travel(t)); gl.uniform1f(u.uHue, hueV); gl.uniform1i(u.uScene, scene);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, GW, GH); gl.useProgram(progPost.p); u = progPost.u;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(u.uTex, 0); gl.uniform2f(u.uRes, GW, GH); gl.uniform2f(u.uShake, shake[0], shake[1]);
      gl.uniform1f(u.uTime, t); gl.uniform1f(u.uCA, ca); gl.uniform1f(u.uGlitch, glitch); gl.uniform1f(u.uFlash, flash); gl.uniform1f(u.uZoom, zoom); gl.uniform1f(u.uFade, fade);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      octx.drawImage(glc, 0, 0, W, H);
    } else { octx.fillStyle = "#05030a"; octx.fillRect(0, 0, W, H); }

    // ---------- 2D-Ebene ----------
    var word = "";
    if (sec === "intro" && a.barInSection >= 4) {   // Logo baut sich auf
      var lk = clamp((a.barInSection - 4 + a.inBar) / 2, 0, 1);
      glitchText("OVERDRIVE", W / 2, H * 0.46, 120, t, 1 - lk * 0.85, "#ffffff");
      if (a.barInSection >= 6) { octx.save(); octx.globalAlpha = clamp((a.barInSection - 6 + a.inBar), 0, 1); octx.font = "700 30px " + FONT; octx.textAlign = "center"; octx.fillStyle = "#9fe8ff"; octx.fillText("150 BPM · HARDSTYLE", W / 2, H * 0.6); octx.restore(); }
    }
    if ((sec === "aufbau" || sec === "aufbau2") && a.barInSection >= 4 && a.barInSection < 7) { word = sec === "aufbau" ? "BEREIT?" : "NOCH EINMAL!"; glitchText(word, W / 2, H * 0.5, 84 + a.progress * 30, t, 0.3 + a.progress * 0.4); }
    if (a.count) { word = String(a.count); var ck = (t - M.T0) / M.BEAT % 1, sz = 260 * (1.3 - ease(ck) * 0.3); octx.save(); octx.globalAlpha = 1 - ck * 0.6; glitchText(word, W / 2, H * 0.5, sz, t, 0.4); octx.restore(); }
    if (drop) {
      var wi = Math.floor(a.barInSection / 4), wk = (a.barInSection % 4 + a.inBar);
      if (wk < 1.25) { word = WORDS[sec][wi]; var sc = wk < 0.15 ? lerp(2.2, 1, ease(wk / 0.15)) : 1; octx.save(); octx.globalAlpha = clamp((1.25 - wk) / 0.3, 0, 1); octx.translate(W / 2, H * 0.5); octx.scale(sc, sc); glitchText(word, 0, 0, 120, t, 0.2 + a.kick * 0.6); octx.restore(); }
      spectrum(a, t);
    }
    if (sec === "break") { var bk = a.barInSection; var line = bk < 4 ? "atmen …" : "… und jetzt?"; octx.save(); octx.globalAlpha = 0.85 * Math.sin(clamp((bk % 4 + a.inBar) / 4, 0, 1) * Math.PI); octx.font = "400 44px " + FONT; octx.textAlign = "center"; octx.fillStyle = "#ffe1b0"; octx.fillText(line, W / 2, H * 0.52); octx.restore(); word = line; }
    if (sec === "outro" || sec === "ende") { var ek = sec === "ende" ? 1 : a.progress; glitchText("OVERDRIVE", W / 2, H * 0.46, 120, t, 0.15 * (1 - ek)); octx.save(); octx.globalAlpha = ek; octx.font = "700 26px " + FONT; octx.textAlign = "center"; octx.fillStyle = "#9fe8ff"; octx.fillText("Danke fürs Mitfeiern!", W / 2, H * 0.6); octx.restore(); if (sec === "ende") { octx.fillStyle = "rgba(0,0,0," + (1 - fade) + ")"; octx.fillRect(0, 0, W, H); } }
    current = { section: sec, scene: scene, word: word, count: a.count, flash: flash, kick: a.kick };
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
  var PARTS = { intro: "INTRO", aufbau: "AUFBAU", drop1: "DROP 1", "break": "BREAK", aufbau2: "AUFBAU 2", drop2: "DROP 2", outro: "OUTRO", ende: "ENDE" };
  function showPart() { var part = document.getElementById("part"); if (part) part.textContent = (PARTS[current.section] || "") + " · 150 BPM"; }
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
  var still = M.sectionStart("drop1") + 0.05;
  if (document.fonts && document.fonts.load) document.fonts.load("900 40px " + FONT).then(function () { if (!running) renderAt(still); }).catch(function () {});
  renderAt(still);
  requestAnimationFrame(frame);

  window.overdrive = {
    renderAt: renderAt, get ok() { return ok; }, get state() { return current; }, get frames() { return frames; }, get running() { return running; },
    setTime: function (t) { withSound = false; if (M.playing) M.stop(); offset = clock - t; }, duration: function () { return M.DURATION; }
  };
})();
