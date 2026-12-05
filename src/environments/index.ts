import type { LocationId } from "../types/episode";
import type { EnvironmentModule } from "./types";
import { CitySkylineEnv, citySkylineAnchor } from "./CitySkylineEnv";
import { StreetEnv, streetAnchor } from "./StreetEnv";
import { HomeExteriorEnv, homeExteriorAnchor } from "./HomeExteriorEnv";
import { BedroomEnv, bedroomAnchor } from "./BedroomEnv";
import { LivingRoomEnv, livingRoomAnchor } from "./LivingRoomEnv";
import { OfficeEnv, officeAnchor } from "./OfficeEnv";
import { SchoolEnv, schoolAnchor } from "./SchoolEnv";
import { TransitCafeEnv, transitCafeAnchor } from "./TransitCafeEnv";
import { ElevatorEnv, elevatorAnchor } from "./ElevatorEnv";
import { MarketAisleEnv, marketAisleAnchor } from "./MarketAisleEnv";
import { HospitalRoomEnv, hospitalRoomAnchor } from "./HospitalRoomEnv";
import { ParkBenchEnv, parkBenchAnchor } from "./ParkBenchEnv";
import { RooftopEnv, rooftopAnchor } from "./RooftopEnv";
import { InterrogationRoomEnv, interrogationAnchor } from "./InterrogationRoomEnv";
import { CasinoEnv, casinoAnchor } from "./CasinoEnv";

/**
 * Mekân kütüphanesi. Sahne şemasındaki `location` değeri doğrudan buraya
 * bakar; yeni bir mekân eklemek için şemaya adını ekleyip buraya kaydet.
 */
export const ENVIRONMENTS: Record<LocationId, EnvironmentModule> = {
  CitySkyline: { Component: CitySkylineEnv, anchor: citySkylineAnchor, label: "Şehir Silueti" },
  Street: { Component: StreetEnv, anchor: streetAnchor, label: "Sokak" },
  HomeExterior: { Component: HomeExteriorEnv, anchor: homeExteriorAnchor, label: "Ev Dışı" },
  Bedroom: { Component: BedroomEnv, anchor: bedroomAnchor, label: "Yatak Odası" },
  LivingRoom: { Component: LivingRoomEnv, anchor: livingRoomAnchor, label: "Oturma Odası" },
  Office: { Component: OfficeEnv, anchor: officeAnchor, label: "Ofis" },
  School: {
    Component: SchoolEnv,
    anchor: schoolAnchor,
    variants: ["classroom", "hallway"],
    label: "Okul",
  },
  TransitCafe: {
    Component: TransitCafeEnv,
    anchor: transitCafeAnchor,
    variants: ["cafe", "commute"],
    label: "Kafe / Metro",
  },
  Casino: { Component: CasinoEnv, anchor: casinoAnchor, label: "Kumarhane", variants: ["roulette", "poker", "slots", "chips"] },
  Elevator: { Component: ElevatorEnv, anchor: elevatorAnchor, label: "Asansör" },
  MarketAisle: { Component: MarketAisleEnv, anchor: marketAisleAnchor, label: "Market", variants: ["aisle", "checkout"] },
  HospitalRoom: { Component: HospitalRoomEnv, anchor: hospitalRoomAnchor, label: "Hastane", variants: ["room", "corridor", "waiting"] },
  ParkBench: { Component: ParkBenchEnv, anchor: parkBenchAnchor, label: "Park", variants: ["summer", "autumn"] },
  Rooftop: { Component: RooftopEnv, anchor: rooftopAnchor, label: "Çatı" },
  InterrogationRoom: { Component: InterrogationRoomEnv, anchor: interrogationAnchor, label: "Sorgu Odası" },
};

export * from "./lighting";
export type { EnvironmentProps, EnvironmentModule } from "./types";
