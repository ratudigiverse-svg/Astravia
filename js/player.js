import * as THREE from 'three';
import { floorHeightAt, stairHeightAt, STAIR } from './world.js?v=117';
import { updateFootsteps } from './footsteps.js?v=1';

const UP = new THREE.Vector3(0, 1, 0);
/* reusable vectors so the per-frame move code does not allocate */
const _camDir = new THREE.Vector3();
const _right = new THREE.Vector3();
const _move = new THREE.Vector3();

export class Player {
  constructor(character) {
    this.character = character;
    this.group = character.group;
    this.pos = new THREE.Vector3(0, 0, 17);
    this.vel = new THREE.Vector3();
    this.grounded = true;
    this.speed = 0;
    this.facing = Math.PI;
    this.bounds = { minX: -40, maxX: 40, minZ: -40, maxZ: 40 };
    this.solids = [];
    this._walkStuck = 0;
    this.locName = null;
    this.lowGravity = false;
    this.height = 0;
    this.override = null;
    this.overrideTime = 0;
    this.animName = 'idle';
    this.jumpQueued = false;
    /* stamina: running drains it, resting refills it */
    this.stamina = 100;
    this.staminaMax = 100;
    this.exhausted = false;
    this.idleTimer = 0;
    this.running = false;
    /* scripted walking (used by the library reading flow) */
    this.locked = false;
    this.walkTarget = null;
    this.onArrive = null;
    this.faceTarget = null;
  }

  setCharacter(character) {
    const parent = this.group.parent;
    const old = this.group;
    this.character = character;
    this.group = character.group;
    if (parent) parent.add(this.group);
    this.group.position.copy(old.position);
    this.group.rotation.y = old.rotation.y;
    if (old.parent) old.parent.remove(old);
  }

  setBounds(bounds, lowGravity = false) {
    this.bounds = bounds;
    this.lowGravity = lowGravity;
    this.vel.set(0, 0, 0);
    this.grounded = true;
  }

  setSolids(solids, locName) {
    this.solids = solids || [];
    this.locName = locName || null;
  }

  _floorAt(x, z) { return floorHeightAt(this.locName, x, z, this.pos.y); }

  /* push the player out of every solid shape (and off the stair sides) */
  _resolveCollisions() {
    const PR = 0.35;
    const p = this.pos;
    for (const s of this.solids) {
      if (p.y >= s.y1 || p.y + 1.7 <= s.y0) continue;
      if (s.r !== undefined) {
        const dx = p.x - s.x, dz = p.z - s.z;
        const minD = s.r + PR;
        const d2 = dx * dx + dz * dz;
        if (d2 < minD * minD && d2 > 0.0001) {
          const d = Math.sqrt(d2);
          p.x = s.x + (dx / d) * minD;
          p.z = s.z + (dz / d) * minD;
          /* cancel velocity into the wall so the player stops instead of sliding through */
          const nx = dx / d, nz = dz / d;
          const vn = this.vel.x * nx + this.vel.z * nz;
          if (vn < 0) { this.vel.x -= vn * nx; this.vel.z -= vn * nz; }
        } else if (d2 <= 0.0001) {
          p.z = s.z + minD;
          this.vel.z = Math.max(0, this.vel.z);
        }
      } else {
        const x0 = s.x0 - PR, x1 = s.x1 + PR, z0 = s.z0 - PR, z1 = s.z1 + PR;
        if (p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1) {
          const dl = p.x - x0, dr = x1 - p.x, dn = p.z - z0, df = z1 - p.z;
          const m = Math.min(dl, dr, dn, df);
          if (m === dl) { p.x = x0; if (this.vel.x > 0) this.vel.x = 0; }
          else if (m === dr) { p.x = x1; if (this.vel.x < 0) this.vel.x = 0; }
          else if (m === dn) { p.z = z0; if (this.vel.z > 0) this.vel.z = 0; }
          else { p.z = z1; if (this.vel.z < 0) this.vel.z = 0; }
        }
      }
    }
    /* stair side wall: never enter the staircase halfway up from the side.
       Push back along the incoming move axis only when the step is too high. */
    const pushOut = (m, dl, dr, dn, df, x0, x1, z0, z1) => {
      if (m === dl) p.x = x0; else if (m === dr) p.x = x1; else if (m === dn) p.z = z0; else p.z = z1;
    };
    if (this.locName === 'library') {
      const sy = stairHeightAt(p.z);
      const x0 = STAIR.x0 - PR, x1 = STAIR.x1 + PR, z0 = STAIR.zTop - PR, z1 = STAIR.zBot + PR;
      if (sy - p.y > 0.6 && p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1) {
        const dl = p.x - x0, dr = x1 - p.x, dn = p.z - z0, df = z1 - p.z;
        const m = Math.min(dl, dr, dn, df);
        if ((m === dl && this.vel.x > 0) || (m === dr && this.vel.x < 0) || (m === dn && this.vel.z > 0) || (m === df && this.vel.z < 0)) {
          pushOut(m, dl, dr, dn, df, x0, x1, z0, z1);
          if (m === dl || m === dr) this.vel.x = 0;
          else this.vel.z = 0;
        }
      }
    }
  }

