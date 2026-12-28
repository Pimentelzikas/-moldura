// Coleção "Dark": fundo preto, um elemento forte, muito contraste. Tudo original.
const SD = `
float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}
float cap(vec2 p,vec2 a,vec2 b,float r1,float r2){vec2 q=p-a,d=b-a;float h=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*h)-mix(r1,r2,h);}
float bx(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
float tri(vec2 p,vec2 a,vec2 b,vec2 c){vec2 e0=b-a,e1=c-b,e2=a-c,v0=p-a,v1=p-b,v2=p-c;vec2 q0=v0-e0*clamp(dot(v0,e0)/dot(e0,e0),0.,1.),q1=v1-e1*clamp(dot(v1,e1)/dot(e1,e1),0.,1.),q2=v2-e2*clamp(dot(v2,e2)/dot(e2,e2),0.,1.);
 float s=sign(e0.x*e2.y-e0.y*e2.x);vec2 d=min(min(vec2(dot(q0,q0),s*(v0.x*e0.y-v0.y*e0.x)),vec2(dot(q1,q1),s*(v1.x*e1.y-v1.y*e1.x))),vec2(dot(q2,q2),s*(v2.x*e2.y-v2.y*e2.x)));return -sqrt(d.x)*sign(d.y);}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float fill(float d){return smoothstep(.0016,-.0016,d);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec3 studio(vec3 d){float a=smoothstep(.15,.0,abs(d.x-.55))*smoothstep(-.6,.5,d.y);float b=smoothstep(.10,.0,abs(d.x+.72))*smoothstep(-.8,.2,d.y);float c=smoothstep(.72,.95,d.y);return vec3(1.)*(a*1.5+c*.9)+vec3(1.,.10,.08)*b*2.+.015;}
`;
const S = (id, title, glsl) => ({ id, title, cat: 'Dark', glsl: SD + glsl });

