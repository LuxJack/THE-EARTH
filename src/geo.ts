import { MathUtils, Vector3 } from "three";

export const EARTH_RADIUS = 1;

export function latLngToVector3(lat: number, lng: number, radius = EARTH_RADIUS) {
  const phi = MathUtils.degToRad(90 - lat);
  const theta = MathUtils.degToRad(lng + 180);
  return new Vector3(
    -(radius * Math.sin(phi) * Math.cos(theta)),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  );
}

export function vector3ToLatLng(point: Vector3) {
  const normal = point.clone().normalize();
  const lat = 90 - MathUtils.radToDeg(Math.acos(normal.y));
  const lng = MathUtils.radToDeg(Math.atan2(normal.z, -normal.x)) - 180;
  const normalizedLng = ((lng + 540) % 360) - 180;
  return { lat, lng: normalizedLng };
}

export function getSunDirection(hour: number) {
  const longitude = (12 - hour) * 15;
  return latLngToVector3(8, longitude, 1).normalize();
}

export function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}