  teleport(spawn, facing = Math.PI) {
    this.pos.set(spawn[0], spawn[1] || 0, spawn[2]);
    this.vel.set(0, 0, 0);
    this.grounded = true;
    this.facing = facing;
    this.group.position.copy(this.pos);
    this.group.rotation.y = facing;
  }

  play(name, time = 1.4) { this.override = name; this.overrideTime = time; }
  stop() { this.override = null; this.overrideTime = 0; }

  /* walk to a point on the floor, then call onArrive */
  walkTo(x, z, onArrive = null) {
    this.walkTarget = { x, z };
    this.onArrive = onArrive;
    this.locked = true;
    this.stop();
  }
  cancelWalk() {
    this.walkTarget = null;
    this.onArrive = null;
  }
  _faceToward(angle, dt, rate = 8) {
    let diff = angle - this.facing;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.facing += diff * Math.min(1, 1 - Math.exp(-rate * Math.max(0, dt)));
  }
  _stepWalk(dt) {
    const dx = this.walkTarget.x - this.pos.x;
    const dz = this.walkTarget.z - this.pos.z;
    const dist = Math.hypot(dx, dz);
    const done = () => {
      const cb = this.onArrive;
      this.walkTarget = null;
      this.onArrive = null;
      this.vel.x = 0; this.vel.z = 0;
      this.speed = 0;
      cb && cb();
    };
    if (dist < 0.12) { try { done(); } catch {} return; }
    const sp = 3.1;
    const step = Math.min(sp * dt, dist);
    this.pos.x += (dx / dist) * step;
    this._resolveCollisions();
    this.pos.z += (dz / dist) * step;
    const b = this.bounds;
    this.pos.x = Math.max(b.minX, Math.min(b.maxX, this.pos.x));
    this.pos.z = Math.max(b.minZ, Math.min(b.maxZ, this.pos.z));
    const beforeX = this.pos.x, beforeZ = this.pos.z;
    this._resolveCollisions();
    this.pos.y = this._floorAt(this.pos.x, this.pos.z);
    this._walkStuck = this._walkStuck || 0;
    if (Math.abs(this.pos.x - beforeX) + Math.abs(this.pos.z - beforeZ) < 0.002) {
      this._walkStuck += dt;
    } else {
      this._walkStuck = 0;
    }
    if (this._walkStuck > 0.8) {
      this._walkStuck = 0;
      try { done(); } catch {}
      return;
    }
    this.vel.set(0, 0, 0);
    this.speed = sp;
    this.grounded = true;
    this._faceToward(Math.atan2(dx, dz), dt, 10);
    this.animName = 'walk';
    this.group.position.set(this.pos.x, this.pos.y, this.pos.z);
    this.group.rotation.y = this.facing;
    updateFootsteps(dt, this);
    this.character.update(dt, { anim: 'walk', speed: sp });
  }

