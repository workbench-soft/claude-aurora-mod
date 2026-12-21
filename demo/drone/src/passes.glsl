//## strata
// One texel per (screen column, depth plane): the land's height there, its slope from the eye, the depth.
uniform float W,ZD0,DZ,C;
uniform vec4 PL;uniform float S0,LOD;
// The depth of a plane. With LOD on the planes come in four blocks, each twice as far apart as the one before, and each stands on its own fixed grid in the world.
float depthOf(float j){if(LOD<.5)return ZD0+j*DZ;float g=.0125;return (j<192.?(PL.x+j)*g:j<384.?(PL.y+j-192.)*2.*g:j<640.?(PL.z+j-384.)*4.*g:(PL.w+j-640.)*8.*g)-S0;}
out vec4 o;
void main(){
  vec2 rr=vec2(cos(yaw),-sin(yaw)),fw=vec2(sin(yaw),cos(yaw));
  float qx=(gl_FragCoord.x/C-.5)*W;float zd=depthOf(floor(gl_FragCoord.y));
  vec2 at=cam.xz+(fw+rr*(qx/1.5))*zd;float h=ground(at,0.);
  o=vec4(h,(h-cam.y)/zd,floor(gl_FragCoord.y),1);
}
//## blocks
// The steepest slope in each run of 8 depth planes, and the depth it stands at.
uniform sampler2D strata;uniform float ZD0,DZ,D;
uniform vec4 PL;uniform float S0,LOD;
// The depth of a plane. With LOD on the planes come in four blocks, each twice as far apart as the one before, and each stands on its own fixed grid in the world.
float depthOf(float j){if(LOD<.5)return ZD0+j*DZ;float g=.0125;return (j<192.?(PL.x+j)*g:j<384.?(PL.y+j-192.)*2.*g:j<640.?(PL.z+j-384.)*4.*g:(PL.w+j-640.)*8.*g)-S0;}
uniform float TENT;
// Between two planes the land is taken as two straight flanks, one carried on from the planes before and one back from the planes after,
// when they meet inside the gap: a crest or a gully that the planes stepped over. x the depth they meet at, y the height there.
vec2 apex(vec4 p0,vec4 p1,vec4 p2,vec4 p3){
  float m1=(p1.x-p0.x)/max(p1.z-p0.z,1e-4),m2=(p3.x-p2.x)/max(p3.z-p2.z,1e-4),den=m1-m2;
  float ts=(p2.x-p1.x+m1*p1.z-m2*p2.z)/(abs(den)<1e-5?1e-5:den);
  return (TENT>.5&&ts>p1.z&&ts<p2.z)?vec2(ts,p1.x+m1*(ts-p1.z)):vec2(p2.z,p2.x);
}
out vec4 o;
vec4 plane(int x,int j){j=clamp(j,0,int(D)-1);vec4 s=texelFetch(strata,ivec2(x,j),0);s.z=depthOf(float(j));return s;}
void main(){
  ivec2 c=ivec2(gl_FragCoord.xy);vec2 best=vec2(-1e3,0.);int j=c.y*8;
  vec4 p0=plane(c.x,j-2),p1=plane(c.x,j-1),p2=plane(c.x,j);
  for(int k=0;k<8;k++){vec4 p3=plane(c.x,j+k+1);vec2 ap=apex(p0,p1,p2,p3);
    float sl=max(p2.y,(ap.y-cam.y)/ap.x);if(sl>best.x)best=vec2(sl,float(j+k));
    p0=p1;p1=p2;p2=p3;}
  o=vec4(best,0,1);
}
//## crest
// A running maximum along depth, by doubling: after 7 turns each texel holds the highest slope up to it.
uniform sampler2D prev;uniform float stride;
out vec4 o;
void main(){
  ivec2 c=ivec2(gl_FragCoord.xy);vec4 here=texelFetch(prev,c,0);
  if(float(c.y)>=stride){vec4 back=texelFetch(prev,ivec2(c.x,c.y-int(stride)),0);if(back.x>here.x)here=back;}
  o=here;
}
//## land
// Each pixel finds the first depth plane its ray dips under: a search over the running maximum,
// a scan of that run of 8, and the crossing between two planes. x depth, y cover.
uniform sampler2D strata,skyline;uniform float NB,D,ZD0,DZ,C;
uniform vec4 PL;uniform float S0,LOD;
// The depth of a plane. With LOD on the planes come in four blocks, each twice as far apart as the one before, and each stands on its own fixed grid in the world.
float depthOf(float j){if(LOD<.5)return ZD0+j*DZ;float g=.0125;return (j<192.?(PL.x+j)*g:j<384.?(PL.y+j-192.)*2.*g:j<640.?(PL.z+j-384.)*4.*g:(PL.w+j-640.)*8.*g)-S0;}
uniform float TENT;
// Between two planes the land is taken as two straight flanks, one carried on from the planes before and one back from the planes after,
// when they meet inside the gap: a crest or a gully that the planes stepped over. x the depth they meet at, y the height there.
vec2 apex(vec4 p0,vec4 p1,vec4 p2,vec4 p3){
  float m1=(p1.x-p0.x)/max(p1.z-p0.z,1e-4),m2=(p3.x-p2.x)/max(p3.z-p2.z,1e-4),den=m1-m2;
  float ts=(p2.x-p1.x+m1*p1.z-m2*p2.z)/(abs(den)<1e-5?1e-5:den);
  return (TENT>.5&&ts>p1.z&&ts<p2.z)?vec2(ts,p1.x+m1*(ts-p1.z)):vec2(p2.z,p2.x);
}
out vec4 o;
vec4 plane(float x,float j){j=clamp(j,0.,D-1.);vec4 s=texture(strata,vec2(x,(j+.5)/D));s.z=depthOf(j);return s;}
void main(){
  vec2 uv=gl_FragCoord.xy/size;float e=(uv.y-.5+.21)/1.5;
  float lo=-1.,hi=NB;
  for(int i=0;i<8;i++){float mid=floor((lo+hi)*.5);if(mid>lo&&mid<hi){float P=texture(skyline,vec2(uv.x,(mid+.5)/NB)).x;if(P>=e)hi=mid;else lo=mid;}}
  if(hi>=NB){vec4 last=texture(skyline,vec2(uv.x,(NB-.5)/NB));float pw=2./(1.5*size.y);
    float at=texelFetch(skyline,ivec2(int(uv.x*C),int(NB)-1),0).y;
    o=vec4(depthOf(at),clamp(1.-(e-last.x)/pw,0.,1.),0,1);return;}
  float j0=hi*8.-1.;vec4 p0=plane(uv.x,j0-1.),p1=plane(uv.x,j0),p2=plane(uv.x,j0+1.),top=vec4(0,-1e3,0,0);float found=0.,zd=0.;
  for(int k=0;k<8;k++){if(found<.5){vec4 p3=plane(uv.x,j0+float(k)+2.);if(p2.y>top.y)top=p2;
    vec2 ap=apex(p0,p1,p2,p3);float g1=cam.y+e*p1.z-p1.x,gs=cam.y+e*ap.x-ap.y,g2=cam.y+e*p2.z-p2.x;
    if(gs<=0.){found=1.;zd=mix(p1.z,ap.x,clamp(g1/max(g1-gs,1e-6),0.,1.));}
    else if(g2<=0.){found=1.;zd=mix(ap.x,p2.z,clamp(gs/max(gs-g2,1e-6),0.,1.));}
    p0=p1;p1=p2;p2=p3;}}
  // Between two columns the search can land on a run its blend never dips under: take the run's crest.
  if(found<.5)zd=top.z;
  o=vec4(zd,1,0,1);
}
//## atlas
// The whole world from above, drawn once: the fine normal and where the forest grows.
uniform vec2 asize;uniform float asH;
out vec4 o;
void main(){
  vec2 at=AO+gl_FragCoord.xy/asize*AS;float ee=.02;
  vec3 n=normalize(vec3(ground(vec2(at.x-ee,at.y),1.)-ground(vec2(at.x+ee,at.y),1.),2.*ee,ground(vec2(at.x,at.y-ee),1.)-ground(vec2(at.x,at.y+ee),1.)));
  float hc=ground(at,0.);float clump=fbm2(at*.9);
  float forest=smoothstep(1.8,1.25,hc+.6*(clump-.5))*smoothstep(.55,.72,n.y)*smoothstep(.25,.45,clump+.3);
  // Under water the forest lane holds how deep it is, below zero.
  float bd=bed(at,0.);if(bd<hc-1e-5)forest=-(hc-bd)*10.;
  o=vec4(n.x,n.z,mix(n.y,hc,asH),forest);
}
//## grove
// One texel per pine: the ground it stands on, how well it grows, where it stands.
uniform vec2 GO;uniform float G;
out vec4 o;
void main(){
  vec2 id=floor(gl_FragCoord.xy);float h1=hash2(id+vec2(1.37,17.3)),h2=hash2(id+vec2(2.91,5.1));
  vec2 c=GO+(id+.5+(vec2(h1,h2)-.5)*.7)*G;float base=ground(c,0.);
  vec2 sl=vec2(ground(c+vec2(.04,0.),0.)-ground(c-vec2(.04,0.),0.),ground(c+vec2(0.,.04),0.)-ground(c-vec2(0.,.04),0.))/.08;
  float fm=stand(c,base,length(sl),h1);
  o=vec4(base,fm,c);
}
//## pinesV
// A tree is one upright card facing the camera, placed from its grove texel. Far ones are drawn first. The card is stretched to hold the tree's shadow on the ground.
uniform sampler2D grove;uniform float W,NX,NZ,G;uniform vec2 GO;
out vec4 va,vb;
vec3 sunDir(){float A=6.2832*(ph-.25);return normalize(vec3(cos(A)*mix(.3,.75,clamp(sin(A)*2.,0.,1.)),sin(A)*.62,mix(.8,-.05,clamp(sin(A),0.,1.))));}
// What throws the shadow: the sun by day, the moon once the sun is down.
vec3 lightDir(){vec3 s=sunDir();return s.y<-.02?normalize(vec3(-.8,.35,.45)):s;}
void main(){
  float inst=float(gl_InstanceID);float ir=floor(inst/NX),ic=inst-ir*NX;
  float rc=clamp(floor((cam.z-GO.y)/G),0.,NZ),cc=clamp(floor((cam.x-GO.x)/G),0.,NX);
  float r=ir<rc?ir:NZ-1.-(ir-rc);float c=ic<cc?ic:NX-1.-(ic-cc);
  vec4 g=texelFetch(grove,ivec2(c,r),0);vec2 id=vec2(c,r);
  float h1=hash2(id+vec2(1.37,17.3)),h2=hash2(id+vec2(2.91,5.1)),h3=hash2(id+vec2(4.73,9.7));
  float tl=treeline(g.zw);
  // Six kinds, gathered in patches: spruce deep in the range and near the treeline, larch in the low patches, pine between,
  // birch and broadleaf groves on the low ground near the water, and now and then a dead snag.
  float patch_=noise2(g.zw*.33+vec2(9.1,4.3))+.22*smoothstep(9.,19.,g.w)+.12*(h3-.5);
  float kind=(patch_>.66||g.x>tl-.7)?0.:(patch_<.42?2.:1.);
  float leafy=noise2(g.zw*.55+vec2(31.,7.))+.5*smoothstep(1.,.45,g.x)+.25*(h1-.5);
  if(g.x<tl-.75&&(leafy>.84||fract(h3*37.)>.95))kind=fract(h2*53.)<.55?3.:4.;
  if(fract(h1*91.)<.022)kind=5.;
  float tall=(.14+.2*h2*h2+.06*h3)*mix(.4,1.,g.y)*(kind>3.5?1.15:1.)*(kind>4.5?.8:1.);
  // About one tree in five is a sapling, so a group holds big trees and young ones.
  if(fract(h3*7.3)<.2)tall*=.45;
  vec2 rr=vec2(cos(yaw),-sin(yaw)),fw=vec2(sin(yaw),cos(yaw));
  float sx=float(gl_VertexID%2)*2.-1.,sy=float(gl_VertexID/2);
  float zc=dot(g.zw-cam.xz,fw);float wq=.5*tall+.006*max(zc,0.);
  // The shadow: where its tip falls on the sloping ground, as the card sees it.
  vec3 sun=lightDir();float hor=length(sun.xz);vec2 dg=-sun.xz/max(hor,.001);
  float L=tall*clamp(hor/max(sun.y,.05),.8,2.4);
  vec2 sl=vec2(ground(g.zw+vec2(.04,0.),0.)-ground(g.zw-vec2(.04,0.),0.),ground(g.zw+vec2(0.,.04),0.)-ground(g.zw-vec2(0.,.04),0.))/.08;
  vec2 ds=vec2(dot(dg,rr),dot(dg,fw));float gx=dot(sl,rr),k=max(dot(sl,fw)+(cam.y-g.x)/max(zc,.05),.03);
  vec2 tip=vec2(ds.x*L,(gx*ds.x+k*ds.y)*L);float pad=.3*tall;
  float lie=pad*min(1.,abs(gx)+k);
  float x0=min(-wq,tip.x-pad),x1=max(wq,tip.x+pad),y0=min(-.02,tip.y)-lie,y1=max(tall*1.04,tip.y+lie);
  float cx=sx<0.?x0:x1,cy=mix(y0,y1,sy);
  vec2 xz=g.zw+rr*cx;float y=g.x+cy;
  float zd=dot(xz-cam.xz,fw),xr=dot(xz-cam.xz,rr);
  va=vec4(cx,cy/tall,tall,zd);vb=vec4(h2,gx,k,c*1.+r*57.+5000.*kind);
  gl_Position=(g.y<.15||zc<.05)?vec4(2,2,2,1):vec4(xr*1.5/W,((y-cam.y)*1.5-.21*zd)*2.,0.,zd);
  gl_Position.x*=2.;
}
//## pinesF
// The tree's own outline inside its card, and its shadow on the ground. x depth, y leaf shade, z side and kind, all times cover.
in vec4 va,vb;out vec4 o;
vec3 sunDir(){float A=6.2832*(ph-.25);return normalize(vec3(cos(A)*mix(.3,.75,clamp(sin(A)*2.,0.,1.)),sin(A)*.62,mix(.8,-.05,clamp(sin(A),0.,1.))));}
// What throws the shadow: the sun by day, the moon once the sun is down.
vec3 lightDir(){vec3 s=sunDir();return s.y<-.02?normalize(vec3(-.8,.35,.45)):s;}
void main(){
  vec4 land=texelFetch(gb,ivec2(gl_FragCoord.xy),0);float z=va.w;
  float up=va.y,tall=va.z,b=vb.x;
  float kind=floor(vb.w/5000.+.1),cell=vb.w-kind*5000.;
  float a=hash1(cell*.731+3.1),c=hash1(cell*1.37+7.7);
  float pine=step(.5,kind)*step(kind,1.5),larch=step(1.5,kind)*step(kind,2.5),birch=step(2.5,kind)*step(kind,3.5),broad=step(3.5,kind)*step(kind,4.5),snag=step(4.5,kind);
  float leafy=birch+broad;
  vec4 Pp=mix(seasonP(floor(se)),seasonP(floor(se)+1.),smoothstep(.8,1.,fract(se)));float cold=smoothstep(1.4,.8,Pp.x);
  float bare=snag;
  // In the cold a larch, a birch and a broadleaf keep their shape and stand white with hoarfrost.
  float frost=(larch+leafy)*cold;float pads=pine+leafy;
  float lean=(c-.5)*.06*tall*clamp(up,0.,1.);float dx=va.x-lean;
  float edge=2.5*z/(1.5*size.y);float inside=step01(up)*step01(1.-up);
  // Spruce, larch and snag: a cone of tiers. The spruce is narrow with drooping tiers, the larch wider with fine ragged twigs.
  float lr=larch+snag;
  float tier=fract(up*mix(5.+9.*c,8.+8.*c,lr)+b+.35*noise1(up*3.+cell));
  float sd=dx>0.?17.:0.;
  float branch=mix(.75+.5*noise1(up*(9.+8.*a)+cell*31.+sd),.68+.6*noise1(up*(24.+12.*a)+cell*31.+sd),lr);
  float taper=pow(clamp(1.-up,0.,1.),mix(.75+.5*b,.95+.3*b,lr));
  float half_=tall*mix(.19+.08*a,.19+.07*a,lr)*taper*mix(.7+.3*pow(1.-tier,1.5),.8+.2*pow(1.-tier,1.5),lr)*branch+tall*.012;
  // The lowest boughs hang ragged and lift toward the rim, so the cone has no flat cut at its foot.
  float rim=abs(dx)/(half_+1e-4);float hem=.015+.07*noise1(dx/tall*16.+cell)+.05*rim*rim;
  float crown=smoothstep(half_+edge,half_-edge,abs(dx))*smoothstep(hem-.012,hem+.012,up);
  float shade=mix(1.08,.62,tier);
  // Pine, birch and broadleaf: a trunk under a crown of a few pads of leaves, each lit from above, no two crowns alike.
  // The birch is slim and tall, the broadleaf wide and round.
  float u0=mix(.26+.18*b,.16+.12*b,leafy);float best=9.,lift=0.;
  float spread=.2+.14*broad-.09*birch,rx=1.+.6*broad-.35*birch,ry=1.+.35*birch+.7*broad;
  for(int i=0;i<4;i++){float fi=float(i);float h=hash1(cell*.37+fi*7.31),kq=fract(h*37.7);
    float cu=u0+(1.-u0)*(mix(.17,.3,broad)+mix(.225,.15,broad)*fi+.1*(h-.5));
    vec2 q=vec2((dx-tall*spread*(kq-.5)*(1.3-.27*fi))/(tall*(.15+.1*h)*(1.-.15*fi)*rx),(up-cu)/((1.-u0)*(.15+.06*kq)*ry));
    float d=dot(q,q);if(d<best){best=d;lift=q.y;}}
  float rag=noise2(vec2(dx/tall*15.+cell,up*15.+cell*.3));best+=(rag-.5)*mix(1.3,1.5,broad);
  float soft=8.*edge/tall;
  crown=mix(crown,smoothstep(1.+soft,1.-soft,best),pads);
  shade=mix(shade,(.8+.3*clamp(lift,-1.,1.))*mix(1.,.55+.9*rag,leafy),pads);
  half_=mix(half_,tall*(.24+.1*broad-.07*birch),pads);
  float trunk=tall*(.011+.006*pine+.004*broad)*(1.-.5*up)*(1.+1.6*smoothstep(.08,0.,up));float stem=smoothstep(trunk+edge,trunk-edge,abs(dx));
  // A larch is airy, like a birch. A bare tree keeps its trunk under a thin haze of fine twigs, thicker toward the middle.
  float airy=.7+.3*smoothstep(.25,.6,noise2(vec2(dx*70.+cell,up*tall*70.)));
  float twigs=(.5+.4*smoothstep(.35,.65,rag))*(.5+.5*(1.-abs(dx)/(half_+.0001)));
  crown*=mix(mix(1.,airy,larch),twigs,bare)*mix(1.,.8+.2*smoothstep(.3,.6,rag),frost);
  float tree=max(crown,stem*(1.-.45*bare))*inside;
  float needles=shade*(.8+.4*noise2(vec2(dx*60.+cell*7.,up*tall*60.+cell)))*mix(.6,1.1,clamp(up,0.,1.))*(.62+.76*a);
  needles*=mix(1.,.5,stem*(1.-crown))*mix(.72,1.08,clamp(rim,0.,1.));
  float sn=cold*.55*smoothstep(.4,.7,noise2(vec2(dx*45.+cell,up*tall*28.+cell)))*mix(smoothstep(.7,.2,tier),smoothstep(-.2,.6,lift),pads)*crown*(1.-.6*bare);sn=max(sn,frost*(.45+.4*smoothstep(.3,.7,rag))*crown);
  // A birch trunk is white with dark marks: it goes through the snow lane, half way.
  float bark=birch*stem*(1.-crown)*step(.35,noise1(up*40.+cell));
  float lum=mix(needles*(1.-sn)+8.*sn,4.6,bark);
  // A tuft of grass overlaps the foot, a mound of snow in the cold, so the tree grows out of the land.
  // It is a low lens: blades of grass on top, a soft lower edge that melts into the ground.
  float reach=va.x/(.2*tall),lens=max(1.-reach*reach,0.);
  float top=(.012+.035*lens+mix(.05,.012,cold)*lens*noise1(va.x/tall*mix(60.,9.,cold)+cell*3.));
  float tuft=smoothstep(top+edge/tall,top-edge/tall,up)*smoothstep(-.05*lens-.012,-.02*lens,up)*step(abs(reach),1.);
  if(tuft>.5){tree=max(tree,tuft);kind=7.;dx=0.;lum=mix(.5+.7*noise1(va.x/tall*90.+cell),1.4+6.6*(.86+.12*noise1(va.x/tall*7.+cell)),cold);}
  if(land.y>.5&&z>land.x+.3)tree=0.;
  // The shadow: this pixel's place on the ground around the foot of the tree, measured along and across the way the shadow falls.
  // The tree's outline is laid down there: along the shadow is up the tree, across it is out from the trunk.
  vec3 sun=sunDir(),lt=lightDir();float hor=length(lt.xz);vec2 dg=-lt.xz/max(hor,.001);
  vec2 rr=vec2(cos(yaw),-sin(yaw)),fw=vec2(sin(yaw),cos(yaw));vec2 ds=vec2(dot(dg,rr),dot(dg,fw));
  float L=tall*clamp(hor/max(lt.y,.05),.8,2.4);
  float gz=(up*tall-vb.y*va.x)/vb.z;vec2 q=vec2(va.x,gz);
  float along=dot(q,ds)/L,across=abs(q.x*ds.y-q.y*ds.x),left=clamp(1.-along,0.,1.);
  float cone=(.2+.05*lr)*pow(left,.9)*(.84+.16*pow(1.-fract(along*(6.+6.*b)),1.5))*smoothstep(0.,.05,along);
  float rnd=(along-.56)/.44;float ball=(.25+.11*broad-.08*birch)*sqrt(clamp(1.-rnd*rnd,0.,1.));
  float wd=tall*(mix(cone,ball,pads)+.014);
  // One pixel covers more ground across the shadow the flatter the ground lies to the eye. The far end is soft.
  float blur=z/(1.5*size.y)*(abs(ds.y)+abs(ds.x)/vb.z)+tall*(.045*along+.03*pads);
  float dark=smoothstep(wd+blur,wd-blur,across)*smoothstep(-.03,.0,along)*smoothstep(1.,.82,along);
  // The sun throws it where its light reaches the ground. At dawn and dusk the bright horizon throws a faint one, at night the moon.
  float hgt=cam.y+(gl_FragCoord.y/size.y-.29)*land.x/1.5;
  float lineT=mix(3.8,-1.,smoothstep(-.02,.25,sun.y));
  float direct=smoothstep(-.01,.05,sun.y)*smoothstep(lineT,lineT+.9,hgt)*(.55+.45*smoothstep(0.,.2,sun.y));
  float power=sun.y<-.02?.4*smoothstep(.02,-.16,sun.y)*mf*(2.-mf):max(direct,.45*smoothstep(-.02,.01,sun.y));
  dark*=power*smoothstep(WATER,WATER+.03,hgt)*mix(1.-.2*pads,.45,bare)*exp(-.025*z)*step(.5,land.y)*smoothstep(.25,.1,abs(land.x-z-gz));
  float cover=tree+(1.-tree)*dark;
  if(cover<=0.)discard;
  o=vec4(z*cover,lum*tree,((clamp(dx/(half_+1e-4),-1.,1.)*.5+.5)*.3*tree+.15*(1.-tree)*dark)+kind*.35*cover,cover);
}
