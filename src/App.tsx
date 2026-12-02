import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import type { ThreeEvent } from "@react-three/fiber";
import { Html, OrbitControls, Stars, Trail } from "@react-three/drei";
import { motion } from "framer-motion";
import {
  Building2,
  Cloud,
  Compass,
  Crosshair,
  Layers,
  LocateFixed,
  Map,
  Mountain,
  Pause,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  SunMedium,
  Volume2,
} from "lucide-react";
import { Suspense, useEffect, useMemo, useRef } from "react";
import {
  AdditiveBlending,
  BackSide,
  Group,
  Mesh,
  ShaderMaterial,
  TextureLoader,
  Vector3,
} from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import "./App.css";
import { cities, textureUrls, visualModes, type VisualMode } from "./data";
import { easeInOutCubic, getSunDirection, latLngToVector3, vector3ToLatLng } from "./geo";
import { useGlobeStore } from "./store";

const layerItems = [
  { key: "clouds", label: "云层", icon: Cloud },
  { key: "atmosphere", label: "大气", icon: SunMedium },
  { key: "terrain", label: "地形", icon: Mountain },
  { key: "labels", label: "标签", icon: Map },
  { key: "buildings", label: "建筑", icon: Building2 },
  { key: "weather", label: "天气", icon: Layers },
  { key: "aurora", label: "极光", icon: Sparkles },
] as const;

function EarthShader() {
  const [dayMap, nightMap, normalMap, specularMap] = useLoader(TextureLoader, [
    textureUrls.day,
    textureUrls.night,
    textureUrls.normal,
    textureUrls.specular,
  ]);
  const visualMode = useGlobeStore((state) => state.visualMode);
  const terrain = useGlobeStore((state) => state.layers.terrain);
  const hour = useGlobeStore((state) => state.hour);
  const flyToCoordinates = useGlobeStore((state) => state.flyToCoordinates);
  const materialRef = useRef<ShaderMaterial>(null);

  const material = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: {
          dayMap: { value: dayMap },
          nightMap: { value: nightMap },
          normalMap: { value: normalMap },
          specularMap: { value: specularMap },
          sunDirection: { value: getSunDirection(12) },
          mode: { value: 0 },
          terrainBoost: { value: 1 },
        },
        vertexShader: `
          varying vec2 vUv;
          varying vec3 vNormal;
          varying vec3 vWorldPosition;

          void main() {
            vUv = uv;
            vNormal = normalize(normalMatrix * normal);
            vec4 worldPosition = modelMatrix * vec4(position, 1.0);
            vWorldPosition = worldPosition.xyz;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform sampler2D dayMap;
          uniform sampler2D nightMap;
          uniform sampler2D normalMap;
          uniform sampler2D specularMap;
          uniform vec3 sunDirection;
          uniform float mode;
          uniform float terrainBoost;
          varying vec2 vUv;
          varying vec3 vNormal;
          varying vec3 vWorldPosition;

          void main() {
            vec3 normalSample = texture2D(normalMap, vUv).rgb * 2.0 - 1.0;
            vec3 normal = normalize(vNormal + normalSample * 0.12 * terrainBoost);
            float sunlight = dot(normalize(vWorldPosition), normalize(sunDirection));
            float dayAmount = smoothstep(-0.18, 0.34, sunlight);
            float nightAmount = 1.0 - smoothstep(-0.24, 0.18, sunlight);
            vec3 dayColor = texture2D(dayMap, vUv).rgb;
            vec3 nightColor = texture2D(nightMap, vUv).rgb;
            float waterMask = texture2D(specularMap, vUv).r;
            vec3 waterTint = vec3(0.02, 0.16, 0.26) * waterMask * (0.65 + dayAmount);
            vec3 color = mix(dayColor * 0.18, dayColor * (0.72 + dayAmount * 0.64), dayAmount);
            color += nightColor * nightAmount * 1.75;
            color += waterTint;
            color += pow(max(sunlight, 0.0), 18.0) * waterMask * vec3(0.45, 0.72, 0.95);

            if (mode == 1.0) {
              color = nightColor * 2.2 + dayColor * 0.08;
            } else if (mode == 2.0) {
              color = mix(color, vec3(color.r * 1.1, color.g * 0.96, color.b * 0.78), 0.42);
              color += normalSample.g * 0.07;
            } else if (mode == 3.0) {
              float mono = dot(dayColor, vec3(0.32, 0.44, 0.24));
              color = vec3(0.03, 0.09, 0.13) + mono * vec3(0.18, 0.36, 0.44);
              color += nightColor * nightAmount * 0.65;
            } else if (mode == 4.0) {
              color = mix(color, vec3(0.08, 0.24, 0.36), 0.18);
            }

            float rim = pow(1.0 - max(dot(normalize(vNormal), vec3(0.0, 0.0, 1.0)), 0.0), 2.0);
            color += rim * vec3(0.03, 0.18, 0.28);
            gl_FragColor = vec4(color, 1.0);
          }
        `,
      }),
    [dayMap, nightMap, normalMap, specularMap],
  );

  useFrame(() => {
    if (!materialRef.current) return;
    materialRef.current.uniforms.sunDirection.value = getSunDirection(hour);
    materialRef.current.uniforms.terrainBoost.value = terrain ? 1.8 : 0.35;
    materialRef.current.uniforms.mode.value =
      visualMode === "night"
        ? 1
        : visualMode === "terrain"
          ? 2
          : visualMode === "clean"
            ? 3
            : visualMode === "labels"
              ? 4
              : 0;
  });

  const onDoubleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    const coords = vector3ToLatLng(event.point);
    flyToCoordinates(coords.lat, coords.lng);
  };

  return (
    <mesh onDoubleClick={onDoubleClick}>
      <sphereGeometry args={[1, 128, 128]} />
      <primitive object={material} ref={materialRef} attach="material" />
    </mesh>
  );
}

