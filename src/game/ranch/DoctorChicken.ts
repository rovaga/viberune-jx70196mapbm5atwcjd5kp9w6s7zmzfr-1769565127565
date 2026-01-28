/**
 * AI-EDITABLE: Doctor Chicken Component
 *
 * Un pollito doctor con equipo médico: bata blanca, estetoscopio y gorro médico.
 */

import * as THREE from 'three';
import type { Engine } from '../../engine/Engine';
import { Chicken } from './Chicken';

interface DoctorChickenConfig {
  position: THREE.Vector3;
  getPlayerPosition?: () => THREE.Vector3 | null;
}

export class DoctorChicken extends Chicken {
  private coat: THREE.Mesh;
  private stethoscope: THREE.Mesh;
  private medicalHat: THREE.Mesh;

  constructor(engine: Engine, config: DoctorChickenConfig) {
    super(engine, config);
    
    // Change body color to white (clean doctor look)
    (this.body.material as THREE.MeshStandardMaterial).color.setHex(0xffffff);
    
    // Add white medical coat
    const coatGeometry = new THREE.BoxGeometry(0.22, 0.3, 0.22);
    const coatMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff, // White
      roughness: 0.6,
      metalness: 0.1,
    });
    this.coat = new THREE.Mesh(coatGeometry, coatMaterial);
    this.coat.position.set(0, 0.22, 0);
    this.coat.castShadow = true;
    this.mesh.add(this.coat);

    // Add medical hat (surgical cap)
    const hatGeometry = new THREE.CylinderGeometry(0.09, 0.1, 0.08, 8);
    const hatMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff, // White
      roughness: 0.5,
    });
    this.medicalHat = new THREE.Mesh(hatGeometry, hatMaterial);
    this.medicalHat.position.set(0, 0.36, 0.05);
    this.medicalHat.rotation.x = Math.PI / 2;
    this.medicalHat.castShadow = true;
    this.mesh.add(this.medicalHat);

    // Add stethoscope (around neck)
    const stethoscopeGeometry = new THREE.TorusGeometry(0.12, 0.01, 4, 16);
    const stethoscopeMaterial = new THREE.MeshStandardMaterial({
      color: 0x333333, // Dark gray/black
      roughness: 0.3,
      metalness: 0.9,
    });
    this.stethoscope = new THREE.Mesh(stethoscopeGeometry, stethoscopeMaterial);
    this.stethoscope.position.set(0, 0.28, 0.15);
    this.stethoscope.rotation.x = Math.PI / 2;
    this.stethoscope.castShadow = true;
    this.mesh.add(this.stethoscope);

    // Add red cross on coat
    const crossGeometry = new THREE.BoxGeometry(0.05, 0.08, 0.01);
    const crossMaterial = new THREE.MeshStandardMaterial({
      color: 0xff0000, // Red
      roughness: 0.5,
    });
    const crossVertical = new THREE.Mesh(crossGeometry, crossMaterial);
    crossVertical.position.set(0, 0.22, 0.11);
    this.mesh.add(crossVertical);

    const crossHorizontal = new THREE.Mesh(crossGeometry, crossMaterial);
    crossHorizontal.position.set(0, 0.22, 0.11);
    crossHorizontal.rotation.z = Math.PI / 2;
    crossHorizontal.scale.set(1, 0.6, 1);
    this.mesh.add(crossHorizontal);

    console.log('[DoctorChicken] Created at', config.position);
  }

  dispose(): void {
    this.coat.geometry.dispose();
    (this.coat.material as THREE.Material).dispose();
    this.stethoscope.geometry.dispose();
    (this.stethoscope.material as THREE.Material).dispose();
    this.medicalHat.geometry.dispose();
    (this.medicalHat.material as THREE.Material).dispose();
    
    super.dispose();
    console.log('[DoctorChicken] Disposed');
  }
}
