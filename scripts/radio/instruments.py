"""Offline instrument rack for the three Beograd Drive cassettes.

Angles are in radians. Air, pick and stick transients use fresh seeded
noise. This file contains all the sound sources, including percussion.
"""
import math
from functools import lru_cache

import numpy as np
from numpy import exp, sin
from scipy import signal

SR = 44100
TAU = 2 * math.pi


@lru_cache(None)
def coefficients(lo, hi, order):
    band = lo and hi
    return signal.butter(order, [lo, hi] if band else (lo or hi),
                         'bandpass' if band else ('highpass' if lo else 'lowpass'),
                         fs=SR, output='sos').astype('f')


def filt(y, lo=0, hi=0, order=2):
    return signal.sosfilt(coefficients(lo, hi, order), y, axis=-1).astype('f')


def axis(seconds):
    return np.arange(round(seconds * SR), dtype='f') / SR


def noise(rng, t, lo=0, hi=0):
    y = filt(rng.standard_normal(t.shape, dtype='f'), lo, hi)
    return y / (np.std(y) + 1e-6)


def rise(t, sec):
    return 1 - exp(-t / sec)


def release(t, gate, sec):
    return exp(-np.maximum(t-gate, 0) / sec)


def osc(hz, detune):
    return np.cumsum(np.exp2(detune/12), dtype='d') * (hz * TAU / SR)


