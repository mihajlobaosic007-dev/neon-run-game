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
  /* Grana račvanja je upisana u x: +512 desna, −512 leva, bez toga osa staze. Okolina (uUp=1) se sama razmiče u stranu.
     Savijanje: ravna koordinata (x, y, put z) → mesto u prostoru po putanji staze (js/path.js).
     Putanja je u teksturi 60 × 9: po tri reda za levu granu, osu i desnu granu, jer kod velikog račvanja svaka grana ide svojim putem. */
  const BEND = `
uniform highp sampler2D uPt; uniform float uZ0,uUp;
float gS=0.; // razmak grana na ovom mestu
vec3 bend(vec3 w,float z,float br){
  float u=(z-uZ0)/4.,c=clamp(u,1.,58.),k=min(floor(c+.5),58.),f=c-k+.5; int i=int(k),b=br==0.?3:br<0.?0:6; vec3 q=vec3(.5*(1.-f)*(1.-f),.5+f-f*f,.5*f*f);
  
#define PT(x,y) texelFetch(uPt,ivec2(x,y),0)
  vec4 p=PT(i-1,b)*q.x+PT(i,b)*q.y+PT(i+1,b)*q.z,r=PT(i-1,b+1)*q.x+PT(i,b+1)*q.y+PT(i+1,b+1)*q.z,t=PT(i-1,b+2)*q.x+PT(i,b+2)*q.y+PT(i+1,b+2)*q.z;
  float s=uUp<.5||br!=0.?br:sign(w.x)*smoothstep(0.,.9,abs(w.x)),cy=cos(t.w),sy=sin(t.w); vec3 X=vec3(cy,0.,-sy),Y=vec3(0.,1.,0.),Z=vec3(sy,0.,cy); float h=0.;
  if(uUp<.5){X=normalize(r.xyz);Y=normalize(t.xyz);Z=cross(X,Y);h=s*r.w;}
  gS=p.w; return p.xyz+X*(w.x+s*p.w)+Y*(w.y+h)+Z*((u-c)*4.+w.z-z);
}
`;
  const INST = `
layout(location=0) in vec3 a_pos; layout(location=1) in vec3 a_nrm; layout(location=2) in vec2 a_uv;
layout(location=3) in vec4 i0; layout(location=4) in vec4 i1; layout(location=5) in vec4 i2; layout(location=6) in vec4 i_col; layout(location=7) in vec4 i_par;
`;
  const VS = HEAD + INST + BEND + `
uniform mat4 uVP; uniform float uMirror,uCamB;
out vec3 v_w,v_l,v_ln,v_n; out vec2 v_uv; flat out vec4 v_par; out vec4 v_col; flat out vec3 v_s; out float v_h;
void main(){
  vec4 p=vec4(a_pos,1.); vec3 w=vec3(dot(i0,p),dot(i1,p),dot(i2,p)); float br=0.; if(abs(w.x)>256.){br=sign(w.x);w.x-=512.*br;}
  vec3 c0=vec3(i0.x,i1.x,i2.x),c1=vec3(i0.y,i1.y,i2.y),c2=vec3(i0.z,i1.z,i2.z);
  vec3 s2=max(vec3(dot(c0,c0),dot(c1,c1),dot(c2,c2)),1e-9);
  vec3 n=a_nrm/s2; v_n=normalize(c0*n.x+c1*n.y+c2*n.z);
  v_s=sqrt(s2); v_l=a_pos*v_s; v_ln=a_nrm; v_w=w; v_uv=a_uv; v_col=i_col; v_par=i_par;
  vec3 q=w; q.y*=uMirror; q=bend(q,uUp>.5&&v_s.z<14.?i2.w:w.z,br); v_h=q.y; if(uUp<.5)v_w.x+=(br-uCamB)*gS; // zgrade se ne krive, dugi zidovi i staza da
  gl_Position=uVP*vec4(q,1.);
}`;
  const LIGHT = `
uniform vec3 uCam,uFog,uAmb,uGround,uLeft,uRight,uKey,uWinA,uWinB,uFlash; uniform float uFogD,uT,uThumb,uUp,uGy; uniform sampler2D uAtlas;
float fogF(float d){d*=uFogD;return 1.-exp(-d*sqrt(d)*1.3);}
vec3 tone(vec3 c){c=1.-exp(-c*1.35);return c*c*(3.-2.*c)*.35+c*.65;}
vec4 tile(vec2 uv,float t,float s){uv=clamp(uv,.02,.98);return texture(uAtlas,(vec2(mod(t,8.),floor(t/8.))+vec2(uv.x*s,1.-uv.y))/vec2(8.,16.));}
`;
  const OPAQUE = HEAD + `
in vec3 v_w,v_l,v_ln,v_n; in vec2 v_uv; flat in vec4 v_par; in vec4 v_col; flat in vec3 v_s; in float v_h; out vec4 o;
uniform float uMirror;` + NOISE + LIGHT + `
void main(){
  if(uMirror<0.&&v_w.y<0.)discard; if(uUp>.5&&v_h<uGy)discard;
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
  else if(m==16){ // tkanina: gusto tkanje i šav
    vec2 g=suv*46.; float w=sin(g.x*3.14)*sin(g.y*3.14),a=clamp(1.-fwidth(g.x)*.8,0.,1.); b*=.86+.22*w*a+.1*vn(suv*9.+p); E+=v_col.rgb*fr*.22; spec=.05; }
  else if(m==17){ // oklop: ploče, zavrtnji, izgrebane ivice
    vec2 g=suv*vec2(5.5,4.6)+p*.37; g.x+=.5*mod(floor(g.y),2.); vec2 f=abs(fract(g)-.5); float e=max(f.x,f.y),h=h2(floor(g)+p),a=clamp(1.-fwidth(g.x)*1.5,0.,1.); b*=(.84+.3*h)*(1.-.5*smoothstep(.45,.49,e)*a); b+=vec3(.16)*smoothstep(.4,.44,e)*smoothstep(.48,.45,e)*a*step(.35,vn(suv*30.)); b*=.8+.35*vn(suv*14.+p); spec=1.1; fr*=1.3; }
  else if(m==18){ // karbon
    vec2 g=suv*30.,i=floor(g); float k=mod(i.x+i.y,2.),a=clamp(1.-fwidth(g.x),0.,1.); vec2 f=fract(g); b*=mix(1.,k>.5?.6+.7*f.x:.6+.7*f.y,a); spec=1.7; E+=mix(uLeft,uRight,.5+.5*N.x)*fr*.35; }
  else if(m==19){ // prelivajuća boja
    float k=dot(N,V)*1.6+v_l.y*.9+uT*.12; vec3 c=.5+.5*cos(6.283*(k+vec3(0.,.33,.67))); b=mix(b,c,.72); E+=c*(.16+fr*.9); spec=1.5; }
  else if(m==20){ // toksična sluz
    float n=vn(v_l.xy*8.+vec2(0.,uT*.9))+.5*vn(v_l.xy*17.-uT*.6),d=smoothstep(.72,.95,n); b*=.55+.6*n; E+=v_col.rgb*(d*1.5+fr*.8+.06); spec=1.9; }
  else if(m==21){ // stari beton i mahovina
    float n=fbm(suv*.55+p),k=abs(vn(suv*.9+n*2.+p)-.5); b*=.62+.6*vn(suv*3.3+p); b*=1.-.55*smoothstep(.035,.0,k); float ms=smoothstep(.42,.72,n+N.y*.35); b=mix(b,vec3(.07,.24,.10)*(.7+.7*vn(suv*7.)),ms*q); spec=.08; }
  else if(m==22){ // ledeni blok
    float n=fbm(suv*1.4+p),k=smoothstep(.05,.0,abs(vn(suv*1.6+p)-.5)); b=mix(b*.5,vec3(.62,.80,.95),n*n*.6+max(N.y,0.)*.35); E+=b*(k*.22+fr*.5+.02); spec=1.1; }
  else if(m==23){ // užareni kamen
    vec2 g=suv*.8+p; float n=fbm(g),k=smoothstep(.07,.0,abs(vn(g*1.7+n)-.5)); b*=.5+.7*n; E+=vec3(1.6,.36,.04)*k*(.55+.45*sin(uT*1.6+p+g.y))*(q>0.?q:1.); spec=.12; }
  else if(m==24){ // svetleća cev sa talasom
    float w=pow(.5+.5*sin(v_w.z*.55+p-uT*7.),10.); E+=v_col.rgb*(emi*(.75+.5*w)+pow(max(dot(N,V),0.),3.)*.55)+vec3(w*.35); b*=.1; emi=0.; }
  else if(m==25){ // rešetka / konstrukcija
    vec2 g=suv*.9+p; vec2 f=fract(g)-.5; float d=min(abs(f.x-f.y),abs(f.x+f.y)),e=max(abs(f.x),abs(f.y)); if(d>.09&&e<.4)discard; spec=.5; }
  else if(m==15){ // krov / crep
    float s=abs(fract(suv.x*2.4)-.5); b*=.6+.8*s; }
  vec3 L=normalize(vec3(.25,.85,-.55)); float nl=max(dot(N,L),0.);
  vec3 lit=mix(uGround,uAmb,N.y*.5+.5)*1.25+uKey*nl+uLeft*max(-N.x,0.)*.55+uRight*max(N.x,0.)*.55;
  {vec3 d=v_w-vec3(0.,1.,-.6);d.x*=.35;lit+=vec3(.62,.66,.72)*exp(-dot(d,d)*.42)*(1.-uThumb);}
  vec3 H=normalize(L+V); vec3 c=b*lit+spec*pow(max(dot(N,H),0.),28.)*uKey+(uLeft*max(-N.x,0.)+uRight*max(N.x,0.))*fr*.7;
  if(m!=3&&m!=14)c+=v_col.rgb*emi; c+=E;
  
  if(v_col.a<1.){ if(h2(gl_FragCoord.xy*.5+uT)>v_col.a)discard; }
  float f=fogF(dist); if(uUp>.5)f=max(f,.86*smoothstep(-4.,-34.,v_h)); c=mix(c,uFog,f);
  o=vec4(uThumb>0.?tone(c):c,1.);
}`;
  const ADD = HEAD + `
in vec3 v_w,v_l,v_ln,v_n; in vec2 v_uv; flat in vec4 v_par; in vec4 v_col; flat in vec3 v_s; in float v_h; out vec4 o;
uniform float uMirror;` + NOISE + LIGHT + `
void main(){
  if(uMirror<0.&&v_w.y<0.)discard; if(uUp>.5&&v_h<uGy)discard;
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
  const ROADV = HEAD + INST + BEND + `
