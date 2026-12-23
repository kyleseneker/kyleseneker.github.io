"""Offline room radio production. See README.md for the instrument bank and setup."""
from functools import lru_cache
from hashlib import sha256
from pathlib import Path
import struct
import subprocess
import sys

import imageio_ffmpeg
import numpy as np
import pyloudnorm
from scipy.signal import butter, oaconvolve, sosfilt

RATE = 32000
BANK = Path('GeneralUser-GS.sf2').read_bytes()
if sha256(BANK).hexdigest() != '9575028c7a1f589f5770fccc8cff2734566af40cd26ed836944e9a5152688cfe':
    sys.exit('The instruments require GeneralUser GS 2.0.3 (see README).')
pos = BANK.rindex(b'shdr') + 8
HEADERS = list(struct.iter_unpack('<20sIIIIIBbHH', BANK[pos:pos+struct.unpack_from('<I', BANK, pos-4)[0]]))
PCM = np.frombuffer(BANK, '<i2', offset=BANK.index(b'smpl') + 8)
TAU = 2 * np.pi

# Sample zones, attack, release, decay per second and low-pass frequency.
VOICES = {
    'piano': (range(276,293), .002, .46, .33, 5400),
    'felt': (range(276,293), .012, .94, .27, 1680),
    'upright': ([12,14,15], .004, .11, 1.8, 1800),
    'bass': (range(228,232), .004, .09, .85, 1500),
    'sax': (range(18,31), .032, .099, .25, 3400),
    'reeds': (range(128,134), .043, .15, .23, 4600),
    'flute': (range(232,244), .064, .17, .13, 6000),
    'cello': (range(101,115), .19, .31, .17, 2900),
    'strings': (range(638,659), .45, .62, .09, 4300),
    'pizz': (range(489,493), .004, .21, 2.5, 4800),
    'harp': (range(426,431), .003, .65, .78, 6300),
    'bells': (range(96,101), .004, .68, 1.2, 6800),
    'vibes': (range(757,763), .004, .36, 1.15, 4900),
    'wood': ([382], .002, .19, 4.6, 6000),
    'nylon': (range(397,409), .006, .47, .77, 3950),
    'steel': (range(627,637), .002, .35, 1.25, 6600),
    'jazz': (range(345,360), .005, .23, 1.41, 3500),
    'rhodes': ([506,509,512,515,519,522,530,533], .006, .31, .73, 3200),
    'clean': (range(143,152), .005, .36, 1, 3650),
    'amp': (range(450,471), .006, .16, .38, 3200),
    'mute': (range(385,389), .003, .14, 2.1, 2400),
    'organ': (None, .035, .17, .09, 2100),
    'sub': (None, .009, .11, .56, 840),
    'pad': (None, .46, .85, .18, 2350),
    'neon': (None, .092, .46, .27, 3900),
    'tape': (None, .022, .21, .36, 2100),
    'glass': (None, .008, .78, 1.19, 7200),
}
DRUMS = dict(kick=607, snare=612, rim=537, hat=339, open=341, pedal=342,
             soft=344, brush=77, tap=362, ride=536, bell=535, crash=170,
             clap=317, deep=700, snap=701, tick=697, boom=702, shaker=547,
             tamb=708, stick=637, tom=621, floor=623, cabasa=88, room=539)


def filter_sound(y, hz, kind='low'):
    return sosfilt(butter(2, hz, kind, fs=RATE, output='sos'), y, axis=0).astype('f')


@lru_cache(None)
def sample(i):
    _, a, b, *_ = HEADERS[i]
    return PCM[a:b].astype('f') / 32768


def instrument(voice, pitch, t, bend):
    path = VOICES[voice][0]
    # The bend parameter is the number of semitones below pitch at the attack.
    slide = -bend * np.exp(-t * 21)
    if voice in ('sax','amp','flute','tape','neon','reeds'):
        slide += .105 * np.sin(TAU * t * 5.4) * np.clip((t - .14) * 4, 0, 1)
    speed = np.cumsum(2 ** (slide / 12)) / RATE
    if path:
        i = min(path, key=lambda idx: abs(HEADERS[idx][6] - pitch))
        _, start, _, a, b, rate, key, fine, *_ = HEADERS[i]
        x = speed * rate * 2 ** ((pitch - key + fine / 100) / 12)
        if b > a:
            loop = x >= b-start
            x[loop] = a-start + (x[loop] - (a-start)) % (b-a)
        wave = sample(i)
        return np.interp(x, np.arange(len(wave)), wave, right=0)
    f = TAU * 440 * 2 ** ((pitch - 69) / 12) * speed
    sin = np.sin
    if voice == 'sub':
        return np.tanh(1.45 * sin(f) + .29 * sin(2*f))
    if voice == 'organ':
        return (sin(f) + .55*sin(2*f) + .36*sin(3*f) + .23*sin(6*f)) * (1 + .14*sin(t*35))
    if voice == 'glass':
        return sin(f) + (.55*sin(2.71*f) + .21*sin(5.4*f)) * np.exp(-t*4)
    if voice == 'tape':
        return sin(f + .6*sin(2*f)*np.exp(-t*1.4)) + .33*sin(.5*f)
    return sum((sin(f*h*.996) + sin(f*h*1.004) + sin(f*h)) / h**1.45
               for h in range(1, 8 if voice == 'neon' else 4))


