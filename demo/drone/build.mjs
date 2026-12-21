// Builds aurora-drone.html: the old one-pass picture (reference) beside the new drone renderer.
import { readFileSync, writeFileSync } from 'node:fs'
const here = new URL('.', import.meta.url).pathname
const rockParts = Object.fromEntries(readFileSync(here + 'src/rock.glsl', 'utf8').split('//## ').slice(1).map(s => [s.slice(0, s.indexOf('\n')), s.slice(s.indexOf('\n') + 1)]))
const base = readFileSync(here + '../base/fs.glsl', 'utf8')
const cut = base.indexOf('void main(){')
let lib = base.slice(0, cut).replace(/^precision highp float;\n/, '').replace(/^uniform [^\n]*\n/, '')
let main = base.slice(cut)
const U = 'uniform vec2 size;uniform float ph,se,cl,fi,mi,mf,ah,hu,tm,ff,ec,ci,cp,ln,sr,sf,wf,dip,fadeIn;\n'
const rep = (s, a, b) => { if (!s.includes(a)) throw new Error('missing: ' + a.slice(0, 60)); return s.split(a).join(b) }
// reference: the old picture with the sway off
const ref = 'precision highp float;\n' + U + lib + rep(main, 'vec2 sw=vec2(.2*sin(tm*.07),.05*sin(tm*.045+1.));', 'vec2 sw=vec2(0.);')
// new composite
lib = rep(lib, 'vec3 rd=normalize(vec3(q.x,q.y+.1,.8));if(rd.y<.01)', 'vec3 rd=normalize(vec3(q.x,q.y+.1,.8));rd=vec3(rd.x*cos(yaw)+rd.z*sin(yaw),rd.y,rd.z*cos(yaw)-rd.x*sin(yaw));if(rd.y<.01)')
// the river: a valley carved along a winding line, flooded to a level plane
lib = rep(lib, 'float ground(vec2 p,float detail){', 'float ground(vec2 p,float detail);float rawGround(vec2 p,float detail){') + `
const float WATER=.27;
float riverZ(float x){return 10.2+.9*sin(.3*x-2.02)+.35*sin(.75*x);}
// The valley widens into a lake left of the middle.
float valley(vec2 p){float x=(p.x+2.5)/2.2;return smoothstep(1.6,.5,abs(p.y-riverZ(p.x))/(1.+1.3*exp(-x*x)));}
float bed(vec2 p,float detail){return mix(rawGround(p,detail),WATER-.06,valley(p));}
float ground(vec2 p,float detail){float v=valley(p);return max(mix(rawGround(p,detail),WATER-.06,v),WATER-1.+smoothstep(0.,.2,v));}
// A small sailing boat seen side on: p in world units from the middle of its waterline, the bow toward +x, e the blur of one pixel.
vec4 boat(vec2 p,float e){
  float hy=clamp(p.y/.024,0.,1.);float hw=.066*(.7+.3*hy);
  float hull=smoothstep(e,-e,abs(p.x-.004-.012*hy)-hw)*smoothstep(-e,e,p.y)*smoothstep(e,-e,p.y-.024);
  vec3 c=mix(vec3(.11,.07,.045),vec3(.8,.78,.72),smoothstep(.017,.02,p.y));float a=hull;
  float mast=smoothstep(e,-e,abs(p.x-.006)-.0022)*step(.024,p.y)*smoothstep(e,-e,p.y-.2);
  c=mix(c,vec3(.2,.14,.09),mast);a=max(a,mast);
  float t=clamp((p.y-.04)/.15,0.,1.),jt=clamp((p.y-.034)/.14,0.,1.);
  float sail=smoothstep(-e,e,p.y-.04)*smoothstep(e,-e,p.y-.19)*smoothstep(e,-e,p.x-.002)*smoothstep(-e,e,p.x+.072*pow(1.-t,.8));
  sail=max(sail,smoothstep(-e,e,p.y-.034)*smoothstep(e,-e,p.y-.174)*smoothstep(-e,e,p.x-.011)*smoothstep(e,-e,p.x-.011-.052*(1.-jt)));
  c=mix(c,vec3(.93,.9,.83)*(.8+.2*smoothstep(-.07,.01,p.x))*(.96+.04*sin(p.y*260.)),sail);
  return vec4(c,max(a,sail));
}
// How well a tree grows at a spot: under the treeline, in clumps, inside the belt, above the water, on ground that is not steep. luck is the tree's own draw.
// Where a kind sits in the tree picture, in the order of the kinds' colours, so two kinds blended at an edge give a colour between them.
float slotOf(float k){return k<1.5?k:k<2.5?3.:k<3.5?4.:k<4.5?2.:k<5.5?6.:k<6.5?7.:5.;}
float kindOf(float s){return s<1.5?s:s<2.5?4.:s<3.5?2.:s<4.5?3.:s<5.5?7.:s<6.5?5.:6.;}
float treeline(vec2 at){return 1.75+.8*(noise2(at*.45)-.5);}
float stand(vec2 at,float base,float steep,float luck){float tl=treeline(at);
  return smoothstep(tl,tl-.45,base)*smoothstep(.18,.4,noise2(at*.7+3.)+.3*luck)*smoothstep(6.4,7.6,at.y)*(1.-smoothstep(22.2,23.4,at.y))*step(WATER+.03,base)*smoothstep(1.15,.75,steep);}
// The forest floor: earth and grass on gentle ground up to the treeline, gold in autumn, snow in the cold. up is how level it lies, grain its fine noise.
vec3 forestFloor(vec3 alb,float hgt,float up,float grain,float green,float gold,float cold){
  float cover=smoothstep(2.05,1.5,hgt+.5*(grain-.5))*smoothstep(.42,.66,up+.2*(grain-.5))*step(WATER+.02,hgt);
  vec3 grass=mix(mix(vec3(.075,.06,.04),vec3(.045,.085,.024),green),vec3(.17,.115,.035),gold)*(.55+.9*grain);
  vec3 turf=mix(vec3(.065,.05,.036),grass,smoothstep(.2,.55,grain+.3*up));
  return mix(mix(alb,turf,cover),vec3(.92,.95,1.),cover*cold*.9);}
`
// The film look: a thin valley haze on clear days, stronger haze by distance, and the grade at the end.
lib = rep(lib, 'clamp(fogAmt*1.5*low', 'clamp(max(fogAmt,.14+.08*WT)*1.5*low') + readFileSync(here + 'src/film.glsl', 'utf8')
let m = main
m = rep(m, 'vec2 sw=vec2(.2*sin(tm*.07),.05*sin(tm*.045+1.));vec3 ro=vec3(sw.x,1.7+sw.y,0);vec3 rd=normalize(vec3(q.x,q.y+.21,1.5));',
  // The opening tilt: `dip` is how far the horizon sits below its place. H stays the height on the screen, Y and q become heights in the settled frame.
  'vec2 uv=point/size;float H=Y;Y+=dip;q.y+=dip;point.y+=dip*size.y;vec3 ro=cam;vec3 rr=vec3(cos(yaw),0.,-sin(yaw)),fw=vec3(sin(yaw),0.,cos(yaw));vec3 rdu=rr*q.x+vec3(0.,q.y+.21,0.)+fw*1.5;vec3 rd=normalize(rdu);float Xs=X+1.5*yaw;')