def finish(y):
    # Tiny anti-click fades for truncated release tails.
    n = min(55, len(y)//2)
    i = np.arange(n, dtype='f') / n
    y[:n] *= i
    y[-n:] *= i[::-1]
    return y.astype('f')


def drums(rng, voice, speed):
    drum = {
        'kick': .57, 'soft': .65, 'boot': .49, 'snare': .52, 'snug': .40,
        'snap': .28, 'clap': .37, 'rim': .23, 'tom': .59, 'doum': .41,
        'tak': .25, 'hat': .16, 'open': .47, 'shaker': .2, 'tamb': .27,
        'ride': 1.16, 'crash': 2.45, 'wash': 1.15, 'brush': .34,
        'tick': .19, 'chime': .89
    }
    t = axis(drum[voice] / speed)
    t *= speed
    u = lambda lo, hi: noise(rng, t, lo, hi)
    pitch = rng.uniform(.99, 1.01)
    if voice in ('kick', 'soft', 'boot'):
        # Low fundamental, swept beater resonances and a short felt attack.
        f0, transient, tail, click = {
            'kick': (51, 85, .116, .15), 'soft': (48, 56, .14, .085),
            'boot': (61, 75, .088, .18)
        }[voice]
        p = TAU * pitch * (f0*t + .032*transient*rise(t, .032) + .69*rise(t, .004))
        y = sin(p) + .24*sin(2*p-.35) * exp(-t/.042)
        y = np.tanh(1.85*y) * exp(-t/tail)
        y += click * (u(1800, 6500) + 1.3*sin(8*p)) * exp(-t/.005)
    elif voice in ('snare', 'snug', 'snap'):
        body, tone, length = {
            'snare': (.58, 185, .135), 'snug': (.63, 209, .091),
            'snap': (.42, 237, .064)
        }[voice]
        p = TAU * pitch * (tone*t + .65*rise(t,.018))
        shell = sin(p) + .41*sin(1.558*p+.43) + .13*sin(3.24*p)
        y = body * shell * exp(-t/.063)
        rattle = (.7*u(950,5800) + .48*u(4400,12500)) * exp(-t/length)
        y += .39*rattle * rise(t, .0019) + .15*u(5500,12500)*exp(-t/.008)
        if voice == 'snare':  # Short gated ambience on the pop kit
            y += .07 * u(800,6800)*rise(t,.038)*release(t,.157,.018)
        y = np.tanh(1.4*y)
    elif voice == 'clap':
        offsets = np.array([0,.010,.015,.023]) + np.arange(4)*rng.uniform(-.0009,.0009)
        env = sum(np.where(t>o,exp(-(t-o)/.0046),0) for o in offsets)
        env += .58 * np.where(t>.023,exp(-(t-.023)/.076),0)
        y = np.tanh((.71*u(940,2350)+.24*u(2200,6900))*env)
    elif voice in ('rim', 'tick'):
        f = (543 if voice=='rim' else 806)*pitch
        p = TAU*f*t
        y = (.47*sin(p) + .39*sin(1.86*p) + .24*sin(3.39*p)) * exp(-t/.037)
        y += (.26*u(1100,5700)+.25*sin(4.11*p)) * exp(-t/.009)
    elif voice in ('tom', 'doum', 'tak'):
        f = {'tom':133, 'doum':137, 'tak':361}[voice]*pitch
        p = TAU*(f*t + (.64 if voice=='tom' else .29)*rise(t,.032))
        y = .87*sin(p)*exp(-t/(.122 if voice=='tom' else .079))
        y += (.34*sin(p*1.58)+.17*sin(p*2.97))*exp(-t/.068)
        y += .18*u(1900,5600)*exp(-t/.017) + .1*u(430,1680)*exp(-t/.069)
        if voice == 'tak':
            y = np.tanh(y*1.28 + .4*u(2900,10240)*exp(-t/.019))
    elif voice in ('hat', 'open', 'shaker', 'tamb', 'ride', 'crash', 'wash', 'brush'):
        # Non-integer partials over a correlated metal wash.
        onset, t60, base = {
            'hat':(.00075,.028,6800), 'open':(.0016,.107,5200),
            'shaker':(.008,.034,6480), 'tamb':(.0034,.059,4920),
            'ride':(.002,.224,3880), 'crash':(.013,.48,2970),
            'wash':(.021,.21,4270), 'brush':(.026,.07,3670)
        }[voice]
        fizz = u(base,15800)
        if voice in ('shaker', 'brush'):
            y = .46*fizz + .12*u(3900,11500)
        else:
            high = (voice in ('hat','open','tamb'))
            modes = [3161,5124,5444,6181,7347,8056,8978,9586,12440,14117] if high else [
                697,1220,1840,2311,3389,3992,4877,5112,5844,6487,7658,8890,12330]
            metal = sum(sin(TAU*f*pitch*t + rng.uniform(0,6.28))
                        for f in modes) * .061
            y = .32*fizz + (.32 if high else .23)*u(1760 if not high else 4260,8200)
            y += metal*(.4 if voice in ('crash','wash') else 1.0)
            if voice == 'ride':
                y += .46*sin(2487*TAU*t)*exp(-t/.036) + .24*sin(4227*TAU*t)*exp(-t/.042)
            if voice == 'tamb':
                y *= .89 + .41*sin(TAU*(81*t+83*t*t))
        y *= exp(-t/t60) * rise(t,onset)
        if voice == 'wash':
            y = y[::-1].copy()
    elif voice == 'chime':
        y = sum((.97**i)*sin(TAU*freq*t)*exp(-t*(3.5+1.4*i)) for i,freq in
                enumerate([1480,2218,3046,4186,5761,9233])) * .33
    else:
        raise ValueError(voice)
    return finish(y)


def note(rng, voice, num, dur, vel, bend=0., fall=0.):
    hz = 440 * 2**((num-69)/12)
    times = {
        'pulse':(.002,.033), 'pick':(.0014,.032), 'slide':(.006,.091),
        'keys':(.002,.128), 'tine':(.005,.31), 'bell':(.002,.38),
        'fizz':(.003,.081), 'pluck':(.0017,.085), 'chop':(.0019,.016),
        'brass':(.014,.079), 'wire':(.009,.083), 'reed':(.008,.062),
        'box':(.016,.058), 'flute':(.015,.121), 'silk':(.14,.285),
        'cloud':(.26,.46), 'solo':(.014,.074), 'velvet':(.039,.214),
        'organ':(.019,.089), 'cry':(.019,.163)
    }
    att, tail = times[voice]
    t = axis(dur + tail*4.9)
    late = np.maximum(t - dur + min(.08,dur*.28),0)
    wheel = bend*exp(-t/.031)+fall*np.minimum(late/.08,1)**1.7
    vib = sin(t*TAU*rng.uniform(4.92,5.73) + rng.random()*TAU)
    wob = .014*sin(t*TAU*rng.uniform(.75,1.65)+rng.random()*TAU)
    v = np.clip(vel, .25, 1.18)
    if voice in ('pulse', 'pick', 'slide'):
        bright = {'pulse':.9,'pick':1.1,'slide':.51}[voice] * (.68+.32*v)
        p = osc(hz, wheel + (.58*exp(-t/.014) if voice!='slide' else .066*vib*rise(t,.19)))
        snap = exp(-t/.081)
        y = sin(p) + bright*(.38+.28*snap)*sin(2*p+.3)
        y += bright*(.16+.36*snap)*sin(3*p+.49)+.21*bright*snap*sin(4*p)
        if voice == 'pulse':
            y += .12*bright*sin(5*p+.5)*exp(-t/.14) + .093*sin(7*p+.4)*snap
        if voice == 'pick':
            y += .19*bright*sin(5.01*p+1.1)*exp(-t/.12)
            y += .19*noise(rng,t,1060,5140)*exp(-t/.011)
            y *= exp(-t/1.38)
        y = .82*np.tanh(y*1.27) * (.72 +.28*exp(-t/.36))
    elif voice in ('keys','tine','bell','fizz'):
        # Electric tines. The strike feeds a short, inharmonic modulator.
        p = osc(hz, wheel + wob + .018*exp(-t/.054))
        if voice == 'bell':
            y = .68*sin(p + .58*exp(-t/.43)*sin(2.018*p))
            y += .34*sin(2.008*p)*exp(-t/.51) + .21*sin(4.877*p)*exp(-t/.31)
            y += .09*sin(7.315*p)*exp(-t/.14)
            y *= exp(-t/.9)
        else:
            bright = {'keys':.78, 'tine':.52, 'fizz':1.29}[voice]*v
            mod = ((.16+.72*bright*exp(-t/.27))*sin(p*.9993)
                   + bright*(.54*exp(-t/.139)+.17*exp(-t/.43))*sin(p*3.013))
            y = .76*sin(p+mod) + .23*sin(p*1.9986+1.1) * exp(-t/.39)
            y += bright*(.12*sin(p*7.03)+.08*sin(p*11.057))*exp(-t/.07)
            y *= exp(-t/(.35 if voice=='fizz' else 1.45))
            if voice=='tine':
                y *= .93+.07*sin(4.5*TAU*t+.3)
    elif voice in ('pluck','chop'):
        # String harmonic damping and a low pick-stop thump.
        p = osc(hz, wheel + .087*exp(-t/.043) + .047*rise(t,.24)*vib)
        y = np.zeros_like(t)
        for h in range(1,min(15, int(14500/hz))):
            level = math.sin(.202*math.pi*h)*(.82/(h**.71))
            tau = (.07 if voice=='chop' else .96)/(1+.075*h*h)
            y += level*sin(h*p*(1+.000037*h*h)) * exp(-t/tau)
        y += .099*noise(rng,t,1680,8540)*exp(-t/.013)
        y = .86*np.tanh(1.34*y)
    elif voice in ('brass', 'reed', 'box', 'wire', 'flute'):
        # Breath changes both the spectral tilt and pitch of a sustained tone.
        horn = voice in ('brass','wire')
        wob += (.115 if horn else .081)*rise(t,.136)*vib
        wob += (-.29 if horn else -.095)*exp(-t/.019)
        p = osc(hz,wheel+wob)
        length = .047 if voice=='wire' else .024
        pressure = (.68+.32*v)*(.84+.16*exp(-t/.19))*rise(t,length)
        air = noise(rng,t,1540,6840)
        if horn:
            y = .46*sin(p+.13)
            # Midrange bell formant, with reduced edge on lower brass.
            cutoff = 3800 if voice=='brass' else 2140
            for h in range(2, min(13, int(11000/hz))):
                a = 1.32*math.exp(-(hz*h/cutoff)**1.6)/(h**.79)
                y += a*pressure**(.29*h)*sin(h*p + h*.094)
            y = .76*np.tanh(1.08*y) * (1.+.065*vib)
            y += .061*air*(.12+exp(-t/.027))
        elif voice == 'reed':
            y = .6*sin(p)+.19*sin(2*p)+.42*sin(3*p+.3)+.11*sin(4*p+.7)
            y += .16*sin(5*p+.4)*pressure + .064*sin(7*p+.43)
            y = .81*np.tanh(y*1.31) + .032*air*(.38+exp(-t/.029))
        elif voice == 'flute':
            y = (.76*sin(p)+.13*sin(2*p+.7)+.082*sin(3*p))*pressure
            y += .049*air*(.53+exp(-t/.056))
        else:
            y = .49*sin(p)+.31*sin(p*1.007)+.18*sin(2*p)+.135*sin(3*p)
            y += .09*sin(5*p-.3)+.07*sin(6*p)
            y *= .84+.16*rise(t,.17)
    elif voice in ('silk','cloud','solo','velvet','cry'):
        depth = {'silk':.025,'cloud':.017,'solo':.089,'velvet':.059,'cry':.16}[voice]
        p = osc(hz,wheel+wob+depth*vib*rise(t,.24))
        d = TAU*t*hz*.0042
        if voice in ('cloud','silk'):
            q = p*.9971 + rng.uniform(0,TAU)
            y = np.zeros_like(t)
            count = 6 if voice=='cloud' else 10
            for k in range(1,count):
                klevel = .47/k**1.31
                y += klevel*(sin(k*p)+.63*sin(k*q)+.39*sin(k*(p+d+.35)))
            y *= .96+.04*vib
        elif voice == 'velvet':
            y = (.53*sin(p + .58*exp(-t/.57)*sin(2*p+.2)) +
                 .26*sin(p+d+.6)+.15*sin(2*p+.9))
            y += .1*sin(p*3)*exp(-t/.26)
        elif voice == 'solo':
            pluck = .88*exp(-t/.093)+.24
            y = .56*sin(p)+.28*sin(p+d+.28)+.20*sin(2*p+.48)+.19*sin(3*p)
            y += pluck*(.19*sin(4*p)+.13*sin(5*p+.1)+.12*sin(7*p))
            y = .84*np.tanh(y*1.24)
        else:
            y = .49*sin(p)+.19*sin(2*p+.3)+.16*sin(3*p)+.084*sin(4*p+.47)
            y += .17*sin(p-.76*d+.07)
            y = np.tanh(y*1.94)*.79
            y *= .92+.08*vib
    elif voice == 'organ':
        p = osc(hz,wheel + wob)
        y = .47*sin(p)+.31*sin(2*p)+.14*sin(3*p)+.18*sin(4*p)+.083*sin(6*p)
        y *= .9 + .1*sin(TAU*t*5.17)
    else:
        raise ValueError(voice)
    y *= rise(t,att)*release(t,dur,tail)
    return finish(y)

