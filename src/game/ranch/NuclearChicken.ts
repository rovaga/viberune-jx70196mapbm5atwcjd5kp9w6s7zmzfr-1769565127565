/**
 * AI-EDITABLE: Nuclear Chicken Component
 *
 * Un pollito nuclear con efectos nucleares/radiactivos: brillo verde, partículas de radiación.
 */

import * as THREE from 'three';
import type { Engine } from '../../engine/Engine';
import { Chicken } from './Chicken';

interface NuclearChickenConfig {
  position: THREE.Vector3;
  getPlayerPosition?: () => THREE.Vector3 | null;
}

export class NuclearChicken extends Chicken {
  private glowMaterial: THREE.MeshStandardMaterial;
  private radiationRing: THREE.Mesh;
  private particles: THREE.Mesh[] = [];

  constructor(engine: Engine, config: NuclearChickenConfig) {
    super(engine, config);
    
    // Change body to glowing green
    const bodyMat = this.body.material as THREE.MeshStandardMaterial;
    bodyMat.color.setHex(0x00ff00); // Bright green
    bodyMat.emissive.setHex(0x00ff00);
    bodyMat.emissiveIntensity = 0.5;
    
    // Change head to glowing green
    const headMat = this.head.material as THREE.MeshStandardMaterial;
    headMat.color.setHex(0x00ff00);
    headMat.emissive.setHex(0x00ff00);
    headMat.emissiveIntensity = 0.5;
    
    // Add radiation symbol on body
    const symbolGeometry = new THREE.RingGeometry(0.05, 0.08, 3);
    const symbolMaterial = new THREE.MeshStandardMaterial({
      color: 0xffff00, // Yellow
      emissive: 0xffff00,
      emissiveIntensity: 0.8,
      side: THREE.DoubleSide,
    });
    const radiationSymbol = new THREE.Mesh(symbolGeometry, symbolMaterial);
    radiationSymbol.position.set(0, 0.15, 0.16);
    radiationSymbol.rotation.x = Math.PI / 2;
    this.mesh.add(radiationSymbol);

    // Add glowing radiation ring around chicken
    const ringGeometry = new THREE.TorusGeometry(0.25, 0.02, 8, 16);
    const ringMaterial = new THREE.MeshStandardMaterial({
      color: 0x00ff00, // Green
      emissive: 0x00ff00,
      emissiveIntensity: 1.0,
      transparent: true,
      opacity: 0.7,
    });
    this.radiationRing = new THREE.Mesh(ringGeometry, ringMaterial);
    this.radiationRing.position.set(0, 0.1, 0);
    this.radiationRing.rotation.x = Math.PI / 2;
    this.mesh.add(this.radiationRing);

    // Add floating particles (radiation effect)
    for (let i = 0; i < 6; i++) {
      const particleGeometry = new THREE.SphereGeometry(0.01, 4, 4);
      const particleMaterial = new THREE.MeshStandardMaterial({
        color: 0x00ff00,
        emissive: 0x00ff00,
        emissiveIntensity: 1.0,
        transparent: true,
        opacity: 0.8,
      });
      const particle = new THREE.Mesh(particleGeometry, particleMaterial);
      const angle = (i / 6) * Math.PI * 2;
      const radius = 0.2 + Math.random() * 0.1;
      particle.position.set(
        Math.cos(angle) * radius,
        0.2 + Math.random() * 0.1,
        Math.sin(angle) * radius
      );
      this.mesh.add(particle);
      this.particles.push(particle);
    }

    this.glowMaterial = bodyMat;
    console.log('[NuclearChicken] Created at', config.position);
  }

  update(deltaTime: number): void {
    super.update(deltaTime);
    
    // Animate radiation ring (pulsing)
    const pulse = Math.sin(Date.now() * 0.003) * 0.1 + 0.25;
    this.radiationRing.scale.set(pulse / 0.25, pulse / 0.25, pulse / 0.25);
    
    // Animate particles (floating and rotating)
    const time = Date.now() * 0.001;
    this.particles.forEach((particle, index) => {
      const angle = (index / this.particles.length) * Math.PI * 2 + time;
      const radius = 0.2 + Math.sin(time * 2 + index) * 0.05;
      particle.position.set(
        Math.cos(angle) * radius,
        0.2 + Math.sin(time * 3 + index) * 0.1,
        Math.sin(angle) * radius
      );
      particle.rotation.y += deltaTime * 2;
    });
    
    // Pulsing glow effect
    const glowIntensity = 0.5 + Math.sin(Date.now() * 0.005) * 0.2;
    this.glowMaterial.emissiveIntensity = glowIntensity;
  }

  dispose(): void {
    this.radiationRing.geometry.dispose();
    (this.radiationRing.material as THREE.Material).dispose();
    
    for (const particle of this.particles) {
      particle.geometry.dispose();
      (particle.material as THREE.Material).dispose();
    }
    
    super.dispose();
    console.log('[NuclearChicken] Disposed');
  }
}
