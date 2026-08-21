import * as THREE from 'three';
import { scene } from './main.js';

// ---------- 琉璃瓦楞贴图：竖向瓦垄 + 檐口滴水 ----------
function makeTileTexture(base, dark, light) {
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 128;
  const c = cv.getContext('2d');
  c.fillStyle = base;
  c.fillRect(0, 0, 256, 128);

  // 竖向瓦垄：圆筒高光-阴影循环
  const W = 16;
  for (let x = 0; x < 256; x += W) {
    const g = c.createLinearGradient(x, 0, x + W, 0);
    g.addColorStop(0, dark);
    g.addColorStop(0.35, light);
    g.addColorStop(0.65, base);
    g.addColorStop(1, dark);
    c.fillStyle = g;
    c.fillRect(x, 0, W, 128);
  }
  // 横向瓦片接缝
  c.strokeStyle = 'rgba(0,0,0,0.22)';
  c.lineWidth = 1.5;
  for (let y = 14; y < 128; y += 18) {
    c.beginPath(); c.moveTo(0, y); c.lineTo(256, y); c.stroke();
  }
  // 檐口滴水圆珠（贴图底部一排）
  c.fillStyle = light;
  for (let x = W / 2; x < 256; x += W) {
    c.beginPath(); c.arc(x, 121, 5.5, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.35)';
    c.stroke();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 2);
  return tex;
}

const goldTileTex  = makeTileTexture('#d9a021', '#8a5c10', '#ffe083');
const greenTileTex = makeTileTexture('#2f8f6a', '#175540', '#6fd0a8');

// ---------- 共享材质 ----------
const M = {
  roof:   new THREE.MeshStandardMaterial({ map: goldTileTex,  color: 0xf0c060, roughness: 0.35, metalness: 0.45 }), // 琉璃金瓦
  roofG:  new THREE.MeshStandardMaterial({ map: greenTileTex, color: 0x9fd8c0, roughness: 0.4, metalness: 0.35 }),  // 青绿琉璃
  wall:   new THREE.MeshStandardMaterial({ color: 0x9b2a1c, roughness: 0.8 }),                    // 朱红墙
  wood:   new THREE.MeshStandardMaterial({ color: 0x5a1f14, roughness: 0.7 }),                    // 深红木
  marble: new THREE.MeshStandardMaterial({ color: 0xe3dbcd, roughness: 0.6 }),                    // 汉白玉
  gold:   new THREE.MeshStandardMaterial({ color: 0xffd558, roughness: 0.25, metalness: 0.8 }),   // 鎏金
};