  update(dt, input, camera) {
    /* scripted walking owns the body while active */
    if (this.walkTarget) { this._stepWalk(dt); return; }
    if (this.locked) {
      this.vel.set(0, 0, 0);
      this.speed = 0;
      if (this.faceTarget != null) this._faceToward(this.faceTarget, dt);
      this.group.position.set(this.pos.x, this.pos.y, this.pos.z);
      this.group.rotation.y = this.facing;
      if (this.overrideTime > 0) {
        this.overrideTime -= dt;
        this.animName = this.override;
        if (this.overrideTime <= 0) this.override = null;
      } else this.animName = 'idle';
      this.character.update(dt, { anim: this.animName, speed: 0 });
      return;
    }
    /* desired direction relative to camera */
    const camDir = _camDir;
    camera.getWorldDirection(camDir);
    camDir.y = 0;
    /* looking straight up or down: the flattened forward vector vanishes,
       so use the camera's own up axis to recover the facing direction */
    if (camDir.lengthSq() < 0.0001) {
      camDir.set(0, 1, 0).applyQuaternion(camera.quaternion);
      camDir.y = 0;
      camDir.negate();
      if (camDir.lengthSq() < 0.0001) camDir.set(0, 0, -1);
    }
    camDir.normalize();
    const right = _right.crossVectors(camDir, UP).normalize();
    const move = _move.set(0, 0, 0);
    move.addScaledVector(camDir, input.z || 0);
    move.addScaledVector(right, input.x || 0);
    const moving = move.lengthSq() > 0.0001;
    if (moving) move.normalize();

    /* sprint uses stamina and stops when it runs out */
    const wantsRun = !!input.run && moving;
    if (wantsRun && !this.exhausted && this.stamina > 0) {
      this.stamina = Math.max(0, this.stamina - 17 * dt);
      this.idleTimer = 0;
      if (this.stamina <= 0.01) { this.stamina = 0; this.exhausted = true; }
    } else {
      this.idleTimer += dt;
      if (this.idleTimer > 0.45) {
        this.stamina = Math.min(this.staminaMax, this.stamina + (moving ? 8 : 15) * dt);
        if (this.exhausted && this.stamina >= 30) this.exhausted = false;
      }
    }
    this.running = wantsRun && !this.exhausted && this.stamina > 0;

    const speedMax = (this.running ? 6.6 : 3.4) * (this.lowGravity ? 0.85 : 1);
    /* frame-rate independent smoothing: start and stop ease in and out */
    const smooth = (k) => 1 - Math.exp(-k * Math.max(0, dt));
    const accel = this.grounded ? (moving ? 11 : 15) : 4;
    this.vel.x += (move.x * speedMax - this.vel.x) * smooth(accel);
    this.vel.z += (move.z * speedMax - this.vel.z) * smooth(accel);

    if (input.jump && this.grounded) {
      this.vel.y = this.lowGravity ? 5.6 : 6.4;
      this.grounded = false;
      this.jumpQueued = true;
    }
    const gravity = this.lowGravity ? -3.4 : -16;
    this.vel.y += gravity * dt;

    /* substeps: fast/low-fps frames cannot tunnel through thin walls */
    const steps = Math.max(1, Math.min(4, Math.ceil((Math.hypot(this.vel.x, this.vel.z) * dt) / 0.2)));
    const sdt = dt / steps;
    for (let si = 0; si < steps; si++) {
      const px0 = this.pos.x, pz0 = this.pos.z;
      this.pos.x += this.vel.x * sdt;
      this._resolveCollisions();
      this.pos.z += this.vel.z * sdt;
      this._resolveCollisions();
      void px0; void pz0;
      const b0 = this.bounds;
      this.pos.x = Math.max(b0.minX, Math.min(b0.maxX, this.pos.x));
      this.pos.z = Math.max(b0.minZ, Math.min(b0.maxZ, this.pos.z));
    }
    /* never slide sideways inside a wall: cancel velocity into blocked axes */
    const b = this.bounds;
    this.pos.x = Math.max(b.minX, Math.min(b.maxX, this.pos.x));
    this.pos.z = Math.max(b.minZ, Math.min(b.maxZ, this.pos.z));
    this._resolveCollisions();

    const prevY = this.pos.y;
    this.pos.y += this.vel.y * dt;
    const fh = this._floorAt(this.pos.x, this.pos.z);
    if (this.grounded) {
      if (fh >= this.pos.y - 0.55 && fh - this.pos.y <= 0.65) {
        this.pos.y = fh; this.vel.y = 0;
      } else if (fh < this.pos.y - 0.55) {
        this.grounded = false; /* walked off an edge */
      } else {
        this.pos.y = prevY; this.vel.y = Math.max(0, this.vel.y); /* step too high: stay */
      }
    }
    if (!this.grounded && this.vel.y <= 0 && prevY >= fh - 0.001 && this.pos.y <= fh) {
      this.pos.y = fh; this.vel.y = 0; this.grounded = true;
    }

    this.speed = Math.hypot(this.vel.x, this.vel.z);
    if (this.speed > 0.35) {
      const target = Math.atan2(this.vel.x, this.vel.z);
      let diff = target - this.facing;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.facing += diff * Math.min(1, (1 - Math.exp(-12 * Math.max(0, dt))));
    }

    if (this.group.parent !== undefined) {
      this.group.position.set(this.pos.x, this.pos.y, this.pos.z);
      this.group.rotation.y = this.facing;
    }

    /* animation state */
    if (this.overrideTime > 0) {
      this.overrideTime -= dt;
      this.animName = this.override;
      if (this.overrideTime <= 0) this.override = null;
    } else if (!this.grounded) {
      this.animName = 'jump';
    } else if (this.speed > 0.35) {
      this.animName = this.speed > 4.4 ? 'run' : 'walk';
    } else {
      this.animName = 'idle';
    }
    updateFootsteps(dt, this);
    this.character.update(dt, { anim: this.animName, speed: this.speed });
    this.jumpQueued = false;
  }
}
