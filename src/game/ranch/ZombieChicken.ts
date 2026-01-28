/**
 * AI-EDITABLE: Zombie Chicken Component
 *
 * Un pollito zombie con apariencia descompuesta y color verdoso.
 */

import * as THREE from 'three';
import type { Engine } from '../../engine/Engine';
import { Chicken } from './Chicken';

interface ZombieChickenConfig {
  position: THREE.Vector3;
  getPlayerPosition?: () => THREE.Vector3 | null;
}

export class ZombieChicken extends Chicken {
  private wounds: THREE.Mesh[] = [];
  private tatteredFeathers: THREE.Mesh[] = [];

  constructor(engine: Engine, config: ZombieChickenConfig) {
    super(engine, config);
    
    // Change body to decayed greenish-gray
    const bodyMat = this.body.material as THREE.MeshStandardMaterial;
    bodyMat.color.setHex(0x5a5a3a); // Greenish-gray
    bodyMat.roughness = 1.0; // Very rough, decayed look
    
    // Change head to decayed
    const headMat = this.head.material as THREE.MeshStandardMaterial;
    headMat.color.setHex(0x6b6b4a); // Slightly different decayed color
    headMat.roughness = 1.0;
    
    // Make comb look decayed (darker, less vibrant)
    const combMat = this.comb.material as THREE.MeshStandardMaterial;
    combMat.color.setHex(0x8b0000); // Dark red, decayed
    
    // Add wounds/scars on body
    for (let i = 0; i < 3; i++) {
      const woundGeometry = new THREE.SphereGeometry(0.02 + Math.random() * 0.02, 4, 4);
      const woundMaterial = new THREE.MeshStandardMaterial({
        color: 0x4a0000, // Dark red/brown
        roughness: 1.0,
      });
      const wound = new THREE.Mesh(woundGeometry, woundMaterial);
      wound.position.set(
        (Math.random() - 0.5) * 0.15,
        0.15 + Math.random() * 0.1,
        0.1 + Math.random() * 0.1
      );
      this.mesh.add(wound);
      this.wounds.push(wound);
    }
    
    // Add tattered feathers (missing/broken feathers)
    for (let i = 0; i < 4; i++) {
      const featherGeometry = new THREE.BoxGeometry(0.03, 0.08, 0.01);
      const featherMaterial = new THREE.MeshStandardMaterial({
        color: 0x4a4a3a, // Dark decayed color
        roughness: 1.0,
        transparent: true,
        opacity: 0.6, // Semi-transparent, decayed
      });
      const feather = new THREE.Mesh(featherGeometry, featherMaterial);
      feather.position.set(
        (Math.random() - 0.5) * 0.2,
        0.1 + Math.random() * 0.15,
        -0.1 - Math.random() * 0.1
      );
      feather.rotation.set(
        Math.random() * Math.PI * 0.5,
        Math.random() * Math.PI * 0.5,
        Math.random() * Math.PI * 0.5
      );
      this.mesh.add(feather);
      this.tatteredFeathers.push(feather);
    }
    
    // Add one missing eye (zombie look)
    const eyeGeometry = new THREE.SphereGeometry(0.04, 4, 4);
    const eyeMaterial = new THREE.MeshStandardMaterial({
      color: 0x000000, // Black empty socket
      roughness: 1.0,
    });
    const missingEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
    missingEye.position.set(-0.08, 0.25, 0.15);
    this.mesh.add(missingEye);
    
    // Make legs look decayed (darker)
    this.legs.forEach(leg => {
      const legMat = leg.material as THREE.MeshStandardMaterial;
      legMat.color.setHex(0x654321); // Darker brown
      legMat.roughness = 1.0;
    });
    
    console.log('[ZombieChicken] Created at', config.position);
  }

  update(deltaTime: number): void {
    super.update(deltaTime);
    
    // Add slight wobbling motion (zombie-like unsteady movement)
    const wobble = Math.sin(Date.now() * 0.008) * 0.02;
    this.mesh.rotation.z = wobble;
    
    // Animate tattered feathers (slight movement)
    const time = Date.now() * 0.001;
    this.tatteredFeathers.forEach((feather, index) => {
      feather.rotation.z += Math.sin(time + index) * 0.01;
    });
  }

  dispose(): void {
    for (const wound of this.wounds) {
      wound.geometry.dispose();
      (wound.material as THREE.Material).dispose();
    }
    
    for (const feather of this.tatteredFeathers) {
      feather.geometry.dispose();
      (feather.material as THREE.Material).dispose();
    }
    
    super.dispose();
    console.log('[ZombieChicken] Disposed');
  }
}
