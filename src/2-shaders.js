/* ---------- 2. Shaders ---------- */
const NOISE = `
float hash(vec3 p){p=fract(p*.3183099+vec3(.11,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
vec3 hash3(vec3 p){return vec3(hash(p),hash(p+37.1),hash(p+71.7));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<7;i++){s+=a*noise(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}
float ridge(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*(1.-abs(2.*noise(p)-1.));p=p*2.1+5.3;a*=.5;}return s;}
`;

/* Each world is painted once on the GPU into a texture: rgb = colour, a = height. */
const BAKE_HEAD = `precision highp float;varying vec2 vUv;uniform sampler2D land;
#define PI 3.14159265
${NOISE}
vec2 craters(vec3 p,float freq,float keep){vec3 q=p*freq,i=floor(q);float h=0.,ray=0.;
 for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 c=i+vec3(x,y,z);vec3 r=hash3(c);
  if(r.x>keep)continue;float R=.16+.34*r.y*r.y;vec3 o=c+.25+.5*hash3(c+9.);float d=length(q-o)/R;
  if(d<1.)h+=mix(-.9,.55,smoothstep(.35,.95,d))*R*2.;else h+=.55*exp(-(d-1.)*5.)*R*2.;
  if(r.z>.86)ray+=exp(-d*1.1)*.9;}
 return vec2(h,ray);}
vec3 at(float lon,float lat){lon=radians(lon);lat=radians(lat);return vec3(cos(lon)*cos(lat),sin(lat),-sin(lon)*cos(lat));}
float spot(vec3 p,float lon,float lat,float r){return exp(-pow(distance(p,at(lon,lat))/r,2.));}
void main(){float u=vUv.x*2.*PI,la=(vUv.y-.5)*PI;vec3 p=vec3(-cos(u)*cos(la),sin(la),sin(u)*cos(la));
 float lat=la*180./PI;vec3 col=vec3(.5);float h=0.;
`;
const BAKES = {
  earth: `float w1=fbm(p*9.)-.5,w2=fbm(p*9.+40.)-.5;float m=texture2D(land,vUv+vec2(w1,w2)*vec2(.016,.02)).r;
   float isl=smoothstep(.46,.54,m);float hi=ridge(p*7.)*fbm(p*3.+7.);float al=abs(lat);
   float dry=smoothstep(9.,20.,al)*(1.-smoothstep(30.,41.,al))*smoothstep(.36,.6,fbm(p*3.2+11.)+.14);
   vec3 forest=mix(vec3(.07,.17,.06),vec3(.16,.24,.09),fbm(p*20.));vec3 sand=mix(vec3(.62,.47,.29),vec3(.76,.62,.42),fbm(p*14.));
   vec3 steppe=mix(vec3(.27,.29,.14),vec3(.38,.34,.2),fbm(p*11.));
   vec3 L=mix(forest,steppe,smoothstep(16.,40.,al+16.*(fbm(p*5.)-.5)));L=mix(L,sand,dry);
   L=mix(L,vec3(.2,.24,.17),smoothstep(50.,62.,al));L*=.72+.6*fbm(p*26.);L=mix(L,vec3(.4,.33,.25),smoothstep(.36,.52,hi)*.5);
   float ice=smoothstep(66.,73.,al+9.*(fbm(p*8.)-.5));L=mix(L,vec3(.9,.93,.96),max(ice,smoothstep(.55,.66,hi)*.6));
   vec3 S=mix(vec3(.012,.045,.12),vec3(.02,.09,.19),fbm(p*4.));S=mix(S,vec3(.05,.24,.3),smoothstep(.2,.48,m)*.75);
   S=mix(S,vec3(.86,.91,.95),smoothstep(76.,81.,al+8.*(fbm(p*10.)-.5))*step(0.,lat));
   col=mix(S,L,isl);h=isl*(.5+.5*hi);`,
  clouds: `vec3 q=p;for(int i=0;i<3;i++){q+=.16*vec3(fbm(q*2.4+3.),fbm(q*2.4+17.),fbm(q*2.4+31.))-.08;}
   float n=fbm(q*vec3(4.,7.,4.));float al=abs(lat);float belt=.07*cos(radians(lat*6.))+.05*smoothstep(35.,60.,al);
   float c=smoothstep(.5,.72,n+belt)*(.55+.6*fbm(p*22.));
   float m=smoothstep(.45,.55,texture2D(land,vUv).r);float city=step(.66,noise(p*95.))*smoothstep(.5,.64,fbm(p*7.+3.))*m*(1.-smoothstep(55.,66.,al));
   col=vec3(c,city*(.4+.6*noise(p*330.)),0.);h=c;`,
  moon: `float maria=0.;maria+=spot(p,-20.,35.,.42)+spot(p,18.,27.,.3)+spot(p,30.,8.,.34)+spot(p,-50.,15.,.5)+spot(p,52.,-6.,.22)+spot(p,-38.,-22.,.24)+spot(p,59.,17.,.17)+spot(p,-15.,-20.,.22);
   maria=smoothstep(.42,.66,maria*.75+.5*(fbm(p*5.)-.4));vec2 a=craters(p,4.,.5)*.8,b=craters(p+3.,9.,.55)*.5,c=craters(p+7.,21.,.6)*.28,d=craters(p+1.,48.,.6)*.14;
   h=(a.x*(1.-.8*maria)+b.x*(1.-.6*maria)+c.x+d.x)+.35*fbm(p*12.);
   float ray=spot(p,-11.,-43.,.07)*1.+ (exp(-distance(p,at(-11.,-43.))*2.6))*pow(noise(vec3(atan(p.y+.68,p.x-.72)*5.,1.,2.)),2.)*.5;
   float g=mix(.56,.27,maria)+.16*(fbm(p*16.)-.5)+.1*b.y*.4+.05*h+ray*.3;col=vec3(g)*vec3(1.36,1.32,1.26);`,
  mars: `float n=fbm(p*2.6+4.),f=fbm(p*11.);vec2 a=craters(p,6.,.3)*.6,b=craters(p+5.,15.,.42)*.35;float dark=smoothstep(.48,.62,fbm(p*2.1+vec3(9.,2.,5.))+.1*(f-.5)-abs(lat+12.)*.0018);
   col=mix(vec3(.74,.4,.22),vec3(.83,.55,.34),n);col=mix(col,vec3(.31,.18,.13),dark*.78);col*=.78+.45*f;
   float lon=vUv.x*360.-180.;float vy=lat+9.+2.2*sin(lon*.09)+4.*(fbm(p*9.)-.5);float val=exp(-vy*vy*.18)*smoothstep(-96.,-84.,lon)*(1.-smoothstep(-48.,-34.,lon));
   col=mix(col,vec3(.22,.1,.07),val*.85);float vol=spot(p,-134.,18.,.085)+.7*spot(p,-113.,1.,.05)+.7*spot(p,-120.,-9.,.05)+.7*spot(p,-104.,12.,.05);
   float cap=max(smoothstep(79.,83.,lat+7.*(fbm(p*9.)-.5)),smoothstep(79.,84.,-lat+7.*(fbm(p*9.)-.5)));col=mix(col,vec3(.93,.9,.87),cap);col+=vol*.12;
   h=(a.x+b.x)*(1.-cap)+f*.8+vol*3.-val*2.4+ridge(p*5.)*.5;`,
  ceres: `vec2 a=craters(p,3.5,.5)*.8,b=craters(p+3.,8.,.6)*.5,c=craters(p+7.,19.,.6)*.28,d=craters(p+2.,40.,.6)*.15;h=a.x+b.x+c.x+d.x+.5*fbm(p*9.);
   col=vec3(.36,.35,.335)*(.75+.5*fbm(p*7.))+.03*h;float o=spot(p,-122.,20.,.035)+.6*spot(p,-114.,19.,.022);col=mix(col,vec3(.96,.97,1.),clamp(o*1.4,0.,1.));`,
  jupiter: `vec3 q=p;float sh=.09*sin(lat*.42)+.05*sin(lat*.93);float cs=cos(sh*6.),sn=sin(sh*6.);q.xz=mat2(cs,-sn,sn,cs)*q.xz;
   float t1=fbm(vec3(q.xz*5.,p.y*22.)),t2=fbm(vec3(q.xz*14.,p.y*46.)+t1*2.6);vec3 rs=at(-60.,-22.);vec3 d3=p-rs;float rr=length(vec2(length(d3-vec3(0.,d3.y,0.)),d3.y*1.75));
   float sw=smoothstep(.34,.1,rr);float y=lat+(t1-.5)*7.+(t2-.5)*3.5;y+=sw*sin(rr*38.)*3.;
   vec3 zone=vec3(.9,.85,.76),belt=vec3(.62,.41,.27),dk=vec3(.44,.28,.19);
   float b=0.;b+=smoothstep(5.,8.,y)*(1.-smoothstep(16.,19.,y));b+=(1.-smoothstep(-8.,-6.,y))*smoothstep(-21.,-17.,y);b+=.5*smoothstep(24.,26.,y)*(1.-smoothstep(28.,31.,y));b+=.55*(1.-smoothstep(-28.,-26.,y))*smoothstep(-35.,-31.,y);b+=.45*smoothstep(38.,41.,y)*(1.-smoothstep(44.,47.,y));
   col=mix(zone,mix(belt,dk,smoothstep(.4,.75,t2)),clamp(b,0.,1.)*(.62+.5*t2));col=mix(col,vec3(.52,.47,.44),smoothstep(46.,74.,abs(lat))*.75);col*=.84+.32*t2;
   float curl=.5+.5*sin(rr*95.+t2*9.);float oval=smoothstep(.17,.13,rr);col=mix(col,zone*1.04,smoothstep(.215,.185,rr)*(1.-oval)*.85);col=mix(col,mix(vec3(.74,.33,.2),vec3(.84,.47,.3),curl),oval*.95);
   for(int i=0;i<7;i++){float k=float(i);float e=distance(p,at(-10.+k*24.,-33.5));col=mix(col,vec3(.95,.91,.85),smoothstep(.042,.02,e)*.8);}`,
  saturn: `float t=fbm(vec3(p.xz*4.,p.y*18.));float y=lat+(t-.5)*3.;float b=.5+.24*sin(y*.33)+.16*sin(y*.81+1.)+.1*sin(y*1.9);
   col=mix(vec3(.72,.58,.38),vec3(.93,.84,.64),b);col=mix(col,vec3(.62,.6,.5),smoothstep(56.,82.,abs(lat))*.6);col*=.93+.14*t;`,
  uranus: `col=mix(vec3(.6,.82,.86),vec3(.74,.9,.91),smoothstep(-20.,80.,lat)+.08*sin(lat*.3));col*=.975+.05*fbm(vec3(p.xz*3.,p.y*14.));`,
  neptune: `float t=fbm(vec3(p.xz*4.,p.y*16.));col=mix(vec3(.24,.44,.78),vec3(.42,.63,.9),.5+.3*sin(lat*.14+t*2.)+.2*(t-.5));
   float e=length((p-at(-60.,-20.))*vec3(1.,1.9,1.));col=mix(col,vec3(.13,.25,.52),smoothstep(.2,.1,e)*.7);
   float ci=smoothstep(.6,.78,fbm(vec3(p.xz*5.,p.y*42.)+4.))*smoothstep(12.,26.,abs(lat))*(1.-smoothstep(46.,62.,abs(lat)));col=mix(col,vec3(.93,.96,1.),ci*.6);`,
  pluto: `float n=fbm(p*4.+2.),f=fbm(p*13.);col=mix(vec3(.42,.29,.21),vec3(.68,.56,.45),smoothstep(.3,.68,n));float dark=smoothstep(.45,.6,fbm(p*2.6+8.))*(1.-smoothstep(4.,16.,abs(lat+6.)+5.*n));
   col=mix(col,vec3(.2,.1,.07),dark*.9);float lon=vUv.x*360.-180.;vec2 q=vec2((lon+60.)*cos(la),lat-4.)/23.;q+=.09*(vec2(fbm(p*9.),fbm(p*9.+7.))-.5);float e=q.x*q.x+q.y*q.y-1.;float hr=e*e*e-q.x*q.x*q.y*q.y*q.y;
   float heart=smoothstep(.05,-.07,hr)*step(length(q),1.8);col=mix(col,mix(vec3(.98,.94,.87),vec3(.87,.78,.68),smoothstep(-.05,.35,q.x)*(.6+.8*f)),heart);vec2 a=craters(p,8.,.35)*.5,b=craters(p+4.,19.,.5)*.3;h=(a.x+b.x+f*.9)*(1.-heart*.92);col*=.85+.28*f;`,
  ice: `float n=ridge(p*4.),f=fbm(p*10.);vec2 a=craters(p,5.,.5)*.6,b=craters(p+4.,13.,.55)*.35;h=n*1.6+a.x+b.x+f*.5;col=mix(vec3(.2,.18,.17),vec3(.7,.75,.78),smoothstep(.42,.8,n*.75+f*.35));`,
  io: `float n=fbm(p*5.);col=mix(vec3(.86,.76,.36),vec3(.93,.88,.66),n);vec2 a=craters(p,7.,.4);col=mix(col,vec3(.3,.17,.09),smoothstep(.1,.5,-a.x));col=mix(col,vec3(.8,.45,.22),smoothstep(.5,.7,fbm(p*3.+5.))*.6);h=n*.3;`,
  europa: `float n=ridge(p*3.5+fbm(p*4.));col=mix(vec3(.86,.83,.76),vec3(.55,.34,.22),smoothstep(.7,.84,n)*.8);col*=.9+.2*fbm(p*8.);h=n*.2;`,
  ganymede: `float n=fbm(p*3.);vec2 b=craters(p,11.,.5);col=mix(vec3(.33,.29,.25),vec3(.66,.62,.57),smoothstep(.42,.58,n));col+=.12*b.y;h=b.x*.5;`,
  callisto: `vec2 a=craters(p,7.,.6),b=craters(p+2.,17.,.6);col=vec3(.27,.24,.21)*(.8+.4*fbm(p*6.))+.16*(a.y+b.y)*.6;h=a.x*.5+b.x*.3;`,
  proxb: `float n=fbm(p*3.);col=mix(vec3(.13,.18,.23),vec3(.47,.36,.3),smoothstep(.46,.56,n));col=mix(col,vec3(.8,.8,.8),smoothstep(.5,.7,fbm(p*vec3(4.,8.,4.)+9.))*.7);h=n;`,
};

