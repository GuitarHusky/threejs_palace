import * as THREE from 'three';
import { camera, onUpdate } from './main.js';

// ---------- 键盘状态 ----------
const keys = {};
window.addEventListener('keydown', e => { keys[e.code] = true; });
window.addEventListener('keyup',   e => { keys[e.code] = false; });

// ---------- 飞行参数 ----------
const MAX_SPEED   = 160;   // 前进最大速度
const MAX_BACK    = 60;    // 后退最大速度
const ACCEL       = 120;   // 加速度
const DRAG        = 1.6;   // 松键阻尼
const TURN_SPEED  = 1.8;   // 转向角速度 rad/s
const CLIMB_SPEED = 55;    // 升降速度
const MIN_Y = 12, MAX_Y = 700;

let speed = 0;            // 当前前向速度
let yaw   = 0;            // 水平朝向
let pitch = -0.1;         // 俯仰角（初始略朝下）
camera.rotation.order = 'YXZ';

// ---------- 鼠标拖拽视角 ----------
let dragging = false, lastX = 0, lastY = 0;
const appEl = document.getElementById('app');
appEl.addEventListener('mousedown', e => {
  dragging = true; lastX = e.clientX; lastY = e.clientY;
});
window.addEventListener('mouseup', () => { dragging = false; });
window.addEventListener('mousemove', e => {
  if (!dragging) return;
  const dx = e.clientX - lastX, dy = e.clientY - lastY;
  lastX = e.clientX; lastY = e.clientY;
  yaw   -= dx * 0.003;
  pitch -= dy * 0.003;
  pitch = THREE.MathUtils.clamp(pitch, -1.4, 1.4);
});

// ---------- 滚轮缩放（视场角） ----------
window.addEventListener('wheel', e => {
  camera.fov = THREE.MathUtils.clamp(camera.fov + e.deltaY * 0.04, 20, 90);
  camera.updateProjectionMatrix();
}, { passive: true });

onUpdate((dt) => {
  // --- 前进 / 后退 ---
  if (keys['KeyW'])      speed = Math.min(speed + ACCEL * dt, MAX_SPEED);
  else if (keys['KeyS']) speed = Math.max(speed - ACCEL * dt, -MAX_BACK);
  else                   speed -= speed * DRAG * dt;

  // --- 左右拐弯 ---
  if (keys['KeyA']) yaw += TURN_SPEED * dt;
  if (keys['KeyD']) yaw -= TURN_SPEED * dt;

  // --- 上升 / 下降 ---
  if (keys['KeyQ']) camera.position.y += CLIMB_SPEED * dt;
  if (keys['KeyE']) camera.position.y -= CLIMB_SPEED * dt;
  camera.position.y = THREE.MathUtils.clamp(camera.position.y, MIN_Y, MAX_Y);

  camera.rotation.set(pitch, yaw, 0);

  // --- 沿水平朝向位移 ---
  const forward = new THREE.Vector3(0, 0, -1).applyEuler(camera.rotation);
  forward.y = 0; forward.normalize();
  camera.position.addScaledVector(forward, speed * dt);

  // 场景软边界
  const r = Math.hypot(camera.position.x, camera.position.z);
  if (r > 2000) {
    camera.position.x *= 2000 / r;
    camera.position.z *= 2000 / r;
  }
});
