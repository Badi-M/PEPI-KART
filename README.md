# Pepi Grand Prix

Dokuz pepi, üç pist, formula araçları. Kartlar da ayrı bir modda duruyor. Tarayıcıda çalışan parti yarışı; aynı ekranda 4 kişiye kadar.

**Oynamak için:** [badi-m.github.io/PEPI-KART](https://badi-m.github.io/PEPI-KART/) ya da `index.html` dosyasını Chrome'da aç. Kurulum yok, internet gerekmez.

## Pistler

- **Adakule – Santral**: rezidansın önünden Bilgi kampüsüne, türbin salonunun içinden
- **Yedi Tepe**: Yeditepe kampüsü, yedi tümsek ve Çıtır Kova
- **Gurbet Yolu**: Almanya'dan memlekete, tek etap

## Grand Prix

- **Hasar:** burun kırılırsa araba zor döner. Kuyruk kırılırsa arka tutmaz, tümsekte havalanır.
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
| Grand Prix: batarya. Kart: zıpla, drift, takla | Boşluk | Num 0 ya da Ç | RB / LB (R1 / L1) |
| Eşya | E ya da sol Shift | Enter | X (□) |
| Grand Prix: pit çağır, lastik seç | F | L | Yön tuşu aşağı |
| Grand Prix: kamera | C | K | Yön tuşu yukarı |
| Arkana bak | Q | Ş | Y (△) ya da R3 |

3. ve 4. oyuncu kumanda ister. Drift sertliği, direksiyon hızı, yolda tutma, titreşim ve parlama Ayarlar'da.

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
| `src/kart.js` | kart, sürüş, botlar |
| `src/look.js` | yuvarlak şekiller, duman, lastik izi, parlama |
| `src/pads.js` | kumanda |
| `src/items.js` | eşyalar ve efektler |
| `src/race.js` | yarış kuralları, kamera |
| `src/audio.js` | sesler ve müzikler (hepsi kodla üretilir) |
| `src/main.js`, `src/style.css` | menü, tuşlar, yarış ekranı |
| `src/art/` | Pepi Drive'dan alınan karakterler |

Karakter modelleri [Pepi Drive](https://github.com/yagizdas/pepi-drive) projesinden gelir ve oradaki kurallara tabidir.