function shadowed(mesh) {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// ---------- 墙面贴图：朱红墙 + 格栅窗 + 金钉大门 ----------
function makeWallTexture(withDoor = true) {
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 256;
  const c = cv.getContext('2d');

  c.fillStyle = '#8f2418';
  c.fillRect(0, 0, 512, 256);

  // 格栅窗
  const drawWindow = (x, y, w, h) => {
    c.fillStyle = '#3a1408';
    c.fillRect(x, y, w, h);
    c.strokeStyle = '#c8922a';
    c.lineWidth = 3;
    c.strokeRect(x, y, w, h);
    c.lineWidth = 1.5;
    for (let i = 1; i < 6; i++) {
      c.beginPath(); c.moveTo(x + (w / 6) * i, y); c.lineTo(x + (w / 6) * i, y + h); c.stroke();
    }
    for (let i = 1; i < 4; i++) {
      c.beginPath(); c.moveTo(x, y + (h / 4) * i); c.lineTo(x + w, y + (h / 4) * i); c.stroke();
    }
  };

  if (withDoor) {
    // 中央金钉朱门
    c.fillStyle = '#6e1a10';
    c.fillRect(216, 80, 80, 176);
    c.strokeStyle = '#e8b84a';
    c.lineWidth = 4;
    c.strokeRect(216, 80, 80, 176);
    c.fillStyle = '#e8b84a';
    for (let r = 0; r < 5; r++)
      for (let q = 0; q < 4; q++) {
        c.beginPath();
        c.arc(228 + q * 19, 100 + r * 32, 3.2, 0, Math.PI * 2);
        c.fill();
      }
    drawWindow(48, 96, 120, 110);
    drawWindow(344, 96, 120, 110);
  } else {
    drawWindow(36, 90, 130, 116);
    drawWindow(191, 90, 130, 116);
    drawWindow(346, 90, 130, 116);
  }

  // 檐下彩画横带
  c.fillStyle = '#1e4d6b';
  c.fillRect(0, 0, 512, 34);
  c.fillStyle = '#2f8f6a';
  for (let i = 0; i < 16; i++) c.fillRect(i * 32 + 4, 6, 24, 22);
  c.strokeStyle = '#e8b84a';
  c.lineWidth = 2;
  for (let i = 0; i < 16; i++) c.strokeRect(i * 32 + 4, 6, 24, 22);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const wallDoorMat = new THREE.MeshStandardMaterial({ map: makeWallTexture(true), roughness: 0.8 });
const wallWinMat  = new THREE.MeshStandardMaterial({ map: makeWallTexture(false), roughness: 0.8 });

// ---------- 斗拱带：檐下一排鎏金小构件 ----------
function makeDougong(w, d, y, g) {
  const geo = new THREE.BoxGeometry(2.4, 2.4, 2.4);
  const n = Math.floor(w / 8), m = Math.floor(d / 8);
  const mesh = new THREE.InstancedMesh(geo, M.gold, (n + m) * 2);
  const mtx = new THREE.Matrix4();
  let idx = 0;
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (i + 0.5) * (w / n);
    mtx.setPosition(x, y, d / 2 + 1);  mesh.setMatrixAt(idx++, mtx);
    mtx.setPosition(x, y, -d / 2 - 1); mesh.setMatrixAt(idx++, mtx);
  }
  for (let i = 0; i < m; i++) {
    const z = -d / 2 + (i + 0.5) * (d / m);
    mtx.setPosition(w / 2 + 1, y, z);  mesh.setMatrixAt(idx++, mtx);
    mtx.setPosition(-w / 2 - 1, y, z); mesh.setMatrixAt(idx++, mtx);
  }
  mesh.castShadow = true;
  g.add(mesh);
}

// ---------- 屋脊鸱吻 ----------
function addRidgeBeasts(roof, w, h, g, y) {
  for (const sx of [-1, 1]) {
    const beast = shadowed(new THREE.Mesh(
      new THREE.ConeGeometry(1.8, 6, 5), M.gold));
    beast.position.set(sx * w * 0.16, y + h - 2, 0);
    beast.rotation.z = -sx * 0.7;
    g.add(beast);
  }
}

// ---------- 台基栏杆：望柱 + 扶手 ----------
function makeBalustrade(w, d, y, g) {
  const postGeo = new THREE.CylinderGeometry(0.9, 0.9, 5, 6);
  const headGeo = new THREE.SphereGeometry(1.1, 8, 6);
  const n = Math.floor(w / 16), m = Math.floor(d / 16);
  const posts = new THREE.InstancedMesh(postGeo, M.marble, (n + m) * 2 + 4);
  const heads = new THREE.InstancedMesh(headGeo, M.marble, (n + m) * 2 + 4);
  const mtx = new THREE.Matrix4();
  let idx = 0;
  const put = (x, z) => {
    mtx.setPosition(x, y + 2.5, z); posts.setMatrixAt(idx, mtx);
    mtx.setPosition(x, y + 5.6, z); heads.setMatrixAt(idx, mtx);
    idx++;
  };
  for (let i = 0; i <= n; i++) {
    const x = -w / 2 + i * (w / n);
    put(x, d / 2); put(x, -d / 2);
  }
  for (let i = 1; i < m; i++) {
    const z = -d / 2 + i * (d / m);
    put(w / 2, z); put(-w / 2, z);
  }
  posts.count = heads.count = idx;
  posts.castShadow = true;
  g.add(posts, heads);

  // 四边扶手
  for (const [bw, bd, x, z] of [
    [w, 2, 0, d / 2], [w, 2, 0, -d / 2], [2, d, w / 2, 0], [2, d, -w / 2, 0],
  ]) {
    const rail = shadowed(new THREE.Mesh(new THREE.BoxGeometry(bw, 1.2, bd), M.marble));
    rail.position.set(x, y + 5, z);
    g.add(rail);
  }
}

// ---------- 飞檐屋顶：4棱锥 + 上凹曲线，檐角上翘 ----------
function makeRoof(w, d, h, mat = M.roof) {
  const g = new THREE.Group();
  const geo = new THREE.ConeGeometry(1, 1, 4, 24, true);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getY(i) + 0.5;              // 0=檐口 1=顶
    const f = Math.pow(1 - t, 1.8) / (1 - t || 1); // 曲线因子
    pos.setX(i, pos.getX(i) * f);
    pos.setZ(i, pos.getZ(i) * f);
  }
  geo.computeVertexNormals();
  const roof = new THREE.Mesh(geo, mat);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(w * 0.75, h, d * 0.75);      // 0.75≈出檐系数
  shadowed(roof);
  g.add(roof);

  // 檐口封边（收边线条更利落）
  const edge = shadowed(new THREE.Mesh(
    new THREE.TorusGeometry(1, 0.035, 6, 4), M.wood));
  edge.rotation.x = Math.PI / 2;
  edge.rotation.z = Math.PI / 4;
  edge.scale.set(w * 0.75, d * 0.75, h);
  edge.position.y = -h / 2 + 0.5;
  g.add(edge);

  // 四角翘起的檐兽 + 檐脊蹲兽队列（递减小兽，中式标志细节）
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const corner = shadowed(new THREE.Mesh(
      new THREE.ConeGeometry(1.4, 4.5, 5), M.gold));
    corner.position.set(sx * w * 0.36, -h / 2 + 2.5, sz * d * 0.36);
    corner.rotation.set(sz * 0.55, 0, -sx * 0.55);
    g.add(corner);

    // 沿垂脊向上排列的小蹲兽
    const nBeast = Math.min(5, Math.max(2, Math.floor(w / 50)));
    for (let b = 1; b <= nBeast; b++) {
      const f = b / (nBeast + 1);
      const size = 0.9 - f * 0.35;
      const mini = shadowed(new THREE.Mesh(
        new THREE.ConeGeometry(size, size * 2.6, 5), M.gold));
      mini.position.set(
        sx * w * 0.36 * (1 - f * 0.8),
        -h / 2 + 2.5 + f * h * 0.75,
        sz * d * 0.36 * (1 - f * 0.8)
      );
      mini.rotation.y = Math.atan2(sx, sz);
      g.add(mini);
    }
  }
  return g;
}

