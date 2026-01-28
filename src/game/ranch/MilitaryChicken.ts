/**
 * AI-EDITABLE: Military Chicken Component
 *
 * Un pollito militar con equipo militar: casco, uniforme y arma.
 */

import * as THREE from 'three';
import type { Engine } from '../../engine/Engine';
import { Chicken } from './Chicken';
import { Egg } from './Egg';

interface MilitaryChickenConfig {
  position: THREE.Vector3;
  getPlayerPosition?: () => THREE.Vector3 | null;
}

export class MilitaryChicken extends Chicken {
  private helmet: THREE.Mesh;
  private uniform: THREE.Mesh;
  private weapon: THREE.Mesh;
  private shootTimer: number = 0;
  private readonly shootInterval: number = 2.0; // Shoot every 2 seconds

  constructor(engine: Engine, config: MilitaryChickenConfig) {
    super(engine, config);
    
    // Change body color to match military theme (darker)
    (this.body.material as THREE.MeshStandardMaterial).color.setHex(0xd3d3d3); // Light gray
    
    // Hide or modify comb (helmet will cover it)
    this.comb.visible = false;
    
    // Add military helmet
    const helmetGeometry = new THREE.SphereGeometry(0.1, 8, 8);
    const helmetMaterial = new THREE.MeshStandardMaterial({
      color: 0x2d5016, // Dark green/olive
      roughness: 0.3,
      metalness: 0.7,
    });
    this.helmet = new THREE.Mesh(helmetGeometry, helmetMaterial);
    this.helmet.position.set(0, 0.35, 0.1);
    this.helmet.scale.set(1.2, 0.8, 1.1);
    this.helmet.castShadow = true;
    this.mesh.add(this.helmet);

    // Add uniform (vest/body armor)
    const uniformGeometry = new THREE.BoxGeometry(0.2, 0.25, 0.2);
    const uniformMaterial = new THREE.MeshStandardMaterial({
      color: 0x2d5016, // Dark green/olive
      roughness: 0.4,
      metalness: 0.3,
    });
    this.uniform = new THREE.Mesh(uniformGeometry, uniformMaterial);
    this.uniform.position.set(0, 0.2, 0);
    this.uniform.castShadow = true;
    this.mesh.add(this.uniform);

    // Add weapon (rifle)
    const weaponGeometry = new THREE.BoxGeometry(0.15, 0.02, 0.02);
    const weaponMaterial = new THREE.MeshStandardMaterial({
      color: 0x333333, // Dark gray/black
      roughness: 0.2,
      metalness: 0.8,
    });
    this.weapon = new THREE.Mesh(weaponGeometry, weaponMaterial);
    this.weapon.position.set(0, 0.15, 0.2);
    this.weapon.rotation.z = Math.PI / 6;
    this.weapon.castShadow = true;
    this.mesh.add(this.weapon);

    console.log('[MilitaryChicken] Created at', config.position);
  }

  /**
   * Try to shoot an egg at the player
   * Returns an Egg if it's time to shoot, null otherwise
   */
  tryShoot(playerPosition: THREE.Vector3, deltaTime: number): Egg | null {
    this.shootTimer += deltaTime;

    if (this.shootTimer >= this.shootInterval) {
      this.shootTimer = 0;

      // Calculate direction to player
      const toPlayer = new THREE.Vector3()
        .subVectors(playerPosition, this.position);
      
      const horizontalDistance = Math.sqrt(toPlayer.x * toPlayer.x + toPlayer.z * toPlayer.z);
      const verticalDistance = toPlayer.y;
      
      // Calculate horizontal direction (normalized)
      const horizontalDirection = new THREE.Vector3(
        toPlayer.x / horizontalDistance || 0,
        0,
        toPlayer.z / horizontalDistance || 0
      );
      
      // Calculate trajectory with proper arc
      // Use a speed that ensures eggs can reach the target
      const speed = 0.5; // Increased speed so eggs can reach the target
      const gravity = 0.02; // Match Egg gravity
      
      // Calculate optimal launch angle for parabolic trajectory
      // We want the egg to reach the target height at the target distance
      // Using simplified physics: y = v0y*t - 0.5*g*t^2, x = v0x*t
      // For a good arc, we'll use a launch angle that accounts for distance
      const distanceFactor = Math.min(horizontalDistance / 10, 1.5); // Scale angle based on distance
      const launchAngle = Math.PI / 4 + (distanceFactor - 1) * 0.2; // Between 45 and ~65 degrees
      
      // Create direction vector with proper arc
      const direction = new THREE.Vector3();
      direction.x = horizontalDirection.x * Math.cos(launchAngle);
      direction.z = horizontalDirection.z * Math.cos(launchAngle);
      direction.y = Math.sin(launchAngle);
      
      // Normalize to ensure consistent speed
      direction.normalize();

      // Shoot from weapon position (slightly in front of chicken)
      const shootPosition = this.position.clone();
      shootPosition.y += 0.3; // Height of weapon
      shootPosition.add(direction.clone().multiplyScalar(0.3)); // Slightly in front

      // Create and return egg with improved trajectory
      const egg = new Egg(this.engine, {
        position: shootPosition,
        direction: direction,
        speed: speed,
      });

      console.log('[MilitaryChicken] Shot egg at player', { distance: horizontalDistance.toFixed(2) });
      return egg;
    }

    return null;
  }

  dispose(): void {
    this.helmet.geometry.dispose();
    (this.helmet.material as THREE.Material).dispose();
    this.uniform.geometry.dispose();
    (this.uniform.material as THREE.Material).dispose();
    this.weapon.geometry.dispose();
    (this.weapon.material as THREE.Material).dispose();
    
    super.dispose();
    console.log('[MilitaryChicken] Disposed');
  }
}
