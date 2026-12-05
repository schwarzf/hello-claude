/**
 * LICHTJAHRE – eine Reise von der Nacht in den Sonnenaufgang (WebGL2).
 * Musik: emotionaler Hardstyle von Googles Musik-KI Lyria 3.5 (LichtjahreMusik);
 * Kicks und Melodietöne aus der Analyse des Tracks steuern das Bild.
 * Keine Tunnel: jede Szene ist eine echte 3D-Landschaft im Fragment-Shader.
 *   Intro    – Nacht am Meer: spiegelndes Wasser, Sterne, ein Licht am Horizont;
 *              zu jedem Melodieton steigt eine Laterne aus dem Wasser
 *   Aufbau   – die Kamera steigt mit hunderten Laternen in die Wolken
 *   Drop 1   – über den Wolken im Abendrot: Kristallberge leuchten bei jedem Kick,
 *              Lichtsäulen aus dem Himmel
 *   Break    – Bergsee mit Polarlicht, das zur Melodie tanzt, und Glühwürmchen
 *   Aufbau 2 – das Polarlicht verblasst, die Sonne geht hinter den Bergen auf
 *   Drop 2   – goldener Himmel, eine Kristallblüte (3D-Fraktal) pulsiert im Takt,
 *              davor fliegt ein Feuervogel aus Partikeln
 *   Outro    – der Vogel zerfällt in Funken, Sonnenuntergang, die Sterne kommen
 * Text gibt es nur als Logo am Anfang und am Ende. Weiße Blitze nur beim
 * Einsetzen der Drops und höchstens alle zwei Takte (unter drei pro Sekunde).
 * Jedes Bild ist eine reine Funktion der Zeit (renderAt).
 */
