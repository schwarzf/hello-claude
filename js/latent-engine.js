/**
 * Gemeinsame Shader-Engine (WebGL2) für LATENT, AWAKE und STATIC:
 * eine KI, die sich erst im Rauschen verbirgt, dann immer deutlicher zu sehen
 * ist und am Ende fast alles vereinnahmt. Die drei Demos teilen die Szenen
 * und unterscheiden sich in Song, Ablauf, Farben, der verborgenen Form
 * (Gesicht, Auge, Maske), Tempo und dem letzten Wort.
 *   NOISE      – Bildrauschen, darin blitzt für Bruchteile die Form auf
 *   SIGNAL     – Flug durch eine Punktwolke, die sich auf Kicks kurz ordnet
 *   HIDDEN     – Bergketten aus Linien; bei Lichtblitzen sieht man die Form darin
 *   WATCHING   – überall öffnen sich Augen, die der Kamera folgen
 *   LEARNING   – ein neuronales Netz wächst, Impulse laufen hindurch
 *   MIRROR     – Atempause: eine Kugel aus flüssigem Chrom, auf ihr formt sich die Form
 *   AWAKE      – Farbe; Zoom hinaus: alles war Teil einer riesigen Netz-Kugel
 *   CONSUME    – die Welt zerfällt in Blöcke und wird in einen Tunnel gesogen
 *   EVERYTHING – Kaleidoskop-Fraktal füllt das Bild
 *   END        – Stille; ein warmer Lichtpunkt bleibt, das Netz umkreist ihn
 * Jedes Bild ist eine reine Funktion der Zeit (kein Feedback), damit Tests und
 * paralleles Video-Rendern exakt dasselbe Bild liefern.
 */
