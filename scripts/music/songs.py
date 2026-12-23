"""Original scores for Room radio. All times are in quarter notes unless marked."""
import sys
from mix import Song


def west_bottoms():
    s = Song('west-bottoms', 69, 48, room=2.8, wet=.32, rubato=.055)
    # The four falling bass notes from the original loop. The right hand waits
    # until the second bar to finish the thought.
    a = [[41,53,57,60,64], [40,52,55,59,62], [38,50,53,57,60], [36,48,52,55,59],
         [33,48,52,57,60], [43,50,55,59,62], [41,48,53,57,60], [43,50,55,60,62]]
    b = [[38,50,53,57,64], [45,52,57,60,64], [46,53,58,62,65], [41,48,53,57,60],
         [40,47,52,55,59], [45,52,57,60,67], [38,50,53,57,60], [43,50,55,59,62]]
    tune = '72 - - 69 67 - 64 - | . . 67 71 - - 67 - | 69 - - 65 64 62 - - | 60 - - - . . 62 64'
    answer = '69 - 72 - 76 - - 72 | 71 69 67 - - - . 64 | 65 - 69 - 67 65 64 - | 62 - - - . . 67 71'
    bridge = '69 72 76 - 77 - 76 72 | 76 - - 72 69 - . . | 70 74 77 - - 74 72 70 | 69 - - - 67 - 65 -'
    climb = '67 - 71 74 76 - - 74 | 72 71 69 - 64 - 67 - | 69 - 72 74 - 76 77 - | 79 - - - . 76 74 71'
    for section, changes in enumerate([a,a,b,b,a,a]):
        for bar, chord in enumerate(changes):
            t = section*32 + bar*4
            if section == 5 and bar >= 4:
                break
            vol = [.71,.88,.89,1,.84,.63][section]
            s.note('felt',chord[0],t,3.5,.7*vol,-.19)
            if section in (0,4):
                s.chord('felt',chord[2:],t+.12,2.5,.34*vol,.06,.068)
                s.note('felt',chord[1],t+2.6,.9,.35*vol,-.2)
            else:
                pattern = [1,2,3,4,3,2] if section != 3 else [1,3,4,2,4,3,2]
                for i,n in enumerate(pattern):
                    s.note('felt',chord[n],t+.5+i*.5,1.25,vol*(.38 if i%3==0 else .25),-.26+i*.07)
            if section in (1,2,3,4):
                cello = [53,52,50,48,45,47,48,50] if changes is a else [50,52,53,57,55,52,53,55]
                s.note('cello',cello[bar],t+.08,3.77,[0,.19,.26,.34,.21][section],-.32)
        if section == 0:
            s.line('felt',0,' . . . 72 - - 69 - | 67 - 64 - . . 67 - | 69 - - - 65 - 62 - | 64 - - - . 60 62 64',.72,.24,gate=1.6)
            s.line('felt',16,answer,.73,.2,gate=1.45)
        elif section in (1,4):
            s.line('felt',section*32,tune+' '+answer,.83,.24,gate=1.4)
            if section == 4:
                s.line('felt',128,'60 - 57 - 55 - 52 - | 55 - 59 - 55 - . .',.32,-.25)
                s.line('felt',144,'81 - - 84 - - 83 - | 79 - - - . . . . | 81 - 77 - - 76 - -',.32,.46)
        elif section in (2,3):
            s.line('felt',section*32,bridge+' '+climb,.83,.19,gate=1.26)
            if section == 3:
                s.line('felt',96,bridge+' '+climb,.39,-.06,shift=-12)
                s.line('felt',112,'83 - 79 83 - 86 - - | 84 - 81 - 79 - 76 - | 77 - 81 - 84 - - -',.38,.42)
    s.line('felt',160,tune,.62,.22,gate=1.6)
    for i, voicing in enumerate([[41,53,57,64,69],[43,50,55,59,67],[36,48,55,59,64,72]]):
        s.chord('felt',voicing,176+4*i,5,.39-i*.035,roll=.16)
    s.note('felt',79,186.5,4,.27,.27)
    return s


