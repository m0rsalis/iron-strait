// What a missile leaves behind, by its size: a soldier's rocket is a thin streak, an anti-ship missile a roaring white column.
// w: how wide the smoke gets, a: how thick it is, t: how long it hangs (seconds), f: length of the flame behind it, blast: how hard it kicks dust and
// smoke out backwards when it leaves (0: fired from an aircraft or a tube, no ground near it)
const small = { w: .85, a: .24, t: 1.0, f: 1.5, blast: .3 }, post = { w: 1.0, a: .28, t: 1.4, f: 1.9, blast: .55 }, heavy = { w: 1.35, a: .42, t: 2.0, f: 2.9, blast: .9 }, air = { w: 1.05, a: .28, t: 1.4, f: 2.2, blast: 0 };
// a rocket of a whole salvo: the white ropes it draws hang over the field until the last one is away. d: metres between two puffs, c: how bright; a above 2: lit by the sun like dust
const salvo = { w: 2.1, a: 2.25, t: 3.4, f: 3.0, blast: 1.25, d: .9, c: 1.5 };
export const BY = { at: small, manpad: small, rbs: small, atgm: post, atEmp: post, tow: post, towF: { ...post, w: 1.15, blast: .75 }, sam: heavy, samN: heavy, granit: { w: 2.0, a: .60, t: 3.2, f: 5.2, blast: 0 }, abm: { w: 1.6, a: .55, t: 2.8, f: 3.8, blast: .9 }, ssm: { w: 1.9, a: .62, t: 3.0, f: 4.4, blast: 1.15 }, agm: { ...air, w: 1.2, f: 2.6 }, as30: { ...air, w: 1.1, f: 2.4 }, aam: air, heli: { ...air, w: .95, f: 1.8 }, sneb: { ...air, w: .85, a: .22, t: 1.0, f: 1.5 }, flame: { ...small, f: 1.8 }, asroc: { ...post, blast: .5 }, mlrs: salvo, tos: salvo };
export const plumeOf = (w) => BY[w] || small;
