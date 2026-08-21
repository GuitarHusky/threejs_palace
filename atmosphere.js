import * as THREE from 'three';
import { scene, onUpdate } from './main.js';

// ================= 宫殿灯火 =================
{
  // 主殿檐下暖光
  const palaceGlow = new THREE.PointLight(0xff9840, 3.5, 500, 1.6);
  palaceGlow.position.set(0, 80, -120);
  scene.add(palaceGlow);

  // 双塔灯火
  for (const x of [-320, 320]) {
    const l = new THREE.PointLight(0xffb050, 2, 320, 1.8);
    l.position.set(x, 140, -320);
    scene.add(l);
  }

  // 灯笼：牌坊两侧与主殿前
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xff4422, emissive: 0xff5522, emissiveIntensity: 1.4, roughness: 0.6,
  });
  const lanterns = [];
  for (const [x, y, z] of [
    [-52, 40, 260], [52, 40, 260],
    [-90, 50, -50], [90, 50, -50],
  ]) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(3, 12, 10).scale(1, 1.25, 1), lanternMat);
    g.add(body);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.4, 1, 8),
      new THREE.MeshStandardMaterial({ color: 0xccaa22, metalness: 0.6, roughness: 0.4 }));
    cap.position.y = 4;
    g.add(cap);
    const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.1, 3, 6), lanternMat);
    tassel.position.y = -5.2;
    g.add(tassel);
    g.position.set(x, y, z);
    scene.add(g);
    lanterns.push({ g, baseY: y, phase: Math.random() * Math.PI * 2 });
  }
  onUpdate((dt, t) => {
    for (const l of lanterns) {
      l.g.position.y = l.baseY + Math.sin(t * 0.9 + l.phase) * 1.5;
      l.g.rotation.y = Math.sin(t * 0.5 + l.phase) * 0.2;
    }
    palaceGlow.intensity = 3.5 + Math.sin(t * 2.3) * 0.4;   // 火光摇曳
  });
}

// ================= 飘浮仙岛 =================
{
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x7a6a55, roughness: 0.95 });
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x4a7a3a, roughness: 0.9 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5a4030, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0xe87a90, roughness: 0.8 }); // 仙桃粉

  const islands = [];
  for (let i = 0; i < 6; i++) {
    const g = new THREE.Group();
    const r = 30 + Math.random() * 40;

    // 倒锥岩体
    const rock = new THREE.Mesh(new THREE.ConeGeometry(r, r * 1.6, 7), rockMat);
    rock.rotation.x = Math.PI;
    rock.position.y = -r * 0.8;
    rock.castShadow = true;
    g.add(rock);

    // 顶面草地
    const top = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.98, r * 0.9, 4, 7), grassMat);
    top.position.y = 2;
    g.add(top);

    // 仙树
    const nTree = 1 + Math.floor(Math.random() * 3);
    for (let k = 0; k < nTree; k++) {
      const tx = (Math.random() - 0.5) * r, tz = (Math.random() - 0.5) * r;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.4, 10, 6), trunkMat);
      trunk.position.set(tx, 9, tz);
      g.add(trunk);
      const crown = new THREE.Mesh(new THREE.SphereGeometry(5 + Math.random() * 3, 10, 8), leafMat);
      crown.position.set(tx, 17, tz);
      crown.castShadow = true;
      g.add(crown);
    }

    const a = (i / 6) * Math.PI * 2 + 0.4;
    const dist = 700 + Math.random() * 500;
    g.position.set(Math.cos(a) * dist, 200 + Math.random() * 160, Math.sin(a) * dist - 100);
    scene.add(g);
    islands.push({ g, baseY: g.position.y, phase: Math.random() * Math.PI * 2, spin: (Math.random() - 0.5) * 0.05 });
  }

  onUpdate((dt, t) => {
    for (const is of islands) {
      is.g.position.y = is.baseY + Math.sin(t * 0.25 + is.phase) * 10;
      is.g.rotation.y += is.spin * dt;
    }
  });
}