function CloudLayer() {
  const clouds = useGlobeStore((state) => state.layers.clouds);
  const texture = useLoader(TextureLoader, textureUrls.clouds);
  const ref = useRef<Mesh>(null);

  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * 0.012;
  });

  if (!clouds) return null;

  return (
    <mesh ref={ref}>
      <sphereGeometry args={[1.015, 96, 96]} />
      <meshStandardMaterial
        map={texture}
        transparent
        opacity={0.34}
        depthWrite={false}
        blending={AdditiveBlending}
      />
    </mesh>
  );
}

function Atmosphere() {
  const visible = useGlobeStore((state) => state.layers.atmosphere);
  if (!visible) return null;

  return (
    <mesh scale={1.11}>
      <sphereGeometry args={[1, 96, 96]} />
      <shaderMaterial
        transparent
        side={BackSide}
        blending={AdditiveBlending}
        depthWrite={false}
        vertexShader={`
          varying vec3 vNormal;
          void main() {
            vNormal = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `}
        fragmentShader={`
          varying vec3 vNormal;
          void main() {
            float intensity = pow(0.72 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.8);
            gl_FragColor = vec4(0.24, 0.68, 1.0, 1.0) * intensity;
          }
        `}
      />
    </mesh>
  );
}

function Aurora() {
  const visible = useGlobeStore((state) => state.layers.aurora);
  const ref = useRef<Group>(null);

  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y -= delta * 0.05;
  });

  if (!visible) return null;

  return (
    <group ref={ref}>
      {[0.64, -0.64].map((y) => (
        <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.75, 0.012, 12, 180]} />
          <meshBasicMaterial
            color={y > 0 ? "#5dffca" : "#a48bff"}
            transparent
            opacity={0.34}
            blending={AdditiveBlending}
          />
        </mesh>
      ))}
    </group>
  );
}

