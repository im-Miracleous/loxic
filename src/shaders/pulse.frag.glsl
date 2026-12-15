uniform float uTime;
uniform vec3 uColor;
uniform float uSpeed;
uniform float uDirection;
uniform float uIntensity;
uniform float uActive;
uniform float uPacketPos;
uniform float uPacketActive;

varying vec2 vUv;

void main() {
  float streamPhase = vUv.x * 2.4 - uTime * uSpeed * uDirection;
  float waveA = smoothstep(0.0, 0.16, fract(streamPhase)) * smoothstep(0.55, 0.16, fract(streamPhase));
  float waveB = smoothstep(0.0, 0.14, fract(streamPhase + 0.5)) * smoothstep(0.52, 0.14, fract(streamPhase + 0.5)) * 0.6;

  // Packet-synced highlight traveling smoothly along the cable beneath the orb
  float distToPacket = abs(vUv.x - uPacketPos);
  float packetGlow = exp(-distToPacket * distToPacket * 52.0) * uPacketActive;

  float baseLine = 0.22 + uActive * 0.18;
  float flowSignal = (waveA + waveB) * (0.65 + uActive * 0.95) + packetGlow * 2.1;

  vec3 highlight = mix(uColor, vec3(1.0), clamp(packetGlow * 0.75 + waveA * 0.25, 0.0, 0.85));
  vec3 finalColor = highlight * (baseLine + flowSignal) * uIntensity;

  float edgeFade = smoothstep(0.0, 0.04, vUv.x) * smoothstep(1.0, 0.96, vUv.x);
  gl_FragColor = vec4(finalColor, (0.45 + flowSignal * 0.5) * edgeFade);
}
