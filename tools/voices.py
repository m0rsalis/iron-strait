# The radio voices: every speaker is described in words, reads all of their lines in one take, and the take is cut at the pauses.
# So a crew always sounds like the same people. Made with Qwen3-TTS VoiceDesign (Apache 2.0) through mlx-audio (MIT), on the Mac itself.
#   1. python tools/voices.py speak <model folder> <scratch> [speaker,speaker | all] [takes]     needs mlx-audio
#   2. python tools/voices.py cut <scratch>                    every line of every take on its own     needs numpy, scipy, soundfile
#   3. python tools/voices.py pack <scratch> public/audio      the chosen takes (<scratch>/picks.json) as .m4a
# Keys: announcer lines by name; unit lines <class>_<s select | m move | a attack><number>. audio.js reads how many there are from public/audio/v/lines.json.
import sys, os, json, subprocess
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
def lines(sp, f): return [(l[0], l[1 + f]) for l in SPEAKERS[sp][1]]
def chunks(sp, f): L = lines(sp, f); n = max(1, round(len(L) / 10)); return [L[i * len(L) // n:(i + 1) * len(L) // n] for i in range(n)]  # a take of ten lines keeps its voice and its pace
def speak(model, out, who, takes):
    import numpy as np, soundfile as sf, mlx.core as mx, time
    from mlx_audio.tts.utils import load_model
    os.makedirs(out, exist_ok=True); m = load_model(model)
    for t in range(takes):
        for sp in who:
            for f in (0, 1):
                for c, L in enumerate(chunks(sp, f)):
                    p = f'{out}/{sp}_{f}_{c}_{t}.wav'
                    if os.path.exists(p): continue
                    t0 = time.time(); mx.random.seed(1000 + t * 77 + f); g = m.generate_voice_design(text='\n\n'.join(x for _, x in L), language=['english', 'russian'][f], instruct=SPEAKERS[sp][0][f] + RADIO[['en', 'ru'][f]]); a = np.concatenate([np.array(r.audio) for r in g]); sf.write(p, a, m.sample_rate); print(os.path.basename(p), len(L), 'lines', round(len(a) / m.sample_rate, 1), 's in', round(time.time() - t0, 1), flush=True)
def split(x, sr, L):  # cut a take into its lines: the pauses whose lengths and places fit the length of the text best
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
            c = [(best[(k - 1, i)][0] - 2.2 * abs(np.log(max(1, G[j][0] - G[i][1]) / (W[k - 1] * per * .85))) + (min(1.6, np.log((G[j][1] - G[j][0]) / 6)) * 2.2 if k < n else 0), i) for i in range(k - 1, j) if (k - 1, i) in best]
            if c: best[(k, j)] = max(c)
    out = []; j = len(G) - 1
    if (n, j) not in best: return None
    for k in range(n, 0, -1): i = best[(k, j)][1]; out.append((max(0, G[i][1] - 3) * w, min(len(x), (G[j][0] + 7) * w))); j = i
    return out[::-1]
def cut(d):  # every line of every take into <scratch>/cut/<key>_<side>_<take>.wav, levelled and trimmed
    import glob, numpy as np, soundfile as sf
    from scipy.signal import butter, sosfilt
    os.makedirs(d + '/cut', exist_ok=True); n = 0
    for p in sorted(glob.glob(d + '/*.wav')):
        sp, f, c, t = os.path.basename(p)[:-4].split('_'); L = chunks(sp, int(f))[int(c)]; x, sr = sf.read(p); r = split(x, sr, [q for _, q in L])
        if not r: print('no fit', p); continue
        for (k, _), (a, b) in zip(L, r):
            y = sosfilt(butter(2, 90, 'highpass', fs=sr, output='sos'), x[a:b]); h = int(.35 * sr); e = max((y[i:i + h] ** 2).mean() for i in range(0, max(1, len(y) - h), h // 5)) ** .5; y = y * (.16 / e); y = np.tanh(y * 1.15) / 1.15 * .95  # equal loudness, soft top
            y[:int(.008 * sr)] *= np.linspace(0, 1, int(.008 * sr)); m = min(len(y), int(.05 * sr)); y[-m:] *= np.linspace(1, 0, m) ** 2; sf.write(f'{d}/cut/{k}_{f}_{t}.wav', y, sr); n += 1
    print(n, 'lines cut')
def pack(d, out):  # the chosen take of every line (<scratch>/picks.json: {"key_side": take}, otherwise the first) as .m4a, and the number of lines per kind
    pk = json.load(open(d + '/picks.json')) if os.path.exists(d + '/picks.json') else {}; os.makedirs(out + '/v', exist_ok=True); n = {}
    for sp in SPEAKERS:
        for k, *_ in SPEAKERS[sp][1]:
            if '_' in k: n[k[:3]] = n.get(k[:3], 0) + 1
            for f in '01': subprocess.run(['afconvert', '-f', 'm4af', '-d', 'aac', '-b', '64000', '-c', '1', '-r', '127', f'{d}/cut/{k}_{f}_{pk.get(k + "_" + f, 0)}.wav', f'{out}/v/{k}_{f}.m4a'], check=True)
    json.dump(n, open(out + '/v/lines.json', 'w')); print(n)
if __name__ == '__main__':
    what = sys.argv[1]
    if what == 'speak': speak(sys.argv[2], sys.argv[3], list(SPEAKERS) if len(sys.argv) < 5 or sys.argv[4] == 'all' else sys.argv[4].split(','), int(sys.argv[5]) if len(sys.argv) > 5 else 3)
    if what == 'cut': cut(sys.argv[2])
    if what == 'pack': pack(sys.argv[2], sys.argv[3])
