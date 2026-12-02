export type VisualMode = "satellite" | "night" | "terrain" | "clean" | "labels";

export type City = {
  name: string;
  country: string;
  lat: number;
  lng: number;
  altitude: number;
  note: string;
};

export const cities: City[] = [
  {
    name: "纽约",
    country: "美国",
    lat: 40.7128,
    lng: -74.006,
    altitude: 2.05,
    note: "全球金融、媒体与文化枢纽，夜间灯光密度极高。",
  },
  {
    name: "洛杉矶",
    country: "美国",
    lat: 34.0522,
    lng: -118.2437,
    altitude: 2.15,
    note: "太平洋沿岸的影视工业中心，城市网格在夜景中清晰可见。",
  },
  {
    name: "伦敦",
    country: "英国",
    lat: 51.5072,
    lng: -0.1276,
    altitude: 2.0,
    note: "跨越泰晤士河的历史都会，欧洲重要交通与金融中心。",
  },
  {
    name: "巴黎",
    country: "法国",
    lat: 48.8566,
    lng: 2.3522,
    altitude: 1.95,
    note: "以轴线、河流和地标构成的城市肌理闻名。",
  },
  {
    name: "上海",
    country: "中国",
    lat: 31.2304,
    lng: 121.4737,
    altitude: 1.9,
    note: "长江入海口的超大城市，陆家嘴天际线极具辨识度。",
  },
  {
    name: "悉尼",
    country: "澳大利亚",
    lat: -33.8688,
    lng: 151.2093,
    altitude: 2.1,
    note: "位于天然港湾旁的南半球门户城市。",
  },
  {
    name: "迪拜",
    country: "阿联酋",
    lat: 25.2048,
    lng: 55.2708,
    altitude: 1.85,
    note: "沙漠边缘的高密度未来城市，高层建筑与海岸线并置。",
  },
  {
    name: "里约热内卢",
    country: "巴西",
    lat: -22.9068,
    lng: -43.1729,
    altitude: 2.05,
    note: "山海之间的标志性城市，地形轮廓极富戏剧性。",
  },
];

export const visualModes: { id: VisualMode; label: string }[] = [
  { id: "satellite", label: "卫星" },
  { id: "labels", label: "标签" },
  { id: "night", label: "夜景" },
  { id: "terrain", label: "地形" },
  { id: "clean", label: "纯净" },
];

export const textureUrls = {
  day: "https://threejs.org/examples/textures/planets/earth_atmos_2048.jpg",
  night: "https://threejs.org/examples/textures/planets/earth_lights_2048.png",
  clouds: "https://threejs.org/examples/textures/planets/earth_clouds_1024.png",
  normal: "https://threejs.org/examples/textures/planets/earth_normal_2048.jpg",
  specular: "https://threejs.org/examples/textures/planets/earth_specular_2048.jpg",
  stars: "https://threejs.org/examples/textures/planets/starfield.jpg",
};