def normalize(y):
    # Match the strongest 40ms of a note, preserving its attack and decay.
    levels = np.add.reduceat(y*y, np.arange(0,len(y),RATE//25))
    return y / max(.0001, np.sqrt(levels.max() * 25 / RATE))


class Song:
    def __init__(self, name, bpm, bars, meter=4, room=1.6, wet=.22, swing=0, rubato=0):
        self.name, self.meter = name, meter
        self.beat = 60 / bpm
        self.bars = bars
        self.room, self.wet, self.swing = room, wet, swing
        self.rng = np.random.default_rng(bpm)
        self.times = np.arange(bars*meter+1) * self.beat
        self.times += rubato * (np.sin(self.times*1.3) + 1.8*np.sin(self.times*.59))
        self.out = np.zeros((int((self.times[-1]+2)*RATE), 2), 'f')

    def time(self, at):
        half = at % 1
        at += self.swing * min(half, 1-half)
        if at >= len(self.times)-1:
            return self.times[-1] + self.beat * (at - len(self.times)+1)
        return np.interp(at, np.arange(len(self.times)), self.times)

    def place(self, y, at, volume, pan, echo=0):
        offset = int((.05 + at) * RATE)
        assert 0 <= offset < len(self.out), (self.name, at)
        stereo = np.asarray(y, 'f')[:,None] * np.sqrt([1-pan,1+pan]) * volume
        for n in range(4 if echo else 1):
            if offset >= len(self.out):
                break
            dest = self.out[offset:offset+len(y)]
            dest += stereo[:len(dest)]
            offset += int(self.beat * .75 * RATE)
            stereo = stereo[:,::-1] * echo

    def note(self, voice, key, at, length, level, pan=0, bend=0, echo=0):
        _, attack, release, decay, freq = VOICES[voice]
        start = self.time(at)
        duration = self.time(at+length)-start
        t = np.arange(int(RATE*(duration+release))) / RATE
        y = instrument(voice, key + self.rng.uniform(-.025,.025), t, bend)
        y = filter_sound(y, freq * self.rng.uniform(.9,1.1))
        fade = np.clip((duration+release-t)/release,0,1)**2
        y *= np.minimum(1,t/min(attack,duration*.48)) * np.exp(-t*decay) * fade
        self.place(normalize(y), start+self.rng.normal(0,.007), level*self.rng.uniform(.91,1.07), pan, echo)

    def chord(self, voice, keys, at, length, level, pan=0, roll=.018, echo=0):
        for i, k in enumerate(keys):
            self.note(voice, k, at+i*roll, length, level, pan+.07*(i-(len(keys)-1)/2), echo=echo)

    def line(self, voice, start, text, level, pan=0, step=.5, gate=.86, shift=0, echo=0):
        """Pitches in MIDI numbers. Dot rests, dash extends, slash marks a scoop."""
        tokens = text.replace('|',' ').split()
        for i, token in enumerate(tokens):
            if token in ('.','-'):
                continue
            parts = token.split('/')
            n = 1
            while i+n < len(tokens) and tokens[i+n] == '-':
                n += 1
            gain = level * (1 if i%2 == 0 else .88)
            self.note(voice, int(parts[0])+shift, start+i*step, (n-1+gate)*step, gain, pan,
                      float(parts[1]) if len(parts)>1 else 0, echo)

    def hit(self, drum, at, level, pan=0, pitch=1):
        i = DRUMS[drum]
        wave = sample(i)
        speed = pitch * self.rng.uniform(.978,1.022) * HEADERS[i][5] / RATE
        y = np.interp(np.arange(0,len(wave),speed),np.arange(len(wave)),wave)
        y = filter_sound(y, 11000 if drum in ('hat','open','ride','crash','shaker') else 7200)
        y[-150:] *= np.linspace(1,0,150)
        self.place(normalize(y), self.time(at)+self.rng.normal(0,.004), level*self.rng.uniform(.9,1.08),pan)

    def save(self, folder):
        y = filter_sound(self.out, 31, 'high')
        # Independent stereo room reflections with a short predelay.
        send = filter_sound(filter_sound(y.mean(axis=1),220,'high'),5600)
        t = np.arange(int(RATE*self.room))/RATE
        for side in range(2):
            ir = self.rng.normal(size=len(t)) * np.exp(-6*t/self.room) * (t>.019)
            ir = ir / np.linalg.norm(ir)
            y[:,side] += oaconvolve(send,ir.astype('f'))[:len(y)] * self.wet
        y[-RATE*2:] *= np.linspace(1,0,RATE*2)[:,None]**2
        # Leave a short breath after the room decay, independent of the final bar.
        active = np.flatnonzero(np.abs(y).max(axis=1) > .001)
        y = y[max(0,active[0]-RATE//25):active[-1]+RATE//2]
        y[-RATE//4:] *= np.linspace(1,0,RATE//4)[:,None]
        meter = pyloudnorm.Meter(RATE)
        y *= 10**((-21-meter.integrated_loudness(y))/20)
        y = .83 * np.tanh(y/.83)
        path = Path(folder) / (self.name+'.mp3')
        path.parent.mkdir(exist_ok=True, parents=True)
        subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), '-loglevel','error','-y',
                        '-f','f32le','-ar',str(RATE),'-ac','2','-i','pipe:0',
                        '-c:a','libmp3lame','-b:a','128k','-write_xing','1',str(path)],
                       input=y.astype('<f4').tobytes(),check=True)
        print(path, round(len(y)/RATE,1), 'seconds', round(meter.integrated_loudness(y),1),'LUFS',flush=True)