function CityMarkers() {
  const labels = useGlobeStore((state) => state.layers.labels);
  const visualMode = useGlobeStore((state) => state.visualMode);
  const flyToCity = useGlobeStore((state) => state.flyToCity);
  const selectedCity = useGlobeStore((state) => state.selectedCity);
  const visible = labels || visualMode === "labels";

  if (!visible) return null;

  return (
    <group>
      {cities.map((city) => {
        const position = latLngToVector3(city.lat, city.lng, 1.035);
        const active = selectedCity?.name === city.name;
        return (
          <group key={city.name} position={position}>
            <mesh onClick={() => flyToCity(city)}>
              <sphereGeometry args={[active ? 0.018 : 0.012, 18, 18]} />
              <meshBasicMaterial color={active ? "#ffffff" : "#61d6ff"} />
            </mesh>
            <Html distanceFactor={active ? 2.7 : 3.2} center>
              <button className={`pin ${active ? "active" : ""}`} onClick={() => flyToCity(city)}>
                <span />
                {city.name}
              </button>
            </Html>
          </group>
        );
      })}
    </group>
  );
}

function WeatherOverlay() {
  const visible = useGlobeStore((state) => state.layers.weather);
  const ref = useRef<Group>(null);

  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * 0.028;
  });

  if (!visible) return null;

  return (
    <group ref={ref}>
      {Array.from({ length: 7 }).map((_, index) => (
        <mesh
          key={index}
          position={latLngToVector3(44 - index * 14, -145 + index * 42, 1.045)}
          rotation={[Math.PI / 2.3, index, 0]}
        >
          <torusGeometry args={[0.1 + index * 0.01, 0.003, 8, 80]} />
          <meshBasicMaterial color="#7de0ff" transparent opacity={0.22} blending={AdditiveBlending} />
        </mesh>
      ))}
    </group>
  );
}

function BuildingConstellation() {
  const visible = useGlobeStore((state) => state.layers.buildings);
  if (!visible) return null;

  return (
    <group>
      {cities.map((city, cityIndex) =>
        Array.from({ length: 8 }).map((_, index) => {
          const offsetLat = city.lat + Math.sin(index * 1.7) * 0.55;
          const offsetLng = city.lng + Math.cos(index * 1.2) * 0.65;
          const position = latLngToVector3(offsetLat, offsetLng, 1.04 + index * 0.002);
          return (
            <mesh key={`${city.name}-${index}`} position={position} lookAt={[0, 0, 0]}>
              <boxGeometry args={[0.006, 0.006, 0.035 + ((cityIndex + index) % 4) * 0.01]} />
              <meshBasicMaterial color="#9ee9ff" transparent opacity={0.48} />
            </mesh>
          );
        }),
      )}
    </group>
  );
}

function CameraRig() {
  const controls = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const flightTarget = useGlobeStore((state) => state.flightTarget);
  const idleRotation = useGlobeStore((state) => state.idleRotation);
  const setIdleRotation = useGlobeStore((state) => state.setIdleRotation);
  const flight = useRef<{
    startTime: number;
    duration: number;
    from: Vector3;
    to: Vector3;
  } | null>(null);

  useEffect(() => {
    camera.position.set(0.12, 0.58, 4.85);
    camera.lookAt(0, 0, 0);
  }, [camera]);

  useEffect(() => {
    if (!flightTarget) return;
    const direction = latLngToVector3(flightTarget.lat, flightTarget.lng, 1).normalize();
    const side = new Vector3().crossVectors(direction, new Vector3(0, 1, 0)).normalize();
    const lift = new Vector3(0, flightTarget.name === "地球全景" ? 0.24 : 0.08, 0);
    flight.current = {
      startTime: performance.now(),
      duration: flightTarget.name === "地球全景" ? 2200 : 3300,
      from: camera.position.clone(),
      to: direction.multiplyScalar(flightTarget.altitude).add(side.multiplyScalar(0.24)).add(lift),
    };
  }, [camera, flightTarget]);

  useFrame(() => {
    const control = controls.current;
    if (!control) return;

    if (flight.current) {
      const elapsed = performance.now() - flight.current.startTime;
      const progress = Math.min(elapsed / flight.current.duration, 1);
      const eased = easeInOutCubic(progress);
      const arc = Math.sin(progress * Math.PI) * 0.34;
      camera.position.lerpVectors(flight.current.from, flight.current.to, eased);
      camera.position.addScaledVector(camera.position.clone().normalize(), arc);
      control.target.lerp(new Vector3(0, 0, 0), 0.08);
      if (progress >= 1) flight.current = null;
    } else if (idleRotation) {
      camera.position.applyAxisAngle(new Vector3(0, 1, 0), 0.00072);
    }

    control.update();
  });

  return (
    <OrbitControls
      ref={controls}
      enableDamping
      dampingFactor={0.055}
      rotateSpeed={0.42}
      zoomSpeed={0.58}
      panSpeed={0.3}
      minDistance={1.45}
      maxDistance={6.2}
      onStart={() => setIdleRotation(false)}
    />
  );
}