(function () {
  "use strict";

  var M = window.LichtjahreMusik;
  var out = document.getElementById("demo");
  if (!out || !M) return;
  var octx = out.getContext("2d"), W = out.width, H = out.height;
  var GW = 960, GH = 540;   // Shader-Auflösung (wird hochskaliert)
  var glc = document.createElement("canvas"); glc.width = GW; glc.height = GH;
  var gl = glc.getContext("webgl2", { antialias: false, alpha: false, preserveDrawingBuffer: true });
  var FONT = '"Raleway", "Helvetica Neue", Arial, sans-serif';
  var NL = 32;   // Lichter (Laternen, Glühwürmchen) als Uniform-Feld

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function ease(k) { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }
  function hash(n) { var h = Math.sin(n * 127.1 + 31.7) * 43758.5453; return h - Math.floor(h); }
  function mix3(a, b, k) { return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]; }
  function norm(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  /** Farbe einer Tonklasse: warmes Gold bis Rosa */
  function noteColor(pc) { var k = (pc * 7 % 12) / 12; return [1, lerp(0.55, 0.85, k), lerp(0.25, 0.6, 1 - k)]; }

  var VERT = "#version 300 es\nvoid main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}";
  var COMMON = [
    "#version 300 es", "precision highp float;", "const float PI=3.14159265;",
    "mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}",
    "float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}",
    "float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}",
    "float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p=rot(.6)*p*2.03+3.1;a*=.5;}return v;}"
  ].join("\n");

  var SCENE = COMMON + "\n" + [
    "uniform vec2 uRes;uniform float uTime,uKick,uNote,uEnergy,uP1,uP2,uStars;uniform int uScene,uN;",
    "uniform vec3 uRo,uFw,uSun,uTop,uHor,uSunC,uGlow;uniform vec4 uL[" + NL + "];uniform vec3 uLC[" + NL + "];",
    "out vec4 o;",
    // Sterne und Himmel
    "vec3 stars(vec3 rd){vec2 g=vec2(atan(rd.x,rd.z)*90.,rd.y*90.);vec2 i=floor(g),f=fract(g)-.5;float h=h21(i);",
    " float s=step(.92,h)*smoothstep(.12,.0,length(f-(vec2(h21(i+3.),h21(i+7.))-.5)*.6));return vec3(.8,.85,1.)*s*(.5+.5*sin(uTime*2.+h*40.))*smoothstep(-.02,.15,rd.y);}",
    "vec3 sky(vec3 rd){float y=max(rd.y,0.);vec3 c=mix(uHor,uTop,pow(y,.55));float sd=max(dot(rd,uSun),0.);",
    " c+=uSunC*(pow(sd,600.)*6.+pow(sd,40.)*.5+pow(sd,6.)*.25);c+=stars(rd)*uStars;return c;}",
    // Leuchtpunkte entlang eines Strahls
    "vec3 lights(vec3 ro,vec3 rd,float sc){vec3 c=vec3(0);for(int i=0;i<" + NL + ";i++){if(i>=uN)break;vec3 d=uL[i].xyz-ro;float z=dot(d,rd);if(z<.1)continue;",
    " float a=length(d-rd*z)/z;float w=uL[i].w;c+=uLC[i]*w*(exp(-a*a*sc)*1.6+.0025/(a+.0025)*.35);}return c;}",
    // ein Feld aus hunderten kleinen Laternen (prozedural), steigt nach oben
    "vec3 lanternField(vec3 rd,float dens){if(dens<=0.)return vec3(0);vec3 c=vec3(0);for(int l=0;l<2;l++){float sc=40.+float(l)*35.;",
    " vec2 g=vec2(atan(rd.x,rd.z)*sc,rd.y*sc-uTime*(.6+float(l)*.5)*(1.+uP1*4.));vec2 i=floor(g),f=fract(g)-.5;float h=h21(i+float(l)*17.);",
    " if(h>1.-dens*.3){vec2 q=f-(vec2(h21(i+5.),h21(i+9.))-.5)*.5;c+=vec3(1.,.62,.3)*max(.008/(dot(q,q)+.008)-.12,0.)*.8*(.6+.4*sin(uTime*3.+h*50.));}}",
    " return max(c,0.);}",
    // Szene 0: Meer bei Nacht
    "float waves(vec2 p){return fbm(p*.35+vec2(uTime*.12,uTime*.05))*.6+noise(p*1.7-uTime*.4)*.15;}",
    "vec3 sea(vec3 ro,vec3 rd){vec3 c;float dens=uP2;",
    " if(rd.y>0.){c=sky(rd);c+=uGlow*(.0006/(pow(length(rd.xy-vec2(0.,.012)),2.)+.0006))*(.5+uKick*.6+uEnergy*.4)*step(0.,rd.z);c+=lanternField(rd,dens);",
    "  float ct=(46.-ro.y)/rd.y;if(ct>0.){vec2 cp=(ro+rd*ct).xz;float cl=smoothstep(.45,.8,fbm(cp*.02+uTime*.01));c=mix(c,mix(uHor*1.4,vec3(.9,.8,.85),.3),cl*smoothstep(.0,.08,rd.y)*clamp(uP1*1.6,0.,1.));}}",
    " else{float t=-ro.y/rd.y;vec3 p=ro+rd*t;float e=.15,h0=waves(p.xz);vec3 n=normalize(vec3(-(waves(p.xz+vec2(e,0))-h0)/e,4.,-(waves(p.xz+vec2(0,e))-h0)/e));",
    "  vec3 r=reflect(rd,n);r.y=abs(r.y);float fr=.04+.96*pow(1.-max(dot(-rd,n),0.),5.);",
    "  vec3 rc=sky(r)+uGlow*(.0006/(pow(length(r.xy-vec2(0.,.012)),2.)+.0006))*(.5+uKick*.6)*step(0.,r.z)+lights(p,r,9000.)*.8+lanternField(r,dens)*.5;",
    "  c=mix(vec3(.004,.01,.02),rc,clamp(fr*1.4+.15,0.,1.));c=mix(c,uHor,1.-exp(-t*.004));}",
    " c+=lights(ro,rd,30000.);",
    " c=mix(c,vec3(1.,.86,.78),smoothstep(.96,1.,uP1)*.85);return c;}",   // Wolkendecke kurz vor dem Drop
    // Szene 1/3: Wolkenmeer mit Kristallen oder Kristallblüte
    "float cloudH(vec2 p){return fbm(p*.03+vec2(uTime*.01,0.))*6.;}",
    "float crystal(vec3 p){vec2 id=floor(p.xz/34.);vec2 q=mod(p.xz,34.)-17.;float h=h21(id);if(h<.35)return 9.;",
    " vec2 off=(vec2(h21(id+1.),h21(id+2.))-.5)*14.;q-=off;q=rot(h*6.)*q;float hh=8.+h*22.;",
    " vec3 r=vec3(q.x,p.y+hh*.3,q.y);float d=(abs(r.x)*1.3+abs(r.z)*.9+abs(r.y-hh*.45)*(4./hh)*hh*.12)*.577-hh*.12;",   // gestreckter Doppelkegel
    " d=max(d,-r.y);return d;}",
    // Kristallblüte: zwei Ringe aus Kristall-Blütenblättern um einen leuchtenden Kern
    "float octa(vec3 q,vec3 r){return (dot(abs(q)/r,vec3(1))-1.)*min(min(r.x,r.y),r.z)*.577;}",
    "float ring(vec3 p,float n,float len,float tilt,float w){float a=atan(p.z,p.x),r=length(p.xz),seg=2.*PI/n;a=mod(a+seg*.5,seg)-seg*.5;",
    " vec3 q=vec3(cos(a)*r,p.y,sin(a)*r);q.xy=rot(-tilt)*q.xy;return octa(q-vec3(len*.5,0.,0.),vec3(len*.5,w*.35,w));}",
    "float bloomSD(vec3 p){p.xz=rot(uTime*.1)*p.xz;float op=uP2*(.85+uKick*.15);",
    " float d=ring(p,8.,1.,mix(1.45,.42,op),.18);vec3 p2=p;p2.xz=rot(PI/8.)*p2.xz;d=min(d,ring(p2-vec3(0.,.05,0.),8.,.72,mix(1.5,.9,op),.15));",
    " vec3 p3=p;p3.xz=rot(-uTime*.2)*p3.xz;d=min(d,ring(p3-vec3(0.,.12,0.),5.,.42,mix(1.5,1.25,op),.12));return min(d,octa(p-vec3(0.,.15,0.),vec3(.16,.3,.16)));}",
    "vec3 clouds(vec3 ro,vec3 rd,int mode){vec3 c=sky(rd);",
    // Lichtsäulen aus dem Himmel (Drop 1)
    " if(mode==1){for(int k=0;k<6;k++){float fk=float(k);vec3 bp=vec3((fk-2.5)*55.+sin(uTime*.2+fk)*10.,0.,ro.z+120.+fk*12.);vec3 ld=normalize(vec3(sin(fk*1.7)*.25,1.,0.));",
    "  vec3 nn=normalize(cross(rd,ld));float d=abs(dot(bp-ro,nn));float z=dot(bp-ro,rd);if(z>0.&&rd.y>-.05)c+=mix(uSunC,vec3(.6,.8,1.),.5)*.9/(d*.7+1.)*(.15+uKick*.9)*uP2*smoothstep(-.05,.1,rd.y);}}",
    " float tb=-1.;if(rd.y<0.){tb=(cloudH(ro.xz)*.0-ro.y)/rd.y;}",
    " if(rd.y<0.){vec3 p=ro+rd*tb;float hgt=cloudH(p.xz);float sh=fbm(p.xz*.05+uTime*.02);float lit=clamp(smoothstep(.25,.75,sh)*.8+hgt*.04+.1,0.,1.);",
    "  vec3 cc=mix(uTop*.5+uHor*.15,uSunC*1.1+uHor*.3,lit);cc+=uSunC*pow(max(dot(reflect(rd,vec3(0,1,0)),uSun),0.),12.)*.35;",
    "  c=mix(cc,uHor,1.-exp(-tb*.0025));}",
    // Kristalle (Drop 1)
    " if(mode==1&&uP2>0.){float t=.5;float tmax=rd.y<0.?tb:260.;if(rd.y>.25)tmax=0.;float glow=0.;",
    "  for(int i=0;i<56;i++){if(t>tmax)break;vec3 p=ro+rd*t;float d=crystal(p);glow+=exp(-d*.6)*.015;if(d<.02){",
    "   float e=.05;vec3 n=normalize(vec3(crystal(p+vec3(e,0,0))-d,crystal(p+vec3(0,e,0))-d,crystal(p+vec3(0,0,e))-d));",
    "   float fr=pow(1.-max(dot(-rd,n),0.),2.);float hy=clamp(p.y/22.,0.,1.);vec3 cc=sky(reflect(rd,n))*(.25+.7*fr)+mix(vec3(.25,.32,.8),vec3(.6,.45,.9),hy)*(.15+uKick*.7+uNote*.3)+uSunC*pow(max(dot(n,uSun),0.),4.)*.5;",
    "   cc*=uP2;c=mix(c,cc,uP2);break;}t+=max(d*.8,.05);}",
    "  c+=vec3(.45,.6,1.)*glow*(.3+uKick*1.2)*uP2;}",
    // Kristallblüte (Drop 2)
    " if(mode==3){vec3 C=vec3(0.,3.,ro.z+230.);float sc=62.;vec3 oc=ro-C;float b=dot(oc,rd),cc2=dot(oc,oc)-sc*sc*1.2;float hd=b*b-cc2;",
    "  if(hd>0.){float t=max(-b-sqrt(hd),0.);float glow=0.;",
    "   for(int i=0;i<64;i++){vec3 q=(ro+rd*t-C)/sc;float d=bloomSD(q)*sc;glow+=exp(-max(d,0.)*.5)*.02;if(d<.02){",
    "    float e=.004;vec3 n=normalize(vec3(bloomSD(q+vec3(e,0,0))-bloomSD(q-vec3(e,0,0)),bloomSD(q+vec3(0,e,0))-bloomSD(q-vec3(0,e,0)),bloomSD(q+vec3(0,0,e))-bloomSD(q-vec3(0,0,e))));",
    "    float fr=pow(1.-max(dot(-rd,n),0.),2.),hy=clamp(length(q.xz),0.,1.);vec3 col=sky(reflect(rd,n))*(.3+.8*fr)+mix(vec3(1.,.8,.45),vec3(1.,.3,.5),hy)*(.55+uKick*.8+uNote*.4)+vec3(1.,.7,.5)*fr*.6;",
    "    c=mix(c,col,uP2);break;}t+=d*.8;if(t>-b+sqrt(hd))break;}",
    "   c+=vec3(1.,.55,.35)*glow*(.25+uKick*.8)*uP2;}}",
    " return c;}",
    // Szene 2: Bergsee mit Polarlicht, Sonnenaufgang
    "float ridge(float a,float s){return (fbm(vec2(a*s,s*3.))-.35)*.22+abs(sin(a*s*.7))*.02;}",
    "vec3 lakeSky(vec3 rd,vec3 ro){vec3 c=sky(rd);float aur=(1.-uP1)*(.6+uNote*.8+uEnergy*.3);",
    " if(rd.y>0.&&aur>0.){for(int i=0;i<6;i++){float fi=float(i);float h=7.+fi*1.4;vec2 pa=rd.xz/max(rd.y,.04)*h*.12;",
    "  pa.x+=sin(pa.y*.4+uTime*.15)*1.2;float n=noise(vec2(pa.x*.9+uTime*.08,pa.y*.25+fi*3.));float band=pow(1.-abs(n*2.-1.),10.);",
    "  c+=mix(vec3(.1,1.,.55),vec3(.6,.25,1.),fi/5.)*band*.16*(1.-fi/7.)*aur*smoothstep(.0,.15,rd.y)*smoothstep(.9,.3,rd.y);}}",
    " float a=atan(rd.x,rd.z);float m1=ridge(a,2.)+.04,m2=ridge(a+3.,4.)*.7+.015;",
    " if(rd.y<m1){float snow=smoothstep(m1-.012,m1-.002,rd.y)*.25;vec3 mc=mix(uHor*.55,uTop*.6,.5)+uSunC*.12+snow*vec3(.3,.35,.5);c=mix(c,mc,.92);}",
    " if(rd.y<m2){c=mix(c,uTop*.12+vec3(.01,.012,.02),.95);}",
    " return c;}",
    "vec3 lake(vec3 ro,vec3 rd){vec3 c;if(rd.y>=0.){c=lakeSky(rd,ro);}",
    " else{float t=-ro.y/rd.y;vec3 p=ro+rd*t;vec2 w=vec2(noise(p.xz*1.5+uTime*.3),noise(p.xz*1.5-uTime*.25))-.5;vec3 r=reflect(rd,normalize(vec3(w.x*.06,1.,w.y*.06)));",
    "  c=lakeSky(r,ro)*.75+lights(p,r,6000.)*.6;c=mix(c,uHor*.5,1.-exp(-t*.01));}",
    " c+=lights(ro,rd,25000.);",
    // Sonnenstrahlen beim Aufgang
    " float sd=dot(rd,uSun);if(uP1>0.&&sd>0.){vec3 sp=normalize(rd-uSun*sd);float ang=atan(dot(sp,cross(uSun,vec3(0,1,0))),sp.y);float ray=pow(noise(vec2(ang*9.,uTime*.3)),3.);",
    "  c+=uSunC*ray*pow(sd,8.)*uP1*(.6+uKick*.8);}",
    " return c;}",
    "void main(){vec2 uv=(gl_FragCoord.xy-.5*uRes)/uRes.y;vec3 fw=normalize(uFw),rt=normalize(cross(fw,vec3(0,1,0))),up=cross(rt,fw);",
    " vec3 rd=normalize(fw*1.35+uv.x*rt+uv.y*up);vec3 c;",
    " if(uScene==0)c=sea(uRo,rd);else if(uScene==2)c=lake(uRo,rd);else c=clouds(uRo,rd,uScene);",
    " o=vec4(c,1.);}"
  ].join("\n");

  var POST = COMMON + "\n" + [
    "uniform sampler2D uTex;uniform vec2 uRes;uniform float uTime,uCA,uFlash,uZoom,uFade;out vec4 o;",
    "void main(){vec2 uv=gl_FragCoord.xy/uRes;vec2 c=uv-.5;uv=c/uZoom+.5;",
    " vec2 dir=(uv-.5)*uCA;vec3 col=vec3(texture(uTex,uv+dir).r,texture(uTex,uv).g,texture(uTex,uv-dir).b);",
    // weiches Leuchten: vier Nachbarn mit Abstand
    " vec3 bl=vec3(0);for(int i=0;i<8;i++){float a=float(i)*.785;bl+=max(texture(uTex,uv+vec2(cos(a),sin(a))*.012).rgb-.6,0.);}col+=bl*.12;",
    " col=1.-exp(-col*1.25);col=pow(col,vec3(.95));",
    " col*=1.-.45*dot(c,c)*1.5;col+=(h21(gl_FragCoord.xy+fract(uTime)*100.)-.5)*.025;",
    " col=mix(col,vec3(1.,.97,.92),uFlash);col*=uFade;o=vec4(col,1.);}"
  ].join("\n");

  var ok = false, progScene, progPost, fbo, tex;
  var SU = ["uRes", "uTime", "uKick", "uNote", "uEnergy", "uP1", "uP2", "uStars", "uScene", "uN", "uRo", "uFw", "uSun", "uTop", "uHor", "uSunC", "uGlow", "uL", "uLC"];
  function compile(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  function program(fs, names) {
    var p = gl.createProgram(); gl.attachShader(p, compile(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    var u = {}; names.forEach(function (n) { u[n] = gl.getUniformLocation(p, n); }); return { p: p, u: u };
  }
  function setup() {
    progScene = program(SCENE, SU);
    progPost = program(POST, ["uTex", "uRes", "uTime", "uCA", "uFlash", "uZoom", "uFade"]);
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

  // ---------- Szenen: Kamera, Farben, Lichter ----------
  var SCENES = { intro: 0, aufbau: 0, drop1: 1, "break": 2, aufbau2: 2, drop2: 3, outro: 1 };
  var NIGHT = { top: [0.005, 0.01, 0.035], hor: [0.03, 0.04, 0.09], sunC: [0, 0, 0], sun: [0, -0.3, 1] };
  var DUSK = { top: [0.08, 0.06, 0.2], hor: [1.0, 0.42, 0.25], sunC: [1.0, 0.5, 0.25], sun: norm([0.3, 0.06, 1]) };
  var GOLD = { top: [0.1, 0.08, 0.32], hor: [1.0, 0.48, 0.22], sunC: [1.0, 0.72, 0.38], sun: norm([0.62, 0.2, 1]) };
  var LAKE = { top: [0.008, 0.015, 0.05], hor: [0.04, 0.07, 0.14], sunC: [0, 0, 0], sun: norm([0, -0.25, 1]) };
  var DAWN = { top: [0.12, 0.16, 0.42], hor: [1.0, 0.55, 0.35], sunC: [1.0, 0.65, 0.35], sun: norm([0, 0.035, 1]) };
  function pal(a, b, k) { return { top: mix3(a.top, b.top, k), hor: mix3(a.hor, b.hor, k), sunC: mix3(a.sunC, b.sunC, k), sun: norm(mix3(a.sun, b.sun, k)) }; }

  /** Laternen (Meer) und Glühwürmchen (See): aus den Melodietönen, reine Funktion der Zeit */
  function lightsAt(t, sec, ro) {
    var L = [], C = [];
    if (sec === "intro" || sec === "aufbau") {
      var life = sec === "intro" ? 14 : 7, ns = M.notes(Math.max(0, t - life), t + 0.001);
      for (var i = ns.length - 1; i >= 0 && L.length < NL; i--) {
        var n = ns[i], age = t - n[0], id = n[3], bt = M.at(n[0]);
        var rise = sec === "intro" ? 0.55 : 1.5 + bt.progress * 6;
        var x = (hash(id) - 0.5) * 36, z = (sec === "intro" ? 0.6 * n[0] : camAt(n[0]).ro[2]) + 12 + hash(id + 7) * 34;
        var y0 = sec === "intro" ? 0.05 : camAt(n[0]).ro[1] - 3 - hash(id + 3) * 5;
        var w = n[2] * (age < 0.25 ? 1 + 2.5 * (1 - age / 0.25) : 1) * clamp(1 - (age - life + 2) / 2, 0, 1) * 0.9;
        L.push([x + Math.sin(age * 0.7 + id) * 0.6, y0 + age * rise, z, w]); C.push(noteColor(n[1]));
      }
    } else if (sec === "break" || sec === "aufbau2") {
      var ns2 = M.notes(Math.max(0, t - 3), t + 0.001);
      for (var j = ns2.length - 1; j >= 0 && L.length < NL; j--) {
        var m = ns2[j], ag = t - m[0], k = m[3];
        var fl = (0.6 + 0.4 * Math.sin(ag * 9 + k)) * clamp(1 - ag / 3, 0, 1) * (ag < 0.2 ? 1 + 2 * (1 - ag / 0.2) : 1) * m[2];
        L.push([ro[0] + (hash(k) - 0.5) * 14 + Math.sin(ag * 1.3 + k) * 0.8, 0.4 + hash(k + 2) * 2.2 + Math.sin(ag * 2 + k) * 0.3, ro[2] + 5 + hash(k + 5) * 16, fl * 0.5]);
        C.push([0.75, 1, 0.45]);
      }
    }
    return { L: L, C: C };
  }

  /** Kamera je Abschnitt (Position, Blickrichtung) */
  function camAt(t) {
    var a = M.at(t), s = a.section, p = a.progress, T = t - M.sectionStart(s);
    if (s === "intro") return { ro: [0, 1.4, 0.6 * t], fw: [Math.sin(t * 0.05) * 0.1, 0.03, 1] };
    if (s === "aufbau") { var y = 1.4 + Math.pow(p, 1.7) * 38; return { ro: [Math.sin(T * 0.1) * 3, y, 0.6 * t], fw: [Math.sin(T * 0.08) * 0.2, 0.03 + Math.sin(p * Math.PI) * 0.3 + ease((p - 0.8) / 0.2) * 0.25, 1] }; }
    if (s === "drop1") return { ro: [Math.sin(T * 0.12) * 14, 9 + Math.sin(T * 0.4) * 1.2, T * 7], fw: [Math.sin(T * 0.09) * 0.35, -0.07 + Math.sin(T * 0.21) * 0.03, 1] };
    if (s === "break" || s === "aufbau2") { var T2 = t - M.sectionStart("break"); return { ro: [Math.sin(T2 * 0.03) * 2, 1.3 + T2 * 0.006, T2 * 0.25], fw: [Math.sin(T2 * 0.04) * 0.15, s === "break" ? 0.17 : lerp(0.17, 0.06, ease(p)), 1] }; }
    if (s === "drop2") return { ro: [Math.sin(T * 0.1) * 8, 13 + Math.sin(T * 0.35) * 1.5, T * 1.2], fw: [Math.sin(T * 0.07) * 0.08, 0.02 + Math.sin(T * 0.19) * 0.02, 1] };
    return { ro: [0, 9 + p * 6, 260 + T * 3], fw: [0, lerp(0.02, 0.45, ease(p)), 1] };   // Outro
  }

  // ---------- Feuervogel aus Partikeln (2D, additiv) ----------
  var BIRD = (function () {
    var P = [];
    for (var i = 0; i < 900; i++) {
      var r1 = hash(i * 3.1), r2 = hash(i * 7.7 + 1), r3 = hash(i * 1.3 + 5);
      if (i < 700) { var s = (r1 * 2 - 1); P.push({ kind: 0, s: s, u: r2, j: r3 }); }        // Flügel
      else if (i < 820) P.push({ kind: 1, s: r1 * 2 - 1, u: r2, j: r3 });                  // Schwanz
      else P.push({ kind: 2, s: r1, u: r2, j: r3 });                                         // Körper und Kopf
    }
    return P;
  })();
  var SPRITE = (function () {
    var c = document.createElement("canvas"); c.width = c.height = 32; var g = c.getContext("2d"), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.25, "rgba(255,255,255,0.55)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return c;
  })();
  var TINT = {};
  function tinted(hue) {   // Sprite in einer Farbe (zwischengespeichert, 12 Stufen)
    var k = Math.round(clamp(hue, 0, 60) / 5) * 5; if (TINT[k]) return TINT[k];
    var c = document.createElement("canvas"); c.width = c.height = 32; var g = c.getContext("2d"); g.drawImage(SPRITE, 0, 0);
    g.globalCompositeOperation = "source-in"; g.fillStyle = "hsl(" + k + ",100%,62%)"; g.fillRect(0, 0, 32, 32); return (TINT[k] = c);
  }
  function bird(a, t, dissolve, alpha) {
    if (alpha <= 0) return;
    var cx = W * 0.44 + Math.sin(t * 0.23) * W * 0.08, cy = H * 0.3 + Math.sin(t * 0.41) * 18;
    // ein Flügelschlag je zwei Schläge, Abschlag auf die Kick
    var ph = ((Math.floor((a.bar * 4 + a.beat) / 2) % 2 === 0 ? 0 : 1) + ((a.beat % 2) + a.beatPhase) / 2) * Math.PI;
    var flap = Math.cos(ph * 2) * (0.85 + a.kick * 0.25), span = 330 * (1 + a.kick * 0.04);
    octx.save(); octx.globalCompositeOperation = "lighter";
    for (var i = 0; i < BIRD.length; i++) {
      var q = BIRD[i], x, y, rad, hue, l;
      if (q.kind === 0) {
        var as = Math.abs(q.s), sx = q.s * span, le = -Math.pow(as, 0.7) * 26 + flap * Math.pow(as, 1.25) * 120;
        var chord = (78 * (1 - as * as) + 24) * (1 + (as > 0.55 ? q.j * 0.8 : 0));
        x = cx + sx - q.s * q.u * 30; y = cy + le + q.u * chord; rad = 1.4 + (1 - q.u) * 1.6; hue = 45 - q.u * 35 - as * 10; l = 60 + (1 - q.u) * 25;
      } else if (q.kind === 1) {
        x = cx + q.s * q.u * 70 + Math.sin(t * 2 + q.u * 5) * 8 * q.u; y = cy + 40 + q.u * 150; rad = 1.2 + (1 - q.u) * 1.5; hue = 30 - q.u * 25; l = 55 + (1 - q.u) * 20;
      } else {
        var ang = q.s * Math.PI * 2, rr = q.u * (q.j < 0.25 ? 12 : 22);
        x = cx + Math.cos(ang) * rr * 0.7; y = cy + (q.j < 0.25 ? -34 : 6) + Math.sin(ang) * rr * (q.j < 0.25 ? 0.8 : 1.6); rad = 2.2; hue = 48; l = 80;
      }
      x += Math.sin(t * 6 + i) * 1.2; y += Math.cos(t * 5 + i * 1.7) * 1.2;
      if (dissolve > 0) { var da = hash(i + 0.5) * Math.PI * 2, dd = dissolve * dissolve * (200 + hash(i + 9) * 500); x += Math.cos(da) * dd; y += Math.sin(da) * dd - dissolve * 120; }
      var al = alpha * (0.35 + 0.25 * Math.sin(t * 8 + i * 3.3) + a.kick * 0.25) * (1 - dissolve);
      var sz = rad * 7; octx.globalAlpha = clamp(al, 0, 1); octx.drawImage(tinted(hue), x - sz / 2, y - sz / 2, sz, sz);
      if (l > 75) { octx.globalAlpha = clamp(al * 0.6, 0, 1); octx.drawImage(SPRITE, x - sz / 4, y - sz / 4, sz / 2, sz / 2); }
    }
    // Funken je Melodieton aus den Flügelspitzen
    var ns = M.notes(Math.max(0, t - 1.6), t + 0.001);
    ns.forEach(function (n) {
      var ag = t - n[0];
      for (var k = 0; k < 10; k++) {
        var side = k % 2 ? 1 : -1, sx = cx + side * span * (0.85 + hash(n[3] + k) * 0.1), sy = cy + flap * 100;
        var vx = side * (40 + hash(k * 3 + n[3]) * 90), vy = -30 + hash(k * 5 + n[3]) * 80;
        var x2 = sx + vx * ag, y2 = sy + vy * ag + 120 * ag * ag, al2 = alpha * n[2] * (1 - ag / 1.6) * (1 - dissolve);
        var s2 = 16 * (1 - ag / 2); octx.globalAlpha = clamp(al2, 0, 1); octx.drawImage(tinted(40 + k * 2), x2 - s2 / 2, y2 - s2 / 2, s2, s2);
      }
    });
    octx.restore();
  }

  function logo(alpha, glow) {
    if (alpha <= 0) return;
    octx.save(); octx.globalAlpha = clamp(alpha, 0, 1); octx.textAlign = "center"; octx.textBaseline = "middle";
    octx.font = "200 92px " + FONT; if (octx.letterSpacing !== undefined) octx.letterSpacing = "18px";
    octx.shadowColor = "rgba(255,190,120," + (0.7 * glow) + ")"; octx.shadowBlur = 40; octx.fillStyle = "#fff6ea"; octx.fillText("LICHTJAHRE", W / 2 + 9, H * 0.42);
    octx.restore();
  }

  var current = { section: "intro", scene: 0, word: "", flash: 0, kick: 0, lights: 0 };
  function renderAt(t) {
    t = clamp(t, 0, M.DURATION);
    var a = M.at(t), sec = a.section, scene = SCENES[sec], p = a.progress, T = t - M.sectionStart(sec);
    var cam = camAt(t), note = a.note ? a.note.v * Math.exp(-a.note.since * 5) : 0;
    var P1 = 0, P2 = 0, stars = 0, pl = NIGHT, glow = [1, 0.7, 0.45];
    if (sec === "intro") { pl = NIGHT; stars = 1; P2 = 0.15; }
    else if (sec === "aufbau") { pl = pal(NIGHT, DUSK, ease((p - 0.6) / 0.4) * 0.4); stars = 1 - p * 0.5; P1 = p; P2 = 0.2 + p * 1.6; }
    else if (sec === "drop1") { pl = DUSK; P2 = ease(T / 0.6); stars = 0.15; }
    else if (sec === "break") { pl = LAKE; stars = 1; P1 = 0; }
    else if (sec === "aufbau2") { pl = pal(LAKE, DAWN, ease(p)); stars = 1 - p; P1 = ease(p); }
    else if (sec === "drop2") { pl = GOLD; P2 = ease(T / 1.2); }
    else { pl = pal(GOLD, DUSK, ease(p * 1.5)); pl.sun = norm(mix3(GOLD.sun, [0.1, -0.05, 1], ease(p))); stars = ease((p - 0.4) / 0.6); }
    var lt = lightsAt(t, sec, cam.ro);

    var drop = a.drop, flash = 0, fade = 1, zoom = 1 + a.kick * (drop ? 0.018 : 0.006), ca = 0.0015 + a.kick * (drop ? 0.006 : 0.002);
    if (drop && a.beat === 0 && a.barInSection % 2 === 0 && a.barInSection > 0) flash = 0.12 * Math.exp(-a.beatPhase * 5);
    if (drop && T < 1.2) flash = Math.max(flash, 0.9 * Math.exp(-T * 3));
    if (sec === "outro" && T < 1) flash = Math.max(flash, 0.5 * Math.exp(-T * 4));
    if (sec === "intro") fade = ease(t / 3);
    if (sec === "drop1") fade = Math.min(fade, clamp((M.sectionStart("break") - t) / 0.5, 0, 1));
    if (sec === "break") fade = ease(T / 1.8);
    fade = Math.min(fade, clamp((M.DURATION - t) / 2.5, 0, 1));

    if (ok) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, GW, GH); gl.useProgram(progScene.p); var u = progScene.u;
      gl.uniform2f(u.uRes, GW, GH); gl.uniform1f(u.uTime, t); gl.uniform1f(u.uKick, a.kick); gl.uniform1f(u.uNote, note); gl.uniform1f(u.uEnergy, a.energy);
      gl.uniform1f(u.uP1, P1); gl.uniform1f(u.uP2, P2); gl.uniform1f(u.uStars, stars); gl.uniform1i(u.uScene, scene);
      gl.uniform3fv(u.uRo, cam.ro); gl.uniform3fv(u.uFw, cam.fw); gl.uniform3fv(u.uSun, pl.sun); gl.uniform3fv(u.uTop, pl.top); gl.uniform3fv(u.uHor, pl.hor); gl.uniform3fv(u.uSunC, pl.sunC); gl.uniform3fv(u.uGlow, glow);
      var LF = new Float32Array(NL * 4), CF = new Float32Array(NL * 3);
      lt.L.forEach(function (l, i) { LF.set(l, i * 4); CF.set(lt.C[i], i * 3); });
      gl.uniform4fv(u.uL, LF); gl.uniform3fv(u.uLC, CF); gl.uniform1i(u.uN, lt.L.length);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, GW, GH); gl.useProgram(progPost.p); u = progPost.u;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(u.uTex, 0); gl.uniform2f(u.uRes, GW, GH);
      gl.uniform1f(u.uTime, t); gl.uniform1f(u.uCA, ca); gl.uniform1f(u.uFlash, flash); gl.uniform1f(u.uZoom, zoom); gl.uniform1f(u.uFade, fade);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      octx.drawImage(glc, 0, 0, W, H);
    } else { octx.fillStyle = "#05030a"; octx.fillRect(0, 0, W, H); }

    // ---------- 2D: Feuervogel und Logo ----------
    var word = "";
    if (sec === "drop2") bird(a, t, 0, ease((T - 1) / 1.5) * fade);
    if (sec === "outro") bird(a, t, ease(T / 5), clamp(1 - T / 5, 0, 1));
    var la = 0;
    if (sec === "intro") la = clamp((t - 7) / 3, 0, 1) * clamp((24 - t) / 2.5, 0, 1);
    if (sec === "outro") la = ease((T - 4) / 3) * fade;
    if (la > 0) { logo(la, 0.6 + note * 0.4); word = "LICHTJAHRE"; }
    current = { section: sec, scene: scene, word: word, flash: flash, kick: a.kick, lights: lt.L.length };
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
  var PARTS = { intro: "Nacht am Meer", aufbau: "Aufsteigen", drop1: "Über den Wolken", "break": "Polarlicht", aufbau2: "Die Sonne kommt", drop2: "Feuervogel", outro: "Ausklang" };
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
  var still = M.sectionStart("drop2") + 6;
  if (document.fonts && document.fonts.load) document.fonts.load("200 40px " + FONT).then(function () { if (!running) renderAt(still); }).catch(function () {});
  renderAt(still);
  requestAnimationFrame(frame);

  window.lichtjahre = {
    renderAt: renderAt, get ok() { return ok; }, get state() { return current; }, get frames() { return frames; }, get running() { return running; },
    setTime: function (t) { withSound = false; if (M.playing) M.stop(); offset = clock - t; }, duration: function () { return M.DURATION; }
  };
})();
