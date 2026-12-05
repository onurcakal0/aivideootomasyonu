# otomasyonai — JSON tabanlı otomatik YouTube video motoru

Remotion + TypeScript + Tailwind ile kurulmuş, **1920×1080 / 30 FPS**, karanlık mod
anlatı motoru. Tüm video `data/episode.json` dosyasından üretilir: senaryoyu yaz,
sesi üret, render al.

```bash
npm run audio:mock      # API harcamadan zamanlama testi
npm run audio:generate  # Gerçek ElevenLabs seslendirmesi
npm run studio          # Remotion önizleme
npm run render          # out/episode.mp4 (1080p, h264)
npm run typecheck       # tsc --noEmit
```

---

## Akış

```
data/episode.json ──▶ scripts/build-audio.ts ──▶ data/episode.timed.json ──▶ Remotion
   (ham senaryo)        (TTS + süre ölçümü)        (frame'leri hesaplanmış)      (render)
```

`build-audio.ts` çalışmadan render yapılamaz: `src/Root.tsx`,
`data/episode.timed.json` dosyasını okur ve zod şemasından geçirir. Zamanlaması
olmayan bir sahne/replik render sırasında net bir hata mesajı fırlatır.

### Mock modu
`--mock` bayrağıyla ya da `ELEVENLABS_API_KEY` yokken: süreler kelime sayısından
tahmin edilir (**saniyede ~2.6 kelime**, konuşmacı başına `wordsPerSecond` ile
ezilebilir). Ses dosyası yazılmaz. `--placeholder-audio` eklersen her replik için
sessiz bir `.wav` de üretir.

