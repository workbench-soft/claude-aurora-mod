precision highp float;
uniform vec2 size;uniform float ph,se,cl,fi,mi,mf,ah,hu,tm,ff,ec,ci,cp,ln,sr,sf;
float hash2(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}
float noise2(vec2 v){vec2 i=floor(v),f=fract(v),u=f*f*(3.-2.*f);return mix(mix(hash2(i),hash2(i+vec2(1,0)),u.x),mix(hash2(i+vec2(0,1)),hash2(i+vec2(1,1)),u.x),u.y);}
float fbm2(vec2 v){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*noise2(v);v=vec2(v.x*2.03+1.7,v.y*2.03-.9);a*=.5;}return s;}
vec3 noised(vec2 x){vec2 i=floor(x),f=fract(x);vec2 u=f*f*f*(f*(f*6.-15.)+10.);vec2 du=30.*f*f*(f*(f-2.)+1.);
float a=hash2(i),b=hash2(i+vec2(1,0)),c=hash2(i+vec2(0,1)),d=hash2(i+vec2(1,1));float k1=b-a,k2=c-a,k4=a-b-c+d;
return vec3(2.*(a+k1*u.x+k2*u.y+k4*u.x*u.y)-1.,2.*du.x*(k1+k4*u.y),2.*du.y*(k2+k4*u.x));}
float shape(float z){return mix(.1,1.,smoothstep(1.,16.,z))*(1.-smoothstep(25.,31.,z));}
float eroded(vec2 q,int oct){float a=0.,b=1.;vec2 d=vec2(0);for(int i=0;i<4;i++){if(i<oct){vec3 nd=noised(q);d+=nd.yz;a+=b*nd.x/(1.+dot(d,d));b*=.5;q=vec2(1.6*q.x-1.2*q.y,1.2*q.x+1.6*q.y);}}return a;}
float crest(vec2 q){float n=1.-abs(noised(q).x);return n*n;}
float ridged(vec2 q,float detail){float a=0.,b=.55,w=1.;for(int i=0;i<9;i++){if(i<6||detail>.5){float n=crest(q);a+=b*n*w;w=clamp(n*1.6,0.,1.);b*=.48;q=vec2(1.6*q.x-1.2*q.y,1.2*q.x+1.6*q.y);}}return a;}
float hash1(float x){return fract(sin(x*127.1)*43758.5453);}
float noise1(float x){float i=floor(x),f=fract(x);return mix(hash1(i),hash1(i+1.),f*f*(3.-2.*f));}
float ridge1(float x){float a=0.,b=.6,w=1.;for(int i=0;i<5;i++){float n=1.-abs(noise1(x)*2.-1.);n*=n;a+=b*n*w;w=clamp(n*1.6,0.,1.);b*=.45;x=x*2.03+1.7;}return a;}
float layers(vec2 p){float k=clamp(floor((p.y-33.)/22.),0.,2.);float zk=44.+22.*k;float env=exp(-pow((p.y-zk)/7.,2.));return (6.+4.*k)*(.25+ridge1(p.x*(.12-.03*k)+k*17.3))*env;}
float ground(vec2 p,float detail){vec2 c=(p-vec2(11.,24.))/vec2(7.,5.);float m=max(smoothstep(-.75,.2,eroded(p*.075+vec2(1.3,2.9),4)),.9*exp(-dot(c,c)));float r=ridged(p*.13+vec2(5.2,1.7),detail);float pk=r*m*(1.-.12*clamp(1.-pow((p.x/max(p.y,1.)+.42)/.14,2.),0.,1.));float h=.35+.36*eroded(p*.16+vec2(3.1,7.7),4)+3.*pk+2.6*pk*pk*pk*pk;return h*shape(p.y)-4.*smoothstep(25.,32.,p.y);}


