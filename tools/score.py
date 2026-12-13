"""Render the original Underhall cycle. Uses Python 3, NumPy, SciPy, FluidSynth,
TimGM6mb (Debian timgm6mb-soundfont), ffmpeg. No soundfont is distributed.
Run python3 tools/score.py from the repository root to regenerate the loops.
"""
import ctypes as c
import os
import subprocess
from pathlib import Path
import numpy as np
from scipy import signal

rate = 32000
lib = c.CDLL("libfluidsynth.so.3")
ptr, integer = c.c_void_p, c.c_int

def bind(name, args, result=integer):
    f = getattr(lib, name)
    f.argtypes, f.restype = args, result
    return f

new_settings = bind('new_fluid_settings', [], ptr)
set_number = bind('fluid_settings_setnum', [ptr, c.c_char_p, c.c_double])
new_synth = bind('new_fluid_synth', [ptr], ptr)
load = bind('fluid_synth_sfload', [ptr, c.c_char_p, integer])
program = bind('fluid_synth_program_change', [ptr, integer, integer])
control = bind('fluid_synth_cc', [ptr, integer, integer, integer])
on = bind('fluid_synth_noteon', [ptr, integer, integer, integer])
off = bind('fluid_synth_noteoff', [ptr, integer, integer])
write = bind('fluid_synth_write_float', [ptr, integer, ptr, integer, integer, ptr, integer, integer])
# Viole, basses, strings, harp, choir, horn, flute, brass, timpani,
# percussion, low choir, upper strings, oboe, trombone, pizzicato, chimes.
instruments = [42, 43, 48, 46, 52, 60, 73, 61, 47, 0, 53, 49, 68, 57, 45, 14]
pans = [48, 62, 89, 27, 76, 50, 84, 98, 60, 64, 37, 31, 54, 73, 102, 110]
# D minor. The rising open fifth in the horn call returns in the upper
# voices before the closing suspended dominant pulls back to the first bar.
chords = [(38,45,53),(34,41,50),(36,43,52),(38,45,53),
          (31,38,46),(34,41,50),(33,40,50),(33,40,49),
          (38,45,53),(41,48,57),(36,43,52),(31,38,46),
          (34,41,50),(36,43,52),(33,40,49),(38,45,53)]
melody = [[(50,1.5),(57,.5),(62,2)],[(65,1.5),(64,.5),(62,2)],
          [(60,1),(55,2),(52,1)],[(53,3),(50,1)],
          [(55,1.5),(57,.5),(58,1),(62,1)],[(65,2),(62,1),(58,1)],
          [(57,2),(62,1),(64,1)],[(61,2.5),(0,1),(57,.5)],
          [(62,1.5),(69,.5),(74,2)],[(72,1),(69,1),(65,2)],
          [(67,1.5),(64,.5),(60,2)],[(62,2),(58,1),(55,1)],
          [(53,1),(58,1),(62,1.5),(65,.5)],[(67,2),(64,1),(60,1)],
          [(61,1),(64,1),(69,1),(61,1)],[(62,3),(0,1)]]

def compose(battle):
    rng = np.random.default_rng(514)
    events = []
    def note(t, ch, key, length, velocity):
        if not key:
            return
        start = int((t+rng.uniform(.004,.023))*rate)
        events.extend([(start, ch, key, int(velocity+rng.integers(-3,4))),
                       (start+int(length*rate), ch, key, 0)])
    for i, (bass, fifth, third) in enumerate(chords):
        t = 4*i
        rise = 8 if 7<i<15 else 0
        note(t,1,bass-12 if bass>35 else bass,3.86,70 if battle else 53)
        for j,k in enumerate((bass+12,fifth+12,third+12)):
            note(t+.047*j,2,k,3.78,54+rise if battle else 40+rise)
            note(t+.12*j,4,k-12,3.65,(61 if battle else 51)+rise)
        note(t,10,bass+12,2.86 if battle else 3.7,72 if battle else 61)
        if battle:
            # Short bowing alternates with the long, antiphonal horn line.
            for j in range(16):
                key = [bass,bass,fifth,bass+12,third,fifth,bass,fifth][j%8]
                note(t+j/4,0,key,.19,[98,61,77,69][j%4])
                if j%2==0 or i in (7,11,14):
                    note(t+j/4,11,key+12,.2,65 if j%4 else 81)
            for j in (0,1.5,2,3.5):
                note(t+j,8,bass if j!=1.5 else fifth,.43,103 if j==0 else 81)
                note(t+j,13,bass+12,.37,86 if j==0 else 69)
            for j in (0,.75,1.5,2,2.75,3,3.5):
                note(t+j,9,36 if j in (0,2) else 41,.19,91 if j in (0,2) else 75)
            if i%4==0:
                note(t,9,49,1.7,75)
            if i%4==3:
                for j in range(8):
                    note(t+3+j*.125,9,38,.087,38+6*j)
            for j in (0,2):
                note(t+j,7,third+12,.63,61+rise)
                note(t+j,7,fifth+12,.63,67+rise)
        else:
            note(t,0,bass+12,3.66,53+rise)
            for j,k in enumerate((bass+12,fifth+12,third+12,fifth+12,bass+24,third+12)):
                if i%4!=3 or j<3:
                    note(t+[0,.5,1,1.75,2.5,3][j],3,k,.72,61-j*3+rise)
            if i in (1,3,6,10,13,15):
                note(t+2.2,6,third+24,.63,40)
                note(t+3,6,fifth+24,.88,37)
            if i%4==0:
                note(t+.06,15,bass+24,2.35,36)
        start=t
        for k,dur in melody[i]:
            if k:
                note(start,5,k,dur*.94,(91 if battle else 66)+rise)
                if battle:
                    note(start,7,k+12 if k<62 else k,dur*.84,73)
                elif 4<=i<=7 or 12<=i<=14:
                    note(start,6,k+12,dur*.87,50)
            start+=dur
    return sorted(events)

