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
      const direction = new THREE.Vector3()
        .subVectors(playerPosition, this.position)
        .normalize();

      // Shoot from weapon position (slightly in front of chicken)
      const shootPosition = this.position.clone();
      shootPosition.y += 0.3; // Height of weapon
      shootPosition.add(direction.clone().multiplyScalar(0.3)); // Slightly in front

      // Create and return egg
      const egg = new Egg(this.engine, {
        position: shootPosition,
        direction: direction,
        speed: 0.15,
      });

      console.log('[MilitaryChicken] Shot egg at player');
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
