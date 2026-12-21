// The film look, laid over the finished picture: the sun's glare, eased whites, lifted blacks, cool shadows, warm lights, dark corners.
vec3 grade(vec3 c,vec2 uv,vec3 rd,vec3 air){
  float s=max(dot(rd,SUN),0.);
  vec3 glare=SC*smoothstep(-.08,.03,E)*(.09*pow(s,5.)+.05*pow(s,40.));
  c+=glare*(1.-c);
  c=c/(1.+.12*c*c);
  c+=(air*.5+vec3(.012,.014,.022))*.045*(1.-c);
  float l=dot(c,vec3(.3,.5,.2));
  c=mix(vec3(l),c,.95)+mix(vec3(-.004,.003,.012),vec3(.014,.004,-.012),smoothstep(.1,.8,l));
  vec2 v=uv-.5;
  return c*(1.-.26*smoothstep(.12,.55,dot(v,v)));
}
