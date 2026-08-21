import * as THREE from 'three';
import { scene, onUpdate } from './main.js';

function shadowed(m) { m.castShadow = true; m.receiveShadow = true; return m; }

// ================= 金龙：分节蛇身绕天宫盘旋 =================
{
  // 程序化龙鳞贴图：错排半圆鳞
  function makeScaleTexture() {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 256;
    const c = cv.getContext('2d');
    c.fillStyle = '#c8901e';
    c.fillRect(0, 0, 256, 256);
    const SW = 32, SH = 20;
    for (let row = 0; row < 15; row++) {
      const off = (row % 2) * SW / 2;
      for (let col = -1; col < 9; col++) {
        const x = col * SW + off, y = row * SH;
        const g = c.createRadialGradient(x + SW / 2, y, 2, x + SW / 2, y, SW * 0.62);
        g.addColorStop(0, '#ffe08a');
        g.addColorStop(0.75, '#d89a20');
        g.addColorStop(1, '#8a5c10');
        c.fillStyle = g;
        c.beginPath();
        c.arc(x + SW / 2, y, SW / 2 - 1, 0, Math.PI);
        c.fill();
        c.strokeStyle = 'rgba(90,50,5,0.55)';
        c.lineWidth = 1.5;
        c.stroke();
      }
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  const scaleTex = makeScaleTexture();
  const goldMat = new THREE.MeshStandardMaterial({
    map: scaleTex, color: 0xffd870,
    roughness: 0.35, metalness: 0.65,
    emissive: 0x662200, emissiveIntensity: 0.2,
  });
  // 腹部浅色横纹
  const bellyMat = new THREE.MeshStandardMaterial({
    color: 0xf5e0b0, roughness: 0.5, metalness: 0.3,
  });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xcc2211, roughness: 0.5 });

  const SEGS = 36;
  const segments = [];
  const dragonGroup = new THREE.Group();

  for (let i = 0; i < SEGS; i++) {
    const r = 4.5 * (1 - i / SEGS * 0.75);
    // 锚点：身体由连续管状体渲染，锚点只挂载鳍/爪/头
    let seg;
    if (i === 0) {
      seg = shadowed(new THREE.Mesh(
        new THREE.SphereGeometry(r * 1.08, 18, 14).scale(1, 0.95, 1.25), goldMat));
    } else {
      seg = new THREE.Group();
    }
    dragonGroup.add(seg);
    segments.push(seg);

    // 背鳍：每节一片，火焰形后掠
    if (i > 1 && i < SEGS - 3) {
      const finH = 3.2 * (1 - i / SEGS * 0.5);
      const fin = shadowed(new THREE.Mesh(
        new THREE.ConeGeometry(0.9, finH, 4).scale(0.4, 1, 1), redMat));
      fin.position.y = r * 0.95;
      fin.rotation.x = -0.25;                  // 后掠
      seg.add(fin);
    }

    // 侧腹小鳍：每4节一对
    if (i > 3 && i % 4 === 0 && i < SEGS - 6) {
      for (const sx of [-1, 1]) {
        const sideFin = shadowed(new THREE.Mesh(
          new THREE.ConeGeometry(0.7, 2.6, 4).scale(0.35, 1, 1), redMat));
        sideFin.position.set(sx * r * 0.9, -r * 0.2, 0);
        sideFin.rotation.z = sx * 2.1;
        seg.add(sideFin);
      }
    }
  }

  // 尾鳍扇：五片放射
  {
    const tail = segments[SEGS - 1];
    for (let k = -2; k <= 2; k++) {
      const holder = new THREE.Group();
      const fin = shadowed(new THREE.Mesh(
        new THREE.ConeGeometry(0.55, 6, 4).scale(0.3, 1, 1), redMat));
      fin.rotation.x = -Math.PI / 2 - 0.3;    // 指向后方
      fin.position.z = -2.5;
      holder.add(fin);
      holder.rotation.z = k * 0.4;
      tail.add(holder);
    }
  }

  // ---------- 连续管状龙身（每帧重建，锥形渐细） ----------
  const TUBULAR = SEGS * 3, RADIAL = 12;
  scaleTex.repeat.set(16, 2);
  const bodyMesh = new THREE.Mesh(new THREE.BufferGeometry(), goldMat);
  bodyMesh.castShadow = true;
  bodyMesh.frustumCulled = false;
  dragonGroup.add(bodyMesh);

  const tmpV = new THREE.Vector3();
  function rebuildBody() {
    const curve = new THREE.CatmullRomCurve3(segments.map(s => s.position));
    const geo = new THREE.TubeGeometry(curve, TUBULAR, 1, RADIAL, false);
    const pos = geo.attributes.position;
    for (let i = 0; i <= TUBULAR; i++) {
      const u = i / TUBULAR;
      const center = curve.getPointAt(u);
      // 渐细 + 尾尖收拢
      const r = 4.2 * (1 - u * 0.72) * (1 - THREE.MathUtils.smoothstep(u, 0.93, 1) * 0.85);
      for (let j = 0; j <= RADIAL; j++) {
        const idx = i * (RADIAL + 1) + j;
        tmpV.fromBufferAttribute(pos, idx).sub(center).multiplyScalar(r).add(center);
        pos.setXYZ(idx, tmpV.x, tmpV.y, tmpV.z);
      }
    }
    geo.computeVertexNormals();
    bodyMesh.geometry.dispose();
    bodyMesh.geometry = geo;
  }

  // ---------- 龙爪：大腿+小臂+掌+三趾利爪 ----------
  const clawMat = new THREE.MeshStandardMaterial({
    color: 0xf8f4e8, roughness: 0.3, metalness: 0.1,
  });

  function makeLeg(sign) {
    const leg = new THREE.Group();

    const thigh = shadowed(new THREE.Mesh(
      new THREE.CapsuleGeometry(1.1, 3.4, 4, 8), goldMat));
    thigh.rotation.z = sign * 0.9;
    thigh.position.set(sign * 1.6, -1.4, 0);
    leg.add(thigh);

    const forearm = shadowed(new THREE.Mesh(
      new THREE.CapsuleGeometry(0.8, 3, 4, 8), goldMat));
    forearm.rotation.z = sign * 0.25;
    forearm.position.set(sign * 3.4, -4, 0.4);
    leg.add(forearm);

    const palm = shadowed(new THREE.Mesh(
      new THREE.SphereGeometry(1.1, 10, 8).scale(1, 0.7, 1.3), goldMat));
    palm.position.set(sign * 3.9, -5.8, 0.8);
    leg.add(palm);

    // 三趾利爪：弯钩状
    for (let k = -1; k <= 1; k++) {
      const claw = shadowed(new THREE.Mesh(
        new THREE.ConeGeometry(0.32, 2.2, 6), clawMat));
      claw.position.set(sign * 3.9 + k * 0.75, -6.3, 1.9);
      claw.rotation.set(1.9, 0, k * 0.35);   // 前伸下钩
      leg.add(claw);
    }
    // 后趾
    const backClaw = shadowed(new THREE.Mesh(
      new THREE.ConeGeometry(0.3, 1.8, 6), clawMat));
    backClaw.position.set(sign * 3.9, -6.1, -0.5);
    backClaw.rotation.x = -2.1;
    leg.add(backClaw);

    return leg;
  }

  // 前肢挂第6节、后肢挂第18节，左右各一
  for (const [segIdx, scale] of [[6, 1], [18, 0.85]]) {
    for (const sign of [-1, 1]) {
      const leg = makeLeg(sign);
      leg.scale.setScalar(scale);
      leg.position.y = -0.5;
      segments[segIdx + (sign > 0 ? 1 : 0)].add(leg);
    }
  }

  // ---------- 龙头精细化 ----------
  const head = segments[0];
  const clawWhite = new THREE.MeshStandardMaterial({
    color: 0xf8f4e8, roughness: 0.3, metalness: 0.1,
  });

  // 上颌（吻部前伸）
  const upperJaw = shadowed(new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 1.4, 4.5), goldMat));
  upperJaw.position.set(0, 0.4, 5.4);
  head.add(upperJaw);
  // 鼻头上翘
  const nose = shadowed(new THREE.Mesh(
    new THREE.SphereGeometry(0.9, 10, 8).scale(1.2, 0.7, 1), goldMat));
  nose.position.set(0, 1.3, 7.4);
  head.add(nose);

  // 下颌（微张）
  const lowerJaw = shadowed(new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.9, 3.8), goldMat));
  lowerJaw.position.set(0, -1.1, 5);
  lowerJaw.rotation.x = 0.22;
  head.add(lowerJaw);

  // 獠牙：上颌两侧下弯
  for (const sx of [-1, 1]) {
    const fang = shadowed(new THREE.Mesh(
      new THREE.ConeGeometry(0.28, 1.6, 6), clawWhite));
    fang.position.set(sx * 1.15, -0.5, 7.2);
    fang.rotation.x = Math.PI;                // 尖朝下
    head.add(fang);
    // 下颌小齿
    const tooth = shadowed(new THREE.Mesh(
      new THREE.ConeGeometry(0.2, 0.9, 5), clawWhite));
    tooth.position.set(sx * 0.8, -0.75, 6.6);
    head.add(tooth);
  }

  for (const sx of [-1, 1]) {
    // 鹿角：主干+两处分叉
    const hornMain = shadowed(new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.55, 5.5, 8), clawWhite));
    hornMain.position.set(sx * 1.8, 4.2, -0.8);
    hornMain.rotation.set(-0.5, 0, -sx * 0.35);
    head.add(hornMain);
    const fork1 = shadowed(new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.35, 2.8, 6), clawWhite));
    fork1.position.set(sx * 2.5, 6.2, -2.2);
    fork1.rotation.set(-1.1, 0, -sx * 0.5);
    head.add(fork1);
    const fork2 = shadowed(new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.26, 2, 6), clawWhite));
    fork2.position.set(sx * 1.6, 7, -0.6);
    fork2.rotation.set(0.35, 0, sx * 0.25);
    head.add(fork2);

    // 眉骨 + 眼睛
    const brow = shadowed(new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.5, 1.2), goldMat));
    brow.position.set(sx * 2, 2.1, 3.2);
    brow.rotation.z = -sx * 0.2;
    head.add(brow);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 10),
      new THREE.MeshStandardMaterial({
        color: 0xff3300, emissive: 0xff2200, emissiveIntensity: 1.2,
      }));
    eye.position.set(sx * 2, 1.4, 3.4);
    head.add(eye);

    // 龙须：细长前垂
    const whisker = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.05, 9, 4), redMat);
    whisker.position.set(sx * 1.4, -1, 6.5);
    whisker.rotation.set(1, 0, sx * 0.5);
    head.add(whisker);

    // 腮鳍
    const cheekFin = shadowed(new THREE.Mesh(
      new THREE.ConeGeometry(1.4, 3.4, 4).scale(0.3, 1, 1), redMat));
    cheekFin.position.set(sx * 3.2, 0.4, 0.5);
    cheekFin.rotation.z = sx * 1.9;
    head.add(cheekFin);
  }

  // 鬃毛：脑后一圈红色飘鬃
  for (let k = 0; k < 7; k++) {
    const a = (k / 6 - 0.5) * Math.PI * 0.9;
    const mane = shadowed(new THREE.Mesh(
      new THREE.ConeGeometry(0.6, 4.2, 4).scale(0.4, 1, 1), redMat));
    mane.position.set(Math.sin(a) * 3.2, Math.cos(a) * 3.2 + 0.5, -2.5);
    mane.rotation.set(-0.9, 0, -a);
    head.add(mane);
  }

  scene.add(dragonGroup);

  // 蛇形路径：绕主殿的圆 + 垂直波浪
  const dragonPath = (u) => {
    const a = u * Math.PI * 2;
    return new THREE.Vector3(
      Math.cos(a) * 380,
      170 + Math.sin(a * 3) * 45,
      -120 + Math.sin(a) * 380
    );
  };

  onUpdate((dt, t) => {
    const headU = t * 0.035;
    for (let i = 0; i < SEGS; i++) {
      const u = headU - i * 0.006;
      segments[i].position.copy(dragonPath(u));
      // 锚点朝向路径前方，鳍/爪随身体走向
      if (i > 0) {
        segments[i].lookAt(dragonPath(u + 0.004));
        segments[i].rotateZ(Math.sin(t * 1.5 + i * 0.4) * 0.18);  // 游动扭转
      }
    }
    head.lookAt(dragonPath(headU + 0.01));
    rebuildBody();
  });
}