uniform mat4 uVP; out vec3 v_w; out float v_c; flat out vec4 v_par; flat out vec4 v_col;
void main(){vec4 p=vec4(a_pos,1.);vec3 w=vec3(dot(i0,p),dot(i1,p),dot(i2,p));float br=0.; if(abs(w.x)>256.){br=sign(w.x);w.x-=512.*br;} v_w=w;v_par=i_par;v_col=i_col;vec3 q=bend(w,w.z,br);v_c=br==0.?1.:br*w.x+gS;gl_Position=uVP*vec4(q,1.);}`;
  /* v_par: svet, leva ivica, desna ivica, posebno (1 arena) | v_col: boja naglaska, a = jačina odsjaja */
  const ROADF = HEAD + `
in vec3 v_w; in float v_c; flat in vec4 v_par; flat in vec4 v_col; out vec4 o; uniform float uDist,uMir,uPulse,uHot; uniform vec3 uTint;` + NOISE + LIGHT + `
float ln(float x,float w){float a=fwidth(x);return smoothstep(w+a,w,abs(x));}
void main(){
  if(v_c<0.)discard; // dok se grane još preklapaju, svaka crta samo svoju stranu
  float x=v_w.x,z=v_w.z+uDist,ax=abs(x); int s=int(v_par.x+.5); float dist=length(uCam-v_w); bool road=v_par.w<.5;
  float ed=min(x-v_par.y,v_par.z-x); vec3 side=x<0.?uLeft:uRight,c=vec3(.02),E=vec3(0.); float re=.3; vec2 P=vec2(x,z); float ap=clamp(1.-fwidth(z)*.5,0.,1.);
  if(s==0){ float n=fbm(P*vec2(.7,.35)); c=mix(vec3(.028,.036,.10),vec3(.05,.07,.18),vn(P*9.)*ap); re=.26+.4*smoothstep(.42,.62,n); vec2 g=abs(fract(P*vec2(.5,.125)+vec2(.5,0.))-.5); c*=1.-.5*smoothstep(.485,.5,max(g.x,g.y))*ap; E+=vec3(.45,.8,1.)*ln(ax-1.,.03)*step(fract(z/6.),.5)*.7; float v=abs(fract(x*.5+.5)-.5)*2.; E+=side*.5*smoothstep(.06,.0,abs(fract(z/18.-uT*.5)-.04-v*.03))*ap; }
  else if(s==1){ vec2 g=P*vec2(.5,.25)+vec2(.5,0.); vec2 f=abs(fract(g)-.5); float h=h2(floor(g)); c=vec3(.085,.09,.095)*(.65+.7*h)*(1.-.6*max(smoothstep(.47,.5,f.x),smoothstep(.485,.5,f.y))); vec2 b2=abs(fract(P*vec2(1.,1.)+.5)-.5); c*=.9+.25*step(.42,max(b2.x,b2.y))*step(.6,h); re=.18+.25*h; E+=vec3(1.,.55,.12)*ln(ax-1.,.03)*.5*step(fract(z/3.),.6); float hz=step(.5,fract((x+z)*.9)); c=mix(c,mix(vec3(.02),vec3(.8,.42,.05),hz)*.6,step(ed,.3)*ap); }
  else if(s==2){ float n=fbm(P*.8),k=abs(vn(P*vec2(.9,.6)+n*1.5)-.5),cr=smoothstep(.03,.0,k); c=mix(vec3(.12,.14,.135),vec3(.24,.26,.235),n)*(.75+.45*vn(P*6.)); float ms=smoothstep(.5,.68,fbm(P*.45+4.)); c=mix(c,vec3(.04,.17,.07)*(.6+.8*vn(P*11.)),ms); c*=1.-.6*cr*ap; E+=vec3(.25,1.,.55)*cr*step(.62,vn(P*.12))*(.4+.4*sin(uT*1.7+z*.2))*ap; re=.05+.22*smoothstep(.55,.4,n); c+=vec3(.55,.6,.45)*ln(ax-1.,.045)*step(fract(z/6.),.5)*step(.4,vn(P*2.5))*.55; }
  else if(s==3){ vec2 g=P*vec2(1.,.5); g.x+=.5*mod(floor(g.y),2.); vec2 f=abs(fract(g)-.5); float h=h2(floor(g)); c=vec3(.13,.06,.15)*(.75+.45*h)*(1.-.5*smoothstep(.46,.5,max(f.x,f.y))*ap); re=.22+.4*smoothstep(.45,.6,fbm(P*.5)); E+=vec3(1.,.6,.8)*ln(ax-1.,.03)*.55*step(fract(z/6.),.5); float cz=mod(z,72.),cw=step(cz,4.)*step(.5,fract(x*1.25)); c=mix(c,vec3(.55,.45,.55),cw*.6*step(.3,ed)); float pt=smoothstep(.10,.04,length(fract(P*1.3)-.5-.25*vec2(h2(floor(P*1.3)),.3)))*step(.9,h2(floor(P*1.3)+7.)); c=mix(c,vec3(1.,.55,.75),pt*ap*.8); }
  else if(s==4){ vec2 f=abs(fract(P*vec2(.5,.5)+vec2(.5,0.))-.5),w=fwidth(P)*.5; float g=max(smoothstep(.5-w.x-.015,.5,f.x),smoothstep(.5-w.y-.015,.5,f.y)); c=vec3(.015,.045,.20)+vec3(.02,.05,.14)*h2(floor(P*.5+vec2(.5,0.))); re=.4; float wv=pow(.5+.5*sin(z*.1309-uT*4.+ax*.4),8.); E+=mix(vec3(.1,.7,1.),uRight,.5+.5*sin(z*.0524+x*.3))*g*(.2+wv*1.1)*ap; float h=h2(floor(P*.5+vec2(.5,0.))+floor(uT*1.5)); E+=vec3(.1,.55,1.)*step(.955,h)*.35; }
  else if(s==5){ vec2 g=P*vec2(.5,.3333)+vec2(.5,0.),f=abs(fract(g)-.5); float h=h2(floor(g)); c=vec3(.20,.24,.31)*(.72+.4*h)*(1.-.7*max(smoothstep(.47,.5,f.x),smoothstep(.48,.5,f.y))); vec2 q=abs(fract(g*vec2(4.,4.))-.5); c*=1.-.25*step(.75,h)*smoothstep(.4,.45,max(q.x,q.y))*ap; re=.24; E+=vec3(.4,.75,1.)*ln(ax-1.,.03)*.6*step(fract(z/4.),.65); }
  else if(s==6){ float n=fbm(P*.7),k=abs(vn(P*vec2(1.1,.7)+n*1.6)-.5); c=mix(vec3(.05,.035,.035),vec3(.13,.09,.08),n)*(.7+.5*vn(P*7.)); vec2 f=abs(fract(P*vec2(.5,.1667)+vec2(.5,0.))-.5); c*=1.-.55*smoothstep(.475,.5,max(f.x,f.y)); E+=vec3(1.5,.32,.03)*smoothstep(.04,.0,k)*(.12+.42*smoothstep(.45,.6,vn(P*.11+uT*.06)))*ap; re=.09; E+=vec3(1.,.6,.15)*ln(ax-1.,.03)*step(fract(z/4.),.55)*.6; }
  else { float n=fbm(P*.6),k=smoothstep(.03,.0,abs(vn(P*vec2(.8,.5)+n)-.5)),k2=smoothstep(.02,.0,abs(vn(P*2.1+9.)-.5)); c=mix(vec3(.04,.11,.22),vec3(.15,.29,.42),n*.8+.2*vn(P*8.)); c+=vec3(.2,.34,.42)*(k*.5+k2*.2)*ap; re=.46; E+=vec3(.7,.95,1.)*ln(ax-1.,.03)*step(fract(z/6.),.5)*.55; c=mix(c,vec3(.46,.58,.70),smoothstep(.6,.72,fbm(P*.35+2.))*.5); }
  if(!road){ vec2 f=abs(fract(P*.25)-.5); c*=.7; E=E*.15+side*smoothstep(.485,.5,max(f.x,f.y))*.35*ap+side*smoothstep(.03,.0,abs(fract(ax*.35-uT*.35)-.5))*.12; re*=.7; }
  E+=side*(ln(ed,.05)*1.2+exp(-ed*3.)*.20);
  vec3 glow=uLeft*exp(-abs(x+4.2)*.55)+uRight*exp(-abs(x-4.2)*.55); c+=c*glow*1.3+glow*.015;
  c+=c*uTint*exp(-length(v_w-vec3(0.,0.,4.))*.16)*.8; E*=1.+uPulse*1.1; E+=vec3(1.,.12,.2)*uHot*ln(ed,.2)*.8+v_col.rgb*v_col.a;
  {vec3 vd=normalize(uCam-v_w);re*=mix(1.,.34,smoothstep(.12,.62,vd.y));} float a=1.-re*uMir; if(uMir<.5)c+=glow*re*.16*(.6+.4*vn(vec2(x*5.,1.)));
  c+=E; float f=fogF(dist); c=mix(c,uFog,f); a=mix(a,1.,f); o=vec4(c,a);
}`;
  const STEN = HEAD + `in float v_c; out vec4 o; void main(){if(v_c<0.)discard;o=vec4(0.);}`;
  const FSQ = HEAD + `out vec2 v_u; void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);v_u=p;gl_Position=vec4(p*2.-1.,.9999,1.);}`;
  const SKY = HEAD + `
