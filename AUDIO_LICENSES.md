# Audio Sources & Licensing

All audio in Sakina comes from free, publicly distributable sources. This file
documents each source so licensing is auditable before app-store submission.

---

## Quran — verse-by-verse (reader highlighting)

- **Source:** everyayah.com (`https://everyayah.com/data/...`)
- **Usage:** streamed on demand, cached locally for offline replay
- **License:** EveryAyah is a long-running free community project. The recitations
  hosted there are released for free public use and redistribution, and the site
  is used by most major Quran apps. No API key, no usage cap.
- **Code:** `lib/api/everyayah.ts`

## Quran — full surah ("play whole surah")

- **Source:** quranicaudio.com (`https://download.quranicaudio.com/quran/...`)
- **Usage:** streamed on demand, cached locally for offline replay
- **License:** QuranicAudio states its recordings are **free for everyone to
  listen, download, and distribute**. Widely used in production Islamic apps.
- **Code:** `lib/api/surahAudio.ts`

### Reciters offered (9, all verified for both verse + full-surah)
| Reciter | everyayah folder | quranicaudio path |
|---|---|---|
| Mishary Alafasy | Mishary_Rashid_Alafasy_128kbps | mishaari_raashid_al_3afaasee |
| Abdul Basit (Murattal) | Abdul_Basit_Murattal_192kbps | abdul_basit_murattal |
| Mahmoud Al-Husary | Husary_128kbps | mahmood_khaleel_al-husaree |
| Muhammad Al-Minshawi | Minshawi_Murattal_128kbps | muhammad_siddeeq_al-minshaawee |
| Abdurrahman As-Sudais | Abdurrahmaan_As-Sudais_192kbps | abdurrahmaan_as-sudays |
| Saud Al-Shuraim | Saood_ash-Shuraym_128kbps | sa3ood_al-shuraym |
| Saad Al-Ghamdi | Ghamadi_40kbps | sa3d_al-ghaamidi/complete |
| Ahmed Al-Ajamy | Ahmed_ibn_Ali_al-Ajamy_128kbps | ahmed_ibn_3ali_al-3ajamy |
| Abu Bakr Al-Shaatree | Abu_Bakr_Ash-Shaatree_128kbps | abu_bakr_ash-shaatree |

---

## Adhan (call to prayer)

- **Bundled files:** `assets/sounds/makkah.mp3`, `madinah.mp3`, `fajr_special.mp3`
- **Extra (streamed + cached):** `classic`, `short` — see `lib/athanAudio.ts`
- **Source:** islamcan.com (`https://www.islamcan.com/audio/adhan/...`)
- **License status — ACTION REQUIRED BEFORE PUBLIC RELEASE:**
  islamcan.com offers these Adhan recordings as free downloads, and they are
  very widely used. However, the site does not publish an explicit commercial-
  redistribution license. The *content* of the Adhan is a traditional call (not
  itself copyrightable), but a specific *recording* can carry the reciter's /
  recorder's rights.
  **Before publishing to the stores, do ONE of:**
  1. Confirm written permission / a clear license from the source, **or**
  2. Replace with a recording you have explicit rights to (e.g. commission a
     local muezzin from Djamaa el Djazaïr / Hassan II — also a great
     differentiator per the product brief), **or**
  3. Use a CC0 / public-domain Adhan from archive.org.
  The audio architecture (`lib/athanAudio.ts`) makes swapping the files a
  one-line change per reciter — just replace the bundled mp3 or the `cdnUrl`.

---

## How caching works (all audio)
First play streams from the CDN and saves to Expo FileSystem; every play after
is served from the local file, so the app works fully offline once a surah /
Adhan has been played or downloaded once.