vec4 seasonP(float k){k=mod(k,4.);if(k<.5)return vec4(.7,1.,0.,0.);if(k<1.5)return vec4(1.55,.6,0.,.65);if(k<2.5)return vec4(2.6,.3,0.,1.);return vec4(1.95,.8,1.,.35);}
float A,E,WN,WT,WD,NIGHT;vec3 SUN,SC,MSKY;
vec3 skyCol(vec3 rd){
  float h=max(rd.y,0.),mu=dot(rd,SUN);
  vec3 nightS=mix(vec3(.05,.08,.17),vec3(.01,.012,.035),smoothstep(0.,.6,h))+vec3(.02,.09,.07)*exp(-h*12.);
  vec3 hz=mix(vec3(.62,.3,.38),vec3(1.,.5,.16),pow(max(mu,0.),3.));
  vec3 dusk=mix(hz,vec3(.09,.11,.3),smoothstep(0.,.5,pow(h,.7*fi)));
  vec3 day=mix(vec3(.58,.72,.88),vec3(.08,.24,.6),pow(h,.4));day=mix(day,vec3(1.,.93,.8),.35*pow(max(mu,0.),6.));
  float wn=smoothstep(-.04,-.22,E),wt=WT*fi;
  return (nightS*wn+dusk*wt+day*WD)/(wn+wt+WD+1e-4);
}
float step01(float v){return smoothstep(0.,.001,v);}
// The Milky Way. A place in the band is x along it from the core and y across it, in radians.
const vec3 MW_CORE=vec3(.2158,.1494,.9649),MW_ALONG=vec3(-.5448,.8385,-.008),MW_POLE=vec3(-.8103,-.524,.2624);
// The part of the band the mod bakes into a texture, and the texture's size.
const vec2 MW_FROM=vec2(-.3,-.33),MW_SPAN=vec2(1.05,.66),MW_SIZE=vec2(416.,256.);
// One texel: rgb the glow with the dust taken out, a how thick the stars are.
vec4 galaxy(vec2 uv){
  vec2 g=MW_FROM+uv*MW_SPAN;float l=g.x,b=g.y+.05*(fbm2(vec2(g.x*1.3+2.,g.y*1.3))-.5);
  float disk=exp(-b*b/.016)*(.3+.7*exp(-l*l/1.4)),bulge=exp(-l*l/.09-b*b/.03);
  float lum=(disk*.5+bulge*.9)*(.45+1.1*fbm2(vec2(l*5.,g.y*9.)+7.));
  vec2 q=vec2(l*5.,g.y*11.);q+=.9*(vec2(fbm2(q+3.),fbm2(q+9.7))-.5);
  float off=(b-.015*sin(l*3.+1.))/.03;
  float dust=smoothstep(.4,.68,fbm2(q+11.)*.62+fbm2(q*3.1+5.)*.3+.22*exp(-off*off))*exp(-b*b/.025);
  vec3 c=mix(vec3(.62,.74,1.),vec3(1.,.82,.58),min(bulge*1.3+.15,1.))*lum*exp(-dust*vec3(2.2,2.8,3.6));
  c+=vec3(.9,.25,.4)*smoothstep(.72,.85,noise2(g*11.+3.))*disk*.25*(1.-dust);
  // It fades at the texture's edge, and in the haze low over the horizon.
  float up=sqrt(1.-g.y*g.y)*(MW_CORE.y*cos(l)+MW_ALONG.y*sin(l))+g.y*MW_POLE.y;
  float keep=smoothstep(0.,.06,uv.x)*smoothstep(1.,.94,uv.x)*smoothstep(0.,.08,uv.y)*smoothstep(1.,.92,uv.y)*mix(.25,1.,smoothstep(.03,.3,up));
  return clamp(vec4(c*.45,lum*exp(-dust*2.5))*keep,0.,1.);
}
// The page has no baked texture, so it works out the 4 texels round a point and blends them as the mod's texture read does.
vec4 galaxyRead(vec2 uv){
  vec2 t=uv*MW_SIZE-.5,i=floor(t),f=t-i,lo=clamp(i,vec2(0.),MW_SIZE-1.),hi=clamp(i+1.,vec2(0.),MW_SIZE-1.);
  return mix(mix(galaxy((lo+.5)/MW_SIZE),galaxy((vec2(hi.x,lo.y)+.5)/MW_SIZE),f.x),mix(galaxy((vec2(lo.x,hi.y)+.5)/MW_SIZE),galaxy((hi+.5)/MW_SIZE),f.x),f.y);
}
// One grid of steady point stars: a cell holds a star more often where the band is thick.
vec3 bandStars(vec2 g,float n,float thick){
  vec2 cell=floor(g*n);float h=hash2(cell+n),k=hash2(cell+3.1),w=fract(h*113.7);
  vec2 sp=fract(g*n)-.5-(vec2(k,fract(k*57.3))-.5)*.7;
  float star=step01(h-.985+.45*thick)*exp(-dot(sp,sp)*70.)*(.25+.75*w*w);
  return mix(vec3(1.,.85,.7),vec3(.75,.85,1.),fract(k*311.1))*star;
}
vec3 milkyWay(vec3 rd){
  if(NIGHT<=0.)return vec3(0.);
  vec2 g=vec2(atan(dot(rd,MW_ALONG),dot(rd,MW_CORE)),dot(rd,MW_POLE));
  vec2 uv=(g-MW_FROM)/MW_SPAN;
  vec4 m=uv==clamp(uv,0.,1.)?galaxyRead(uv):vec4(0.);
  // Far from the band its grid stretches, so the stars stop there.
  vec3 stars=(bandStars(g,200.,m.a)+.6*bandStars(g,340.,m.a))*clamp(2.5-4.*abs(g.y),0.,1.);
  float dim=NIGHT*NIGHT*(1.-.7*mf*(1.-.8*ec*smoothstep(.8,.95,mf)*smoothstep(.1,.03,min(ph,1.-ph))))*(1.-.6*smoothstep(.5,.85,cl))*(1.-.8*sr);
  return (m.rgb+stars*(.3+m.a))*dim;
}


