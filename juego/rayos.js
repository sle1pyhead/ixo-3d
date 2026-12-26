// Trazado de rayos en el sombreador (no usa los núcleos RTX: el navegador no da acceso a ellos).
// Cada píxel lanza rayos contra el relieve, los bloques cercanos, las lámparas e Ixo: luz rebotada, sombras del terreno y reflejos.
const Rayos = (() => {
  const T3 = THREE, N = v => ({ value: v }), TACT = !!window.IXO_TACTIL, NP = TACT ? 26 : 48, dat = new Float32Array(NP * 3 * 4), tex = new T3.DataTexture(dat, NP, 3, T3.RGBAFormat, T3.FloatType); tex.magFilter = tex.minFilter = T3.NearestFilter;
  const U = { pt: N(tex), pn: N(0), alt: N(null), ga: N(new T3.Vector3()), vp: N(new T3.Matrix4()), inv: N(new T3.Matrix4()), ojo: N(new T3.Vector3()), sa: N(new T3.Color()), sb: N(new T3.Color()), sc: N(new T3.Color()), lz: N(new T3.Vector3(-.41, .74, -.53).normalize()), tie: N(new T3.Color()), F: N(0), ext: N(20), foc: N(new T3.Vector3()), nr: N(1), agu: N(-99) };
  const COM = `uniform sampler2D t,pt,alt;uniform int pn;uniform vec3 ga,ojo,sa,sb,sc,lz,tie,foc;uniform mat4 vp,inv;uniform float F,ext,nr,agu;
    float azar(float k){vec2 p=gl_FragCoord.xy+vec2(47.,17.)*mod(F*1.618+k*5.3,64.);return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
    float hT(vec2 p){return texture2D(alt,(p-ga.x)*ga.y+ga.z).r;}
    vec3 cielo(vec3 d){vec3 o=mix(sc,sb,smoothstep(-.02,.22,d.y));return mix(o,sa,smoothstep(.18,.75,d.y));}
    // relieve: pasos proporcionales a la altura y afinado final
    float relieve(vec3 o,vec3 d,float tm,int n){float a=.2,p=.2;for(int i=0;i<n;i++){vec3 q=o+d*a;float h=q.y-hT(q.xz);if(h<0.){float b=a;a=p;for(int k=0;k<4;k++){float m=(a+b)*.5;vec3 r=o+d*m;if(r.y<hT(r.xz))b=m;else a=m;}return b;}p=a;a+=max(.4,h*.65)+a*.02;if(a>tm)break;}return 1e5;}
    // cajas, cilindros y esferas; devuelve distancia, normal y número
    float formas(vec3 o,vec3 d,float tm,out vec3 n,out int id){float b=tm;id=-1;n=vec3(0.,1.,0.);for(int i=0;i<pn;i++){vec4 A=texelFetch(pt,ivec2(i,0),0),B=texelFetch(pt,ivec2(i,1),0);vec3 q=o-A.xyz;
      if(B.w>1.5){float k=dot(q,d),e=k*k-dot(q,q)+B.x*B.x;if(e>0.){float s=-k-sqrt(e);if(s>.03&&s<b){b=s;id=i;n=normalize(q+d*s);}}continue;}
      if(B.w>.5){float a=dot(d.xz,d.xz),k=dot(q.xz,d.xz),c=dot(q.xz,q.xz)-B.x*B.x,e=k*k-a*c;if(c<0.&&abs(q.y)<B.y)continue;if(a>1e-5&&e>0.){float s=(-k-sqrt(e))/a;if(s>.03&&s<b&&abs(q.y+d.y*s)<B.y){b=s;id=i;n=vec3((q.xz+d.xz*s)/B.x,0.).xzy;}}float s=(sign(-d.y)*B.y-q.y)/d.y;vec2 h=q.xz+d.xz*s;if(s>.03&&s<b&&dot(h,h)<B.x*B.x){b=s;id=i;n=vec3(0.,-sign(d.y),0.);}continue;}
      float c=cos(A.w),s=sin(A.w);vec3 p=vec3(q.x*c-q.z*s,q.y,q.x*s+q.z*c),e=vec3(d.x*c-d.z*s,d.y,d.x*s+d.z*c);vec3 m=1./(e+vec3(1e-6)),x=-m*p,y=abs(m)*B.xyz,t1=x-y,t2=x+y;float a=max(max(t1.x,t1.y),t1.z),f=min(min(t2.x,t2.y),t2.z);if(a<f&&a>.03&&a<b){b=a;id=i;vec3 g=-sign(e)*step(t1.yzx,t1.xyz)*step(t1.zxy,t1.xyz);n=vec3(g.x*c+g.z*s,g.y,-g.x*s+g.z*c);}}return b;}
    // luz que trae un rayo: lo ya pintado si el punto se ve, o su color aproximado
    vec3 trae(vec3 o,vec3 d,float tm,int pasos,out float dis){vec3 n;int id;float a=formas(o,d,tm,n,id),g=relieve(o,d,min(a,tm),pasos);dis=min(a,g);if(dis>=tm)return cielo(d);vec3 P=o+d*dis;if(id>=0&&g>a){vec4 C=texelFetch(pt,ivec2(id,2),0);if(C.a>0.)return C.rgb*C.a;}
      vec4 k=vp*vec4(P,1.);if(k.w>0.){vec2 q=k.xy/k.w*.5+.5;if(all(greaterThan(q,vec2(.004)))&&all(lessThan(q,vec2(.996)))&&abs(lin(q)-k.w)<.35+k.w*.03)return min(texture2D(t,q).rgb,vec3(2.5));}
      vec3 al=g<a?tie:texelFetch(pt,ivec2(id,2),0).rgb;float l=g<a?.75:max(0.,dot(n,lz))*.7+.3;return al*l*(sb*.6+.4);}
  `;
  const NOR = 'vec3 P=pos(u);vec3 a=pos(u+vec2(px.x,0.))-P,b=P-pos(u-vec2(px.x,0.)),c=pos(u+vec2(0.,px.y))-P,e=P-pos(u-vec2(0.,px.y));vec3 n=normalize(mat3(inv)*normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e)));vec3 W=(inv*vec4(P,1.)).xyz;';
  // Luz rebotada: proporción entre la luz que llega de verdad y la que llegaría sin obstáculos
  const LUZ = COM + `uniform vec2 px;void main(){float d=lin(u);if(d>130.){gl_FragColor=vec4(1.,1.,1.,d);return;}${NOR}
    vec3 T=normalize(abs(n.y)<.9?cross(n,vec3(0.,1.,0.)):cross(n,vec3(1.,0.,0.))),B=cross(n,T),o=W+n*(.05+d*.003),L=vec3(0.);float ds;
    for(int i=0;i<4;i++){if(float(i)>=nr)break;float r=azar(float(i)*2.),g=azar(float(i)*2.+1.)*6.2832,s=sqrt(r);vec3 v=normalize(T*cos(g)*s+B*sin(g)*s+n*sqrt(max(.02,1.-r)));
      // tramo corto en pantalla: hojas, personajes y todo lo que no es un bloque
      bool ya=false;for(int k=1;k<=5;k++){vec3 q=o+v*(.1+.24*float(k)*(.7+.6*r));vec4 h=vp*vec4(q,1.);vec2 m=h.xy/h.w*.5+.5;if(any(lessThan(m,vec2(0.)))||any(greaterThan(m,vec2(1.))))break;float z0=lin(m);if(h.w>z0+.04&&h.w<z0+.7){L+=min(texture2D(t,m).rgb,vec3(1.6))*.8;ya=true;break;}}
      if(!ya)L+=min(trae(o,v,38.,14,ds),vec3(6.));}
    L/=nr;vec3 S=sc*.35+sb*.4+sa*.25;float y=dot(S,vec3(.3,.6,.1));vec3 E=mix(vec3(y*.5),S,n.y*.5+.5);vec3 M=clamp((L+.04)/(E+.04),vec3(.22),vec3(2.4));M=mix(vec3(1.),M,.72);
    float k=dot(n,lz);if(k>.04){vec3 v=normalize(lz+(vec3(azar(9.),azar(10.),azar(11.))-.5)*.05);float s=relieve(W+vec3(0.,.5,0.)+n*.2,v,170.,34)<1e4?0.:1.;if(s>0.&&distance(W.xz,foc.xz)>ext*.92){vec3 m;int id;if(formas(o,v,60.,m,id)<60.&&texelFetch(pt,ivec2(id,2),0).a<=0.)s=0.;}M*=mix(vec3(.56,.52,.68),vec3(1.),mix(1.,s,smoothstep(.04,.2,k)));}
    gl_FragColor=vec4(mix(M,vec3(1.),smoothstep(85.,130.,d)),d);}`;
  // Acumula fotogramas: se busca dónde estaba cada punto y se descarta si algo se ha movido delante
  const TEM = 'uniform sampler2D c,h;uniform mat4 inv,va;uniform vec2 px;void main(){vec4 a=texture2D(c,u);float d=lin(u);vec3 W=(inv*vec4(pos(u),1.)).xyz;vec4 k=va*vec4(W,1.);vec2 q=k.xy/k.w*.5+.5;float f=0.;vec4 b=vec4(1.);if(k.w>0.&&all(greaterThan(q,vec2(0.)))&&all(lessThan(q,vec2(1.)))){b=texture2D(h,q);f=abs(b.a-k.w)<.12+k.w*.05?.92:0.;}vec3 m=vec3(9.),x=vec3(0.);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec3 s=texture2D(c,u+vec2(float(i),float(j))*px*1.5).rgb;m=min(m,s);x=max(x,s);}b.rgb=clamp(b.rgb,m-.12,x+.12);gl_FragColor=vec4(mix(a.rgb,b.rgb,f),d);}';
  const FIL = 'varying vec2 u;uniform sampler2D c;uniform vec2 dir;void main(){vec4 o=texture2D(c,u);vec3 s=o.rgb*.3;float w=.3;for(int i=-2;i<=2;i++){if(i==0)continue;vec4 q=texture2D(c,u+dir*float(i));float k=(abs(float(i))<1.5?.22:.12)*max(0.,1.-abs(q.a-o.a)/(.08+o.a*.03));s+=q.rgb*k;w+=k;}gl_FragColor=vec4(s/w,o.a);}';
  // Reflejos en lo que brilla: el brillo del material viaja en la transparencia de la imagen
  const REF = COM + `uniform vec2 px;void main(){float br=clamp(1.-texture2D(t,u).a,0.,1.),d=lin(u);if(br<.03||d>90.){gl_FragColor=vec4(0.);return;}${NOR}
    vec3 V=normalize(W-ojo),n2=normalize(n+(vec3(azar(1.),azar(2.),azar(3.))-.5)*.05*(1.-br)),R=reflect(V,n2);if(dot(R,n)<0.)R=reflect(V,n);vec3 o=W+n*(.04+d*.003),L=vec3(0.);bool ya=false;float av=.12,ap=0.;
    for(int i=0;i<26;i++){vec3 q=o+R*av;vec4 h=vp*vec4(q,1.);vec2 m=h.xy/h.w*.5+.5;if(h.w<.1||any(lessThan(m,vec2(0.)))||any(greaterThan(m,vec2(1.))))break;float z0=lin(m);if(h.w>z0+.02&&h.w<z0+.35+(av-ap)*1.4){L=min(texture2D(t,m).rgb,vec3(3.));ya=true;break;}ap=av;av*=1.24;}
    float s;if(!ya)L=min(trae(o,R,70.,24,s),vec3(4.));float f=br*(.35+.65*pow(1.-max(0.,dot(-V,n)),3.));gl_FragColor=vec4(L,f*smoothstep(90.,60.,d));}`;
  // ---- Datos de la escena para el sombreador ----
  const KC = { grass: 0x7ac850, temple: 0xd9a878, wood: 0xc98a4a, shelf: 0xe8a05a, crystal: 0x8af0e0, glow: 0x5ff5e8, glowp: 0xf7b0ea, ice: 0xc8f0ff, icec: 0xdaf6ff, snow: 0xffffff, basalt: 0x6a4a56, metal: 0xffcf6a, leaf: 0x4fae4a, trunk: 0x5e3246, gondola: 0xff5fa2, casa: 0xe8c89a, casar: 0xb8c0e8, teja: 0xe0633f, stall: 0xffd84d, tent: 0xe8426b, crate: 0xb87a4a, cloud: 0xffffff, balloon: 0xff5fa2 }, LUZK = { glow: 1.2, glowp: .7 }, c = new T3.Color(); let W = null, lista = [];
  function mundo(w) { W = w; lista = []; const n = w.n, d = new Uint16Array(n * n); for (let i = 0; i < d.length; i++) d[i] = T3.DataUtils.toHalfFloat(w.hm[i]); if (U.alt.value) U.alt.value.dispose(); const t = new T3.DataTexture(d, n, n, T3.RedFormat, T3.HalfFloatType); t.minFilter = t.magFilter = T3.LinearFilter; t.needsUpdate = true; U.alt.value = t; U.ga.value.set(w.ox, 1 / (n * 1.5), .5 / n); }
  let cuenta = 0; function datos(p, focos, suelo) {
    if (cuenta++ % 12 === 0) { const L = []; for (const q of W.cols) { if (q.k === 'none' || q.tag) continue; const x = q.px ?? q.x, z = q.pz ?? q.z, d = Math.hypot(x - p.x, z - p.z) - (q.t === 'c' ? q.r : Math.max(q.w, q.d) / 2); if (d < 55) L.push([d, q]); } L.sort((a, b) => a[0] - b[0]); const nl = Math.min(TACT ? 6 : 12, focos.length); lista = L.slice(0, NP - 2 - nl).map(e => e[1]); lista.luces = focos.slice(0, nl); }
    let i = 0; const pon = (x, y, z, a, sx, sy, sz, k, col, em) => { dat.set([x, y, z, a], i * 4); dat.set([sx, sy, sz, k], (NP + i) * 4); c.set(col); dat.set([c.r, c.g, c.b, em], (NP * 2 + i) * 4); i++; };
    pon(p.x, p.y + .95, p.z, 0, .4, 0, 0, 2, 0xff9ab4, 0); pon(p.x, p.y + .4, p.z, 0, .28, 0, 0, 2, 0xff9ab4, 0); for (const q of lista) { const cc = q.t === 'c'; pon(q.px ?? q.x, (q.py ?? q.y) - q.h / 2, q.pz ?? q.z, q.yaw || 0, cc ? q.r : q.w / 2, q.h / 2, cc ? 0 : q.d / 2, cc ? 1 : 0, KC[q.k] || 0xb8a890, LUZK[q.k] || 0); } for (const f of lista.luces || []) pon(f[0], f[1], f[2], 0, Math.min(.5, .1 + f[4] * .11), 0, 0, 2, f[3], 9); U.pn.value = i; tex.needsUpdate = true; U.tie.value.copy(suelo);
  }
  return { U, LUZ, TEM, FIL, REF, mundo, datos, reinicia() { cuenta = 0; } };
})();
