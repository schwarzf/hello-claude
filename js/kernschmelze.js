/**
 * KERNSCHMELZE – Industrial-Hardcore in Schwarz, Rot und Acid-Grün (WebGL2).
 * Musik: 3 Minuten Hardcore mit 172 BPM von Googles Musik-KI Lyria 3.5
 * (KernschmelzeMusik); Kicks, Spektrum und Melodietöne steuern das Bild.
 *   Intro    – ein glühender Reaktorkern in drei rotierenden Haltringen
 *   Aufbau   – der Kern überhitzt: Risse glühen auf, die Ringe rasen
 *   Drop 1   – Stampfwerk: ein Feld aus Kolben, die mit Spektrum und Kick
 *              hochschießen; die Kamera fliegt flach darüber
 *   Rollen   – Zahnräder, die bei jedem Schlag eine Raste weiterspringen
 *   Break    – Hochspannung: Blitze schlagen zu jedem Melodieton aus dem Kern
 *   Drop 2   – Fraktal-Schmiede: ein glühender Menger-Schwamm, der bei jeder
 *              Kick in seine 27 Würfel auseinanderfliegt
 *   Glitch   – eine Platine, durch deren Leiterbahnen Strompulse rasen
 *   Finale   – die Kernschmelze: Strahlen, Schockwellen, Kaleidoskop
 *   Outro    – der Kern kühlt ab, das Logo erscheint
 * Text gibt es nur als Logo. Helle Blitze nur beim Einsetzen der Drops,
 * Farbumkehr höchstens alle zwei Takte. Jedes Bild ist eine reine Funktion der Zeit.
 */
