import React from "react";
import { Composition } from "remotion";
import timedEpisode from "../data/episode.timed.json";
import timedReel from "../data/sapma.timed.json";
import timedGorunurluk from "../data/gorunurluk.timed.json";
import timedGecikme from "../data/gecikme.timed.json";
import timed24 from "../data/24saat.timed.json";
import timed24b2 from "../data/24saat-ep2.timed.json";
import { episodeSchema, totalDuration } from "./types/episode";
import { EpisodeComposition } from "./EpisodeComposition";
import {
  EnvironmentShowcase,
  SHOWCASE_SHOTS,
  SHOWCASE_SHOT_FRAMES,
} from "./compositions/EnvironmentShowcase";
import { buildTemplateGallery } from "./compositions/templateGallery";
import "./style.css";

/**
 * data/episode.timed.json is produced by `npm run audio:mock` or
 * `npm run audio:generate`. Parsing it through the zod schema applies every
 * default and fails loudly on malformed data.
 */
const episode = episodeSchema.parse(timedEpisode);

/** SAPMA — dikey (9:16) Reels/Shorts bölümü. */
const reel = episodeSchema.parse(timedReel);

/** GÖRÜNÜRLÜK — dikey (9:16) Reels/Shorts bölümü. */
const gorunurluk = episodeSchema.parse(timedGorunurluk);

/** GECİKME — dikey (9:16) Reels/Shorts bölümü. */
const gecikme = episodeSchema.parse(timedGecikme);

/** 24 SAAT — V2 dikey bölüm. */
const saat24 = episodeSchema.parse(timed24);
const saat24b2 = episodeSchema.parse(timed24b2);

/** V2 test kompozisyonu: temalar ve şablonlar. */
const gallery = buildTemplateGallery();

export const RemotionRoot: React.FC = () => {
  return (
    <>
    {/* scripts/produce.ts: bölüm --props ile verilir, boyut ve süre ondan okunur */}
    <Composition
      id="Produce"
      component={EpisodeComposition}
      durationInFrames={totalDuration(episode)}
      fps={episode.fps}
      width={episode.width}
      height={episode.height}
      defaultProps={{ episode }}
      calculateMetadata={({ props }) => {
        const next = episodeSchema.parse(props.episode);
        return {
          durationInFrames: totalDuration(next),
          fps: next.fps,
          width: next.width,
          height: next.height,
          props: { episode: next },
        };
      }}
    />

    <Composition
      id="Episode"
      component={EpisodeComposition}
      durationInFrames={totalDuration(episode)}
      fps={episode.fps}
      width={episode.width}
      height={episode.height}
      defaultProps={{ episode }}
    />

    {/* Dikey seri: 1080×1920 */}
    <Composition
      id="Reel"
      component={EpisodeComposition}
      durationInFrames={totalDuration(reel)}
      fps={reel.fps}
      width={reel.width}
      height={reel.height}
      defaultProps={{ episode: reel }}
    />

    <Composition
      id="Gorunurluk"
      component={EpisodeComposition}
      durationInFrames={totalDuration(gorunurluk)}
      fps={gorunurluk.fps}
      width={gorunurluk.width}
      height={gorunurluk.height}
      defaultProps={{ episode: gorunurluk }}
    />

    <Composition
      id="Gecikme"
      component={EpisodeComposition}
      durationInFrames={totalDuration(gecikme)}
      fps={gecikme.fps}
      width={gecikme.width}
      height={gecikme.height}
      defaultProps={{ episode: gecikme }}
    />

    <Composition
      id="Saat24"
      component={EpisodeComposition}
      durationInFrames={totalDuration(saat24)}
      fps={saat24.fps}
      width={saat24.width}
      height={saat24.height}
      defaultProps={{ episode: saat24 }}
    />

    <Composition
      id="Saat24B2"
      component={EpisodeComposition}
      durationInFrames={totalDuration(saat24b2)}
      fps={saat24b2.fps}
      width={saat24b2.width}
      height={saat24b2.height}
      defaultProps={{ episode: saat24b2 }}
    />

    <Composition
      id="TemplateGallery"
      component={EpisodeComposition}
      durationInFrames={totalDuration(gallery)}
      fps={gallery.fps}
      width={gallery.width}
      height={gallery.height}
      defaultProps={{ episode: gallery }}
    />

    {/* Mekân kütüphanesinin tamamı — Studio'da tek seferde incelemek için */}
    <Composition
      id="EnvironmentShowcase"
      component={EnvironmentShowcase}
      durationInFrames={SHOWCASE_SHOTS.length * SHOWCASE_SHOT_FRAMES}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{ width: 1920, height: 1080 }}
    />
    </>
  );
};