in vec2 v_u; out vec4 o; uniform float uMix,uHd,uGA,uGB; uniform int uA,uB; uniform vec3 uFog2,uR,uU,uF,uEye,uOrg; uniform vec2 uTan;` + NOISE + LIGHT + `
float stars(vec2 p,float d){vec2 g=p*d,i=floor(g),f=fract(g)-.5;float h=h2(i);vec2 k=vec2(h1(h*7.)-.5,h1(h*13.)-.5)*.7;return smoothstep(.09,.0,length(f-k))*step(.86,h)*(.5+.5*sin(uT*(1.+h*4.)+h*60.));}
float sil(float x,float k,float s){float i=floor(x*k),h=h1(i+s);return h*h+.25*step(.8,h1(i*3.+s))*step(.45,fract(x*k))*step(fract(x*k),.55);}
vec3 city(vec2 p,vec3 c,float k,float s,float hh,vec3 dark,vec3 wa,vec3 wb,float amt){float H=(.25+sil(p.x+s,k,s))*hh;if(p.y<H){vec2 g=vec2((p.x+s)*k*7.,p.y*130.),id=floor(g),f=fract(g);float w=step(.62,h2(id+s))*step(.25,f.x)*step(.3,f.y);c=mix(c,dark,amt)+mix(wa,wb,step(.5,h1(floor((p.x+s)*k)+s)))*w*.34*amt*smoothstep(.0,.05,p.y+.02);}return c;}
float W(float x){return mod(x+2.827,5.655)-2.827;} // orijentiri (sunce, planeta) stoje na svom mestu i posle punog kruga
vec3 sky(int s,vec2 p,vec3 fg){
  float y=max(p.y,0.); vec3 c;
  if(s==0){ c=mix(fg*1.3,vec3(.018,.014,.07),smoothstep(0.,.75,y)); c+=vec3(.55,.08,.42)*exp(-y*7.)*.55; c+=stars(p,26.)*smoothstep(.2,.6,y);
    vec2 q=vec2(W(p.x-.26),p.y-.62); float d=length(q); c+=vec3(.35,.75,1.)*smoothstep(.135,.13,d)*(.35+.3*vn(q*22.))+vec3(.15,.4,.8)*exp(-d*7.)*.4; float rg=abs(length(q*mat2(.92,.39,-1.6,3.7))-.23); c+=vec3(1.,.35,.75)*smoothstep(.02,.0,rg)*.55*step(.0,q.y*.92+.05+step(.13,d));
    c=city(p,c,9.,3.,.30,vec3(.045,.03,.13),uWinA,uWinB,.75); c=city(p,c,6.,8.,.20,vec3(.03,.018,.085),uWinB,uWinA,1.); }
  else if(s==1){ float d=length(vec2(W(p.x),p.y-.06)); c=fg+vec3(.05,.5,.42)*exp(-d*5.)*.5+vec3(1.,.55,.15)*exp(-d*16.)*.35; }
  else if(s==2){ float n=fbm(p*vec2(1.6,4.)+vec2(uT*.015,0.)); c=mix(vec3(.30,.52,.44),vec3(.05,.10,.13),smoothstep(0.,.8,y+n*.3-.1)); float d=length(vec2(W(p.x+.3),p.y-.42)); c+=vec3(.75,1.,.7)*(smoothstep(.10,.094,d)*.5+exp(-d*3.6)*.34); float ra=vn(vec2(W(p.x+.3)/(y+.35)*4.,uT*.08)); c+=vec3(.4,.65,.4)*pow(ra,3.)*.35*smoothstep(.7,.1,y);
    for(int j=0;j<2;j++){ float k=j==0?5.:3.,i=floor((p.x+4.)*k+float(j)*.4),h=h1(i+2.+float(j)*9.),H=(.12+h*step(.3,h))*(j==0?.42:.30),t=(fract((p.x+4.)*k+float(j)*.4)-.5)*(h1(i)-.5)*.2; if(p.y<H+t+vn(p*34.)*.02-.06*step(.8,fract((p.x+4.)*k+float(j)*.4)))c=mix(c,j==0?vec3(.13,.25,.23):vec3(.055,.125,.115),.85); } }
  else if(s==3){ c=mix(vec3(.78,.16,.42),vec3(.05,.022,.15),smoothstep(-.05,.72,y)); c+=stars(p,24.)*smoothstep(.35,.7,y); vec2 q=vec2(W(p.x),p.y-.27); float d=length(q); float st=step(.0,q.y)+step(.45,fract(q.y*26.)); vec3 sc=mix(vec3(1.,.2,.5),vec3(1.,.78,.32),clamp(q.y*2.2+.5,0.,1.)); c=mix(c,sc*1.25,smoothstep(.235,.231,d)*min(st,1.)); c+=vec3(1.,.3,.5)*exp(-d*4.)*.33;
    float fj=.23-pow(abs(W(p.x+.02))*.62,.8)*.5+vn(p*30.)*.006; if(p.y<fj){c=mix(vec3(.14,.045,.22),vec3(.32,.1,.34),smoothstep(.2,.0,p.y)); if(p.y>.145+vn(vec2(p.x*40.,1.))*.03)c=vec3(.95,.78,.92);} c+=vec3(1.,.55,.75)*smoothstep(.6,.85,fbm(p*vec2(1.4,10.)+uT*.02))*.22; c=city(p,c,11.,5.,.085,vec3(.10,.03,.15),uWinA,uWinB,1.); }
  else if(s==4){ c=mix(vec3(.34,.10,.55),vec3(.02,.015,.10),smoothstep(-.02,.75,y)); c+=vec3(1.,.25,.75)*exp(-y*9.)*.35; c+=stars(p,22.)*smoothstep(.15,.5,y); vec2 q=vec2(W(p.x),p.y-.36); float a=max(abs(q.x)*.866+q.y*.5,-q.y); // trougao na horizontu i niska brda
    c+=mix(vec3(.1,.85,1.),vec3(1.,.3,.85),clamp(q.y*2.+.5,0.,1.))*(smoothstep(.012,.0,abs(a-.17))*1.5+exp(-abs(a-.17)*18.)*.35); c+=vec3(.2,.6,1.)*smoothstep(.17,.165,a)*step(.5,fract(q.y*22.-uT*.25))*.18;
    for(int j=0;j<2;j++){ float k=j==0?3.3:5.1,u=p.x*k+float(j)*3.7,i=floor(u),f=fract(u),h=mix(h1(i+5.+float(j)),h1(i+6.+float(j)),f),H=(.05+h*.2)*(j==0?1.:.62); if(p.y<H){ float sl=h1(i+5.+float(j))>h1(i+6.+float(j))?1.:0.; c=mix(vec3(.10,.03,.24),vec3(.26,.07,.42),sl*.8+.2*step(.5,fract(f*2.+p.y*9.)))*(j==0?1.:.75)+vec3(.5,.2,.9)*smoothstep(.012,.0,H-p.y)*.7; } }
    vec2 g=abs(fract(p*8.+vec2(0.,uT*.04))-.5); c+=vec3(.3,.4,1.)*smoothstep(.488,.5,max(g.x,g.y))*.10*smoothstep(.2,.6,y); }
  else if(s==6){ float n=fbm(p*vec2(1.8,4.)+vec2(uT*.03,-uT*.02)); c=mix(vec3(.62,.17,.05),vec3(.06,.02,.025),smoothstep(0.,.7,y+n*.35-.12)); c+=vec3(1.,.35,.06)*pow(fbm(p*vec2(1.5,5.)-vec2(uT*.02,uT*.05)),3.)*1.3*smoothstep(.75,.1,y); float x=W(p.x-.12),V=.44-abs(x)*.72+vn(vec2(p.x*22.,1.))*.02; V=min(V,.36+vn(vec2(p.x*40.,2.))*.015); // vulkan sa rekama lave
    if(p.y<V){ c=mix(vec3(.10,.03,.025),vec3(.045,.018,.02),p.y*2.); float r=abs(x+.05*sin(p.y*17.)+.02*sin(p.y*43.)); c+=vec3(1.7,.42,.04)*smoothstep(.022,.0,r)*smoothstep(.0,.12,p.y); float r2=abs(x-.14-.07*sin(p.y*13.+1.)); c+=vec3(1.4,.3,.03)*smoothstep(.012,.0,r2)*step(p.y,.24); }
    c+=vec3(1.5,.45,.08)*exp(-length(vec2(x*.8,p.y-.40))*7.)*(.75+.25*sin(uT*2.3)); c=city(p,c,7.,4.,.13,vec3(.05,.015,.015),vec3(1.,.4,.1),vec3(1.,.7,.2),1.); }
  else if(s==7){ c=mix(vec3(.22,.40,.60),vec3(.025,.05,.16),smoothstep(0.,.75,y)); c+=stars(p,28.)*smoothstep(.35,.7,y)*.8; for(int j=0;j<3;j++){ float w=.42+float(j)*.12+.07*sin(p.x*2.2+uT*.16+float(j)*2.)+.05*vn(vec2(p.x*3.+float(j)*7.,uT*.12)); float d=p.y-w; c+=mix(vec3(.15,1.,.65),vec3(.65,.35,1.),clamp(d*4.+.2,0.,1.))*exp(-max(d,0.)*7.)*smoothstep(-.03,.01,d)*(.35+.4*vn(vec2(p.x*26.,uT*.5+float(j))))*(j==0?.9:.55); }
    for(int j=0;j<2;j++){ float k=j==0?2.6:4.2,H=(j==0?.24:.14)*vn(vec2(p.x*k+float(j)*5.,1.))+.10*vn(vec2(p.x*k*3.,3.))+vn(p*50.)*.006; if(p.y<H){ float sn=step(.45,vn(p*vec2(14.,30.))+(H-p.y)*-2.+.35); c=mix(j==0?vec3(.16,.26,.42):vec3(.10,.18,.32),vec3(.50,.64,.80),sn*.75)*(j==0?.85:1.); } } }
  else { c=vec3(.008,.011,.028); float n=fbm(p*2.2+3.); c+=vec3(.12,.2,.5)*pow(n,3.)*1.9+vec3(.42,.16,.32)*pow(fbm(p*1.7+9.),4.)*2.4; c+=stars(p,30.)+stars(p+3.,52.)*.6; vec2 q=p-vec2(.34,.44); float d=length(q),R=.31; if(d<R){vec3 nn=vec3(q/R,sqrt(max(1.-d*d/R/R,0.)));float l=max(dot(nn,normalize(vec3(-.75,.45,.45))),0.);float b=fbm(vec2(nn.x*2.+uT*.01,nn.y*6.)+fbm(nn.xy*4.));c=mix(vec3(.07,.22,.45),vec3(.85,.78,.62),smoothstep(.35,.7,b))*(l*1.25+.015);} c+=vec3(.25,.55,1.)*exp(-max(d-R,0.)*16.)*.5*smoothstep(-.4,.5,dot(normalize(q),vec2(-.75,.45))); }
  return s==5?c:mix(fg,c,smoothstep(-.02,.10,p.y+.03)*.85+.15);
}
/* Tlo duboko ispod staze: P = mesto u svetu, d = daljina */
vec3 land(int s,vec2 P,float d,vec3 fg){
  vec3 c=fg*.5; float a=clamp(1.-d*.004,0.,1.);
  if(s==0){ vec2 g=P/16.,i=floor(g),f=fract(g)-.5; float e=max(abs(f.x),abs(f.y)),h=h2(i); c=vec3(.02,.016,.06)*(.6+h); vec2 w=fract(P*.6)-.5; float on=step(.6,h2(floor(P*.6)))*step(max(abs(w.x),abs(w.y)),.26); c+=mix(uWinA,uWinB,step(.5,h))*on*step(e,.38)*.42*a; float rd=smoothstep(.40,.42,e); float al=abs(f.x)>abs(f.y)?P.y:P.x,sd=abs(f.x)>abs(f.y)?f.x:f.y,ln=abs(sd)-.455; c=mix(c,vec3(.03,.02,.07),rd); float car=step(.72,h2(vec2(floor(al*.16-uT*(sd>0.?1.6:-1.6)),i.x+i.y*7.)))*smoothstep(.3,.0,abs(fract(al*.16-uT*(sd>0.?1.6:-1.6))-.5))*smoothstep(.02,.0,abs(ln)); c+=(sd>0.?vec3(1.,.25,.3):vec3(.8,.95,1.))*car*2.2*a; c+=vec3(1.,.4,.8)*smoothstep(.012,.0,abs(e-.41))*.5*a; }
  else if(s==1){ vec2 g=P/12.,i=floor(g),f=abs(fract(g)-.5); float h=h2(i),e=max(f.x,f.y); c=vec3(.03,.04,.045)*(.5+h)*(1.-.6*smoothstep(.44,.5,e)); c+=vec3(1.,.42,.06)*step(.8,h)*smoothstep(.34,.0,length(f))*(.7+.3*sin(uT*2.+h*30.))*1.4; c+=vec3(.1,.8,.65)*smoothstep(.02,.0,abs(f.x-.47))*step(.5,fract(P.y*.1-uT*.4))*.5*a; }
  else if(s==2){ float n=fbm(P*.035),w=smoothstep(.46,.4,n); c=mix(vec3(.03,.12,.06)*(.6+1.1*vn(P*.45)),vec3(.05,.17,.16)+vec3(.12,.25,.2)*pow(vn(P*.25+uT*.35),4.),w); c+=vec3(.5,1.,.5)*step(.985,h2(floor(P*.5)))*(.5+.5*sin(uT*1.5+P.x))*a; c=mix(c,fg,smoothstep(.35,.8,fbm(P*.014+uT*.02))*.7); }
  else if(s==3){ vec2 g=P/14.,i=floor(g),f=fract(g)-.5; float h=h2(i),e=max(abs(f.x),abs(f.y)); float rf=abs(h>.5?f.x:f.y); c=mix(vec3(.13,.05,.16),vec3(.05,.02,.08),rf*2.)*(.7+.6*h)*(.75+.35*step(.5,fract((h>.5?f.y:f.x)*14.))); float cn=smoothstep(.42,.44,e); c=mix(c,vec3(.10,.03,.14)+vec3(1.,.35,.6)*pow(vn(P*vec2(.7,.7)+uT*.6),5.)*1.3,cn); c+=vec3(1.,.6,.25)*smoothstep(.05,.0,length(abs(f)-.41))*1.6*a; }
  else if(s==4){ vec2 f=abs(fract(P/10.)-.5),w=fwidth(P/10.); float g=max(smoothstep(.5-w.x*1.4-.012,.5,f.x),smoothstep(.5-w.y*1.4-.012,.5,f.y)); c=vec3(.055,.012,.13); vec2 i=floor(P/10.); c+=vec3(.12,.03,.3)*step(.8,h2(i)); float wv=pow(.5+.5*sin((P.x+P.y)*.03-uT*1.2),10.); c+=mix(vec3(.65,.15,1.),vec3(.2,.8,1.),wv)*g*(.55+wv)*(1.-clamp(max(w.x,w.y)*1.6,0.,.85)); }
  else if(s==6){ vec2 q=P*.045; float n=fbm(q+vec2(uT*.03,0.)),k=fbm(q*2.3-vec2(0.,uT*.05)+n*1.6); float cr=smoothstep(.48,.62,k); c=mix(vec3(1.5,.42,.05),vec3(.16,.03,.015),cr); c+=vec3(1.6,.9,.2)*smoothstep(.36,.26,k); }
  else if(s==7){ float n=fbm(P*.03),k=smoothstep(.03,.0,abs(vn(P*.10+n*2.)-.5)),k2=smoothstep(.02,.0,abs(vn(P*.31)-.5))*a; c=mix(vec3(.03,.12,.24),vec3(.24,.38,.52),smoothstep(.35,.65,n)); c+=vec3(.12,.4,.55)*(k*.6+k2*.25); }
  float f=1.-exp(-d*d*uFogD*uFogD*.55); return mix(c,fg,max(f,.12));
}
vec3 view(int s,vec3 r,vec3 fg,float gy){ float hz=max(length(r.xz),1e-4),az=atan(r.x,r.z); vec2 p=vec2(.9*(uHd+az),.9*r.y/hz);
  if(s!=5&&r.y<-.0005){ float t=(gy-uEye.y)/r.y; if(t>0.){ vec2 q=uEye.xz+r.xz*t; float cs=cos(uOrg.z),sn=sin(uOrg.z); return land(s,uOrg.xy+vec2(q.x*cs+q.y*sn,-q.x*sn+q.y*cs),t,fg); } }
  if(s!=5)p.y=abs(p.y); return sky(s,p,fg); }
