# P1 2026

On pepi, on altı araç, üç pist. Kartlar da ayrı bir modda duruyor. Tarayıcıda çalışan parti yarışı; aynı ekranda 4 kişiye kadar.

**Oynamak için:** [badi-m.github.io/PEPI-KART](https://badi-m.github.io/PEPI-KART/) ya da `index.html` dosyasını Chrome'da aç. Kurulum yok, internet gerekmez.

## Pistler

- **Adakule – Santral**: rezidansın önünden Bilgi kampüsüne, türbin salonunun içinden
- **Yedi Tepe**: Yeditepe kampüsü, yedi tümsek ve Çıtır Kova
- **Gurbet Yolu**: Almanya'dan memlekete, tek etap

## Araçlar

Her pepinin kendi aracı var: Rün, Deney, Robot, Ders Notu, Palet, Prototip, Yapay Zekâ, Şantiye, Son Dal. Altı tane de ekstra: Gitar, Gece Mesaisi, Alev, Taksi, Yetmişler, Yarasa. Araç karakterden ayrı seçilir; araç görünüştür, hız pepiden gelir.

## Online

Menüden Online Oyna, sonra Oda kur. Beş harfli kodu ya da linki at; 8 kişiye kadar girer, boş yerlere bot konabilir. P1 ve kart modunda, üç pistte de çalışır. Oyuncuları PeerJS'in açık sunucusu tanıştırır, sonra tarayıcılar doğrudan konuşur. Odayı kuran çıkarsa oda kapanır.

## Yarış

- **Hasar:** burun kırılırsa araba zor döner. Kuyruk kırılırsa arka daha az tutar.
- **Lastik:** dört lastik ayrı ayrı aşınır, tutuş azalır, biten lastik patlar. Yumuşak hızlı ama kısa ömürlü, sert tersi.
- **Pit:** çağırınca ekip arabayı içeri alır, lastiği ve kırık parçaları değiştirir.
- **Batarya:** frende dolar, basılı tutunca ek güç verir.
- **Güçlendirmeler:** pist seçerken açılıp kapanır. Hasar, aşınma, fren yardımı ve yarış çizgisi Ayarlar'da.

## Kart Modu

Drift, takla, eşyalar. Her pistte sarı **KESTİRME** tabelalı yan yollar var: toprak olanlar boost ister, dar olanlar drift.

## Tuşlar

| | 1. oyuncu | 2. oyuncu | Kumanda |
| --- | --- | --- | --- |
| Gaz, fren | W, S | ↑, ↓ | A / RT, B / LT |
| Direksiyon | A, D | ←, → | Sol çubuk |
| P1: batarya. Kart: zıpla, drift, takla | Boşluk | Num 0 ya da Ç | RB / LB (R1 / L1) |
| Eşya | E ya da sol Shift | Enter | X (□) |
| P1: pit çağır, lastik seç | F | L | Yön tuşu aşağı |
| P1: kamera | C | K | Yön tuşu yukarı |
| Arkana bak | Q | Ş | Y (△) ya da R3 |

3. ve 4. oyuncu kumanda ister. Drift sertliği, direksiyon hızı, yolda tutma, titreşim ve görsel efektler Ayarlar'da.

## Derleme

Node 22 gerekir.

```sh
npm install
npm run build
```

`src/` içini değiştir; `index.html` oradan üretilir, elle düzenleme.

| Dosya | İçinde ne var |
| --- | --- |
| `src/tracks.js` | pistler ve çevreleri |
| `src/track.js`, `src/world.js` | yol, zemin, bina ve gökyüzü çizen motor |
| `src/gp.js` | formula aracı, hasar, lastik, pit, yarış çizgisi |
| `src/snd/` | menü şarkısı |
| `src/net.js` | online oda, kod, araçların eşitlenmesi |
| `src/cars.js` | on altı aracın boyası, şekli ve aksesuarları |
| `src/real.js`, `src/tex/` | fotoğraf dokular, gökyüzü, ağaçlar, yol |
| `src/props.js`, `src/mdl/` | hazır modeller: arabalar, tribün, helikopter |
| `src/kart.js` | kart, sürüş, botlar |
| `src/look.js` | yuvarlak şekiller, duman, lastik izi, görsel efektler |
| `src/pads.js` | kumanda |
| `src/items.js` | eşyalar ve efektler |
| `src/race.js` | yarış kuralları, kamera |
| `src/audio.js` | sesler ve müzikler (hepsi kodla üretilir) |
| `src/main.js`, `src/style.css` | menü, tuşlar, yarış ekranı |
| `src/art/` | Pepi Drive'dan alınan karakterler |

Karakter modelleri [Pepi Drive](https://github.com/yagizdas/pepi-drive) projesinden gelir ve oradaki kurallara tabidir.

Dokular ve gökyüzleri [Poly Haven](https://polyhaven.com) ile [ambientCG](https://ambientcg.com), hazır modeller Poly Haven ile [Mint](https://mint.gg/free-3d-models) kaynaklı, hepsi CC0.
