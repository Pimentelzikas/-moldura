# Desenha os pacotes de cursores originais (src/cursores/<pacote>/<papel>.cur)
import cairocffi as c, struct, math, os
PACKS={'carvao':('#17181c','#ffffff'),'papel':('#ffffff','#17181c'),'vinho':('#a3262e','#ffffff')}
rgb=lambda h:[int(h[i:i+2],16)/255 for i in (1,3,5)]
def poly(x,pts):
    x.move_to(*pts[0]); [x.line_to(*p) for p in pts[1:]]; x.close_path()
def arrow(x): poly(x,[(3,2),(3,24),(8.6,19),(12.2,27.2),(16,25.5),(12.5,17.6),(20,17)])
def two(x,a):
    x.save();x.translate(16,16);x.rotate(a);poly(x,[(-13,0),(-6.5,-6.5),(-6.5,-2),(6.5,-2),(6.5,-6.5),(13,0),(6.5,6.5),(6.5,2),(-6.5,2),(-6.5,6.5)]);x.restore()
def hand(x):
    def r(a,b,w,h,q):
        x.new_sub_path();x.arc(a+w-q,b+q,q,-math.pi/2,0);x.arc(a+w-q,b+h-q,q,0,math.pi/2);x.arc(a+q,b+h-q,q,math.pi/2,math.pi);x.arc(a+q,b+q,q,math.pi,1.5*math.pi);x.close_path()
    r(10,2,4.6,18,2.3);r(14.2,10,4.4,10,2.2);r(18.2,11,4.4,10,2.2);r(22,12.5,4.2,9,2.1);r(10,16,16.2,13,5);poly(x,[(11,24),(4.6,17.5),(7,15.2),(12,18.5)])
def ibeam(x): poly(x,[(11,4),(21,4),(21,6.6),(17.3,6.6),(17.3,25.4),(21,25.4),(21,28),(11,28),(11,25.4),(14.7,25.4),(14.7,6.6),(11,6.6)])
def cross(x): poly(x,[(14.8,4),(17.2,4),(17.2,14.8),(28,14.8),(28,17.2),(17.2,17.2),(17.2,28),(14.8,28),(14.8,17.2),(4,17.2),(4,14.8),(14.8,14.8)])
def up(x): poly(x,[(16,3),(24,12),(18.4,12),(18.4,28),(13.6,28),(13.6,12),(8,12)])
def move(x):
    p=[]
    for k in range(4):
        a=k*math.pi/2
        for u,v in [(2,-2),(2,-7),(6,-7),(0,-13.5),(-6,-7),(-2,-7)][::-1]: p.append((16+u*math.cos(a)-v*math.sin(a),16+u*math.sin(a)+v*math.cos(a)))
    poly(x,p)
def ring(x,cx,cy,r,f,o):
    for w,col in((r*.75,o),(r*.42,f)):
        x.new_path();x.set_line_width(w);x.set_source_rgb(*col);x.arc(cx,cy,r,-math.pi/2,math.pi if w<r*.6 else 1.5*math.pi);x.stroke()
def no(x,f,o):
    for w,col in((6,o),(3.2,f)):
        x.set_line_width(w);x.set_source_rgb(*col);x.new_path();x.arc(16,16,10,0,7);x.stroke();x.move_to(9,9);x.line_to(23,23);x.stroke()
ROLES={'Arrow':(arrow,3,2),'Hand':(hand,12,2),'IBeam':(ibeam,16,16),'Crosshair':(cross,16,16),'UpArrow':(up,16,3),'SizeAll':(move,16,16),'SizeWE':(lambda x:two(x,0),16,16),'SizeNS':(lambda x:two(x,math.pi/2),16,16),'SizeNWSE':(lambda x:two(x,math.pi/4),16,16),'SizeNESW':(lambda x:two(x,-math.pi/4),16,16),'Wait':(None,16,16),'AppStarting':(arrow,3,2),'Help':(arrow,3,2),'No':(None,16,16)}
def render(role,s,f,o):
    im=c.ImageSurface(c.FORMAT_ARGB32,s,s);x=c.Context(im);x.scale(s/32,s/32);x.set_line_join(c.LINE_JOIN_ROUND);x.set_line_cap(c.LINE_CAP_ROUND)
    fn=ROLES[role][0]
    if fn:
        fn(x);x.set_source_rgb(*o);x.set_line_width(2.6);x.stroke_preserve();x.set_source_rgb(*f);x.fill()
    if role=='Wait': ring(x,16,16,9,f,o)
    if role=='No': no(x,f,o)
    if role=='AppStarting': ring(x,24.5,8,4.5,f,o)
    if role=='Help':
        x.select_font_face('sans-serif',c.FONT_SLANT_NORMAL,c.FONT_WEIGHT_BOLD);x.set_font_size(15);x.move_to(19,15);x.text_path('?');x.set_source_rgb(*o);x.set_line_width(2.6);x.stroke_preserve();x.set_source_rgb(*f);x.fill()
    return im
def bmp(im,s):
    d=bytes(im.get_data());px=b''
    for y in range(s-1,-1,-1):
        for i in range(y*s*4,(y+1)*s*4,4):
            b,g,r,a=d[i:i+4]; px+=bytes([min(255,v*255//a) if a else 0 for v in(b,g,r)]+[a])
    return struct.pack('<IiiHHIIiiII',40,s,s*2,1,32,0,0,0,0,0,0)+px+b'\0'*(((s+31)//32*4)*s)
for name,(f,o) in PACKS.items():
    d=f'src/cursores/{name}';os.makedirs(d,exist_ok=True)
    for role,(_,hx,hy) in ROLES.items():
        im=[(s,bmp(render(role,s,rgb(f),rgb(o)),s)) for s in(32,48,64)];off=6+16*len(im);h=struct.pack('<HHH',0,2,len(im));b=b''
        for s,q in im: h+=struct.pack('<BBBBHHII',s,s,0,0,hx*s//32,hy*s//32,len(q),off+len(b));b+=q
        open(f'{d}/{role}.cur','wb').write(h+b)
    S=c.ImageSurface(c.FORMAT_ARGB32,640,160);x=c.Context(S)
    for i,role in enumerate(['Arrow','Hand','IBeam','SizeAll','Wait']): x.set_source_surface(render(role,96,rgb(f),rgb(o)),16+i*128,32);x.paint()
    S.write_to_png(f'{d}/previa.png')
