/**
 * SYNÄSTHESIE – Musik, die man sieht (WebGL2, psychedelischer 60er-Look).
 * Musik: rauer, fröhlicher Hardstyle von Googles Musik-KI Lyria 3.5
 * (SynaesthesieMusik); Kicks und Melodietöne aus der Analyse steuern das Bild.
 *   Intro    – flüssige Farben wie Öl auf Wasser; jeder Melodieton wirft einen
 *              Farbtropfen, der Ringe zieht
 *   Aufbau   – ein schwebendes Gyroid-Gitter, das sich ständig verbiegt
 *   Drop 1   – schillernde 3D-Wesen aus der Superformel, neue Gestalt je Takt,
 *              bei jedem Kick quetschen sie sich zusammen
 *   Break    – Mandala als Endlos-Spirale (Droste-Effekt) mit Op-Art-Ringen
 *   Aufbau 2 – Turing-Muster (Flecken und Streifen) wachsen über das Bild
 *   Drop 2   – Fraktal-Kathedrale (Mandelbox) mit Regenbogen-Leuchten,
 *              Farbschatten und Kaleidoskop bei jedem Kick
 *   Outro    – alles schmilzt zurück in flüssige Farben, das Logo erscheint
 * Text gibt es nur als Logo. Weiße Blitze nur beim Einsetzen der Drops;
 * Farbwechsel sind fließend. Jedes Bild ist eine reine Funktion der Zeit.
 */