function GlobeScene() {
  const hour = useGlobeStore((state) => state.hour);
  const realTime = useGlobeStore((state) => state.realTime);
  const setHour = useGlobeStore((state) => state.setHour);

  useEffect(() => {
    if (!realTime) return;
    const interval = window.setInterval(() => {
      const now = new Date();
      setHour(now.getHours() + now.getMinutes() / 60);
    }, 30_000);
    return () => window.clearInterval(interval);
  }, [realTime, setHour]);

  const sun = getSunDirection(hour);

  return (
    <>
      <color attach="background" args={["#02050c"]} />
      <fog attach="fog" args={["#02050c", 4.8, 9]} />
      <ambientLight intensity={0.18} />
      <directionalLight position={[sun.x * 4, sun.y * 4, sun.z * 4]} intensity={3.1} color="#ffffff" />
      <pointLight position={[-3.4, 1.8, 2.2]} intensity={0.5} color="#6ed9ff" />
      <Stars radius={100} depth={42} count={4200} factor={4} saturation={0.25} fade speed={0.35} />
      <Suspense fallback={null}>
        <group>
          <EarthShader />
          <CloudLayer />
          <Atmosphere />
          <Aurora />
          <WeatherOverlay />
          <BuildingConstellation />
          <CityMarkers />
        </group>
      </Suspense>
      <Trail width={1.5} length={8} color="#78dcff" attenuation={(width) => width}>
        <mesh position={[sun.x * 1.42, sun.y * 1.42, sun.z * 1.42]}>
          <sphereGeometry args={[0.018, 16, 16]} />
          <meshBasicMaterial color="#fff5c2" />
        </mesh>
      </Trail>
      <CameraRig />
    </>
  );
}

