/**
 * Sub-stepped 2D circle rigid-body physics engine tailored for 合成大西瓜.
 * Uses iterative impulse resolution + positional correction with energy-dissipative
 * rolling friction so fruit piles stack smoothly, roll naturally, and settle calmly.
 */

(function (global) {
const { FRUITS, MAX_LEVEL } = global.Suika;

let nextBodyId = 1;

class PhysicsWorld {
  constructor(width, height, wallPad = 10) {
    this.width = width;
    this.height = height;
    this.left = wallPad;
    this.right = width - wallPad;
    this.bottom = height - wallPad;

    this.gravity = 1380;
    this.substeps = 6;
    this.solverIterations = 3;
    this.restitution = 0.16;
    this.friction = 0.3;
    this.airDrag = 0.995;
    this.angDrag = 0.94;
    this.maxSpeed = 900;
    this.maxOmega = 7;

    this.bodies = [];
  }

  clear() {
    this.bodies.length = 0;
  }

  createFruit(level, x, y, vx = 0, vy = 0, fromMerge = false) {
    const def = FRUITS[level];
    const r = def.radius;
    const clampedX = Math.max(this.left + r, Math.min(this.right - r, x));
    const clampedY = Math.min(this.bottom - r, y);
    const mass = r * r * 0.01;
    const inertia = 0.5 * mass * r * r;

    const body = {
      id: nextBodyId++,
      level,
      x: clampedX,
      y: clampedY,
      vx,
      vy,
      angle: (Math.random() - 0.5) * 0.35,
      omega: 0,
      radius: r,
      mass,
      invMass: 1 / mass,
      inertia,
      invInertia: 1 / inertia,
      age: 0,
      graceTimer: fromMerge ? 0.55 : 1.55,
      popTime: fromMerge ? 0 : 1,
      happyTimer: fromMerge ? 1.1 : 0,
      blinkTimer: 1.5 + Math.random() * 4.0,
      isBlinking: false,
      inDanger: false,
      merged: false,
    };
    this.bodies.push(body);
    return body;
  }

  /**
   * Apply a gentle outward push around a merge point to give a subtle tactile "pop".
   */
  applyShockwave(cx, cy, radius, strength = 32) {
    const reach = radius * 1.9;
    for (const b of this.bodies) {
      if (b.merged) continue;
      const dx = b.x - cx;
      const dy = b.y - cy;
      const distSq = dx * dx + dy * dy;
      if (distSq < 1 || distSq > reach * reach) continue;
      const dist = Math.sqrt(distSq);
      const falloff = 1 - dist / reach;
      const impulse = Math.min(60, strength * falloff);
      b.vx += (dx / dist) * impulse;
      b.vy += (dy / dist) * impulse * 0.5;
    }
  }

  /**
   * Playful jar shake nudge.
   */
  shake(direction = 1) {
    for (const b of this.bodies) {
      b.vx += direction * (120 + Math.random() * 60);
      b.vy -= 95 + Math.random() * 65;
      b.omega = Math.max(
        -this.maxOmega,
        Math.min(this.maxOmega, b.omega + (Math.random() - 0.5) * 2.5)
      );
    }
  }

  /**
   * Advances physics by dt seconds.
   * Returns { merges: Array, maxImpact: number }
   */
  step(dt) {
    const clampedDt = Math.min(dt, 1 / 30);
    const subDt = clampedDt / this.substeps;
    const merges = [];
    let maxImpact = 0;

    // Update non-physics visual/expression timers once per frame
    for (const b of this.bodies) {
      b.age += clampedDt;
      if (b.graceTimer > 0) b.graceTimer = Math.max(0, b.graceTimer - clampedDt);
      if (b.happyTimer > 0) b.happyTimer = Math.max(0, b.happyTimer - clampedDt);
      if (b.popTime < 1) b.popTime = Math.min(1, b.popTime + clampedDt * 4.8);

      b.blinkTimer -= clampedDt;
      if (b.blinkTimer <= 0) {
        if (b.isBlinking) {
          b.isBlinking = false;
          b.blinkTimer = 2.4 + Math.random() * 4.2;
        } else {
          b.isBlinking = true;
          b.blinkTimer = 0.13;
        }
      }
    }

    const linDamp = Math.pow(this.airDrag, 1 / this.substeps);
    const angDamp = Math.pow(this.angDrag, 1 / this.substeps);

    for (let s = 0; s < this.substeps; s++) {
      // 1. Integrate forces & positions
      for (const b of this.bodies) {
        if (b.merged) continue;
        b.vy += this.gravity * subDt;
        b.vx *= linDamp;
        b.vy *= linDamp;
        b.omega *= angDamp;

        b.x += b.vx * subDt;
        b.y += b.vy * subDt;
        b.angle += b.omega * subDt;
      }

      // 2. Iterative contact & boundary solver
      const n = this.bodies.length;
      for (let iter = 0; iter < this.solverIterations; iter++) {
        // 2a. Circle-circle contacts & merges
        for (let i = 0; i < n; i++) {
          const a = this.bodies[i];
          if (a.merged) continue;

          for (let j = i + 1; j < n; j++) {
            const b = this.bodies[j];
            if (b.merged) continue;

            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const minDist = a.radius + b.radius;
            const distSq = dx * dx + dy * dy;

            if (distSq >= minDist * minDist) continue;

            // Same level => MERGE!
            if (a.level === b.level) {
              a.merged = true;
              b.merged = true;

              const mx = (a.x + b.x) * 0.5;
              const my = (a.y + b.y) * 0.5;
              const mvx = (a.vx + b.vx) * 0.25;
              const mvy = Math.min((a.vy + b.vy) * 0.25, -35);

              merges.push({
                level: a.level,
                nextLevel: a.level < MAX_LEVEL ? a.level + 1 : null,
                x: mx,
                y: my,
                vx: mvx,
                vy: mvy,
                isSupernova: a.level === MAX_LEVEL,
              });
              break;
            }

            let dist = Math.sqrt(distSq);
            let nx = 0;
            let ny = 1;
            if (dist > 0.0001) {
              nx = dx / dist;
              ny = dy / dist;
            } else {
              dist = 0.0001;
            }

            const overlap = minDist - dist;
            const invMassSum = a.invMass + b.invMass;

            // Velocity impulse resolution (normal + energy-dissipative tangential friction)
            const tx = -ny;
            const ty = nx;

            const rvx = b.vx - a.vx;
            const rvy = b.vy - a.vy;
            const velAlongNormal = rvx * nx + rvy * ny;

            if (velAlongNormal < 0) {
              const impactSpeed = -velAlongNormal;
              if (iter === 0 && impactSpeed > maxImpact) maxImpact = impactSpeed;

              const e = iter === 0 && impactSpeed > 65 ? this.restitution : 0;
              const jn = (-(1 + e) * velAlongNormal) / invMassSum;

              const impX = jn * nx;
              const impY = jn * ny;
              a.vx -= impX * a.invMass;
              a.vy -= impY * a.invMass;
              b.vx += impX * b.invMass;
              b.vy += impY * b.invMass;

              // In Canvas Y-down (+z into screen), t = z x n = (-ny, nx):
              // v_b_contact - v_a_contact = (v_b - v_a) - (omega_a * r_a + omega_b * r_b) * t
              const velAlongTangent =
                rvx * tx + rvy * ty - (a.omega * a.radius + b.omega * b.radius);
              const effTangentialInvMass =
                invMassSum +
                a.radius * a.radius * a.invInertia +
                b.radius * b.radius * b.invInertia;
              let jt = -velAlongTangent / effTangentialInvMass;
              const maxFriction = jn * this.friction;
              jt = Math.max(-maxFriction, Math.min(maxFriction, jt));

              a.vx -= jt * tx * a.invMass;
              a.vy -= jt * ty * a.invMass;
              b.vx += jt * tx * b.invMass;
              b.vy += jt * ty * b.invMass;

              // Torque impulse on both A (r_a x -J_t) and B (r_b x J_t) equals -jt * r
              a.omega -= jt * a.radius * a.invInertia;
              b.omega -= jt * b.radius * b.invInertia;
            }

            // Positional separation
            const slop = 0.05;
            const percent = 0.65;
            if (overlap > slop) {
              const corr = ((overlap - slop) / invMassSum) * percent;
              a.x -= nx * corr * a.invMass;
              a.y -= ny * corr * a.invMass;
              b.x += nx * corr * b.invMass;
              b.y += ny * corr * b.invMass;
            }
          }
        }

        // 2b. Wall & Floor constraints
        for (const b of this.bodies) {
          if (b.merged) continue;

          // Left wall: contact at (-r, 0), surface vy = vy - omega * r
          if (b.x - b.radius < this.left) {
            b.x = this.left + b.radius;
            if (b.vx < 0) {
              const impact = -b.vx;
              if (iter === 0 && impact > maxImpact) maxImpact = impact;
              const e = iter === 0 && impact > 60 ? this.restitution : 0;
              const jn = (1 + e) * impact * b.mass;
              b.vx = impact * e;

              const slip = b.vy - b.omega * b.radius;
              const effInvM = b.invMass + b.radius * b.radius * b.invInertia;
              let jt = -slip / effInvM;
              const maxF = jn * this.friction;
              jt = Math.max(-maxF, Math.min(maxF, jt));
              b.vy += jt * b.invMass;
              b.omega -= jt * b.radius * b.invInertia;
            }
          }

          // Right wall: contact at (+r, 0), surface vy = vy + omega * r
          if (b.x + b.radius > this.right) {
            b.x = this.right - b.radius;
            if (b.vx > 0) {
              const impact = b.vx;
              if (iter === 0 && impact > maxImpact) maxImpact = impact;
              const e = iter === 0 && impact > 60 ? this.restitution : 0;
              const jn = (1 + e) * impact * b.mass;
              b.vx = -impact * e;

              const slip = b.vy + b.omega * b.radius;
              const effInvM = b.invMass + b.radius * b.radius * b.invInertia;
              let jt = -slip / effInvM;
              const maxF = jn * this.friction;
              jt = Math.max(-maxF, Math.min(maxF, jt));
              b.vy += jt * b.invMass;
              b.omega += jt * b.radius * b.invInertia;
            }
          }

          // Floor: contact at (0, +r), surface vx = vx - omega * r
          if (b.y + b.radius > this.bottom) {
            b.y = this.bottom - b.radius;
            if (b.vy > 0) {
              const impact = b.vy;
              if (iter === 0 && impact > maxImpact) maxImpact = impact;
              const e = iter === 0 && impact > 65 ? this.restitution : 0;
              const jn = (1 + e) * impact * b.mass;
              b.vy = -impact * e;

              const slip = b.vx - b.omega * b.radius;
              const effInvM = b.invMass + b.radius * b.radius * b.invInertia;
              let jt = -slip / effInvM;
              const maxF = jn * this.friction;
              jt = Math.max(-maxF, Math.min(maxF, jt));
              b.vx += jt * b.invMass;
              b.omega -= jt * b.radius * b.invInertia;
            }
            if (iter === 0) {
              // Subtle floor rolling resistance so fruits settle peacefully
              b.vx *= 0.992;
              b.omega *= 0.992;
            }
          }
        }
      }

      // 3. Velocity & spin safety clamps + micro-jitter sleep damping
      for (const b of this.bodies) {
        if (b.merged) continue;
        const speedSq = b.vx * b.vx + b.vy * b.vy;
        if (speedSq > this.maxSpeed * this.maxSpeed) {
          const scale = this.maxSpeed / Math.sqrt(speedSq);
          b.vx *= scale;
          b.vy *= scale;
        }
        if (b.omega > this.maxOmega) b.omega = this.maxOmega;
        else if (b.omega < -this.maxOmega) b.omega = -this.maxOmega;
      }
    }

    // Remove merged bodies and spawn upgraded fruits
    if (merges.length > 0) {
      this.bodies = this.bodies.filter((b) => !b.merged);
      for (const m of merges) {
        if (!m.isSupernova && m.nextLevel !== null) {
          const spawned = this.createFruit(m.nextLevel, m.x, m.y, m.vx, m.vy, true);
          m.spawned = spawned;
          this.applyShockwave(spawned.x, spawned.y, spawned.radius, 24 + m.nextLevel * 2.5);
        } else if (m.isSupernova) {
          this.applyShockwave(m.x, m.y, 150, 85);
        }
      }
    }

    return { merges, maxImpact };
  }
}

global.Suika = Object.assign(global.Suika || {}, { PhysicsWorld });
})(window);