def river_market():
    s = Song('river-market', 103, 72, room=2.7, wet=.31)
    # Interlocking threes against four. The bell moves from a distant echo
    # to the foreground, then a flute takes over for the middle eight.
    main = [[38,57,61,64,66],[40,55,59,62,66],[47,54,57,62,66],[43,55,59,62,69],
            [38,54,57,62,64],[45,52,57,59,61],[40,55,59,62,66],[43,54,59,62,69]]
    turn = [[47,57,62,66,73],[42,54,57,61,64],[43,55,59,62,66],[38,57,62,64,66],
            [40,52,55,59,62],[43,55,59,62,66],[45,52,57,62,64],[45,52,57,61,64]]
    theme = '78 - 76 73 - 69 - . | . 71 74 - 76 - 78 - | 81 - - 78 - 74 - - | . . 71 74 - 69 - .'
    high = '74 - - 76 - 78 81 - | . . 76 - 73 - 69 - | 71 74 76 - - 78 74 - | 71 - - - 69 - . .'
    middle = '83 - 81 - - 78 74 - | 76 - - - 73 - . . | 71 - 74 - 78 76 74 - | 69 - - - . . . .'
    for part in range(9):
        base = part*32
        for j,ch in enumerate(turn if part in (3,5) else main):
            t = base+4*j
            if part == 8 and j >= 4:
                break
            s.chord('pad',ch[1:],t,3.66,.16 if part!=4 else .25,-.04,.058)
            s.note('sub',ch[0],t,2.8,.39 if part else .22)
            if part not in (4,8):
                for i,k in enumerate([1,3,2,4,3] if part < 5 else [4,1,2,3,1]):
                    s.note('wood',ch[k]+(12 if i%2==0 else 0),t+i*.75,.7,.34 if i in (0,3) else .24,(-1)**i*.42,echo=.36)
                if j%2:
                    s.note('sub',ch[0]+7,t+3.25,.53,.29)
            if part in (2,3,6,7):
                for pos in (0,1.5,2.75):
                    s.hit('soft',t+pos,.38)
                for i in range(8):
                    s.hit('shaker',t+.5*i,.065 if i%2==0 else .11,.49,.91)
                s.hit('rim',t+2,.17,-.28,.78)
            if part in (1,3,5,7):
                for i,k in enumerate([4,2,3]):
                    s.note('harp',ch[k]+12,t+1+i*.5,1,.22,-.32,echo=.35)
        if part in (0,4):
            s.line('glass',base,'78 - 76 - . . 69 - | . . . . 71 - 74 - | . . 78 - - 74 - - | . . . . . . . .',.38,.31,echo=.51)
            s.line('flute',base+16,middle,.3,-.31,echo=.27)
        elif part in (1,2,6,7):
            s.line('glass' if part in (1,6) else 'flute',base,theme+' '+high,.46,.16,echo=.28)
            if part == 7:
                s.line('glass',base,high,.26,-.3,echo=.33)
        elif part != 8:
            s.line('flute',base,middle+' '+high,.49,-.15,echo=.29)
    s.line('glass',256,theme,.41,.2,echo=.49)
    s.chord('pad',[38,50,57,62,66,76],272,9,.18,roll=.49)
    s.line('glass',273,'78 - 76 - - 69 - - 74 - - - -',.32,-.12,step=.75,echo=.55)
    return s


