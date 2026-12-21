/* NEON RUN – GLSL šejderi */
'use strict';
(function (N) {
  const HEAD = `#version 300 es
precision highp float; precision highp int;
`;
  const NOISE = `
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}
`;
  const VS = HEAD + `
layout(location=0) in vec3 a_pos; layout(location=1) in vec3 a_nrm; layout(location=2) in vec2 a_uv;
layout(location=3) in vec4 i0; layout(location=4) in vec4 i1; layout(location=5) in vec4 i2; layout(location=6) in vec4 i_col; layout(location=7) in vec4 i_par;
uniform mat4 uVP; uniform vec2 uBend; uniform float uMirror;
out vec3 v_w,v_l,v_ln,v_n; out vec2 v_uv; flat out vec4 v_par; out vec4 v_col; flat out vec3 v_s;
void main(){
  vec4 p=vec4(a_pos,1.); vec3 w=vec3(dot(i0,p),dot(i1,p),dot(i2,p));
  vec3 c0=vec3(i0.x,i1.x,i2.x),c1=vec3(i0.y,i1.y,i2.y),c2=vec3(i0.z,i1.z,i2.z);
  vec3 s2=max(vec3(dot(c0,c0),dot(c1,c1),dot(c2,c2)),1e-9);
  vec3 n=a_nrm/s2; v_n=normalize(c0*n.x+c1*n.y+c2*n.z);
  v_s=sqrt(s2); v_l=a_pos*v_s; v_ln=a_nrm; v_w=w; v_uv=a_uv; v_col=i_col; v_par=i_par;
  w.y*=uMirror; float z=max(w.z,0.); w.x+=uBend.x*z*z; w.y+=uBend.y*z*z;
  gl_Position=uVP*vec4(w,1.);
}`;
  const LIGHT = `
uniform vec3 uCam,uFog,uAmb,uGround,uLeft,uRight,uKey,uWinA,uWinB,uFlash; uniform float uFogD,uT,uThumb,uIce; uniform sampler2D uAtlas;
float fogF(float d){d*=uFogD;return 1.-exp(-d*sqrt(d)*1.3);}
vec3 tone(vec3 c){c=1.-exp(-c*1.35);return c*c*(3.-2.*c)*.35+c*.65;}
vec4 tile(vec2 uv,float t,float s){uv=clamp(uv,.02,.98);return texture(uAtlas,(vec2(mod(t,8.),floor(t/8.))+vec2(uv.x*s,1.-uv.y))/8.);}
`;
  const OPAQUE = HEAD + `
in vec3 v_w,v_l,v_ln,v_n; in vec2 v_uv; flat in vec4 v_par; in vec4 v_col; flat in vec3 v_s; out vec4 o;
uniform float uMirror;` + NOISE + LIGHT + `
void main(){
  if(uMirror<0.&&v_w.y<0.)discard;
  vec3 N=normalize(v_n),V=normalize(uCam-v_w),b=v_col.rgb; float emi=v_par.x,p=v_par.z,q=v_par.w; int m=int(v_par.y+.5);
  float dist=length(uCam-v_w),fr=pow(1.-max(dot(N,V),0.),3.); vec3 E=vec3(0.); float spec=.25;
  vec2 suv=abs(v_ln.x)>.6?v_l.zy:abs(v_ln.y)>.6?v_l.xz:v_l.xy;
  if(m==1){ // zgrada sa prozorima
    b*=.55; if(abs(v_ln.y)<.5){ vec2 cs=vec2(1.05+h1(p)*.7,1.25+h1(p+3.)*.8),g=(suv+vec2(50.,v_s.y*.5))/cs,id=floor(g),f=fract(g);
      float h=h2(id+p*17.),fl=h2(vec2(id.y,p)),on=step(.52,h)*step(.18,fl)+step(.86,fl)*.6; vec2 w=fwidth(g); float aa=clamp(1.-max(w.x,w.y)*1.4,0.,1.);
      float r=smoothstep(.14,.2,f.x)*smoothstep(.86,.8,f.x)*smoothstep(.2,.26,f.y)*smoothstep(.8,.74,f.y);
      vec3 wc=mix(uWinA,uWinB,step(.62,h2(id*1.7+p)+h1(p)*.4-.2)); wc=mix(wc,vec3(1.,.86,.62),step(.8,h1(h*91.)));
      float tw=.75+.25*sin(uT*(1.+h*3.)+h*40.); E+=wc*mix(.17,r*on*tw*.85,aa)*(1.-smoothstep(.0,1.,.0));
      float ed=max(abs(suv.x)/(abs(v_ln.x)>.6?v_s.z:v_s.x),0.); if(q>0.){float l=smoothstep(.485-.0,.495,ed);E+=mix(uLeft,uRight,step(.5,h1(p+9.)))*l*q*1.6;}
      b*=.8+.3*step(.5,fract(g.y)); } }
  else if(m==2){ // metalni paneli
    vec2 g=suv*1.1+p; vec2 f=abs(fract(g)-.5),w=fwidth(g); float l=smoothstep(.5-w.x*1.5-.02,.5,f.x)+smoothstep(.5-w.y*1.5-.02,.5,f.y); b*=1.-.45*clamp(l,0.,1.)*clamp(1.-max(w.x,w.y),0.,1.); b*=.86+.28*h2(floor(g)+p); spec=.7; }
  else if(m==3){ vec4 t=tile(v_uv,p,max(q,1.)); E+=t.rgb*b*(.9+.1*sin(v_uv.y*90.+uT*8.)); b*=.12; }
  else if(m==4){ // galaksija
    vec2 g=v_w.xy*2.2+v_l.xy*1.3; float n=fbm(g+uT*.12); vec3 c=mix(vec3(.05,.02,.18),vec3(.55,.18,.85),n*n*1.9)+vec3(.1,.35,.9)*pow(fbm(g*1.9-uT*.1),3.)*2.; vec2 s=v_l.xy*26.; float st=step(.965,h2(floor(s+v_l.zz*13.)))*(.5+.5*sin(uT*4.+h2(floor(s))*20.)); E+=c*.8+st*vec3(1.3); b*=.15; fr*=1.8; }
  else if(m==5){ // lava
    vec2 g=v_l.xy*5.+v_l.z*4.; float n=vn(g+vec2(0,uT*.7))*.6+vn(g*2.3-uT*.5)*.4; float c=smoothstep(.13,.0,abs(n-.5)); E+=vec3(1.7,.45,.05)*c+vec3(.35,.05,0.)*n; }
  else if(m==6){ // led / kristal
    float f=vn(v_l.xy*7.+v_l.z*5.); b=mix(b,vec3(1.),smoothstep(.55,.75,f)*.5); E+=b*(.12+fr*1.1); spec=1.4; }
  else if(m==7){ // hrom / zlato
    vec3 R=reflect(-V,N); float s=.5+.5*sin(R.y*7.+R.x*3.); float h=smoothstep(.15,.95,R.y*.5+.5); vec3 env=mix(uGround*1.4+.05,vec3(1.15),pow(h,2.2))*(.6+.55*s)+uLeft*max(-R.x,0.)*.8+uRight*max(R.x,0.)*.8; o=vec4(0.); b*=env*1.15; E+=b*.45; spec=1.6; }
  else if(m==8){ // elektronska kola
    vec2 g=suv*9.; vec2 id=floor(g),f=fract(g); float h=h2(id+p); float l=h>.5?smoothstep(.12,.04,abs(f.x-.5)):smoothstep(.12,.04,abs(f.y-.5)); float pu=.35+.9*pow(.5+.5*sin(uT*3.-(v_l.y+v_l.x)*7.),6.); E+=mix(uLeft,b*2.5,.75)*l*step(.35,h2(id*3.1))*pu*.55; }
  else if(m==9){ // hologram
    float s=.5+.5*sin(v_w.y*85.-uT*9.); E+=b*(.16+fr*1.9+s*.32); b*=.12; if(fract(v_w.y*14.-uT*1.1)<.13)E*=.25; }
  else if(m==10){ vec2 g=vec2(suv.x*13.,suv.y*13.); g.x+=.5*mod(floor(g.y),2.); vec2 f=fract(g)-.5; float d=length(f*vec2(1.,1.15)+vec2(0,.18)); b*=.55+.75*smoothstep(.62,.3,d); E+=v_col.rgb*smoothstep(.07,.0,abs(d-.52))*.7; spec=.9; }
  else if(m==11){ b*=.25; E+=mix(uLeft,uRight,.5+.5*N.x)*fr*1.7; spec=.05; }
  else if(m==12){ float y=fract(v_l.y*2.6+.1); vec3 c=mix(vec3(1.,.2,.55),vec3(1.,.72,.2),clamp(v_l.y*1.6+.5,0.,1.)); float l=smoothstep(.0,.06,y)*smoothstep(.62,.56,y); E+=c*l*.75*step(.02,abs(v_ln.z)+abs(v_ln.x)); b*=.4; }
  else if(m==13){ // glitch
    float bl=h2(floor(vec2(v_l.y*16.,uT*9.))),b2=h2(floor(vec2(v_l.x*12.+uT*3.,v_l.y*22.))); E+=mix(vec3(0.,1.,.8),vec3(1.,.1,.5),step(.5,bl))*(step(.72,b2)*.9+fr*1.2+.06); b*=.4; if(bl>.95)discard; }
  else if(m==14){ // upozoravajuće pruge / ševroni: p=+1 skok, -1 klizanje, 0 zid
    vec2 u=v_l.xy; float a=p==0.?u.x+u.y:abs(fract(u.x*1.0+.5)-.5)*1.5-u.y*p*1.; float s=fract(a*(p==0.?1.7:2.2)-uT*(p==0.?0.:.9)); float k=smoothstep(.0,.05,s)*smoothstep(.55,.5,s); E+=v_col.rgb*k*emi*step(.5,abs(v_ln.z)); b=mix(vec3(.05),v_col.rgb,k); emi=.12; }
  else if(m==15){ // krov / crep
    float s=abs(fract(suv.x*2.4)-.5); b*=.6+.8*s; }
  vec3 L=normalize(vec3(.25,.85,-.55)); float nl=max(dot(N,L),0.);
  vec3 lit=mix(uGround,uAmb,N.y*.5+.5)*1.25+uKey*nl+uLeft*max(-N.x,0.)*.55+uRight*max(N.x,0.)*.55;
  {vec3 d=v_w-vec3(0.,1.,-.6);d.x*=.35;lit+=vec3(.62,.66,.72)*exp(-dot(d,d)*.42)*(1.-uThumb);}
  vec3 H=normalize(L+V); vec3 c=b*lit+spec*pow(max(dot(N,H),0.),28.)*uKey+(uLeft*max(-N.x,0.)+uRight*max(N.x,0.))*fr*.7;
  if(m!=3&&m!=14)c+=v_col.rgb*emi; c+=E;
  c=mix(c,vec3(.75,.95,1.)*(dot(c,vec3(.4))+.25),uIce*v_col.a*0.);
  if(v_col.a<1.){ if(h2(gl_FragCoord.xy*.5+uT)>v_col.a)discard; }
  float f=fogF(dist); c=mix(c,uFog,f*(1.-.0*uThumb)); c+=uFlash*.0;
  o=vec4(uThumb>0.?tone(c):c,1.);
}`;
  const ADD = HEAD + `
in vec3 v_w,v_l,v_ln,v_n; in vec2 v_uv; flat in vec4 v_par; in vec4 v_col; flat in vec3 v_s; out vec4 o;
uniform float uMirror;` + NOISE + LIGHT + `
void main(){
  if(uMirror<0.&&v_w.y<0.)discard;
  vec3 c=v_col.rgb*v_col.a*max(v_par.x,0.); float p=v_par.z,q=v_par.w; int m=int(v_par.y+.5); vec2 u=v_uv*2.-1.;
  if(m==1){ float d=length(u); c*=pow(max(1.-d,0.),2.2)*1.6; }
  else if(m==2){ float x=abs(u.x); c*=exp(-x*x*22.)*1.8+exp(-x*x*3.5)*.4*(1.-x); c+=v_col.a*v_par.x*exp(-x*x*120.)*.9; }
  else if(m==3){ vec4 t=tile(v_uv,p,max(q,1.)); c*=t.rgb*(.8+.2*sin(v_w.y*30.+uT*7.)); }
  else if(m==4){ // energetsko polje
    vec2 g=v_l.xy*3.4; g.x+=.5*mod(floor(g.y),2.); vec2 f=abs(fract(g)-.5); float e=smoothstep(.36,.5,max(f.x,f.y)); float n=vn(v_l.xy*3.+vec2(0,uT*2.5)); vec2 d=abs(u); float bd=smoothstep(.8,1.,max(d.x,d.y)); c*=.22+e*.8+bd*1.3+smoothstep(.55,.8,n)*.7; }
  else if(m==5){ float d=length(u); c*=smoothstep(.14,.0,abs(d-.84+.0*p))*1.2+smoothstep(.45,.0,abs(d-.84))*.22; }
  else if(m==6){ // trag napada na traci
    float s=fract(v_l.z*.35*p-uT*1.6+abs(u.x)*.35); float e=smoothstep(.86,.97,abs(u.x)); c*=e*1.1+smoothstep(.0,.1,s)*smoothstep(.5,.4,s)*.5+.10; }
  else if(m==7){ // električni luk
    float y=u.y+(.55*(vn(vec2(v_l.x*3.+p*9.,uT*17.))-.5)+.35*(vn(vec2(v_l.x*9.+p,uT*31.))-.5))*2.*(1.-u.x*u.x*.6); c*=smoothstep(.13,.0,abs(y))*1.9+smoothstep(.6,.0,abs(y))*.28; }
  else if(m==8){ c*=smoothstep(1.,.2,abs(u.x))*(v_uv.y)*1.2; }
  else if(m==9){ float d=length(u*vec2(.55,1.)); c*=pow(max(1.-d,0.),1.4); }
  else if(m==10){ vec2 g=abs(fract(v_l.xy*1.2)-.5); c*=smoothstep(.44,.5,max(g.x,g.y))+.06; }
  else if(m==11){ vec3 V=normalize(uCam-v_w); c*=pow(1.-abs(dot(normalize(v_n),V)),2.)*1.5+.09; }
  float f=1.-fogF(length(uCam-v_w)*(v_par.y==1.?.7:.85)); c*=f;
  if(uThumb>0.){c=tone(c);o=vec4(c,max(c.r,max(c.g,c.b)));}else o=vec4(c,0.);
}`;
  const ROADV = HEAD + `
layout(location=0) in vec3 a_pos; uniform mat4 uVP; uniform vec2 uBend; out vec3 v_w;
void main(){vec3 w=a_pos;v_w=w;float z=max(w.z,0.);w.x+=uBend.x*z*z;w.y+=uBend.y*z*z;gl_Position=uVP*vec4(w,1.);}`;
  const ROADF = HEAD + `
in vec3 v_w; out vec4 o; uniform float uDist,uGateZ,uMir,uPulse,uHot; uniform int uA,uB; uniform vec3 uTint;` + NOISE + LIGHT + `
float ln(float x,float w){float a=fwidth(x);return smoothstep(w+a,w,abs(x));}
void main(){
  float x=v_w.x,z=v_w.z+uDist,ax=abs(x); int s=v_w.z>uGateZ?uB:uA; float dist=length(uCam-v_w);
  bool road=ax<3.15; vec3 side=x<0.?uLeft:uRight,c=vec3(.02),E=vec3(0.); float re=.3; vec2 P=vec2(x,z);
  float ap=clamp(1.-fwidth(z)*.5,0.,1.);
  if(s==0||s==3){ float n=fbm(P*vec2(.7,.35)); c=mix(uGround*.55,uGround*.85,vn(P*9.)*ap)*(road?1.:.75)+vec3(.012,.012,.02); re=.2+.5*smoothstep(.45,.62,n);
    if(road){ float d=ln(ax-1.,.035)*step(fract(z/6.),.5); E+=(s==0?vec3(.55,.75,1.):vec3(1.,.6,.8))*d*.55; if(s==3){float cz=mod(z,60.); float cw=step(cz,4.)*step(.5,fract(x*1.25))*step(ax,2.95); c=mix(c,vec3(.5,.42,.52),cw*.55);} }
    else { vec2 t=abs(fract(P*vec2(.8,.8))-.5); c*=1.5-.8*smoothstep(.45,.5,max(t.x,t.y))*ap; re*=.6; }
    E+=side*ln(ax-3.15,.05)*1.9; E+=side*exp(-abs(ax-3.15)*2.6)*.16; E+=side*ln(ax-3.15,.09)*pow(.5+.5*sin(z*.2618-uT*7.),14.)*2.5; }
  else if(s==1){ vec2 g=P*vec2(.5,.25)+vec2(.5,0.); vec2 f=abs(fract(g)-.5); float h=h2(floor(g)); c=vec3(.075,.085,.09)*(.7+.6*h)*(1.-.6*max(smoothstep(.47,.5,f.x),smoothstep(.485,.5,f.y))); re=.18+.25*h;
    if(road){E+=vec3(1.,.55,.12)*ln(ax-1.,.03)*.45*step(fract(z/3.),.6);} float hz=step(.5,fract((x+z)*.9)); c=mix(c,mix(vec3(.02),vec3(.8,.42,.05),hz)*.55,step(3.0,ax)*step(ax,3.4)*ap); E+=side*ln(ax-3.5,.05)*1.8; float dz=mod(z,6.)-3.; E+=vec3(.3,1.,.85)*smoothstep(.09,.05,length(vec2(ax-2.98,dz)))*pow(.5+.5*sin(z*.5236-uT*9.),6.)*4.; }
  else if(s==2){ float n=fbm(P*.8),k=abs(vn(P*vec2(.9,.6)+n*1.5)-.5); float cr=smoothstep(.035,.0,k); c=mix(vec3(.13,.075,.05),vec3(.26,.15,.09),n)*(.8+.4*vn(P*6.)); re=.04; E+=mix(vec3(1.,.35,.05),vec3(.6,1.,.1),step(.6,vn(P*.05)))*cr*(.35+.5*sin(uT*2.+z*.3)*.5)*ap*.9;
    if(road){c*=.62;float d=ln(ax-1.,.045)*step(fract(z/6.),.5)*step(.35,vn(P*2.5)); c+=vec3(.62,.5,.36)*d*.8;} E+=side*ln(ax-3.15,.05)*1.1*step(.3,vn(vec2(z*.6,3.))); }
  else if(s==4){ vec2 f=abs(fract(P*vec2(.5,.5)+vec2(.5,0.))-.5); vec2 w=fwidth(P)*.5; float g=max(smoothstep(.5-w.x-.02,.5,f.x),smoothstep(.5-w.y-.02,.5,f.y)); c=uGround*.35; re=.42; float wv=pow(.5+.5*sin(z*.1309-uT*4.+ax*.4),8.); E+=mix(uLeft,uRight,.5+.5*sin(z*.0524+x*.3))*g*(.16+wv*1.1)*ap; float h=h2(floor(P*.5+vec2(.5,0.))+floor(uT*1.5)); E+=uRight*step(.965,h)*.32; if(road)E+=vec3(.8)*ln(ax-1.,.03)*.5; else {c*=.3;} E+=side*ln(ax-3.15,.06)*2.4; }
  else { vec2 g=P*vec2(.5,.3333)+vec2(.5,0.); vec2 f=abs(fract(g)-.5); float h=h2(floor(g)); c=vec3(.21,.25,.32)*(.75+.35*h)*(1.-.7*max(smoothstep(.47,.5,f.x),smoothstep(.48,.5,f.y))); re=.24; if(road)E+=vec3(.4,.75,1.)*ln(ax-1.,.03)*.6*step(fract(z/4.),.65); E+=side*ln(ax-3.15,.07)*1.7; float dz=mod(z,12.)-6.; E+=vec3(1.,.6,.2)*step(abs(dz),.12)*step(3.35,ax)*step(ax,4.2)*1.6; }
  vec3 glow=uLeft*exp(-abs(x+4.2)*.55)+uRight*exp(-abs(x-4.2)*.55); c+=c*glow*1.3+glow*.018;
  c+=c*uTint*exp(-length(v_w-vec3(0.,0.,4.))*.12)*2.; E*=1.+uPulse*1.2; E+=vec3(1.,.12,.2)*uHot*(ln(ax-3.15,.2)+.0)*.8;
  {vec3 vd=normalize(uCam-v_w);re*=mix(1.,.34,smoothstep(.12,.62,vd.y));} float a=1.-re*uMir; if(uMir<.5)c+=glow*re*.16*(.6+.4*vn(vec2(x*5.,1.)));
  c+=E; float f=fogF(dist); c=mix(c,uFog,f); a=mix(a,1.,f); o=vec4(c,a);
}`;
  const FSQ = HEAD + `out vec2 v_u; void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);v_u=p;gl_Position=vec4(p*2.-1.,.9999,1.);}`;
  const SKY = HEAD + `
in vec2 v_u; out vec4 o; uniform float uHor,uAsp,uMix,uSx,uTr; uniform int uA,uB; uniform vec3 uFog2;` + NOISE + LIGHT + `
float stars(vec2 p,float d){vec2 g=p*d,i=floor(g),f=fract(g)-.5;float h=h2(i);vec2 k=vec2(h1(h*7.)-.5,h1(h*13.)-.5)*.7;return smoothstep(.09,.0,length(f-k))*step(.86,h)*(.5+.5*sin(uT*(1.+h*4.)+h*60.));}
float sil(float x,float k,float s){float i=floor(x*k),h=h1(i+s);return h*h+.25*step(.8,h1(i*3.+s))*step(.45,fract(x*k))*step(fract(x*k),.55);}
vec3 city(vec2 p,vec3 c,float k,float s,float hh,vec3 dark,vec3 wa,vec3 wb,float amt){float H=(.25+sil(p.x+s,k,s))*hh;if(p.y<H){vec2 g=vec2((p.x+s)*k*7.,p.y*130.),id=floor(g),f=fract(g);float w=step(.62,h2(id+s))*step(.25,f.x)*step(.3,f.y);c=mix(c,dark,amt)+mix(wa,wb,step(.5,h1(floor((p.x+s)*k)+s)))*w*.34*amt*smoothstep(.0,.05,p.y+.02);}return c;}
vec3 sky(int s,vec2 p,vec3 fg){
  float y=max(p.y,0.); vec3 c;
  if(s==0){ c=mix(fg*1.3,vec3(.018,.014,.07),smoothstep(0.,.75,y)); c+=vec3(.55,.08,.42)*exp(-y*7.)*.55; c+=stars(p,26.)*smoothstep(.2,.6,y);
    vec2 q=p-vec2(.26,.62); float d=length(q); c+=vec3(.35,.75,1.)*smoothstep(.135,.13,d)*(.35+.3*vn(q*22.))+vec3(.15,.4,.8)*exp(-d*7.)*.4; float rg=abs(length(q*mat2(.92,.39,-1.6,3.7))-.23); c+=vec3(1.,.35,.75)*smoothstep(.02,.0,rg)*.55*step(.0,q.y*.92+.05+step(.13,d));
    c=city(p,c,9.,3.,.30,vec3(.045,.03,.13),uWinA,uWinB,.75); c=city(p,c,6.,8.,.20,vec3(.03,.018,.085),uWinB,uWinA,1.); }
  else if(s==1){ float d=length(p-vec2(0.,.06)); c=fg+vec3(.05,.5,.42)*exp(-d*5.)*.5+vec3(1.,.55,.15)*exp(-d*16.)*.35; }
  else if(s==2){ float n=fbm(p*vec2(2.,5.)+vec2(uT*.02,0.)); c=mix(vec3(.72,.27,.10),vec3(.13,.05,.065),smoothstep(0.,.8,y+n*.25-.1)); float d=length(p-vec2(-.18,.24)); c+=vec3(1.,.62,.28)*(smoothstep(.15,.142,d)*.75+exp(-d*4.5)*.55); c=mix(c,vec3(.36,.14,.08),smoothstep(.5,.75,fbm(p*vec2(1.5,9.)+uT*.03))*.55);
    float k=7.,i=floor((p.x+4.)*k),h=h1(i+2.),H=(.1+h*.9*step(.35,h))*.27; float t=(fract((p.x+4.)*k)-.5)*(h1(i)-.5)*.13; if(p.y<H+t+vn(p*40.)*.02)c=mix(c,vec3(.17,.065,.05),.8); }
  else if(s==3){ c=mix(vec3(.78,.16,.42),vec3(.05,.022,.15),smoothstep(-.05,.72,y)); c+=stars(p,24.)*smoothstep(.35,.7,y); vec2 q=p-vec2(0.,.27); float d=length(q); float st=step(.0,q.y)+step(.45,fract(q.y*26.)); vec3 sc=mix(vec3(1.,.2,.5),vec3(1.,.78,.32),clamp(q.y*2.2+.5,0.,1.)); c=mix(c,sc*1.25,smoothstep(.235,.231,d)*min(st,1.)); c+=vec3(1.,.3,.5)*exp(-d*4.)*.33;
    float fj=.23-pow(abs(p.x+.02)*.62,.8)*.5+vn(p*30.)*.006; if(p.y<fj){c=mix(vec3(.14,.045,.22),vec3(.32,.1,.34),smoothstep(.2,.0,p.y)); if(p.y>.145+vn(vec2(p.x*40.,1.))*.03)c=vec3(.95,.78,.92);} c+=vec3(1.,.55,.75)*smoothstep(.6,.85,fbm(p*vec2(1.4,10.)+uT*.02))*.22; c=city(p,c,11.,5.,.085,vec3(.10,.03,.15),uWinA,uWinB,1.); }
  else if(s==4){ float a=atan(p.x,p.y-.28),r=length(p-vec2(0.,.28)); c=mix(vec3(.24,.10,.52),vec3(.035,.018,.13),smoothstep(0.,.9,r)); float ry=.5+.5*sin(a*12.+uT*.35+sin(r*9.-uT)*.6); c+=mix(uLeft,uRight,.5+.5*sin(a*3.-uT*.4))*pow(ry,5.)*.2*smoothstep(.0,.35,r); float rn=fract(log(r+.02)*2.3-uT*.18); c+=uLeft*smoothstep(.05,.0,abs(rn-.5))*.45*smoothstep(1.4,.2,r); c+=vec3(.9,.85,1.)*exp(-r*9.)*1.5; vec2 g=abs(fract(p*9.+vec2(uT*.05,0.))-.5); c+=uRight*smoothstep(.485,.5,max(g.x,g.y))*.12; }
  else { c=vec3(.008,.011,.028); float n=fbm(p*2.2+3.); c+=vec3(.12,.2,.5)*pow(n,3.)*1.9+vec3(.42,.16,.32)*pow(fbm(p*1.7+9.),4.)*2.4; c+=stars(p,30.)+stars(p+3.,52.)*.6; vec2 q=p-vec2(.34,.44); float d=length(q),R=.31; if(d<R){vec3 nn=vec3(q/R,sqrt(max(1.-d*d/R/R,0.)));float l=max(dot(nn,normalize(vec3(-.75,.45,.45))),0.);float b=fbm(vec2(nn.x*2.+uT*.01,nn.y*6.)+fbm(nn.xy*4.));c=mix(vec3(.07,.22,.45),vec3(.85,.78,.62),smoothstep(.35,.7,b))*(l*1.25+.015);} c+=vec3(.25,.55,1.)*exp(-max(d-R,0.)*16.)*.5*smoothstep(-.4,.5,dot(normalize(q),vec2(-.75,.45))); }
  return mix(fg,c,smoothstep(-.02,.10,p.y+.03)*.85+.15);
}
void main(){ vec2 p=vec2((v_u.x*2.-1.)*uAsp*.55+uSx,(v_u.y*2.-1.-uHor)*.55); p.y=abs(p.y); vec3 c=uMix<.999?sky(uA,p,uFog):vec3(0.); if(uMix>.001)c=mix(c,sky(uB,p,uFog2),uMix); o=vec4(c,1.); }`;
  const DOWN = HEAD + `in vec2 v_u;out vec4 o;uniform sampler2D uTex;uniform vec2 uPx;uniform float uTh;
void main(){vec3 c=texture(uTex,v_u+uPx*vec2(-1,-1)).rgb+texture(uTex,v_u+uPx*vec2(1,-1)).rgb+texture(uTex,v_u+uPx*vec2(-1,1)).rgb+texture(uTex,v_u+uPx*vec2(1,1)).rgb;c*=.25;c=min(c,vec3(6.));if(uTh>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(uTh,uTh+.55,l);}o=vec4(c,1.);}`;
  const UP = HEAD + `in vec2 v_u;out vec4 o;uniform sampler2D uTex;uniform vec2 uPx;uniform float uK;
void main(){vec3 c=texture(uTex,v_u).rgb*4.;for(int i=0;i<4;i++){vec2 d=vec2(i<2?1.:-1.,(i&1)==0?1.:-1.);c+=texture(uTex,v_u+uPx*d).rgb*2.;c+=texture(uTex,v_u+uPx*vec2(i==0?1.6:i==1?-1.6:0.,i==2?1.6:i==3?-1.6:0.)).rgb;}o=vec4(c/16.*uK,1.);}`;
  const COMP = HEAD + `in vec2 v_u;out vec4 o;uniform sampler2D uTex,uBloom;uniform float uAb,uT,uVig,uSpeed,uBl,uSat,uHor;uniform vec3 uFl,uEdge;
vec3 tone(vec3 c){c=1.-exp(-c*1.35);return c*c*(3.-2.*c)*.35+c*.65;}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){ vec2 d=v_u-vec2(.5,.5+uHor*.35); float r2=dot(d,d); vec3 c;
  if(uAb>.0005){vec2 k=d*uAb*(r2*2.+.12);c=vec3(texture(uTex,v_u+k).r,texture(uTex,v_u).g,texture(uTex,v_u-k).b);}else c=texture(uTex,v_u).rgb;
  if(uSpeed>.01){vec3 s=c;for(int i=1;i<6;i++)s+=texture(uTex,v_u-d*float(i)*.011*uSpeed*smoothstep(.02,.35,r2)).rgb;c=s/6.;}
  c+=texture(uBloom,v_u).rgb*uBl; c=tone(c); float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,uSat);
  float v=dot(v_u-.5,v_u-.5); c*=1.-uVig*v; c+=uEdge*smoothstep(.12,.5,v); c=mix(c,uFl,max(uFl.r,max(uFl.g,uFl.b))*.45); c+=(h2(gl_FragCoord.xy+fract(uT)*61.)-.5)*.018; o=vec4(c,1.); }`;
  N.SHADERS = { VS, OPAQUE, ADD, ROADV, ROADF, FSQ, SKY, DOWN, UP, COMP };
})(window.NR);
