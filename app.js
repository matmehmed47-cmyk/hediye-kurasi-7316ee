(() => {
'use strict';
const ekran = document.getElementById('ekran'), uyari = document.getElementById('uyari');
const API = window.AYAR && window.AYAR.api;
const oda = (new URLSearchParams(location.search).get('k') || '').toLowerCase(), yonetici = location.hash === '#yonet';
let durum = null, fark = 0, asama = '', kime = '', zamanlayici = 0, istekte = false, cizilen = '', gorulen = 0;
let anahtar = sakla('anahtar');

function sakla(k, v) { // sekme kapanınca silinir; telefonu eline alan sonucu göremez
  try { if (v === undefined) return sessionStorage.getItem('kura-' + oda + k) || ''; v ? sessionStorage.setItem('kura-' + oda + k, v) : sessionStorage.removeItem('kura-' + oda + k); } catch (e) {} return '';
}
const bekle = ms => new Promise(r => setTimeout(r, ms));
function haber(m) { uyari.textContent = m || ''; uyari.hidden = !m; }

// küçük öğe kurucu: metin her zaman metin olarak yazılır
function o(etiket, ozellik, ...cocuk) {
  const e = document.createElement(etiket);
  for (const [k, v] of Object.entries(ozellik || {})) { if (k === 'on') e.addEventListener('click', v); else if (v === true) e.setAttribute(k, ''); else if (v !== false && v != null) e.setAttribute(k, v); }
  e.append(...cocuk.filter(x => x != null)); return e;
}
function goster(ad, ...oge) { asama = ad; document.body.classList.toggle('koyu', ad === 'sayim'); ekran.className = ad === 'yonet' ? 'yonet' : ''; ekran.replaceChildren(...oge.filter(Boolean)); if (ad !== 'zincir') scrollTo(0, 0); }
const iki = n => String(n).padStart(2, '0');
const tarih = g => { const [y, a, d] = g.split('-').map(Number); return new Date(y, a - 1, d).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }); };

const YER = [[128, 40, -12], [194, 42, 11], [161, 30, -1], [108, 46, -24], [214, 48, 22], [145, 22, -7], [179, 23, 7]];
function kese(adet, sinif, dusen) {
  adet = Math.min(adet, YER.length);
  const k = o('div'); // sabit çizim, kullanıcı metni içermez
  const kag = YER.slice(0, adet).map((y, i) => `<g transform="translate(${y[0]} ${y[1]}) rotate(${y[2]})"><g class="z${i % 3 + 1} ${i >= adet - (dusen || 0) ? 'dus' : ''}"><rect x="-32" y="-30" width="64" height="74" rx="3" fill="#fff" stroke="#D5DEDC"/><path d="M-32 -8H32" stroke="#D5DEDC"/></g></g>`).join('');
  k.innerHTML = `<svg class="kese ${sinif || ''}" viewBox="0 -16 320 346" aria-hidden="true"><defs><linearGradient id="g" x1="0" x2="1" y1="0" y2=".3"><stop offset="0" stop-color="#E0413F"/><stop offset=".55" stop-color="#C9282D"/><stop offset="1" stop-color="#9E1A25"/></linearGradient></defs>
<ellipse cx="160" cy="312" rx="118" ry="12" fill="#0F3B36" opacity=".16"/><path d="M92 62Q104 40 124 52Q142 34 160 50Q180 34 197 52Q217 40 228 62L206 112H114Z" fill="#7C121D"/>${kag}
<path d="M92 62Q106 78 122 68Q141 84 160 70Q180 84 198 68Q214 78 228 62Q222 94 203 116H117Q98 94 92 62Z" fill="url(#g)"/><path d="M116 122C52 160 26 214 40 268C48 304 92 312 160 312C228 312 272 304 280 268C294 214 268 160 204 122Z" fill="url(#g)"/>
<g fill="none" stroke="#8E1721" stroke-width="4" stroke-linecap="round" opacity=".55"><path d="M128 132C108 164 98 190 96 222"/><path d="M160 134V182"/><path d="M192 132C212 164 222 190 224 222"/><path d="M122 104L114 84"/><path d="M160 106V88"/><path d="M198 104L206 84"/></g>
<rect x="108" y="108" width="104" height="19" rx="9.5" fill="#F3C15B"/><path d="M158 117C120 82 84 92 90 114C94 134 132 132 158 117ZM162 117C200 82 236 92 230 114C226 134 188 132 162 117Z" fill="#F3C15B"/><path d="M152 122C140 150 128 160 112 170L132 174L134 190C152 168 160 150 162 124ZM168 122C178 146 190 158 208 168L190 174L190 190C170 170 162 150 158 124Z" fill="#E0A93C"/><circle cx="160" cy="118" r="12" fill="#FFD67C"/></svg>`;
  return k.firstElementChild;
}

