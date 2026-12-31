// Süper XOX motoru: kurallar + arama. Hem sayfa hem Worker hem test kullanır.
(g => {
'use strict';
const UC = [7, 56, 448, 73, 146, 292, 273, 84], TAM = 511, KAZ = new Uint8Array(512), SAY = new Uint8Array(512);
for (let m = 0; m < 512; m++) { KAZ[m] = UC.some(u => (m & u) === u) ? 1 : 0; SAY[m] = m.toString(2).replace(/0/g, '').length; }
// konum: a[0..8] X, a[9..17] O küçük tahtalar; B[0], B[1] alınan tahtalar, B[2] berabere; n: zorunlu tahta ya da -1; s: sıra 0/1; w: -1 sürüyor, 0/1 kazanan, 2 berabere
const yeni = () => ({ a: new Uint16Array(18), B: [0, 0, 0], n: -1, s: 0, w: -1 });
const kopya = p => ({ a: p.a.slice(), B: p.B.slice(), n: p.n, s: p.s, w: p.w });
const kapali = (p, t) => (p.B[0] | p.B[1] | p.B[2]) >> t & 1;
const tahtalar = p => p.w >= 0 ? [] : p.n >= 0 ? [p.n] : [0, 1, 2, 3, 4, 5, 6, 7, 8].filter(t => !kapali(p, t));
function hamleler(p) { const r = []; for (const t of tahtalar(p)) { const d = p.a[t] | p.a[9 + t]; for (let k = 0; k < 9; k++) if (!(d >> k & 1)) r.push(t * 9 + k); } return r; }
function oyna(p, h) { const t = h / 9 | 0, k = h % 9, i = p.s * 9 + t; p.a[i] |= 1 << k;
  if (KAZ[p.a[i]]) { p.B[p.s] |= 1 << t; if (KAZ[p.B[p.s]]) p.w = p.s; } else if ((p.a[t] | p.a[9 + t]) === TAM) p.B[2] |= 1 << t;
  if (p.w < 0 && (p.B[0] | p.B[1] | p.B[2]) === TAM) p.w = 2;
  p.n = kapali(p, k) ? -1 : k; p.s ^= 1; return p; }
const YER = [3, 2, 3, 2, 4, 2, 3, 2, 3], TEH = new Int8Array(512 * 512); // TEH: m sahibi, r rakip -> boşta tamamlanacak üçlü sayısı*3 + kurulabilir üçlü
for (let m = 0; m < 512; m++) for (let r = 0; r < 512; r++) if (!(m & r)) { let v = 0; for (const u of UC) if (!(u & r)) { const c = SAY[u & m]; v += c === 2 ? 6 : c === 1 ? 1 : 0; } for (let i = 0; i < 9; i++) if (m >> i & 1) v += YER[i] * .5; TEH[m * 512 + r] = v; }
const DUR = { d: 4, sac: 0, kose: 0, orta: 0, kapma: 1, yolla: 1 };
function deger(p, K) { // sıradaki oyuncu gözünden
  const s = p.s, r = s ^ 1, bs = p.B[s], br = p.B[r], bt = p.B[2]; let v = 0;
  const ks = br | bt, kr = bs | bt;
  for (const u of UC) { if (!(u & ks)) { const c = SAY[u & bs]; v += c === 2 ? 60 : c === 1 ? 14 : 2; } if (!(u & kr)) { const c = SAY[u & br]; v -= c === 2 ? 60 : c === 1 ? 14 : 2; } }
  for (let t = 0; t < 9; t++) { if (bs >> t & 1) v += (18 + YER[t] * 4) * K.kapma; else if (br >> t & 1) v -= 18 + YER[t] * 4; else if (!(bt >> t & 1)) { const a = p.a[s * 9 + t], b = p.a[r * 9 + t], on = .5 + YER[t] * .2; v += (TEH[a * 512 + b] - TEH[b * 512 + a]) * on; } }
  if (p.n < 0) v += 14 * K.yolla;
  return v; }
let bitis = 0, dugum = 0;
function ara(p, d, al, be, K, ust) { if (p.w >= 0) return p.w === 2 ? 0 : -(10000 + d); if (d <= 0) return deger(p, K); if ((++dugum & 1023) === 0 && Date.now() > bitis) throw 0;
  const H = hamleler(p); if (d > 1) { const s = p.s; H.sort((x, y) => sir(p, y, s) - sir(p, x, s)); }
  let en = -1e9; for (const h of H) { const v = -ara(oyna(kopya(p), h), d - 1, -be, -al, K); if (v > en) en = v; if (v > al) al = v; if (al >= be) break; } return en; }
function sir(p, h, s) { const t = h / 9 | 0, k = h % 9, m = p.a[s * 9 + t] | 1 << k, r = p.a[(s ^ 1) * 9 + t]; return (KAZ[m] ? 50 : 0) + (KAZ[r | 1 << k] ? 14 : 0) - (kapali(p, k) ? 20 : 0) + YER[k]; }
// bütün hamlelere puan ver (derinleşerek, süre dolunca son tam derinlik)
function puanla(p, K = DUR, ms = 400, tam) { const H = hamleler(p); bitis = Date.now() + ms; let L = H.map(h => ({ h, v: 0 })), der = 0;
  const N = SAY[p.B[0] | p.B[1] | p.B[2]], ek = N > 4 ? 2 : N > 2 ? 1 : 0;
  for (let d = 1; d <= K.d + (K.d > 2 ? ek : 0); d++) { try { const Y = []; let al = -1e9; L.sort((x, y) => y.v - x.v); for (const { h } of L) { const v = -ara(oyna(kopya(p), h), d - 1, -1e9, tam ? 1e9 : -al + 12, K); Y.push({ h, v }); if (v > al) al = v; } L = Y; der = d; } catch (e) { if (e !== 0) throw e; break; } if (Math.max(...L.map(x => x.v)) > 9000) break; }
  L.sort((x, y) => y.v - x.v); L.der = der; return L; }
function sec(p, K, ms, rast = Math.random) { const H = hamleler(p); if (H.length === 81) return H[rast() * 81 | 0]; if (rast() < (K.dalgin || 0)) return H[rast() * H.length | 0];
  const L = puanla(p, K, ms); let en = null, ev = -1e9; for (const { h, v } of L) { const k = h % 9, w = v + (k !== 4 && k % 2 === 0 ? K.kose : 0) + (k === 4 ? K.orta : 0) + (K.sac ? (rast() - .5) * 2 * K.sac : 0) + rast() * .01; if (w > ev) { ev = w; en = h; } } return en; }
g.MOTOR = { yeni, kopya, hamleler, tahtalar, kapali, oyna, puanla, sec, UC, KAZ };
// rakipler: huy = oyuncunun okuyup kullanabileceği alışkanlık
const R = (ad, unvan, K, yuz, giris, huy, son) => ({ ad, unvan, K: { ...DUR, ...K }, yuz, giris, huy, son });
g.RAKIP = [
  R('Cemo', 'Çırak', { d: 1, dalgin: .5, sac: 40 }, { s: 'dik', g: 'buyuk', a: 'gulen' }, 'Kuralları dün öğrendim. Ağırdan alalım.', 'Cemo nereye gönderdiğine bakmıyor.', 'Demek öyle oynanıyormuş!'),
  R('Aslı', 'Aceleci', { d: 1, sac: 6, yolla: 0 }, { s: 'topuz', g: 'kasli', a: 'duz' }, 'Düşünmek vakit kaybı. Hadi, hadi!', 'Aslı gördüğü tahtayı hemen kapıyor. Kapsın, seni iyi yere göndersin.', 'Acele ettim, kabul.'),
  R('Kadir', 'Köşeci', { d: 2, kose: 26, sac: 6 }, { s: 'kel', g: 'gozluk', a: 'biyik' }, 'Ben köşeleri severim. Köşe sağlamdır.', 'Kadir hep köşeye yazıyor. Demek ki seni hep köşe tahtalara gönderecek.', 'Köşeler beni yarı yolda bıraktı.'),
  R('Oya', 'Ortacı', { d: 2, orta: 34, sac: 4 }, { s: 'kisa', g: 'buyuk', a: 'gulen' }, 'Tahtanın kalbi ortasıdır.', 'Oya ortaya yazdıkça seni orta tahtaya yolluyor. Orta tahtayı ondan önce kur.', 'Orta da yetmiyormuş.'),
  R('Rıfat', 'Pinti', { d: 3, kapma: .35, sac: 5 }, { s: 'sapka', g: 'kisik', a: 'biyik' }, 'Ben tahta vermem. Hiç.', 'Rıfat seni durdurmaya bakıyor, kendi tahtasını kurmayı geciktiriyor.', 'Bir tahta verdim, hepsi gitti.'),
  R('Nermin', 'Emekli hâkim', { d: 3, sac: 9 }, { s: 'topuz', g: 'gozluk', a: 'duz' }, 'Savunmanı hazırladın mı?', 'Nermin üç hamle ötesini görüyor. Dördüncüyü sen düşün.', 'Karar kesindir: sen kazandın.'),
  R('Tuna', 'Satrançcı', { d: 4, sac: 7 }, { s: 'dik', g: 'gozluk', a: 'duz' }, 'Açılışını ezbere biliyorum.', 'Tuna bazen iki iyi hamleden zayıfını seçiyor. O anı bekle.', 'Not aldım. Bir dahakine.'),
  R('Şükran', 'Örücü', { d: 5, sac: 5 }, { s: 'uzun', g: 'kisik', a: 'gulen' }, 'Ağ örer gibi oynarım, evladım.', 'Şükran beş hamle öteye bakıyor. İki üçlünün kesiştiği tahtayı erken al.', 'İlmek kaçırmışım.'),
  R('Vedat', 'Sessiz', { d: 6, sac: 2 }, { s: 'uzun', g: 'yok', a: 'duz' }, '...', 'Vedat sana kolay kolay serbest hamle vermiyor. Koparırsan iyi kullan.', 'Güzeldi.'),
  R('Defter', 'Son sayfa', { d: 8, sac: 0 }, { s: 'defter', g: 'buyuk', a: 'gulen' }, 'Bu sayfalardaki her maçı ben hatırlıyorum.', 'Defter çok ileriyi görüyor. Onu iki kötü seçenek arasında bırakman gerek.', 'Son sayfaya senin adını yazıyorum.')];
if (typeof WorkerGlobalScope !== 'undefined' && g instanceof WorkerGlobalScope) g.onmessage = e => { const { id, is, p, K, ms } = e.data; g.postMessage({ id, y: is === 'sec' ? sec(p, K, ms) : puanla(p, K || { ...DUR, d: 5 }, ms, true) }); };
})(typeof globalThis !== 'undefined' ? globalThis : self);