def vine():
    s = Song('vine', 116, 80, room=1.42, wet=.19, swing=.31)
    # Two full AABA choruses with an eight-bar intro and a stop-time tag.
    a = [[41,45,48,47,57,60,64,67],[46,45,44,43,56,62,65,67],
         [45,43,41,40,55,60,64,67],[38,42,45,44,54,60,64,69],
         [43,46,50,49,53,58,62,69],[48,46,43,40,52,58,62,67],
         [41,43,45,42,57,60,62,67],[43,46,48,40,52,58,62,69]]
    b = [[48,46,43,40,55,58,62,64],[41,45,48,47,57,63,67,72],
         [46,50,53,52,57,62,65,72],[39,43,46,44,55,61,65,70],
         [45,48,47,45,55,60,64,71],[38,42,45,44,54,60,63,69],
         [43,45,46,47,53,58,62,69],[48,46,43,40,52,58,61,69]]
    riff = '. 65 69 72 - 74 72 - | 70/1 - 67 - . 65 62 - | . 64 67 69 72 - 76 74 | 72 - 69/1 - . . . .'
    hook = '70 69 67 - 62 - . 65 | 64 - 67 70 - 69 67 - | 65 - . 60 - 62 65 - | . . . . . . . .'
    reply = '74 - 70 69 67 65 62 - | 64 67 70 - . 69 67 64 | 65 - - - . 67 69 - | 67 65 64 - . . . .'
    lift = '67 70 72 - - 76 74 72 | 75/1 - 72 69 - 67 65 - | 65 - 70 74 77 - 74 72 | 70 - - 67 . . . .'
    turn = '. 69 72 76 79 - 76 72 | 75 74 72 69 - 66 63 - | 62 - 65 - 69 70 74 - | 72 70 69 67 - 64 62 60'
    solo = '65 . 69 72 76 74 72 69 | 70 67 65 62 . 63 65 67 | 69 72 . 76 79 - 76 72 | 69 66 63 62 - . . 66'
    solo2 = '67 70 74 77 - 76 74 70 | 67 - 64 62 60 58 57 55 | 57 60 65 67 69 - 72 74 | 76 74 72 70 - . . 67'
    parts = [('', ''), (riff,hook), (riff,reply), (lift,turn), (riff,hook),
             (solo,solo2), (lift,reply), (turn,solo2), (riff,reply), (riff,'70 - . 69 67 . 65 - | 64 - 60 - . 62 64 - | 65/1 - - - - - . .')]
    for part, (first,last) in enumerate(parts):
        base = part*32
        if part:
            singer = 'vibes' if part in (5,6) else 'sax'
            s.line(singer, base, first+' '+last,.54 if singer=='sax' else .72,.13,
                   gate=.72 if part in (5,7) else .9)
        else:
            s.line('piano',0,riff+' '+hook,.59,-.27)
        if part in (1,4,6):
            s.line('vibes',base+12,' . . 69 72 74 - 72 69',.53,.42)
            s.line('piano',base+28,' . 60 62 64 67 69 70 71',.39,-.28)
        for j,row in enumerate(b if part in (3,7) else a):
            t = base+4*j
            if part == 9 and j >= 6:
                break
            sparse = part in (0,6,9)
            for i in ([0,2] if sparse else range(4)):
                key = row[i]
                if part in (2,5,8) and i in (1,2):
                    key = row[3-i]
                s.note('upright',key,t+i,1.41 if sparse else .86,.62 if i%2==0 else .54,-.15)
            for pos in ([0,2.5] if j%2 else [.5,3]) if not sparse else [0]:
                s.chord('jazz' if part in (0,3,7) else 'piano',row[4:],t+pos,.43 if pos else 1.25,.21,-.36,.009)
            if part == 0 and j < 4:
                continue
            for i in (1,3):
                s.hit('pedal',t+i,.078,-.35)
                s.hit('brush',t+i-.14,.095,.14,.89)
                if not sparse:
                    s.hit('ride',t+i,.118,.45,.98)
                    s.hit('ride',t+i+.5,.059,.45,1.08)
            if not sparse:
                s.hit('soft',t,.19)
                s.hit('ride',t+2,.085,.45)
                s.hit('tap',t+(2.5 if j%2 else 1.5),.094,-.14)
            if j==7:
                for i in range(3):
                    s.hit('tap',t+2.5+i*.5,.106+i*.034,-.19)
    s.note('upright',41,312,3,.77)
    s.chord('piano',[45,53,57,62,67,72],312,3,.29,-.1,.026)
    s.hit('crash',312,.16,.4)
    s.chord('vibes',[69,74,79],315.5,3,.34,.26,.07)
    return s


