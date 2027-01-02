import random, math
random.seed(7)
W,H=1440,900
o=[]
o.append(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMax slice">')
o.append('''<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
 <stop offset="0" stop-color="#0F2433"/><stop offset=".42" stop-color="#2E4A5A"/><stop offset=".68" stop-color="#C9764E"/><stop offset=".82" stop-color="#FFB35C"/><stop offset="1" stop-color="#FFD58A"/></linearGradient>
<radialGradient id="sun" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFF1B8"/><stop offset=".35" stop-color="#FFD36A" stop-opacity=".9"/><stop offset="1" stop-color="#FFB35C" stop-opacity="0"/></radialGradient>
<radialGradient id="fire" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFD27A" stop-opacity=".9"/><stop offset=".4" stop-color="#FF7A1A" stop-opacity=".45"/><stop offset="1" stop-color="#FF7A1A" stop-opacity="0"/></radialGradient>
<linearGradient id="ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1A3424"/><stop offset="1" stop-color="#1F3D2B"/></linearGradient>
</defs>''')
o.append(f'<rect width="{W}" height="{H}" fill="url(#sky)"/>')
for i in range(110):
    x=random.uniform(0,W); y=random.uniform(0,H*.42)**1.0
    r=random.choice([.8,1,1.2,1.6,2.2]); a=random.uniform(.35,.95)*(1-y/(H*.5))
    o.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{r}" fill="#FFF6DA" opacity="{a:.2f}"/>')
o.append(f'<circle cx="{W/2}" cy="560" r="230" fill="url(#sun)"/><circle cx="{W/2}" cy="560" r="62" fill="#FFE29A"/>')
def ridge(base,amp,step,col,seed,jag=0):
    random.seed(seed); pts=[(0,H)]; x=-20
    while x<=W+40:
        y=base-amp*(.5+.5*math.sin(x/230+seed))-random.uniform(0,amp*.35)
        pts.append((x,y)); x+=step*random.uniform(.6,1.4)
    pts.append((W,H))
    d='M'+' L'.join(f'{a:.0f} {b:.0f}' for a,b in pts)+' Z'
    o.append(f'<path d="{d}" fill="{col}"/>')
    return pts
ridge(560,170,150,'#B86A55',1)
ridge(610,120,120,'#7E4C4B',3)
ridge(650,70,90,'#3B4A3A',5)
def pines(y0,y1,n,hmin,hmax,col,seed,edge=False):
    random.seed(seed)
    for i in range(n):
        x=random.uniform(-20,W+20)
        if edge and 300<x<1180: x=x*.2 if x<W/2 else W-(W-x)*.2
        h=random.uniform(hmin,hmax); y=random.uniform(y0,y1); w=h*.36
        d=f'M{x:.0f} {y-h:.0f} L{x+w*.35:.0f} {y-h*.62:.0f} L{x+w*.2:.0f} {y-h*.62:.0f} L{x+w*.5:.0f} {y-h*.3:.0f} L{x+w*.3:.0f} {y-h*.3:.0f} L{x+w*.6:.0f} {y:.0f} L{x-w*.6:.0f} {y:.0f} L{x-w*.3:.0f} {y-h*.3:.0f} L{x-w*.5:.0f} {y-h*.3:.0f} L{x-w*.2:.0f} {y-h*.62:.0f} L{x-w*.35:.0f} {y-h*.62:.0f} Z'
        o.append(f'<path d="{d}" fill="{col}"/>')
pines(640,700,70,60,120,'#2C4A36',11)
o.append(f'<rect x="0" y="690" width="{W}" height="{H-690}" fill="url(#ground)"/>')
pines(700,760,40,120,220,'#183021',12,True)
# 캠프 (가운데)
cx=W/2
o.append(f'<ellipse cx="{cx+10}" cy="790" rx="330" ry="40" fill="#132A1D"/>')
o.append(f'<circle cx="{cx+5}" cy="760" r="170" fill="url(#fire)"/>')
# 텐트
tx=cx-175
o.append(f'<path d="M{tx} 640 L{tx+120} 790 L{tx-120} 790 Z" fill="#FF7A1A"/>')
o.append(f'<path d="M{tx} 640 L{tx+120} 790 L{tx+40} 790 Z" fill="#C85A12"/>')
o.append(f'<path d="M{tx} 668 L{tx+34} 790 L{tx-34} 790 Z" fill="#FFD27A"/>')
o.append(f'<path d="M{tx} 640 L{tx} 625" stroke="#3A2A1A" stroke-width="5"/>')
# 모닥불
fx=cx+5
o.append(f'<path d="M{fx-26} 790 L{fx+26} 778 M{fx-26} 778 L{fx+26} 790" stroke="#5A3A22" stroke-width="9" stroke-linecap="round"/>')
o.append(f'<path d="M{fx} 732 Q{fx+22} 760 {fx+12} 780 Q{fx} 788 {fx-12} 780 Q{fx-22} 758 {fx} 732 Z" fill="#FF7A1A"/>')
o.append(f'<path d="M{fx} 752 Q{fx+10} 768 {fx+6} 780 Q{fx} 784 {fx-6} 780 Q{fx-10} 768 {fx} 752 Z" fill="#FFE08A"/>')
# SUV (오른쪽, 트렁크 열림, 블록)
sx=cx+80; by=792
car=f'M{sx} {by-26} Q{sx} {by-58} {sx+20} {by-60} L{sx+70} {by-62} L{sx+100} {by-108} Q{sx+104} {by-114} {sx+112} {by-114} L{sx+290} {by-114} L{sx+300} {by-60} L{sx+300} {by-26} Q{sx+300} {by-14} {sx+288} {by-14} L{sx+12} {by-14} Q{sx} {by-14} {sx} {by-26} Z'
o.append(f'<path d="{car}" fill="#0E1E15"/>')
o.append(f'<path d="M{sx+96} {by-64} L{sx+116} {by-104} L{sx+170} {by-104} L{sx+170} {by-64} Z" fill="#FFB35C" opacity=".55"/>')
cols=['#E8B64C','#2F6FB0','#FF7A1A','#2E7D5B','#E85D5D','#F3EAD7']
random.seed(3); c=16
for row in range(3):
    for col in range(7):
        if row==2 and col>4: continue
        o.append(f'<rect x="{sx+180+col*c}" y="{by-62-row*c-c}" width="{c-2}" height="{c-2}" rx="2" fill="{random.choice(cols)}"/>')
o.append(f'<rect x="{sx+120}" y="{by-128}" width="130" height="14" rx="7" fill="#FF7A1A"/>')
o.append(f'<path d="M{sx+296} {by-114} L{sx+380} {by-150}" stroke="#0E1E15" stroke-width="12" stroke-linecap="round"/>')
for wx in (sx+64,sx+240):
    o.append(f'<circle cx="{wx}" cy="{by-12}" r="26" fill="#0B1710"/><circle cx="{wx}" cy="{by-12}" r="11" fill="#3B4A3A"/>')
# 전구 줄
o.append(f'<path d="M{tx} 628 Q{cx-40} 700 {sx+110} 690" stroke="#0E1E15" stroke-width="2" fill="none"/>')
for i in range(9):
    t=i/8; x=(1-t)**2*tx+2*(1-t)*t*(cx-40)+t*t*(sx+110); y=(1-t)**2*628+2*(1-t)*t*700+t*t*690
    o.append(f'<circle cx="{x:.0f}" cy="{y+6:.0f}" r="5" fill="#FFE08A"/><circle cx="{x:.0f}" cy="{y+6:.0f}" r="12" fill="#FFE08A" opacity=".25"/>')
pines(820,900,16,200,320,'#10241A',21,True)
o.append(f'<rect x="0" y="840" width="{W}" height="60" fill="#1F3D2B"/>')
o.append('</svg>')
import os; open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'hero.svg'),'w').write('\n'.join(o))