const BODY_VERT = `varying vec2 vUv;varying vec3 vN,vP,vL;void main(){vUv=uv;vL=position;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const BODY_FRAG = `precision highp float;varying vec2 vUv;varying vec3 vN,vP,vL;
uniform sampler2D map,map2,ringTex;uniform vec3 sun,tint,atm;uniform vec2 texel;uniform float bump,earth,atmo,spin,amb,ringOn;uniform vec3 ringN,cen;uniform float rad;
void main(){vec3 N=normalize(vN),V=normalize(-vP);vec4 m=texture2D(map,vUv);vec3 up=normalize(ringN);
 vec3 T=normalize(cross(up,N)+vec3(1e-5)),B=cross(N,T);
 if(bump>0.){float du=texture2D(map,vUv+vec2(texel.x,0.)).a-texture2D(map,vUv-vec2(texel.x,0.)).a,dv=texture2D(map,vUv+vec2(0.,texel.y)).a-texture2D(map,vUv-vec2(0.,texel.y)).a;
  float pole=max(.15,sqrt(1.-pow(dot(N,up),2.)));N=normalize(N-bump*(du/pole*T+dv*B));}
 float nl=dot(N,sun),g=dot(normalize(vN),sun);float day=smoothstep(-.06,.12,g);float lit=max(nl,0.)*day;vec3 col=m.rgb;
 if(earth>.5){vec2 cu=vUv+vec2(spin,0.);vec4 c=texture2D(map2,cu);float sh=texture2D(map2,cu+vec2(.0025,.0015)).r;
  float sea=1.-smoothstep(.05,.3,m.a);vec3 H=normalize(sun+V);float sp=pow(max(dot(normalize(vN),H),0.),90.)*sea*(1.-c.r);
  col=mix(col*(1.-.45*sh),vec3(.97),c.r*.93);col=col*(lit*1.32+amb)+vec3(1.,.86,.62)*sp*.75*day;
  col+=vec3(1.,.72,.38)*texture2D(map2,vUv).g*(1.-smoothstep(-.12,.06,g))*(1.-c.r*.8)*.9;}
 else{float s=1.;if(ringOn>.5){vec3 q=vP-cen;float t=-dot(q,up)/dot(sun,up);if(t>0.){float r=length(q+sun*t)/rad;if(r>1.2&&r<2.3)s=1.-.8*texture2D(ringTex,vec2((r-1.2)/1.1,.5)).a;}}
  col*=lit*1.25*s+amb;}
 float f=pow(1.-max(dot(normalize(vN),V),0.),2.6);col=mix(col,atm*(day*1.15),f*atmo);
 float limb=mix(1.,.55+.45*max(dot(normalize(vN),V),0.),step(.01,atmo)*(1.-earth));
 gl_FragColor=vec4(col*limb*tint,1.);}`;
const HALO_FRAG = `precision highp float;varying vec3 vN,vP;uniform vec3 sun,tint,atm;uniform float power;void main(){vec3 N=normalize(vN),V=normalize(-vP);float d=-dot(N,V);
 float a=pow(clamp(d*power,0.,1.),2.4);float day=smoothstep(-.32,.35,dot(N,sun));gl_FragColor=vec4(atm*tint*a*day*1.25,1.);}`;
const STAR_FRAG = `precision highp float;varying vec3 vN,vP,vL;uniform vec3 hot,cool,tint;uniform float time;${NOISE}
 void main(){vec3 N=normalize(vN),V=normalize(-vP);float mu=max(dot(N,V),0.);float n=fbm(vL*7.+time*.03),k=fbm(vL*26.-time*.05);float sp=smoothstep(.66,.74,fbm(vL*3.2+8.));
 vec3 c=mix(cool,hot,clamp(.25+.9*mu*(.55+.75*n)+.35*(k-.5),0.,1.));c*=1.-.6*sp;gl_FragColor=vec4(c*(.55+.6*pow(mu,.6))*tint,1.);}`;
const RING_FRAG = `precision highp float;varying vec3 vN,vP,vL;uniform sampler2D ringTex;uniform vec3 sun,tint,cen;uniform float rad;
 void main(){float r=length(vL.xy);vec4 t=texture2D(ringTex,vec2((r-1.2)/1.1,.5));vec3 q=vP-cen;float b=dot(q,sun);float d=length(q-sun*b)/rad;float s=b<0.?smoothstep(.97,1.02,d):1.;
 gl_FragColor=vec4(t.rgb*(s*1.05+.03)*tint,t.a);}`;

/* Visible colour of a star. shift > 1 is blueshift. */
const BLACKBODY = `vec3 bb(float T){float t=clamp(T,900.,40000.)/100.;float r=t<=66.?1.:clamp(1.292*pow(t-60.,-.1332),0.,1.);
 float g=t<=66.?clamp(.39*log(t)-.632,0.,1.):clamp(1.13*pow(t-60.,-.0755),0.,1.);float b=t>=66.?1.:t<=19.?0.:clamp(.543*log(t-10.)-1.196,0.,1.);return vec3(r,g,b);}`;
/* Aberration: at speed, the direction of incoming light tilts towards the front. */
const STARS_VERT = `attribute float mag,temp;uniform vec3 vel;uniform float beta,px,gain;varying vec3 vC;${BLACKBODY}
 void main(){vec3 n=normalize(position);float mu=dot(n,vel),g=inversesqrt((1.-beta)*(1.+beta)),dop=g*(1.+beta*mu);vec3 side=n-vel*mu;float sl=length(side);
 float m2=(mu+beta)/(1.+beta*mu);vec3 d=vel*m2+(sl>1e-6?side/sl:vec3(0.))*sqrt(max(0.,1.-m2*m2));
 float f=pow(10.,-.4*mag)*pow(dop,1.6);float T=temp*dop;float vis=smoothstep(1100.,2600.,T);float b=pow(f,.42);
 gl_PointSize=px*clamp(1.7+3.*b,1.6,9.5);vC=bb(T)*clamp(.1+b*1.7,0.,1.8)*vis*gain;gl_Position=projectionMatrix*viewMatrix*vec4(d*900.,1.);}`;
const STARS_FRAG = `precision highp float;varying vec3 vC;void main(){float r=length(gl_PointCoord-.5)*2.;float a=exp(-r*r*5.)+.6*smoothstep(.42,.12,r);gl_FragColor=vec4(vC*a*smoothstep(1.,.75,r),1.);}`;
const SKY_VERT = `varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*viewMatrix*vec4(position*900.,1.);}`;
const SKY_FRAG = `precision highp float;varying vec3 vD;uniform sampler2D milky;uniform vec3 vel;uniform float beta,gain;
 void main(){vec3 n=normalize(vD);float m=dot(n,vel);float mu=(m-beta)/(1.-beta*m);vec3 s=n-vel*m;float sl=length(s);vec3 d=vel*mu+(sl>1e-6?s/sl:vec3(0.))*sqrt(max(0.,1.-mu*mu));
 float dop=sqrt((1.-beta)*(1.+beta))/(1.-beta*m);vec2 uv=vec2(atan(d.z,-d.x)/6.2831853,asin(clamp(d.y,-1.,1.))/3.14159265+.5);
 vec3 c=texture2D(milky,uv,-9.).rgb;float k=clamp(pow(dop,dop<1.?3.2:1.7),0.,9.);float t=clamp(log2(max(dop,.01))*.45,-1.,1.);c*=k*mix(vec3(1.),t>0.?vec3(.62,.82,1.5):vec3(1.35,.55,.25),abs(t));gl_FragColor=vec4(min(c,vec3(.85))*gain,1.);}`;
const MILKY = `vec3 ngp=NGPV,gc=GCV;float b=asin(clamp(dot(p,ngp),-1.,1.));float c=dot(p,gc);float wob=(fbm(p*3.)-.5)*.16;
 float w=mix(.085,.17,smoothstep(.1,1.,c));float band=exp(-pow((b+wob*.5)/w,2.));float n=fbm(p*6.),f=fbm(p*17.);
 float dust=smoothstep(.42,.68,fbm(p*7.+20.)+.32*exp(-pow((b+wob)/.055,2.))-.06);float I=band*(.22+.78*smoothstep(-.5,1.,c))*(.45+.9*n)*(1.-.8*dust);
 I+=.5*exp(-pow(distance(p,gc)/.26,2.))*(1.-.75*dust);col=mix(vec3(.6,.68,.86),vec3(.95,.86,.74),smoothstep(.2,1.,c))*I*(.35+1.1*f*fbm(p*41.)*1.9)*.17+vec3(.006,.008,.013);
 vec3 lmc=LMCV,smc=SMCV;col+=vec3(.5,.56,.66)*(exp(-pow(distance(p,lmc)/.06,2.))*.28+exp(-pow(distance(p,smc)/.035,2.))*.2)*(.4+1.2*f);h=1.;`;

/* Air and ground, in metres, with the ship at the origin and "up" along -Z. */
const AIR_FRAG = `precision highp float;varying vec3 vD;uniform float alt;uniform vec3 sun,glow;
 void main(){vec3 d=normalize(vD);float e=-d.z;float dip=sqrt(max(0.,2.*alt/6371000.));float x=e+dip;float rho=exp(-alt/9000.);
 float path=1./(max(x,0.)+.07+.12*exp(-max(x,0.)*9.));float dens=rho*path;float a=1.-exp(-dens*1.9);
 float s=max(dot(d,sun),0.);vec3 zen=vec3(.1,.27,.6),hor=vec3(.66,.76,.86),warm=vec3(1.,.72,.46);
 vec3 c=mix(zen,hor,exp(-max(x,0.)*3.4));c=mix(c,warm,pow(s,5.)*.62*exp(-max(x,0.)*2.));c+=vec3(1.,.86,.66)*(pow(s,900.)*2.+pow(s,60.)*.35);
 gl_FragColor=vec4(c*glow,a*smoothstep(-.12,-.02,x+.06));}`;
const GROUND_VERT = `varying vec3 vP,vW;void main(){vP=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*w;}`;
const GROUND_FRAG = `precision highp float;varying vec3 vP,vW;uniform float alt;uniform vec3 sun,glow;${NOISE}
 void main(){vec2 p=vec2(vP.x,-vP.y);float dist=length(vW);float big=fbm(vec3(p/9000.,2.)),mid=fbm(vec3(p/900.,5.)),sm=dist<9000.?fbm(vec3(p/45.,8.)):.5;
 float coast=p.y-520.-1900.*(fbm(vec3(p.x/5200.,1.,3.))-.35)-.1*abs(p.x);float land=smoothstep(-25.,25.,-coast);
 vec3 L=mix(vec3(.26,.27,.15),vec3(.46,.39,.25),mid);L=mix(L,vec3(.2,.24,.13),smoothstep(.45,.62,big));L*=.62+.7*sm;L=mix(L,vec3(.78,.7,.55),smoothstep(-190.,-60.,coast)*(1.-smoothstep(-20.,30.,coast)));
 vec3 V=normalize(-vW);vec3 wn=normalize(vec3(noise(vec3(p/14.,1.))-.5,noise(vec3(p/14.,9.))-.5,-7.));vec3 S=vec3(.05,.17,.23)+vec3(1.,.85,.6)*pow(max(dot(normalize(sun+V),wn),0.),70.)*.5;S=mix(S,vec3(.1,.36,.38),1.-smoothstep(0.,700.,coast));
 S+=.5*smoothstep(.0,1.,1.-abs(coast-18.)/16.)*noise(vec3(p/9.,4.));
 vec3 c=mix(S,L*vec3(1.12,1.,.86),land);float r=length(p);c=mix(c,vec3(.5,.49,.47)*(.86+.2*sm),1.-smoothstep(118.,122.,r));
 float road=1.-smoothstep(7.,8.5,abs(p.x-6.*sin(p.y/160.)));road*=step(-3500.,p.y)*step(p.y,-110.);c=mix(c,vec3(.36,.35,.34),road*.9);
 float haze=1.-exp(-dist/mix(16000.,90000.,smoothstep(0.,30000.,alt)));c=mix(c,vec3(.72,.79,.86),haze*.92);
 float a=(1.-smoothstep(28000.,75000.,alt))*(1.-smoothstep(90000.,148000.,r));gl_FragColor=vec4(c*glow,a);}`;
const PLUME_FRAG = `precision highp float;varying vec2 vUv;uniform float time,power;uniform vec3 tint;${NOISE}
 void main(){float y=1.-vUv.y;float n=noise(vec3(vUv.x*14.,y*9.-time*16.,time*3.));float a=pow(1.-y,1.7)*(.62+.6*n);float core=pow(1.-y,5.);
 float dia=.5+.5*sin(y*46.);vec3 c=mix(vec3(1.,.36,.12),vec3(1.,.8,.55),core)+vec3(.35,.5,1.)*core*.9*dia;gl_FragColor=vec4(c*tint*a*power,1.);}`;