async function iste(is, ek) {
  const kes = new AbortController(), t = setTimeout(() => kes.abort(), 20000), once = Date.now();
  try {
    // düz metin gönderilir; Google betiği başka türlü kabul etmez
    const c = await fetch(API, { method: 'POST', headers: { 'content-type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ is, oda, anahtar }, ek)), signal: kes.signal });
    const j = await c.json();
    if (j.simdi) fark = j.simdi - (once + Date.now()) / 2;
    if (j.hata === 'sunucu' || j.hata === 'mesgul') throw Error(j.hata);
    haber(''); return j;
  } catch (e) { haber('Bağlantı kurulamadı. Yeniden deniyorum.'); return null; }
  finally { clearTimeout(t); }
}

async function yokla(hemen) {
  clearTimeout(zamanlayici);
  if (!hemen) { zamanlayici = setTimeout(() => yokla(true), asama === 'bekle' ? 2100 + 120 * durum.kisiler.length : 6000); return; }
  if (asama === 'yonet' || asama === 'sayim' || asama === 'yok') return;
  if (!istekte) { istekte = true; const a = anahtar, d = await iste('durum'); istekte = false; if (d && a === anahtar) isle(d); }
  if (!['sayim', 'yonet', 'yok'].includes(asama)) yokla();
}

const kisi = no => durum.kisiler.find(k => k.no === no);
const adi = () => durum.baslik || 'Hediye kurası';
const ustluk = () => o('p', { class: 'ustluk' }, adi());

function isle(d) {
  if (d.hata === 'yok') return yokKura();
  if (d.hata) return;
  const once = durum; durum = d; document.title = adi();
  if (anahtar && !d.ben) { // listeden çıkarılmış ya da şifresi sıfırlanmış
    const eski = once && once.ben; cikis();
    haber(eski && !kisi(eski) ? 'Kurayı kuran kişi seni listeden çıkardı.' : 'Yeniden giriş yapman gerekiyor.');
  }
  if (!anahtar) { if (asama !== 'sifre' && asama !== 'yeniisim') isimler(); return; }
  if (once && once.tur !== d.tur) { kime = ''; if (asama === 'kagit' || asama === 'zincir') { asama = ''; haber('Kura sıfırlandı, yeniden çekilecek.'); } }
  if (d.baslama) {
    if (asama === 'sayim' || asama === 'zincir') return;
    if (asama === 'kagit') { if (once && (once.gun !== d.gun || once.acik !== d.acik)) kagit(); return; }
    return sayim();
  }
  odasi();
}
function cikis() { anahtar = ''; kime = ''; sakla('anahtar', ''); asama = ''; cizilen = ''; gorulen = 0; }
function yokKura() {
  cikis(); goster('yok', o('h1', null, 'Bu kura bulunamadı'), o('p', null, 'Silinmiş ya da link eksik kopyalanmış olabilir. Linki gönderen kişiden yeniden iste.'), kese(0), o('button', { class: 'ana ikinci', on: anaSayfa }, 'Yeni kura kur'));
}
const anaSayfa = () => { location.href = location.pathname; };

// --- Ana sayfa ve yeni kura
function giris() {
  goster('ana', o('h1', null, 'Hediye kurası'), o('p', null, 'Herkes kendi telefonundan girer, kura aynı anda çekilir. Kimi çektiğini yalnız sen görürsün.'),
    kese(5), o('button', { class: 'ana', on: kurma }, 'Yeni kura kur'), o('p', { class: 'orta not' }, 'Sana link geldiyse o linkten gir.'));
}
const kutu = (id, uzun, yer) => o('input', { id, type: 'text', maxlength: uzun, placeholder: yer, autocomplete: 'off', enterkeyhint: 'next' });
const temiz = e => e.value.replace(/\s+/g, ' ').trim();
function form(...oge) { const f = o('form', { class: 'form', novalidate: true }, ...oge); return f; }
function kurma() {
  const b = kutu('baslik', 30, 'Örneğin: Bizim beşli'), a = kutu('ad', 16, 'İsmin'), h = o('p', { class: 'hata', role: 'alert' });
  const f = form(o('label', { for: 'baslik' }, 'Kuranın adı (istersen)'), b, o('label', { for: 'ad' }, 'Senin ismin'), a, o('p', { class: 'not' }, 'Soyadı yazman gerekmez. Listeyi sen yönetirsin.'), h, o('button', { class: 'ana', type: 'submit' }, 'Devam et'));
  f.addEventListener('submit', e => { e.preventDefault(); const ad = temiz(a), baslik = temiz(b); if (!ad) { h.textContent = 'Önce ismini yaz.'; a.focus(); return; }
    sifre({ ad, yeni: true, geri: kurma, gonder: async pin => {
      const c = await iste('kur', { ad, baslik, pin });
      if (c && !c.hata) { try { sessionStorage.setItem('kura-' + c.oda + 'anahtar', c.anahtar); } catch (x) {} location.href = location.pathname + '?k=' + c.oda; return { bitti: true }; }
      return c && c.hata === 'dolu' ? { mesaj: 'Bugün çok fazla kura kuruldu. Yarın yeniden dene.' } : c; } }); });
  goster('kurma', o('button', { class: 'baglanti', on: giris }, 'Geri'), o('h1', null, 'Yeni kura'), f);
}

// --- Linkle gelen: ismini ekler ya da listeden seçer
function isimler() {
  const im = JSON.stringify([durum.kisiler.map(k => [k.no, k.ad, k.sifirlandi]), durum.kapali, durum.cekildi]);
  if (asama === 'isim' && im === cizilen) return; cizilen = im;
  const n = durum.kisiler.length, sifir = durum.kisiler.filter(k => k.sifirlandi).map(k => k.ad), ekle = !durum.kapali && n < 20;
  goster('isim', ustluk(), o('h1', null, durum.cekildi ? 'Kura çekildi. Kâğıdına bakmak için ismini seç.' : ekle ? `Kesede ${n} isim var. Seninkini de ekle.` : durum.kapali ? 'Liste kapandı. İsmini seçip gir.' : 'Liste doldu. İsmini seçip gir.'),
    sifir.length ? o('p', null, sifir.join(', ') + ': şifren sıfırlandı, ismine dokunup yenisini belirle.') : null,
    ekle ? o('button', { class: 'ana bosluk', on: yeniIsim }, 'İsmini ekle') : null,
    ekle ? o('p', { class: 'not' }, 'Daha önce eklediysen kâğıdına dokun:') : null,
    o('div', { class: 'isimler' + (n > 8 ? ' cok' : '') }, ...durum.kisiler.map((k, i) => o('button', { class: 'kagit', style: `--e:${[-2, 1.5, 2, -1.5, 1][i % 5]}deg`, on: () => { haber('');
      sifre({ ad: k.ad, yeni: k.sifirlandi, geri: () => { asama = ''; isimler(); }, gonder: pin => iste('gir', { no: k.no, pin }) }); } }, k.ad))), n > 8 ? null : kese(n, 'kucuk'));
}
function yeniIsim() {
  haber('');
  const a = kutu('ad', 16, 'İsmin'), h = o('p', { class: 'hata', role: 'alert' });
  const f = form(o('label', { for: 'ad' }, 'İsmin'), a, o('p', { class: 'not' }, 'Soyadı yazman gerekmez.'), h, o('button', { class: 'ana', type: 'submit' }, 'Devam et'));
  f.addEventListener('submit', e => { e.preventDefault(); const ad = temiz(a); if (!ad) { h.textContent = 'Önce ismini yaz.'; a.focus(); return; }
    if (durum.kisiler.some(k => k.ad.toLocaleLowerCase('tr') === ad.toLocaleLowerCase('tr'))) { h.textContent = VAR; return; }
    sifre({ ad, yeni: true, geri: yeniIsim, gonder: async pin => {
      const c = await iste('ekle', { ad, pin });
      return !c || !c.hata ? c : { mesaj: c.hata === 'var' ? VAR : c.hata === 'kapali' ? 'Liste az önce kapandı. Kurayı kuran kişiye yaz.' : c.hata === 'dolu' ? 'Liste doldu, en çok 20 kişi girebilir.' : 'Olmadı. Geri dönüp ismini yeniden yaz.' }; } }); });
  goster('yeniisim', o('button', { class: 'baglanti', on: () => { asama = ''; isimler(); } }, 'Geri'), o('h1', null, 'Kâğıda ismini yaz'), f, kese(durum.kisiler.length, 'kucuk'));
  a.focus();
}
const VAR = 'Bu isim listede var. Sensen geri dönüp kâğıdına dokun. Değilsen farklı yaz, örneğin "Ceren K."';

// --- Şifre
function sifre({ ad, yeni, geri, gonder }) {
  let pin = '', gonderiliyor = false;
  const kutular = [0, 1, 2, 3].map(() => o('i')), hata = o('p', { class: 'hata', role: 'alert' });
  const ciz = () => kutular.forEach((e, i) => e.className = i < pin.length ? 'dolu' : i === pin.length ? 'sira' : '');
  const bas = async r => {
    if (gonderiliyor) return;
    if (r === 'Sil') pin = pin.slice(0, -1); else if (pin.length < 4) pin += r;
    if (r !== 'Sil') hata.textContent = ''; ciz();
    if (pin.length < 4) return;
    gonderiliyor = true; hata.textContent = 'Bir saniye…';
    const c = await gonder(pin); gonderiliyor = false;
    if (asama !== 'sifre' || (c && c.bitti)) return;
    pin = ''; ciz();
    if (!c) { hata.textContent = 'Bağlantı kurulamadı. Şifreni yeniden yaz.'; return; }
    if (c.mesaj) { hata.textContent = c.mesaj; return; }
    if (c.hata === 'sifre') { hata.textContent = `Şifre yanlış. ${c.kalan} hakkın kaldı.`; return; }
    if (c.hata) { hata.textContent = c.hata === 'kilitli' ? `Çok fazla yanlış deneme. ${c.dakika} dakika sonra yeniden dene.` : 'Olmadı. Şifreni yeniden yaz.'; return; }
    anahtar = c.anahtar; sakla('anahtar', anahtar); asama = 'giris'; isle(c); yokla();
  };
  goster('sifre', o('button', { class: 'baglanti', on: geri }, yeni ? 'Geri' : 'Bu ben değilim'), o('h1', null, 'Merhaba ' + ad),
    o('p', null, yeni ? '4 rakamlı bir şifre belirle. Kâğıdına yeniden bakmak istersen bununla girersin.' : 'Belirlediğin 4 rakamlı şifreyi yaz.'),
    o('div', { class: 'pin', role: 'img', 'aria-label': 'Şifre kutuları' }, ...kutular), hata,
    o('div', { class: 'tus' }, ...['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'Sil'].map(r => r ? o('button', { class: r === 'Sil' ? 'sil' : null, on: () => bas(r) }, r) : o('span'))));
  sifre.tus = bas; ciz();
}
addEventListener('keydown', e => { if (asama === 'sifre') { if (/^\d$/.test(e.key)) sifre.tus(e.key); else if (e.key === 'Backspace') sifre.tus('Sil'); } });

// --- Bekleme odası
async function linkGonder() {
  const url = location.origin + location.pathname + '?k=' + oda, text = `${adi()}: linke gir, ismini ekle.`;
  if (navigator.share) { try { await navigator.share({ title: adi(), text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); haber('Link kopyalandı. Gruba yapıştırabilirsin.'); setTimeout(() => haber(''), 3500); } catch (e) { prompt('Linki kopyala:', url); }
}
function odasi() {
  const im = JSON.stringify([durum.kisiler, durum.kapali, durum.kuran]); if (asama === 'bekle' && im === cizilen) return;
  const kay = asama === 'bekle' ? scrollY : 0;
  cizilen = im; ekraniAcikTut();
  const K = durum.kisiler, n = K.length, ben = kisi(durum.ben), kuranim = ben.no === durum.kuran, acik = !durum.kapali;
  const hal = k => k.sifirlandi ? 'Yeni şifre belirleyecek' : !k.burada ? 'Bağlantısı koptu' : k.hazir ? 'Hazır' : 'Geldi';
  const yap = (is, ek) => async e => { const d = e.currentTarget; d.disabled = true; const c = await iste(is, ek); d.disabled = false; if (c && c.hata === 'az') haber('En az 3 kişi gerekiyor.'); if (c && !c.hata) { isle(c); yokla(); } };
  const cik = acik && !kuranim ? o('button', { class: 'baglanti', on: async () => { const c = await iste('birak'); if (c && !c.hata) { cikis(); isle(c); yokla(); } } }, 'Bu ben değilim, çık') : kuranim ? o('button', { class: 'baglanti', on: () => yonet() }, 'Listeyi yönet') : null;
  const alt = acik ? kuranim
    ? [o('button', { class: 'ana' + (n < 3 ? '' : ' ikinci'), on: linkGonder }, 'Linki gönder'), n < 3 ? o('p', { class: 'orta not' }, 'En az 3 kişi olunca listeyi kapatabilirsin.') : o('button', { class: 'ana', on: yap('y_liste', { kapali: true }) }, `Herkes tamam, ${n} kişiyiz`)]
    : [o('p', { class: 'orta not' }, `Kâğıdın kesede. ${(kisi(durum.kuran) || {}).ad || 'Kuran kişi'} listeyi kapatınca hazır olduğunu söyleyeceksin. Bu sayfa açık kalsın.`)]
    : [o('button', { class: 'ana' + (ben.hazir ? ' ikinci' : ''), on: yap('hazir', { hazir: !ben.hazir }) }, ben.hazir ? 'Hazır değilim' : 'Hazırım')];
  goster('bekle', cik, ustluk(), o('h1', null, acik ? `${n} kişi geldi` : 'Herkes hazır olunca çekilecek'),
    o('ul', { class: n > 8 ? 'cok' : null }, ...K.map(k => { const h = hal(k), s = o('span'); if (h === 'Hazır') s.innerHTML = '<svg viewBox="0 0 20 20" width="18" aria-hidden="true"><path d="M4 11l4 4 8-10" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>'; s.append(h);
      return o('li', { class: h === 'Hazır' ? 'd2' : h === 'Geldi' ? 'd1' : 'd0' }, o('b', null, k.ad + (k.no === durum.ben ? ' (sen)' : '')), s); })),
    n > 8 ? o('span', { class: 'alta' }) : kese(n, 'kucuk', Math.max(0, n - gorulen)), ...alt);
  gorulen = n; if (kay) scrollTo(0, kay);
}

async function sayim() {
  const kalan = () => durum.baslama - (Date.now() + fark);
  if (kalan() < -4000) { // kura çoktan çekilmiş, tören yok
    goster('sayim', o('p', { class: 'orta alta' }, 'Kâğıdın getiriliyor'), kese(0)); await kagidiAl(); return;
  }
  const s = o('div', { class: 'sayi yazi' }, 'Herkes hazır!'), alt = o('p', { class: 'orta', role: 'status' }, 'Kura şimdi çekiliyor'), k = kese(durum.kisiler.length);
  goster('sayim', s, k, alt);
  let son = '';
  while (kalan() > 0) {
    const n = Math.ceil(kalan() / 1000), y = n > 3 ? '' : String(n);
    if (y && y !== son) { son = y; s.className = 'sayi'; s.textContent = y; void s.offsetWidth; s.classList.add('bas'); k.classList.add('salla'); alt.textContent = 'Kâğıtlar karışıyor'; }
    await bekle(60);
  }
  s.textContent = ''; k.classList.add('salla');
  await Promise.all([kagidiAl(true), bekle(1800)]); if (asama === 'sayim' && kime) { kagit(true); yokla(); }
}
async function kagidiAl(sessiz) {
  for (;;) {
    const c = await iste('kagit');
    if (c && c.kime) { kime = c.kime; break; }
    if (c && (c.hata === 'giris' || c.hata === 'yok' || (c.hata === 'erken' && !c.baslama))) { asama = ''; if (c.hata === 'giris') cikis(); await yokla(true); return; }
    await bekle(900);
  }
  if (!sessiz) { kagit(); yokla(); }
}

let katla = 0;
function kagit(yeni) {
  if (!kime) return;
  clearTimeout(katla);
  const g = durum.gun, ic = o('div', { class: 'yuz ic' }), dis = o('div', { class: 'yuz dis' }, 'Dokun ve aç');
  const ust = o('p', { class: 'orta' }, 'Kâğıdın hazır. Etrafında bakan yoksa aç.');
  const z = o('button', { class: 'zarf' + (yeni ? ' cek' : ''), 'aria-label': 'Kâğıdı aç', on: () => ac(!z.classList.contains('acik')) }, ic, dis);
  const d = o('button', { class: 'ana', on: () => ac(!z.classList.contains('acik')) }, 'Kâğıdı aç');
  const ac = a => {
    clearTimeout(katla); z.classList.toggle('acik', a); z.setAttribute('aria-label', a ? 'Hediye alacağın kişi: ' + kime : 'Kâğıdı aç');
    ic.replaceChildren(...(a ? [o('span', { class: 'el', style: `--k:${Math.min(1, 9.5 / kime.length)}` }, kime)] : [])); d.textContent = a ? 'Kâğıdı katla' : 'Kâğıdı aç';
    ust.textContent = a ? 'Hediye alacağın kişi' : 'Kâğıdın hazır. Etrafında bakan yoksa aç.';
    if (a) katla = setTimeout(() => ac(false), 12000); // unutulursa kendiliğinden kapanır
  };
  goster('kagit', durum.ben === durum.kuran ? o('button', { class: 'baglanti', on: () => yonet() }, 'Kurayı yönet') : null, ustluk(), ust, z, o('p', { class: 'orta not' }, durum.acik ? 'Hediye günü geldi!' : g ? `Kimseye söyleme. Kim kime aldı, ${tarih(g)} günü burada açılacak.` : 'Kimseye söyleme. Hediye gününe kadar sende kalsın.'),
    kese(0, 'kucuk'), d, durum.acik ? o('button', { class: 'ana ikinci', on: zincir }, 'Kim kime aldı?') : null);
}
document.addEventListener('visibilitychange', () => { // ekrandan çıkınca kâğıt katlanır
  if (document.hidden) { if (asama === 'kagit') kagit(); } else { ekraniAcikTut(); if (oda && API && !['', 'sayim', 'yonet', 'yok'].includes(asama)) yokla(true); }
});

async function zincir() {
  const c = await iste('zincir'); if (!c || !c.zincir) return; let n = 1;
  const ciz = () => { goster('zincir', ustluk(), o('h1', null, 'Kim kime aldı?'), o('p', null, 'Okun gösterdiği kişi hediyeyi alıyor.'),
    o('ol', null, ...c.zincir.map((a, i) => o('li', { class: i >= n ? 'kap' : null }, o('span', { class: 'el' }, i < n ? a : '?')))),
    o('button', { class: 'ana alta', on: () => { if (n < c.zincir.length) { n++; ciz(); } else kagit(); } }, n < c.zincir.length ? 'Sıradakini aç' : 'Kâğıdıma dön')); if (n > 1) ekran.querySelectorAll('ol li')[n - 1].scrollIntoView({ block: 'center' }); };
  ciz();
}

let kilit = null;
async function ekraniAcikTut() { try { if (!kilit && asama !== 'yonet' && anahtar && navigator.wakeLock && !document.hidden) { kilit = await navigator.wakeLock.request('screen'); kilit.addEventListener('release', () => kilit = null); } } catch (e) {} }

// --- Yönetim: kurayı kuran kişi buradan, site sahibi adresin sonuna #yonet yazıp koduyla girer. Sonuçlar görünmez.
function yonet() {
  clearTimeout(zamanlayici); haber('');
  const kod = o('input', { type: 'password', autocomplete: 'off', id: 'kod' }), alan = o('div');
  const HATA = { kod: 'Yönetici kodu yanlış.', basladi: 'Geri sayım sürüyor, birazdan dene.', cekildi: 'Kura çekildi, liste artık değişmez.', kilitli: 'Çok fazla yanlış kod. 5 dakika bekle.', az: 'En az 3 kişi gerekiyor.', yetki: 'Bunu yalnız kurayı kuran kişi yapabilir.', yok: 'Bu kura bulunamadı.' };
  const iste2 = async (is, ek, tamam) => {
    const c = await iste(is, Object.assign(yonetici ? { kod: kod.value.trim() } : {}, ek)); if (!c) return;
    if (c.silindi) { cikis(); return anaSayfa(); }
    if (c.hata) return haber(HATA[c.hata] || 'Olmadı, yeniden dene.');
    const eski = durum; durum = c; if (eski && eski.tur !== c.tur) kime = ''; panel(); if (tamam) haber(tamam);
  };
  const sor = (soru, f) => { if (confirm(soru)) f(); };
  const panel = () => {
    const D = durum, secenek = () => D.kisiler.map(k => o('option', { value: k.no }, k.ad)), kim = o('select', { id: 'kim' }, ...secenek()), gun = o('input', { type: 'date', id: 'gun', value: D.gun });
    const sec = () => kisi(Number(kim.value));
    alan.replaceChildren(...[o('p', null, `${D.kisiler.length} kişi. ${D.cekildi ? 'Kura çekildi.' : D.kapali ? 'Liste kapalı, kura bekliyor.' : 'Liste açık.'}`),
      D.cekildi ? null : o('button', { class: 'ana ikinci', on: linkGonder }, 'Linki gönder'),
      D.kapali && !D.cekildi ? o('button', { class: 'ana ikinci', on: () => iste2('y_liste', { kapali: false }, 'Liste açıldı, yeni isim eklenebilir.') }, 'Listeyi yeniden aç') : null,
      o('label', { for: 'gun' }, 'Hediye günü'), o('p', { class: 'not' }, 'O gün "Kim kime aldı?" herkese açılır. Kura 30 gün sonra silinir.'), gun, o('button', { class: 'ana ikinci', on: () => iste2('y_gun', { gun: gun.value }, gun.value ? 'Hediye günü kaydedildi.' : 'Hediye günü kaldırıldı.') }, 'Günü kaydet'),
      o('label', { for: 'kim' }, 'Kişiler'), kim,
      o('button', { class: 'ana ikinci', on: () => { const k = sec(); sor(k.ad + ' için şifre silinsin mi? Girerken yenisini belirleyecek.', () => iste2('y_sifre', { no: k.no }, k.ad + ' yeni şifre belirleyebilir.')); } }, 'Şifresini sıfırla'),
      D.cekildi ? null : o('button', { class: 'ana ikinci', on: () => { const k = sec(); if (k.no === D.kuran) return haber('Kurayı kuran kişi çıkarılamaz.'); sor(k.ad + ' listeden çıkarılsın mı?', () => iste2('y_cikar', { no: k.no }, k.ad + ' listeden çıkarıldı.')); } }, 'Listeden çıkar'),
      o('label', null, 'Baştan başla'),
      D.cekildi ? o('button', { class: 'ana', on: () => sor('Çekilen kura silinecek ve yeniden çekilecek. İsimler kalır. Devam edilsin mi?', () => iste2('y_sifirla', {}, 'Kura sıfırlandı. Liste yeniden açık.')) }, 'Kurayı sıfırla') : null,
      o('button', { class: 'ana', on: () => sor('Kura, bütün isimler ve sonuçlar silinecek. Geri alınamaz. Silinsin mi?', () => iste2('y_sil', {})) }, 'Kurayı sil')].filter(Boolean));
  };
  goster('yonet', yonetici ? null : o('button', { class: 'baglanti', on: () => { haber(''); asama = ''; cizilen = ''; if (kime) { kagit(); yokla(); } else yokla(true); } }, 'Geri'), durum ? ustluk() : null, o('h1', null, 'Kura yönetimi'), o('p', null, 'Kimin kime çıktığı burada da görünmez.'),
    ...(yonetici ? [o('label', { for: 'kod' }, 'Yönetici kodu'), kod, o('button', { class: 'ana', on: () => iste2('y_bak') }, 'Yönetimi aç')] : []), alan);
  if (!yonetici) panel();
}
addEventListener('hashchange', () => location.reload());

if (!API) goster('yok', o('h1', null, 'Kura henüz hazır değil'), o('p', null, 'Site kuruldu ama kurayı çeken bölüm daha bağlanmadı.'), kese(0));
else if (!oda) giris();
else if (yonetici) yonet();
else yokla(true);
})();
