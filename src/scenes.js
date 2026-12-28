import { DARK } from './scenes-dark.js';
// Coleção original: cada quadro é um shader pequeno, desenhado ao vivo.
const HEAD = `precision highp float;
uniform vec2 r; uniform float t;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h2(vec2 p){float n=h1(p);return vec2(n,h1(p+n+7.1));}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;mat2 m=mat2(.8,.6,-.6,.8);for(int i=0;i<5;i++){s+=a*ns(p);p=m*p*2.03+3.1;a*=.5;}return s;}
`;
const TAIL = `
void main(){vec2 uv=gl_FragCoord.xy/r;vec2 p=(gl_FragCoord.xy-.5*r)/r.y;
 vec3 c=img(uv,p);c+=(h1(gl_FragCoord.xy+fract(t))-.5)/170.;gl_FragColor=vec4(c,1.);}`;

const silk = (a, b, c, s) => `
float hf(vec2 q,float T){q=mat2(.86,.50,-.50,.86)*q;q.y+=.22*sin(q.x*1.5+T)+.09*sin(q.x*3.1-T*1.3);q.x+=.25*sin(q.y*1.3-T*.7);
 float v=.5*sin(q.y*6.+1.4*sin(q.x*1.2+T*.5));v+=.26*sin(q.y*11.+q.x*2.2-T*.8);v+=.12*sin(q.y*21.-q.x*3.+T);return v;}
vec3 img(vec2 uv,vec2 p){float T=t*.16+${s};float e=.004;float v=hf(p,T);vec3 n=normalize(vec3(v-hf(p+vec2(e,0.),T),v-hf(p+vec2(0.,e),T),e*4.2));
 vec3 L=normalize(vec3(-.45,.65,.62));float d=max(dot(n,L),0.);float sp=pow(max(dot(n,normalize(L+vec3(0.,0.,1.))),0.),22.);
 vec3 c=mix(${a},${b},smoothstep(.0,.95,d)*(.72+.28*v));c+=${c}*sp*.34;return c*(1.-.24*dot(p,p));}`;