def crossroads():
    s = Song('crossroads', 78, 52, room=1.12, wet=.15, swing=.112)
    verse = [[37,52,56,59,63],[33,52,56,59,61],[40,51,54,56,59],[35,52,54,57,61]]
    hook = [[33,49,52,56,59],[35,51,54,57,61],[37,52,56,59,63],[32,51,54,60,63]]
    cut = [[30,49,52,56,57],[32,47,51,54,59],[33,49,52,56,59],[35,51,54,57,61]]
    a = '. . 68 71 - 66 64 - | . 61 - . 64 - 68 - | . . . 71 68 - 66 64 | 61 - - . 59 - . .'
    b = '73 - . 71 68 - 64 68 | 66 - . 64 63 59 - . | 61 - 64 - 68 71 73 - | 72 - - 68 - . . .'
    c = '69 - 68 64 - . 61 - | 59 63 . 66 - 68 - . | 71 - 68 - 64 61 - . | 59 - . 63 - . 66 -'
    for part in range(13):
        start = part*16
        chorus = part in (3,4,7,10,11)
        for j,ch in enumerate(hook if chorus else cut if part in (8,9) else verse):
            t = start+j*4
            if part==12 and j==3:
                s.chord('rhodes',[37,52,56,59,63],t,3.2,.29,roll=.067)
                break
            stop = j==3 and part in (2,4,7,9)
            s.chord('rhodes',ch[1:],t+.04,1.35 if stop else 2.18,.31,-.21,.029)
            if not stop:
                s.chord('rhodes',ch[2:][::-1],t+(2.75 if j%2 else 2.5),.57,.2,.31,.015)
            if part in (0,8,12):
                s.line('mute',t,'. 1 . 1 . . 1 1',.29,.43,shift=ch[-1]-1,echo=.29)
                continue
            for pos in ([0,1.75,2.5] if j%2 else [0,.75,2.5,3.25]):
                if not stop or pos < 2:
                    s.hit('boom',t+pos,.72 if pos==0 else .55,pitch=.91)
            s.note('sub',ch[0],t,1.38,.6)
            if not stop:
                s.note('sub',ch[0]+(7 if j%2 else 12),t+1.75,.47,.34)
                s.note('sub',ch[0],t+2.5,1.06,.52,bend=.62)
            for k in ([1] if stop else [1,3]):
                s.hit('snare',t+k+.047,.4,-.06,.81)
                s.hit('clap',t+k+.065,.18,.17,.93)
            for i in range(4 if stop else 8):
                s.hit('tick',t+i*.5,.105 if i%2 else .077,.39,.94)
            if j==1:
                s.hit('open',t+3.5,.08,.23,.86)
            if stop:
                for i in range(4):
                    s.hit('snap',t+3+i*.25,.09+i*.068,-.23+i*.11,.73+i*.067)
            if chorus or part==6:
                s.chord('mute',ch[2:],t+1.5,.42,.19,.36,.028,echo=.33)
                s.hit('shaker',t+2.75,.11,-.42)
        if chorus:
            s.line('tape',start,b,.49,.1,gate=.87,echo=.3)
            if part in (4,11):
                s.line('rhodes',start,b,.26,.32,shift=12)
        elif part in (1,2,5,6):
            s.line('jazz',start,a if part%2 else c,.63,.18,echo=.36)
        elif part in (8,9):
            s.line('tape',start,c,.33,-.27,shift=12,echo=.52)
    return s


