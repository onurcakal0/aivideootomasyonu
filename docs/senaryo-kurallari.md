# Senaryo kuralları (V2)

`meta.theme` taşıyan her senaryo V2 sayılır. 1–4. maddelerin ölçülebilir kısmını
`scripts/story-v2.ts` denetler; ihlalde `import-reel.ts` hata verip durur.

## Zorunlu

1. **Tema seçimi.** Her hikâyeyi karanlık modda yazma; `meta.theme` türe göre seçilir:
   - `noir_dark`: gece, gerilim.
   - `warm_editorial`: günlük hayat, insan hikâyeleri, dram.
   - `daylight_clean`: sosyal deney, ironi, gündüz olayları.
   - `retro_analog`: gizem, geçmişe dönüş, nostalji.
   - `clinical_white`: hastane, deney, bilim kurgu, psikolojik test.
2. **Telefon kotası.** 60 saniyede `PhoneChatScene` en fazla 1 sahne. Telefonla
   ilgisi olmayan hikâyede 0. Bilgiyi `ArtifactFocusScene`, `CctvMonitorScene`
   veya karakter diyaloğuyla ver. (denetlenir: ≤ 1)
3. **Şablon zenginliği.** Bölümde en az 4 farklı sahne tipi. (denetlenir)
4. **Çoklu karakter.** En az 2 farklı görünümlü karakter tanımla ve en az bir
   sahnede yan yana veya karşı karşıya getir. (denetlenir)
5. **Konu çeşitliliği.** "Telefonuma gizemli uygulama/sayaç geldi" klişesini
   tekrarlama. Kalıplar arasında dön (elle takip edilir):
   - *Fiziksel gizem:* kâğıt, kasa, unutulmuş çanta, garip bir komşu kuralı.
   - *Sosyal / ahlaki ikilem:* asansör, market, iş yeri; izleyiciyi ikiye bölen olay.
   - *Zaman / hafıza kırılması:* aynı günü farklı yaşayan iki kişi, eski fotoğraf,
     güvenlik kamerası kaydı.
   - *Sessiz ters köşe:* `warm_editorial` veya `daylight_clean` ile sıcak ve normal
     başlar, son 12 saniyede anlam tamamen değişir.

## Senaryo biçimi

Kök: `meta` (`theme` zorunlu, `counterLabel` isteğe bağlı), `characters`, `scenes`.

`characters[]`: `id`, `name`, `silhouette`, `skinTone`, `hairStyle`, `hairColor`,
`outfit`, `outfitColor`, `accessory`, `expression`, `pose`, `voice`
(`scripts/voices.ts` adlarından biri). Anlatıcının id'si `protagonist`.

Sahne içinde karakter: `{ "id", "position": "left|center|right|far", "facing": "left|right", "pose"?, "expression"? }`.

Mekânlar: `bedroom`, `street`, `home_exterior`, `living_room`, `office`, `school`,
`transit_cafe`, `city_skyline`, `elevator`, `market_aisle` (`aisle|checkout`),
`hospital_room` (`room|corridor|waiting`), `park_bench` (`summer|autumn`),
`rooftop`, `interrogation_room`.

| `sceneType` | `visualData` alanları |
| --- | --- |
| `CinematicLocationScene` | `location`, `characters`, `crowd`, `floatingUi` |
| `PureStoryScene` | `location`, `characters`, `crowd` |
| `ComicGridScene` | `headline?`, `panels[2–3]`: `location`, `characters`, `caption`, `bubble` |
| `SplitContrastScene` | `top`, `bottom`: `label`, `location`, `characters`, `theme?`; `bottomAfterLine?` |
| `ArtifactFocusScene` | `variant`, `surface`, `title`, `body[]`, `footer`, `highlight`, `mark` |
| `CctvMonitorScene` | `location`, `mode`, `cameraCode`, `startClock`, `dateLabel`, `annotation`, `characters` |
| `MapTrackerScene` | `title`, `from`/`to`: `{label,x,y}` (0–100), `distanceLabel`, `etaLabel` |
| `PhoneChatScene` | `uiStyle`, `appearance`, `contactName`, `contactStatus`, `clock`, `amount`, `messages[]` |
| `DataReportScene` | `headline`, `stats[]`, `bullets[]` |

Artifact `variant`: `handwritten_note`, `newspaper_clip`, `receipt_bill`,
`train_ticket`, `id_card`, `sticky_note`, `envelope`.

Telefon `uiStyle`: `chat`, `incoming_call`, `bank_app`, `news_breaking`,
`notes_app`, `lockscreen`.

## YouTube Shorts metadata alanı (senaryo prompt'una eklenecek blok)

```text
### YOUTUBE SHORTS METADATA ALANI (JSON KÖKÜNE EKLE)
JSON çıktısının köküne mutlaka şu `youtube` objesini ekle:
"youtube": {
  "title": "Merak uyandıran, max 65 karakterlik Türkçe Shorts başlığı | SERİ ADI BÖLÜM X #Shorts",
  "description": "İlk 2 satırda merak kancası + bölüm özeti.\n\nSen olsan ne yapardın? Yorumlara yaz!\n\n(Bu içerik özgün kurgudur.)\n#Shorts #HangiHikaye #AnimasyonHikaye #Gerilim",
  "tags": ["hangi hikaye", "shorts hikaye", "animasyon hikaye", "ne olurdu", "kısa gerilim", "türkçe animasyon", "SERİ_ADI", "BÖLÜM_KONUSU"],
  "pinnedComment": "İzleyiciyi doğrudan tartışmaya sokan keskin A/B yorum sorusu",
  "categoryId": "24"
}
```

`title` en fazla 100 karakter olmalı; aşarsa içe aktarma hata verir. Alan hiç
yoksa yükleyici başlık, açıklama ve etiketleri kendisi üretir.
