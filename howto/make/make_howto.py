"""Make a captioned 9:16 how-to video from still screenshots of the live Sterling MGA pages.

usage: python3 -I make_howto.py <scenes.json> <shots dir> <out.mp4>
scenes.json: {"title": "...", "scenes": [{"img": "landing.jpg" | null, "cap": "...", "sub": "...", "sec": 4,
              "box": [x0, y0, x1, y1] (source pixels) | null, "crest": true}]}
Screenshots are 500x900 phone shots. The site's header strip (y < 95) and the floating buttons at the
bottom (y > 825) are cropped off, so no Birdie Board Solutions header shows in the video.
"""
import json, math, os, subprocess, sys, tempfile, textwrap

W, H = 1080, 1920
GREEN, GOLD, CREAM = '0x1F3B2A', '0xC9A24B', '0xF7F3EA'
BOLD = '/usr/share/fonts/opentype/inter/Inter-Bold.otf'
REG = '/usr/share/fonts/opentype/inter/Inter-SemiBold.otf'
CROP = (5, 95, 485, 825)          # x0, y0, x1, y1 of the source shot kept
SCALE = 2
PX, PY = 60, 400                  # where the cropped shot sits in the frame
APPDIR = os.environ.get('APPDIR', '')
AUDIODIR = os.environ.get('AUDIODIR', '')     # voice-over: aNNN.mp3, NNN = position in lines.json
LINES = os.environ.get('LINES', '')            # lines.json: [[video, scene index, text], ...]
LEAD, TAIL = 0.3, 0.6                          # silence before and after each spoken line


def dur(p):
    r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p],
                       capture_output=True, text=True)
    return float(r.stdout.strip())
_SHOTS = None


def find_box(name, text, nth=0):
    global _SHOTS
    if _SHOTS is None:
        _SHOTS = {x['name']: x for x in json.load(open(os.path.join(APPDIR, 'shots.json')))['shots']}
    els = [e for e in _SHOTS[name]['els'] if text.lower() in e['text'].lower() and e['tag'] in ('button', 'a', 'input', 'h1', 'h2', 'h3', 'select', 'textarea')]
    if not els:
        els = [e for e in _SHOTS[name]['els'] if text.lower() in e['text'].lower()]
    if not els:
        raise SystemExit(f'no element with {text!r} on {name}')
    els.sort(key=lambda e: (e['box'][1], (e['box'][2] - e['box'][0]) * (e['box'][3] - e['box'][1])))
    b = els[min(nth, len(els) - 1)]['box']
    return [max(0, b[0]), max(0, b[1]), min(390, b[2]), min(844, b[3])]


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        sys.stderr.write(r.stderr[-3000:])
        raise SystemExit('ffmpeg failed')


def txt(tmp, name, s, width):
    p = os.path.join(tmp, name)
    with open(p, 'w') as f:
        f.write('\n'.join(textwrap.wrap(s, width)) if s else ' ')
    return p


