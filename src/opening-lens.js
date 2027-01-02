// The opening's lens: what a film camera does that a game's doesn't. Things in front of and behind the point of focus go soft, fast moves smear a little, and the picture has a fine grain.
// It works on the finished picture, with the distances drawn once more at half size, so render.js doesn't know about it. Not used on Low.
import * as THREE from 'three';
const FRAG = `varying vec2 vUv; uniform sampler2D tMap, tDepth; uniform vec2 uPx; uniform vec4 uCam; uniform float uFocus, uOpen, uGrain, uTime, uAspect; uniform mat4 uBack; // uCam: tangents of half the view, near, far. uBack: from the camera now to the picture a moment ago
float away(vec2 uv) { float d = textureLod(tDepth, uv, 0.0).r; return d > 0.99999 ? 900.0 : uCam.z * uCam.w / (uCam.w - d * (uCam.w - uCam.z)); }
float soft(float z) { return clamp(uOpen * (z - uFocus) / max(z, 0.05), -0.016, 0.012); } // size of the blur, in picture heights: minus in front of the focus, plus behind
float hash(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
void main() {
  float z = away(vUv), own = soft(z), turn = hash(gl_FragCoord.xy) * 6.2832; vec3 c = textureLod(tMap, vUv, 0.0).rgb; float w = 1.0;
  float near = 0.0; for (int i = 0; i < 6; i++) { float a = float(i) * 1.0472 + turn; near = min(near, soft(away(vUv + vec2(cos(a) / uAspect, sin(a)) * 0.006))); } // something blurred in front spreads over what's sharp behind it
  float R = max(abs(own), -near); if (R > uPx.y * 0.8) for (int i = 1; i < TAPS; i++) { float r = sqrt(float(i) / float(TAPS)), a = float(i) * 2.39996 + turn; vec2 q = vUv + vec2(cos(a) / uAspect, sin(a)) * r * R; float s = soft(away(q)), k = s < 0.0 ? smoothstep(r * R - uPx.y * 1.5, r * R + uPx.y, -s) : min(smoothstep(r * R - uPx.y * 1.5, r * R + uPx.y, s), step(0.0, own) + 0.02); vec3 t = textureLod(tMap, q, 0.0).rgb; k *= 1.0 + 1.6 * pow(max(t.r, max(t.g, t.b)), 6.0); c += t * k; w += k; } c /= w;
  #ifdef SMEAR
  { vec3 p = vec3((vUv * 2.0 - 1.0) * uCam.xy * z, -z); vec4 b = uBack * vec4(p, 1.0); vec2 v = vUv - (b.xy / b.w * 0.5 + 0.5); float l = length(v * vec2(uAspect, 1.0)); if (b.w > 0.0 && l > 0.0012) { v *= min(1.0, 0.035 / l); vec3 s = c; float n = 1.0; for (int i = 0; i < SMEAR; i++) { float k = (float(i) + hash(gl_FragCoord.yx)) / float(SMEAR) - 0.5; s += textureLod(tMap, vUv + v * k, 0.0).rgb; n += 1.0; } c = mix(c, s / n, smoothstep(0.0012, 0.004, l)); } }
  #endif
  float g = hash(gl_FragCoord.xy + fract(uTime * 7.31) * 311.0) + hash(gl_FragCoord.yx * 1.37 + fract(uTime * 3.17) * 197.0) - 1.0; c += g * uGrain * (1.0 - 0.6 * dot(c, vec3(0.33))); gl_FragColor = vec4(c, 1.0);
}`;
export function createLens(renderer, quality) {
  const taps = { medium: 14, high: 26, ultra: 40 }[quality]; if (!taps) return null;
  const size = new THREE.Vector2(), plain = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), room = new THREE.Scene(), now = new THREE.Matrix4(), old = new THREE.Matrix4(); let depth = null, shot = null, fresh = true;
  const mat = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: FRAG, defines: { TAPS: taps, ...(quality !== 'medium' && { SMEAR: 7 }) }, uniforms: { tMap: { value: null }, tDepth: { value: null }, uPx: { value: new THREE.Vector2() }, uCam: { value: new THREE.Vector4() }, uFocus: { value: 3 }, uOpen: { value: 0 }, uGrain: { value: 0.03 }, uTime: { value: 0 }, uAspect: { value: 1 }, uBack: { value: new THREE.Matrix4() } }, depthTest: false, depthWrite: false, toneMapped: false }), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); quad.frustumCulled = false; room.add(quad); const origin = new THREE.Vector2();
  const fit = () => { renderer.getDrawingBufferSize(size); if (shot?.image.width === size.x && shot.image.height === size.y) return; shot?.dispose(); depth?.depthTexture.dispose(); depth?.dispose(); shot = new THREE.FramebufferTexture(size.x, size.y); shot.minFilter = shot.magFilter = THREE.LinearFilter; const w = Math.ceil(size.x / 2), h = Math.ceil(size.y / 2); depth = new THREE.WebGLRenderTarget(w, h, { depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) }); mat.uniforms.tMap.value = shot; mat.uniforms.tDepth.value = depth.depthTexture; };
  return {
    /** The next frame is somewhere else, so nothing smears from the last one. */
    cut() { fresh = true; },
    /** After the picture has been drawn. focus: metres. open: how shallow, 0 for everything sharp. moved: how much of the way since the last frame the shutter was open. */
    draw(scene, camera, { focus = 3, open = 0.02, t = 0, grain = 0.03, moved = 0.5 } = {}) {
      fit(); const U = mat.uniforms, hid = [], was = [scene.overrideMaterial, renderer.shadowMap.autoUpdate, scene.background, scene.environment];
      scene.traverseVisible((o) => { const m = o.material; if (m && !Array.isArray(m) && (m.transparent || !m.depthWrite || o.isSprite || o.renderOrder < 0)) hid.push(o); }); for (const o of hid) o.visible = false;
      scene.overrideMaterial = plain; scene.background = null; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(depth); renderer.clear(); renderer.render(scene, camera); [scene.overrideMaterial, renderer.shadowMap.autoUpdate, scene.background] = was; for (const o of hid) o.visible = true;
      renderer.setRenderTarget(null); renderer.copyFramebufferToTexture(shot, origin);
      const e = camera.projectionMatrix.elements; U.uCam.value.set(1 / e[0], 1 / e[5], camera.near, camera.far); U.uPx.value.set(1 / size.x, 1 / size.y); U.uAspect.value = size.x / size.y; U.uFocus.value = focus; U.uOpen.value = open; U.uTime.value = t; U.uGrain.value = grain;
      now.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); if (fresh) old.copy(now); { const a = U.uBack.value.copy(old).multiply(camera.matrixWorld).elements, b = camera.projectionMatrix.elements; for (let i = 0; i < 16; i++) a[i] = b[i] + (a[i] - b[i]) * moved; } old.copy(now); fresh = false;
      const tone = renderer.toneMapping; renderer.render(room, cam); void tone;
    },
    dispose() { shot?.dispose(); depth?.depthTexture.dispose(); depth?.dispose(); mat.dispose(); plain.dispose(); quad.geometry.dispose(); },
  };
}