def render(battle):
    settings=new_settings()
    set_number(settings,b'synth.sample-rate',rate)
    set_number(settings,b'synth.gain',.66)
    syn=new_synth(settings)
    font=os.fsencode(os.getenv('MACAR_SF2','/usr/share/sounds/sf2/TimGM6mb.sf2'))
    assert load(syn,font,1)>=0
    for i,inst in enumerate(instruments):
        if i!=9:
            program(syn,i,inst)
        control(syn,i,10,pans[i])
        control(syn,i,91,32)
        control(syn,i,93,9)
    n=rate*64
    buf=np.zeros((n+rate*6,2),dtype=np.float32)
    cursor=0
    for at,ch,k,v in compose(battle)+[(len(buf),0,0,0)]:
        if at>cursor:
            p=buf.ctypes.data+cursor*8
            write(syn,at-cursor,p,0,2,p,1,2)
            cursor=at
        if k:
            if v: on(syn,ch,k,v)
            else: off(syn,ch,k)
    bind('delete_fluid_synth',[ptr],None)(syn)
    bind('delete_fluid_settings',[ptr],None)(settings)
    # Synthesized iron strikes, low drumheads, and late reflections.
    rng=np.random.default_rng(7108)
    time=np.arange(3*rate)/rate
    for i in range(16):
        a=i*4*rate
        if battle or i%4==0:
            steel=sum(np.sin(2*np.pi*f*time)*np.exp(-time*(2+j*.85))/(1+j)
                      for j,f in enumerate([587.33,883,1513.5,2226,3622]))
            steel*=.014 if battle else .006
            buf[a:a+len(time)]+=steel[:,None]*([1,.5] if i%2 else [.5,1])
        for beat in ([0,1.5,2,3.5] if battle else [0]):
            j=a+int(beat*rate)
            thud=np.sin(2*np.pi*(48*time-2.4*np.exp(-time*33)))*np.exp(-time*6)
            buf[j:j+len(time)]+=thud[:,None]*(.102 if battle else .028)*(1 if beat==0 else .71)
    for side in range(2):
        ir=rng.normal(size=rate*3)*np.exp(-time*1.57)
        ir[:int(.064*rate)]=0
        ir=signal.sosfilt(signal.butter(2,[180,4500],fs=rate,btype='bandpass',output='sos'),ir)
        ir*=.34/np.linalg.norm(ir)
        buf[:,side]+=signal.fftconvolve(buf[:,side],ir)[:len(buf)]
    buf[:len(buf)-n]+=buf[n:]
    mix=signal.sosfilt(signal.butter(2,32,fs=rate,btype='highpass',output='sos'),buf[:n],axis=0)
    mix=.89*np.tanh(mix*(.172 if battle else .146)/np.sqrt(np.mean(mix**2)))
    name='iron-host' if battle else 'deep-oath'
    dest=Path('assets/first-person')/(name+'.mp3')
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(rate),'-ac','2','-i','-',
                    '-c:a','libmp3lame','-b:a','112k','-metadata','title='+name,str(dest)],
                   input=mix.astype('<f4').tobytes(),check=True)
    print(dest,dest.stat().st_size,'peak',abs(mix).max())

if __name__=='__main__':
    for battle in [False,True]:
        render(battle)