export const DARK = [
  S('ronin', 'Ronin', `
vec3 img(vec2 uv,vec2 p){vec2 m=p-vec2(.0,.06);float d=length(m);vec3 c=vec3(.012,.004,.006)+vec3(.30,.015,.02)*exp(-max(d-.33,0.)*4.);
 float cr=fbm(m*6.+3.);vec3 moon=mix(vec3(.80,.05,.05),vec3(.42,.01,.02),smoothstep(.35,.7,cr))*(1.05-.5*smoothstep(.0,.33,length(m-vec2(-.08,.1))));c=mix(c,moon,smoothstep(.332,.328,d));
 float cl=smoothstep(.48,.78,fbm(vec2(p.x*2.2-t*.03,p.y*8.)));c=mix(c,vec3(.03,.004,.008),cl*.75*smoothstep(.25,-.2,p.y));
 for(int i=0;i<18;i++){float f=float(i);vec2 o=vec2(mod(h1(vec2(f,1.))*2.4+t*(.06+.05*h1(vec2(f,2.))),2.4)-1.2,.5-mod(h1(vec2(f,3.))+t*(.03+.03*h1(vec2(f,4.))),1.));vec2 q=rot(t*.8+f)*(p-o);float e=length(q*vec2(1.,2.4))-.007-.004*h1(vec2(f,5.));c=mix(c,vec3(.75,.05,.07),fill(e));}
 float g=-.355+.02*fbm(vec2(p.x*3.,1.))+.018*pow(ns(vec2(p.x*90.+sin(t*.8+p.x*4.)*.6,1.)),3.);
 vec2 q=p-vec2(0.,-.03);float w=sin(t*1.1)*.012;float s=1e3;
 s=min(s,tri(q,vec2(-.135,.125),vec2(.135,.125),vec2(.0,.205)));s=min(s,cap(q,vec2(-.125,.127),vec2(.125,.127),.006,.006));
 s=min(s,cap(q,vec2(.0,.115),vec2(.0,.085),.034,.028));
 s=min(s,smin(cap(q,vec2(-.052,.055),vec2(.052,.055),.032,.032),cap(q,vec2(0.,.05),vec2(0.,-.08),.070,.060),.05));
 float ck=cap(q,vec2(.02,-.06),vec2(.015,-.33),.070,.125);ck=smin(ck,cap(q,vec2(.05,.05),vec2(.23+w*2.,-.10+w),.035,.012),.06);ck=smin(ck,cap(q,vec2(.05,-.06),vec2(.29+w*3.,-.21-w*2.),.06,.008),.08);
 ck+=.007*sin(q.x*60.+q.y*20.+t*1.2)*smoothstep(.0,.2,q.x-q.y*.5);s=min(s,ck);
 s=min(s,cap(q,vec2(-.06,.045),vec2(-.10,-.06),.030,.018));s=min(s,seg(q,vec2(-.10,-.055),vec2(-.055,-.075))-.013);
 s=min(s,seg(q,vec2(-.155,-.035),vec2(.15,-.135))-.0055);s=min(s,seg(q,vec2(-.105,-.069),vec2(-.113,-.040))-.006);
 float sc=cap(q,vec2(.02,.09),vec2(.16+w,.11+w*3.),.012,.004)+.004*sin(q.x*50.-t*4.);s=min(s,sc);
 vec3 dark=vec3(.006,.002,.004);float rim=smoothstep(-.010,-.0,s)*smoothstep(.36,.1,d);
 c=mix(c,dark+vec3(.55,.03,.03)*rim*.55,fill(s));c=mix(c,vec3(.004,.001,.002),smoothstep(.002,-.002,p.y-g));
 return c*(1.-.35*dot(p,p));}`),
  S('caveira', 'Caveira cromada', `
float mp(vec3 p){p.xz*=rot(sin(t*.25)*.55);p.yz*=rot(.10+.05*sin(t*.31));p.x=abs(p.x);
 float d=length((p-vec3(0.,.16,-.05))/vec3(.94,.90,1.10))-.62;d*=.9;
 float ch=length((p-vec3(.30,-.18,.36))/vec3(1.,.75,.9))-.19;d=smin(d,ch,.18);
 vec3 j=p-vec3(0.,-.42,.26);float mx=length(max(abs(j)-vec3(.17,.15,.17),0.))-.09;d=smin(d,mx,.16);
 float br=length((p-vec3(.22,.13,.50))/vec3(1.5,.55,.8))-.115;d=smin(d,br,.09);
 float ey=length((p-vec3(.235,-.02,.60))/vec3(1.05,.92,1.2))-.165;d=-smin(-d,ey,.05);
 float no=max(length((p-vec3(.045,-.225,.66))/vec3(.65,1.35,1.3))-.085,-.2);d=-smin(-d,no,.03);
 float te=max(abs(p.y+.47)-.105,-(p.z-.2));float gx=abs(fract(p.x*9.5)-.5)/9.5;float cut=max(gx-.0055,te);cut=max(cut,-(p.z-.25));d=max(d,-cut);d=max(d,-max(max(abs(p.y+.465)-.008,p.x-.27),-(p.z-.2)));
 float tp=length((p-vec3(.60,.02,.05))/vec3(.5,1.1,1.))-.16;d=-smin(-d,tp,.12);return d*.75;}
vec3 img(vec2 uv,vec2 p){vec3 ro=vec3(0.,-.10,3.65),rd=normalize(vec3(p*.92,-1.75));float z=2.3;float h=0.;float g=1.;for(int i=0;i<70;i++){h=mp(ro+rd*z);g=min(g,h);z+=h;if(h<.0015||z>5.2)break;}
 vec3 c=vec3(.006)+vec3(.16,.008,.012)*exp(-length(p-vec2(0.,.02))*3.2);c+=vec3(.7,.05,.05)*fbm(p*3.+vec2(t*.05,-t*.08))*.10*exp(-length(p)*2.);
 if(z<5.2){vec3 q=ro+rd*z;vec2 e=vec2(.003,0.);vec3 n=normalize(vec3(mp(q+e.xyy)-mp(q-e.xyy),mp(q+e.yxy)-mp(q-e.yxy),mp(q+e.yyx)-mp(q-e.yyx)));vec3 r=reflect(rd,n);
  float ao=clamp(mp(q+n*.12)/.09,0.,1.)*clamp(mp(q+n*.3)/.2,.15,1.);float f=pow(1.-max(dot(n,-rd),0.),3.);
  c=studio(r)*(.62+.5*f)*(.25+.75*ao)+vec3(.05)*max(dot(n,normalize(vec3(.5,.7,.6))),0.)*ao+vec3(.9,.06,.05)*pow(max(dot(n,normalize(vec3(-1.,.1,-.1))),0.),2.)*.7*ao;
  vec3 k=q;k.xz*=rot(sin(t*.25)*.55);k.yz*=rot(.10+.05*sin(t*.31));k.x=abs(k.x);float so=smoothstep(.150,.205,length((k-vec3(.235,-.02,.55))/vec3(1.05,.92,1.3)));float nz=smoothstep(.06,.10,length((k-vec3(.045,-.225,.62))/vec3(.65,1.35,1.3)));c*=mix(.03,1.,so*nz);
  c+=vec3(1.6,.10,.05)*exp(-length((k-vec3(.235,-.02,.42)))*15.)*(.7+.3*sin(t*1.3));}
 return c/(1.+c*.35);}`),
  S('as', 'Ás em chamas', `
float spd(vec2 p){p.x=abs(p.x);float a=length(p-vec2(.034,-.010))-.040;float b=tri(vec2(p.x,p.y),vec2(-.069,.012),vec2(.069,.012),vec2(0.,.098));float s=smin(a,b,.012);float st=tri(p,vec2(-.028,-.080),vec2(.028,-.080),vec2(0.,.01));return min(s,st);}
vec3 img(vec2 uv,vec2 p){vec3 c=vec3(.006,.004,.004);vec2 q=rot(.16+.03*sin(t*.4))*(p-vec2(0.,.01+.008*sin(t*.6)));
 float n=fbm(q*7.+vec2(0.,-t*.12));float bd=bx(q,vec2(.150,.222))-.014;float burn=q.x*.75+q.y*.65-.115-.02*sin(t*.3)+(n-.5)*.26;
 vec2 fq=vec2(p.x*4.2,p.y*2.3-t*.75);float fl=fbm(fq+fbm(fq*1.8)*1.1);float zone=smoothstep(.42,.0,abs(dot(rot(.16)*p,normalize(vec2(.75,.65)))-.17-.10*p.y))*smoothstep(.62,.05,length((p-vec2(.13,.20))*vec2(1.25,.8)));
 float I=clamp(zone*(fl*2.5-.72),0.,1.5);vec3 fire=vec3(1.7,.55,.10)*I*I+vec3(.9,.10,.02)*I;c+=vec3(.30,.05,.01)*exp(-length(p-vec2(.10,.12))*3.4)*(.85+.15*sin(t*7.+sin(t*3.)))+fire*.8;
 if(burn<0.){float card=fill(bd);vec3 k=vec3(.055,.052,.055)*(.8+.5*n);k+=vec3(.95,.35,.12)*exp(burn*11.)*.35;float line=smoothstep(.0022,.0,abs(bd+.020)-.0008);vec3 ink=vec3(.93,.90,.86);k=mix(k,ink*.55,line);
  float sp=spd(q*.62);k=mix(k,ink*(.75+.25*q.y*3.),smoothstep(.002,-.002,sp));vec2 cn=(q.x+q.y*.0)*vec2(1.)*0.+q;vec2 a1=cn-vec2(-.122,.185);
  float A=min(min(seg(a1,vec2(-.012,-.017),vec2(0.,.017)),seg(a1,vec2(.012,-.017),vec2(0.,.017))),seg(a1,vec2(-.007,-.005),vec2(.007,-.005)))-.0024;k=mix(k,ink,fill(A));k=mix(k,ink,smoothstep(.004,-.004,spd((a1+vec2(0.,.045))*4.5)));
  vec2 a2=-cn-vec2(-.122,.185);float B=min(min(seg(a2,vec2(-.012,-.017),vec2(0.,.017)),seg(a2,vec2(.012,-.017),vec2(0.,.017))),seg(a2,vec2(-.007,-.005),vec2(.007,-.005)))-.0024;k=mix(k,ink,fill(B));k=mix(k,ink,smoothstep(.004,-.004,spd((a2+vec2(0.,.045))*4.5)));
  k=mix(k,vec3(.01),smoothstep(-.045,-.012,burn));c=mix(c,k,card);}
 float ed=smoothstep(.016,.0,abs(burn+.004))*fill(bd);c+=vec3(2.2,.75,.16)*ed;
 for(int l=0;l<2;l++){float L=float(l);vec2 g=p*(13.+L*8.);g.y-=t*(1.3+L*.5);g.x+=.7*sin(g.y*.5+t*.5+L);vec2 id=floor(g),f=fract(g)-.5-(h2(id)-.5)*.6;c+=vec3(1.6,.55,.12)*step(.72,h1(id+L))*smoothstep(.09,.01,length(f))*smoothstep(.65,.1,length(p-vec2(.12,.25)));}
 return c/(1.+c*.3);}`),
  S('traseira', 'Meia-noite', `
float body(vec2 q){float b=bx(q-vec2(0.,-.030),vec2(.300,.052))-.030;float sh=bx(q-vec2(0.,.028),vec2(.285,.022))-.026;float x=abs(q.x);float rf=max(max(q.y-.158-.02*cos(x*7.),-(q.y-.03)),x*.86+(q.y-.05)*.62-.196);return min(smin(b,sh,.03),rf);}
vec3 lamp(vec2 q){float d=max(abs(q.y-.022-.010*smoothstep(.2,.3,abs(q.x)))-.0032,abs(q.x)-.288);float e=bx(vec2(abs(q.x)-.268,q.y-.020),vec2(.022,.010));float fl=.94+.06*sin(t*2.);d=max(d,0.);e=max(e,0.);return (vec3(1.,.05,.04)*(.0035/(d+.0035)+.55*.006/(e+.006))+vec3(1.,.55,.45)*(fill(d-.0006)+fill(e-.0005)*.8))*fl;}
vec3 scn(vec2 p){vec2 q=p-vec2(0.,-.06);vec3 c=vec3(.004,.005,.009)+vec3(.05,.07,.12)*exp(-abs(p.y+.10)*7.)*(.5+.9*fbm(vec2(p.x*2.+t*.03,p.y*4.)));
 float side=exp(-pow((abs(p.x)-.02)*2.4,2.));c+=vec3(.10,.13,.22)*side*smoothstep(-.12,.02,p.y)*exp(-max(p.y,0.)*5.);float b=body(q);float f=fill(b);vec3 k=vec3(.006,.006,.008);
 k+=vec3(.55,.65,.9)*smoothstep(-.010,-.001,b)*smoothstep(.02,.16,q.y)*.55;k+=vec3(.12,.14,.2)*smoothstep(.012,.0,abs(q.y-.052))*smoothstep(.31,.1,abs(q.x));k+=vec3(.05)*fill(bx(q-vec2(0.,-.038),vec2(.052,.013)));
 float win=max(max(q.y-.138-.014*cos(q.x*7.),-(q.y-.068)),abs(q.x)*.86+(q.y-.05)*.62-.166);k=mix(k,vec3(.012,.014,.020)+vec3(.09,.11,.16)*smoothstep(.07,.15,q.y+.12*q.x),fill(win));
 float wh=bx(vec2(abs(q.x)-.232,q.y+.106),vec2(.034,.026))-.008;c=mix(c,vec3(.002),fill(wh));c=mix(c,k,f);c+=lamp(q)*(f*.75+.25+.5*exp(-length(q)*4.));
 for(int i=0;i<2;i++){vec2 e=vec2((float(i)*2.-1.)*.21,-.087);c+=vec3(.05)*fill(length((q-e)*vec2(1.,1.6))-.018);}return c;}
vec3 img(vec2 uv,vec2 p){p.x*=.86;p.y=p.y*.86+.005;float gy=-.198;vec3 c;if(p.y>gy)c=scn(p);else{float dy=gy-p.y;vec2 r=vec2(p.x,2.*gy-p.y);float w=ns(vec2(p.x*20.,dy*120.))-.5;r.x+=w*(.012+dy*.12);r.y+=(ns(vec2(p.x*9.,dy*50.+3.))-.5)*dy*.55;
  c=scn(r)*.48;c+=scn(r+vec2(0.,.02))*.18;c+=vec3(.55,.02,.02)*exp(-abs(p.x)*4.)*exp(-dy*5.)*.22;c*=.55+.6*smoothstep(.35,.7,fbm(vec2(p.x*7.,dy*20.)));c*=exp(-dy*1.3);}
 float rn=smoothstep(.985,1.,ns(vec2(p.x*160.+p.y*12.,p.y*4.+t*7.)))*.10;c+=vec3(.5,.6,.8)*rn;return c/(1.+c*.25);}`),
  S('raio', 'Relâmpago', `
vec3 img(vec2 uv,vec2 p){float T=t*.42;float k=floor(T),f=fract(T);float fl=exp(-f*7.)+.65*exp(-abs(f-.16)*38.)+.05;float cl=fbm(p*vec2(2.2,3.2)+vec2(t*.02,k*.0));float cl2=fbm(p*vec2(4.,6.)+cl*2.-t*.02);
 float x0=(h1(vec2(k,2.))-.5)*.7;vec3 c=vec3(.006,.007,.014)+vec3(.05,.06,.11)*cl*cl2*smoothstep(-.2,.5,p.y)*1.6;float top=smoothstep(-.12,.45,p.y);c+=vec3(.42,.46,.95)*fl*top*pow(cl*cl2*2.4,2.)*exp(-abs(p.x-x0)*1.8);
 float bolt=0.;for(int b=0;b<4;b++){float B=float(b);float y0=.38-B*.17;float yy=p.y;float s=0.;float a=.16,fr=3.;for(int i=0;i<5;i++){s+=(ns(vec2(yy*fr+k*17.+B*0.,k*3.1+float(i)))-.5)*a;a*=.56;fr*=2.1;}
  float x=x0+s;if(b>0){float dy=max(y0-yy,0.);x+=dy*(h1(vec2(k,B+7.))<.5?-1.:1.)*(.45+.5*h1(vec2(B,k)))+(ns(vec2(yy*24.+B*9.,k))-.5)*.05*step(yy,y0);}
  float d=abs(p.x-x);float w=b==0?1.:.42*smoothstep(y0,y0-.035,yy)*smoothstep(y0-.26,y0-.06,yy);bolt+=w*(.0016/(d+.0011)+.010/(d+.03)*.5)*smoothstep(-.36,-.33,p.y);}
 c+=vec3(.62,.66,1.)*bolt*fl;float m=-.36+.05*fbm(vec2(p.x*4.,3.))+.012*ns(vec2(p.x*55.,1.));c=mix(c,vec3(.002,.002,.004)+vec3(.05,.055,.11)*fl*smoothstep(-.02,.0,p.y-m)*exp(-abs(p.x-x0)*3.),smoothstep(.002,-.002,p.y-m));return c/(1.+c*.35);}`),
  S('cromo', 'Metal líquido', `
float mp(vec3 p){float T=t*.32;float d=1e3;for(int i=0;i<5;i++){float f=float(i);vec3 o=vec3(sin(T*.9+f*1.9)*.78,cos(T*.7+f*2.6)*.40,sin(T*.6+f*1.1)*.35);d=smin(d,length(p-o)-(.27+.07*sin(f*3.)),.42);}return d+.012*sin(p.x*7.+T*3.)*sin(p.y*8.-T*2.);}
vec3 img(vec2 uv,vec2 p){vec3 ro=vec3(0.,0.,3.2),rd=normalize(vec3(p,-1.6));float z=1.6,h;for(int i=0;i<56;i++){h=mp(ro+rd*z);z+=h*.85;if(h<.002||z>5.)break;}
 vec3 c=vec3(.004)+vec3(.05,.05,.06)*exp(-length(p)*3.);if(z<5.){vec3 q=ro+rd*z;vec2 e=vec2(.004,0.);vec3 n=normalize(vec3(mp(q+e.xyy)-mp(q-e.xyy),mp(q+e.yxy)-mp(q-e.yxy),mp(q+e.yyx)-mp(q-e.yyx)));vec3 r=reflect(rd,n);
  float a=.5+.5*sin(r.y*7.+r.x*4.+1.);float b=smoothstep(.55,.95,a)*smoothstep(-.5,.5,r.y);float s=smoothstep(.86,.99,dot(r,normalize(vec3(.4,.8,.4))));float f=pow(1.-max(dot(n,-rd),0.),3.);c=vec3(.012)+vec3(.80,.83,.90)*b*.55+vec3(1.5)*s+vec3(.7,.75,.85)*f*.7+vec3(.5,.52,.6)*smoothstep(.2,.0,abs(r.y+.35))*.4;}return c/(1.+c*.3);}`),
  S('olhar', 'O olhar', `
vec3 eye(vec2 p,float s){p.x*=s;p=rot(-.24)*p;float y=p.y;float up=.036-1.55*p.x*p.x-.12*p.x,lo=-.026+1.15*p.x*p.x;float bl=smoothstep(.985,1.,sin(t*.55))*1.;up=mix(up,lo,bl);float op=min(up-y,y-lo);float m=smoothstep(-.001,.004,op);
 vec2 q=p-vec2(.012*sin(t*.33),.008);float r=length(q),a=atan(q.y,q.x);float ir=fbm(vec2(a*5.,r*30.-t*.2));vec3 c=mix(vec3(1.4,.10,.03),vec3(1.7,.75,.12),smoothstep(.030,.012,r))*(.35+1.1*ir)*smoothstep(.066,.046,r);c+=vec3(.34,.02,.015)*smoothstep(.15,.0,r);
 float sl=length(q*vec2(4.6,1.))-.036;c*=smoothstep(-.004,.006,sl);c+=vec3(.9)*smoothstep(.007,.003,length(q-vec2(-.014,.018)));c*=smoothstep(.0,.022,up-y)*.8+.2;vec3 o=c*m;o+=vec3(1.,.07,.03)*(.0011/(abs(op)+.004))*smoothstep(.17,.05,abs(p.x))*.75;o+=vec3(.9,.05,.02)*exp(-r*11.)*.13;return o;}
vec3 img(vec2 uv,vec2 p){p.y-=.03;float n=fbm(p*vec2(3.,5.)+vec2(t*.04,-t*.07));vec3 c=vec3(.005,.004,.005);vec2 b=vec2(abs(p.x),p.y);float ridge=fbm(vec2(b.x*7.,b.y*22.+b.x*11.));float lit=exp(-length((b-vec2(.23,.03))*vec2(1.,1.35))*6.5);c+=vec3(.42,.03,.02)*lit*pow(ridge,2.2)*1.6;
 float br=b.y-(.095+.16*(b.x-.1));c*=1.-.75*smoothstep(.05,.0,abs(br))*step(.05,b.x);c+=vec3(.10,.10,.12)*n*n*.35*smoothstep(.6,.0,abs(p.y+.2));vec2 e=p;e.x=abs(p.x)-.235;c+=eye(e,-1.);c+=vec3(.5,.03,.02)*smoothstep(.5,.85,n)*lit*.7;return c/(1.+c*.25);}`),
  S('borboleta', 'Borboleta', `
vec3 img(vec2 uv,vec2 p){vec3 c=mix(vec3(.035,.004,.09),vec3(.20,.03,.42),smoothstep(.75,.0,length(p-vec2(0.,.05))));c+=vec3(.12,.02,.22)*fbm(p*3.+vec2(t*.03,-t*.02))*.7;vec2 q=rot(-.32+.05*sin(t*.5))*(p-vec2(0.,.01+.015*sin(t*.9)));
 float fw=.84+.16*cos(t*1.7+.6*sin(t*.6));float x=abs(q.x)/fw;float y=q.y;vec2 w=vec2(x,y);float r=length(w-vec2(0.,.0)),a=atan(w.y,w.x);
 float up=r-(.335*pow(max(sin(clamp((a+.10)*2.05,0.,3.1416)),0.),.55)*(1.+.22*cos((a-.62)*3.6)));float lo=r-(.235*pow(max(sin(clamp((-a+.12)*2.0,0.,3.1416)),0.),.5)*(1.+.045*sin(a*19.)+.16*cos((a+.95)*4.)));float d=min(up,lo);float m=fill(d);
 float v=abs(sin(a*(a>0.?9.:10.)));float vn=smoothstep(.13,.0,v)*smoothstep(.0,.06,r);float rim=smoothstep(-.020,-.0,d);vec3 k=vec3(.006,.001,.014);k+=vec3(.50,.16,1.)*vn*.38*smoothstep(.31,.05,r);k+=vec3(.75,.42,1.)*rim*.50;float dots=smoothstep(.007,.003,length(vec2(fract(a*4.+.5)-.5,0.)*r*.25+vec2(0.,d+.030)));k+=vec3(.95,.85,1.)*dots*.75;
 c+=vec3(.45,.12,.95)*exp(-max(d,0.)*16.)*.30;c=mix(c,k,m);float bd=cap(q,vec2(0.,.075),vec2(0.,-.095),.0095,.004);float an=min(seg(vec2(abs(q.x),q.y),vec2(.002,.075),vec2(.030,.135)),length(vec2(abs(q.x),q.y)-vec2(.030,.135))-.002)-.0013;c=mix(c,vec3(.004,.0,.01),fill(min(bd,an)));
 for(int i=0;i<14;i++){float f=float(i);vec2 o=vec2((h1(vec2(f,1.))-.5)*1.5+.05*sin(t*.4+f),mod(h1(vec2(f,2.))+t*.025*(1.+h1(vec2(f,3.))),1.1)-.55);c+=vec3(.75,.45,1.)*.0011/(length(p-o)+.004)*(.35+.3*sin(t+f*2.));}return c/(1.+c*.2);}`),
  S('eclipse', 'Eclipse', `
vec3 img(vec2 uv,vec2 p){float d=length(p),a=atan(p.y,p.x);float R=.235;vec2 u=p/d;float ray=fbm(u*2.6+vec2(t*.02,d*1.1-t*.05))*.7+.5*fbm(u*7.+vec2(-t*.03,d*2.));float o=max(d-R,0.);vec3 c=vec3(.003)+vec3(1.,.93,.86)*(exp(-o*9.)*.55*ray*ray*1.9+exp(-o*52.)*.95)+vec3(.75,.32,.12)*exp(-o*4.2)*.13*ray;
 float g=exp(-pow(length(p-R*vec2(cos(.72+.02*sin(t*.2)),sin(.72))),1.)*17.);c+=vec3(1.,.95,.9)*g*1.7;c*=smoothstep(R-.002,R+.003,d);vec2 q=p*85.;vec2 id=floor(q);c+=step(.991,h1(id))*smoothstep(.35,.0,length(fract(q)-.5))*(.25+.2*sin(t+h1(id)*40.))*smoothstep(.02,.2,o);return c/(1.+c*.3);}`),
  S('katana', 'Katana', `
vec3 img(vec2 uv,vec2 p){vec3 c=vec3(.006,.006,.008);float sm=fbm(p*vec2(2.5,4.)+vec2(t*.05,fbm(p*3.-t*.04)*1.5));c+=vec3(.16,.02,.025)*pow(sm,2.)*exp(-abs(p.y)*3.)*1.3;vec2 q=rot(.20)*p;q.x+=.02;float bend=.055*(q.x-.1)*(q.x-.1)*1.7-.012;q.y-=bend;
 float len=max(-(q.x+.30),q.x-.72);float th=.0165*smoothstep(.72,.62,q.x);float bl=max(abs(q.y)-th,len);float gl=exp(-pow((q.x+.3-mod(t*.26,2.4))*7.,2.));
 float hy=q.y/.0165;vec3 st=mix(vec3(.10,.105,.12),vec3(.62,.65,.72),smoothstep(-.1,.0,hy))*(.55+.45*smoothstep(1.,.2,hy));float ham=-.42+.16*sin(q.x*42.)+.12*sin(q.x*97.);st=mix(st,vec3(.90,.92,.97),smoothstep(ham+.12,ham-.05,hy));st*=.35+.65*smoothstep(-.4,.7,q.x+.3*sin(t*.2));st+=vec3(1.,.96,.92)*gl*1.4;c=mix(c,st,fill(bl));c+=vec3(1.,.9,.85)*gl*.010/(abs(q.y)+.012)*smoothstep(.10,-.05,len)*.5;
 float hd=max(abs(q.y+.0)-.0175,max(-(q.x+.68),q.x+.325));float w=abs(fract((q.x)*19.)-.5)*2.;float di=abs(q.y)/.0175;vec3 hk=mix(vec3(.02,.018,.02),vec3(.44,.04,.05),smoothstep(.0,.16,1.-w-di*.9));hk*=1.1-.7*di*di;c=mix(c,hk,fill(hd));float ts=bx(q-vec2(-.313,0.),vec2(.0075,.043))-.003;c=mix(c,vec3(.34,.26,.12)*(1.-.5*abs(q.y)/.04)+.03,fill(ts));float kp=bx(q-vec2(-.685,0.),vec2(.009,.018))-.003;c=mix(c,vec3(.30,.22,.10),fill(kp));
 for(int i=0;i<10;i++){float f=float(i);vec2 o=vec2(mod(h1(vec2(f,8.))*2.+t*.05*(1.+h1(vec2(f,2.))),2.)-1.,.5-mod(h1(vec2(f,4.))+t*.035*(1.+h1(vec2(f,6.))),1.05));vec2 e=rot(t*.7+f*2.)*(p-o);c=mix(c,vec3(.55,.05,.07),fill(length(e*vec2(1.,2.2))-.009));}return c/(1.+c*.2);}`),
  S('tempestade', 'Nuvem carregada', `
float den(vec2 p){float d=1e3;d=smin(length((p-vec2(-.13,-.02))*vec2(1.,1.15))-.075,length(p-vec2(-.03,.035))-.105,.05);d=smin(d,length(p-vec2(.10,.005))-.085,.05);d=smin(d,length((p-vec2(.18,-.035))*vec2(1.,1.2))-.05,.05);d=smin(d,bx(p-vec2(.02,-.06),vec2(.17,.012))-.03,.04);float n=fbm(p*9.+vec2(t*.04,0.))*.6+fbm(p*21.-vec2(t*.05,t*.02))*.4;return smoothstep(.035,-.075,d+(n-.5)*.155);}
vec3 img(vec2 uv,vec2 p){p/=1.35;float a=den(p);vec2 L=normalize(vec2(-.45,.9))*.018;float s=0.;for(int i=1;i<6;i++)s+=den(p+L*float(i));float li=exp(-s*.52);vec3 c=vec3(.006,.006,.008)+.02*exp(-length(p)*5.);float T=t*.5;float k=floor(T);float fl=(exp(-fract(T)*9.)+.6*exp(-abs(fract(T)-.2)*40.))*step(.35,h1(vec2(k,3.)));vec2 o=vec2((h1(vec2(k,1.))-.5)*.24,-.02);
 vec3 k1=mix(vec3(.07,.075,.09),vec3(.95,.95,.98),li)*(.55+.55*smoothstep(-.12,.12,p.y));k1+=vec3(.55,.45,1.)*fl*exp(-length(p-o)*13.)*2.2;c=mix(c,k1,a);
 float x=o.x;float am=.045,fr=11.;for(int i=0;i<4;i++){x+=(ns(vec2(p.y*fr+k*7.,k+float(i)))-.5)*am;am*=.55;fr*=2.1;}float d=abs(p.x-x);c+=vec3(.72,.64,1.)*(.0011/(d+.0009)+.004/(d+.03))*fl*smoothstep(-.06,-.10,p.y)*smoothstep(-.30,-.27,p.y);return c;}`),
];