function Interface() {
  const selectedCity = useGlobeStore((state) => state.selectedCity);
  const visualMode = useGlobeStore((state) => state.visualMode);
  const layers = useGlobeStore((state) => state.layers);
  const search = useGlobeStore((state) => state.search);
  const hour = useGlobeStore((state) => state.hour);
  const realTime = useGlobeStore((state) => state.realTime);
  const tourActive = useGlobeStore((state) => state.tourActive);
  const setSearch = useGlobeStore((state) => state.setSearch);
  const setVisualMode = useGlobeStore((state) => state.setVisualMode);
  const toggleLayer = useGlobeStore((state) => state.toggleLayer);
  const setHour = useGlobeStore((state) => state.setHour);
  const setRealTime = useGlobeStore((state) => state.setRealTime);
  const setTourActive = useGlobeStore((state) => state.setTourActive);
  const flyToCity = useGlobeStore((state) => state.flyToCity);
  const resetView = useGlobeStore((state) => state.resetView);
  const matches = cities.filter((city) =>
    `${city.name}${city.country}`.toLowerCase().includes(search.trim().toLowerCase()),
  );

  useEffect(() => {
    if (!tourActive) return;
    let index = 0;
    flyToCity(cities[index]);
    const interval = window.setInterval(() => {
      index = (index + 1) % cities.length;
      flyToCity(cities[index]);
    }, 5200);
    return () => window.clearInterval(interval);
  }, [flyToCity, tourActive]);

  return (
    <div className="interface">
      <motion.header className="topbar" initial={{ y: -24, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
        <div className="brand">
          <span className="brand-mark">
            <Compass size={18} />
          </span>
          <div>
            <p>ORBITAL ATLAS</p>
            <strong>电影级交互地球</strong>
          </div>
        </div>
        <div className="search">
          <Search size={16} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="搜索城市"
            aria-label="搜索城市"
          />
          {search && (
            <div className="search-results">
              {matches.slice(0, 5).map((city) => (
                <button key={city.name} onClick={() => flyToCity(city)}>
                  {city.name}
                  <span>{city.country}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </motion.header>

      <motion.aside className="panel left-panel" initial={{ x: -28, opacity: 0 }} animate={{ x: 0, opacity: 1 }}>
        <div className="section-title">
          <Layers size={16} />
          视觉模式
        </div>
        <div className="mode-grid">
          {visualModes.map((mode) => (
            <button
              key={mode.id}
              className={visualMode === mode.id ? "active" : ""}
              onClick={() => setVisualMode(mode.id as VisualMode)}
            >
              {mode.label}
            </button>
          ))}
        </div>
        <div className="section-title">
          <Crosshair size={16} />
          快速飞往
        </div>
        <div className="city-list">
          {cities.map((city) => (
            <button key={city.name} onClick={() => flyToCity(city)}>
              <span>{city.name}</span>
              <small>{city.country}</small>
            </button>
          ))}
        </div>
      </motion.aside>

      <motion.aside className="panel right-panel" initial={{ x: 28, opacity: 0 }} animate={{ x: 0, opacity: 1 }}>
        <div className="section-title">
          <Sparkles size={16} />
          图层
        </div>
        <div className="layer-list">
          {layerItems.map(({ key, label, icon: Icon }) => (
            <button key={key} className={layers[key] ? "active" : ""} onClick={() => toggleLayer(key)}>
              <Icon size={16} />
              <span>{label}</span>
              <i />
            </button>
          ))}
        </div>
        <div className="timebox">
          <div className="time-head">
            <span>太阳时间</span>
            <button className={realTime ? "active" : ""} onClick={() => setRealTime(!realTime)}>
              实时
            </button>
          </div>
          <input
            type="range"
            min="0"
            max="24"
            step="0.1"
            value={hour}
            onChange={(event) => setHour(Number(event.target.value))}
            aria-label="太阳时间"
          />
          <strong>{`${Math.floor(hour).toString().padStart(2, "0")}:${Math.round((hour % 1) * 60)
            .toString()
            .padStart(2, "0")}`}</strong>
        </div>
      </motion.aside>

      <motion.div className="bottom-actions" initial={{ y: 28, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
        <button onClick={() => setTourActive(!tourActive)}>
          {tourActive ? <Pause size={17} /> : <Play size={17} />}
          {tourActive ? "暂停导览" : "导览模式"}
        </button>
        <button onClick={resetView}>
          <RotateCcw size={17} />
          全景
        </button>
        <button className="quiet">
          <Volume2 size={17} />
          环境音
        </button>
      </motion.div>

      {selectedCity && (
        <motion.div
          key={selectedCity.name}
          className="info-card"
          initial={{ y: 24, opacity: 0, scale: 0.96 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
        >
          <div className="info-kicker">
            <LocateFixed size={15} />
            {selectedCity.country}
          </div>
          <h2>{selectedCity.name}</h2>
          <p>{selectedCity.note}</p>
          <div className="coords">
            <span>{selectedCity.lat.toFixed(3)}°</span>
            <span>{selectedCity.lng.toFixed(3)}°</span>
          </div>
        </motion.div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <main className="app">
      <div className="scanline" />
      <Canvas
        camera={{ position: [0.12, 0.58, 4.85], fov: 42, near: 0.1, far: 100 }}
        dpr={[1, 1.8]}
        gl={{ antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: true }}
      >
        <GlobeScene />
      </Canvas>
      <Interface />
      <div className="vignette" />
    </main>
  );
}