def scene(tmp, shots, i, sc, out):
    sec = sc.get('sec', 4)
    cap = txt(tmp, f'c{i}.txt', sc.get('cap', ''), 26)
    sub = txt(tmp, f's{i}.txt', sc.get('sub', ''), 38)
    f = []
    if sc.get('app'):
        # a 390x844 phone screen taken at 2x (780x1688) by tests/howto/shots.mjs, with its element boxes
        AT, AH = 380, 1500
        k = AH / 1688
        aw = round(780 * k)
        ax = (W - aw) // 2
        inp = ['-loop', '1', '-t', str(sec), '-i', os.path.join(APPDIR, sc['app'] + '.png')]
        f.append(f'[1:v]scale={aw}:{AH}[shot]')
        f.append(f'[0:v][shot]overlay={ax}:{AT}[b]')
        last = 'b'
        if sc.get('hl') or sc.get('box2'):
            box = sc.get('box2') or find_box(sc['app'], sc['hl'], sc.get('nth', 0))
            bx0, by0, bx1, by1 = [v * 2 * k for v in box]
            X, Y = int(ax + bx0 - 8), int(AT + by0 - 8)
            w, h = int(bx1 - bx0 + 16), int(by1 - by0 + 16)
            f.append(f"[b]drawbox=x={X}:y={Y}:w={w}:h={h}:color={GOLD}:t=10:enable='lt(mod(t,1),0.75)'[bb]")
            last = 'bb'
        capy, suby = 80, 0
    elif sc.get('img'):
        x0, y0, x1, y1 = CROP
        inp = ['-loop', '1', '-t', str(sec), '-i', os.path.join(shots, sc['img'])]
        f.append(f'[1:v]crop={x1-x0}:{y1-y0}:{x0}:{y0},scale={(x1-x0)*SCALE}:{(y1-y0)*SCALE}[shot]')
        f.append(f'[0:v][shot]overlay={PX}:{PY}[b]')
        last = 'b'
        if sc.get('box'):
            bx0, by0, bx1, by1 = sc['box']
            X, Y = PX + (bx0 - x0) * SCALE - 8, PY + (by0 - y0) * SCALE - 8
            w, h = (bx1 - bx0) * SCALE + 16, (by1 - by0) * SCALE + 16
            f.append(f"[b]drawbox=x={X}:y={Y}:w={w}:h={h}:color={GOLD}:t=12:enable='lt(mod(t,1),0.75)'[bb]")
            last = 'bb'
        capy, suby = 90, 0
    else:
        inp = []
        last = '0:v'
        capy, suby = 820, 0
        if sc.get('crest'):
            inp = ['-loop', '1', '-t', str(sec), '-i', os.path.join(shots, 'landing.jpg')]
            f.append('[1:v]crop=150:150:170:184,scale=420:420[crest]')
            f.append(f'[0:v][crest]overlay={(W-420)//2}:260[b]')
            last = 'b'
            capy, suby = 760, 0
    def lines(text, width, font, size, y0, color, gap):
        out = []
        for k, ln in enumerate(textwrap.wrap(text or '', width)):
            lp = txt(tmp, f'l{i}_{size}_{k}.txt', ln, 999)
            out.append(f"drawtext=fontfile={font}:textfile={lp}:fontcolor={color}:fontsize={size}:x=(w-text_w)/2:y={y0 + k * gap}")
        return out, y0 + len(textwrap.wrap(text or '', width)) * gap
    cl, endy = lines(sc.get('cap', ''), 26, BOLD, 64, capy, 'white', 80)
    sl, _ = lines(sc.get('sub', ''), 38, REG, 44, max(suby if not sc.get('img') else 0, endy + 24), GOLD, 58)
    chain = ','.join(cl + sl + ['fade=t=in:st=0:d=0.15', 'format=yuv420p'])
    f.append(f"[{last}]{chain}[v]")
    cmd = ['ffmpeg', '-y', '-f', 'lavfi', '-t', str(sec), '-i', f'color=c={GREEN}:s={W}x{H}:r=30'] + inp + [
        '-filter_complex', ';'.join(f), '-map', '[v]', '-r', '30', '-c:v', 'libx264', '-preset', 'medium',
        '-crf', '20', '-pix_fmt', 'yuv420p', out]
    run(cmd)


def main():
    spec, shots, out = sys.argv[1], sys.argv[2], sys.argv[3]
    d = json.load(open(spec))
    key = os.path.splitext(os.path.basename(spec))[0]
    voice = {}
    if AUDIODIR and LINES:
        for n, (v, si, t) in enumerate(json.load(open(LINES))):
            if v == key:
                voice[si] = os.path.join(AUDIODIR, f'a{n:03d}.mp3')
    with tempfile.TemporaryDirectory() as tmp:
        parts, auds = [], []
        for i, sc in enumerate(d['scenes']):
            a = voice.get(i)
            if a:
                need = LEAD + dur(a) + TAIL
                sc['sec'] = max(sc.get('sec', 4), math.ceil(need * 10) / 10)
            sec = sc.get('sec', 4)
            p = os.path.join(tmp, f'p{i:02d}.mp4')
            scene(tmp, shots, i, sc, p)
            parts.append(p)
            w = os.path.join(tmp, f'a{i:02d}.wav')
            if a:
                run(['ffmpeg', '-y', '-i', a, '-af', f'adelay={int(LEAD*1000)}:all=1,apad', '-t', str(sec),
                     '-ar', '44100', '-ac', '2', w])
            else:
                run(['ffmpeg', '-y', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo', '-t', str(sec), w])
            auds.append(w)
        lst = os.path.join(tmp, 'list.txt')
        with open(lst, 'w') as f:
            f.writelines(f"file '{p}'\n" for p in parts)
        run(['ffmpeg', '-y', '-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', '-movflags', '+faststart', out])
        # the voice-over (or silence, where a scene has none) as one track the length of the video
        alst = os.path.join(tmp, 'alist.txt')
        with open(alst, 'w') as f:
            f.writelines(f"file '{w}'\n" for w in auds)
        wav = os.path.join(tmp, 'voice.wav')
        run(['ffmpeg', '-y', '-f', 'concat', '-safe', '0', '-i', alst, '-c', 'copy', wav])
        tmpo = out + '.a.mp4'
        run(['ffmpeg', '-y', '-i', out, '-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac',
             '-b:a', '160k', '-af', 'loudnorm=I=-16:TP=-1.5', '-shortest', '-movflags', '+faststart', tmpo])
        os.replace(tmpo, out)


if __name__ == '__main__':
    main()
