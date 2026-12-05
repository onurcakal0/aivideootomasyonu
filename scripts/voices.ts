/**
 * scripts/voices.ts
 *
 * Türkçe seslendirme havuzu. Ses kimlikleri tek yerde dursun diye burada;
 * senaryo dönüştürücüleri ve ses boru hattı buradan okur.
 *
 * Hepsi ElevenLabs kütüphanesindeki ana dili Türkçe seslerdir — İngilizce bir
 * sesin Türkçe okumasından belirgin biçimde daha doğal ve yaklaşık %10-15 daha
 * hızlı, ki bu 58 saniyelik Reels bütçesinde doğrudan kelime kazancı demek.
 */
export const TURKISH_VOICES = {
  /** Spiker tonu, güven veren, net. Serilerin varsayılan anlatıcısı. */
  resul: "6lyzNsM2e0qlPBVWEbqF",
  /** Genç erkek, standart İstanbul aksanı. */
  tugay: "0yPH5QBdN7W2kpLjfaL4",
  /** Podcast sunucusu; dinamik ve genç. */
  semih: "djCrLiIhRk9t9j1Zxmy4",
  /** Doğal, sıcak, tok. */
  cembatur: "vVqDqoxa4ht6QEBdFQqM",
  /** Sıcak İstanbul aksanı, derin. */
  derin: "MPCKIZ3HOivhhSU4qHhg",
  /** Sıcak kadın sesi. */
  kardelen: "LvFxTamtOiqhqMaPwk9Z",
  /** Zarif kadın sesi. */
  zeynep: "NWc9YnQGIYYS3jEBQKN5",
} as const;

/** Dikey serilerde birinci şahıs anlatıcı. */
export const DEFAULT_NARRATOR_VOICE = TURKISH_VOICES.resul;
/** Sistem / karşı taraf sesi; anlatıcıdan ayrışsın diye kadın. */
export const DEFAULT_SYSTEM_VOICE = TURKISH_VOICES.kardelen;
