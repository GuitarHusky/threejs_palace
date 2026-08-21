import * as THREE from 'three';

// ---------- 渲染器 ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
document.getElementById('app').appendChild(renderer.domElement);

// ---------- 场景与雾 ----------
export const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xd8a06a, 300, 2200);

// ---------- 相机 ----------
export const camera = new THREE.PerspectiveCamera(
  60, window.innerWidth / window.innerHeight, 0.1, 6000
);
camera.position.set(0, 60, 160);
camera.lookAt(0, 40, 0);

// ---------- 天空（渐变穹顶） ----------
{
  const skyGeo = new THREE.SphereGeometry(3000, 32, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      topColor: { value: new THREE.Color(0x2a3f7a) },   // 高空青蓝
      midColor: { value: new THREE.Color(0xd8845a) },   // 霞光橙
      botColor: { value: new THREE.Color(0xf2c98a) },   // 天际金
    },
    vertexShader: /* glsl */`
      varying vec3 vPos;
      void main() {
        vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */`
      uniform vec3 topColor, midColor, botColor;
      varying vec3 vPos;
      void main() {
        float h = normalize(vPos).y;
        vec3 col = h > 0.15
          ? mix(midColor, topColor, smoothstep(0.15, 0.7, h))
          : mix(botColor, midColor, smoothstep(-0.2, 0.15, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));
}

// ---------- 光照 ----------
scene.add(new THREE.HemisphereLight(0xbdd0ff, 0x8a5a30, 0.7));

const sun = new THREE.DirectionalLight(0xffd9a0, 2.2);
sun.position.set(-400, 500, 300);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -600;
sun.shadow.camera.right = 600;
sun.shadow.camera.top = 600;
sun.shadow.camera.bottom = -600;
sun.shadow.camera.far = 2000;
scene.add(sun);

// ---------- 主循环 ----------
const clock = new THREE.Clock();
const updaters = [];
export function onUpdate(fn) { updaters.push(fn); }

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;
  for (const fn of updaters) fn(dt, t);
  renderer.render(scene, camera);
}
animate();

// ---------- 自适应窗口 ----------
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
