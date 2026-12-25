# Cuts game sounds out of long recordings and renders the radio voices with macOS `say`.
# usage: python3 -I tools/audio.py <folder with source wavs> <scratch folder> <project>/public/audio
import sys, wave, array, math, subprocess, os, concurrent.futures as cf
src, tmp, out = sys.argv[1:4]; R = 32000; cache = {}
def load(n):
    if n not in cache:
        w = wave.open(f'{src}/{n}.wav'); assert w.getframerate() == R and w.getnchannels() == 1 and w.getsampwidth() == 2, n
        cache[n] = array.array('h', w.readframes(w.getnframes()))
    return cache[n]
# name: (source, start s, length s, peak 0..1, loop crossfade s or 0)
CUTS = {
 'rifle1': ('m4', .7, .8, .8, 0), 'rifle2': ('m4', 5.5, .8, .8, 0), 'rifle3': ('m4', 9.0, .8, .8, 0), 'sniper': ('cal50', 1.15, 2.0, .9, 0),
 'mg1': ('wmg', .4, .8, .8, 0), 'mg2': ('wmg', 2.2, .8, .8, 0), 'mg3': ('wmg', 12.6, .8, .8, 0), 'auto': ('tmg', 6.3, .9, .85, 0), 'flak': ('tmg', 7.6, .7, .8, 0),
 'cannon1': ('cannon', 0, 2.3, .95, 0), 'cannon2': ('cannon', 2.7, 2.3, .95, 0), 'howitzer': ('mortar', 2.65, 2.6, .95, 0), 'far': ('cdist', 0, 4, .8, 0),
 'launch': ('rocket', 0, 2.4, .85, 0), 'rocket': ('rocket', .02, 1.3, .8, 0), 'blastoff': ('blastoff', 0, 8.5, .95, 0),
 'boom1': ('xm1', 0, 3, .95, 0), 'boom2': ('xl3', 0, 1.35, .95, 0), 'boom3': ('xl7', 0, 2.6, .95, 0), 'boom4': ('xl8', 0, 3.7, .95, 0), 'boomfar': ('xfar', 0, 3.6, .8, 0), 'mega': ('x8', 0, 11, 1, 0),
 'debris': ('debris', 0, 1.25, .7, 0), 'collapse': ('collapse', 0, 2.4, .9, 0), 'siren': ('siren', 0, 8, .6, 0), 'jet': ('jet', 13, 14, .9, 0), 'thunder': ('thunder', 0, 15, .8, 0),
 'click': ('key', 0, .4, .7, 0), 'static': ('radio', 2, 1.2, .5, 0),
 'track': ('tdrive', 33, 5, .7, .8), 'engine': ('idle', 20, 5, .6, .8), 'waves': ('waves', 60, 22, .7, 3), 'wind': ('wind', 40, 20, .7, 3), 'birds': ('birds', 10, 26, .7, 2),
}
SNAP = {'rifle1', 'rifle2', 'rifle3', 'sniper', 'cannon2', 'flak', 'auto', 'howitzer', 'collapse', 'far', 'boomfar'}
def cut(name):
    n, st, ln, pk, xf = CUTS[name]; s = load(n); a = int(st * R)
    if name in SNAP: # start on the shot itself: first loud sample within the next 3 s
        win = s[a:a + 3 * R]; top = max(max(win), -min(win)); assert top > 600, (name, 'silent window'); a += max(0, next(i for i, v in enumerate(win) if abs(v) > top * .4) - 160)
    x = [float(v) for v in s[a:a + int((ln + xf) * R)]]; assert len(x) > R * .1, (name, len(x))
    if xf:
        k = int(xf * R); body = x[:len(x) - k]; tail = x[len(x) - k:]
        for i in range(k): t = i / k; body[i] = body[i] * math.sqrt(t) + tail[i] * math.sqrt(1 - t)
        x = body
    else:
        f = min(len(x) // 2, int(max(.08, ln * .25) * R))
        for i in range(f): x[-1 - i] *= (i / f) ** 1.5
        for i in range(60): x[i] *= i / 60
    m = max(1, max(abs(v) for v in x)); g = pk * 32000 / m; o = array.array('h', (int(max(-32767, min(32767, v * g))) for v in x)); p = f'{tmp}/{name}.wav'
    w = wave.open(p, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes(o.tobytes()); w.close()
    r = subprocess.run(['afconvert', '-f', 'm4af', '-d', 'aac', '-b', '80000', p, f'{out}/{name}.m4a'], capture_output=True, text=True); assert r.returncode == 0, (name, r.stderr)
    # loudness of the first 100 ms against the peak shows whether the cut really starts on the shot
    h = max(abs(v) for v in x[:R // 10]) / m; return f'{name:9s} len {len(x)/R:5.2f}  srcpeak {m/32768:.3f}  head {h:.2f}'
V = {
 'welcome': ('Command link established.', 'Связь с командованием установлена.'), 'done': ('Construction complete.', 'Строительство завершено.'), 'unit': ('Unit ready.', 'Подразделение готово.'),
 'base': ('Our base is under attack.', 'Нашу базу атакуют!'), 'trucks': ('Supply trucks under attack.', 'Грузовики под обстрелом!'), 'lowpow': ('Power is low.', 'Не хватает энергии.'), 'funds': ('Insufficient supplies.', 'Недостаточно ресурсов.'),
 'build': ('Building.', 'Строим.'), 'train': ('Training.', 'Готовим.'), 'cancel': ('Cancelled.', 'Отменено.'), 'hold': ('On hold.', 'Приостановлено.'), 'lost': ('Unit lost.', 'Подразделение потеряно.'), 'blost': ('Structure lost.', 'Здание потеряно.'),
 'capture': ('Building captured.', 'Здание захвачено.'), 'warn': ('Warning. Ballistic missile launch detected.', 'Внимание! Обнаружен пуск баллистической ракеты.'),
 'recon': ('Recon flight standing by.', 'Разведка готова.'), 'strike': ('Air strike ready.', 'Авиаудар готов.'), 'para': ('Paratroopers ready.', 'Десант готов.'), 'missile': ('Missile armed.', 'Ракета готова к пуску.'),
 'win': ('Victory. The strait is ours.', 'Победа! Пролив наш.'), 'lose': ('We have lost the island.', 'Мы потерпели поражение.'), 'noplace': ('Cannot build there.', 'Здесь строить нельзя.'), 'newopt': ('New equipment available.', 'Доступна новая техника.'),
 'repair': ('Repairing.', 'Ремонт.'), 'sold': ('Structure sold.', 'Здание продано.'), 'promo': ('Unit promoted.', 'Повышение в звании.'), 'radaron': ('Radar online.', 'Радар включён.'), 'radaroff': ('Radar offline.', 'Радар отключён.'), 'enemydown': ('Enemy command destroyed.', 'Вражеский штаб уничтожен.'),
 'i_s1': ('Ready, sir.', 'Слушаю!'), 'i_s2': ('Squad here.', 'Отделение на связи.'), 'i_s3': ('Awaiting orders.', 'Жду приказа.'), 'i_m1': ('Moving out.', 'Есть!'), 'i_m2': ('On our way.', 'Выдвигаемся.'), 'i_m3': ('Roger that.', 'Так точно.'), 'i_a1': ('Engaging.', 'Атакуем!'), 'i_a2': ('Open fire!', 'Огонь!'),
 'v_s1': ('Crew standing by.', 'Экипаж готов.'), 'v_s2': ('Armour here.', 'Броня на связи.'), 'v_s3': ('Engine running.', 'Двигатель запущен.'), 'v_m1': ('Rolling.', 'Едем.'), 'v_m2': ('Copy, moving.', 'Понял, выдвигаюсь.'), 'v_m3': ('Driver, advance.', 'Вперёд!'), 'v_a1': ('Target acquired.', 'Цель вижу.'), 'v_a2': ('Gunner, fire!', 'Наводчик, огонь!'),
 'a_s1': ('Pilot here.', 'Пилот на связи.'), 'a_m1': ('Changing course.', 'Меняю курс.'), 'a_a1': ('Guns hot.', 'Захожу на цель.'), 't_s1': ('Supply truck.', 'Снабжение слушает.'), 't_m1': ('On the road.', 'Еду.'), 'e_s1': ('Engineer ready.', 'Сапёр готов.'),
}
def say(job):
    k, f = job; unit = len(k) > 2 and k[1] == '_'; voice = 'Milena' if f else {'i': 'Reed (English (US))', 'v': 'Rocko (English (US))', 'a': 'Eddy (English (US))', 't': 'Rocko (English (US))', 'e': 'Reed (English (US))'}.get(k[0], 'Daniel') if unit or f else 'Daniel'
    p = f'{tmp}/{k}_{f}.aiff'; r = subprocess.run(['say', '-v', voice, '-r', '205' if unit else '185', '-o', p, V[k][f]], capture_output=True, text=True); assert r.returncode == 0, (k, r.stderr)
    r = subprocess.run(['afconvert', '-f', 'm4af', '-d', 'aac', '-b', '40000', '-c', '1', p, f'{out}/v/{k}_{f}.m4a'], capture_output=True, text=True); assert r.returncode == 0, (k, r.stderr); return os.path.getsize(p)
if __name__ == '__main__':
    import multiprocessing as mp
    want = sys.argv[4].split(',') if len(sys.argv) > 4 else list(CUTS)
    with mp.get_context('fork').Pool(4) as pool:
        for l in pool.imap(cut, sorted(want, key=lambda n: CUTS[n][0])): print(l)
    todo = [(k, f) for k in V for f in (0, 1) if not os.path.exists(f'{out}/v/{k}_{f}.m4a')]
    with cf.ThreadPoolExecutor(6) as ex: print('voices rendered', len(list(ex.map(say, todo))), 'of', 2 * len(V))