m = rep(m, 'vec3 moA=vec3(0.,0.,1.);', 'vec3 moA=fw;')
// The rain and the snow hang in the air, as in the mod's `storm` and `snow` engines: `flown` is how far the camera has flown, in snow cells to its right and snow layers forward.
m = rep(m, 'float rx=(X+Y*.18);float rn=noise2(vec2(rx*330.,Y*7.+tm*6.))*(.5+.5*noise2(vec2(rx*9.+tm*.2,Y*2.+tm*1.5)));',
  'float rx=Xs+flown.z/36.+Y*.18,ry=Y+cam.y*.25;float rn=noise2(vec2(rx*330.,ry*7.+tm*6.))*(.5+.5*noise2(vec2(rx*9.+tm*.2,ry*2.+tm*1.5)));')
{
  const a = m.indexOf('if(fall>.01){float fk=0.;'), b = m.indexOf('  gl_FragColor=vec4(col,1);')
  if (a < 0 || b < a) throw new Error('missing: the snow')
  m = m.slice(0, a) + `if(fall>.01){float fk=0.;float sx=q.x+1.5*yaw,sy=Y-.29;
    for(int k=0;k<4;k++){float fk2=float(k);float dp=fract((fk2+.5-flown.y)/4.)*4.;float sc=15.5+17.*dp,sp=1.-.17*fk2;
      vec2 g=vec2(sx*sc+tm*(.1+1.6*bz)*sp+.35*sin(Y*5.+tm*.4+fk2*2.)+flown.x,sy*sc+tm*(.9+.8*bz)*sp+cam.y*9.);vec2 id=floor(g)+fk2*19.;
      float big=hash2(id+vec2(11.,5.));vec2 f=fract(g)-.5-(vec2(hash2(id),hash2(id+7.))-.5)*.7-vec2(sin(tm*(.7+big)+big*40.)*.08,0.);
      fk+=step01(hash2(id+3.)-.75+.55*fall)*smoothstep(.035+.06*big*big,.01,length(f))*(.45+.55*big)*(1.09-.18*dp)*smoothstep(0.,.5,dp)*smoothstep(4.,3.5,dp);}
    col=mix(col,haze*1.05+.12,bz*.4*(.75+.25*fbm2(vec2(Xs*2.+tm*.4,Y*3.))));
    col=mix(col,vec3(.9,.93,1.)*(WD+.6*WT+.3*NIGHT),clamp(fk,0.,1.)*.7*smoothstep(0.,.05,fall));}}
` + m.slice(b)
}
// As in the mod: the sky's lights and clouds are drawn above a line of the screen alone. While the camera tilts down, the sky under it keeps its stars and the rest fades out toward it.
m = rep(m, 'vec3 col=base+star*vec3(.85,.9,1.)*NIGHT;', 'vec3 col=base+star*vec3(.85,.9,1.)*NIGHT;vec3 plain=col;float tilting=smoothstep(0.,.25,dip);')
m = rep(m, '  fogTint=haze*1.12', '  col=mix(plain,col,H>.35?mix(1.,smoothstep(.36,.8,H),tilting):0.);\n  fogTint=haze*1.12')
m = rep(m, 'vec2 cell=floor(vec2(X,Y)*90.);float hh=hash2(cell);vec2 sp=fract(vec2(X,Y)*90.)', 'vec2 cell=floor(vec2(Xs,Y)*90.);float hh=hash2(cell);vec2 sp=fract(vec2(Xs,Y)*90.)')
// The far ranges: each one stands on a circle round the home view, so it holds its bearing and its height over the horizon in flight.
m = rep(m, 'float sk=.455-.06*smoothstep(.75,.1,X)-.018*float(k)+(.11-.006*float(k))*(ridge1(X*(1.7+.3*float(k))+float(k)*11.3)-.3);\n    col=fogBand(col,Y,X,sk-.004,float(k));',
  `float rad=480.-55.*float(k);vec2 way=rr.xz*q.x+fw.xz*1.5;float al=dot(ro.xz,way),sp=dot(way,way);
    float tf=(sqrt(al*al-sp*(dot(ro.xz,ro.xz)-rad*rad))-al)/sp;vec2 hit=ro.xz+way*tf;float sx=1.5*atan(hit.x,hit.y)+.8;
    float sk=.29+((.165-.06*smoothstep(.75,.1,sx)-.018*float(k)+(.11-.006*float(k))*(ridge1(sx*(1.7+.3*float(k))+float(k)*11.3)-.3))*rad/1.5+1.7-ro.y)/tf;
    col=fogBand(col,Y,1.5*(yaw+atan(q.x,1.5))+.8,sk-.004,float(k));`)