### Gerçek seslendirme
`.env` içine `ELEVENLABS_API_KEY` koy (`.env.example`'a bak) ve
`npm run audio:generate` çalıştır. Her replik için `public/audio/line_XXX.mp3`
üretilir, gerçek süresi **ffprobe** (yoksa **music-metadata**) ile ölçülür.
`data/.audio-manifest.json` sayesinde metni değişmeyen replikler tekrar
sentezlenmez; `--force` ile yeniden üretebilirsin.

### Zamanlama kuralları
| Değer | Varsayılan |
|---|---|
| Replik sonrası nefes payı (`padAfterFrames`) | 7 frame |
| Sahne giriş payı (`leadInFrames`) | 14 frame (sohbet sahnelerinde 24) |
| Sahneler arası nefes payı (`breathFrames`) | 10 frame, **8–12 arasına kırpılır** |
| En kısa replik | 24 frame |

---

## Klasör yapısı

```
data/
  episode.json          ham senaryo (elle yazılan tek dosya)
  episode.timed.json    pipeline çıktısı — render bunu okur
  .audio-manifest.json  TTS önbelleği
public/
  audio/                line_XXX.mp3
  sfx/                  efektler (eksikse sessiz placeholder üretilir)
scripts/
  build-audio.ts        seslendirme + frame senkronizasyonu
src/
  types/episode.ts      strict zod şeması + TS tipleri
  theme.ts              renkler, spring presetleri, cam efekti
  Root.tsx              kompozisyon kaydı
  EpisodeComposition.tsx sahne timeline'ı + kalıcı HUD katmanı
  SceneHost.tsx         sceneType → sahne eşlemesi + ses + alt yazı
  scenes/               5 sahne tipi
  components/           HUD, alt yazı, karakter, dalga formu, baloncuk, kart
```

---

## Sahne tipleri

`sceneType` alanı hangi sahnenin render edileceğini belirler.

| `sceneType` | Ne yapar |
|---|---|
| `ChapterCard` | Yüksek kontrastlı tipografik geçiş; kelimeler maskeden yukarı çıkar |
| `VectorCharacterScene` | Minimalist 2D SVG karakter + oda/ofis/gece ortamı, monitör ışığı, göz kırpma, sese tepki veren ağız |
| `PhoneChatScene` | Karanlık mod telefon/masaüstü mesajlaşma; sırayla düşen baloncuklar, "yazıyor…" animasyonu, bildirim sesi |
| `SplitCallScene` | İki pencereli görüntülü görüşme; bir tarafta kamera açık karakter, diğerinde kapalı kamera + canlı waveform |
| `DataReportScene` | Sırayla gelen istatistik kartları, ilerleme çubuğu, liste öğeleri |

Her sahne `lines[]` taşır. Replikler aynı anda **ses kaynağı, alt yazı metni ve
zamanlama birimi**dir — ayrıca sohbet sahnesinde baloncuk, konuşma sahnesinde
ağız hareketi olurlar. Sahne görselleri sadece görseldir; ses ve alt yazı
katmanını `SceneHost` ekler.

### HUD
`episode.hud` tüm hikâye boyunca ekranın üstünde durur: sağ üstte canlı sayaç,
sol üstte gün/saat etiketi (`dayLabel`, sahne bazında ezilebilir).

```json
"hud": {
  "dayLabel": "GÜN 14 | 03:12",
  "counter": { "label": "Çözülen", "initialValue": 0, "tone": "accent" },
  "events": [
    { "afterLine": "line_002", "value": 1, "tone": "positive",
      "note": "+1 ÇÖZÜLDÜ", "sfx": "counter-pop.wav" }
  ]
}
```

`afterLine`, pipeline tarafından mutlak frame'e çevrilir; istersen doğrudan
`atFrame` de verebilirsin. Sayaç her değişimde spring ile pop yapar, rengi
`tone`'a göre değişir ve `sfx` tetiklenir.

---

## Tasarım sistemi (`src/theme.ts`)

| Rol | Renk |
|---|---|
| Zemin | `#121212` karbon siyahı + nokta/çizgi ızgara + vinyet |
| Aksiyon / uyarı | `#FF5A5F` mercan, `#F97316` turuncu |
| AI / sistem | `#8B5CF6` galaksi moru |
| Pozitif / onay | `#22C55E` neon yeşil |
| Metin | `#F3F4F6` kırık beyaz |
| Kart | `rgba(24,24,27,0.85)` + `1px solid rgba(255,255,255,0.08)` + blur |

Tüm hareket `spring()` ve `interpolate()` ile. Hazır preset'ler: `springs.snap`,
`springs.pop`, `springs.settle`, `springs.drop`.

Tailwind v4, `@remotion/tailwind-v4` üzerinden `remotion.config.ts` içinde açık;
token'lar `src/style.css` içindeki `@theme` bloğunda. Animasyonlu değerler
(spring çıktıları) bilinçli olarak inline style ile yazılır — Remotion'da doğru
yaklaşım budur.

---

## Senaryo şeması ve dönüştürücü

Senaryoyu LLM'e yazdırmak için daha düz bir format var: `data/story.json`
(`meta` + `speakers` sözlüğü + `visualData`). Dönüştürücü bunu motorun strict
şemasına çevirir:

```bash
npm run story:import    # data/story.json → data/episode.json
npm run audio:mock      # veya audio:generate
```

Böylece senaryo prompt'u başka modellerde de aynı kalır, motor kendi tip
güvenliğini kaybetmez. Eşlemeler:

| Senaryo şeması | Motor şeması |
|---|---|
| `meta.counterLabel` | `hud.counter.label` |
| `scene.chapter` | `scene.dayLabel` (ChapterCard'da ayrıca `kicker`) |
| `scene.counterValue` | değiştiğinde sahnenin ilk repliğine bağlı HUD olayı |
| `scene.sfx` (enum) | `public/sfx/` dosya adı (`notification` → `notify.wav` vb.) |
| `visualData.mood` | ChapterCard tonu, VectorCharacter ortamı, kart renkleri |
| `visualData.characterAction` | karakter yüz ifadesi |
| `visualData.messages[]` | PhoneChatScene baloncukları (`me` → sağ, `other` → sol) |
| `visualData.stats[]` | istatistik kartları; `progress` alanı olan stat ilerleme çubuğu olur |

Sohbet sahnelerinde `scene.lines` anlatıcı sesi olarak kalır: duyulur ve alt
yazıya düşer ama baloncuk olmaz (`line.bubble: false`).

---

## Seslendirme notları

Bu projedeki `.env` anahtarı **kısıtlı yetkili ve ücretsiz plan**:
`user_read` / `voices_read` izinleri yok, bu yüzden ses listesi API'den
çekilemiyor. Ayrıca **library sesleri ücretli plan istiyor** (HTTP 402).
Test edilip çalıştığı doğrulanan premade sesler:

| Ses | voiceId |
|---|---|
| George | `JBFqnCBsd6RMkjVDRZzb` |
| Brian | `nPczCjzI2devNBz1zQrb` |
| Alice | `Xb7hH8MSUJpSbSDYk0k2` |
| Adam | `pNInz6obpgDQGcFmaJgB` |
| Sarah | `EXAVITQu4vr4xnSDxMaL` |
| Laura | `FGY2WhTYpPnrIDTdsKH5` |
| Lily | `pFZP5JQG7iQjIQuC4Bku` |
| Daniel | `onwK4e9ZLuTAKqWW03F9` |

Gerçek seslendirme süreleri, kelime sayısı tahmininden yaklaşık **yüzde dokuz
daha uzun** çıkıyor. Mock modda 121.6 saniye olan bölüm, gerçek seste 133.2
saniye oldu. Süre hedefin kritikse mock'ta biraz kısa tut.

---

## Demo bölüm

`data/story.json`: **30 Gün Boyunca Kimse Yalan Söyleyemeseydi** — 13 sahne,
40 replik, 5 sahne tipinin hepsi, gerçek ElevenLabs seslendirmesiyle
**133.2 saniye**. "Kalan Arkadaş" sayacı 41 → 38 → 31 → 17 → 9 → 4 → 1 → 2
şeklinde ilerler ve finalde tek bir puan geri kazanır.

Çıktı: `out/durust-sehir.mp4` (1920×1080, 30 fps, h264 + aac).

---

## Notlar

- **Waveform ve ağız hareketi** frame'e bağlı deterministik gürültüden üretilir;
  aynı frame her zaman aynı görüntüyü verir, bu yüzden parçalı (chunked) render
  asla titremez. Gerçek ses spektrumuna bağlamak istersen
  `@remotion/media-utils`'ten `useAudioData` + `visualizeAudio` ile
  `src/components/timeline.ts` içindeki `voiceEnergy` fonksiyonunu değiştir.
- **Eksik sfx** render'ı bozmaz: `build-audio.ts`, JSON'da adı geçen ama
  `public/sfx/` içinde olmayan her dosya için sessiz bir placeholder yazar.
  Gerçek efekti aynı isimle üzerine kopyalaman yeterli.
- **Yeni sahne tipi eklemek:** `src/types/episode.ts` içinde şemayı yaz,
  `sceneSchema` birleşimine ekle, `src/scenes/` altında bileşeni oluştur ve
  `SceneHost.tsx` içindeki `switch`'e bağla. Switch exhaustive olduğu için
  unutursan TypeScript derlemeyi durdurur.

---

## Görsel Dünya & Sahne Kütüphanesi

Sahneler artık yalnızca UI değil; `CinematicLocationScene` ile sinematik 2D
vektör mekânların içinde geçiyor.

### Katmanlar ve kamera — `src/components/EnvironmentStage.tsx`

Her mekân üç derinlik düzlemine çizilir ve ortak bir sanal kamerayla hareket
eder:

| Katman | Derinlik | İçerik |
| --- | --- | --- |
| `backgroundLayer` | 0.3× | gökyüzü, uzak siluet, arka duvar |
| `midgroundLayer` | 1.0× | binalar, mobilya, karakterin bastığı düzlem |
| `midgroundFrontLayer` | 1.0× | karakterin **önüne** düşen parçalar (masa tablası, yorgan) |
| `foregroundLayer` | 1.4× | pencere çerçevesi, geçen araba, ön plan objeleri |

`cameraMove`: `static · slow_zoom_in · slow_zoom_out · pan_left · pan_right ·
dramatic_push` · `timeOfDay`: `morning · day · sunset · night` (gökyüzü, pencere
ışıkları, iç mekân lambaları ve renk filtresini tek proptan değiştirir) ·
`atmosphere`: `none · rain · snow · dust_motes · city_fog · screen_glow`.

### Sekiz mekân — `src/environments/`

`CitySkylineEnv` · `StreetEnv` · `HomeExteriorEnv` · `BedroomEnv` ·
`LivingRoomEnv` · `OfficeEnv` · `SchoolEnv` (`classroom` | `hallway`) ·
`TransitCafeEnv` (`cafe` | `commute`).

Her mekân 1920×1080 viewBox'a çizilir, kendi ışık kaynağını taşır (pencereden
güneş, monitör parlaması, sokak lambası konisi, abajur) ve canlı mikro
animasyonlar barındırır: titreyen lamba, geçen araba farları, kayan bulutlar,
yanıp sönen monitör, işleyen duvar saati. Her biri ayrıca bir
`characterAnchor(pose, variant)` dışa açar — karakter havada asılı kalmaz.

### Karakter pozları

`bust` (eski webcam çerçevesi, geriye dönük uyumlu varsayılan) · `standing` ·
`walking` · `sitting_desk` · `sitting_bed` · `sleeping` · `holding_phone` ·
`shocked`. Yüz dili `CharacterHead` üzerinden hepsinde ortaktır.

### `floatingUi`

Mekânın üstünde yüzen cam efektli kartlar: `notification` · `thought` ·
`phone` · `stat` · `caption`. `afterLine` ile bir repliğe bağlanır,
`holdFrames` kadar durur.

### Önizleme

```bash
npx remotion studio          # EnvironmentShowcase kompozisyonu: 8 mekân × 3 sn
```

---

## Dikey format (9:16 Reels / Shorts)

Mekânlar 1920×1080 koordinatta çizildiği için dikey karede "cover" ölçeği
1.78× olurdu ve sahnenin yalnızca dar bir şeridi görünürdü. Bunun yerine
`stageMetrics()` (bkz. `EnvironmentStage.tsx`) kareyi daha geniş bir **bantla**
doldurur:

- ölçek = `kareYüksekliği × 0.66 / 1080`, yani sahne ~%66 yüksekliğe oturur;
- üstte/altta kalan boşluk koyu bir degradeyle kapanır, kenarlar yumuşatılır —
  HUD çipi üst banda, altyazı alt banda oturur;
- yatay kırpma `focusX` (verilmezse karakterin çapası) etrafında ortalanır, bu
  yüzden karakter her zaman karenin ortasındadır.

`PhoneChatScene` ve `DataReportScene` dikeyde ayrıca ölçeklenir ve ortalanır.
Yatay formatta hiçbir şey değişmez.

### SAPMA — dikey seri

`data/sapma.story.json` dikey seri senaryo şemasıdır (`meta` + `storyMemory` +
sahne başına `beat` / `visualData`). `scripts/import-reel.ts` bunu motorun
şemasına çevirir:

| Senaryo | Motor |
| --- | --- |
| `meta.format: "9:16"` | `width: 1080`, `height: 1920` |
| `meta.counterLabel` | `hud.counter.label` |
| `counterValue: "%41"` | `prefix: "%"` + sahnenin ilk repliğine bağlı HUD olayı |
| `beat` | sahne öncesi/sonrası boşluk (Reels temposu: 4–14 frame) |
| `chapter` | `dayLabel` (sol üst çip) |
| `sfx` | `notify.wav` · `glitch.wav` · `counter-pop.wav` · `rain.wav` · `train-door.wav` · `heartbeat.wav` |
| `visualData.location` (küçük harf) | `location` (PascalCase) |
| `visualData.floatingUi` | tek elemanlı `floatingUi` dizisi |
| `visualData.messages` | sohbet balonları (`silent: true`), repliklerden **önce** |

```bash
npm run reel:import      # data/sapma.story.json → data/sapma.json
npm run reel:mock        # süreyi tahminle hesapla
npm run reel:generate    # ElevenLabs ile gerçek seslendirme
npm run reel:render      # out/sapma.mp4 (1080×1920)
```

`build-audio.ts` artık `--in` / `--out` alır, bu yüzden aynı boru hattı birden
fazla bölümü derleyebilir.

### Süre ve kelime bütçesi

Türkçe ElevenLabs `eleven_multilingual_v2` ölçülen hızı **~1.65 kelime/saniye**
(mock tahmini 2.6 kelime/saniye optimistiktir — gerçek ses ~%9–16 daha uzun
çıkar). 58 saniyelik bir Reels bölümünde sahne geçiş boşluklarıyla birlikte
**~90–95 kelime** sığar; 130–145 kelime bu seste ~80 saniyeye karşılık gelir.
Bölüm 1 (`SAPMA #1`): 92 kelime, 12 sahne, %67 sinematik mekân, **56.4 saniye**.

---

## GÖRÜNÜRLÜK — ikinci dikey seri

Aynı `import-reel.ts` boru hattı iki seriyi birden taşır. Bu seri için eklenenler:

- **`characterOpacity`** (imza efekti): `CinematicLocationScene` alanı, figürün
  hem saydamlığını hem de kenar dağılmasını sürer — `VectorCharacter` içinde
  `opacity * entry` ve `blur((1 - opacity) * 7)px`. `1.0 → 0.82` farkı ekranda
  net okunuyor.
- **`meta.counterWorseWhen`**: `"increases"` (SAPMA, varsayılan) veya
  `"decreases"` (GÖRÜNÜRLÜK). HUD olayının rengini ve sesini buna göre seçer —
  görünürlük düşüşü uyarı rengiyle ve `counter-down.wav` ile gelir.
- Yeni `sfx` değerleri: `counter_down` · `automatic_door` · `phone_hangup` ·
  `city_ambience`.
- Yeni `floatingUi.type`: `alert_box` (uyarı tonlu bildirim kartı) ve `none`.

```bash
npm run gorunurluk:import
npm run gorunurluk:generate
npm run gorunurluk:render     # out/gorunurluk-ep1.mp4
```

Bölüm 1 (`Sensör Beni Görmedi`): 80 kelime, 12 sahne, %75 sinematik mekân,
sayaç %94 → %89, opaklık 1.0 → 0.82, **57.2 saniye**.

## V2: temalar, karakterler, yeni şablonlar

- Temalar: `src/themes/themePresets.ts` (bölüm `meta.theme`, sahne `theme`). Alanı olmayan eski bölümler `noir_dark` kalır.
- Karakter fabrikası: `src/components/ProceduralCharacter.tsx`; kadro yerleşimi `src/components/CastStage.tsx`.
- Sahneler: `ComicGridScene`, `ArtifactFocusScene`, `SplitContrastScene`, `CctvMonitorScene`, `MapTrackerScene`, `PureStoryScene`; `PhoneChatScene.uiStyle`.
- Mekânlar: `Elevator`, `MarketAisle`, `HospitalRoom`, `ParkBench`, `Rooftop`, `InterrogationRoom`.
- Senaryo biçimi ve çeşitlilik kuralları: `docs/senaryo-kurallari.md`.
- Test kompozisyonu: `TemplateGallery` (`npm run gallery:render`).

## YouTube Shorts yayını

Bir kerelik kurulum:

1. Google Cloud Console: yeni proje, **YouTube Data API v3** etkin.
2. OAuth consent screen: Test users listesine kendi Gmail adresin.
3. Credentials → OAuth client ID → **Desktop app**; JSON'u proje köküne `client_secret.json` adıyla koy.
4. `npm run yt:auth`

Her bölüm için senaryo JSON'unu `data/` içine kaydet, sonra:

```bash
npm run produce -- --episode data/bolum.story.json
```

```bash
npm run yt:dry -- --episode data/bolum.story.json --video out/24-saat_ep4.mp4
```

```bash
npm run produce:publish -- --episode data/bolum.story.json
```

| Komut | İş |
| --- | --- |
| `produce` | seslendirme (ElevenLabs kredisi harcar) + render → `out/{seri}_ep{no}.mp4` |
| `produce -- --mock` | kredisiz, sessiz deneme → `..._mock.mp4` |
| `produce:publish` | `produce` + YouTube yüklemesi |
| `yt:upload` | hazır videoyu yükler (`--episode`, `--video`, `--privacy`, `--schedule`, `--force`) |
| `yt:dry` | yüklemeden önizleme |
| `yt:comment` | video gizliyken atılamayan ilk yorumları gönderir |

`--episode` verilmezse `data/episode.json` kullanılır. `--schedule` saat dilimli
ISO tarih ister: `2026-12-10T18:00:00+03:00`. Yüklenenler
`data/upload-history.json` içine yazılır; aynı bölüm `--force` olmadan tekrar yüklenmez.

YouTube sınırları:

- API incelemesinden geçmemiş projeden yüklenen videolar **gizli kalacak şekilde kilitlenir**.
- OAuth ekranı "Testing" durumundayken giriş 7 günde bir düşer (`npm run yt:auth` tekrar).
- Gizli videoya yorum atılamaz. API yorumu sabitleyemez; sabitleme elle yapılır.
- `client_secret.json`, `yt-tokens.json` ve `.env` git'e gitmez.
