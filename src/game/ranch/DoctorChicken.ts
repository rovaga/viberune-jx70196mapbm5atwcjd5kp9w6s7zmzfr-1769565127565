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
}

export class DoctorChicken extends Chicken {
  private coat: THREE.Mesh;
  private stethoscope: THREE.Mesh;
  private medicalHat: THREE.Mesh;
  private skyHeight: number = 5.0;

  constructor(engine: Engine, config: DoctorChickenConfig) {
    super(engine, config);
    
    // Position DoctorChicken in the sky (flying)
    this.position.y = this.skyHeight; // Position in the sky
    this.mesh.position.y = this.skyHeight + 0.225; // Adjust mesh position (base y offset + sky height)
    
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

    console.log('[DoctorChicken] Created at', config.position, 'flying in the sky');
  }

  update(deltaTime: number): void {
    // Override update to keep DoctorChicken in the sky
    // Access protected properties from parent class (protected members accessible in subclass)
    const wanderTimer = (this as any).wanderTimer as number;
    const wanderDirection = (this as any).wanderDirection as number;
    
    // Wander behavior (faster, more erratic than cows)
    let currentWanderTimer = wanderTimer + deltaTime;
    let currentWanderDirection = wanderDirection;
    
    if (currentWanderTimer > 1 + Math.random() * 2) {
      currentWanderDirection = Math.random() * Math.PI * 2;
      currentWanderTimer = 0;
    }
    
    (this as any).wanderTimer = currentWanderTimer;
    (this as any).wanderDirection = currentWanderDirection;

    // Move in wander direction
    const speed = 0.015;
    this.position.x += Math.sin(currentWanderDirection) * speed;
    this.position.z += Math.cos(currentWanderDirection) * speed;

    // Keep within bounds
    const maxDistance = 80;
    const distanceFromOrigin = Math.sqrt(this.position.x ** 2 + this.position.z ** 2);
    if (distanceFromOrigin > maxDistance) {
      (this as any).wanderDirection = Math.atan2(-this.position.x, -this.position.z);
    }

    // Update mesh position - keep in the sky with floating animation
    const floatAmount = Math.sin(Date.now() * 0.002) * 0.3;
    this.mesh.position.set(
      this.position.x,
      this.skyHeight + 0.225 + floatAmount, // Sky height + base offset + floating
      this.position.z
    );
    this.mesh.rotation.y = (this as any).wanderDirection;

    // Animate legs (pecking/walking motion)
    const walkSpeed = 0.2;
    for (let i = 0; i < this.legs.length; i++) {
      const legOffset = Math.sin(Date.now() * walkSpeed + i * Math.PI) * 0.1;
      this.legs[i].rotation.x = legOffset;
    }

    // Bobbing motion (chickens bob as they walk)
    this.body.position.y = 0.15 + Math.sin(Date.now() * 0.005) * 0.02;
    this.head.position.y = 0.25 + Math.sin(Date.now() * 0.005) * 0.02;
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