void main(){ vec2 k=(v_u*2.-1.)*uTan; vec3 r=normalize(uF+uR*k.x+uU*k.y),c=uMix<.999?view(uA,r,uFog,uGA):vec3(0.); if(uMix>.001)c=mix(c,view(uB,r,uFog2,uGB),uMix); o=vec4(c,1.); }`;
  const DOWN = HEAD + `in vec2 v_u;out vec4 o;uniform sampler2D uTex;uniform vec2 uPx;uniform float uTh;
void main(){vec3 c=texture(uTex,v_u+uPx*vec2(-1,-1)).rgb+texture(uTex,v_u+uPx*vec2(1,-1)).rgb+texture(uTex,v_u+uPx*vec2(-1,1)).rgb+texture(uTex,v_u+uPx*vec2(1,1)).rgb;c*=.25;c=min(c,vec3(6.));if(uTh>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(uTh,uTh+.55,l);}o=vec4(c,1.);}`;
  const UP = HEAD + `in vec2 v_u;out vec4 o;uniform sampler2D uTex;uniform vec2 uPx;uniform float uK;
void main(){vec3 c=texture(uTex,v_u).rgb*4.;for(int i=0;i<4;i++){vec2 d=vec2(i<2?1.:-1.,(i&1)==0?1.:-1.);c+=texture(uTex,v_u+uPx*d).rgb*2.;c+=texture(uTex,v_u+uPx*vec2(i==0?1.6:i==1?-1.6:0.,i==2?1.6:i==3?-1.6:0.)).rgb;}o=vec4(c/16.*uK,1.);}`;
  const COMP = HEAD + `in vec2 v_u;out vec4 o;uniform sampler2D uTex,uBloom;uniform float uAb,uT,uVig,uSpeed,uBl,uSat,uHor,uGl;uniform vec3 uFl,uEdge;
