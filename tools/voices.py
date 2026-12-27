# The radio voices: every speaker is described in words, reads all of their lines in one take, and the take is cut at the pauses.
# So a crew always sounds like the same people. Made with Qwen3-TTS VoiceDesign (Apache 2.0) through mlx-audio (MIT), on the Mac itself.
#   1. python tools/voices.py speak <model folder> <scratch> [speaker,speaker | all] [takes] [army,army]     needs mlx-audio
#      python tools/voices.py lend <moss folder> <its tokenizer> <scratch> [speakers | all] [takes] [army,army]
#      Qwen3 knows neither Czech nor Polish. There MOSS-TTS (Apache 2.0) reads the lines in the voice of somebody whom Qwen3 has invented for
#      another army and who is not used there: the takes left over after `choose`. No real person's voice is copied anywhere.
#   2. python tools/voices.py cut <scratch>                    every line of every take on its own     needs numpy, scipy, soundfile
#   3. python tools/voices.py check <whisper folder> <scratch> a speech recogniser writes down every line: how far off is it from the text?
#   4. python tools/voices.py choose <scratch>                 for every speaker the take that is understood best (<scratch>/picks.json)
#      python tools/voices.py mend <moss folder> <its tokenizer> <scratch> <key_army,key_army> <takes>   reads doubtful lines again, then check and choose
#   5. python tools/voices.py pack <scratch> public/audio [army,army]      the chosen takes as .m4a
# Keys: announcer lines by name; unit lines <class>_<s select | m move | a attack><number>. audio.js reads how many there are from public/audio/v/lines.json.
import sys, os, json, subprocess
from voice_lines import TALK, LANG
ANN = [('welcome', 'Command link established.', 'Связь с командованием установлена.'), ('done', 'Construction complete.', 'Строительство завершено.'), ('unit', 'Unit ready.', 'Подразделение готово.'), ('base', 'Our base is under attack!', 'Нашу базу атакуют!'), ('trucks', 'Supply trucks under attack!', 'Грузовики под обстрелом!'), ('lowpow', 'Power is low.', 'Не хватает энергии.'), ('funds', 'Insufficient supplies.', 'Недостаточно ресурсов.'), ('build', 'Building.', 'Начинаем строительство.'), ('train', 'Training.', 'Идёт подготовка.'), ('cancel', 'Cancelled.', 'Отменено.'), ('hold', 'On hold.', 'Приостановлено.'), ('lost', 'Unit lost.', 'Подразделение потеряно.'), ('blost', 'Structure lost.', 'Здание потеряно.'), ('capture', 'Building captured.', 'Здание захвачено.'), ('warn', 'Warning! Ballistic missile launch detected.', 'Внимание! Обнаружен пуск баллистической ракеты.'), ('recon', 'Recon flight standing by.', 'Разведка готова.'), ('strike', 'Air strike ready.', 'Авиаудар готов.'), ('para', 'Paratroopers ready.', 'Десант готов.'), ('missile', 'Missile armed.', 'Ракета готова к пуску.'), ('win', 'Victory. The strait is ours.', 'Победа! Пролив наш.'), ('lose', 'We have lost the island.', 'Мы потерпели поражение.'), ('noplace', 'Cannot build there.', 'Здесь строить нельзя.'), ('newopt', 'New equipment available.', 'Доступна новая техника.'), ('repair', 'Repairing.', 'Начинаем ремонт.'), ('sold', 'Structure sold.', 'Здание продано.'), ('promo', 'Unit promoted.', 'Повышение в звании.'), ('radaron', 'Radar online.', 'Радар включён.'), ('radaroff', 'Radar offline.', 'Радар отключён.'), ('enemydown', 'Enemy command destroyed.', 'Вражеский штаб уничтожен.')]
RADIO = {'en': ' Speaks over a military field radio in 1985, close to the microphone, short clipped phrases with a clear pause after each one.', 'ru': ' Говорит по армейской рации, близко к микрофону, короткими рублеными фразами, после каждой фразы чёткая пауза.'}
SPEAKERS = {
 'ann': (('A composed American woman in her thirties, a command centre operator. Low, cool, precise voice, serious and authoritative, neutral accent, no smile.', 'Советский военный диктор, мужчина лет пятидесяти. Низкий, торжественный, суровый голос, чёткая дикция, без улыбки.'), ANN),
 'i1': (('A battle-hardened American infantry sergeant in his forties. Rough, gravelly, low voice, gruff and tired, barks orders; the lines with an exclamation mark are shouted in combat.', 'Советский сержант пехоты, мужчина лет тридцати пяти. Грубый хриплый прокуренный голос, усталый и жёсткий; фразы с восклицательным знаком он кричит в бою.'), [
  ('i_s1', 'Ready, sir.', 'Слушаю.'), ('i_s2', 'Squad here.', 'Отделение на связи.'), ('i_s3', 'What do you need?', 'Что надо, командир?'), ('i_s4', 'Locked and loaded.', 'Автоматы заряжены.'), ('i_m1', 'Moving out.', 'Выдвигаемся.'), ('i_m2', 'Keep low, keep moving.', 'Пригнись, и вперёд.'), ('i_m3', 'Double time!', 'Бегом, марш!'), ('i_a1', 'Open fire!', 'Огонь!'), ('i_a2', 'Contact front!', 'Противник впереди!'), ('i_a3', 'Take them down!', 'Бей их, ребята!')]),
 'i2': (('A young American soldier, about twenty, a private. Tense, breathless, slightly nervous voice, Midwestern accent; the lines with an exclamation mark are shouted in combat.', 'Молодой советский солдат, рядовой, лет двадцати. Напряжённый звонкий голос, запыхался, немного волнуется; фразы с восклицательным знаком он кричит в бою.'), [
  ('i_s5', 'Rifles ready.', 'Стрелки готовы.'), ('i_s6', 'Go ahead, sir.', 'Слушаю, товарищ командир.'), ('i_s7', 'Awaiting orders.', 'Жду приказа.'), ('i_m4', 'Yes, sir!', 'Так точно!'), ('i_m5', 'On our way.', 'Уже идём.'), ('i_m6', 'Got it, heading there now.', 'Понял, бежим.'), ('i_a4', 'Enemy in sight!', 'Вижу врага!'), ('i_a5', 'Covering fire!', 'Прикрываю!'), ('i_a6', 'Engaging!', 'Вступаем в бой!')]),
 'v': (('A gruff middle-aged American tank commander. Deep, hoarse, gravelly voice raised over the roar of the engine, calm and battle-hardened; the lines with an exclamation mark are shouted orders.', 'Командир советского танка, мужчина лет сорока. Низкий хриплый прокуренный голос, перекрикивает рёв двигателя; фразы с восклицательным знаком он резко выкрикивает как приказ.'), [
  ('v_s1', 'Crew standing by.', 'Экипаж готов.'), ('v_s2', 'Armour here.', 'Броня на связи.'), ('v_s3', 'Engine running.', 'Двигатель запущен.'), ('v_s4', 'Commander here, go ahead.', 'Командир машины, слушаю.'), ('v_s5', 'Gun is loaded.', 'Орудие заряжено.'), ('v_m1', 'Rolling.', 'Поехали.'), ('v_m2', 'Copy, moving.', 'Понял, выполняю.'), ('v_m3', 'Driver, advance.', 'Механик, вперёд.'), ('v_m4', 'Full throttle!', 'Полный газ!'), ('v_a1', 'Target acquired!', 'Цель вижу!'), ('v_a2', 'Gunner, fire!', 'Наводчик, огонь!'), ('v_a3', 'Load armour piercing!', 'Бронебойным, заряжай!'), ('v_a4', 'Hit them hard!', 'Дави их!')]),
 'g': (('An American artillery officer in his fifties. Dry, loud, clipped baritone, very disciplined, used to shouting over guns; the lines with an exclamation mark are shouted fire commands.', 'Советский офицер артиллерии, мужчина лет пятидесяти. Сухой громкий командный баритон, привык перекрикивать орудия; фразы с восклицательным знаком он выкрикивает как команды.'), [
  ('g_s1', 'Battery ready.', 'Батарея готова.'), ('g_s2', 'Fire control here.', 'Управление огнём, слушаю.'), ('g_s3', 'Guns laid and waiting.', 'Орудия наведены.'), ('g_m1', 'Displacing.', 'Меняем позицию.'), ('g_m2', 'Moving to new position.', 'Следуем на новый рубеж.'), ('g_m3', 'Pack it up, move.', 'Сворачиваемся, поехали.'), ('g_a1', 'Fire mission!', 'По цели, беглый огонь!'), ('g_a2', 'Rounds away!', 'Залп!'), ('g_a3', 'Shot, over!', 'Выстрел!')]),
 'a': (('An American attack helicopter pilot in his thirties. Relaxed, dry, confident Southern drawl, speaking through an oxygen mask microphone, never raises his voice.', 'Советский вертолётчик, мужчина лет тридцати. Спокойный уверенный немного насмешливый голос, говорит через шлемофон, не повышает голоса.'), [
  ('a_s1', 'Pilot here.', 'Пилот на связи.'), ('a_s2', 'On station.', 'Нахожусь в квадрате.'), ('a_s3', 'Fuel and weapons are good.', 'Топливо в норме, боекомплект полный.'), ('a_m1', 'Changing course.', 'Меняю курс.'), ('a_m2', 'Copy, new heading.', 'Понял, иду на точку.'), ('a_m3', 'Coming around.', 'Разворачиваюсь.'), ('a_a1', 'Guns hot.', 'Захожу на цель.'), ('a_a2', 'Rolling in.', 'Атакую.'), ('a_a3', 'I have the target.', 'Цель захвачена.')]),
 't': (('An American army truck driver in his forties. Grumpy, nasal, bored New York voice, a cigarette in the corner of his mouth.', 'Водитель советского армейского грузовика, мужчина лет сорока пяти. Ворчливый, усталый, сиплый голос, простой мужик.'), [
  ('t_s1', 'Supply truck.', 'Снабжение слушает.'), ('t_s2', 'Yeah, what is it?', 'Ну, чего там?'), ('t_s3', 'Cargo is tied down.', 'Груз закреплён.'), ('t_m1', 'On the road.', 'Еду.'), ('t_m2', 'Another load coming up.', 'Везу, везу.'), ('t_m3', 'Keep that road clear.', 'Дорогу освободите.')]),
 'e': (('A British army engineer in his thirties. Quick, clever, matter-of-fact voice, Northern English accent.', 'Советский военный инженер, мужчина лет тридцати. Быстрый, деловитый, умный голос.'), [
  ('e_s1', 'Engineer here.', 'Инженер на месте.'), ('e_s2', 'What needs fixing?', 'Что чинить?'), ('e_s3', 'Tools are packed.', 'Инструмент при мне.'), ('e_m1', 'I am on it.', 'Сделаем.'), ('e_m2', 'Mind the wires.', 'Осторожно, провода.'), ('e_m3', 'Heading over.', 'Иду туда.')]),
}
RADIO['de'] = ' Spricht über ein Feldfunkgerät, nah am Mikrofon, in kurzen, knappen Sätzen, mit einer deutlichen Pause nach jedem Satz.'
RADIO['fr'] = " Parle dans une radio de campagne, près du micro, en phrases courtes et sèches, avec une pause nette après chaque phrase."
LANG.update({0: 'english', 1: 'russian'}); ARMIES = sorted(LANG); CODE = {'english': 'en', 'russian': 'ru', 'german': 'de', 'french': 'fr'}
def lines(sp, f): K = SPEAKERS[sp][1]; return [(l[0], l[1 + f]) for l in K] if f < 2 else list(zip([l[0] for l in K], TALK[f][sp][1].split('|')))
def about(sp, f): return SPEAKERS[sp][0][f] if f < 2 else TALK[f][sp][0]
def chunks(sp, f): L = lines(sp, f); n = max(1, round(len(L) / 10)); return [L[i * len(L) // n:(i + 1) * len(L) // n] for i in range(n)]  # a take of ten lines keeps its voice and its pace
def speak(model, out, who, takes, armies=(0, 1)):
    import numpy as np, soundfile as sf, mlx.core as mx, time
    from mlx_audio.tts.utils import load_model
    os.makedirs(out, exist_ok=True); m = load_model(model)
    for t in range(takes):
        for sp in who:
            for f in armies:
                for c, L in enumerate(chunks(sp, f)):
                    p = f'{out}/{sp}_{f}_{c}_{t}.wav'
                    if os.path.exists(p): continue
                    t0 = time.time(); mx.random.seed(1000 + t * 77 + f); g = m.generate_voice_design(text='\n\n'.join(x for _, x in L), language=LANG[f], instruct=about(sp, f) + RADIO[CODE[LANG[f]]]); a = np.concatenate([np.array(r.audio) for r in g]); sf.write(p, a, m.sample_rate); print(os.path.basename(p), len(L), 'lines', round(len(a) / m.sample_rate, 1), 's in', round(time.time() - t0, 1), flush=True)
# whose left-over voice speaks for whom: {army: {speaker: army of the lender}}
LEND = {3: {'ann': 6, 'i1': 5, 'i2': 4, 'v': 4, 'g': 5, 'a': 6, 't': 5, 'e': 4}, 7: {'ann': 5, 'i1': 6, 'i2': 5, 'v': 5, 'g': 4, 'a': 5, 't': 6, 'e': 6}}
def lend(model, tok, d, who, takes, armies):
    import numpy as np, soundfile as sf, mlx.core as mx, time
    from mlx_audio.tts import load
    m = load(model, lazy=True); codes = {}; used = json.load(open(d + '/used.json'))  # {"speaker_army": take used there}, written by choose
    for sp in who:
        for f in armies:
            o = LEND[f][sp]; left = used['rank'][f'{sp}_{o}'][1:]; left = [t for t in left if used['off'][f'{sp}_{o}'][str(t)] < .15] or left[:1]  # somebody who mumbles is no model
            for t in range(takes):
                for c, L in enumerate(chunks(sp, f)):
                    p = f'{d}/{sp}_{f}_{c}_{t}.wav'
                    if os.path.exists(p): continue
                    t0 = time.time(); mx.random.seed(500 + t * 31 + f); txt = ' [pause 0.9s] '.join(x for _, x in L); most = int(12.5 * (sum(len(x) for _, x in L) * .085 + len(L) * 1.6 + 3))
                    src = f'{d}/{sp}_{o}_0_{left[t % len(left)]}.wav'
                    if src not in codes: codes[src] = m.encode_reference_audio(src, num_quantizers=m.config.n_vq, source=tok); mx.eval(codes[src])
                    r = next(m.generate(text=txt, language=LANG[f].capitalize(), max_tokens=most, prompt_audio_codes=codes[src], audio_tokenizer_source=tok)); a = np.array(r.audio).squeeze(); a = a.mean(0 if a.shape[0] < a.shape[-1] else 1) if a.ndim > 1 else a
                    sf.write(p, a, r.sample_rate); print(os.path.basename(p), 'voice of', o, left[t % len(left)], round(len(a) / r.sample_rate, 1), 's in', round(time.time() - t0, 1), flush=True); mx.clear_cache()
def mend(model, tok, d, keys, takes):  # single lines that did not come out, each read on its own in the voice of that speaker: takes 20, 21 ...
    import numpy as np, soundfile as sf, mlx.core as mx
    from mlx_audio.tts import load
    m = load(model, lazy=True); used = json.load(open(d + '/used.json')); codes = {}
    for sp in SPEAKERS:
        for f in LEND:
            for k, txt in lines(sp, f):
                if f'{k}_{f}' not in keys: continue
                o = LEND[f][sp]; left = [t for t in used['rank'][f'{sp}_{o}'][1:] if used['off'][f'{sp}_{o}'][str(t)] < .15] or used['rank'][f'{sp}_{o}'][1:2]; src = f"{d}/{sp}_{o}_0_{left[used['take'][f'{sp}_{f}'] % 10 % len(left)]}.wav"
                if src not in codes: codes[src] = m.encode_reference_audio(src, num_quantizers=m.config.n_vq, source=tok); mx.eval(codes[src])
                for t in range(takes):
                    mx.random.seed(900 + t); r = next(m.generate(text=txt, language=LANG[f].capitalize(), max_tokens=int(12.5 * (len(txt) * .085 + 1.3)), prompt_audio_codes=codes[src], audio_tokenizer_source=tok)); a = np.array(r.audio).squeeze(); a = a.mean(0 if a.shape[0] < a.shape[-1] else 1) if a.ndim > 1 else a; sr = r.sample_rate
                    e = np.convolve(a ** 2, np.ones(sr // 50) / (sr // 50), 'same') ** .5; on = np.flatnonzero(e > .03 * e.max()); a = a[max(0, on[0] - sr // 30):on[-1] + sr // 14]; sf.write(f'{d}/cut/{k}_{f}_{20 + t}.wav', level(a, sr), sr); print(k, f, 20 + t, round(len(a) / sr, 1), 's', flush=True)
def plain(t): import re, unicodedata; return ' '.join(re.sub(r'[^\w ]', ' ', unicodedata.normalize('NFC', t.lower()).replace('ß', 'ss')).split())
def off(a, b):  # share of letters that differ
    a, b = plain(a).replace(' ', ''), plain(b).replace(' ', ''); r = list(range(len(b) + 1))
    for i, x in enumerate(a):
        q = [i + 1]
        for j, y in enumerate(b): q.append(min(r[j] + (x != y), r[j + 1] + 1, q[-1] + 1))
        r = q
    return r[-1] / max(1, len(a))
def check(model, d):  # <scratch>/heard.json: {"key_side_take": [how far off, what was heard]}
    import glob, numpy as np, soundfile as sf
    from math import gcd
    from scipy.signal import resample_poly
    from mlx_audio.stt import load
    m = load(model); p = d + '/heard.json'; H = json.load(open(p)) if os.path.exists(p) else {}; T = {f'{k}_{f}': x for sp in SPEAKERS for f in ARMIES for k, x in lines(sp, f)}
    for i, w in enumerate(sorted(glob.glob(d + '/cut/*.wav'))):
        n = os.path.basename(w)[:-4]
        if n in H: continue
        key, t = n.rsplit('_', 1); x, sr = sf.read(w); g = gcd(sr, 16000); x = np.pad(resample_poly(x, 16000 // g, sr // g), 6400).astype(np.float32); r = m.generate(x, language={'czech': 'cs', 'polish': 'pl', **CODE}[LANG[int(key.rsplit('_', 1)[1])]], verbose=False).text.strip(); H[n] = [round(off(T[key], r), 2), r]
        if i % 50 == 0: json.dump(H, open(p, 'w'), ensure_ascii=False); print(i, n, H[n], flush=True)
    json.dump(H, open(p, 'w'), ensure_ascii=False)
def choose(d):  # one take per speaker, so that everybody keeps their voice; a line that went wrong there comes from the next best take
    H = json.load(open(d + '/heard.json')); picks = {}; used = {'take': {}, 'rank': {}, 'off': {}}
    for sp in SPEAKERS:
        for f in ARMIES:
            K = [k for k, _ in lines(sp, f)]; T = sorted({int(n.rsplit('_', 1)[1]) for k in K for n in H if n.startswith(f'{k}_{f}_')})
            if not T: continue
            s = {t: sum(min(1, H.get(f'{k}_{f}_{t}', [1])[0]) for k in K) / len(K) for t in T}; R = sorted(T, key=s.get); used['take'][f'{sp}_{f}'] = R[0]; used['rank'][f'{sp}_{f}'] = R; used['off'][f'{sp}_{f}'] = s; bad = []
            for k in K:
                e = {t: H.get(f'{k}_{f}_{t}', [1])[0] for t in R}; b = R[0] if e[R[0]] <= .28 else min(R, key=lambda t: (e[t] + (.15 if t != R[0] else 0))); picks[f'{k}_{f}'] = b
                if e[b] > .28: bad.append(f'{k}: {H.get(f"{k}_{f}_{b}", [0, "-"])[1]}')
            print(sp, f, 'take', R[0], {t: round(s[t], 2) for t in R}, 'other takes for', sum(picks[f'{k}_{f}'] != R[0] for k in K), 'doubtful', bad)
    json.dump(picks, open(d + '/picks.json', 'w')); json.dump(used, open(d + '/used.json', 'w'))
def split(x, sr, L, loud=0):  # cut a take into its lines: the pauses whose lengths and places fit the length of the text best. loud: trust long pauses more than the length of the text
    import numpy as np
    w = sr // 100; q = 20 * np.log10(np.sqrt((x[:len(x) // w * w].reshape(-1, w) ** 2).mean(1)) / np.sqrt(np.percentile(x ** 2, 99)) + 1e-6); on = np.flatnonzero(q > -34); a, b = on[0], on[-1] + 1; G = []; s = None
    for i in range(a, b):
        if q[i] < -30: s = i if s is None else s
        elif s is not None:
            if i - s >= 4: G.append((s, i))
            s = None
    G = [(a, a)] + G + [(b, b)]; W = [len(t) + 5 for t in L]; per = (b - a) / sum(W); n = len(L); best = {(0, 0): (0., None)}  # best[(lines read, pause number)] = score, where from
    for k in range(1, n + 1):
        for j in range(k, len(G)):
            if (j == len(G) - 1) != (k == n): continue
            c = [(best[(k - 1, i)][0] - 2.2 * abs(np.log(max(1, G[j][0] - G[i][1]) / (W[k - 1] * per * .85))) + (min(3.5 if loud else 1.6, np.log((G[j][1] - G[j][0]) / 6)) * (5 if loud else 2.2) if k < n else 0), i) for i in range(k - 1, j) if (k - 1, i) in best]
            if c: best[(k, j)] = max(c)
    out = []; j = len(G) - 1
    if (n, j) not in best: return None
    for k in range(n, 0, -1): i = best[(k, j)][1]; out.append((max(0, G[i][1] - 3) * w, min(len(x), (G[j][0] + 7) * w))); j = i
    return out[::-1]
def level(x, sr):
    import numpy as np
    from scipy.signal import butter, sosfilt
    y = sosfilt(butter(2, 90, 'highpass', fs=sr, output='sos'), x); h = int(.35 * sr); e = max((y[i:i + h] ** 2).mean() for i in range(0, max(1, len(y) - h), h // 5)) ** .5; y = y * (.16 / e); y = np.tanh(y * 1.15) / 1.15 * .95  # equal loudness, soft top
    y[:int(.008 * sr)] *= np.linspace(0, 1, int(.008 * sr)); m = min(len(y), int(.05 * sr)); y[-m:] *= np.linspace(1, 0, m) ** 2; return y
def cut(d):  # every line of every take into <scratch>/cut/<key>_<side>_<take>.wav, levelled and trimmed
    import glob, numpy as np, soundfile as sf
    os.makedirs(d + '/cut', exist_ok=True); n = 0
    for p in sorted(glob.glob(d + '/*.wav')):
        sp, f, c, t = os.path.basename(p)[:-4].split('_'); L = chunks(sp, int(f))[int(c)]; x, sr = sf.read(p); x = x if x.ndim < 2 else x.mean(1); done = []
        for way in (0, 1):  # two ways to cut, as takes t and t + 10; choose() finds out which one was right
          r = split(x, sr, [q for _, q in L], way)
          if not r: print('no fit', p); continue
          if r in done: continue
          done.append(r)
          for (k, _), (a, b) in zip(L, r):
              y = level(x[a:b], sr); sf.write(f'{d}/cut/{k}_{f}_{int(t) + way * 10}.wav', y, sr); n += 1
    print(n, 'lines cut')
def pack(d, out, armies):  # the chosen take of every line (<scratch>/picks.json: {"key_side": take}, otherwise the first) as .m4a, and the number of lines per kind
    pk = json.load(open(d + '/picks.json')) if os.path.exists(d + '/picks.json') else {}; os.makedirs(out + '/v', exist_ok=True); n = {}
    for sp in SPEAKERS:
        for k, *_ in SPEAKERS[sp][1]:
            if '_' in k: n[k[:3]] = n.get(k[:3], 0) + 1
            for f in armies: subprocess.run(['afconvert', '-f', 'm4af', '-d', 'aac', '-b', '64000', '-c', '1', '-r', '127', f'{d}/cut/{k}_{f}_{pk.get(f"{k}_{f}", 0)}.wav', f'{out}/v/{k}_{f}.m4a'], check=True)
    json.dump(n, open(out + '/v/lines.json', 'w')); print(n)
if __name__ == '__main__':
    what = sys.argv[1]
    if what == 'speak': speak(sys.argv[2], sys.argv[3], list(SPEAKERS) if len(sys.argv) < 5 or sys.argv[4] == 'all' else sys.argv[4].split(','), int(sys.argv[5]) if len(sys.argv) > 5 else 3, [int(q) for q in sys.argv[6].split(',')] if len(sys.argv) > 6 else (0, 1))
    if what == 'cut': cut(sys.argv[2])
    who = lambda i: list(SPEAKERS) if len(sys.argv) <= i or sys.argv[i] == 'all' else sys.argv[i].split(','); arm = lambda i, o: [int(q) for q in sys.argv[i].split(',')] if len(sys.argv) > i else o
    if what == 'lend': lend(sys.argv[2], sys.argv[3], sys.argv[4], who(5), int(sys.argv[6]) if len(sys.argv) > 6 else 3, arm(7, sorted(LEND)))
    if what == 'mend': mend(sys.argv[2], sys.argv[3], sys.argv[4], sys.argv[5].split(','), int(sys.argv[6]))
    if what == 'check': check(sys.argv[2], sys.argv[3])
    if what == 'choose': choose(sys.argv[2])
    if what == 'pack': pack(sys.argv[2], sys.argv[3], arm(4, ARMIES))