const l0 = m.indexOf('  // land'), l1 = m.indexOf('  vec3 pos=ro+rd*t;float ee=.002*t+.001;float hc=pos.y;')
const l2 = m.indexOf('  float grain=fbm2(pos.xz*5.);')
if (l0 < 0 || l1 < 0 || l2 < 0) throw new Error('land block')
m = m.slice(0, l0) + `  // land: the depth comes from the land pass, the fine normal and the forest from the atlas
  vec4 g4=texture(gb,uv);float cover=g4.y;float t=0.;
  if(cover>0.){
  float zd=g4.x;vec3 pos=ro+rdu*(zd/1.5);t=zd*length(rdu)/1.5;float hc=pos.y;
` + rockParts.surface + rep(rep(rep(rep(rep(rep(m.slice(l2), '  float grain=fbm2(pos.xz*5.);float clump=fbm2(pos.xz*.9);\n  float forest=smoothstep(1.8,1.25,hc+.6*(clump-.5))*smoothstep(.55,.72,n.y)*smoothstep(.25,.45,clump+.3);\n', ''),
  '  float snow=smoothstep(.42,.66,n.y+.22*(grain-.5))*smoothstep(P.x,P.x+.6,hc+.5*(grain-.5));\n  vec3 rock=mix(vec3(.06,.055,.05),vec3(.2,.17,.15),fbm2(vec2(pos.x*9.,pos.y*30.)))*mix(.55,1.,smoothstep(.3,.8,n.y));\n', ''),
  'vec3 alb=mix(rock,meadow,smoothstep(.72,.88,n.y)*smoothstep(1.7,1.1,hc));', 'vec3 alb=mix(rock,meadow,mead);'),
  'alb=mix(alb,vec3(.92,.95,1.),snow*(1.-.7*tree*crown));', 'alb=mix(alb,vec3(.84,.89,.97),snow*(1.-.7*tree*crown));'),
  '*(.5+.5*n.y)*1.2;\n', '*(.5+.5*n.y)*1.2*occ;\n'),
  // A little warm light bounced up from the sunlit ground, and a rim from the sky on edges seen side on.
  '  vec3 lc=alb*(sunL+amb);\n', '  vec3 lc=alb*(sunL+amb+SC*lit*.25*max(SUN.y,0.)*(1.-n.y)+amb*.6*pow(1.-max(dot(n,-rd),0.),4.));\n')