export const SCENES = [...DARK,
  { id: 'persiana', title: 'Persiana, 16h', cat: 'Luz', glsl: `
vec3 img(vec2 uv,vec2 p){vec3 wall=mix(vec3(.60,.47,.40),vec3(.70,.57,.48),uv.y);
 float sway=sin(t*.11)*.03;vec2 q=p;q.x+=q.y*.42+sway;q.y+=q.x*.16;
 float soft=.05+.05*uv.x;float win=smoothstep(-.56,-.56+soft,q.x)*smoothstep(.50,.50-soft,q.x)*smoothstep(-.40,-.40+soft,q.y)*smoothstep(.40,.40-soft,q.y);
 win*=1.-.85*smoothstep(.018+soft*.3,.004,abs(q.x+.03));
 float s=abs(fract(q.y*15.+sin(t*.09)*.10)-.5)*2.;float slat=smoothstep(.22,.22+soft*7.,s);
 vec2 l=p*3.4+vec2(sin(t*.35)*.12,cos(t*.27)*.08);float leaf=smoothstep(.50,.68,fbm(l+fbm(l*1.4)*.9))*smoothstep(-.35,.6,p.x+.25);
 float light=win*slat*(1.-.75*leaf);
 vec3 c=wall*.62;c+=vec3(1.,.70,.42)*light*.62;c*=.94+.08*ns(gl_FragCoord.xy*.35);return c*(1.-.22*dot(p,p));}` },
  { id: 'seda-vinho', title: 'Seda vinho', cat: 'Abstrato', glsl: silk('vec3(.06,.008,.025)', 'vec3(.52,.05,.13)', 'vec3(1.,.55,.52)', '0.') },
  { id: 'serra', title: 'Serra da manhã', cat: 'Paisagem', glsl: `
vec3 img(vec2 uv,vec2 p){vec3 top=vec3(.36,.52,.62),low=vec3(.97,.80,.66);vec3 c=mix(low,top,smoothstep(.25,1.,uv.y));
 vec2 s=vec2(.28,.10+.02*sin(t*.03));float d=length(p-s);c+=vec3(1.,.75,.5)*(.5*exp(-d*5.)+smoothstep(.075,.070,d)*.5);
 for(int i=0;i<6;i++){float f=float(i);float y=.16-f*.105;float x=p.x*(1.1+f*.25)+f*7.3+t*.004*(f+1.);
  float m=y+(fbm(vec2(x*1.5,f*3.))-.5)*.34+(ns(vec2(x*14.,f))-.5)*.010*f;
  vec3 k=mix(vec3(.72,.68,.68),vec3(.06,.14,.17),(f+.6)/6.);float mist=smoothstep(.0,.26,m-p.y)*(.55-f*.05);
  float fog=fbm(vec2(p.x*2.-t*.02*(1.+f*.2),p.y*5.+f));k=mix(k,vec3(.95,.84,.76),mist*fog*.95);
  c=mix(c,k,smoothstep(.0,.003,m-p.y));}return c;}` },
  { id: 'lua', title: 'Lua sobre a água', cat: 'Paisagem', glsl: `
vec3 img(vec2 uv,vec2 p){float hz=-.12;vec2 m=vec2(.0,.17);vec3 sky=mix(vec3(.10,.15,.27),vec3(.015,.025,.07),smoothstep(hz,.5,p.y));vec3 c;
 if(p.y>hz){float d=length(p-m);c=sky+vec3(.45,.52,.68)*exp(-d*4.5)*.55;
  float disc=smoothstep(.110,.106,d);c=mix(c,vec3(.95,.93,.87)*(.80+.28*fbm(p*13.+4.)),disc);
  vec2 g=floor(p*90.);float st=step(.992,h1(g))*smoothstep(.4,.0,length(fract(p*90.)-.5));c+=st*(.4+.6*sin(t*(.5+h1(g+3.))+h1(g)*40.))*.7*(1.-disc);
  float cl=smoothstep(.45,.8,fbm(vec2(p.x*1.6-t*.012,p.y*5.)));c=mix(c,vec3(.10,.13,.22)+.25*exp(-d*5.),cl*.6);
 }else{float z=.08/(hz-p.y+.012);float x=p.x*z*3.;float w=ns(vec2(x*2.,z*12.+t*.7))+.5*ns(vec2(x*5.+t*.2,z*26.-t*.9));
  float path=exp(-pow(abs(p.x)/(.06+.42*(hz-p.y)),2.));c=mix(vec3(.09,.13,.23),vec3(.01,.02,.05),smoothstep(0.,.35,hz-p.y));
  c+=vec3(.90,.87,.78)*path*smoothstep(.72,1.15,w)*.95+vec3(.3,.36,.5)*smoothstep(.95,1.3,w)*.18;}return c;}` },
  { id: 'chuva', title: 'Chuva na janela', cat: 'Cidade', glsl: `
vec3 bok(vec2 p){vec3 c=mix(vec3(.02,.03,.06),vec3(.07,.06,.10),.5-p.y);for(int i=0;i<26;i++){float f=float(i);vec2 o=(h2(vec2(f,3.7))-.5)*vec2(2.0,.62)-vec2(0.,.10);
  float R=.045+.085*h1(vec2(f,9.));float d=length(p-o);float a=smoothstep(R,R*.82,d)*(.55+.45*smoothstep(R*.5,R,d));float k=h1(vec2(f,1.3));
  vec3 q=k<.45?vec3(1.,.62,.25):k<.7?vec3(.95,.22,.20):k<.88?vec3(.35,.62,1.):vec3(1.,.9,.75);c+=q*a*(.44+.12*sin(t*.4+f));}return c;}
vec2 drops(vec2 p,float s,float v){vec2 g=p*vec2(s,s*.42);float col=floor(g.x);g.y+=t*v*(.5+h1(vec2(col,2.)))+h1(vec2(col,5.))*9.;vec2 id=floor(g),f=fract(g)-.5;
  float x=(h1(id)-.5)*.6;vec2 q=vec2(f.x-x,(f.y+.2)*2.2);float d=smoothstep(.17,.05,length(q));float tr=smoothstep(.06,.0,abs(f.x-x))*smoothstep(-.2,.45,f.y)*.35*step(-.2,f.y);
  return step(.45,h1(id+4.))*(q*d*1.6+vec2(f.x-x,0.)*tr*3.);}
vec3 img(vec2 uv,vec2 p){vec2 o=drops(p,6.,.10)+drops(p+3.3,10.,.06);vec2 g=p*26.;vec2 id=floor(g);vec2 f=fract(g)-.5-(h2(id)-.5)*.5;float d=smoothstep(.24,.08,length(f))*step(.62,h1(id+9.));o+=f*d*.4;
 vec3 c=bok(p+o*1.1);c+=vec3(.5,.6,.75)*max(0.,o.y)*.9;return c*(1.-.25*dot(p,p));}` },
  { id: 'orbe', title: 'Pêssego', cat: 'Luz', glsl: `
vec3 img(vec2 uv,vec2 p){vec3 c=mix(vec3(.93,.80,.76),vec3(.80,.78,.86),uv.y);vec2 q=p+.03*vec2(sin(t*.13),cos(t*.17));float d=length(q);float a=atan(q.y,q.x);
 float R=.30+.008*sin(a*3.+t*.2);float in1=smoothstep(R+.045,R-.045,d);vec2 l=q-vec2(.10*sin(t*.09),.13);
 vec3 k=mix(vec3(1.,.72,.42),vec3(.93,.27,.33),smoothstep(.0,.42,length(l)));k=mix(k,vec3(.52,.20,.50),smoothstep(.30,.62,length(l)));
 c+=vec3(.95,.45,.35)*exp(-max(d-R,0.)*7.)*.16;c=mix(c,k,in1);return c+(h1(gl_FragCoord.xy)-.5)*.055;}` },
  { id: 'aurora', title: 'Aurora', cat: 'Paisagem', glsl: `
vec3 img(vec2 uv,vec2 p){vec3 c=mix(vec3(.03,.07,.12),vec3(.01,.015,.05),uv.y);vec2 g=floor(p*110.);c+=step(.993,h1(g))*smoothstep(.45,0.,length(fract(p*110.)-.5))*(.5+.4*sin(t+h1(g)*50.));
 for(int i=0;i<4;i++){float f=float(i);float x=p.x*(1.2+f*.3)+f*2.7;float b=-.12+f*.09+.22*(fbm(vec2(x+t*.03,f*4.+t*.02))-.5)+.05*sin(x*3.+t*.12);
  float y=p.y-b;float ray=.55+.45*ns(vec2(x*22.+t*.25,f));float a=smoothstep(0.,.025,y)*exp(-max(y,0.)*(5.+f))*ray;
  c+=mix(vec3(.16,.95,.58),vec3(.50,.22,.85),smoothstep(0.,.36,y))*a*(.62-f*.09);}
 float m=-.30+.16*(fbm(vec2(p.x*2.1+4.,1.))-.4)+.012*ns(vec2(p.x*50.,2.));return mix(c,vec3(.008,.015,.028),smoothstep(0.,.004,m-p.y));}` },
  { id: 'seda-perola', title: 'Seda pérola', cat: 'Abstrato', glsl: silk('vec3(.50,.45,.44)', 'vec3(.93,.90,.88)', 'vec3(.26,.24,.22)', '40.') },
  { id: 'tinta', title: 'Tinta na água', cat: 'Abstrato', glsl: `
vec3 img(vec2 uv,vec2 p){vec2 q=p*1.7+vec2(3.,t*.025);float a=fbm(q+t*.02);float b=fbm(q+vec2(a*2.6,-a*1.8)+4.);float k=fbm(q+b*2.4+vec2(t*.015,0.));
 vec3 c=vec3(.93,.94,.93);c=mix(c,vec3(.10,.32,.42),smoothstep(.40,.72,k));c=mix(c,vec3(.02,.08,.16),smoothstep(.55,.80,k*.7+b*.4));c=mix(c,vec3(.86,.38,.24),smoothstep(.60,.74,a)*.75);return c;}` },
  { id: 'vitral', title: 'Vitral', cat: 'Luz', glsl: `
vec3 img(vec2 uv,vec2 p){vec2 q=p*5.+vec2(2.);vec2 n=floor(q),f=fract(q);float md=9.;vec2 mr,mi;
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(float(i),float(j));vec2 o=.5+.38*sin(t*.10+6.28*h2(n+g));vec2 d=g+o-f;float k=dot(d,d);if(k<md){md=k;mr=d;mi=n+g;}}
 float e=9.;for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){vec2 g=vec2(float(i),float(j));vec2 o=.5+.38*sin(t*.10+6.28*h2(n+g));vec2 d=g+o-f;if(dot(mr-d,mr-d)>.0001)e=min(e,dot(.5*(mr+d),normalize(d-mr)));}
 float k=h1(mi+2.);vec3 c=k<.26?vec3(.80,.16,.14):k<.50?vec3(.95,.62,.16):k<.72?vec3(.08,.36,.48):k<.88?vec3(.16,.50,.34):vec3(.93,.84,.66);
 float sun=exp(-length(p-vec2(.45*sin(t*.05),.22))*1.7);c*=.30+1.05*sun+.16*ns(p*30.);return mix(vec3(.025),c,smoothstep(.028,.05,e));}` },
  { id: 'brasa', title: 'Brasa', cat: 'Noite', glsl: `
vec3 img(vec2 uv,vec2 p){float s=fbm(vec2(p.x*2.2,p.y*1.6-t*.09));vec3 c=vec3(.025,.014,.014)+vec3(.55,.13,.03)*pow(max(0.,.62-uv.y),2.)*(.5+s*1.6);
 for(int l=0;l<3;l++){float L=float(l);float z=7.+L*5.;vec2 q=p*z;q.y-=t*(.55+.2*L);q.x+=.6*sin(q.y*.45+t*.2+L*2.);vec2 id=floor(q),f=fract(q)-.5-(h2(id)-.5)*.6;
  float on=step(.66,h1(id+L));float d=length(f*vec2(1.2,.9));float b=.5+.5*sin(t*(1.+h1(id)*2.)+h1(id)*30.);float fade=smoothstep(1.05,.1,uv.y);
  c+=on*b*fade*(vec3(1.,.48,.12)*smoothstep(.10,.02,d)+vec3(.8,.2,.04)*exp(-d*11.)*.5);}return c;}` },
  { id: 'mare', title: 'Maré', cat: 'Paisagem', glsl: `
vec3 img(vec2 uv,vec2 p){vec2 q=p;float n=fbm(vec2(p.x*2.,1.5));vec3 sand=mix(vec3(.90,.78,.62),vec3(.82,.68,.52),fbm(p*5.))*(.96+.07*ns(gl_FragCoord.xy*.6));
 float w=.5+.5*sin(t*.22);float edge=-.02+.13*(w-.5)+(n-.5)*.22+.03*(ns(vec2(p.x*7.,t*.1))-.5);float wet=.075+(n-.5)*.22+.01;
 vec3 c=mix(sand,sand*vec3(.70,.66,.66),smoothstep(wet+.02,wet-.02,p.y));float d=edge-p.y;
 vec3 sea=mix(vec3(.52,.80,.76),vec3(.03,.33,.42),smoothstep(0.,.42,d));vec2 k=p*9.+vec2(t*.10,-t*.06);float ca=abs(fbm(k+fbm(k*.6+t*.05)*2.)-.5);sea+=smoothstep(.045,.0,ca)*.16;
 c=mix(c,sea,smoothstep(0.,.02,d)*(.55+.45*smoothstep(0.,.14,d)));float foam=smoothstep(.035,.0,abs(d-.012))*smoothstep(.25,.6,ns(p*vec2(28.,40.)+t*.3)+.3);
 float f2=smoothstep(.02,.0,abs(d-.12-.03*ns(vec2(p.x*6.,t*.12))))*smoothstep(.42,.75,fbm(p*22.));return mix(c,vec3(.98),clamp(foam+f2*.7,0.,1.));}` },
];
export const CATS = ['Dark', 'Luz', 'Abstrato', 'Paisagem', 'Cidade', 'Noite'];
const byId = new Map(SCENES.map((s) => [s.id, s]));
export const scene = (id) => byId.get(id);

export class Painter {
  constructor(canvas) {
    this.canvas = canvas;
    this.gl = canvas.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'low-power' });
    this.progs = new Map();
    if (!this.gl) return;
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  }
  prog(id) {
    if (this.progs.has(id)) return this.progs.get(id);
    const gl = this.gl, p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'], [gl.FRAGMENT_SHADER, HEAD + scene(id).glsl + TAIL]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error('SHADER ' + id + ': ' + gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, 'a');
    gl.linkProgram(p);
    const o = { p, r: gl.getUniformLocation(p, 'r'), t: gl.getUniformLocation(p, 't') };
    this.progs.set(id, o);
    return o;
  }
  draw(id, t, w, h) {
    const gl = this.gl;
    if (!gl) return;
    if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; }
    gl.viewport(0, 0, w, h);
    const o = this.prog(id);
    gl.useProgram(o.p);
    gl.uniform2f(o.r, w, h);
    gl.uniform1f(o.t, t);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
