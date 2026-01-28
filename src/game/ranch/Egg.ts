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
    this.speed = config.speed || 0.4; // Increased default speed
    
    // Normalize direction and set velocity
    const direction = config.direction.clone().normalize();
    this.velocity = direction.multiplyScalar(this.speed);
    // The y component is already set by the direction vector from MilitaryChicken
    // which calculates the proper arc trajectory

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

    console.log('[Egg] Created at', this.position, 'velocity:', this.velocity);
  }

  update(deltaTime: number): void {
    this.age += deltaTime;

    // Apply gravity (scale properly for frame rate)
    this.velocity.y += this.gravity * deltaTime * 60;

    // Update position (scale velocity by deltaTime properly)
    const frameTime = deltaTime * 60; // Convert to frame-based time
    this.position.add(this.velocity.clone().multiplyScalar(frameTime));

    // Check ground collision
    if (this.position.y <= 0.1) {
      this.position.y = 0.1;
      // Stop the egg when it hits the ground
      this.velocity.y = 0;
      this.velocity.x *= 0.3; // Friction
      this.velocity.z *= 0.3;
      
      // If egg is moving very slowly on ground, stop it completely
      if (Math.abs(this.velocity.x) < 0.01 && Math.abs(this.velocity.z) < 0.01) {
        this.velocity.x = 0;
        this.velocity.z = 0;
      }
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