// the forest floor: earth and grass where the trees stand
m = rep(m, 'vec3 alb=mix(rock,meadow,mead);', 'vec3 alb=mix(rock,meadow,mead);\n  alb=forestFloor(alb,hc,n.y,grain,P.w,P.z,smoothstep(1.4,.8,P.x));')
m = rep(m, '  lc=pow(1.-exp(-lc*1.5),vec3(.4545));\n  lc=mix(lc,haze,1.-exp(-.028*t));', `  lc=pow(1.-exp(-lc*1.5),vec3(.4545));
  if(wet>0.){
    // The river: ripples drawn out along the flow, the sky mirrored in them, the banks as a dark band low in the mirror.
    float fl=tm*.12;vec3 w1=noised(vec2(pos.x*5.-fl*2.,pos.z*11.)+3.),w2=noised(vec2(pos.x*13.-fl*3.5,pos.z*23.)+7.);
    vec2 rip=(w1.yz*.035+w2.yz*.02)*(1.-.6*smoothstep(4.,16.,t));
    vec3 wn=normalize(vec3(rip.x,1.,rip.y));vec3 rr=reflect(rd,wn);rr.y=abs(rr.y);
    float fres=.03+.97*pow(1.-max(dot(-rd,wn),0.),5.);
    // Low in the mirror stands the land across the water: forest at its foot, rock above, under a ragged skyline.
    float day=smoothstep(-.1,.15,E);float ridge=.06+.13*noise1(Xs*2.3+4.)+.04*noise1(Xs*7.+1.);
    vec3 flank=mix(mix(vec3(.04,.07,.045),vec3(.17,.17,.18),smoothstep(.35,.8,rr.y/ridge)),haze,.3)*(.12+.88*day);
    vec3 refl=mix(skyCol(rr),flank,.92*smoothstep(ridge+.025,ridge-.025,rr.y));
    refl+=SC*2.*pow(max(dot(rr,SUN),0.),600.)*smoothstep(-.02,.05,E)+vec3(.62,.7,.92)*pow(max(dot(rr,MOON),0.),400.)*NIGHT;
    vec3 deep=mix(vec3(.05,.11,.1),vec3(.012,.035,.045),wet)*(.08+.92*day);
    vec3 water=mix(deep,refl,fres);
    // In winter it freezes over: pale ice that still mirrors a little.
    vec3 ice=pow(1.-exp(-vec3(.6,.7,.8)*(sunL+amb)*1.5),vec3(.4545));
    water=mix(water,mix(ice,refl,.2),smoothstep(1.4,.8,P.x)*.9);
    lc=mix(lc,water,smoothstep(0.,.35,wet));
  }
  {// A waterfall down the near face of each main summit, running after rain: white where it drops, a stream where the slope eases, ice in winter.
    bool lf=pos.x<-1.;vec2 fa=lf?vec2(-3.38,12.95):vec2(1.52,11.8),fb=lf?vec2(-3.1,11.):vec2(1.62,10.);float seed=lf?0.:5.3;
    vec2 fd=fb-fa;float len=length(fd);fd/=len;vec2 fv=pos.xz-fa;float al=dot(fv,fd)/len;
    // It winds down the face, and its width swells and thins from ledge to ledge.
    float ac=fv.x*fd.y-fv.y*fd.x+(.09*(noise1(al*5.+seed)-.5)+.025*(noise1(al*19.+seed)-.5))*smoothstep(0.,.25,al);
    float coldF=smoothstep(1.4,.8,P.x);float flow=mix(wf,.55,coldF);
    float steep=smoothstep(.93,.6,n.y);
    // A drop fans out into a veil, and a ledge gathers it back into a stream.
    float fw_=(.01+.022*al)*(.5+.5*flow)*(.6+.8*noise1(al*8.+seed+3.))*(1.+1.5*steep);
    float ends=smoothstep(0.,.12,al)*smoothstep(1.,.96,al)*smoothstep(0.,.15,flow);
    // Long streaks that run down with the water, and strands that part round the rock.
    float st=.5+.5*noise2(vec2(ac*150.,al*len*(5.+9.*steep)-tm*(.5+1.6*steep)*(1.-coldF)));
    float strand=mix(1.,smoothstep(.3,.55,noise2(vec2(ac*80.+seed,al*len*2.5))),.65);
    vec3 wc=mix(mix(vec3(.45,.58,.64),vec3(.97,.98,1.),clamp(steep*(.4+.8*st),0.,1.)),vec3(.74,.86,.95),coldF*.8);
    vec3 wl=pow(1.-exp(-wc*(sunL+amb)*1.5),vec3(.4545));
    // Spray drifts off the steep drops and hangs where the water lands.
    float spray=(smoothstep(fw_*6.,fw_,abs(ac))*steep*.4+.45*exp(-dot(pos.xz-fb,pos.xz-fb)/.05))*ends*flow*(1.-coldF);
    lc=mix(lc,mix(haze,vec3(1.),.5),spray*(.6+.4*noise2(vec2(ac*20.+tm*.1,al*30.-tm*.3))));
    lc=mix(lc,wl,clamp(smoothstep(fw_,fw_*.2,abs(ac))*strand*(.5+.5*st)*(.5+.5*steep)+.3*steep*smoothstep(fw_*2.,fw_*.6,abs(ac))*st,0.,1.)*ends);
  }
  lc=mix(lc,haze,1.-exp(-.04*t));`)