// ---------- 匾额：蓝底金字 ----------
function makePlaque(text, w = 26) {
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 96;
  const c = cv.getContext('2d');
  c.fillStyle = '#12305e';
  c.fillRect(0, 0, 256, 96);
  c.strokeStyle = '#e8b84a';
  c.lineWidth = 6;
  c.strokeRect(5, 5, 246, 86);
  c.fillStyle = '#ffd558';
  c.font = 'bold 52px "KaiTi", "STKaiti", serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, 128, 52);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;

  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(w, w * 0.36, 1.2),
    [M.wood, M.wood, M.wood, M.wood,
     new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 }), M.wood]);
  plaque.castShadow = true;
  return plaque;
}

// ---------- 殿宇：台基 + 红墙金柱 + 多重飞檐 ----------
function makeHall({ w = 140, d = 90, tiers = 2, bodyH = 26, baseH = 10, roofMat = M.roof, plaque = null } = {}) {
  const g = new THREE.Group();

  // 三层汉白玉须弥座
  for (let i = 0; i < 3; i++) {
    const s = 1 + (2 - i) * 0.12;
    const base = shadowed(new THREE.Mesh(
      new THREE.BoxGeometry(w * s + 30, baseH / 2, d * s + 30), M.marble));
    base.position.y = baseH / 6 + i * (baseH / 3);
    g.add(base);
  }
  let y = baseH * 0.9;
  makeBalustrade(w + 44, d + 44, baseH * 0.55, g);

  for (let t = 0; t < tiers; t++) {
    const shrink = 1 - t * 0.22;
    const bw = w * shrink, bd = d * shrink, bh = t === 0 ? bodyH : bodyH * 0.62;

    // 殿身（首层带门，上层格窗）
    const body = shadowed(new THREE.Mesh(
      new THREE.BoxGeometry(bw, bh, bd), t === 0 ? wallDoorMat : wallWinMat));
    body.position.y = y + bh / 2;
    g.add(body);

    // 首层檐下匾额
    if (t === 0 && plaque) {
      const p = makePlaque(plaque, Math.min(30, bw * 0.2));
      p.position.set(0, y + bh - 4, bd / 2 + 5.5);
      g.add(p);
    }

    // 前檐金柱（带柱础）
    const nCol = Math.max(4, Math.round(bw / 24));
    for (let c = 0; c < nCol; c++) {
      const cx = -bw / 2 + (c + 0.5) * (bw / nCol);
      const col = shadowed(new THREE.Mesh(
        new THREE.CylinderGeometry(1.6, 1.8, bh, 10), M.wood));
      col.position.set(cx, y + bh / 2, bd / 2 + 4);
      g.add(col);
      const plinth = shadowed(new THREE.Mesh(
        new THREE.CylinderGeometry(2.4, 2.8, 1.6, 10), M.marble));
      plinth.position.set(cx, y + 0.8, bd / 2 + 4);
      g.add(plinth);
    }

    // 檐下斗拱带
    makeDougong(bw, bd, y + bh - 1.5, g);

    // 飞檐
    const roofH = 16 + (tiers - t) * 4;
    const roof = makeRoof(bw + 44, bd + 44, roofH, roofMat);
    roof.position.y = y + bh + roofH / 2 - 2;
    g.add(roof);

    // 屋脊鸱吻
    addRidgeBeasts(roof, bw + 44, roofH, g, y + bh - 2);

    y += bh + roofH * 0.55;
  }

  // 鎏金宝顶
  const finial = shadowed(new THREE.Mesh(new THREE.SphereGeometry(4, 12, 8), M.gold));
  finial.position.y = y + 10;
  g.add(finial);
  const spike = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 12, 6), M.gold));
  spike.position.y = y + 4;
  g.add(spike);

  return g;
}