(function () {
  "use strict";

  var M = window.KernschmelzeMusik;
  var out = document.getElementById("demo");
  if (!out || !M) return;
  var octx = out.getContext("2d"), W = out.width, H = out.height;
  var GW = 960, GH = 540;
  if (/[?&]test=1/.test(location.search)) { GW = 320; GH = 180; }   // Tests: kleine Shader-Auflösung, gleiche Logik
  var glc = document.createElement("canvas"); glc.width = GW; glc.height = GH;
  var gl = glc.getContext("webgl2", { antialias: false, alpha: false, preserveDrawingBuffer: true });
  var FONT = '"Black Ops One", "Impact", "Arial Black", sans-serif';
  var ND = 12;   // Blitze gleichzeitig

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease(k) { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }
  function hash(n) { var h = Math.sin(n * 127.1 + 31.7) * 43758.5453; return h - Math.floor(h); }

  var VERT = "#version 300 es\nvoid main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}";
  var COMMON = [
    "#version 300 es", "precision highp float;", "const float PI=3.14159265;",
    "mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}",
    "float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}",
    "float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}",
    "float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p=rot(.5)*p*2.02+1.7;a*=.5;}return v;}",
    "float sdBox(vec3 p,vec3 b){vec3 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.);}",
    // Glut: schwarz → rot → orange → weiß
    "vec3 fire(float x){x=max(x,0.);return vec3(min(1.,x*1.6),pow(x,1.8)*1.1,pow(x,4.)*1.4);}",
    "const vec3 ACID=vec3(.55,1.,.08);"
  ].join("\n");

  var SCENE = COMMON + "\n" + [
    "uniform vec2 uRes;uniform float uTime,uKick,uNote,uEnergy,uProg,uBeat,uHue,uHeat,uSK;uniform int uScene,uN;",
    "uniform vec4 uD[" + ND + "];uniform float uSpec[16];uniform vec3 uCam;out vec4 o;",
    // ---- 0: Reaktorkern mit Haltringen ----
    "float coreD(vec3 p){vec3 q=p*3.;float disp=sin(q.x*2.+uTime)*sin(q.y*2.3-uTime*.7)*sin(q.z*1.9+uTime*.5);return length(p)-.85-disp*.05*(.4+uHeat)-uKick*.07;}",
    "float ringD(vec3 p,float i){p.xy=rot(i*1.05+uTime*(.3+uHeat*.9)*(i+1.)*.6)*p.xy;p.yz=rot(i*.8+uTime*.2)*p.yz;vec2 q=vec2(length(p.xz)-1.3-i*.2,p.y);return length(q)-.022;}",
    "float cracks(vec3 p){return abs(sin(p.x*7.+sin(p.y*5.+uTime*.3)*2.)*sin(p.y*6.+sin(p.z*4.)*2.)*sin(p.z*8.+sin(p.x*3.-uTime*.2)*2.));}",
    "vec3 core(vec2 p,float sc){vec3 ro=vec3(0,0,-4.2*sc),rd=normalize(vec3(p,1.5));ro.xz=rot(uTime*.15)*ro.xz;rd.xz=rot(uTime*.15)*rd.xz;",
    " float t=1.,gR=0.,hit=0.;vec3 q;",
    " for(int i=0;i<64;i++){q=ro+rd*t;float dc=coreD(q),dr=min(ringD(q,0.),min(ringD(q,1.),ringD(q,2.)));gR+=.0025/(.002+dr*dr*40.);",
    "  float d=min(dc,dr);if(dc<.002){hit=1.;break;}t+=d*.8;if(t>9.)break;}",
    " float r=length(p);vec3 bg=fire(uHeat*.6)*exp(-r*2.2)*(.35+uHeat*.5);",   // Glühen hinter dem Kern
    " vec2 hx=p*9.;hx.y*=1.1547;hx.x+=mod(floor(hx.y),2.)*.5;vec2 hf=abs(fract(hx)-.5);bg+=vec3(.05,.12,.02)*smoothstep(.46,.5,max(hf.x,hf.y))*(.4+uKick);",   // Wabengitter
    " vec3 c=bg+mix(ACID,vec3(.2,.8,1.),.4)*gR*.012*(1.+uKick*2.);",
    " if(hit>0.){float e=.003;vec3 n=normalize(vec3(coreD(q+vec3(e,0,0))-coreD(q-vec3(e,0,0)),coreD(q+vec3(0,e,0))-coreD(q-vec3(0,e,0)),coreD(q+vec3(0,0,e))-coreD(q-vec3(0,0,e))));",
    "  float dif=max(dot(n,normalize(vec3(.6,.7,-.5))),0.),fr=pow(1.-max(dot(-rd,n),0.),3.);",
    "  float ck=cracks(q),cr=smoothstep(.05+uHeat*.05,0.,ck),halo=smoothstep(.3,0.,ck);vec3 metal=vec3(.07,.065,.07)*(.3+dif)+vec3(.6,.7,.8)*pow(max(dot(reflect(rd,n),normalize(vec3(.6,.7,-.5))),0.),30.)*.5;",
    "  c=metal*(1.-cr)+fire(min(cr*(.45+uHeat*.3)+uNote*.2,.88))*cr*(1.+uKick*.8)+vec3(1.,.2,.03)*halo*uHeat*.35+fire(uHeat*.5)*fr*.5;}",
    " return c;}",
    // ---- 2: Stampfwerk (Kolbenfeld) ----
    "float pH(vec2 id){int b=int(mod(abs(id.x)*3.+abs(id.y)*5.,16.));float s=uSpec[b];return .15+s*s*1.8*(.5+.5*h21(id))+uKick*h21(id+7.)*.9;}",
    "float pist(vec3 p){vec2 id=floor(p.xz/.9);vec2 q=mod(p.xz,.9)-.45;float h=pH(id);return sdBox(vec3(q.x,p.y-(h-1.)*.5,q.y),vec3(.34,(h+1.)*.5,.34))-.02;}",
    "vec3 pistons(vec2 p){vec3 ro=vec3(sin(uTime*.3)*1.2,2.4+sin(uTime*.5)*.3-uKick*.15,uTime*3.2);vec3 rd=normalize(vec3(p.x,p.y-.5,1.));rd.xy=rot(sin(uTime*.4)*.15)*rd.xy;",
    " float t=0.;bool hit=false;for(int i=0;i<96;i++){float d=pist(ro+rd*t);if(d<.003){hit=true;break;}t+=min(d*.85,.25);if(t>28.)break;}",
    " vec3 sky=vec3(.25,.02,.01)*exp(-max(p.y+.1,0.)*4.)*(1.+uKick)+vec3(.02,.04,.01);if(!hit)return sky;",
    " vec3 q=ro+rd*t;vec2 id=floor(q.xz/.9);vec2 f=mod(q.xz,.9)-.45;float h=pH(id);float e=.003;",
    " vec3 n=normalize(vec3(pist(q+vec3(e,0,0))-pist(q-vec3(e,0,0)),pist(q+vec3(0,e,0))-pist(q-vec3(0,e,0)),pist(q+vec3(0,0,e))-pist(q-vec3(0,0,e))));",
    " float top=step(.6,n.y),edge=smoothstep(.27,.32,max(abs(f.x),abs(f.y)));vec3 hot=mix(ACID,vec3(1.,.15,.05),clamp(h/1.6,0.,1.));",
    " vec3 c=top>0.?hot*(.25+edge*1.6)*(.6+uKick):vec3(.05,.05,.06)*(.4+max(n.x,0.))+hot*.25*smoothstep(h-.25,h,q.y);",
    " c+=hot*.15*smoothstep(-1.,h,q.y)*(1.-top);return mix(sky,c,exp(-t*.09));}",
    // ---- 3: Zahnräder ----
    "float gear(vec2 q,float R,float ang){q=rot(ang)*q;float r=length(q),a=atan(q.y,q.x),n=floor(R*28.);float tooth=smoothstep(-.25,.25,cos(a*n))*R*.13;",
    " float d=r-R-tooth;d=max(d,-(r-R*.18));float win=max(abs(r-R*.55)-R*.2,(abs(fract(a*5./6.2832)-.5)-.3)*r);return max(d,-win);}",
    "vec3 gears(vec2 p){float st=floor(uBeat)+smoothstep(0.,.18,fract(uBeat));float rot0=st*.18;vec3 c=vec3(.015,.012,.012);",
    " vec2 g0=vec2(fbm(p*3.+uTime*.2),0.);c+=vec3(.08,.01,0.)*g0.x;",
    " for(int L=0;L<2;L++){float sc=L==0?.55:1.;vec2 pp=p/sc;pp.x=mod(pp.x+uTime*.06*(L==0?-1.:1.)+1.56,3.12)-1.56;float dmin=1e3,rr=1.;",
    "  for(int i=0;i<6;i++){float fi=float(i);vec2 cen=vec2(-1.25+fi*.52,sin(fi*2.1)*.32);float R=.24+.08*h21(vec2(fi,float(L)));float dir=mod(fi,2.)*2.-1.;",
    "   float d=gear(pp-cen,R,dir*rot0/R*.25+fi);if(d<dmin){dmin=d;rr=length(pp-cen)/R;}}",
    "  dmin*=sc;float inside=smoothstep(.002,-.002,dmin);vec3 steel=(L==0?.35:1.)*(vec3(.16,.15,.15)+.05*sin(rr*60.))*(.6+.4*rr);",
    "  vec3 rim=(L==0?vec3(.4,.05,.02):mix(vec3(1.,.2,.05),ACID,step(.5,fract(st*.25))))*exp(-abs(dmin)*90.)*(.5+uKick*1.6);",
    "  c=mix(c,steel,inside)+rim;}",
    // Funken an der Kante, fliegen nach außen
    " for(int k=0;k<14;k++){float fk=float(k);vec2 s=vec2(h21(vec2(fk,floor(uBeat)))-.5,h21(vec2(fk+9.,floor(uBeat)))-.5)*vec2(2.4,1.);float age=fract(uBeat);",
    "  s+=normalize(s+.001)*age*.5;c+=vec3(1.,.6,.2)*.0015/(.0005+dot(p-s,p-s))*(1.-age)*(.3+uKick);}",
    " return c;}",
    // ---- 4: Hochspannung (Blitze zu Melodietönen) ----
    "float bolt(vec2 p,vec2 a,vec2 b,float seed){vec2 ab=b-a;float L=length(ab);float h=clamp(dot(p-a,ab)/(L*L),0.,1.);vec2 n=vec2(-ab.y,ab.x)/L;",
    " float off=(noise(vec2(h*7.,seed+floor(uTime*14.)))+.5*noise(vec2(h*19.,seed*2.+floor(uTime*14.)))-.75)*.45*sin(h*PI)*L;return length(p-(a+ab*h+n*off));}",
    "vec3 voltage(vec2 p){float r=length(p);vec3 c=vec3(.08,.02,.14)*fbm(p*2.5+vec2(uTime*.2,0.))+vec3(.3,.2,1.)*exp(-r*5.)*(.4+uNote);",
    " c+=vec3(.6,.7,1.)*.004/(.001+abs(r-.12));",
    " for(int i=0;i<" + ND + ";i++){if(i>=uN)break;vec4 d=uD[i];float life=exp(-d.z*3.5)*d.w;float b=bolt(p,vec2(0),d.xy,float(i)*3.7+d.x*10.);",
    "  c+=vec3(.55,.6,1.)*life*.0025/(.0004+b*b)+vec3(.4,.2,1.)*life*.02/(.01+b);c+=vec3(1.)*life*.004/(.0006+dot(p-d.xy,p-d.xy));}",
    " for(int k=0;k<3;k++){float a=uTime*.5+float(k)*2.09;vec2 e=vec2(cos(a),sin(a)*.6)*.85;float fl=step(.55,h21(vec2(float(k),floor(uTime*9.))));",
    "  c+=vec3(.3,.4,1.)*fl*.0008/(.0004+pow(bolt(p,vec2(0),e,float(k)*11.),2.));}",
    " return c;}",
    // ---- 5: Fraktal-Schmiede (Menger-Schwamm, der auseinanderfliegt) ----
    "float mg(vec3 p,out float lvl){vec3 id=clamp(floor((p+1.)*1.5),0.,2.)-1.;p-=id*uKick*.35;",
    " p.xy=rot(uTime*.3)*p.xy;p.xz=rot(uTime*.21)*p.xz;float d=sdBox(p,vec3(1.)),s=1.;lvl=0.;",
    " for(int m=0;m<4;m++){vec3 a=mod(p*s,2.)-1.;s*=3.;vec3 r=abs(1.-3.*abs(a));float da=max(r.x,r.y),db=max(r.y,r.z),dc=max(r.z,r.x);float c=(min(da,min(db,dc))-1.)/s;if(c>d){d=c;lvl=float(m)+1.;}}",
    " return d;}",
    "vec3 forge(vec2 p){vec3 ro=uCam,fw=normalize(-ro),rt=normalize(cross(fw,vec3(0,1,0))),up=cross(rt,fw);vec3 rd=normalize(fw*1.5+p.x*rt+p.y*up);",
    " float t=0.,lv,gl=0.;bool hit=false;for(int i=0;i<90;i++){float d=mg(ro+rd*t,lv);gl+=exp(-abs(d)*30.)*.02;if(d<.0015){hit=true;break;}t+=d*.7;if(t>9.)break;}",
    " vec3 c=fire(.35)*exp(-length(p)*1.6)*.35+fire(.6)*gl*(.4+uKick*1.2);",
    " for(int k=0;k<24;k++){float fk=float(k);vec2 s=vec2(h21(vec2(fk,3.))-.5,fract(h21(vec2(fk,7.))+uTime*(.05+.1*h21(vec2(fk,1.))))-.5)*vec2(1.9,1.2);c+=fire(.8)*.00025/(.00012+dot(p-s,p-s));}",   // Glutfunken
    " if(hit){vec3 q=ro+rd*t;float e=.002;vec3 n=normalize(vec3(mg(q+vec3(e,0,0),lv)-mg(q-vec3(e,0,0),lv),mg(q+vec3(0,e,0),lv)-mg(q-vec3(0,e,0),lv),mg(q+vec3(0,0,e),lv)-mg(q-vec3(0,0,e),lv)));",
    "  mg(q,lv);float dif=max(dot(n,normalize(vec3(.5,.8,-.4))),0.);float heat=lv/4.;",
    "  c=vec3(.09,.085,.09)*(.25+dif)*(1.-heat)+fire(heat*(1.1+uKick*.6)+uNote*.2)*heat*1.2+vec3(.8,.9,1.)*pow(max(dot(reflect(rd,n),normalize(vec3(.5,.8,-.4))),0.),40.)*.4;c*=exp(-t*.06);}",
    " return c;}",
    // ---- 6: Schaltkreis ----
    "vec3 circuit(vec2 p){float bar=floor(uBeat/4.);vec2 z=rot(floor(uBeat/16.)*PI*.5)*p*(5.+uKick*.8);z.y+=uTime*1.6;vec2 id=floor(z),f=fract(z)-.5;float h=h21(id);if(h>.5)f.x=-f.x;",
    " vec2 a1=f-.5,a2=f+.5;float d1=abs(length(a1)-.5),d2=abs(length(a2)-.5);float d=min(d1,d2);vec2 a=d1<d2?a1:a2;float ang=atan(a.y,a.x);",
    " float line=smoothstep(.07,.035,d),glowL=exp(-d*14.);float pulse=pow(fract(ang*1.27+h*7.+uTime*(1.5+uKick*3.)),12.);",
    " float mode=mod(bar,2.);vec3 col=mix(ACID,vec3(1.,.15,.6),mode);",
    " vec3 c=vec3(.01,.03,.015)+vec3(.02,.05,.02)*step(.48,max(abs(fract(z.x)-.5),abs(fract(z.y)-.5)));",
    " c+=col*line*(.25+uKick*.4)+col*glowL*.12+vec3(1.)*line*pulse*1.4;",
    " float pad=step(.82,h21(id+3.));c+=pad*(col*smoothstep(.17,.12,length(f))*.8+vec3(1.)*smoothstep(.07,.04,length(f))*uKick);",
    " return c;}",
    // ---- 7: Kernschmelze ----
    "vec3 meltdown(vec2 p){vec3 c=core(p*.85,1.);float r=length(p),a=atan(p.y,p.x);",
    " float rays=pow(noise(vec2(cos(a),sin(a))*5.+uTime*.9),3.)+.5*pow(noise(vec2(cos(a),sin(a))*13.-uTime*1.3),4.);c+=vec3(1.,.22,.04)*pow(rays,1.6)*exp(-r*1.1)*(1.4+uKick*1.8)*smoothstep(.45,.7,r);",
    " float rs=.5+uSK*2.8;c+=mix(fire(1.),ACID,.35)*exp(-abs(r-rs)*25.)*exp(-uSK*2.5)*1.3;",
    " return c;}",
    "void main(){vec2 p=(gl_FragCoord.xy-.5*uRes)/uRes.y;vec3 c;",
    " if(uScene==0)c=core(p,1.);else if(uScene==2)c=pistons(p);else if(uScene==3)c=gears(p);else if(uScene==4)c=voltage(p);else if(uScene==5)c=forge(p);else if(uScene==6)c=circuit(p);else c=meltdown(p);",
    " o=vec4(c,1.);}"
  ].join("\n");

  var POST = COMMON + "\n" + [
    "uniform sampler2D uTex;uniform vec2 uRes,uOff;uniform float uTime,uCA,uFlash,uZoom,uFade,uKal,uEcho,uGlitch,uInv;out vec4 o;",
    "vec3 samp(vec2 uv){return texture(uTex,uv).rgb;}",
    "vec2 kal(vec2 c,float n){float a=atan(c.y,c.x),r=length(c),seg=2.*PI/n;a=abs(mod(a,seg)-seg*.5);return vec2(cos(a),sin(a))*r;}",
    "void main(){vec2 uv=gl_FragCoord.xy/uRes;vec2 asp=vec2(uRes.x/uRes.y,1.);vec2 c=(uv-.5)*asp+uOff;c/=uZoom;",
    // Glitch: Zeilenblöcke springen zur Seite, Farbkanäle vertauscht
    " float tg=floor(uTime*15.),row=floor(uv.y*24.+h21(vec2(tg,1.))*3.);float g=step(1.-uGlitch*.45,h21(vec2(row,tg)));c.x+=g*(h21(vec2(row,tg+3.))-.5)*.3*uGlitch;",
    " vec2 ck=mix(c,kal(c,8.),step(.01,uKal));vec2 u0=c/asp+.5,u1=ck/asp+.5;",
    " vec2 dir=(u0-.5)*(uCA+g*.02);vec3 col=vec3(samp(u0+dir).r,samp(u0).g,samp(u0-dir).b);",
    " col=mix(col,samp(u1),uKal);if(g>0.)col=col.brg;",
    " if(uEcho>0.){for(int i=1;i<4;i++){float fi=float(i);vec3 s=samp((c*(1.+fi*.05))/asp+.5);col=max(col,s*vec3(1.,.35,.2)*(.5-fi*.13)*uEcho);}}",
    " col=1.-exp(-col*1.5);col*=1.-.55*dot(uv-.5,uv-.5)*1.8;",
    " col*=.9+.1*sin(gl_FragCoord.y*2.2);col+=(h21(gl_FragCoord.xy+fract(uTime*7.)*100.)-.5)*.07;",   // Scanlines und Körnung
    " col=mix(col,1.-col,uInv);col=mix(col,vec3(1.),uFlash);col*=uFade;o=vec4(clamp(col,0.,1.),1.);}"
  ].join("\n");

  var ok = false, progScene, progPost, fbo, tex;
  function compile(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  function program(fs, names) {
    var p = gl.createProgram(); gl.attachShader(p, compile(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    var u = {}; names.forEach(function (n) { u[n] = gl.getUniformLocation(p, n); }); return { p: p, u: u };
  }
  function setup() {
    progScene = program(SCENE, ["uRes", "uTime", "uKick", "uNote", "uEnergy", "uProg", "uBeat", "uHue", "uHeat", "uSK", "uScene", "uN", "uD", "uSpec", "uCam"]);
    progPost = program(POST, ["uTex", "uRes", "uOff", "uTime", "uCA", "uFlash", "uZoom", "uFade", "uKal", "uEcho", "uGlitch", "uInv"]);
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

  var SCENES = { intro: 0, aufbau: 0, drop1: 2, rollen: 3, "break": 4, drop2: 5, glitch: 6, finale: 7, outro: 0 };

  /** Blitze aus den Melodietönen (Break) */
  function bolts(t) {
    var D = [], ns = M.notes(Math.max(0, t - 1.2), t + 0.001);
    for (var i = ns.length - 1; i >= 0 && D.length < ND; i--) { var n = ns[i], a = hash(n[3]) * 6.2832, r = 0.45 + hash(n[3] + 4) * 0.45; D.push([Math.cos(a) * r * 1.5, Math.sin(a) * r * 0.85, t - n[0], 0.5 + n[2] * 0.7]); }
    return D;
  }

  /** Logo mit Farbversatz und verrutschten Zeilen */
  function logo(alpha, t, kick) {
    if (alpha <= 0) return;
    var str = "KERNSCHMELZE", size = 112;
    octx.save(); octx.globalAlpha = clamp(alpha, 0, 1); octx.font = size + "px " + FONT; octx.textAlign = "center"; octx.textBaseline = "middle";
    var x = W / 2 + (hash(Math.floor(t * 12)) - 0.5) * 10 * kick, y = H * 0.47, sp = 4 + kick * 14;
    octx.globalCompositeOperation = "lighter";
    octx.fillStyle = "#ff1a00"; octx.fillText(str, x - sp, y);
    octx.fillStyle = "#3cff00"; octx.fillText(str, x + sp, y + 2);
    octx.globalCompositeOperation = "source-over";
    octx.fillStyle = "#fff"; octx.fillText(str, x, y);
    octx.restore();
    var n = 2 + Math.floor(kick * 4);   // Zeilen-Glitch
    for (var k = 0; k < n; k++) {
      var s = Math.floor(t * 10) + k * 7.3, sy = Math.round(y - 60 + hash(s) * 120), sh = 6 + Math.round(hash(s + 2) * 16), dx = Math.round((hash(s + 5) - 0.5) * 90);
      octx.drawImage(out, 0, sy, W, sh, dx, sy, W, sh);
    }
  }

  /** Nummer des letzten Schlags (über den ganzen Track gezählt) */
  function beatIdx(t) { var B = M.BEATS, lo = 0, hi = B.length - 1, r = 0; while (lo <= hi) { var m = (lo + hi) >> 1; if (B[m] <= t) { r = m; lo = m + 1; } else hi = m - 1; } return r; }
  function camForge(t) { var T = t - M.sectionStart("drop2"), a = T * 0.22, d = 3.3 - 0.5 * ease(T / 20); return [Math.sin(a) * d, Math.sin(T * 0.17) * 0.9, -Math.cos(a) * d]; }
  var current = { section: "intro", scene: 0, word: "", flash: 0, kick: 0, inv: 0, glitch: 0, kal: 0, drops: 0 };
  var dry = false;   // nur Zustand berechnen, nichts zeichnen (für schnelle Tests)
  function renderAt(t) {
    t = clamp(t, 0, M.DURATION);
    var a = M.at(t), sec = a.section, scene = SCENES[sec], p = a.progress, T = t - M.sectionStart(sec);
    var note = a.note ? a.note.v * Math.exp(-a.note.since * 5) : 0, k = a.kick;
    var heat = sec === "intro" ? 0.15 + note * 0.25 : sec === "aufbau" ? 0.3 + p * p * 1.1 : sec === "outro" ? 1.2 * Math.exp(-T * 0.35) + 0.05 : 1.3;
    var D = scene === 4 ? bolts(t) : [];
    var drop = a.drop, flash = 0, inv = 0, fade = 1, zoom = 1 + k * (a.hard ? 0.07 : 0.02), ca = 0.003 + k * (a.hard ? 0.016 : 0.004);
    var glitch = sec === "glitch" ? 0.35 + k * 0.65 : sec === "aufbau" ? p * p * 0.5 : a.hard ? k * 0.35 : 0;
    var kal = sec === "finale" ? clamp(k * 1.4, 0, 1) * 0.9 : sec === "drop2" ? clamp(k * 1.2, 0, 1) * 0.5 : 0;
    var echo = sec === "finale" ? 0.65 : sec === "drop2" ? 0.5 : sec === "drop1" || sec === "rollen" ? 0.3 : 0;
    var shake = (a.hard ? 0.025 : sec === "aufbau" ? 0.012 * p : 0) * k, off = [(hash(t * 37.1) - 0.5) * shake * 2, (hash(t * 53.7) - 0.5) * shake * 2];
    if (drop && T < 1) flash = 0.8 * Math.exp(-T * 3.5);
    if (sec === "finale" && a.barInSection % 2 === 1 && a.beat === 0 && a.beatPhase < 0.25) inv = 0.85;   // Farbumkehr, höchstens alle zwei Takte
    if (sec === "intro") fade = ease(t / 2.5);
    fade = Math.min(fade, clamp((M.DURATION - t) / 2.5, 0, 1));

    if (ok && !dry) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, GW, GH); gl.useProgram(progScene.p); var u = progScene.u;
      gl.uniform2f(u.uRes, GW, GH); gl.uniform1f(u.uTime, t); gl.uniform1f(u.uKick, k); gl.uniform1f(u.uNote, note); gl.uniform1f(u.uEnergy, a.energy);
      gl.uniform1f(u.uProg, p); gl.uniform1f(u.uBeat, beatIdx(t) + a.beatPhase); gl.uniform1f(u.uHue, 0); gl.uniform1f(u.uHeat, heat);
      gl.uniform1f(u.uSK, Math.min(a.sinceKick, 5)); gl.uniform1i(u.uScene, scene);
      var DF = new Float32Array(ND * 4); D.forEach(function (d, i) { DF.set(d, i * 4); }); gl.uniform4fv(u.uD, DF); gl.uniform1i(u.uN, D.length);
      gl.uniform1fv(u.uSpec, new Float32Array(M.spec(t))); gl.uniform3fv(u.uCam, camForge(t));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, GW, GH); gl.useProgram(progPost.p); u = progPost.u;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(u.uTex, 0); gl.uniform2f(u.uRes, GW, GH); gl.uniform2fv(u.uOff, off);
      gl.uniform1f(u.uTime, t); gl.uniform1f(u.uCA, ca); gl.uniform1f(u.uFlash, flash); gl.uniform1f(u.uZoom, zoom); gl.uniform1f(u.uFade, fade);
      gl.uniform1f(u.uKal, kal); gl.uniform1f(u.uEcho, echo); gl.uniform1f(u.uGlitch, glitch); gl.uniform1f(u.uInv, inv);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      octx.drawImage(glc, 0, 0, W, H);
    } else if (!dry) { octx.fillStyle = "#050202"; octx.fillRect(0, 0, W, H); }

    var word = "", la = 0;
    if (sec === "intro") la = clamp((t - 2.5) / 1.5, 0, 1) * clamp((M.sectionStart("aufbau") - 0.3 - t) / 1.2, 0, 1);
    if (sec === "outro") la = ease((T - 1) / 1.5) * fade;
    if (la > 0) { logo(la, t, k); word = "KERNSCHMELZE"; }
    current = { section: sec, scene: scene, word: word, flash: flash, kick: k, inv: inv, glitch: glitch, kal: kal, drops: D.length, heat: heat };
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
  var PARTS = { intro: "Reaktorkern", aufbau: "Überhitzung", drop1: "Stampfwerk", rollen: "Zahnräder", "break": "Hochspannung", drop2: "Fraktal-Schmiede", glitch: "Schaltkreis", finale: "Kernschmelze", outro: "Abkühlen" };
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
  var still = M.sectionStart("finale") + 4;
  if (document.fonts && document.fonts.load) document.fonts.load("112px " + FONT).then(function () { if (!running) renderAt(still); }).catch(function () {});
  renderAt(still);
  requestAnimationFrame(frame);

  window.kernschmelze = {
    renderAt: renderAt, get dry() { return dry; }, set dry(v) { dry = !!v; }, get ok() { return ok; }, get state() { return current; }, get frames() { return frames; }, get running() { return running; },
    setTime: function (t) { withSound = false; if (M.playing) M.stop(); offset = clock - t; }, duration: function () { return M.DURATION; }
  };
})();
