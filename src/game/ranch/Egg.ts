/**
 * AI-EDITABLE: Egg Projectile Component
 *
 * Huevos disparados por los pollos militares que quitan vidas al jugador.
 */

import * as THREE from 'three';
import type { Engine } from '../../engine/Engine';

interface EggConfig {
  position: THREE.Vector3;
  direction: THREE.Vector3;
  speed?: number;
}

export class Egg {
  private engine: Engine;
  private mesh: THREE.Mesh;
  private position: THREE.Vector3;
  private velocity: THREE.Vector3;
  private speed: number;
  private age: number = 0;
  private readonly maxAge: number = 10; // Eggs disappear after 10 seconds
  private readonly gravity: number = -0.02;

  constructor(engine: Engine, config: EggConfig) {
    this.engine = engine;
    this.position = config.position.clone();
    this.speed = config.speed || 0.15;
    
    // Normalize direction and set velocity
    const direction = config.direction.clone().normalize();
    this.velocity = direction.multiplyScalar(this.speed);
    this.velocity.y = 0.1; // Initial upward velocity for arc trajectory

    // Create egg mesh (ellipsoid shape)
    const eggGeometry = new THREE.SphereGeometry(0.08, 8, 8);
    eggGeometry.scale(1, 1.3, 1); // Make it more egg-shaped
    const eggMaterial = new THREE.MeshStandardMaterial({
      color: 0xf5f5dc, // Cream/beige color
      roughness: 0.6,
      metalness: 0.1,
    });
    this.mesh = new THREE.Mesh(eggGeometry, eggMaterial);
    this.mesh.position.copy(this.position);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.engine.scene.add(this.mesh);

    console.log('[Egg] Created at', this.position, 'direction:', direction);
  }

  update(deltaTime: number): void {
    this.age += deltaTime;

    // Apply gravity
    this.velocity.y += this.gravity * deltaTime * 60; // Scale by deltaTime

    // Update position
    this.position.add(this.velocity.clone().multiplyScalar(deltaTime * 60));

    // Check ground collision
    if (this.position.y <= 0.1) {
      this.position.y = 0.1;
      // Bounce or stop (for now, just stop)
      this.velocity.y = 0;
      this.velocity.x *= 0.5; // Friction
      this.velocity.z *= 0.5;
    }

    // Update mesh position
    this.mesh.position.copy(this.position);

    // Rotate egg as it flies (spinning effect)
    this.mesh.rotation.x += deltaTime * 5;
    this.mesh.rotation.z += deltaTime * 3;
  }

  getPosition(): THREE.Vector3 {
    return this.position.clone();
  }

  getRadius(): number {
    return 0.08;
  }

  isExpired(): boolean {
    return this.age >= this.maxAge || this.position.y < -5; // Remove if too old or fell too far
  }

  dispose(): void {
    this.engine.scene.remove(this.mesh);
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    console.log('[Egg] Disposed');
  }

  getMesh(): THREE.Mesh {
    return this.mesh;
  }
}
