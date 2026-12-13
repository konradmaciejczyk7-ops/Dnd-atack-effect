// Shadery SkSL dla efektow typu VIEWPORT na warstwie POST_PROCESS.
// coord to punkt swiata; view zamienia go na piksele ekranu; scene.eval(piksel) zwraca kolor sceny.
// Czas t (sekundy od startu efektu) podaje rozszerzenie, bo wbudowany "time" (czas uniksowy) jest za duzy na float32.
import type { Kind } from "./shared";

const HEAD = `
uniform shader scene;
uniform mat3 view;
uniform vec2 size;
uniform float t;
uniform float strength;
float2 screenPos(float2 coord) { return (view * vec3(coord, 1.0)).xy; }
// Probki spoza ekranu dociagamy do krawedzi, zeby nie bylo czarnych pasow.
float4 sampleScene(float2 q) {
  return float4(scene.eval(clamp(q, float2(0.5, 0.5), size - float2(0.5, 0.5))));
}
`;

// Uderzenie: zassanie do punktu (0-0.5 s), pauza, gwaltowne odbicie z zlotym pierscieniem fali i blyskiem.
const IMPACT = HEAD + `
uniform vec2 center;
uniform float useCenter;
half4 main(float2 coord) {
  float2 p = screenPos(coord);
  float2 c = useCenter > 0.5 ? screenPos(center) : size * 0.5;
  float R = length(size);
  float2 d = p - c;
  float dist = length(d);
  float2 dir = dist > 0.001 ? d / dist : float2(0, 0);
  float n = dist / (0.5 * R);

  float s;
  if (t < 0.5) { float a = t / 0.5; s = a * a; }
  else if (t < 0.6) { s = 1.0; }
  else if (t < 0.7) { s = mix(1.0, -0.6, (t - 0.6) / 0.1); }
  else { float u = t - 0.7; s = -0.6 * exp(-u * 6.0) * cos(u * 25.0); }

  float falloff = exp(-n * 2.5);
  float2 q = p + dir * dist * 0.6 * strength * s * falloff;
  float4 col = sampleScene(q);

  float glow = (t < 0.7 ? smoothstep(0.0, 0.6, t) : exp(-(t - 0.7) * 5.0)) * exp(-n * 8.0);
  float ring = 0.0;
  if (t > 0.6) {
    float u = (t - 0.6) / 0.6;
    float r = u * 0.6 * R;
    float w = 0.02 * R + 0.05 * R * u;
    float x = (dist - r) / w;
    ring = exp(-x * x) * clamp(1.0 - u, 0.0, 1.0);
  }
  float flash = (t > 0.6 && t < 0.8) ? (1.0 - (t - 0.6) / 0.2) * 0.25 : 0.0;
  float3 gold = float3(1.0, 0.8, 0.33);
  float3 rgb = col.rgb + gold * (glow * 0.8 + ring * 1.2 + flash) * min(strength, 1.5);
  return half4(rgb, 1.0);
}
`;

// Rybie oko: srodek powiekszony, brzegi sciesnione; rogi ekranu zostaja na miejscu.
const FISHEYE = HEAD + `
half4 main(float2 coord) {
  float2 p = screenPos(coord);
  float2 c = size * 0.5;
  float2 d = (p - c) / (0.5 * length(size));
  float r2 = dot(d, d);
  float k = clamp(strength * 0.45, 0.0, 0.9);
  float2 q = c + (p - c) * (1.0 - k + k * r2);
  return half4(sampleScene(q));
}
`;

// Pulsujaca ciemnosc z lekkim czerwonym odcieniem na brzegach.
const VIGNETTE = HEAD + `
half4 main(float2 coord) {
  float2 p = screenPos(coord);
  float2 c = size * 0.5;
  float r = length((p - c) / (0.5 * length(size)));
  float pulse = 0.7 + 0.3 * sin(t * 3.0);
  float dark = clamp(strength * 0.85 * smoothstep(0.45, 1.0, r) * pulse, 0.0, 0.92);
  float4 col = sampleScene(p);
  float3 rgb = mix(col.rgb, float3(0.12, 0.0, 0.0), dark);
  return half4(rgb, 1.0);
}
`;

// Falowanie obrazu.
const WAVE = HEAD + `
half4 main(float2 coord) {
  float2 p = screenPos(coord);
  float2 off = float2(sin(p.y * 0.025 + t * 2.2), cos(p.x * 0.02 + t * 1.7)) * 10.0 * strength;
  return half4(sampleScene(p + off));
}
`;

export const SKSL: Record<Kind, string> = { impact: IMPACT, fisheye: FISHEYE, vignette: VIGNETTE, wave: WAVE };