// One row of pines on a wavy ground line: x cover, y lit side, z snow on the tips.
vec3 pineRow(float X,float Y,float g,float den,float tall0,float seed){
  float c=X*den,i0=floor(c),aa=1.2/size.y,cover=0.,lit=0.,sn=0.;
  for(int o=-1;o<=1;o++){float i=i0+float(o);float r=hash1(i*3.7+seed);
    float cx=(i+.5+(hash1(i*1.9+seed)-.5)*.8)/den;float tall=tall0*(.5+.7*hash1(i*5.3+seed))*step(.1,r);
    float t=(Y-g)/max(tall,1e-4);float tiers=7.+5.*hash1(i*7.1+seed);float tier=fract(t*tiers+r);
    float w=tall*.26*pow(clamp(1.-t,0.,1.),.9)*(.42+.58*pow(1.-tier,1.6))*(.8+.4*noise1(Y*1400./tall0*.01+i*13.));
    float dx=X-cx;
    float tree=smoothstep(w+aa,w-aa,abs(dx))*step01(t)*step01(1.-t);
    float trunk=smoothstep(tall*.022+aa,tall*.022-aa,abs(dx))*step01(t+.1)*step01(.1-t);
    float m=max(tree,trunk);
    if(m>cover){cover=m;lit=tree*clamp(dx/(w+1e-5)*sign(SUN.x)*.6+.4,0.,1.);sn=tree*smoothstep(.72,.95,tier)*step01(.95-t)*smoothstep(-.2,.6,-dx/(w+1e-5)*0.+.5);}}
  return vec3(max(cover,smoothstep(aa,-aa,Y-g)),lit,sn);
}
float tri(float x){return clamp(abs(fract(x)-.5),.01,.49);}
vec2 tri2(vec2 p){return vec2(tri(p.x)+tri(p.y),tri(p.y+tri(p.x)));}
vec2 rot(vec2 p,float a){return vec2(p.x*cos(a)+p.y*sin(a),p.y*cos(a)-p.x*sin(a));}
float folds(vec2 st){vec2 p=rot(st,st.x*.06),bp=p;float z=1.8,z2=2.5,rz=0.;for(int i=0;i<5;i++){vec2 dg=rot(tri2(bp*1.85)*.75,tm*.06);p-=dg/z2;bp*=1.3;z2*=.45;z*=.42;p*=1.21+(rz-1.)*.02;rz+=tri(p.x+tri(p.y))*z;p=-vec2(p.x*.95534-p.y*.29552,p.x*.29552+p.y*.95534);}return clamp(1./pow(rz*29.,1.3),0.,.55);}
vec3 aur(vec2 point){vec2 q=vec2((point.x-size.x*.5)/size.y,point.y/size.y-.2);vec3 rd=normalize(vec3(q.x,q.y+.1,.8));if(rd.y<.01)return vec3(0);vec4 sum=vec4(0),avg=vec4(0);
for(int i=0;i<26;i++){float k=float(i);float depth=(.8+pow(k*1.85,1.4)*.002)/(rd.y*2.+.4);vec2 at=vec2(rd.z*depth-6.7+tm*.012,rd.x*depth);float g=folds(at);vec3 tint=sin(vec3(1.-2.15+hu*.9,1.5,1.-1.2-hu*.6)+k*mix(.06,.11,hu))*.5+.5;avg=mix(avg,vec4(tint*g,g),.5);sum+=avg*exp(-k*.115-2.2)*smoothstep(0.,5.,k);}
return clamp(sum.rgb*clamp(rd.y*15.+.4,0.,1.)*2.6,0.,1.);}
float hills(float x){return noise1(x)*.6+noise1(x*2.3+5.)*.28+noise1(x*5.1+9.)*.12;}
vec3 fogTint;float fogAmt;
vec3 fogBand(vec3 col,float Y,float X,float top,float k){
  float b=smoothstep(top,top-.06,Y)*(.35+.65*noise1(X*2.+k*7.+tm*.02*(1.+.3*k)));
  return mix(col,fogTint,clamp(fogAmt*b,0.,.95));}