def strawberry_hill():
    s = Song('strawberry-hill', 86, 80, meter=3, room=1.95, wet=.26, rubato=.03)
    home = [[50,57,62,66,69],[49,57,61,64,69],[47,54,62,66,71],[45,52,61,64,69],
            [43,50,59,62,67],[42,50,57,62,66],[40,47,55,62,64],[45,52,57,61,64]]
    away = [[43,50,59,62,67],[45,52,57,61,64],[47,54,59,62,66],[42,49,58,61,66],
            [43,50,59,62,67],[50,57,62,66,69],[40,47,55,59,64],[45,52,57,61,64]]
    dance = [[47,54,59,62,66],[43,50,59,62,67],[50,57,62,66,69],[45,52,57,61,64],
             [47,54,59,62,66],[43,50,59,62,67],[40,47,55,62,64],[45,52,57,61,64]]
    phrase = '66 - 69 71 69 - | 64 - - - 62 64 | 66 - 62 - 59 - | 61 - - - . .'
    answer = '62 - 67 - 71 69 | 66 - 69 - 66 - | 64 62 59 - 62 - | 61 - - 57 62 64'
    chorus = '71 - 74 - - 71 | 69 73 76 - 73 - | 74 - 71 69 66 - | 70 - - 66 - .'
    resolve = '71 69 67 - 62 - | 66 69 74 - 76 74 | 71 - 67 - 64 - | 61 - 64 - 69 -'
    middle = '74 - - - 73 71 | 67 - 71 - 67 - | 69 66 62 - 66 - | 64 - - - . 69'
    low = '59 61 62 - 66 69 | 67 - 62 - 59 - | 55 - 59 62 64 - | 61 - - - . .'
    for part, chords in enumerate([home,home,away,home,away,dance,dance,away,home,home]):
        start = part*24
        for j,notes in enumerate(chords):
            t = start+j*3
            if part==9 and j>=5:
                break
            if part in (2,4,7):
                s.note('steel',notes[0],t,2.7,.63,-.18)
                for i in (1,2):
                    s.chord('steel',notes[2:],t+i,.74,.215 if i==1 else .157,-.29,.036)
                    s.note('nylon',notes[i],t+i+.5,.69,.28,.39)
            else:
                pattern = [[0,2,4,1,3,2],[0,1,3,4,2,1],[0,3,2,1,4,3]][(j+part)%3]
                for i,n in enumerate(pattern):
                    s.note('nylon',notes[n],t+.5*i+.025*(i%2),2.75 if not i else 1.47,
                           [.69,.37,.42,.33,.39,.29][i],-.33+n*.064)
            if part in (2,3,4,6,7,8):
                s.note('upright',notes[0]-12,t,1.75,.37)
                s.hit('shaker',t+1,.074,.39,.72)
                s.hit('shaker',t+2,.057,.39,.81)
                if part in (4,7):
                    s.hit('tamb',t+1,.076,.22,.8)
                    s.note('upright',notes[1]-12,t+2,.78,.29)
            if part in (4,5,6,7):
                s.note('cello',notes[0],t+.04,2.78,.24,-.43)
        if part in (1,3,8):
            s.line('reeds' if part!=3 else 'steel',start,phrase+' '+answer,.46 if part!=3 else .61,.24)
        elif part in (2,4,7):
            s.line('reeds',start,chorus+' '+resolve,.46,.19,gate=.98)
            if part==7:
                s.line('flute',start,'74 - 79 - . . | 76 - 81 - . . | 78 - 74 - 71 - | 73 - - - . .',.23,.53)
                s.line('flute',start+12,'79 - 74 - 71 - | 74 - 78 - . . | 76 - 71 - 67 - | 69 - 73 - 76 -',.24,.48)
        elif part in (5,6):
            s.line('steel' if part==5 else 'reeds',start,middle+' '+low,.53,.17)
        elif part==9:
            s.line('steel',start,phrase,.46,.33)
    s.chord('nylon',[45,52,57,61,64],231,2.4,.36,roll=.085)
    s.chord('nylon',[38,45,50,57,62,66],234,5,.41,roll=.115)
    s.note('steel',74,236,3,.37,.19)
    return s