// ================= 白鹤群：绕场缓飞 =================
{
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf5f5f0, roughness: 0.7 });
  const blackMat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.7 });
  const redMat = new THREE.MeshBasicMaterial({ color: 0xdd2222 });

  function makeCrane() {
    const g = new THREE.Group();
    // 纺锤形身体
    const body = shadowed(new THREE.Mesh(
      new THREE.SphereGeometry(2, 16, 12).scale(0.85, 0.75, 1.7), whiteMat));
    g.add(body);

    // S形曲颈：CatmullRom 管
    const neckCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.6, 2.8),
      new THREE.Vector3(0, 1.6, 4),
      new THREE.Vector3(0, 3, 4.3),
      new THREE.Vector3(0, 4, 5),
    ]);
    const neck = shadowed(new THREE.Mesh(
      new THREE.TubeGeometry(neckCurve, 10, 0.34, 6, false), whiteMat));
    g.add(neck);

    // 头 + 丹顶 + 眼 + 黑颊纹
    const headB = new THREE.Mesh(
      new THREE.SphereGeometry(0.62, 10, 8).scale(1, 0.9, 1.25), whiteMat);
    headB.position.set(0, 4.15, 5.35);
    g.add(headB);
    const crown = new THREE.Mesh(
      new THREE.SphereGeometry(0.3, 8, 6).scale(1, 0.55, 1.1), redMat);
    crown.position.set(0, 4.65, 5.3);
    g.add(crown);
    const cheek = new THREE.Mesh(
      new THREE.SphereGeometry(0.5, 8, 6).scale(0.9, 0.6, 1), blackMat);
    cheek.position.set(0, 3.85, 5.15);
    g.add(cheek);
    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 6), blackMat);
      eye.position.set(sx * 0.42, 4.3, 5.7);
      g.add(eye);
    }
    // 长喙（两段：黄基黑尖）
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.17, 2.2, 6),
      new THREE.MeshStandardMaterial({ color: 0xc8a838, roughness: 0.5 }));
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 4.05, 6.9);
    g.add(beak);

    // 双翼：臂翼 + 6根分段飞羽（翼尖黑）
    const wings = [];
    for (const sx of [-1, 1]) {
      const pivot = new THREE.Group();
      const arm = shadowed(new THREE.Mesh(
        new THREE.SphereGeometry(1, 8, 6).scale(2.6, 0.22, 1.1), whiteMat));
      arm.position.x = sx * 2.2;
      pivot.add(arm);
      for (let k = 0; k < 6; k++) {
        const len = 2.6 + k * 0.5;
        const feather = shadowed(new THREE.Mesh(
          new THREE.CapsuleGeometry(0.22, len, 3, 5).translate(0, -len / 2, 0),
          k >= 4 ? blackMat : whiteMat));
        feather.position.set(sx * (3.6 + k * 0.75), 0, -0.4 - k * 0.18);
        feather.rotation.z = sx * (Math.PI / 2 - 0.15 - k * 0.09);
        feather.rotation.x = -0.15;
        pivot.add(feather);
      }
      pivot.position.y = 0.7;
      g.add(pivot);
      wings.push(pivot);
    }

    // 扇形尾羽（黑）
    for (let k = -2; k <= 2; k++) {
      const tf = shadowed(new THREE.Mesh(
        new THREE.CapsuleGeometry(0.18, 2.2, 3, 5).translate(0, -1.1, 0), blackMat));
      tf.position.set(k * 0.35, 0.35, -3.2);
      tf.rotation.x = 1.85;
      tf.rotation.z = k * 0.16;
      g.add(tf);
    }

    // 后拖细腿
    for (const sx of [-1, 1]) {
      const leg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.07, 3.6, 5), blackMat);
      leg.position.set(sx * 0.5, -0.9, -2.6);
      leg.rotation.x = 1.25;
      g.add(leg);
      const foot = new THREE.Mesh(
        new THREE.ConeGeometry(0.12, 0.7, 4), blackMat);
      foot.position.set(sx * 0.5, -1.55, -4.35);
      foot.rotation.x = -1.85;
      g.add(foot);
    }

    return { g, wings };
  }

  const cranes = [];
  for (let i = 0; i < 9; i++) {
    const c = makeCrane();
    c.radius = 500 + Math.random() * 600;
    c.height = 90 + Math.random() * 140;
    c.angle = Math.random() * Math.PI * 2;
    c.speed = (0.06 + Math.random() * 0.05) * (i % 2 ? 1 : -1);
    c.phase = Math.random() * Math.PI * 2;
    scene.add(c.g);
    cranes.push(c);
  }

  onUpdate((dt, t) => {
    for (const c of cranes) {
      c.angle += c.speed * dt;
      const x = Math.cos(c.angle) * c.radius;
      const z = Math.sin(c.angle) * c.radius - 100;
      c.g.position.set(x, c.height + Math.sin(t * 0.8 + c.phase) * 6, z);
      // 朝切线方向
      c.g.rotation.y = -c.angle + (c.speed > 0 ? -Math.PI / 2 : Math.PI / 2);
      const flap = Math.sin(t * 5 + c.phase) * 0.45;
      c.wings[0].rotation.z = flap;
      c.wings[1].rotation.z = -flap;
    }
  });
}