vec3 tone(vec3 c){c=1.-exp(-c*1.35);return c*c*(3.-2.*c)*.35+c*.65;}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){ vec2 d=v_u-vec2(.5,.5+uHor*.35); float r2=dot(d,d); vec3 c; float gn=uGl>.01?h2(vec2(floor(v_u.y*70.),floor(uT*14.))):0.;
  if(uAb>.0005){vec2 k=d*uAb*(r2*2.+.12);c=vec3(texture(uTex,v_u+k).r,texture(uTex,v_u).g,texture(uTex,v_u-k).b);}else c=texture(uTex,v_u).rgb;
  if(uGl>.01){float k=uGl*(.0035+.008*step(.9,gn));c.r=mix(c.r,texture(uTex,v_u+vec2(k,0.)).r,.8);c.b=mix(c.b,texture(uTex,v_u-vec2(k,0.)).b,.8);}
  if(uSpeed>.01){vec3 s=c;for(int i=1;i<6;i++)s+=texture(uTex,v_u-d*float(i)*.011*uSpeed*smoothstep(.02,.35,r2)).rgb;c=s/6.;}
  c+=texture(uBloom,v_u).rgb*uBl; c=tone(c); float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,uSat); if(uGl>.01){vec3 t=mix(vec3(1.06,.86,1.16),vec3(.86,1.04,1.16),step(.5,fract(uT*.9)));c*=mix(vec3(1.),t,uGl);c+=uGl*vec3(.10,.02,.14)*step(.93,gn)+uGl*(h2(floor(gl_FragCoord.xy/3.)+floor(uT*20.))-.5)*.07;}
  float v=dot(v_u-.5,v_u-.5); c*=1.-uVig*v; c+=uEdge*smoothstep(.12,.5,v); c=mix(c,uFl,max(uFl.r,max(uFl.g,uFl.b))*.45); c+=(h2(gl_FragCoord.xy+fract(uT)*61.)-.5)*.018; o=vec4(c,1.); }`;
  N.SHADERS = { VS, OPAQUE, ADD, ROADV, ROADF, STEN, FSQ, SKY, DOWN, UP, COMP };
})(window.NR);