// ---------- 八角宝塔 ----------
function makePagoda(levels = 7, baseR = 26, floorH = 22) {
  const g = new THREE.Group();
  const base = shadowed(new THREE.Mesh(
    new THREE.CylinderGeometry(baseR + 14, baseR + 18, 8, 8), M.marble));
  base.position.y = 4;
  g.add(base);

  let y = 8;
  for (let i = 0; i < levels; i++) {
    const r = baseR * (1 - i * 0.09);
    const body = shadowed(new THREE.Mesh(
      new THREE.CylinderGeometry(r, r * 1.05, floorH, 8), wallWinMat));
    body.position.y = y + floorH / 2;
    g.add(body);

    // 每层挑台栏杆（八角小柱）
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
      const post = shadowed(new THREE.Mesh(
        new THREE.CylinderGeometry(0.5, 0.5, 3.4, 5), M.marble));
      post.position.set(Math.cos(a) * r * 1.28, y + 1.7, Math.sin(a) * r * 1.28);
      g.add(post);
    }
    const deck = shadowed(new THREE.Mesh(
      new THREE.CylinderGeometry(r * 1.32, r * 1.32, 1, 8), M.wood));
    deck.position.y = y + 0.5;
    g.add(deck);

    const eave = shadowed(new THREE.Mesh(
      new THREE.ConeGeometry(r * 1.55, 10, 8), M.roofG));
    eave.position.y = y + floorH + 4;
    g.add(eave);

    y += floorH + 6;
  }

  // 塔刹：相轮 + 宝珠
  const spire = shadowed(new THREE.Mesh(new THREE.ConeGeometry(4, 30, 8), M.gold));
  spire.position.y = y + 15;
  g.add(spire);
  for (let k = 0; k < 3; k++) {
    const ring = shadowed(new THREE.Mesh(
      new THREE.TorusGeometry(3 - k * 0.7, 0.5, 6, 16), M.gold));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y + 8 + k * 7;
    g.add(ring);
  }
  const orb = shadowed(new THREE.Mesh(new THREE.SphereGeometry(2, 12, 10), M.gold));
  orb.position.y = y + 32;
  g.add(orb);

  return g;
}

