"""Reproducible synthetic diagrams and non-musical signals. Pillow + ffmpeg.
Original assets, distributed under repository license. No third-party photos,
voices, logos, municipal coats of arms, data or recordings.
"""
import json, math, random, wave, struct, subprocess, tempfile
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
root=Path(__file__).resolve().parents[2]
s=json.loads((root/'data/scenario.verwaltung.json').read_text())
out=root/'media/verwaltung';out.mkdir(exist_ok=True)
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def F(size,b=False):return ImageFont.truetype(bold if b else font,size)
# Distinct motifs for the precise situation, in a consistent pictographic style.
labels=['FEUCHTEMELDUNG','WASSERWARNUNG','ZUGANG GESPERRT','40 SICHERE ZUGÄNGE','1.240 PRÜFDATENSÄTZE','IT-VERBUND','BÜRGERDIENST','1.200 + 40','DATENSCHUTZVERDACHT','FRISTFÄLLE','BANKRÜCKMELDUNG','BÜRGERTELEFON','POSTEINGANG','80 ODER 35 PLÄTZE','HAUPTAUSSCHUSS','DIENSTPLAN','PRESSEANFRAGE','GETRENNTE ZUSTÄNDIGKEIT','ERSATZBETRIEB','AKTENPRÜFUNG','PRIORISIERUNG','WOCHENENDDIENST','ERSATZAMT','RÜCKSTÄNDE','SANIERUNG','LAGEBERICHT','NOTBETRIEB']
def image(name,label,idx):
 im=Image.new('RGB',(1280,720),'#102938');d=ImageDraw.Draw(im)
 d.rectangle((0,0,1280,100),fill='#0a1c29')
 d.text((52,30),'DÜNNWERDER   /   ÜBUNGSLAGE',font=F(29,True),fill='#9ed8d2')
 d.text((52,590),label,font=F(44,True),fill='#ffffff')
 d.text((54,655),'Schematische Darstellung · keine reale Einrichtung',font=F(22),fill='#b5ccd2')
 teal='#56bdaf';gold='#f3bc75';paper='#d9e7e8';dark='#183b4b'
 def rect(x,y,w,h,fill=dark,outline=teal):d.rounded_rectangle((x,y,x+w,y+h),radius=15,fill=fill,outline=outline,width=4)
 def building(x,y,w=270,h=250):
  rect(x,y,w,h);d.polygon([(x-12,y),(x+w//2,y-50),(x+w+12,y)],fill=teal)
  for a in range(3):
   for b in range(2):rect(x+25+a*(w-35)//3,y+30+b*72,45,43,paper,paper)
  d.rectangle((x+w//2-25,y+h-62,x+w//2+25,y+h),fill=paper)
 def sheet(x,y,w=220,h=260):
  rect(x,y,w,h,paper,paper)
  for i in range(4):d.line((x+30,y+50+i*44,x+w-30,y+50+i*44),fill=dark,width=7)
 def person(x,y,c=paper):
  d.ellipse((x-30,y-30,x+30,y+30),fill=c);d.rounded_rectangle((x-44,y+45,x+44,y+145),radius=25,fill=c)
 def arrow(x,y,x2,y2):
  d.line((x,y,x2,y2),fill=gold,width=8);d.polygon([(x2,y2),(x2-23,y2-15),(x2-23,y2+15)],fill=gold)
 if idx in [0,1,2,24,30]:
  building(120,260); 
  for x,y in [(505,210),(565,300),(625,235),(685,340)]:
   d.polygon([(x,y),(x-22,y+45),(x+22,y+45)],fill=teal);d.ellipse((x-22,y+25,x+22,y+70),fill=teal)
  if idx in [2,24]:d.rectangle((95,360,420,407),fill=gold);d.text((110,368),'GESPERRT',font=F(30,True),fill=dark)
  rect(790,225,330,225);d.line((825,395,1085,260),fill=gold,width=15)
 elif idx in [3,5,13,18,26,27]:
  building(85,250,240,230);arrow(350,365,520,365)
  for i in range(6):
   x=565+i%3*195;y=200+i//3*160;rect(x,y,145,95);d.rectangle((x+20,y+18,x+125,y+70),fill=paper);d.line((x+72,y+94,x+72,y+113),fill=teal,width=6)
 elif idx in [4,7,10,12,19,23,25,31]:
  sheet(140,200);sheet(450,235,190,235);arrow(665,355,815,355);rect(855,240,250,220);d.line((900,350,970,410,1060,295),fill=gold,width=15)
 elif idx in [8,17,20,28]:
  sheet(135,210);rect(480,240,270,240);d.ellipse((550,175,680,320),outline=teal,width=14);d.rectangle((530,275,700,400),fill=gold);d.ellipse((598,310,632,345),fill=dark);arrow(780,350,1000,350)
 elif idx in [6,9,11,15,16,21,22,29]:
  for i in range(4):person(130+i*145,245,teal if i==0 else paper)
  rect(760,195,350,275);d.rectangle((805,235,1065,365),fill=paper);d.ellipse((900,397,965,440),fill=gold)
 else:
  building(120,255);sheet(500,210);person(900,245,teal)
 im.save(out/name,optimize=True)
for i,k in enumerate(s['lagekarten']):image(k['id'].lower()+'.png',labels[i],i)
for i,k in enumerate(s['bonuskarten'][4:],28):image(k['id'].lower()+'.png',k['titel'].upper(),i)
image('idle.png','DIENSTBETRIEB · MONTAG',27)
def sound(name,seconds,func):
 rate=44100
 with tempfile.TemporaryDirectory() as td:
  p=Path(td)/'source.wav'
  with wave.open(str(p),'wb') as w:
   w.setparams((1,2,rate,0,'NONE','not compressed'))
   w.writeframes(b''.join(struct.pack('<h',int(max(-1,min(1,func(i/rate)))*32767)) for i in range(rate*seconds)))
  subprocess.run(['ffmpeg','-loglevel','error','-y','-i',str(p),'-codec:a','libmp3lame','-q:a','5',str(out/name)],check=True)
rng=random.Random(921)
sound('ambience.mp3',12,lambda t: (0.008*math.sin(2*math.pi*53*t)+0.006*rng.uniform(-1,1))*min(1,t*3,(12-t)*3))
sound('telefon.mp3',3,lambda t: 0.13*(math.sin(2*math.pi*440*t)+math.sin(2*math.pi*480*t))*max(0,min(1,(t%1.3)*20,(0.65-t%1.3)*20)) if t<2.6 else 0)