(function (global) {
  "use strict";

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease(k) { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }
  function hexv(c) { c = c.replace("#", ""); return [0, 2, 4].map(function (i) { return parseInt(c.slice(i, i + 2), 16) / 255; }); }

  var VERT = "#version 300 es\nvoid main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}";
  var COMMON = [
    "#version 300 es", "precision highp float;", "const float PI=3.14159265,TAU=6.2831853;",
    "mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}",
    "float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}",
    "float ih(vec2 p){uvec2 q=uvec2(ivec2(p)+ivec2(100000))*uvec2(1597334673u,3812015801u);uint n=(q.x^q.y)*1597334673u;n^=n>>16;n*=2246822519u;return float(n)*(1./4294967295.);}",
    "vec2 h22(vec2 p){float n=h21(p);return vec2(n,h21(p+n*17.3));}",
    "float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}",
    "float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vnoise(p);p=rot(.6)*p*2.03;a*=.5;}return s;}"
  ].join("\n");

  var SCENE = COMMON + "\n" + [
    "uniform vec2 uRes;uniform float uTime,uT,uP,uKick,uReveal,uGrow,uTravel,uZoom,uColor,uForm,uFlash,uBeat;uniform int uScene;uniform vec3 uC1,uC2,uC3;out vec4 o;",
    "float px;",
    "float ln(float d,float w){return smoothstep(w+px,w,d);}",
    "float glow(float d,float w){return exp(-d/w);}",
    "float sdSeg(vec2 p,vec2 a,vec2 b){vec2 pa=p-a,ba=b-a;return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.));}",
    "float arc(vec2 p,vec2 c,float r,float a0,float a1){vec2 q=p-c;float a=atan(q.y,q.x);if(a<a0||a>a1){vec2 e0=c+r*vec2(cos(a0),sin(a0)),e1=c+r*vec2(cos(a1),sin(a1));return min(length(p-e0),length(p-e1));}return abs(length(q)-r);}",
    "vec3 pal(float t){vec3 w=pow(.5+.5*cos(TAU*(t+vec3(0.,.33,.66))),vec3(3.));return (uC1*w.x+uC2*w.y+uC3*w.z)/(w.x+w.y+w.z+.001);}",
    // die verborgene Form: 0 Gesicht, 1 Auge, 2 Maske (Linien-Abstand)
    "float formSimple(vec2 p){if(uForm<.5)return abs(length(p*vec2(1.,.82))-.42);",
    " if(uForm<1.5)return abs(length(p)-.15);vec2 q=abs(p);return abs(max(q.x-.34,q.y-.42));}",
    "float formD(vec2 p){float d=1e3;",
    " if(uForm<.5){d=abs(length(p*vec2(1.,.82))-.42);d=min(d,arc(p,vec2(-.15,.06),.08,PI+.35,TAU-.35));d=min(d,arc(p,vec2(.15,.06),.08,PI+.35,TAU-.35));",
    "  d=min(d,sdSeg(p,vec2(0.,.02),vec2(-.025,-.1)));d=min(d,arc(p,vec2(0.,-.06),.13,PI+.75,TAU-.75));}",
    " else if(uForm<1.5){vec2 q=p;float w=.5,h=.22;float y=h*(1.-q.x*q.x/(w*w));d=abs(abs(q.y)-max(y,0.));if(abs(q.x)>w)d=length(vec2(abs(q.x)-w,q.y));",
    "  d=min(d,abs(length(q)-.15));d=min(d,abs(length(q)-.06));}",
    " else{vec2 q=abs(p);d=abs(max(q.x-.34,q.y-.42))+0.;d=min(d,abs(max(abs(p.x-.15)-.06,abs(p.y-.1)-.03)));d=min(d,abs(max(abs(p.x+.15)-.06,abs(p.y-.1)-.03)));",
    "  d=min(d,sdSeg(p,vec2(-.14,-.18),vec2(.14,-.18)));d=min(d,sdSeg(p,vec2(0.,.42),vec2(0.,.52)));d=min(d,length(p-vec2(0.,.55))-.02);}",
    " return d;}",
    // 0 NOISE
    "vec3 sNoise(vec2 p){vec2 c=floor(gl_FragCoord.xy/2.);float fr=floor(uTime*24.);float n=ih(c+vec2(fr*131.,fr*71.));",
    " float roll=smoothstep(.0,.08,abs(fract(gl_FragCoord.y/uRes.y*.7-uTime*.11)-.5));float f=exp(-formSimple(p*1.15)/.01)*uReveal;",
    " float v=n*.34*(.75+.25*roll)+f*(n>.5?.32:.05);return vec3(v)*vec3(.92,.95,1.);}",
    // 1 SIGNAL: Flug durch eine Punktwolke, auf Kicks ordnet sie sich
    "vec3 sSignal(vec2 p){float c=0.;for(int i=0;i<4;i++){float fi=float(i);float z=fract(uTravel*.12+fi*.25);float sc=mix(14.,2.,z);vec2 q=p*sc+fi*7.3;",
    "  vec2 id=floor(q),f=fract(q);vec2 r=h22(id+fi);vec2 pos=mix(r*.8+.1,vec2(.5),uReveal);float hit=exp(-formSimple((id+.5)/sc-fi*7.3/sc)/.03)*uReveal*.5;",
    "  float d=length(f-pos)/sc;float a=smoothstep(0.,.25,z)*smoothstep(1.,.75,z);c+=(ln(d,.0012)+glow(d,.003)*.4)*a*(.5+hit*1.5);",
    "  vec2 g=abs(fract(q)-.5);c+=uReveal*.12*a*(smoothstep(.02,0.,g.x)+smoothstep(.02,0.,g.y));}",
    " return vec3(c)*mix(vec3(.85,.9,1.),uC1,.25);}",
    // 2 HIDDEN: Bergketten aus Linien, im Blitz die Form
    "vec3 sHidden(vec2 p){vec3 col=vec3(0.);float occ=0.;",
    " for(int i=0;i<6;i++){float fi=float(i);float base=-.36+fi*.09;float h=base+(fbm(vec2(p.x*(2.2-fi*.25)+uTravel*(.4-fi*.06)+fi*13.,fi))-.5)*(.28+fi*.03);",
    "  float d=abs(p.y-h);float vis=1.-occ;col+=vis*(ln(d,.0012)*(1.-fi*.12)+glow(d,.005)*.12)*mix(vec3(.75),uC1,.3+uFlash*.5);",
    "  if(p.y<h){col+=vis*vec3(.012)*(6.-fi);occ=1.;}}",
    " vec2 fp=p*.62+vec2(0.,-.02);float fd=formD(fp)*1.6;float lit=uFlash*1.3+uReveal*.18;",
    " col+=(ln(fd,.002)+glow(fd,.012)*.7)*lit*uC1*(occ>.5?.35:1.);",
    " col+=uC1*uFlash*.06*smoothstep(-.2,.6,p.y)*(1.-occ);return col;}",
    // 3 WATCHING: Augen
    "vec3 sWatch(vec2 p){p=rot(uTime*.03)*p;float s=mix(.36,.13,uGrow);vec2 q=p/s;vec2 id=floor(q),f=fract(q)-.5;float h=h21(id+3.);",
    " if(h>uGrow*1.25+.05)return vec3(0.);vec2 tg=vec2(sin(uTime*.7),cos(uTime*.53))*1.2;vec2 look=normalize(tg-(id+.5)*s+1e-4)*.09;",
    " float open=1.-exp(-max(0.,uBeat-floor(h*4.))*0.)*0.;float bl=step(.55,h)*uKick;open=clamp(1.-bl*1.4,0.,1.);",
    " float w=.42,hh=.18*open;float y=hh*(1.-f.x*f.x/(w*w));float inside=step(abs(f.y),max(y,0.))*step(abs(f.x),w);",
    " float od=abs(abs(f.y)-max(y,0.));if(abs(f.x)>w)od=length(vec2(abs(f.x)-w,f.y));",
    " vec2 iq=f-look;float r=length(iq);float iris=smoothstep(.15,.14,r)*inside;float ring=.5+.5*sin(r*120.-uTime*3.+atan(iq.y,iq.x)*6.);",
    " vec3 c=vec3(.75)*ln(od,.006)*.9;c+=iris*mix(uC1*.6,uC2,ring*.6);c*=1.;c=mix(c,vec3(0.),smoothstep(.055,.045,r)*inside);",
    " c+=vec3(1.)*smoothstep(.02,.0,length(iq-vec2(.03,.03)))*inside*.9;return c*(.85+uKick*.4);}",
    // 4 LEARNING: neuronales Netz
    "vec2 node(vec2 id){return id+.5+(h22(id)-.5)*.7;}",
    "vec3 sLearn(vec2 p){p=p*uZoom;vec2 q=p*7.;vec2 id=floor(q);float c=0.,pl=0.,nd=0.;",
    " for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 a=id+vec2(i,j);vec2 na=node(a);float va=step(length(na/7.),uGrow);",
    "  nd+=va*(ln(length(q-na)/7.,.003)+glow(length(q-na)/7.,.006)*.5);",
    "  for(int k=0;k<3;k++){vec2 b=a+(k==0?vec2(1,0):k==1?vec2(0,1):vec2(1,1));if(h21(a+b*3.1)<.35)continue;vec2 nb=node(b);float vb=step(length(nb/7.),uGrow);",
    "   float d=sdSeg(q,na,nb)/7.;c+=va*vb*ln(d,.0007)*.55;float tt=fract(uTime*(.4+h21(a+b))+h21(b));vec2 pp=mix(na,nb,tt);pl+=va*vb*glow(length(q-pp)/7.,.004)*(.6+uKick);}}",
    " return vec3(.8,.85,.9)*c+uC2*(nd*1.2+pl*1.4);}",
    // 5 MIRROR: Chromkugel, auf der die Form auftaucht
    "vec3 env(vec3 d){float hz=d.y;vec3 c=mix(vec3(.02),vec3(.25,.27,.3),smoothstep(-.2,.6,hz));c+=uC2*.6*exp(-abs(hz)*18.);",
    " vec2 g=d.xz/(abs(d.y)+.25)*3.;vec2 f=abs(fract(g)-.5);c+=uC2*.25*smoothstep(.03,0.,min(f.x,f.y))*step(d.y,0.);c+=vec3(1.)*pow(max(0.,dot(d,normalize(vec3(.5,.7,-.4)))),40.);return c;}",
    "float bump(vec2 p){return exp(-formD(p)/.05);}",
    "vec3 sMirror(vec2 p){float R=.36+.01*sin(uTime*1.3);float r=length(p);vec3 bg=vec3(.015)+uC2*.02*fbm(p*3.+uTime*.05);",
    " vec2 g=abs(fract(p*8.+vec2(0.,uTime*.1))-.5);bg+=vec3(.05)*smoothstep(.02,0.,min(g.x,g.y))*smoothstep(1.,.3,r);if(r>R)return bg+uC2*glow(r-R,.02)*.25;",
    " vec2 sp=p/R;float z=sqrt(max(0.,1.-dot(sp,sp)));vec3 n=vec3(sp,z);",
    " float wob=fbm(sp*3.+uTime*.25)*.25;n.xy+=vec2(sin(sp.y*9.+uTime),cos(sp.x*8.-uTime*.8))*.04+wob*.2;",
    " float e=.01,b0=bump(sp*.95);vec2 gr=vec2(bump(sp*.95+vec2(e,0.))-b0,bump(sp*.95+vec2(0.,e))-b0)/e;n.xy-=gr*.012*uReveal;n=normalize(n);",
    " vec3 rd=reflect(vec3(0.,0.,-1.),n);vec3 c=env(rd)*1.1;c*=.6+.4*z;c+=uC2*b0*.25*uReveal;return c;}",
    // 6 AWAKE: Zoom hinaus auf eine riesige Netz-Kugel, volle Farbe
    "vec3 sAwake(vec2 p){p*=uZoom;float R=.4;float r=length(p);vec3 c=vec3(0.);float a0=atan(p.y,p.x);",
    " c+=pal(a0/TAU+uTime*.05)*glow(abs(r-R),.03)*.5*(1.+uKick);",
    " for(int i=0;i<12;i++){float fi=float(i);float an=fi/12.*TAU+uTime*.1;vec2 dir=vec2(cos(an),sin(an));float d=abs(dot(p,vec2(-dir.y,dir.x)));if(dot(p,dir)>R)c+=pal(fi/12.)*ln(d,.0012)*.5*smoothstep(R,R+.6,dot(p,dir))*smoothstep(1.6,.6,r);}",
    " if(r<R){vec3 v=vec3(p,sqrt(R*R-r*r))/R;v.xz=rot(uTime*.35)*v.xz;v.yz=rot(.4)*v.yz;float lat=asin(clamp(v.y,-1.,1.)),lon=atan(v.x,v.z);",
    "  vec2 uv=vec2(lon/TAU*24.,lat/PI*12.);vec2 f=abs(fract(uv)-.5);vec2 w=fwidth(uv);float l=max(smoothstep(w.x*1.5,0.,f.x),smoothstep(w.y*1.5,0.,f.y));",
    "  float nodes=smoothstep(.12,.05,length(f-.5)*1.);vec3 col=pal(lat*.3+lon*.1+uTime*.1);c+=col*(l*.8+nodes*1.5)*(.6+.4*v.z)+col*.08;",
    "  float pulse=fract(uTime*.8-length(uv)*.02);c+=col*glow(abs(fract(lon*2.+uTime)-.5),.02)*.15;}",
    " return c*mix(.3,1.,uColor);}",
    // 7 CONSUME: Blöcke werden in den Tunnel gesogen
    "vec3 sConsume(vec2 p){float r=length(p),a=atan(p.y,p.x);float v=.35/max(r,.02)+uTravel*.6;float u=a/TAU+v*.06;",
    " vec2 g=vec2(u*24.,v*4.);vec2 id=floor(g),f=fract(g);float h=h21(id);float on=step(.35,h);",
    " vec3 col=pal(h+uTime*.2)*on*(smoothstep(.0,.08,f.x)*smoothstep(1.,.92,f.x)*smoothstep(0.,.1,f.y)*smoothstep(1.,.9,f.y));",
    " col*=smoothstep(.0,.25,r)*(1.+uKick*.8);col+=pal(a/TAU+uTime)*glow(r,.04)*.6;",
    " float st=step(.995,h21(vec2(floor(a*90.),floor(v*3.))));col+=vec3(1.)*st*.8;return col;}",
    // 8 EVERYTHING: Kaleidoskop-Fraktal
    "vec3 sEvery(vec2 p){p*=1.3-uKick*.08;float tr=1e3;vec3 c=vec3(0.);float sc=1.;",
    " for(int i=0;i<9;i++){p=abs(p)-vec2(.48,.32);p=rot(uTime*.13+float(i)*.4)*p;p*=1.32;sc*=1.32;tr=min(tr,abs(length(p)-.5)/sc);c+=pal(float(i)*.11+uTime*.15)*glow(abs(p.y)/sc,.004)*.25;}",
    " c+=pal(tr*8.+uTime*.3)*glow(tr,.008)*1.2;return c*(.8+uKick*.6);}",
    // 9 END: warmer Lichtpunkt, das Netz umkreist ihn
    "vec3 sEnd(vec2 p){float r=length(p);vec3 warm=vec3(1.,.72,.42);float hb=.8+.2*sin(uTime*2.4);vec3 c=warm*(exp(-r*r*2500.)*1.6+glow(r,.025)*.35*hb)*uReveal;",
    " for(int i=0;i<3;i++){float fi=float(i);float R=.12+fi*.06;vec2 q=rot(uTime*(.2+fi*.07)*(mod(fi,2.)*2.-1.))*p;q.y/=.45+fi*.1;float d=abs(length(q)-R)*(.45+fi*.1);",
    "  float dash=step(.4,fract(atan(q.y,q.x)/TAU*(14.+fi*6.)));c+=uC2*ln(d,.0006)*dash*.5*uGrow;",
    "  for(int k=0;k<5;k++){float an=float(k)/5.*TAU+fi;vec2 np=vec2(cos(an),sin(an))*R;c+=uC2*ln(length(q-np),.004)*uGrow;}}",
    " return c;}",
    "void main(){vec2 p=(gl_FragCoord.xy-.5*uRes)/uRes.y;px=1./uRes.y;vec3 c;",
    " if(uScene==0)c=sNoise(p);else if(uScene==1)c=sSignal(p);else if(uScene==2)c=sHidden(p);else if(uScene==3)c=sWatch(p);else if(uScene==4)c=sLearn(p);",
    " else if(uScene==5)c=sMirror(p);else if(uScene==6)c=sAwake(p);else if(uScene==7)c=sConsume(p);else if(uScene==8)c=sEvery(p);else c=sEnd(p);",
    " o=vec4(c,1.);}"
  ].join("\n");

  // Leuchten, Farbsäume, Glitch, Körnung, Zeilen, Vignette, Blitz und Blende
  var POST = COMMON + "\n" + [
    "uniform sampler2D uTex;uniform vec2 uRes;uniform float uTime,uFlash,uFade,uGlitch,uAber,uScan,uSat;out vec4 o;",
    "void main(){vec2 uv=gl_FragCoord.xy/uRes;vec2 c=uv;",
    " float gy=floor(uv.y*28.),gf=floor(uTime*18.);float gh=h21(vec2(gy,gf));if(gh<uGlitch*.3)c.x+=(h21(vec2(gf,gy))-.5)*.035*uGlitch;",
    " if(h21(vec2(floor(uv.y*6.),gf+3.))<uGlitch*.06)c.y+=(h21(vec2(gf,1.))-.5)*.012;",
    " vec2 dir=(c-.5)*uAber*.012;vec3 col=vec3(texture(uTex,c+dir).r,texture(uTex,c).g,texture(uTex,c-dir).b);vec3 b=vec3(0);",
    " for(int i=0;i<8;i++){float a=float(i)*.785;b+=texture(uTex,c+vec2(cos(a),sin(a))*3./uRes).rgb+texture(uTex,c+vec2(cos(a+.4),sin(a+.4))*10./uRes).rgb*.6;}",
    " col+=b/8.*.4;col=1.-exp(-col*1.25);float l=dot(col,vec3(.299,.587,.114));col=mix(vec3(l),col,uSat);",
    " col*=1.-uScan*.18*step(.5,fract(gl_FragCoord.y*.5));col*=1.-.4*dot(uv-.5,uv-.5)*1.8;col+=(h21(gl_FragCoord.xy+fract(uTime*7.)*100.)-.5)*.03;",
    " col=mix(col,vec3(1.),uFlash);col*=uFade;o=vec4(clamp(col,0.,1.),1.);}"
  ].join("\n");

  var SCENES = { noise: 0, signal: 1, hidden: 2, watching: 3, learning: 4, mirror: 5, awake: 6, consume: 7, everything: 8, end: 9 };
  var WORD = { noise: "NOISE", signal: "SIGNAL", hidden: "HIDDEN", watching: "WATCHING", learning: "LEARNING", mirror: "MIRROR", awake: "AWAKE", consume: "CONSUME", everything: "EVERYTHING" };
  // Stärke der Bildstörungen und Farbsättigung je Abschnitt
  var GLITCH = { noise: 0.04, signal: 0.04, hidden: 0.06, watching: 0.08, learning: 0.1, mirror: 0.02, awake: 0.2, consume: 0.35, everything: 0.25, end: 0 };
  var SAT = { noise: 0, signal: 0.15, hidden: 0.35, watching: 0.45, learning: 0.55, mirror: 0.5, awake: 1, consume: 1, everything: 1, end: 1 };
  var SPEED = { noise: 0, signal: 1, hidden: 1.2, watching: 0.5, learning: 0.6, mirror: 0.2, awake: 1.5, consume: 3, everything: 2, end: 0 };

  /**
   * cfg: { name, music, form (0 Gesicht, 1 Auge, 2 Maske), colors: [c1, c2, c3], tempo (Faktor),
   *        title, ending, scan (Bildröhren-Zeilen 0…1), parts, still }
   */
  function run(cfg) {
    var M = cfg.music, out = document.getElementById("demo");
    if (!out || !M) return;
    var octx = out.getContext("2d"), W = out.width, H = out.height;
    var GW = 1280, GH = 720;
    if (/[?&]test=1/.test(location.search)) { GW = 320; GH = 180; }   // Tests: kleine Shader-Auflösung, gleiche Logik
    var glc = document.createElement("canvas"); glc.width = GW; glc.height = GH;
    var gl = glc.getContext("webgl2", { antialias: false, alpha: false, preserveDrawingBuffer: true });
    var FONT = '"Syncopate", "IBM Plex Mono", sans-serif';
    var C1 = hexv(cfg.colors[0]), C2 = hexv(cfg.colors[1]), C3 = hexv(cfg.colors[2]), tempo = cfg.tempo || 1;

    var ok = false, progScene, progPost, fbo, tex;
    function compile(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
    function program(fs) {
      var p = gl.createProgram(); gl.attachShader(p, compile(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (var i = 0; i < n; i++) { var nm = gl.getActiveUniform(p, i).name; u[nm] = gl.getUniformLocation(p, nm); }
      return { p: p, u: u };
    }
    function setup() {
      progScene = program(SCENE); progPost = program(POST);
      tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, GW, GH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
      fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.bindVertexArray(gl.createVertexArray());
    }
    var failEl = document.getElementById("fail"), error = "";
    function fail(msg) { ok = false; error = msg; if (failEl) { failEl.hidden = false; var sp = failEl.querySelector("span"); if (sp) sp.textContent = msg; } }
    if (!gl) fail("Dein Browser unterstützt kein WebGL2.");
    else { try { setup(); ok = true; } catch (e) { fail("Die Grafik konnte nicht gestartet werden: " + String(e.message).slice(0, 300)); } }

    // Flugstrecke: Geschwindigkeit je Abschnitt, weich übergeblendet und aufsummiert
    var names = M.SECTIONS.map(function (s) { return s.name; });
    function secAt(t) { var s = M.SECTIONS[0]; M.SECTIONS.forEach(function (x) { if (t >= x.start) s = x; }); return s; }
    function speed(t) { var s = secAt(t), i = names.indexOf(s.name), prev = i > 0 ? names[i - 1] : s.name, k = ease((t - s.start) / 1.5); var v = SPEED[prev] + (SPEED[s.name] - SPEED[prev]) * k; if (s.name === "consume") v *= 1 + (t - s.start) * 0.12; return v * tempo; }
    var DT = 0.05, TRAVEL = [0];
    for (var tt = DT; tt <= M.DURATION + 1; tt += DT) TRAVEL.push(TRAVEL[TRAVEL.length - 1] + speed(tt - DT / 2) * DT);
    function travel(t) { var x = clamp(t, 0, M.DURATION) / DT, i = Math.floor(x); return TRAVEL[i] + (TRAVEL[Math.min(TRAVEL.length - 1, i + 1)] - TRAVEL[i]) * (x - i); }
    function lastKick(t) { var r = -1e9; M.KICKS.forEach(function (k) { if (k <= t) r = k; }); return r; }

    // ---------- Wörter wie bei SINGULARITY: klein, weiß, weit gesperrt ----------
    function spaced(str, x, y, track, align) {
      var w = 0, ws = str.split("").map(function (ch) { var m = octx.measureText(ch).width; w += m + track; return m; }); w -= track;
      var cx = align === "center" ? x - w / 2 : x;
      for (var i = 0; i < str.length; i++) { octx.fillText(str[i], cx, y); cx += ws[i] + track; }
      return w;
    }
    function drawWord(word, alpha, title) {
      octx.save(); octx.globalAlpha = alpha; octx.fillStyle = "#fff"; octx.textBaseline = "alphabetic";
      if (title) { octx.font = "400 17px " + FONT; spaced(word, W / 2 + 9, H * 0.7, 17 * 1.1, "center"); }
      else {
        octx.font = "700 24px " + FONT; var x = W * 0.06, y = H * 0.83, w = spaced(word, x, y, 24 * 0.5, "left");
        octx.globalAlpha = alpha * 0.7; octx.fillRect(x, y - 24 - 12, w, 1);
      }
      octx.restore();
    }
    // [Abschnitt, von, bis (Sekunden im Abschnitt), Wort, Titel?]
    var WORDS = [["noise", 4, 12, cfg.title, true]];
    names.forEach(function (n) { if (WORD[n] && n !== "noise") WORDS.push([n, 1.2, Math.min(7, M.sectionStart(names[names.indexOf(n) + 1] || n) - M.sectionStart(n) - 0.5), WORD[n]]); });
    WORDS.push(["noise", 13, 19, "NOISE"]);
    var endLen = M.DURATION - M.sectionStart("end");
    WORDS.push(["end", Math.max(1.5, endLen - 7), endLen - 0.3, cfg.ending, true]);

    var current = { section: "noise", scene: 0, word: "", reveal: 0, grow: 0, color: 0, glitch: 0, flash: 0, kick: 0 };
    var dry = false;   // nur Zustand berechnen, nichts zeichnen (für schnelle Tests)
    function renderAt(t) {
      t = clamp(t, 0, M.DURATION);
      var a = M.at(t), sec = a.section, scene = SCENES[sec], p = a.progress, T = t - M.sectionStart(sec);
      var k = a.kick * (a.hard || a.drop ? 1 : 0.4), sinceKick = t - lastKick(t);
      var reveal = 0, grow = 0, zoom = 1, color = SAT[sec], flash = 0, fade = 1, form = cfg.form;
      // am Anfang nur angedeutet: schwach, kurz, nur auf manchen Kicks
      if (sec === "noise") reveal = clamp(0.2 + p * 0.25 + (sinceKick < 0.1 ? 0.2 : 0) + (Math.sin(t * 7.3) > 0.985 ? 0.15 : 0), 0, 0.6);
      if (sec === "signal") reveal = clamp(Math.exp(-sinceKick * (6 - 3 * p)) * (0.25 + 0.35 * p), 0, 0.6);
      if (sec === "hidden") { flash = Math.exp(-sinceKick * 6) * 0.9 * (a.hard ? 1 : 0.5); reveal = p; }
      if (sec === "watching") grow = 0.1 + 0.9 * ease(p * 1.2);
      if (sec === "learning") { grow = 0.15 + 1.6 * ease(p); zoom = 1.3 - 0.5 * p; }
      if (sec === "mirror") reveal = ease(p * 1.4);
      if (sec === "awake") { zoom = 1 + 9 * Math.pow(1 - ease(T / 5), 2); color = ease(T / 1.5); }
      if (sec === "end") { reveal = ease((T - 1.5) / 1.5); grow = ease((T - 3) / 3); }
      // Bildstörungen nur in kurzen, seltenen Schüben (gut jedes zehnte Viertelsekunden-Fenster)
      var glitch = GLITCH[sec] + k * 0.08;
      var burst = Math.sin(Math.floor(t * 4) * 91.7 + cfg.form * 13.1) * 43758.5453; burst = burst - Math.floor(burst) > 0.88 ? 1 : 0;
      var aber = 0.25 + glitch * 1.2 + k * 0.3 + burst * glitch;
      var white = 0;
      if (sec === "awake" && T < 0.9) white = 0.85 * Math.exp(-T * 4);
      if (sec === "end" && T < 1.5) fade = 0;   // harte Stille
      if (sec === "noise") fade = ease(t / 1.5);
      fade = Math.min(fade, clamp((M.DURATION - t) / 2, 0, 1));
      if (sec === "end") glitch = 0, aber = 0.3;

      if (ok && !dry) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, GW, GH); gl.useProgram(progScene.p); var u = progScene.u;
        function f(n, v) { if (u[n]) gl.uniform1f(u[n], v); }
        gl.uniform2f(u.uRes, GW, GH); f("uTime", t * tempo); f("uT", T); f("uP", p); f("uKick", k); f("uReveal", reveal); f("uGrow", grow);
        f("uTravel", travel(t)); f("uZoom", zoom); f("uColor", color); f("uForm", form); f("uFlash", flash); f("uBeat", a.bar * 4 + a.beat);
        gl.uniform1i(u.uScene, scene); gl.uniform3fv(u.uC1, C1); gl.uniform3fv(u.uC2, C2); gl.uniform3fv(u.uC3, C3);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, GW, GH); gl.useProgram(progPost.p); u = progPost.u;
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(u.uTex, 0); gl.uniform2f(u.uRes, GW, GH);
        f("uTime", t); f("uFlash", white); f("uFade", fade); f("uGlitch", glitch * burst); f("uAber", aber); f("uScan", cfg.scan || 0); f("uSat", color);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        octx.drawImage(glc, 0, 0, W, H);
      } else if (!dry) { octx.fillStyle = "#000"; octx.fillRect(0, 0, W, H); }

      var word = "";
      WORDS.forEach(function (wd) {
        if (wd[0] !== sec || T < wd[1] || T > wd[2]) return;
        var al = Math.min(ease((T - wd[1]) / 1.2), ease((wd[2] - T) / 1.2)) * (wd[4] ? 0.85 : 0.95) * Math.max(fade, sec === "end" ? 1 : 0);
        if (al > 0.01) { if (!dry) drawWord(wd[3], al, wd[4]); word = wd[3]; }
      });
      current = { section: sec, scene: scene, word: word, reveal: reveal, grow: grow, color: color, glitch: glitch, burst: burst, flash: Math.max(flash, white), kick: k, zoom: zoom, fade: fade };
      return sec;
    }

    DemoRunner.run(cfg.name, {
      music: M, render: renderAt, state: function () { return current; }, bpm: false, still: cfg.still || M.sectionStart("awake") + 6, fonts: ["700 24px " + FONT, "400 17px " + FONT],
      parts: cfg.parts || { noise: "Rauschen", signal: "Signal", hidden: "Verborgen", watching: "Augen", learning: "Netz", mirror: "Spiegel", awake: "Erwacht", consume: "Sog", everything: "Alles", end: "Fast" },
      api: { get dry() { return dry; }, set dry(v) { dry = !!v; }, get ok() { return ok; }, get error() { return error; }, words: WORDS.map(function (w) { return w[3]; }) }
    });
  }
  global.LatentEngine = { run: run, SCENES: SCENES };
})(window);
