import * as THREE from 'three';

const UP = new THREE.Vector3(0, 1, 0);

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
    this.facing += diff * Math.min(1, dt * rate);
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
    if (dist < 0.12) { done(); return; }
    const sp = 3.1;
    this.pos.x += (dx / dist) * Math.min(sp * dt, dist);
    this.pos.z += (dz / dist) * Math.min(sp * dt, dist);
    const b = this.bounds;
    this.pos.x = Math.max(b.minX, Math.min(b.maxX, this.pos.x));
    this.pos.z = Math.max(b.minZ, Math.min(b.maxZ, this.pos.z));
    this.pos.y = 0;
    this.vel.set(0, 0, 0);
    this.speed = sp;
    this.grounded = true;
    this._faceToward(Math.atan2(dx, dz), dt, 10);
    this.animName = 'walk';
    this.group.position.set(this.pos.x, this.pos.y, this.pos.z);
    this.group.rotation.y = this.facing;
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
    const camDir = new THREE.Vector3();
    camera.getWorldDirection(camDir);
    camDir.y = 0; camDir.normalize();
    const right = new THREE.Vector3().crossVectors(camDir, UP).normalize();
    const move = new THREE.Vector3();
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
    const accel = this.grounded ? 14 : 5;
    this.vel.x += (move.x * speedMax - this.vel.x) * Math.min(1, accel * dt);
    this.vel.z += (move.z * speedMax - this.vel.z) * Math.min(1, accel * dt);

    if (input.jump && this.grounded) {
      this.vel.y = this.lowGravity ? 5.6 : 6.4;
      this.grounded = false;
      this.jumpQueued = true;
    }
    const gravity = this.lowGravity ? -3.4 : -16;
    this.vel.y += gravity * dt;

    this.pos.x += this.vel.x * dt;
    this.pos.z += this.vel.z * dt;
    this.pos.y += this.vel.y * dt;

    if (this.pos.y <= 0) { this.pos.y = 0; this.vel.y = 0; this.grounded = true; }

    const b = this.bounds;
    this.pos.x = Math.max(b.minX, Math.min(b.maxX, this.pos.x));
    this.pos.z = Math.max(b.minZ, Math.min(b.maxZ, this.pos.z));

    this.speed = Math.hypot(this.vel.x, this.vel.z);
    if (this.speed > 0.35) {
      const target = Math.atan2(this.vel.x, this.vel.z);
      let diff = target - this.facing;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.facing += diff * Math.min(1, dt * 12);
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
    this.character.update(dt, { anim: this.animName, speed: this.speed });
    this.jumpQueued = false;
  }
}
