//## strata
// One texel per (screen column, depth plane): the land's height there, its slope from the eye, the depth.
uniform float W,ZD0,DZ,C;
uniform sampler2D heights;uniform float HK,HW;
uniform vec4 PL;uniform float S0,LOD;
// The depth of a plane. With LOD on the planes come in four blocks, each twice as far apart as the one before, and each stands on its own fixed grid in the world.
float depthOf(float j){if(LOD<.5)return ZD0+j*DZ;float g=.0125;return (j<192.?(PL.x+j)*g:j<384.?(PL.y+j-192.)*2.*g:j<640.?(PL.z+j-384.)*4.*g:(PL.w+j-640.)*8.*g)-S0;}
out vec4 o;
void main(){
  vec2 rr=vec2(cos(yaw),-sin(yaw)),fw=vec2(sin(yaw),cos(yaw));
  float qx=(gl_FragCoord.x/C-.5)*W;float zd=depthOf(floor(gl_FragCoord.y));
  // The height comes from a map fixed in the world that holds, round each point, the highest ground within reach.
  // The reach grows with the gap between samples, so some sample always stands on a crest's full height: a summit keeps it as the camera turns.
  // The gap grows over a stretch before each block's first plane: a step there would jump as the block moves on. LOD 2 is the old step.
  float gap=LOD<.5?DZ:LOD>1.5?(floor(gl_FragCoord.y)<192.?.0125:floor(gl_FragCoord.y)<384.?.025:floor(gl_FragCoord.y)<640.?.05:.1):.0125+.0125*smoothstep(1.9,2.65,zd)+.025*smoothstep(6.2,7.45,zd)+.05*smoothstep(17.5,20.25,zd);
  vec2 at=cam.xz+(fw+rr*(qx/1.5))*zd;float t=AS.x/HW,sp=length(vec2(gap,zd*W/(1.5*C)))/t;
  vec4 a=texture(heights,(at-AO)/AS-.5/vec2(HW,HW*.75));float m=a.y;
  float h=HK<.01?ground(at,0.):m;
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
//## heights
// The world's height from above, drawn once: x the highest ground in 2 by 2 points, y in 3 by 3, w in 4 by 4, z the ground itself. Each reach is centred half a point past its own point.
uniform vec2 asize;
out vec4 o;
void main(){
  vec2 t=AS/asize,at=AO+gl_FragCoord.xy*t;float g[16];
  for(int k=0;k<16;k++)g[k]=ground(at+vec2(float(k%4)-1.,float(k/4)-1.)*t,0.);
  float A=max(max(g[5],g[6]),max(g[9],g[10]));
  float M=max(A,max(max(max(g[7],g[11]),max(g[13],g[14])),g[15]));
  float B=g[0];for(int k=1;k<16;k++)B=max(B,g[k]);
  o=vec4(A,M,g[5],B);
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
  float edge=2.5*z/(1.5*size.y)*(1.+.8*smoothstep(7.,22.,z));float inside=step01(up)*step01(1.-up);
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
  // The pads of a crown stay inside one round dome that fits the card, so no pad is cut off square.
  vec2 dome=vec2(dx/(.38*tall),(up-u0-(1.-u0)*.56)/((1.-u0)*.33));best=max(best,pads*dot(dome,dome));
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
  // By day the side toward the sun is lighter. It goes into the shade, which blends cleanly where two trees overlap.
  float sideT=clamp(dx/(half_+1e-4),-1.,1.),sunward=sign(dot(sunDir().xz,vec2(cos(yaw),-sin(yaw))));
  float sunny=min(needles*mix(1.,.6+.8*clamp(.3+.7*sideT*sunward,0.,1.)*(.8+.2*sideT*sideT),smoothstep(-.035,.01,sunDir().y)),1.35);
  float lum=mix(sunny*(1.-sn)+8.*sn,4.6,bark);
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
  float hgt=cam.y+(gl_FragCoord.y/size.y-.29+dip)*land.x/1.5;
  float lineT=mix(3.8,-1.,smoothstep(-.02,.25,sun.y));
  float direct=smoothstep(-.01,.05,sun.y)*smoothstep(lineT,lineT+.9,hgt)*(.55+.45*smoothstep(0.,.2,sun.y));
  float power=sun.y<-.02?.4*smoothstep(.02,-.16,sun.y)*mf*(2.-mf):max(direct,.45*smoothstep(-.02,.01,sun.y));
  dark*=power*smoothstep(WATER,WATER+.03,hgt)*mix(1.-.2*pads,.45,bare)*exp(-.025*z)*step(.5,land.y)*smoothstep(.25,.1,abs(land.x-z-gz));
  float cover=tree+(1.-tree)*dark;
  if(cover<=0.)discard;
  o=vec4(z*cover,lum*tree,(.15+slotOf(kind)*.35)*cover,cover);
}
//## rocktile
// A tile of jointed rock that repeats, drawn once: x and y the slope of its height, z the height, w a soft noise.
out vec4 o;
// Value noise whose lattice wraps every `period` cells, so the tile's edges meet.
float wrapN(vec2 v,float period){vec2 i=floor(v),f=fract(v);vec2 u=f*f*(3.-2.*f);
  float a=hash2(mod(i,period)+period),b=hash2(mod(i+vec2(1,0),period)+period),c=hash2(mod(i+vec2(0,1),period)+period),d=hash2(mod(i+vec2(1,1),period)+period);
  return mix(mix(a,b,u.x),mix(c,d,u.x),u.y);}
float soft(vec2 uv){return .5*wrapN(uv*4.,4.)+.25*wrapN(uv*8.,8.)+.125*wrapN(uv*16.,16.)+.125*wrapN(uv*32.,32.);}
// Blocks of rock between joints: 0 in a joint, flat on top of a block, each block tilted its own way.
float blocks(vec2 v,float period){vec2 i=floor(v),f=fract(v);float d1=9.,d2=9.,top=1.;
  for(int k=0;k<9;k++){vec2 cell=vec2(mod(float(k),3.)-1.,floor(float(k)/3.)-1.);vec2 id=mod(i+cell,period)+period;
    vec2 c=cell+vec2(hash2(id),hash2(id+17.3))*.8+.1-f;float d=length(c);
    if(d<d1){d2=d1;d1=d;top=.7+.6*dot(vec2(hash2(id+5.1),hash2(id+9.7))-.5,c);}else if(d<d2)d2=d;}
  return clamp((d2-d1)*2.5,0.,1.)*top;}
float rockH(vec2 uv){vec2 w=uv+.03*(vec2(soft(uv),soft(uv+.5))-.5);
  return .5*blocks(w*5.,5.)+.27*blocks(w*11.+.5,11.)+.13*blocks(w*24.,24.)+.06*abs(2.*wrapN(w*48.,48.)-1.)+.04*abs(2.*wrapN(w*96.,96.)-1.);}
void main(){
  vec2 uv=gl_FragCoord.xy/512.;float e=1./512.;float h=rockH(uv);
  o=vec4((rockH(uv+vec2(e,0.))-h)/e,(rockH(uv+vec2(0.,e))-h)/e,h,soft(uv+.25));
}
//## rockmap
// The near land's surface, under the picture's size: x and y the creased normal's x and z, z how light the rock is, or 2 under snow, w the forest from the atlas.
uniform sampler2D rockTex;uniform float RS;
out vec4 o;
// One read of the rock tile, `span` world units to a tile. The smaller copy is picked by how many of the tile's texels one texel of this pass covers at the distance t.
vec4 tile(vec2 q,float span,float t){return textureLod(rockTex,q/span,log2(max(t*512./(span*1.5*size.y*RS),.001))-.5);}
// The slope the reads add to the land: ribs and joints, and ledges along the beds on steep faces. Far off it eases.
vec3 relief(vec4 md,vec4 bd,float t,float steep){
  vec3 ribs=vec3(md.x*.8+md.y*.6,0.,md.y*.8-md.x*.6)*(.06/1.1),ledges=vec3(.8,0.,.6)*(bd.x*.12)+vec3(.22,1.,-.13)*bd.y;
  return (ribs+ledges*((.009/.5)*steep*mix(.3,1.,smoothstep(.35,.6,md.w))))*mix(.35,1.,1.-smoothstep(5.,16.,t));}
// How light the bare rock is: pale and dark beds, dark joints, wet streaks down steep faces, even scree on the middle slopes.
float rockTone(vec4 md,vec4 bd,float patch_,float steep,float scree){
  float beds=smoothstep(.2,.8,patch_+.5*(md.w-.5)+.2*steep*(bd.w-.5)+.1*steep*(bd.z-.4));
  float joints=mix(.5+.25*steep,1.,smoothstep(0.,.3,md.z)),streaks=1.-.45*steep*smoothstep(.52,.7,md.w)*smoothstep(.3,.6,patch_);
  return mix(mix(.42,1.,beds)*joints*streaks,.9+.4*bd.w,.7*scree);}
// Snow: on ledges and gentle ground above the season's line, lower in the joints, with a ragged edge.
// A wide ramp: the picture cuts the edge from it at its own size, so it doesn't show this pass's texels.
float snowOn(vec4 md,vec4 bd,float patch_,float up,float h,float line){
  float hold=smoothstep(.36,.74,up+.25*(md.w-.5)),lift=.5*(patch_-.5)+.25*(md.w-.5)+.35*(1.-smoothstep(.05,.35,md.z));
  return clamp((hold*smoothstep(line-.15,line+.55,h+lift)+.16*(bd.w-.5)-.19)/.38,0.,1.);}
void main(){
  vec2 uv=gl_FragCoord.xy/floor(size*RS+.5);vec2 q=vec2((uv.x-.5)*size.x/size.y,uv.y-.5);
  vec3 rr=vec3(cos(yaw),0.,-sin(yaw)),fw=vec3(sin(yaw),0.,cos(yaw));vec3 rdu=rr*q.x+vec3(0.,q.y+.21,0.)+fw*1.5;
  float zd=texture(gb,uv).x;vec3 pos=cam+rdu*(zd/1.5);float t=zd*length(rdu)/1.5;
  vec4 a4=texture(atlas,(pos.xz-AO)/AS);vec3 n0=normalize(vec3(a4.x,min(sqrt(max(1.-a4.x*a4.x-a4.y*a4.y,0.)),a4.z),a4.y));
  float steep=smoothstep(.8,.45,n0.y),patch_=noise2(pos.xz*.55);
  vec4 md=tile(vec2(.8*pos.x-.6*pos.z,.6*pos.x+.8*pos.z),1.1,t);
  // The beds: x along them, y across. They dip to the north west and bend with the slow noise.
  vec4 bd=tile(vec2(dot(pos.xz,vec2(.8,.6))*.12,pos.y+.22*pos.x-.13*pos.z+.5*patch_),.5,t);
  float scree=smoothstep(.5,.62,n0.y)*smoothstep(.86,.74,n0.y)*smoothstep(.35,.55,patch_+.3*(md.w-.5));
  float mead=smoothstep(.72,.88,n0.y+.14*(patch_-.5))*smoothstep(2.3,1.3,pos.y+.6*(patch_-.5));
  vec3 g=relief(md,bd,t,steep)*((1.-.85*mead)*(1.-.6*scree));vec3 rough=normalize(n0-(g-n0*dot(n0,g)));
  vec4 P=mix(seasonP(floor(se)),seasonP(floor(se)+1.),smoothstep(.8,1.,fract(se)));
  float snow=snowOn(md,bd,patch_,mix(n0.y,rough.y,.4),pos.y,P.x);
  // Snow smooths the creases.
  vec3 n=normalize(mix(rough,n0,.75*smoothstep(.45,.82,snow)));
  o=vec4(n.x,n.z,mix(rockTone(md,bd,patch_,steep,scree),2.,snow),a4.w);
}
