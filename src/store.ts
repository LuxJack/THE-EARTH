import { create } from "zustand";
import { cities, type City, type VisualMode } from "./data";

type Layers = {
  clouds: boolean;
  atmosphere: boolean;
  terrain: boolean;
  labels: boolean;
  buildings: boolean;
  weather: boolean;
  aurora: boolean;
};

type FlightTarget = City & { nonce: number };

type GlobeState = {
  selectedCity: City | null;
  flightTarget: FlightTarget | null;
  visualMode: VisualMode;
  layers: Layers;
  realTime: boolean;
  hour: number;
  tourActive: boolean;
  idleRotation: boolean;
  search: string;
  flyToCity: (city: City) => void;
  flyToCoordinates: (lat: number, lng: number) => void;
  resetView: () => void;
  setVisualMode: (mode: VisualMode) => void;
  toggleLayer: (layer: keyof Layers) => void;
  setHour: (hour: number) => void;
  setRealTime: (realTime: boolean) => void;
  setTourActive: (active: boolean) => void;
  setIdleRotation: (active: boolean) => void;
  setSearch: (search: string) => void;
};

const makeTarget = (city: City): FlightTarget => ({
  ...city,
  nonce: Date.now() + Math.random(),
});

export const useGlobeStore = create<GlobeState>((set) => ({
  selectedCity: null,
  flightTarget: null,
  visualMode: "satellite",
  layers: {
    clouds: true,
    atmosphere: true,
    terrain: true,
    labels: true,
    buildings: false,
    weather: false,
    aurora: true,
  },
  realTime: true,
  hour: new Date().getHours() + new Date().getMinutes() / 60,
  tourActive: false,
  idleRotation: true,
  search: "",
  flyToCity: (city) =>
    set({
      selectedCity: city,
      flightTarget: makeTarget(city),
      idleRotation: false,
    }),
  flyToCoordinates: (lat, lng) => {
    const city: City = {
      name: "选定地点",
      country: "地球表面",
      lat,
      lng,
      altitude: 2.1,
      note: `${lat.toFixed(2)}°, ${lng.toFixed(2)}°`,
    };
    set({ selectedCity: city, flightTarget: makeTarget(city), idleRotation: false });
  },
  resetView: () =>
    set({
      selectedCity: null,
      flightTarget: makeTarget({
        ...cities[0],
        name: "地球全景",
        country: "低轨视角",
        lat: 16,
        lng: 104,
        altitude: 4.7,
        note: "从太空俯瞰昼夜交界线、大气层和城市灯光。",
      }),
      idleRotation: true,
    }),
  setVisualMode: (visualMode) =>
    set((state) => ({
      visualMode,
      layers: {
        ...state.layers,
        labels: visualMode === "labels" ? true : state.layers.labels,
        terrain: visualMode === "terrain" ? true : state.layers.terrain,
      },
    })),
  toggleLayer: (layer) =>
    set((state) => ({ layers: { ...state.layers, [layer]: !state.layers[layer] } })),
  setHour: (hour) => set({ hour, realTime: false }),
  setRealTime: (realTime) => set({ realTime }),
  setTourActive: (tourActive) => set({ tourActive, idleRotation: !tourActive }),
  setIdleRotation: (idleRotation) => set({ idleRotation }),
  setSearch: (search) => set({ search }),
}));
