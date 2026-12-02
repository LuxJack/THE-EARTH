# Orbital Atlas

A cinematic browser-based 3D Earth application built with React, TypeScript, Vite, Three.js, React Three Fiber, and Drei.

The app focuses on a polished first impression: a luminous Earth in space, atmospheric glow, day/night lighting, city lights, animated clouds, aurora effects, smooth orbit controls, city fly-to shortcuts, search, tour mode, and a restrained command-center UI.

## Run Locally

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

Preview the production build:

```bash
npm run preview
```

## Features

- Fully interactive 3D globe with drag rotation, wheel zoom, touch controls, damping, and cinematic idle rotation.
- Double-click any point on Earth to fly the camera to that location.
- City shortcuts for New York, Los Angeles, London, Paris, Shanghai, Sydney, Dubai, and Rio de Janeiro.
- Tour mode that automatically flies between major cities.
- Visual modes: satellite, labels, night, terrain-enhanced, and clean Earth.
- Toggleable layers: clouds, atmosphere, terrain enhancement, labels, 3D building accents, weather overlay placeholder, and aurora.
- Real-time sun direction with a manual time slider.
- Responsive UI that keeps the desktop command-center layout and simplifies controls on smaller screens.

## Data Sources

The initial version uses free public texture assets from the Three.js examples collection:

- Earth daylight texture
- Earth city lights texture
- Earth clouds texture
- Earth normal map
- Earth specular/water mask
- Starfield background

These are referenced remotely from `https://threejs.org/examples/textures/planets/` so the project runs without API keys or paid services.

## Implementation Notes

- The Earth surface uses a custom shader to blend daylight satellite imagery with night city lights based on the sun direction.
- Terrain mode is a visual enhancement using normal/specular texture data, not a true elevation-tile terrain mesh.
- 3D buildings and weather are lightweight visual overlays in v1. They are structured as toggleable layers so real data providers can be connected later.
- The app avoids CesiumJS in this version to prioritize a highly controlled cinematic look, low setup friction, and smooth browser performance.
