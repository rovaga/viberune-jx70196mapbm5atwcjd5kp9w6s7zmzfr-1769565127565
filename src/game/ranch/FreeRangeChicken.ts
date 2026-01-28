/**
 * AI-EDITABLE: Free Range Chicken Component
 *
 * Un pollito "free range" que hace más rápido al pollo cuando es capturado.
 */

import * as THREE from 'three';
import type { Engine } from '../../engine/Engine';
import { Chicken } from './Chicken';

interface FreeRangeChickenConfig {
  position: THREE.Vector3;
  getPlayerPosition?: () => THREE.Vector3 | null;
}

export class FreeRangeChicken extends Chicken {
  private wings: THREE.Mesh[] = [];

  constructor(engine: Engine, config: FreeRangeChickenConfig) {
    super(engine, config);
    
    // Change body color to a more natural, free-range look (slightly darker, more golden)
    (this.body.material as THREE.MeshStandardMaterial).color.setHex(0xfff8dc); // Cream/beige
    
    // Make comb slightly larger and more vibrant (free range chickens are healthier)
    const combMat = this.comb.material as THREE.MeshStandardMaterial;
    combMat.color.setHex(0xff3333); // Bright red
    
    // Add small wings (free range chickens have more developed wings)
    const wingMaterial = new THREE.MeshStandardMaterial({
      color: 0xfff8dc, // Same as body
      roughness: 0.8,
    });
    
    // Left wing
    const leftWingGeometry = new THREE.BoxGeometry(0.06, 0.12, 0.02);
    const leftWing = new THREE.Mesh(leftWingGeometry, wingMaterial);
    leftWing.position.set(-0.08, 0.18, 0.05);
    leftWing.rotation.z = Math.PI / 6;
    leftWing.castShadow = true;
    this.mesh.add(leftWing);
    this.wings.push(leftWing);
    
    // Right wing
    const rightWingGeometry = new THREE.BoxGeometry(0.06, 0.12, 0.02);
    const rightWing = new THREE.Mesh(rightWingGeometry, wingMaterial);
    rightWing.position.set(0.08, 0.18, 0.05);
    rightWing.rotation.z = -Math.PI / 6;
    rightWing.castShadow = true;
    this.mesh.add(rightWing);
    this.wings.push(rightWing);
    
    console.log('[FreeRangeChicken] Created at', config.position);
  }

  update(deltaTime: number): void {
    super.update(deltaTime);
    
    // Animate wings (free range chickens flap their wings more)
    const time = Date.now() * 0.001;
    const wingFlap = Math.sin(time * 8) * 0.15; // More active wing flapping
    this.wings[0].rotation.z = Math.PI / 6 + wingFlap;
    this.wings[1].rotation.z = -Math.PI / 6 - wingFlap;
    
    // Slight bobbing motion (more energetic)
    const bob = Math.sin(time * 6) * 0.03;
    this.body.position.y = 0.15 + bob;
    this.head.position.y = 0.25 + bob;
  }

  dispose(): void {
    for (const wing of this.wings) {
      wing.geometry.dispose();
      (wing.material as THREE.Material).dispose();
    }
    
    super.dispose();
    console.log('[FreeRangeChicken] Disposed');
  }
}
