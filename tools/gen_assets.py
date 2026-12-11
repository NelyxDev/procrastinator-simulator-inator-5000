import zlib,struct,wave,math,random
def png(path,pix,w,h):
    raw=b''.join(b'\x00'+b''.join(bytes(p) for p in pix[y]) for y in range(h))
    def ch(t,d):
        c=struct.pack('>I',len(d))+t+d
        return c+struct.pack('>I',zlib.crc32(t+d)&0xffffffff)
    open(path,'wb').write(b'\x89PNG\r\n\x1a\n'+ch(b'IHDR',struct.pack('>IIBBBBB',w,h,8,2,0,0,0))+ch(b'IDAT',zlib.compress(raw,9))+ch(b'IEND',b''))
pal={'.':(26,16,48),'y':(255,214,10),'o':(230,140,0),'k':(20,10,30),'r':(255,60,80),'w':(255,255,255),'p':(255,105,180)}
art=["................",
"......kkkk......",
".....kyyyyk.....",
"....kyyyyyyk....",
"...kyywyywyyk...",
"...kyykyykyyk...",
"...kyyyyyyyyk...",
"...kyyykkyyyk...",
"..kyyyyyyyyyyk..",
"..kyyyyyyyyyyk..",
".kyyyyyyyyyyyyk.",
".kooooooooooook.",
"..kkkkkkkkkkkk..",
".....kkrrkk.....",
"......krrk......",
"................"]
art[4]="...kyyrwyrwyyk..".replace('r','k')[:16]
def render(size,pad=0):
    inner=size-2*pad;px=inner//16
    off=pad+(inner-px*16)//2
    pix=[[pal['p'] if False else (26,16,48)]*size for _ in range(size)]
    for y in range(16):
        for x in range(16):
            c=pal[art[y][x]]
            for dy in range(px):
                for dx in range(px):
                    pix[off+y*px+dy][off+x*px+dx]=c
    return pix
png('icons/icon-192.png',render(192),192,192)
png('icons/icon-512.png',render(512),512,512)
png('icons/icon-maskable-512.png',render(512,100),512,512)
sr=22050
def wav(path,notes,vol=0.5):
    fr=[]
    for f,d,shape in notes:
        n=int(sr*d)
        for i in range(n):
            t=i/sr;env=min(1,i/200)*(1-i/n)**1.5
            ph=2*math.pi*f*t
            s=math.sin(ph) if shape=='s' else (1 if math.sin(ph)>0 else -1)*0.5
            fr.append(int(32767*vol*env*s))
    w=wave.open(path,'wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes(struct.pack('<%dh'%len(fr),*fr));w.close()
wav('sounds/notify.wav',[(880,.10,'q'),(1175,.10,'q'),(1760,.22,'q')])
wav('sounds/click.wav',[(660,.05,'q')],.35)
wav('sounds/dismiss.wav',[(660,.08,'q'),(330,.16,'q')],.4)