def east_bottoms():
    s = Song('east-bottoms', 72, 52, room=1.26, wet=.19, swing=.3)
    # Guitar pickup into four twelve-bar choruses. The third chorus leaves
    # the spaces after the first beat to the organ.
    roots = [45,50,45,45,50,50,45,45,52,50,45,52]
    guitar = [
        '64/1 - 67 69/2 - - 67 64 | 62/1 - 60 57 - - . .',
        '. . 57 60 61/.6 - 64 67 | 69/2 - - 67 64 - . .',
        '69 72 74/2 - - 72 69 67 | 66/1 - 62 - . . . .',
        '. 64 67 69 72 - 73/.8 - | 69 - - - 67 64 . .',
        '71/2 - 69 67 68 - 64 - | 66/1 - 62 60 57 - . .',
        '60 61 64 67 69/2 - - . | . 64 62 60 59 - 56 -',
    ]
    solo = [
        '69/2 72 73 76 - 79 81/2 - | 79 76 74 72 69 - 67 64',
        '67 69/1 - . 72 73 76 79 | 81/2 - - - 79 76 . .',
        '74 - 72 69 66 62 60 57 | 60 62 66 67 69/2 - . .',
        '69 - 67 64 60 61 64 67 | 69/2 67 64 60 57 - . .',
        '71 74 76/1 - . 74 71 68 | 69 72 74/1 - 72 69 67 66',
        '64 67 69/1 - 64 61 60 57 | 56 - 59 62 64/1 - . .',
    ]
    s.line('amp',0,'45 - . 57 60 61 64 67 | 69/2 - - 67 64 61 60 57',.49,.21,echo=.17)
    for part in range(4):
        base = 8+48*part
        for j,root in enumerate(roots):
            t = base+j*4
            stop = part==2 and j<8
            if part==3 and j>=10:
                break
            for i,interval in enumerate([0] if stop else [0,7,9,10 if j%2==0 else 7]):
                s.note('bass',root-12+interval,t+i,.88 if stop else .75,.63 if not i else .5)
                s.chord('clean',[root,root+(9 if i%2 else 7)],t+i,.38,.29,-.44,.028)
                if not stop:
                    s.note('mute',root+7,t+i+.5,.25,.21,-.45)
                    s.hit('hat',t+i,.103,.39,.89)
                    s.hit('hat',t+i+.5,.053,.39,.9)
            s.hit('kick',t,.46,pitch=.87)
            if stop:
                s.hit('snare',t,.29,-.12)
            else:
                s.hit('kick',t+2,.4)
                for i in (1,3):
                    s.hit('snare',t+i+.028,.269,-.1,.82)
                s.chord('organ',[root+4,root+10,root+12],t+.52,2.27,.123,-.26,.015)
                if j in (3,7,11):
                    for i in range(3):
                        s.hit(['snare','tom','floor'][i],t+2.5+i*.5,.23+.05*i,-.2+i*.18)
            if j%2==0:
                line = (guitar if part%2==0 else solo)[j//2]
                if part==2:
                    s.line('organ',t,line.replace('/2','').replace('/1',''),.43,-.16,gate=.94)
                else:
                    s.line('amp',t,line,.416,.18,gate=.93,echo=.17)
                    if part==0 and j<8:
                        s.line('piano',t+6,'60 61 64 67' if root==45 else '62 66 69 72',.32,-.35)
    s.line('amp',192,'69/2 - 67 64 60 61 64 67 | 69 - - . . 64 60 57 | 57/1 - - - - - . .',.48,.23,echo=.21)
    for i,k in enumerate([45,43,42,41,40]):
        s.note('bass',k-12,192+i,1,.56)
        s.note('clean',k+12,192+i,.88,.44,-.31)
    s.hit('crash',200,.26,.37)
    s.chord('clean',[45,52,55,61,64],200,5,.31,-.28,.025)
    s.note('bass',33,200,4,.73)
    s.note('amp',69,200,4,.42,.2,1.8)
    return s


def westport():
    s = Song('westport', 106, 80, room=3.4, wet=.39)
    verse = [[43,55,59,62,69],[38,54,57,62,64],[40,55,59,62,66],[36,55,59,62,64]]
    chorus = [[36,52,55,59,62],[43,50,55,59,62],[38,54,57,62,66],[40,55,59,62,67]]
    bridge = [[45,52,57,60,64],[40,52,55,59,64],[36,52,55,60,67],[38,54,57,62,69]]
    motif = '74 - - 69 - 71 - 67 | 69 - 66 - - - . . | 67 - 71 74 - 71 - 67 | 64 - - - . . 67 69'
    answer = '71 - 74 - - - 76 78 | 76 - 74 - 69 - . . | 71 74 76 - - 79 76 - | 74 - - 71 - 67 - .'
    refrain = '76 - - 79 - 76 74 - | 74 - - - . 71 67 69 | 69 - - 74 - 76 78 - | 76 - - - 74 71 - 74'
    top = '79 - 76 - 74 72 - 71 | 74 - - 71 - 67 - . | 69 - 74 - 78 - 81 78 | 79 - - - - - . .'
    breakaway = '72 - - - 69 - 67 - | 64 - 67 - - - . . | 67 - - 71 - 72 74 - | 69 - - - . 71 74 78'
    # Intro, two verses with rising pre-choruses, half-time bridge, double chorus.
    form = 'ivvpccvvpccbbpccccoo'
    for part, section in enumerate(form):
        big = section=='c'
        base = part*16
        changes = chorus if big else bridge if section in 'bp' else verse
        for j,ch in enumerate(changes):
            t = base+j*4
            if part==19 and j>=1:
                break
            s.chord('pad',ch[1:],t,3.95,.18 if big else .137,roll=.056)
            if section in 'ivpo':
                for i,k in enumerate([1,2,3,4,2,4]):
                    s.note('clean',ch[k],t+i*.5,1.4,.245,-.58,echo=.52)
                if part in (2,7,18):
                    s.chord('clean',ch[2:],t+1.5,1.5,.152,.53,.044,echo=.42)
            if big:
                for pos in (0,1.5,2.5,3.5):
                    s.chord('clean',ch[1:],t+pos,1.32,.143,.56,.03,echo=.28)
                s.chord('amp',[ch[0]+12,ch[0]+19],t,3.38,.133,-.56,.038)
                s.chord('strings',ch[2:],t,3.88,.116,.11)
            if section=='b':
                s.chord('rhodes',ch[1:],t,3.32,.226,-.22,.07,echo=.34)
            if section not in 'io':
                for pos in ([0,1,1.5,2.5,3,3.5] if big else [0,2.5,3.5]):
                    jump = 12 if pos==2.5 else 7 if pos==3.5 and j%2 else 0
                    s.note('bass',ch[0]+jump,t+pos,.72 if big or pos else 2.24,.52)
            if section in 'io' or part==11 or (part==1 and j<2):
                continue
            if section=='p' and j==3:
                for i in range(6):
                    s.hit(['snare','snare','tom','tom','floor','floor'][i],t+i*.5,.23+i*.04,.32-i*.13)
                continue
            if big and not j:
                s.hit('crash',t,.19,.39)
            for pos in ([0,1.5,2,2.75] if big else [0,1.5,2.5]):
                s.hit('kick',t+pos,.72)
            for pos in ([2] if section=='b' else [1,3]):
                s.hit('room' if big else 'snare',t+pos+.022,.55 if big else .41,-.1,.89)
                if big:
                    s.hit('clap',t+pos+.039,.164,.35)
            for i in range(8):
                s.hit('open' if big and i==7 else 'hat',t+.5*i,.11 if i%2 else .076,.38)
            if j==3:
                s.hit('tom',t+3.5,.36,-.17)
                s.hit('floor',t+3.75,.33,-.4)
        if section in 'vpo' and part!=19:
            s.line('neon',base,breakaway if section=='p' else answer if part in (2,7) else motif,.357,.23,gate=1,echo=.32)
        elif big:
            hook = refrain if part in (4,9,14,16) else top
            s.line('neon',base,hook,.44,.08,gate=1,echo=.29)
            if part>=14:
                s.line('clean',base,hook,.29,-.27,gate=1,shift=-12,echo=.32)
            if part>=16:
                s.line('glass',base,'83 - - - 79 - 76 - | 74 - - 79 - - - . | 78 - - 81 - 78 76 - | 79 - - 76 - - . .',.156,.52,echo=.45)
        elif section=='b':
            s.line('clean',base,breakaway,.49,.37,shift=-12 if part==11 else 0,echo=.54)
    s.chord('clean',[43,50,55,59,62,67],304,7,.19,roll=.17,echo=.58)
    s.note('neon',79,306,4.2,.19,.18,echo=.51)
    s.line('clean',309,'74 - 71 - - 67 - -',.216,-.35,step=.9,gate=2.1,echo=.54)
    return s


def plaza():
    s = Song('plaza', 138, 64, meter=6, room=4, wet=.42, rubato=.021)
    pool = [[46,53,58,62,69],[45,53,57,60,65],[43,50,55,58,65],[41,48,53,57,60],
            [39,46,55,58,62],[38,46,53,58,62],[36,43,51,55,58],[41,48,53,58,60]]
    arc = [[39,46,51,55,58],[41,48,53,57,60],[43,50,55,58,62],[38,45,50,54,60],
           [39,46,51,55,62],[46,53,58,62,65],[36,43,51,55,58],[41,48,53,57,60]]
    round_ = [[43,50,55,58,62],[36,43,51,55,60],[41,48,53,57,60],[46,53,58,62,65],
              [39,46,51,55,58],[45,48,51,57,60],[38,45,54,57,60],[38,45,50,54,62]]
    question = '77 - 74 72 - 70 | 72 - - 69 - . | 65 67 70 74 - 72 | 69 - - . . .'
    reply = '67 - 70 74 75 - | 74 - - 70 - 65 | 67 - 63 60 63 67 | 65 - - - . .'
    crest = '70 75 79 82 - 79 | 77 - 72 69 - 72 | 74 77 79 82 - 81 | 78 - - 74 - .'
    fall = '79 - 77 75 74 70 | 77 - - 74 - 70 | 72 75 79 75 72 67 | 69 - - 72 - .'
    ripple = '79 - 74 70 - 67 | 72 - 70 67 63 60 | 65 69 72 77 - 75 | 74 - 70 65 - .'
    shade = '67 70 75 79 77 75 | 72 - 69 63 - 60 | 62 66 69 72 74 78 | 81 - - 78 - .'
    for part, changes in enumerate([pool,pool,arc,round_,round_,arc,pool,pool]):
        base = part*48
        for j,ch in enumerate(changes):
            t = base+6*j
            if part==7 and j>=4:
                break
            s.note('harp',ch[0],t,5,.36,-.29)
            if part not in (0,7):
                s.chord('strings',ch[1:4],t,5.96,.216 if part in (2,5) else .144,roll=.09)
                s.note('cello',ch[0],t,5.86,.24,.23)
            if part in (3,4,5):
                for pos in [0,2,3,5]:
                    s.note('pizz',ch[1 if pos%3==0 else 3],t+pos,.68,.254,.41)
            if part!=4:
                for i,k in enumerate([1,2,4,3,2]):
                    s.note('harp',ch[k],t+1+i,2.49,.24,-.44+i*.15)
            if part in (2,5,6):
                s.chord('glass',[ch[2]+12,ch[3]+12],t+3,3,.116,.49,.31,echo=.49)
        phrase = [question+ ' '+reply,question+' '+reply,crest+' '+fall,ripple+' '+shade,
                  ripple+' '+shade,crest+' '+fall,question+' '+reply,question][part]
        s.line('bells' if part in (0,3,7) else 'flute',base,phrase,.46,.11,step=1,gate=1)
        if part in (1,4,6):
            s.line('bells',base+3,phrase,.23,-.35,step=1,shift=12,echo=.27)
    s.chord('strings',[39,46,55,58,62],360,5.7,.14)
    s.chord('strings',[41,48,53,57,60],366,5.7,.132)
    s.line('harp',360,'39 46 51 55 58 62 | 41 48 53 57 60 65',.27,-.09,step=1,gate=2.9)
    s.chord('harp',[34,46,53,58,62,65,70,77],372,7,.248,roll=.31)
    s.note('bells',82,376,6,.166,.24,echo=.49)
    return s


if __name__ == '__main__':
    from pathlib import Path
    for track in [west_bottoms, river_market, vine, crossroads, strawberry_hill, east_bottoms, westport, plaza]:
        if len(sys.argv)==1 or track.__name__ in sys.argv[1:]:
            track().save(Path(__file__).resolve().parents[2] / 'public/radio')