(function () {
  "use strict";

  var M = window.SynaesthesieMusik;
  var out = document.getElementById("demo");
  if (!out || !M) return;
  var octx = out.getContext("2d"), W = out.width, H = out.height;
  var GW = 960, GH = 540;
  if (/[?&]test=1/.test(location.search)) { GW = 320; GH = 180; }   // Tests: kleine Shader-Auflösung, gleiche Logik
  var glc = document.createElement("canvas"); glc.width = GW; glc.height = GH;
  var gl = glc.getContext("webgl2", { antialias: false, alpha: false, preserveDrawingBuffer: true });
  var FONT = '"Shrikhand", "Cooper Black", Georgia, serif';
  var ND = 12;   // Farbtropfen gleichzeitig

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
    "float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*noise(p);p=rot(.5)*p*2.02+1.7;a*=.5;}return v;}",
    // Regenbogen-Palette (Kosinus)
    "vec3 pal(float t){return .5+.5*cos(6.2832*(t+vec3(0.,.33,.67)));}",
    "vec3 pal2(float t){return .55+.45*cos(6.2832*(vec3(1.,1.,1.)*t+vec3(.0,.1,.2)+vec3(.8,.9,.3)*t*.3));}"
  ].join("\n");

  var SCENE = COMMON + "\n" + [
    "uniform vec2 uRes;uniform float uTime,uKick,uNote,uEnergy,uProg,uBeat,uHue,uMorph;uniform int uScene,uN;",
    "uniform vec4 uD[" + ND + "];uniform vec4 uSA,uSB;uniform vec3 uCam,uTa;out vec4 o;",
    // 0: flüssige Farben mit Tropfen
    "vec3 liquid(vec2 p){vec2 q=p;for(int i=0;i<" + ND + ";i++){if(i>=uN)break;vec2 d=q-uD[i].xy;float r=length(d),ag=uD[i].z;",
    "  q+=normalize(d+1e-4)*sin(r*38.-ag*14.)*exp(-ag*1.3)*exp(-r*2.5)*.05*uD[i].w;}",
    " float t=uTime*.12;vec2 w=vec2(fbm(q*1.6+t),fbm(q*1.6-t+5.2));vec2 w2=vec2(fbm(q*1.4+w*2.2+vec2(1.7,9.2)+t*.7),fbm(q*1.4+w*2.2+vec2(8.3,2.8)-t*.5));",
    " float f=fbm(q*1.2+w2*2.5);vec3 c=pal(f*1.6+w2.x*.6+uHue);c=mix(c,pal2(w.y+uHue*.7),.35);",
    " float film=sin((f+w2.y)*40.+uTime);c+=.12*film*pal(f*3.+.2);",   // schillernde Ölfilm-Linien
    " return c*(.55+.6*f)*(1.+uKick*.25);}",
    // 1: Gyroid
    "float gyr(vec3 p){p.xy=rot(p.z*.05+uTime*.1)*p.xy;float s=9.+1.2*sin(uTime*.4);vec3 q=p*s;",
    " float g=dot(sin(q),cos(q.zxy+vec3(sin(uTime*.5),0.,cos(uTime*.3))*.6));return (abs(g)-(.02+uKick*.03))/s*.55;}",
    "vec3 gyroid(vec2 p){vec3 ro=vec3(.11,.07,uTime*(.18+uProg*.6)),rd=normalize(vec3(p,1.1));rd.xy=rot(uTime*.07)*rd.xy;float t=.05;vec3 c=vec3(0);",
    " for(int i=0;i<70;i++){vec3 q=ro+rd*t;float d=gyr(q);float w=exp(-abs(d)*90.)*exp(-t*.6);",   // durchscheinendes Gitter: jede Wand leuchtet
    "  c+=pal(uHue+t*.35+q.z*.4)*w*.085*(1.+uKick*1.5);t+=max(abs(d)*.8,.012);if(t>5.)break;}",
    " return c+pal(uHue+.5)*.04;}",
    // 2: Superformel-Wesen
    "float sf(float a,vec4 s){float m=s.x*a*.25;return pow(pow(abs(cos(m)),s.z)+pow(abs(sin(m)),s.w),-1./s.y);}",
    "float shape(vec3 p,float sz){float r=length(p);if(r>sz*2.6)return r-sz*2.2;float th=atan(p.y,p.x),ph=asin(clamp(p.z/max(r,1e-4),-1.,1.));",
    " vec4 a=mix(uSA,uSB,uMorph);float R=sf(th,a)*sf(ph,vec4(max(a.x*.5,1.),a.y,a.z,a.w))*sz;return (r-R)*.45;}",
    "float creatures(vec3 p){float sq=1.-uKick*.22;vec3 q=p;q.y/=sq;q.xz*=1.+uKick*.1;q.xz=rot(uTime*.3)*q.xz;q.yz=rot(uTime*.2)*q.yz;float d=shape(q,.75)*min(sq,1.);",
    " for(int i=0;i<2;i++){float a=uTime*.5+float(i)*3.1416;vec3 c=vec3(cos(a)*2.6,sin(uTime*.7+float(i))*.6,sin(a)*1.4+.8);vec3 qq=p-c;qq.y/=sq;qq.xy=rot(uTime*(.6+float(i)*.3))*qq.xy;d=min(d,shape(qq,.38)*min(sq,1.));}return d;}",
    "vec3 superforms(vec2 p){float ang=atan(p.y,p.x),rr=length(p);",
    " vec3 bg=pal(rr*1.2-uTime*.25+uHue)*(.35+.25*sin(ang*12.+rr*18.-uTime*2.+sin(rr*6.-uTime)*2.));bg*=.6;",   // Op-Art-Hintergrund
    " vec3 ro=vec3(0.,0.,-6.),rd=normalize(vec3(p,1.25));float t=1.5,gl=0.;bool hit=false;",
    " for(int i=0;i<72;i++){float d=creatures(ro+rd*t);gl+=.01/(.05+abs(d));if(d<.002){hit=true;break;}t+=d;if(t>9.)break;}",
    " if(!hit)return bg+pal(uHue+.2)*gl*.04*(.5+uKick);vec3 q=ro+rd*t;float e=.004;",
    " vec3 n=normalize(vec3(creatures(q+vec3(e,0,0))-creatures(q-vec3(e,0,0)),creatures(q+vec3(0,e,0))-creatures(q-vec3(0,e,0)),creatures(q+vec3(0,0,e))-creatures(q-vec3(0,0,e))));",
    " float fr=pow(1.-max(dot(-rd,n),0.),1.5),dif=max(dot(n,normalize(vec3(.5,.7,-.6))),0.);",
    " vec3 c=pal(fr*1.2+dot(n,vec3(.2,.4,.1))+uHue+uNote*.3)*(.35+.65*dif)+pal(uHue+.5+fr)*fr*.7+vec3(1.)*pow(max(dot(reflect(rd,n),normalize(vec3(.5,.7,-.6))),0.),24.)*.8;",
    " return c;}",
    // 3: Droste-Spirale (Mandala, das sich endlos in sich hineinzoomt)
    "vec3 droste(vec2 p){float r=length(p),a=atan(p.y,p.x);float lr=log(max(r,1e-4));float P=log(2.6);",
    " vec2 z=vec2(lr,a);float k=P/(2.*PI);z=mat2(1.,k,-k,1.)*z;z.x-=uTime*.35;",   // Spirale
    " float u=mod(z.x,P)/P,v=z.y;float petals=cos(v*8.+u*6.2832*0.)*.5+.5;",
    " float mand=smoothstep(.2,.25,abs(fract(u*3.+petals*.25)-.5));float rings=.5+.5*sin(u*6.2832*6.+uTime*1.5);",
    " float op=smoothstep(-.2,.2,sin(v*16.+sin(u*12.5664)*2.)*sin(u*31.4159));",
    " vec3 c=pal(u+uHue)*(.4+.6*mand);c=mix(c,pal(u*2.+uHue+.5),op*.45);c*=.6+.4*rings;",
    " c+=pal(uHue+.1)*uNote*.25*(1.-mand);return c*smoothstep(.0,.03,r)+pal(uHue)*.3*(1.-smoothstep(.0,.03,r));}",
    // 4: Turing-Muster, die von der Mitte aus wachsen
    "vec3 turing(vec2 p){vec2 q=p*13.+vec2(fbm(p*2.+uTime*.1),fbm(p*2.-uTime*.1+4.))*2.5;float v=0.;",
    " for(int i=0;i<6;i++){float an=float(i)*PI/6.+sin(uTime*.05)*.2;v+=cos(dot(q,vec2(cos(an),sin(an)))*(1.6+uProg*.6)+fbm(q*.15+float(i))*4.);}",
    " v/=6.;float spots=smoothstep(.0,.04,v)*(1.-smoothstep(.3,.34,v)*.5);float grow=smoothstep(uProg*1.6+.15,uProg*1.6,length(p)+fbm(p*3.)*.3);",
    " vec3 base=pal(uHue+length(p)*.3)*.18;vec3 c=mix(base,pal(uHue+v*1.5+uBeat*.25)*(.5+.6*spots)+pal(uHue+.5)*smoothstep(.4,.5,v)*.5,grow);return c*(1.+uKick*.3);}",
    // 5: Mandelbox-Kathedrale
    "float mbox(vec3 p,out float trap){vec4 z=vec4(p,1.);vec3 c=p;float s=-2.2+sin(uTime*.08)*.25;trap=1e3;",
    " for(int i=0;i<10;i++){z.xyz=clamp(z.xyz,-1.,1.)*2.-z.xyz;float r2=dot(z.xyz,z.xyz);trap=min(trap,r2);float k=clamp(max(.25/r2,.25),0.,1.)*4.;z*=k;z=z*s+vec4(c,1.);}",
    " return (length(z.xyz)-2.)/abs(z.w);}",
    "vec3 cathedral(vec2 p){vec3 ro=uCam;vec3 ta=uTa;vec3 fw=normalize(ta-ro),rt=normalize(cross(fw,vec3(0,1,0))),up=cross(rt,fw);",
    " vec3 rd=normalize(fw*1.2+p.x*rt+p.y*up);float t=0.,gl=0.,tr;bool hit=false;",
    " for(int i=0;i<80;i++){float d=mbox(ro+rd*t,tr);gl+=.006/(.02+abs(d));if(d<.0015*t+.0005){hit=true;break;}t+=d*.9;if(t>9.)break;}",
    " vec3 c=pal(uHue+p.y*.3)*.06+pal(uHue+t*.1+.3)*gl*.015*(.5+uKick*1.2);",
    " if(hit){vec3 q=ro+rd*t;float e=.002*t,tt;vec3 n=normalize(vec3(mbox(q+vec3(e,0,0),tt)-mbox(q-vec3(e,0,0),tt),mbox(q+vec3(0,e,0),tt)-mbox(q-vec3(0,e,0),tt),mbox(q+vec3(0,0,e),tt)-mbox(q-vec3(0,0,e),tt)));",
    "  mbox(q,tr);float dif=max(dot(n,normalize(vec3(.4,.8,-.4))),0.)*.7+.3;c=pal(sqrt(tr)*2.2+uHue+uNote*.2)*dif*(1.05+uKick*.7)+pal(uHue+sqrt(tr))*pow(1.-max(dot(-rd,n),0.),3.)*.4;c=mix(c,pal(uHue+.6)*.1,1.-exp(-t*.05));}",
    " return c;}",
    "void main(){vec2 p=(gl_FragCoord.xy-.5*uRes)/uRes.y;vec3 c;",
    " if(uScene==0)c=liquid(p);else if(uScene==1)c=gyroid(p);else if(uScene==2)c=superforms(p);else if(uScene==3)c=droste(p);else if(uScene==4)c=turing(p);else c=cathedral(p);",
    " o=vec4(c,1.);}"
  ].join("\n");

  var POST = COMMON + "\n" + [
    "uniform sampler2D uTex;uniform vec2 uRes;uniform float uTime,uCA,uFlash,uZoom,uFade,uKal,uEcho,uWarp,uHue;out vec4 o;",
    "vec3 samp(vec2 uv){return texture(uTex,uv).rgb;}",
    "vec2 kal(vec2 c,float n){float a=atan(c.y,c.x),r=length(c),seg=2.*PI/n;a=abs(mod(a,seg)-seg*.5);return vec2(cos(a),sin(a))*r;}",
    "void main(){vec2 uv=gl_FragCoord.xy/uRes;vec2 c=(uv-.5)*vec2(uRes.x/uRes.y,1.);",
    // Atmen/Schmelzen
    " c+=uWarp*vec2(sin(c.y*6.+uTime*1.3),cos(c.x*5.-uTime*1.1))*.02;c/=uZoom;",
    " vec2 ck=mix(c,kal(c,6.),step(.01,uKal));",
    " vec2 u0=c/vec2(uRes.x/uRes.y,1.)+.5,u1=ck/vec2(uRes.x/uRes.y,1.)+.5;",
    " vec2 dir=(u0-.5)*uCA;vec3 col=vec3(samp(u0+dir).r,samp(u0).g,samp(u0-dir).b);",
    " col=mix(col,samp(u1),uKal);",
    // Farbschatten (Nachzieher): kleinere, gedrehte Kopien mit verschobenem Farbton
    " if(uEcho>0.){for(int i=1;i<4;i++){float fi=float(i);vec2 e=(rot(fi*.04)*(c*(1.+fi*.06)))/vec2(uRes.x/uRes.y,1.)+.5;vec3 s=samp(e);",
    "  col=max(col,s.gbr*(.45-fi*.12)*uEcho);}}",
    " col=1.-exp(-col*1.35);col*=1.-.4*dot(uv-.5,uv-.5)*1.8;",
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
    progScene = program(SCENE, ["uRes", "uTime", "uKick", "uNote", "uEnergy", "uProg", "uBeat", "uHue", "uMorph", "uScene", "uN", "uD", "uSA", "uSB", "uCam", "uTa"]);
    progPost = program(POST, ["uTex", "uRes", "uTime", "uCA", "uFlash", "uZoom", "uFade", "uKal", "uEcho", "uWarp", "uHue"]);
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

  var SCENES = { intro: 0, aufbau: 1, drop1: 2, "break": 3, aufbau2: 4, drop2: 5, outro: 0 };
  // Superformel-Gestalten [m, n1, n2, n3] – rund und verspielt, keine Stacheln
  var SHAPES = [[6, 1, 7, 8], [4, 12, 15, 15], [5, 2, 7, 7], [3, 4.5, 10, 10], [8, 1.5, 4, 4], [7, 3, 6, 6], [2, 1.2, 3, 3], [6, 4, 2, 2]];
  function shapeFor(bar) { return SHAPES[Math.floor(hash(bar * 3.7) * SHAPES.length)]; }

  /** Farbtropfen aus den Melodietönen (Intro und Outro) */
  function drops(t) {
    var D = [], ns = M.notes(Math.max(0, t - 3), t + 0.001);
    for (var i = ns.length - 1; i >= 0 && D.length < ND; i--) { var n = ns[i]; D.push([(hash(n[3]) - 0.5) * 1.5, (hash(n[3] + 4) - 0.5) * 0.85, t - n[0], n[2]]); }
    return D;
  }

  function logo(alpha, t, kick) {
    if (alpha <= 0) return;
    var str = "SYNÄSTHESIE", size = 104;
    octx.save(); octx.globalAlpha = clamp(alpha, 0, 1); octx.font = size + "px " + FONT; octx.textBaseline = "middle";
    var widths = str.split("").map(function (ch) { return octx.measureText(ch).width; }), total = widths.reduce(function (a, b) { return a + b; }, 0), x = W / 2 - total / 2;
    for (var i = 0; i < str.length; i++) {
      var y = H * 0.46 + Math.sin(t * 2.2 + i * 0.7) * 14 * (1 + kick), hue = (t * 40 + i * 32) % 360;
      octx.save(); octx.translate(x + widths[i] / 2, y); octx.rotate(Math.sin(t * 1.7 + i) * 0.08); octx.scale(1 + kick * 0.08, 1 - kick * 0.06);
      octx.fillStyle = "rgba(0,0,0,0.45)"; octx.fillText(str[i], -widths[i] / 2 + 6, 6);
      octx.fillStyle = "hsl(" + hue + ",95%,62%)"; octx.fillText(str[i], -widths[i] / 2, 0);
      octx.lineWidth = 3; octx.strokeStyle = "hsl(" + ((hue + 180) % 360) + ",90%,30%)"; octx.strokeText(str[i], -widths[i] / 2, 0);
      octx.restore(); x += widths[i];
    }
    octx.restore();
  }

  /** Kamera in der Fraktal-Kathedrale */
  function camBox(t) { var T = t - M.sectionStart("drop2"), a = Math.sin(T * 0.08) * 0.28, d = 2.4 - 0.3 * ease(T / 40), y = Math.sin(T * 0.11) * 0.14; return [[Math.sin(a) * d, y, -Math.cos(a) * d], [0, 0, 0]]; }
  var current = { section: "intro", scene: 0, word: "", flash: 0, kick: 0, shape: 0, drops: 0 };
  var dry = false;   // nur Zustand berechnen, nichts zeichnen (für schnelle Tests)
  function renderAt(t) {
    t = clamp(t, 0, M.DURATION);
    var a = M.at(t), sec = a.section, scene = SCENES[sec], p = a.progress, T = t - M.sectionStart(sec);
    var note = a.note ? a.note.v * Math.exp(-a.note.since * 5) : 0;
    // Farbton läuft stetig, springt bei jedem Melodieton ein Stück weiter (geglättet)
    var hue = t * 0.03 + (a.note ? a.note.i * 0.035 - Math.exp(-a.note.since * 8) * 0.035 : 0);
    if (sec === "aufbau" || sec === "aufbau2") hue += p * p * 0.6;
    var D = scene === 0 ? drops(t) : [];
    var sA = shapeFor(a.bar), sB = shapeFor(a.bar + 1), morph = ease((a.inBar - 0.6) / 0.4);   // neue Gestalt am Taktende
    var drop = a.drop, flash = 0, fade = 1, zoom = 1 + a.kick * (drop ? 0.05 : 0.015), ca = 0.002 + a.kick * (drop ? 0.012 : 0.004);
    var kal = sec === "drop2" ? clamp(a.kick * 1.4, 0, 1) * 0.85 : 0, echo = sec === "drop2" ? 0.55 : sec === "drop1" ? 0.35 : 0, warp = sec === "intro" || sec === "outro" ? 1 : sec === "break" ? 0.6 : 0.3 + a.kick * 0.6;
    if (drop && T < 1) flash = 0.75 * Math.exp(-T * 3.5);
    if (sec === "intro") fade = ease(t / 2.5);
    fade = Math.min(fade, clamp((M.DURATION - t) / 2, 0, 1));

    if (ok && !dry) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, GW, GH); gl.useProgram(progScene.p); var u = progScene.u;
      gl.uniform2f(u.uRes, GW, GH); gl.uniform1f(u.uTime, t); gl.uniform1f(u.uKick, a.kick); gl.uniform1f(u.uNote, note); gl.uniform1f(u.uEnergy, a.energy);
      gl.uniform1f(u.uProg, p); gl.uniform1f(u.uBeat, a.beat + a.beatPhase); gl.uniform1f(u.uHue, hue); gl.uniform1f(u.uMorph, morph); gl.uniform1i(u.uScene, scene);
      var DF = new Float32Array(ND * 4); D.forEach(function (d, i) { DF.set(d, i * 4); }); gl.uniform4fv(u.uD, DF); gl.uniform1i(u.uN, D.length);
      gl.uniform4fv(u.uSA, sA); gl.uniform4fv(u.uSB, sB); var cm = camBox(t); gl.uniform3fv(u.uCam, cm[0]); gl.uniform3fv(u.uTa, cm[1]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, GW, GH); gl.useProgram(progPost.p); u = progPost.u;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(u.uTex, 0); gl.uniform2f(u.uRes, GW, GH);
      gl.uniform1f(u.uTime, t); gl.uniform1f(u.uCA, ca); gl.uniform1f(u.uFlash, flash); gl.uniform1f(u.uZoom, zoom); gl.uniform1f(u.uFade, fade);
      gl.uniform1f(u.uKal, kal); gl.uniform1f(u.uEcho, echo); gl.uniform1f(u.uWarp, warp); gl.uniform1f(u.uHue, hue);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      octx.drawImage(glc, 0, 0, W, H);
    } else if (!dry) { octx.fillStyle = "#0a0410"; octx.fillRect(0, 0, W, H); }

    var word = "", la = 0;
    if (sec === "intro") la = clamp((t - 4) / 2, 0, 1) * clamp((M.sectionStart("aufbau") - 0.5 - t) / 1.5, 0, 1);
    if (sec === "outro") la = ease(T / 1.5) * fade;
    if (la > 0) { logo(la, t, a.kick); word = "SYNÄSTHESIE"; }
    current = { section: sec, scene: scene, word: word, flash: flash, kick: a.kick, shape: SHAPES.indexOf(sA), drops: D.length, kal: kal };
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
  var PARTS = { intro: "Flüssige Farben", aufbau: "Gyroid", drop1: "Superformen", "break": "Endlos-Spirale", aufbau2: "Wachsende Muster", drop2: "Fraktal-Kathedrale", outro: "Ausklang" };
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
  var still = M.sectionStart("drop1") + 6;
  if (document.fonts && document.fonts.load) document.fonts.load("104px " + FONT).then(function () { if (!running) renderAt(still); }).catch(function () {});
  renderAt(still);
  requestAnimationFrame(frame);

  window.synaesthesie = {
    renderAt: renderAt, get dry() { return dry; }, set dry(v) { dry = !!v; }, get ok() { return ok; }, get state() { return current; }, get frames() { return frames; }, get running() { return running; },
    setTime: function (t) { withSound = false; if (M.playing) M.stop(); offset = clock - t; }, duration: function () { return M.DURATION; }
  };
})();