// ================= 石麒麟：广场守卫 =================
{
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xb8b0a0, roughness: 0.9 });
  const stoneDark = new THREE.MeshStandardMaterial({ color: 0x968e7e, roughness: 0.95 });

  function makeQilin() {
    const g = new THREE.Group();

    // 云纹基座：两层 + 四角云头
    const ped = shadowed(new THREE.Mesh(new THREE.BoxGeometry(16, 4, 24), stoneMat));
    ped.position.y = 2;
    g.add(ped);
    const ped2 = shadowed(new THREE.Mesh(new THREE.BoxGeometry(13, 2.6, 21), stoneDark));
    ped2.position.y = 5.3;
    g.add(ped2);
    for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
      const cloud = shadowed(new THREE.Mesh(
        new THREE.SphereGeometry(1.8, 8, 6).scale(1.4, 0.7, 1), stoneDark));
      cloud.position.set(sx * 6.5, 4.4, sz * 10);
      g.add(cloud);
    }

    // 身体（胸挺臀收）
    const body = shadowed(new THREE.Mesh(
      new THREE.SphereGeometry(6, 16, 12).scale(0.95, 1, 1.5), stoneMat));
    body.position.y = 13;
    g.add(body);
    const chest = shadowed(new THREE.Mesh(new THREE.SphereGeometry(4.8, 14, 10), stoneMat));
    chest.position.set(0, 15.5, 7);
    g.add(chest);

    // 背脊鳞甲：一排叠瓦半盘
    for (let k = 0; k < 6; k++) {
      const scale = shadowed(new THREE.Mesh(
        new THREE.CylinderGeometry(1.9 - k * 0.12, 1.9 - k * 0.12, 0.9, 10, 1, false, 0, Math.PI),
        stoneDark));
      scale.rotation.set(0, -Math.PI / 2, Math.PI / 2);
      scale.position.set(0, 18.2 - k * 0.35, 3.5 - k * 2.4);
      g.add(scale);
    }

    // 龙首：吻部 + 张口 + 独角 + 双耳
    const headB = shadowed(new THREE.Mesh(
      new THREE.SphereGeometry(3.2, 14, 10).scale(1, 0.95, 1.15), stoneMat));
    headB.position.set(0, 21, 9.5);
    g.add(headB);
    const snout = shadowed(new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 2.2, 3.2), stoneMat));
    snout.position.set(0, 20.4, 12.5);
    g.add(snout);
    const lowerJaw = shadowed(new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 1, 2.6), stoneDark));
    lowerJaw.position.set(0, 18.9, 12.2);
    lowerJaw.rotation.x = 0.25;
    g.add(lowerJaw);
    const horn = shadowed(new THREE.Mesh(new THREE.ConeGeometry(0.9, 4.5, 8), stoneDark));
    horn.position.set(0, 24.6, 9.5);
    horn.rotation.x = -0.4;
    g.add(horn);
    for (const sx of [-1, 1]) {
      const ear = shadowed(new THREE.Mesh(
        new THREE.ConeGeometry(0.7, 2, 5), stoneMat));
      ear.position.set(sx * 2.2, 23.6, 8.5);
      ear.rotation.z = -sx * 0.5;
      g.add(ear);
      // 眼球凸起
      const eye = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.65, 8, 8), stoneDark));
      eye.position.set(sx * 1.7, 21.8, 11.6);
      g.add(eye);
      // 腮边鬃毛
      for (let k = 0; k < 3; k++) {
        const whisk = shadowed(new THREE.Mesh(
          new THREE.ConeGeometry(0.5, 2.6, 4).scale(0.4, 1, 1), stoneDark));
        whisk.position.set(sx * 2.9, 20.5 - k * 0.9, 10.5 - k * 0.5);
        whisk.rotation.z = sx * (1.5 + k * 0.3);
        g.add(whisk);
      }
    }

    // 脑后鬃毛：一圈后掠
    for (let k = 0; k < 5; k++) {
      const a = (k / 4 - 0.5) * Math.PI * 0.7;
      const mane = shadowed(new THREE.Mesh(
        new THREE.ConeGeometry(0.8, 3.6, 4).scale(0.45, 1, 1), stoneDark));
      mane.position.set(Math.sin(a) * 2.6, 22 + Math.cos(a) * 2, 7.2);
      mane.rotation.set(1.2, 0, -a);
      g.add(mane);
    }

    // 四腿（大腿肌肉球 + 小腿 + 爪）
    for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
      const thigh = shadowed(new THREE.Mesh(
        new THREE.SphereGeometry(2.4, 10, 8).scale(0.9, 1.2, 1), stoneMat));
      thigh.position.set(sx * 3.8, 11, sz * 6);
      g.add(thigh);
      const leg = shadowed(new THREE.Mesh(
        new THREE.CylinderGeometry(1.2, 1.5, 6.5, 10), stoneMat));
      leg.position.set(sx * 3.8, 7, sz * 6.5);
      g.add(leg);
      const paw = shadowed(new THREE.Mesh(
        new THREE.SphereGeometry(1.7, 10, 8).scale(1.1, 0.6, 1.3), stoneMat));
      paw.position.set(sx * 3.8, 4, sz * 7);
      g.add(paw);
      // 三趾
      for (let k = -1; k <= 1; k++) {
        const toe = shadowed(new THREE.Mesh(
          new THREE.ConeGeometry(0.4, 1.4, 5), stoneDark));
        toe.position.set(sx * 3.8 + k * 0.9, 3.9, sz * 7 + 1.6);
        toe.rotation.x = 1.5;
        g.add(toe);
      }
    }

    // 火焰尾：三束上卷
    for (let k = -1; k <= 1; k++) {
      const tail = shadowed(new THREE.Mesh(
        new THREE.ConeGeometry(1.2 - Math.abs(k) * 0.3, 7 - Math.abs(k) * 1.5, 5).scale(0.5, 1, 1),
        stoneDark));
      tail.position.set(k * 1.4, 16.5 + Math.abs(k) * -1, -9.5);
      tail.rotation.x = 0.9 + Math.abs(k) * 0.25;
      tail.rotation.z = k * 0.4;
      g.add(tail);
    }

    // 肩部火焰纹
    for (const sx of [-1, 1]) {
      const flame = shadowed(new THREE.Mesh(
        new THREE.ConeGeometry(0.9, 4, 4).scale(0.35, 1, 1), stoneDark));
      flame.position.set(sx * 5.2, 15, 3);
      flame.rotation.set(-0.6, 0, sx * 2.4);
      g.add(flame);
    }

    return g;
  }

  // 主殿前一对 + 牌坊前一对
  for (const [x, z, ry] of [
    [-70, -10, 0.15], [70, -10, -0.15],
    [-45, 320, 0], [45, 320, 0],
  ]) {
    const q = makeQilin();
    q.position.set(x, 0, z);
    q.rotation.y = ry;
    scene.add(q);
  }
}
