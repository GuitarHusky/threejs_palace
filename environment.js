import * as THREE from 'three';
import { scene, onUpdate } from './main.js';

// ---------- 金色大地 ----------
{
  const geo = new THREE.PlaneGeometry(6000, 6000, 64, 64);
  // 轻微起伏
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i);
    const d = Math.sqrt(x * x + y * y);
    if (d > 500) {
      pos.setZ(i, Math.sin(x * 0.004) * Math.cos(y * 0.003) * 30 * Math.min(1, (d - 500) / 800));
    }
  }
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    color: 0x9a7440, roughness: 0.95, metalness: 0.05,
  });
  const ground = new THREE.Mesh(geo, mat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // 中央汉白玉广场
  const plaza = new THREE.Mesh(
    new THREE.CylinderGeometry(420, 430, 6, 64),
    new THREE.MeshStandardMaterial({ color: 0xd9cfc0, roughness: 0.7 })
  );
  plaza.position.y = 3;
  plaza.receiveShadow = true;
  scene.add(plaza);
}

// ---------- 远山剪影 ----------
{
  const mountainMat = new THREE.MeshBasicMaterial({
    color: 0x6a4a52, fog: true,
  });
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + Math.random() * 0.2;
    const r = 2200 + Math.random() * 500;
    const h = 300 + Math.random() * 500;
    const w = 300 + Math.random() * 400;
    const m = new THREE.Mesh(new THREE.ConeGeometry(w, h, 5), mountainMat);
    m.position.set(Math.cos(a) * r, h / 2 - 40, Math.sin(a) * r);
    m.rotation.y = Math.random() * Math.PI;
    scene.add(m);
  }
}

// ---------- 云海 ----------
{
  // 用 canvas 画一朵柔和的云做贴图
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(255,245,230,0.9)');
  grad.addColorStop(0.5, 'rgba(255,235,215,0.45)');
  grad.addColorStop(1, 'rgba(255,235,215,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const cloudTex = new THREE.CanvasTexture(canvas);

  const cloudMat = new THREE.SpriteMaterial({
    map: cloudTex, transparent: true, depthWrite: false, opacity: 0.85,
  });

  const clouds = new THREE.Group();
  const cloudData = [];
  for (let i = 0; i < 140; i++) {
    const s = new THREE.Sprite(cloudMat);
    const a = Math.random() * Math.PI * 2;
    const r = 350 + Math.random() * 1800;
    const scale = 120 + Math.random() * 260;
    s.position.set(
      Math.cos(a) * r,
      18 + Math.random() * 60 + (r > 1200 ? Math.random() * 120 : 0),
      Math.sin(a) * r
    );
    s.scale.set(scale, scale * 0.38, 1);
    clouds.add(s);
    cloudData.push({ s, speed: 2 + Math.random() * 5, baseY: s.position.y, phase: Math.random() * Math.PI * 2 });
  }
  scene.add(clouds);

  onUpdate((dt, t) => {
    for (const c of cloudData) {
      c.s.position.x += c.speed * dt;
      c.s.position.y = c.baseY + Math.sin(t * 0.3 + c.phase) * 4;
      if (c.s.position.x > 2400) c.s.position.x = -2400;
    }
  });
}