float fogAt(float y,float d,vec2 xz){vec2 w=vec2(tm*.022,tm*.008);float warp=fbm2(xz*.45-w*1.7);float bank=fbm2(xz*.16+w+vec2(warp*.9));float low=smoothstep(1.5,.4,y+.7*(bank-.5));return clamp(fogAmt*1.5*low*(.25+.75*smoothstep(.32,.68,bank))*(1.-exp(-.12*d))*smoothstep(45.,30.,d),0.,.94);}
float cbil(vec2 v){float s=0.,a=.5;for(int i=0;i<5;i++){float n=noise2(v);s+=a*(i<1?n:abs(2.*n-1.));v=vec2(v.x*2.03+1.7,v.y*2.03-.9);a*=.5;}return s;}
float cden(float x,float Y,float sn){float wx=x-tm*.003;float big=fbm2(vec2(wx*1.5,Y*3.5+tm*.001));float det=cbil(vec2(wx*5.+big*1.5,Y*8.+tm*.002));
  float h=Y-.475-.035*noise1(wx*2.5+3.);return (big*.6+det*.4)*(1.+.5*sn)+.14*sn-.56-2.5*max(h,0.)-2.6*max(-h,0.);}
void main(){
  vec2 point=gl_FragCoord.xy;float X=point.x/size.y,Y=point.y/size.y,W=size.x/size.y;
  vec2 q=vec2((point.x-size.x*.5)/size.y,point.y/size.y-.5);
  vec2 sw=vec2(.2*sin(tm*.07),.05*sin(tm*.045+1.));vec3 ro=vec3(sw.x,1.7+sw.y,0);vec3 rd=normalize(vec3(q.x,q.y+.21,1.5));
  A=6.2832*(ph-.25);float HIGH=clamp(sin(A),0.,1.);
  SUN=normalize(vec3(cos(A)*mix(.3,.75,clamp(sin(A)*2.,0.,1.)),sin(A)*.62,mix(.8,-.05,HIGH)));
  MSKY=normalize(vec3(-cos(A)*.35,.12-sin(A)*.5,.8));vec3 MOON=normalize(vec3(-.8,.35,.45));
  E=SUN.y;NIGHT=smoothstep(.02,-.16,E);WD=smoothstep(.02,.3,E);WT=exp(-pow((E+.02)/.14,2.));
  SC=mix(vec3(1.,.38,.1),vec3(1.,.94,.84),smoothstep(0.,.28,E));
  vec4 P=mix(seasonP(floor(se)),seasonP(floor(se)+1.),smoothstep(.8,1.,fract(se)));
  vec3 base=skyCol(rd);float mu=dot(rd,SUN);
  vec3 ring=SC*pow(max(mu,0.),10.)*.22*(WT*fi+.25*WD)*smoothstep(-.06,0.,E);
  vec3 haze=base+ring*.5;
  // stars, a stand-in aurora glow, moon
  vec2 cell=floor(vec2(X,Y)*90.);float hh=hash2(cell);vec2 sp=fract(vec2(X,Y)*90.)-.5-(vec2(hash2(cell+3.1),hash2(cell+7.7))-.5)*.6;
  float star=step01(hh-.93)*exp(-dot(sp,sp)*90.)*smoothstep(.32,.5,Y);
  vec3 col=base+star*vec3(.85,.9,1.)*NIGHT;
  float glow=NIGHT*ah*P.y;
  vec3 lights=NIGHT>0.?aur(point):vec3(0);col+=lights*1.15*glow;
  col+=milkyWay(rd);
  float ecl=ec*smoothstep(.8,.95,mf)*smoothstep(.1,.03,min(ph,1.-ph));
  // The moon is measured on the screen, so its disc stays round away from the middle.
  vec3 moA=vec3(0.,0.,1.);vec3 moS=vec3(moA.z,0.,-moA.x);float moZ=dot(MSKY,moA);
  if(moZ>.05){vec2 moP=(vec2(dot(rd,moS),rd.y)/dot(rd,moA)-vec2(dot(MSKY,moS),MSKY.y)/moZ)/.0245;float moD=dot(moP,moP);
    if(moD<1.1){vec3 moN=vec3(moP,sqrt(max(1.-moD,0.)));float th=3.14159*(1.-mf);
      float moL=smoothstep(-.12,.3,dot(moN,vec3(sin(th),0.,cos(th))));
      float alb=mix(.6,1.,smoothstep(.34,.68,fbm2(moP*1.6+vec2(3.,7.))))*(.78+.22*moN.z);
      // The dark side is the sky and the aurora in front of it, with a trace of earthshine, so it melts into the night.
      vec3 face=mix(base+lights*1.15*glow+vec3(.03,.035,.05)*alb*(1.-mf),vec3(.96,.95,.91)*alb,moL);
      face=mix(face,vec3(.62,.2,.09)*alb*(.5+.22*moP.x),ecl);
      col=mix(col,face,smoothstep(1.08,.74,moD)*NIGHT);}
    col+=vec3(.8,.86,1.)*.2/(1.+.3*moD)*mf*(2.-mf)*(1.-.8*ecl)*NIGHT;}
  col+=SC*(smoothstep(.99935,.9997,mu)*6.+pow(max(mu,0.),300.)*1.2)*smoothstep(-.06,0.,E)+ring;
  vec3 CL=vec3(1.)*WD+vec3(.95,.5,.33)*WT*1.2*fi+vec3(.03,.04,.08)*NIGHT;
  if(rd.y>.02){vec2 at=rd.xz/(rd.y+.15);vec2 al=vec2(at.x*.8+at.y*.6,at.y*.8-at.x*.6);float st=fbm2(vec2(al.x*.35+tm*.002,al.y*2.6))*.7+fbm2(vec2(al.x*1.2,al.y*7.))*.3;
    col=mix(col,CL,.5*smoothstep(.78-.3*ci,1.02-.3*ci,st)*smoothstep(.02,.25,rd.y));}
  if(rd.y>.004){vec2 cu=rd.xz/(rd.y+.08)*.7+vec2(3.,1.);float d=fbm2(cu*1.4)*.65+fbm2(cu*4.3)*.35;
    float cov=smoothstep(1.05-cl,1.27-cl,d)*smoothstep(.004,.12,rd.y)*mix(1.,.45,NIGHT);
    vec3 lc=vec3(1.)*WD*1.05+mix(vec3(.75,.35,.4),vec3(1.,.55,.3),max(mu,0.)*max(mu,0.))*WT*1.2*fi+vec3(.025,.035,.07)*NIGHT;
    lc=mix(lc*.7,lc*1.15,smoothstep(.55,.85,d));col=mix(col,lc,cov*.85);}
  if(sr>.01&&rd.y>.0){vec2 at=rd.xz/(rd.y+.12)*1.3+vec2(tm*.006,0.);
    float deck=smoothstep(.3,.55,fbm2(at*.5+7.)+.4*sr)*smoothstep(.02,.2,rd.y);float mm=0.,sh=0.;vec2 s2=normalize(SUN.xz+vec2(1e-3));
    vec2 wq=at+(vec2(fbm2(at*1.3),fbm2(at*1.3+5.))-.5)*.5;
    for(int k=0;k<3;k++){vec2 c=wq*(2.2+1.7*float(k))+float(k)*7.3;vec2 id=floor(c);vec2 f=fract(c)-.5-(vec2(hash2(id),hash2(id+31.))-.5)*.3;float rr=.22+.12*hash2(id+9.);
      float b=max(1.-dot(f,f)/(rr*rr),0.);b=b*b*(3.-2.*b);if(b>mm){mm=b;sh=dot(f,s2)/rr;}}
    vec3 dk=haze*.3+CL*.07+vec3(.02,.022,.03)*WD;
    col=mix(col,dk*(1.+.5*fbm2(at*2.))+CL*.42*mm*(.55+.45*sh)*smoothstep(.3,.6,deck),deck*sr*.96);}
  float winter0=smoothstep(1.4,.8,P.x);
  {float bw=sr*smoothstep(.08,.3,E);if(bw>.01){float bm=dot(rd,normalize(vec3(-.14*sign(SUN.x),-.21,.97)));
    for(int k=0;k<2;k++){float bt=k==0?(bm-.845)/.042:1.-(bm-.755)/.044;
      if(bt>0.&&bt<1.){vec3 hc2=clamp(abs(fract(bt*sqrt(bt)*.8+vec3(0.,.6667,.3333))*6.-3.)-1.,0.,1.);
        col+=hc2*sqrt(sin(3.14159*bt))*bw*(k==0?.3:.1)*(1.-winter0)*mix(1.,.55,smoothstep(.1,.4,rd.y));}}
    col+=vec3(.05,.055,.06)*bw*smoothstep(.887,.9,bm);}}
  fogTint=haze*1.12+SC*WT*.06+vec3(.012,.016,.03)*NIGHT;fogAmt=mi*(.55+.45*WT+.2*NIGHT);
  vec3 deep=mix(haze*.3,vec3(.035,.07,.13)*(WD+.8*WT)+vec3(.006,.01,.02)*NIGHT,.65);
  for(int k=0;k<7;k++){float f=float(k)/6.;
    float sk=.455-.06*smoothstep(.75,.1,X)-.018*float(k)+(.11-.006*float(k))*(ridge1(X*(1.7+.3*float(k))+float(k)*11.3)-.3);
    col=fogBand(col,Y,X,sk-.004,float(k));
    vec3 lc=mix(haze,deep,.04+.48*pow(f,1.6));
    lc=mix(lc,haze*1.03,.85*smoothstep(0.,.16,sk-Y)*(1.-.45*f));
    col=mix(col,lc,smoothstep(1.2/size.y,-1.2/size.y,Y-sk));}
  // land
  float pa=1./(1.5*size.y);
  float t=.6,hit=0.,lt=t,near=1e3,tn=0.,lg=1e3;
  for(int j=0;j<2;j++)for(int i=0;i<48;i++){if(hit<.5&&t<140.){vec3 pos=ro+rd*t;float gap=pos.y-ground(pos.xz,0.);lg=gap;float r=gap/(2.*pa*t);if(r<near){near=r;tn=t;}if(gap<.0008*t)hit=1.;else{lt=t;t+=max(.003*t,.3*gap);}}}
  if(hit<.5&&t<140.&&(near>1.||lg<12.*pa*t))hit=1.;
  float cover=hit>.5?1.:clamp(1.-near,0.,1.);
  if(cover>0.){
  if(hit>.5){float a=lt,b=t;for(int i=0;i<6;i++){float m=.5*(a+b);vec3 pm=ro+rd*m;if(pm.y-ground(pm.xz,0.)<0.)b=m;else a=m;}t=.5*(a+b);}else t=tn;
  vec3 pos=ro+rd*t;float ee=.002*t+.001;float hc=pos.y;
  vec3 n=normalize(vec3(ground(vec2(pos.x-ee,pos.z),1.)-ground(vec2(pos.x+ee,pos.z),1.),2.*ee,ground(vec2(pos.x,pos.z-ee),1.)-ground(vec2(pos.x,pos.z+ee),1.)));
  float grain=fbm2(pos.xz*5.);float clump=fbm2(pos.xz*.9);
  float forest=smoothstep(1.8,1.25,hc+.6*(clump-.5))*smoothstep(.55,.72,n.y)*smoothstep(.25,.45,clump+.3);
  float crown=smoothstep(.3,.75,noise2(pos.xz*28.)*.55+noise2(pos.xz*75.)*.45);
  float far=smoothstep(10.,30.,t);
  float snow=smoothstep(.42,.66,n.y+.22*(grain-.5))*smoothstep(P.x,P.x+.6,hc+.5*(grain-.5));
  vec3 rock=mix(vec3(.06,.055,.05),vec3(.2,.17,.15),fbm2(vec2(pos.x*9.,pos.y*30.)))*mix(.55,1.,smoothstep(.3,.8,n.y));
  vec3 meadow=mix(vec3(.06,.05,.035),vec3(.05,.1,.025),P.w);meadow=mix(meadow,vec3(.14,.085,.03),P.z);
  vec3 alb=mix(rock,meadow,smoothstep(.72,.88,n.y)*smoothstep(1.7,1.1,hc));
  float tree=forest*mix(crown,.75,far);
  vec3 pine=mix(vec3(.008,.022,.014),vec3(.17,.08,.02),P.z*smoothstep(.55,.65,grain));
  alb=mix(alb,pine,tree)*(1.-.45*forest*(1.-crown)*(1.-far)*(1.-snow));
  alb=mix(alb,vec3(.92,.95,1.),snow*(1.-.7*tree*crown));
  float line=mix(3.8,-1.,smoothstep(-.02,.25,E));
  float lit=smoothstep(line,line+.9,hc)*smoothstep(-.035,.01,E);
  vec3 sunL=SC*clamp(dot(n,SUN),0.,1.)*lit*3.4*(.35+.65*smoothstep(0.,.2,E));
  vec3 amb=pow(skyCol(vec3(0,1,0)),vec3(2.2))*(.5+.5*n.y)*1.2;
  vec3 lc=alb*(sunL+amb);
  lc+=alb*vec3(.62,.7,.92)*.9*clamp(dot(n,MOON),0.,1.)*NIGHT;
  lc+=alb*vec3(.04,.13,.11)*(.4+.6*n.y)*NIGHT*mix(.3,1.,ah)*P.y;
  lc+=vec3(1.,.45,.5)*snow*.6*exp(-pow((E+.01)/.05,2.))*smoothstep(2.,3.4,hc);
  lc*=mix(.8,1.,smoothstep(2.,18.,t));
  lc=pow(1.-exp(-lc*1.5),vec3(.4545));
  lc=mix(lc,haze,1.-exp(-.028*t));
  lc=mix(lc,haze,.3*smoothstep(2.6,.9,hc)*smoothstep(7.,18.,t));
  lc=mix(lc,fogTint,fogAt(hc,t,pos.xz));
  float shine=dot(lc,vec3(.3,.5,.2));lc+=lights*smoothstep(.35,.8,shine)*.35*glow;
  col=mix(col,lc,cover*(1.-smoothstep(30.,38.,t))*(1.-smoothstep(21.,29.,t)*smoothstep(1.5,.7,hc)));
  }
  vec2 cq=vec2(q.x,Y)+sw*1.5/22.;
  if(cq.y>.4&&cq.y<.78){float sn=0.;
    for(int sIdx=0;sIdx<2;sIdx++){vec2 sm=sIdx==0?vec2(-.368,.555):vec2(.154,.535);vec2 dd=vec2((cq.x-sm.x-.04)/.3,(cq.y-sm.y+.03)/.11)+(fbm2(vec2(cq.x*4.-tm*.008,cq.y*4.))-.5)*.7;sn=max(sn,smoothstep(1.,0.,dot(dd,dd)));}
    float d=cden(cq.x,cq.y,sn);
    if(d>-.08){vec2 L=normalize(vec2(SUN.x,max(E,0.)+.3));
      float lit=exp(-4.*max(cden(cq.x+L.x*.03,cq.y+L.y*.03,sn),0.));
      vec3 cc=mix(mix(haze*.8,CL*.6,.5),CL*1.15,lit);
      col=mix(col,cc,max(smoothstep(0.,.08,d),.3*smoothstep(-.08,0.,d))*.95*cp);}}
  if(ln>.01){for(int sIdx=0;sIdx<2;sIdx++){vec2 sm=sIdx==0?vec2(-.368,.555):vec2(.154,.535);float sd=sIdx==0?1.7:4.1;
    for(int i=0;i<4;i++){float fi2=float(i);float wv=fbm2(vec2(cq.x*7.+sd+fi2*3.-tm*.005,cq.y*30.));
      float dx=(cq.x-sm.x-.012*fi2-.01*sin(tm*.025+sd+fi2))/(.15-.027*fi2+.02*sin(tm*.01+fi2*2.+sd));
      float dy=(cq.y-sm.y+.012-.024*fi2)/(.0085+.003*noise1(cq.x*6.+fi2*5.+sd+tm*.005));float dyy=dy>0.?dy:dy*1.8;
      float a=smoothstep(1.,.25,dx*dx+dyy*dyy+(wv-.5)*.5);
      col=mix(col,mix(mix(haze*.8,CL*.6,.5),CL*1.15,clamp(.55+.5*dy+(wv-.5),0.,1.)),a*.9*ln);}}}
  float winter=smoothstep(1.4,.8,P.x);
  // pines standing on the land, slice by slice from far to near
  vec3 ambT=pow(skyCol(vec3(0,1,0)),vec3(2.2))*1.2;float tzr=cover>.5?t*rd.z:1e3;float ax=rd.x/rd.z;
  float lineT=mix(3.8,-1.,smoothstep(-.02,.25,E));
  for(int k=15;k>=0;k--){float zk=7.5*pow(1.076,float(k));float cw=.1;float ci=floor((sw.x+ax*zk)/cw);
    float h1=hash1(ci*1.37+float(k)*17.3),h2=hash1(ci*2.91+float(k)*5.1);float zc=zk*(1.+(h1-.5)*.04);
    if(zc<tzr+.3){float cx=(ci+.5+(h2-.5)*.5)*cw*zc/zk;vec2 c=vec2(cx,zc);float base=ground(c,0.);
      float tl=1.75+.8*(noise2(c*.45)-.5);float fm=smoothstep(tl,tl-.45,base)*smoothstep(.18,.4,noise2(c*.7+3.)+.3*h1);
      float h3=hash1(ci*4.73+float(k)*9.7);float tall=(.14+.2*h2*h2+.06*h3)*mix(.4,1.,fm);float yw=1.7+sw.y+rd.y/rd.z*zc;float tt=(yw-base+.02)/tall;float dx=sw.x+ax*zc-cx-(h3-.5)*.06*tall*clamp(tt,0.,1.);
      float tiers=5.+9.*h3;float tier=fract(tt*tiers+h2+.35*noise1(tt*3.+ci));float sgn=step(0.,dx);float aa=2.5*zc/(1.5*size.y);
      float w=tall*(.19+.1*h1)*pow(clamp(1.-tt,0.,1.),.7+.5*h2)*(.72+.28*pow(1.-tier,1.5))*(.75+.5*noise1(tt*(9.+8.*h1)+ci*31.+sgn*17.))+tall*.012*step(tt,1.);
      float m=smoothstep(w+aa,w-aa,abs(dx))*step01(tt)*step01(1.-tt)*step(.15,fm);
      if(m>0.){float sd=clamp(.35+.65*dx/(w+1e-4)*sign(SUN.x),0.,1.);
        vec3 pa=mix(vec3(.012,.035,.022),vec3(.03,.06,.03),h1);pa=mix(pa,vec3(.2,.11,.02),P.z*step(.6,h2));
        pa*=mix(1.,.84,tier)*(.8+.4*noise2(vec2(dx*60.+ci*7.,yw*60.)))*mix(.6,1.1,clamp(tt,0.,1.));
        pa=mix(pa,vec3(.92,.95,1.),winter*.55*smoothstep(.4,.7,noise2(vec2(dx*45.+ci,yw*28.)))*smoothstep(.7,.2,tier));
        float litH=smoothstep(lineT,lineT+.9,base+tall)*smoothstep(-.035,.01,E);
        vec3 lc=pa*(ambT*.7+SC*sd*3.*litH*(.35+.65*smoothstep(0.,.2,E))+vec3(.62,.7,.92)*.5*NIGHT);
        lc=pow(1.-exp(-lc*1.5),vec3(.4545));lc=mix(lc,haze*.8,.08+.92*(1.-exp(-.03*zc)));
        lc=mix(lc,fogTint,fogAt(yw,zc,c));col=mix(col,lc,m);}}}
  col=mix(col,fogTint,.25*smoothstep(.2,0.,Y)*(.55+.45*fbm2(vec2(X*2.5+tm*.012,Y*9.-tm*.004))));
  float fg=0.;for(int k=0;k<2;k++){float sc=9.+7.*float(k);vec2 g=vec2(X*sc+float(k)*3.7,Y*sc);float sd=hash2(floor(g)+vec2(float(k)*17.,0.));float tu=sd*6.2832;
    vec2 d=fract(g)-vec2(.5+.3*sin(tm*(.3+.4*sd)+tu),.5+.3*cos(tm*(.23+.3*sd)+tu*1.7));float bl=pow(max(sin(tm*(1.2+2.*sd)+tu*3.),0.),3.);
    fg+=step01(sd-.45)*bl*(exp(-dot(d,d)*900.)+.25*exp(-dot(d,d)*120.));}
  col+=vec3(.85,1.,.35)*fg*ff*P.w*smoothstep(.74,.79,ph)*smoothstep(1.,.9,ph)*smoothstep(.36,.2,Y);
  if(sr>.01){float rx=(X+Y*.18);float rn=noise2(vec2(rx*330.,Y*7.+tm*6.))*(.5+.5*noise2(vec2(rx*9.+tm*.2,Y*2.+tm*1.5)));
    col=mix(col,haze*.9+.04,sr*(1.-winter0)*(.16+.22*smoothstep(.45,.85,rn)));
    float lt=tm/3.5,cell=floor(lt),fr=fract(lt);float fl=step(.55,hash1(cell*7.3))*sr*(1.-winter0)*exp(-fr*9.)*(.55+.45*sin(fr*70.));
    float bx=W*(.15+.7*hash1(cell*3.1));float path=bx+.06*(noise1(Y*14.+cell)-.5)+.02*(noise1(Y*55.+cell*2.)-.5)+(Y-.9)*.2*(hash1(cell+.5)-.5);
    float bolt=(smoothstep(.004,0.,abs(X-path))+.2*exp(-abs(X-path)*50.))*smoothstep(.44,.52,Y);
    col+=vec3(.75,.8,1.)*fl*(bolt*3.+.15+.3*exp(-abs(X-bx)*2.5));}
  {float bz=sr*winter0;float fall=max(sf,sr)*winter0;if(fall>.01){float fk=0.;
    for(int k=0;k<3;k++){float fk2=float(k);float sc=13.+11.*fk2;
      vec2 g=vec2(X*sc+tm*(.12+1.6*bz)*(1.+.3*fk2)+.25*sin(Y*4.+tm*.3+fk2*2.),Y*sc+tm*(.5+.25*fk2)*(1.+.8*bz));vec2 id=floor(g)+fk2*19.;
      vec2 f=fract(g)-.5-(vec2(hash2(id),hash2(id+7.))-.5)*.6;
      fk+=step(1.-(.2+.6*fall),hash2(id+3.))*smoothstep(.1-.02*fk2,.02,length(f))*(1.-.25*fk2);}
    col=mix(col,haze*1.05+.12,bz*.4*(.75+.25*fbm2(vec2(X*2.+tm*.4,Y*3.))));
    col=mix(col,vec3(.9,.93,1.)*(WD+.6*WT+.3*NIGHT),clamp(fk,0.,1.)*.85);}}
  gl_FragColor=vec4(col,1);
}