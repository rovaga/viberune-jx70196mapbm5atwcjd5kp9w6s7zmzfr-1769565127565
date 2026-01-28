/**
 * AI-EDITABLE: Feather Projectile Component
 *
 * Una pluma que el pollito pelón lanza al pollo gigante.
 */

import * as THREE from 'three';
import type { Engine } from '../../engine/Engine';

export class Feather {
  private engine: Engine;
  private mesh: THREE.Mesh;
  private position: THREE.Vector3;
  private velocity: THREE.Vector3;
  private lifetime: number = 0;
  private readonly maxLifetime: number = 5.0; // 5 seconds max lifetime
  private readonly gravity: number = -0.01;
  private rotationSpeed: THREE.Vector3;

  constructor(engine: Engine, startPosition: THREE.Vector3, targetPosition: THREE.Vector3) {
    this.engine = engine;
    this.position = startPosition.clone();
    
    // Calculate direction to target
    const direction = new THREE.Vector3()
      .subVectors(targetPosition, startPosition)
      .normalize();
    
    // Add some randomness to the trajectory
    const randomDirection = direction.clone();
    randomDirection.x += (Math.random() - 0.5) * 0.3;
    randomDirection.y += (Math.random() - 0.5) * 0.3;
    randomDirection.z += (Math.random() - 0.5) * 0.3;
    randomDirection.normalize();
    
    // Set initial velocity (feathers are lighter and slower than eggs)
    const speed = 0.15 + Math.random() * 0.05;
    this.velocity = randomDirection.multiplyScalar(speed);
    
    // Random rotation speed for tumbling effect
    this.rotationSpeed = new THREE.Vector3(
      (Math.random() - 0.5) * 0.1,
      (Math.random() - 0.5) * 0.1,
      (Math.random() - 0.5) * 0.1
    );
    
    // Create feather mesh (simple flat shape)
    const featherGeometry = new THREE.PlaneGeometry(0.08, 0.15, 1, 1);
    const featherMaterial = new THREE.MeshStandardMaterial({
      color: 0xd3d3d3, // Light gray/white feather color
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
      roughness: 0.7,
    });
    
    this.mesh = new THREE.Mesh(featherGeometry, featherMaterial);
    this.mesh.position.copy(this.position);
    this.mesh.castShadow = true;
    this.engine.scene.add(this.mesh);
    
    console.log('[Feather] Created at', startPosition);
  }

  update(deltaTime: number): void {
    this.lifetime += deltaTime;
    
    // Apply gravity (scale properly for frame rate, matching Egg class)
    this.velocity.y += this.gravity * deltaTime * 60;
    
    // Update position (scale velocity by deltaTime properly)
    const frameTime = deltaTime * 60; // Convert to frame-based time
    this.position.add(this.velocity.clone().multiplyScalar(frameTime));
    
    // Update mesh position
    this.mesh.position.copy(this.position);
    
    // Rotate feather (tumbling effect)
    this.mesh.rotation.x += this.rotationSpeed.x * deltaTime * 60;
    this.mesh.rotation.y += this.rotationSpeed.y * deltaTime * 60;
    this.mesh.rotation.z += this.rotationSpeed.z * deltaTime * 60;
    
    // Face direction of movement
    if (this.velocity.length() > 0.01) {
      const lookDirection = this.velocity.clone().normalize();
      this.mesh.lookAt(this.position.clone().add(lookDirection));
    }
    
    // Remove if expired or hit ground
    if (this.lifetime >= this.maxLifetime || this.position.y <= 0.1) {
      this.dispose();
    }
  }

  getPosition(): THREE.Vector3 {
    return this.position.clone();
  }

  getRadius(): number {
    return 0.05; // Small collision radius
  }

  isExpired(): boolean {
    return this.lifetime >= this.maxLifetime || this.position.y <= 0.1;
  }

  getMesh(): THREE.Mesh {
    return this.mesh;
  }

  dispose(): void {
    this.engine.scene.remove(this.mesh);
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    console.log('[Feather] Disposed');
  }
}
