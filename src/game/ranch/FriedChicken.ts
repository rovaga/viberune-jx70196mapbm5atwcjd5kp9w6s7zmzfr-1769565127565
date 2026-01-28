/**
 * AI-EDITABLE: Fried Chicken Component
 *
 * Un pollito frito que hace al pollo gigante 10% más grande cuando es capturado.
 */

import * as THREE from 'three';
import type { Engine } from '../../engine/Engine';
import { Chicken } from './Chicken';

interface FriedChickenConfig {
  position: THREE.Vector3;
  getPlayerPosition?: () => THREE.Vector3 | null;
}

export class FriedChicken extends Chicken {
  private crispyBits: THREE.Mesh[] = [];

  constructor(engine: Engine, config: FriedChickenConfig) {
    super(engine, config);
    
    // Change body to golden brown fried color
    const bodyMat = this.body.material as THREE.MeshStandardMaterial;
    bodyMat.color.setHex(0xd4a574); // Golden brown fried color
    bodyMat.roughness = 0.9; // Slightly glossy fried look
    
    // Change head to darker fried color
    const headMat = this.head.material as THREE.MeshStandardMaterial;
    headMat.color.setHex(0xb8860b); // Dark golden
    headMat.roughness = 0.9;
    
    // Make comb look crispy (darker, smaller)
    const combMat = this.comb.material as THREE.MeshStandardMaterial;
    combMat.color.setHex(0x8b4513); // Saddle brown (crispy)
    
    // Add crispy bits (small pieces of fried batter)
    for (let i = 0; i < 5; i++) {
      const crispyGeometry = new THREE.BoxGeometry(
        0.02 + Math.random() * 0.02,
        0.02 + Math.random() * 0.02,
        0.02 + Math.random() * 0.02
      );
      const crispyMaterial = new THREE.MeshStandardMaterial({
        color: 0xdaa520, // Golden crispy color
        roughness: 0.8,
      });
      const crispyBit = new THREE.Mesh(crispyGeometry, crispyMaterial);
      crispyBit.position.set(
        (Math.random() - 0.5) * 0.2,
        0.1 + Math.random() * 0.15,
        0.05 + Math.random() * 0.1
      );
      crispyBit.rotation.set(
        Math.random() * Math.PI,
        Math.random() * Math.PI,
        Math.random() * Math.PI
      );
      this.mesh.add(crispyBit);
      this.crispyBits.push(crispyBit);
    }
    
    // Make legs look fried (darker orange/brown)
    this.legs.forEach(leg => {
      const legMat = leg.material as THREE.MeshStandardMaterial;
      legMat.color.setHex(0xcd853f); // Peru brown (fried)
      legMat.roughness = 0.9;
    });
    
    console.log('[FriedChicken] Created at', config.position);
  }

  update(deltaTime: number): void {
    super.update(deltaTime);
    
    // Animate crispy bits (slight shimmer effect)
    const time = Date.now() * 0.001;
    this.crispyBits.forEach((bit, index) => {
      const shimmer = Math.sin(time * 3 + index) * 0.02;
      bit.rotation.x += shimmer * 0.01;
      bit.rotation.y += shimmer * 0.01;
    });
  }

  dispose(): void {
    for (const crispyBit of this.crispyBits) {
      crispyBit.geometry.dispose();
      (crispyBit.material as THREE.Material).dispose();
    }
    
    super.dispose();
    console.log('[FriedChicken] Disposed');
  }
}
