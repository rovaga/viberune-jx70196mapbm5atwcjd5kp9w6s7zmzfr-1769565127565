/**
 * AI-EDITABLE: Bullet Component
 *
 * Projectiles that chickens shoot to kill other chickens.
 */

import * as THREE from 'three';
import type { Engine } from '../../engine/Engine';

export class Bullet {
  private engine: Engine;
  private mesh: THREE.Mesh;
  private position: THREE.Vector3;
  private velocity: THREE.Vector3;
  private shooter: any; // Reference to the chicken that shot this bullet
  private lifetime: number = 5.0; // Bullet disappears after 5 seconds
  private active: boolean = true;

  constructor(
    engine: Engine,
    startPosition: THREE.Vector3,
    direction: THREE.Vector3,
    shooter: any
  ) {
    this.engine = engine;
    this.shooter = shooter;
    this.position = startPosition.clone();
    
    // Normalize direction and set speed
    direction.normalize();
    const bulletSpeed = 0.5; // Adjust speed as needed
    this.velocity = direction.multiplyScalar(bulletSpeed);

    // Create bullet mesh (small sphere)
    const bulletGeometry = new THREE.SphereGeometry(0.05, 8, 8);
    const bulletMaterial = new THREE.MeshStandardMaterial({
      color: 0xffff00, // Yellow bullet
      emissive: 0xffff00,
      emissiveIntensity: 0.5,
    });
    this.mesh = new THREE.Mesh(bulletGeometry, bulletMaterial);
    this.mesh.position.copy(this.position);
    this.mesh.castShadow = true;
    engine.scene.add(this.mesh);

    console.log('[Bullet] Created at', startPosition);
  }

  update(deltaTime: number): void {
    if (!this.active) return;

    // Update position
    this.position.add(this.velocity.clone().multiplyScalar(deltaTime));
    this.mesh.position.copy(this.position);

    // Update lifetime
    this.lifetime -= deltaTime;
    if (this.lifetime <= 0) {
      this.destroy();
    }

    // Check if bullet hit the ground
    if (this.position.y < 0.1) {
      this.destroy();
    }
  }

  getPosition(): THREE.Vector3 {
    return this.position.clone();
  }

  getShooter(): any {
    return this.shooter;
  }

  isActive(): boolean {
    return this.active;
  }

  destroy(): void {
    if (!this.active) return;
    this.active = false;
    this.engine.scene.remove(this.mesh);
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }

  dispose(): void {
    this.destroy();
  }
}