m = rep(m, 'vec2 cq=vec2(q.x,Y)+sw*1.5/22.;', `vec2 cq=vec2(q.x+1.5*yaw,Y);
  // The summit clouds hang at the summits' depth: land nearer than that hides them, and a summit stands half inside its own cloud.
  float xl=sumL.x+1.5*yaw,xr=sumR.x+1.5*yaw;float reach=sumL.x>5.?(sumR.x>5.?12.:sumR.z):(sumR.x>5.?sumL.z:mix(sumL.z,sumR.z,clamp((cq.x-xl)/(xr-xl+1e-4),0.,1.)));
  float capShow=mix(1.,smoothstep(reach-.6,reach+.6,g4.x),cover)*mix(1.,smoothstep(.3,.45,H),tilting);`)
m = rep(m, '*.95*cp);}}', '*.95*cp*capShow);}}')
m = rep(m, 'a*.9*ln);}}}', 'a*.9*ln*capShow);}}}')
m = rep(m, 'vec2 sm=sIdx==0?vec2(-.368,.555):vec2(.154,.535);', 'vec3 s3=sIdx==0?sumL:sumR;vec2 sm=vec2(s3.x+1.5*yaw,s3.y);')
const p0 = m.indexOf('  // pines standing on the land'), p1 = m.indexOf('  col=mix(col,fogTint,.25*smoothstep(.2,0.,Y)')
if (p0 < 0 || p1 < 0) throw new Error('pines block')
m = m.slice(0, p0) + `  // two sailing boats on the lake, each with its wavering mirror image under it
  {float coldB=smoothstep(1.4,.8,P.x);
  vec3 lightB=SC*smoothstep(-.035,.01,E)*(.35+.65*smoothstep(0.,.2,E))*2.2+pow(skyCol(vec3(0,1,0)),vec3(2.2))*1.1+vec3(.62,.7,.92)*.5*NIGHT;
  for(int k=0;k<2;k++){float ph=tm*.02+float(k)*2.4;float bx=-2.5+2.3*sin(ph);
    vec3 rel=vec3(bx,WATER,riverZ(bx)+(k==0?-.3:.45))-ro;float zd=dot(rel,fw);
    if(zd>.3){float kk=1.5/zd;vec2 lp=vec2((X-.5*size.x/size.y-dot(rel,rr)*kk)/kk*sign(cos(ph)),(Y-rel.y*kk-.29)/kk);
      float under=step(lp.y,0.);lp=mix(lp,vec2(lp.x+.004*sin(lp.y*500.+tm*3.),-lp.y*1.5),under);
      vec4 b=boat(lp,1.2/(kk*size.y)*(1.+under));
      vec3 bc=pow(1.-exp(-b.rgb*lightB*1.5),vec3(.4545))*mix(1.,.5,under);bc=mix(bc,haze,1.-exp(-.04*zd));
      float vis=(1.-coldB)*((cover<.5||g4.x>zd-.2)?1.:0.)*mix(1.,.5*smoothstep(.2,0.,lp.y),under);
      col=mix(col,bc,b.a*vis);}}}
  // pines: drawn as cards into their own picture, lit here
  vec4 tr=texture(pinesTex,uv);
  if(tr.a>0.001){float z=tr.r/tr.a,lum=tr.g/tr.a,sv=tr.b/tr.a;float kind=kindOf(floor(sv/.35+.02));vec3 pp=ro+rdu*(z/1.5);
    float coldT=smoothstep(1.4,.8,P.x);
    float snowy=clamp((lum-.9)/7.1,0.,1.)*step(1.4,lum);float needles=lum>1.4?.9:lum;
    // Each tree gets a tone of its own from where it stands, on top of the slow drift from grove to grove.
    float nz=noise2(pp.xz*2.),own=noise2(pp.xz*9.+5.);
    vec3 pa=mix(vec3(.016,.034,.012),vec3(.038,.062,.018),nz);
    if(kind>.5)pa=mix(vec3(.024,.042,.014),vec3(.052,.074,.024),nz);
    vec3 twig=vec3(.07,.055,.045);
    if(kind>1.5)pa=mix(mix(mix(vec3(.03,.065,.018),vec3(.075,.115,.035),nz),vec3(.26,.15,.025)*(.7+.6*nz),P.z),twig,coldT);
    if(kind>2.5)pa=mix(mix(mix(vec3(.05,.1,.022),vec3(.1,.16,.04),own),vec3(.42,.3,.03)*(.7+.6*own),P.z),twig,coldT);
    if(kind>3.5)pa=mix(mix(mix(vec3(.022,.058,.014),vec3(.06,.105,.028),own),mix(vec3(.36,.09,.02),vec3(.42,.21,.03),own),P.z),twig,coldT);
    if(kind>4.5)pa=vec3(.085,.075,.068);
    // The tuft at a tree's foot is grass by the season.
    if(kind>6.5)pa=mix(mix(vec3(.075,.06,.04),vec3(.045,.085,.024),P.w),vec3(.17,.115,.035),P.z);
    pa*=needles*(.8+.4*own);
    pa=mix(pa,vec3(.92,.95,1.),snowy);
    float lineT=mix(3.8,-1.,smoothstep(-.02,.25,E));float litH=smoothstep(lineT,lineT+.9,pp.y)*smoothstep(-.035,.01,E);
    vec3 lc=pa*(pow(skyCol(vec3(0,1,0)),vec3(2.2))*1.1+SC*1.65*litH*(.35+.65*smoothstep(0.,.2,E))+vec3(.62,.7,.92)*.5*NIGHT);
    lc=pow(1.-exp(-lc*1.5),vec3(.4545));
    // The same air as the ground at its foot: haze by distance, the veil on the lower slopes, the valley fog.
    float tt=z*length(rdu)/1.5,veilT=.42*smoothstep(2.8,.9,pp.y)*smoothstep(6.,16.,tt),fogT=fogAt(pp.y,tt,pp.xz),airT=exp(-.04*tt)*(1.-veilT),clearT=airT*(1.-fogT);
    lc=mix(mix(haze,lc,airT),fogTint,fogT);
    // In thick air a tree stays a little darker than the slope behind it: a soft silhouette, gone by the far end of the forest.
    lc=mix(lc,min(lc,col*.86),smoothstep(.5,.2,clearT)*smoothstep(30.,16.,tt)*(1.-snowy));
    // A shadow has no leaf shade: there the ground keeps its own color, cooled to the blue of the sky that still lights it.
    // It shows only where the ground faces the light, and fades with the air in front of it like the tree that casts it.
    vec4 gk=texture(rockMap,uv);float faces=dot(normalize(vec3(gk.x,sqrt(max(1.-gk.x*gk.x-gk.y*gk.y,.01)),gk.y)),E<-.02?MOON:SUN);
    lc=mix(lc,col*mix(vec3(1.),mix(vec3(.52,.56,.66),vec3(.4,.5,.74),smoothstep(.35,.85,col.g)),smoothstep(0.,.2,faces)*clearT),1.-smoothstep(0.,.12,lum));col=mix(col,lc,min(tr.a,1.)*(1.-.15*smoothstep(8.,24.,tt)));}
` + m.slice(p1)
m = rep(m, '.3*smoothstep(2.6,.9,hc)*smoothstep(7.,18.,t)', '.42*smoothstep(2.8,.9,hc)*smoothstep(6.,16.,t)')
m = rep(m, 'gl_FragColor=vec4(col,1);', 'o=vec4(grade(col,uv,rd,haze)*fadeIn,fadeIn);')
const NU = 'uniform vec3 cam,sumL,sumR;uniform float yaw;uniform vec3 flown;uniform vec2 AO,AS;uniform sampler2D gb,atlas,pinesTex;\n'
const H = '#version 300 es\nprecision highp float;\n'
const passes = Object.fromEntries(readFileSync(here + 'src/passes.glsl', 'utf8').split('//## ').slice(1).map(s => [s.slice(0, s.indexOf('\n')), s.slice(s.indexOf('\n') + 1)]))
const S = { ref, sky: H + U + NU + 'out vec4 o;\n' + lib + rockParts.lib + m }
for (const [k, v] of Object.entries(passes)) S[k] = H + U + NU + lib + v
const html = readFileSync(here + 'src/page.html', 'utf8').replace('/*SHADERS*/', () => 'const SH=' + JSON.stringify(S) + ';').replace('/*PATH*/', () => readFileSync(here + 'src/path.js', 'utf8')).replace('/*TOOLS*/', () => readFileSync(here + 'src/tools.js', 'utf8'))
writeFileSync(here + 'aurora-drone.html', html)
console.log('aurora-drone.html', html.length)
