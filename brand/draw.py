# SPDX-License-Identifier: GPL-3.0-only
"""Generate the visual identity from dimensioned SVG paths. Run after build.py."""
from pathlib import Path
import math, os, subprocess, struct
os.chdir(Path(__file__).resolve().parents[1])
D=Path('brand')
queue=[]
def svg(w,h,body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{body}</svg>'
def save(name,w,h,body):
    (D/(name+'.svg')).write_text(svg(w,h,body),encoding='utf8')
def image(src,dst,w,h):
    queue.append(f'brand/{src}.svg {dst}.png {w} {h}')
def g(x,y,body,k=1):
    return f'<g transform="translate({x} {y}) scale({k})">{body}</g>'
def path(d,c,attr=''):
    return f'<path d="{d}" fill="{c}" {attr}/>'
def line(d,c='#74bdff',w=1,opacity=.55,dash=''):
    return path(d,'none',f'stroke="{c}" stroke-width="{w}" opacity="{opacity}" stroke-dasharray="{dash or "none"}"')
def text(x,y,s,size,c,weight=400,space=0,face='Segoe UI'):
    return f'<text x="{x}" y="{y}" fill="{c}" font-family="{face},Arial,sans-serif" font-weight="{weight}" letter-spacing="{space}" font-size="{size}">{s}</text>'
def mark(dark=True):
    colors=('#9feaff','#2979ff','#48bdff','#ff713a') if dark else ('#53ceff','#123ca7','#1273ed','#ff5e24')
    return ''.join(path(d,c) for d,c in zip(['M5 38 80 1 106 14 31 51Z','M5 38 31 51 31 123 5 110Z','M31 51 106 14V41L57 65V110L31 123Z','M69 72 106 54V86L69 104Z'],colors))
def word(c):
    return path('M0 80V0H70L62 17H20V80Z M82 80V0H123Q155 0 155 28T123 56H102V80ZM102 17V39H122Q135 39 135 28T122 17Z M152 80L187 0H212L247 80H225L219 65H180L174 80ZM187 49H212L199.5 18Z M258 0H278V31H318V0H338V80H318V49H278V80H258Z M357 0H377V25H398Q431 25 431 52.5T398 80H357Z M377 42V63H398Q411 63 411 52.5T398 42Z',c,'fill-rule="evenodd"')
for dark,suffix in [(True,'dark'),(False,'light')]:
    save('logo-'+suffix,580,124,mark(dark)+g(147,22,word('#f4fbff' if dark else '#102749')))
    save('mark-'+suffix,112,124,mark(dark))
save('icon',256,256,'<rect x="4" y="4" width="248" height="248" rx="54" fill="#081e3b"/>'+g(37,27,mark(),1.63))
save('small',32,32,'<rect width="32" height="32" rx="6" fill="#071d37"/>'+path('M4 10 22 2 28 5 10 13Z','#b4f2ff')+path('M4 10 10 13V30L4 27Z','#3587ff')+path('M10 13 28 5V12L16 17V27L10 30Z','#5ccbff')+path('M19 19 28 15V23L19 27Z','#ff753c'))
defs='''<defs>
<radialGradient id="sky" cx="73%" cy="42%" r="67%"><stop stop-color="#10488a"/><stop offset=".58" stop-color="#0a2547"/><stop offset="1" stop-color="#06172d"/></radialGradient>
<pattern id="dots" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="#73bcff" opacity=".23"/></pattern>'''
for id,colors in dict(top=['#d0f6ff','#80d7ff','#419afa','#2373e3'],base=['#62baff','#237fee','#1353ce'],wall=['#1051c9','#186de9','#1043a6','#08286d'],side=['#093380','#041c4b'],inside=['#031a42','#0f4897','#248afa'],rim=['#a6efff','#ffffff','#5cc9ff','#e1ffff'],silver=['#5688cf','#cceaff','#f8ffff','#6198ec','#164396'],gasket=['#ff9951','#ff6223','#ff4319']).items():
    defs+=f'<linearGradient id="{id}" x2="1" y2="{0 if id in ("silver","inside","rim") else .55}">'+''.join(f'<stop offset="{i/(len(colors)-1)}" stop-color="{color}"/>' for i,color in enumerate(colors))+'</linearGradient>'
defs+='</defs>'
def paint(id):return 'url(#'+id+')'
def ell(x,y,rx,ry,c,edge='none',w=1):
    return f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="{c}" stroke="{edge}" stroke-width="{w}"/>'
def pt(x,y):
    return round(.95*(x-y),2),round(.475*(x+y),2)
def pts(p):
    return ' '.join(f'{x},{y}' for x,y in p)
def circle(x,y,r):
    return f'M{x-r},{y}a{r},{r*.5} 0 1,0 {2*r},0a{r},{r*.5} 0 1,0 {-2*r},0Z'
def shaft(x,y,r,h,wall,edge):
    return path(f'M{-r} 0a{r} {r/2} 0 0 0 {r*2} 0v{h}a{r} {r/2} 0 0 1 {-2*r} 0Z',wall,f'transform="translate({x} {y})" stroke="{edge}" stroke-width=".95"')
def bore(x,y,r,h):
    return path(f'M{-r} 0a{r} {r/2} 0 0 1 {r*2} 0q0 {h*.49} -{h*.48} {h*.54}a{r} {r/2} 0 0 0 {-r*2+h*.96} 0Q{-r} {h*.49} {-r} 0Z',paint('inside'),f'transform="translate({x} {y})"')
corners=[pt(*p) for p in [(-150,-120),(150,-120),(175,-95),(175,95),(150,120),(-150,120),(-175,95),(-175,-95)]]
holes=[pt(x,y) for x in [-139,139] for y in [-86,86]]
def plate(y,h,color,r,bolt):
    s=''
    for i in [3,2,6,5,4]:
        a,b=corners[i],corners[(i+1)%8]
        face=('#f04b14' if i>3 else '#a93116') if color=='gasket' else (paint('wall') if i>3 else paint('side'))
        if i==3:face='#ff7a37' if color=='gasket' else '#268aff'
        s+=path('M'+pts([a,b,(b[0],b[1]+h),(a[0],a[1]+h)])+'Z',face,'stroke="#8ccdff" stroke-width=".8"')
    if color=='base':
        for i in range(13):
            x=-222+10*i
            s+=line(f'M{x},{114+x*.5+8}v32','#041b51',5,1)+line(f'M{x+3},{114+x*.5+9}v32','#529cff',1,.9)
        for x in [121,193]:
            s+=ell(x,190-x*.5,9,10,'#001d4a','#559bfc',1.5)
            s+=ell(x-2,191-x*.5,5,6,'#0e438d')
    boundary='M'+pts(corners)+'Z'
    s+=path(boundary+circle(0,0,r)+''.join(circle(x,y,bolt) for x,y in holes),paint(color),'fill-rule="evenodd" stroke="#dcfaff" stroke-width="1.5"')
    if color!='gasket':
        s+=line('M'+pts([(x*.957,y*.957) for x,y in corners])+'Z','#d4f7ff',1,.9)
    for x,z,b in [(0,0,r)]+[(x,z,bolt) for x,z in holes]:
        s+=bore(x,z,b,min(b*.7,h))
        s+=ell(x,z,b,b*.5,'none','#d5faff',1.4)
        if color!='gasket':
            s+=ell(x,z,b+5,(b+5)/2,'none','#145ab5',1)
            s+=ell(x,z,b+7,(b+7)/2,'none','#c3f6ff',1)
    if color=='top':
        for j in [-1,1]:
            for i in range(3):
                x0,y0=pt(113*j+i*9*j,-29)
                s+=line(f'M{x0},{y0}l-53,26.5','#1556ac',4,.94)
                s+=line(f'M{x0},{y0+2}l-53,26.5','#c1efff',1.5,1)
    return g(0,y,s)
def bolt(x,y):
    s=shaft(0,0,9,35,paint('silver'),'#86cbff')
    for j in range(5,35,4):
        s+=line(f'M-9 {j}q9 7 18 -2','#17478c',1.5,.9)
    s+=shaft(0,-14,18,17,paint('silver'),'#bce3ff')
    s+=ell(0,-14,18,9,paint('rim'),'white',1)
    s+=path('M-9 -14 -5 -18 5 -18 9 -14 5 -10 -5 -10Z','#0a366c')
    s+=line('M-8 -13 -4 -16 4 -16 8 -13','#517bab',1)
    return g(x,y,s)
def assembly(light=False):
    guide='#256bb5' if light else '#83c9ff'
    s=''
    for y in [-107,88]:
        for i in [-1,1]:
            s+=line(f'M-390 {y-195*i}L390 {y+195*i}',guide,.85,.39)
    for x,y in holes:
        s+=line(f'M{x} {y-215}v425',guide,1,.64,'10 5 2 5')
    s+=line('M0 -304V303',guide,1,.55,'13 6 3 6')
    s+=plate(85,49,'base',82,13)
    s+=shaft(0,63,103,23,paint('silver'),'#96cdff')
    s+=ell(0,63,103,51.5,paint('rim'),'#ffffff',1)+ell(0,63,84,42,paint('inside'),'#f7ffff',1)
    s+=ell(0,69,72,35,'#081f4b','#3382ec',1.8)
    s+=plate(-6,7,'gasket',98,14)
    s+=plate(-99,23,'top',91,17)
    for x,y in holes:
        s+=line(f'M{x} {y-161}v61',guide,1.3,1,'5 4')
        s+=bolt(x,y-167)
    s+=line('M-260 -81l-41 20v199l42 -21 M-307 -57l12 -7 M-307 142l12 -7',guide,1,.92)
    s+=line('M-301 -61v198',guide,1,.95)
    s+=g(-312,51,'<g transform="rotate(-90)">'+text(0,0,'48',14,guide,500,1,'Consolas')+'</g>')
    s+=line('M60 -129l88 -95h108',guide,1.3,1)
    s+=ell(60,-129,4,4,'#ff6327','white',1.5)
    s+=text(168,-234,'Ø 32',18,guide,500,1,'Consolas')
    return s
save('assembly',720,620,(defs+g(360,337,assembly(True),.99)).replace('id="','id="gran456-').replace('url(#','url(#gran456-'))
def hero(splash=False):
    s=defs+'<rect width="1280" height="640" fill="url(#sky)"/><rect x="492" width="788" height="640" fill="url(#dots)"/>'
    s+=g(934,335,assembly(),.91)
    s+=g(74,77,mark(),.89)
    s+=g(80,244,word('#f6fbff'),1.08)
    s+=text(79,403,'Оформление чертежей',34,'#c7e4ff',400,.1)
    s+=text(79,448,'и 3D-иллюстраций',34,'#c7e4ff',400,.1)
    s+=line('M80 553h36','#ff713a',4,1)
    s+=text(136,560,'ЗАГРУЗКА' if splash else 'WINDOWS  x64',18,'#8bd9ff',600,2)
    s+=text(329,560,'0.1.2' if splash else 'GPL 3.0',18,'#9bbbdc',500,2)
    return s
def lockup():
    return mark()+g(147,22,word('#f6fbff'))
def blueprint(width,height):
    s=defs+f'<rect width="{width}" height="{height}" fill="url(#sky)"/><rect width="{width}" height="{height}" fill="url(#dots)" opacity=".62"/>'
    for x in range(-height,width+height,220):
        s+=line(f'M{x} 0l{2*height} {height}M{x} 0l{-2*height} {height}', '#6bbbfb',1,.065)
    return s
def poster():
    s=blueprint(680,1080)+g(68,78,lockup(),.53)
    s+=line('M68 204H610','#7dc0ff',1,.38)
    s+=text(68,272,'УЗЕЛ   /   01',20,'#9bdeff',600,3)
    s+=line('M556 264h54','#ff7544',6,1)
    s+=g(362,590,assembly(),1.039)
    s+=text(68,992,'WINDOWS  x64',22,'#bbd5ec',500,2)
    s+=text(486,992,'0.1.2',24,'#81daff',600,2,'Consolas')
    return s
def cover():
    import re
    s=blueprint(1280,640)
    s+='<defs><linearGradient id="veil"><stop stop-color="#051831"/><stop offset="1" stop-color="#051831" stop-opacity="0"/></linearGradient><clipPath id="cut"><path d="M985 0H1280V640H830Z"/></clipPath></defs>'
    s+='<rect width="780" height="640" fill="url(#veil)"/>'
    s+=g(64,58,lockup(),.44)
    s+=line('M350 60v50','#80cfff',1,.5)
    s+=text(379,94,'v0.1.2',25,'#9bdcff',600,1,'Consolas')
    s+=text(64,232,'Одна сборка.',68,'white',700,-2.5)
    s+=text(64,312,'Альбом узлов.',68,'#86e3ff',700,-2.5)
    s+=line('M68 370H510','#91ceff',1,.46)
    for i,caption in enumerate(['ИИ-помощник и MCP','Слои и динамические блоки','Чертежи в PDF, SVG и DXF']):
        y=416+i*44
        s+=text(68,y,'0'+str(i+1),17,'#7ae3df',600,1,'Consolas')
        s+=text(112,y,caption,25,'#deefff',500)
    s+=line('M68 579h32','#ff713a',5,1)
    s+=text(119,585,'WINDOWS  x64     /     RU + EN     /     GPL 3.0',16,'#a4d8ff',600,1.3)
    s+=ell(910,321,293,293,'none','#357bbc',1)
    s+=ell(910,321,271,271,'none','#417db1',1)
    s+=line('M586 321h650M910 5v630','#b5deff',1,.38,'15 5 2 5')
    model=g(916,337,assembly(),.95)
    wire=re.sub('fill="(?!none)[^"]+"','fill="#0b2a52"',model)
    wire=re.sub('stroke="[^"]+"','stroke="#93dfff"',wire)
    s+=wire+'<g clip-path="url(#cut)">'+model+'</g>'
    s+=line('M967 74L850 557','#e8faff',2,.95)
    s+=ell(908.5,315.5,14,14,'#fe6a30','#fff',2)
    s+=line('M902 315h13M906 311l-4 4 4 4M911 311l4 4-4 4','white',1.8,1)
    return s
save('setup',680,1080,poster())
image('setup','brand/setup',680,1080)
save('banner',1280,640,cover())
save('splash',1280,640,hero(True))
for n in [16,20,24,32,40,48,64,96,128,256]:
    image('small' if n<=32 else 'icon',f'build/icon-{n}',n,n)
for name,w,h in [('banner',1280,640),('splash',1280,640),('icon',1024,1024),('logo-dark',1160,248),('logo-light',1160,248)]:
    image(name,'brand/'+name,w,h)
image('splash','build/preview',720,360)
Path('build/images.txt').write_text('\n'.join(queue),'utf8')
cs=Path(os.environ['WINDIR'])/'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
subprocess.run([cs,'/nologo','/out:build\\Render.exe','/r:build\\Microsoft.Web.WebView2.Core.dll','/r:build\\Microsoft.Web.WebView2.WinForms.dll','brand\\Render.cs'],check=True)
subprocess.run([Path('build/Render.exe')],timeout=45,creationflags=subprocess.CREATE_NO_WINDOW,check=True)
sizes=[16,20,24,32,40,48,64,96,128,256]
header=struct.pack('<HHH',0,1,len(sizes))
data=b''
for n in sizes:
    b=Path(f'build/icon-{n}.png').read_bytes()
    header+=struct.pack('<BBBBHHII',n%256,n%256,0,0,1,32,len(b),6+16*len(sizes)+len(data))
    data+=b
Path('src/app.ico').write_bytes(header+data)
