//## lib
uniform sampler2D rockMap;
//## surface
  // Close to a rock face the atlas is too coarse, so the rock pass gives the creased normal, the rock's tone and the snow.
  vec4 rk=texture(rockMap,uv);vec3 n=normalize(vec3(rk.x,sqrt(max(1.-rk.x*rk.x-rk.y*rk.y,.01)),rk.y));
  float snow=smoothstep(1.4,1.8,rk.z),tone=min(rk.z,1.3),steep=smoothstep(.8,.45,n.y);
  float patch_=noise2(pos.xz*.55),mead=smoothstep(.72,.88,n.y+.14*(patch_-.5))*smoothstep(2.3,1.3,hc+.6*(patch_-.5));
  // Joints and steep faces see less of the sky.
  float occ=mix(1.,mix(.55,1.,smoothstep(.25,.7,tone))*(1.-.25*steep),(1.-mead)*(1.-snow));
  float grain=noise2(pos.xz*9.);float forest=max(rk.w,0.),wet=clamp(-rk.w*2.5,0.,1.);
  // Bare rock, warm in one place and cool in the next.
  vec3 rock=vec3(.175,.158,.137)*tone*mix(vec3(1.16,1.,.82),vec3(.93,.98,1.05),smoothstep(.35,.65,patch_));