// ---------- 牌坊：三间四柱三楼 + 坊额 + 抱鼓石 ----------
function makePaifang(w = 110, h = 46) {
  const g = new THREE.Group();

  // 四柱（三间）
  const colX = [-w / 2, -w / 6, w / 6, w / 2];
  for (const x of colX) {
    const col = shadowed(new THREE.Mesh(
      new THREE.CylinderGeometry(2.4, 2.8, h, 12), M.wall));
    col.position.set(x, h / 2, 0);
    g.add(col);

    // 柱础
    const plinth = shadowed(new THREE.Mesh(
      new THREE.CylinderGeometry(3.4, 4, 2.4, 12), M.marble));
    plinth.position.set(x, 1.2, 0);
    g.add(plinth);

    // 抱鼓石：柱前后各一
    for (const sz of [-1, 1]) {
      const drum = shadowed(new THREE.Mesh(
        new THREE.CylinderGeometry(2.6, 2.6, 1.4, 14), M.marble));
      drum.rotation.x = Math.PI / 2;
      drum.position.set(x, 3, sz * 4);
      g.add(drum);
      const wedge = shadowed(new THREE.Mesh(
        new THREE.BoxGeometry(1.6, 3.6, 5), M.marble));
      wedge.position.set(x, 1.8, sz * 2.6);
      g.add(wedge);
    }
  }

  // 大额枋（贯通）+ 彩画
  const beam = shadowed(new THREE.Mesh(new THREE.BoxGeometry(w * 1.12, 5, 6), M.wood));
  beam.position.y = h - 3;
  g.add(beam);
  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(w * 1.121, 1.6, 6.1),
    new THREE.MeshStandardMaterial({ color: 0x1e4d6b, roughness: 0.6 }));
  stripe.position.y = h - 3;
  g.add(stripe);

  // 明间坊额："南天门"
  const tablet = makePlaque('南天门', 22);
  tablet.position.set(0, h - 10.5, 0.5);
  g.add(tablet);

  // 次间小额枋
  const beam2 = shadowed(new THREE.Mesh(new THREE.BoxGeometry(w * 1.02, 3.5, 5), M.wood));
  beam2.position.y = h - 17;
  g.add(beam2);

  // 三楼：明间主楼高，次间两楼低
  const roofMain = makeRoof(w * 0.46, 22, 13);
  roofMain.position.y = h + 8;
  g.add(roofMain);
  for (const sx of [-1, 1]) {
    const roofSide = makeRoof(w * 0.34, 18, 10);
    roofSide.position.set(sx * w / 3, h + 1, 0);
    g.add(roofSide);
  }

  return g;
}

// ---------- 华表 ----------
function makeHuabiao(h = 42) {
  const g = new THREE.Group();
  const col = shadowed(new THREE.Mesh(
    new THREE.CylinderGeometry(2.2, 2.6, h, 12), M.marble));
  col.position.y = h / 2 + 3;
  g.add(col);
  const plate = shadowed(new THREE.Mesh(
    new THREE.CylinderGeometry(7, 7, 1.6, 16), M.marble));
  plate.position.y = h - 4;
  g.add(plate);
  const beast = shadowed(new THREE.Mesh(new THREE.SphereGeometry(3, 10, 8), M.marble));
  beast.position.y = h + 6;
  g.add(beast);
  const pedestal = shadowed(new THREE.Mesh(
    new THREE.CylinderGeometry(6, 7.5, 6, 8), M.marble));
  pedestal.position.y = 3;
  g.add(pedestal);
  return g;
}

// ---------- 布局：天宫 ----------
function place(obj, x, z, ry = 0, s = 1) {
  obj.position.set(x, 0, z);
  obj.rotation.y = ry;
  obj.scale.setScalar(s);
  scene.add(obj);
  return obj;
}

// 主殿——聚华宝殿（磅礴，三重飞檐）
place(makeHall({ w: 230, d: 140, tiers: 3, bodyH: 40, baseH: 22, plaque: '聚华宝殿' }), 0, -120);

// 东西配殿
place(makeHall({ w: 110, d: 70, tiers: 2, bodyH: 24, roofMat: M.roofG, plaque: '瑶光殿' }), -260, -40,  Math.PI / 2);
place(makeHall({ w: 110, d: 70, tiers: 2, bodyH: 24, roofMat: M.roofG, plaque: '紫微殿' }),  260, -40, -Math.PI / 2);

// 后方双塔
place(makePagoda(7), -320, -320);
place(makePagoda(7),  320, -320);

// 更远处高塔（天际线层次）
place(makePagoda(9, 34, 26), 0, -560, 0, 1.3);

// 南面山门牌坊与华表
place(makePaifang(), 0, 260);
place(makeHuabiao(), -70, 300);
place(makeHuabiao(),  70, 300);

// 外围环绕小殿，营造建筑群纵深
for (let i = 0; i < 8; i++) {
  const a = Math.PI * 0.15 + (i / 8) * Math.PI * 1.7;
  const r = 640 + (i % 3) * 160;
  place(
    makeHall({ w: 90, d: 60, tiers: 2, bodyH: 20, roofMat: i % 2 ? M.roofG : M.roof }),
    Math.cos(a) * r, -Math.sin(a) * r - 100,
    a + Math.PI / 2, 1 + (i % 3) * 0.25
  );
}
