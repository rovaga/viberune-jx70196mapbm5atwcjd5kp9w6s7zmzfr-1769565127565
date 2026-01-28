/**
 * AI-EDITABLE: Bald Chicken Component
 *
 * Un pollito pelón que le tira plumas al pollo gigante, haciéndolo ver feo.
 */

import * as THREE from 'three';
import type { Engine } from '../../engine/Engine';
import { Chicken } from './Chicken';
import { Feather } from './Feather';

interface BaldChickenConfig {
  position: THREE.Vector3;
  getPlayerPosition?: () => THREE.Vector3 | null;
  getFeathers?: () => Feather[]; // Callback to get feathers array from game
}

export class BaldChicken extends Chicken {
  private shootTimer: number = 0;
  private readonly shootInterval: number = 2.0; // Shoot every 2 seconds
  private getFeathers: () => Feather[]; // Callback to get feathers array from game

  constructor(engine: Engine, config: BaldChickenConfig) {
    super(engine, config);
    
    // Make chicken look bald (no feathers, smooth head)
    const bodyMat = this.body.material as THREE.MeshStandardMaterial;
    bodyMat.color.setHex(0xffd700); // Yellow/bald skin color
    bodyMat.roughness = 0.3; // Smooth, shiny bald look
    
    // Make head look bald (same color as body, no feathers)
    const headMat = this.head.material as THREE.MeshStandardMaterial;
    headMat.color.setHex(0xffd700); // Yellow/bald
    headMat.roughness = 0.3;
    
    // Remove or minimize comb (bald chickens have smaller combs)
    const combMat = this.comb.material as THREE.MeshStandardMaterial;
    combMat.color.setHex(0xff6b6b); // Lighter red
    // Make comb smaller
    this.comb.scale.set(0.7, 0.7, 0.7);
    
    // Make legs look smooth (bald)
    this.legs.forEach(leg => {
      const legMat = leg.material as THREE.MeshStandardMaterial;
      legMat.color.setHex(0xffd700); // Yellow/bald
      legMat.roughness = 0.3;
    });
    
    // Store callback to add feathers to game
    if (!config.getFeathers) {
      console.warn('[BaldChicken] getFeathers callback not provided, feathers will not be added to game');
    }
    this.getFeathers = config.getFeathers || (() => []);
    
    // Randomize initial shoot timer
    this.shootTimer = Math.random() * this.shootInterval;
    
    console.log('[BaldChicken] Created at', config.position);
  }

  update(deltaTime: number): void {
    super.update(deltaTime);
    
    // Update shoot timer
    this.shootTimer += deltaTime;
    
    // Try to shoot feathers at player
    if (this.shootTimer >= this.shootInterval && this.getPlayerPosition) {
      const playerPos = this.getPlayerPosition();
      if (playerPos) {
        // Calculate distance to player
        const dx = this.position.x - playerPos.x;
        const dz = this.position.z - playerPos.z;
        const distanceToPlayer = Math.sqrt(dx * dx + dz * dz);
        
        // Only shoot if player is within range (15 units)
        if (distanceToPlayer < 15) {
          this.shootFeather(playerPos);
          this.shootTimer = 0;
        }
      }
    }
  }

  private shootFeather(targetPosition: THREE.Vector3): void {
    // Create feather starting from chicken position (slightly above)
    const meshPos = this.mesh.position;
    const startPosition = new THREE.Vector3(
      meshPos.x,
      meshPos.y + 0.3, // Slightly above chicken
      meshPos.z
    );
    
    // Create new feather
    const feather = new Feather(this.engine, startPosition, targetPosition);
    
    // Add to feathers array (via callback)
    if (this.getFeathers) {
      const feathers = this.getFeathers();
      if (feathers) {
        feathers.push(feather);
        console.log('[BaldChicken] Shot feather at player');
      }
    }
  }

  dispose(): void {
    super.dispose();
    console.log('[BaldChicken] Disposed');
  }
}
