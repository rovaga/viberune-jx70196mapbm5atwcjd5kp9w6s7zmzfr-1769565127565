/**
 * AI-EDITABLE: Chicken Component
 *
 * Clase base para los pollitos (militares, doctores, nucleares, zombies).
 * Esta clase base no se instancia directamente - solo se usan las clases especializadas.
 */

import * as THREE from 'three';
import type { Engine } from '../../engine/Engine';

interface ChickenConfig {
  position: THREE.Vector3;
  getPlayerPosition?: () => THREE.Vector3 | null; // Optional callback to get player position
}

export class Chicken {
  protected engine: Engine;
  protected mesh: THREE.Group;
  protected body: THREE.Mesh;
  protected head: THREE.Mesh;
  protected beak: THREE.Mesh;
  protected comb: THREE.Mesh;
  protected legs: THREE.Mesh[] = [];
  protected position: THREE.Vector3;
  protected wanderDirection: number = 0;
  protected wanderTimer: number = 0;
  protected getPlayerPosition?: () => THREE.Vector3 | null; // Callback to get player position
  protected readonly escapeDistance: number = 8; // Distance at which chickens start escaping
  protected readonly panicDistance: number = 4; // Distance at which chickens panic and run faster

  constructor(engine: Engine, config: ChickenConfig) {
    this.engine = engine;
    this.position = config.position.clone();
    this.wanderDirection = Math.random() * Math.PI * 2;
    this.getPlayerPosition = config.getPlayerPosition;

    // Create chicken group
    this.mesh = new THREE.Group();
    // Make chicks 3 times larger - adjust Y position accordingly (0.075 * 3 = 0.225)
    this.mesh.position.set(this.position.x, 0.225, this.position.z); // Position so feet touch ground
    this.mesh.scale.set(3, 3, 3);
    engine.scene.add(this.mesh);

    // Create body (small, round)
    const bodyGeometry = new THREE.SphereGeometry(0.15, 8, 8);
    const bodyMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff, // White chicken
      roughness: 0.8,
    });
    this.body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    this.body.position.y = 0.15;
    this.body.castShadow = true;
    this.body.receiveShadow = true;
    this.mesh.add(this.body);

    // Create head
    const headGeometry = new THREE.SphereGeometry(0.08, 8, 8);
    const headMaterial = new THREE.MeshStandardMaterial({
      color: 0xffd700, // Golden/yellow
      roughness: 0.8,
    });
    this.head = new THREE.Mesh(headGeometry, headMaterial);
    this.head.position.set(0, 0.25, 0.12);
    this.head.castShadow = true;
    this.mesh.add(this.head);

    // Create beak
    const beakGeometry = new THREE.ConeGeometry(0.02, 0.05, 4);
    const beakMaterial = new THREE.MeshStandardMaterial({
      color: 0xff8c00, // Orange
      roughness: 0.8,
    });
    this.beak = new THREE.Mesh(beakGeometry, beakMaterial);
    this.beak.position.set(0, 0.25, 0.18);
    this.beak.rotation.x = Math.PI / 2;
    this.beak.castShadow = true;
    this.mesh.add(this.beak);

    // Create comb (red crest on head)
    const combGeometry = new THREE.ConeGeometry(0.03, 0.08, 4);
    const combMaterial = new THREE.MeshStandardMaterial({
      color: 0xff0000, // Red
      roughness: 0.8,
    });
    this.comb = new THREE.Mesh(combGeometry, combMaterial);
    this.comb.position.set(0, 0.32, 0.1);
    this.comb.rotation.x = -Math.PI / 4;
    this.comb.castShadow = true;
    this.mesh.add(this.comb);

    // Create legs (2 legs)
    const legGeometry = new THREE.CylinderGeometry(0.02, 0.02, 0.15, 6);
    const legMaterial = new THREE.MeshStandardMaterial({
      color: 0xff8c00, // Orange legs
      roughness: 0.8,
    });

    const legPositions = [
      { x: -0.05, z: 0 },
      { x: 0.05, z: 0 },
    ];

    for (const pos of legPositions) {
      const leg = new THREE.Mesh(legGeometry, legMaterial);
      leg.position.set(pos.x, 0.075, pos.z);
      leg.castShadow = true;
      this.mesh.add(leg);
      this.legs.push(leg);
    }

    console.log(`[Chicken] Created at`, config.position);
  }

  update(deltaTime: number): void {
    // Check if player is nearby and escape if so
    let isEscaping = false;
    let escapeDirection = 0;
    let moveSpeed = 0.015; // Base wander speed
    
    if (this.getPlayerPosition) {
      const playerPos = this.getPlayerPosition();
      if (playerPos) {
        // Calculate distance to player (horizontal only)
        const dx = this.position.x - playerPos.x;
        const dz = this.position.z - playerPos.z;
        const distanceToPlayer = Math.sqrt(dx * dx + dz * dz);
        
        // If player is within escape distance, run away!
        if (distanceToPlayer < this.escapeDistance) {
          isEscaping = true;
          
          // Calculate direction away from player
          escapeDirection = Math.atan2(dx, dz);
          
          // Panic speed when player is very close
          if (distanceToPlayer < this.panicDistance) {
            moveSpeed = 0.04; // Fast panic speed
          } else {
            // Escape speed increases as player gets closer
            const panicFactor = 1 - (distanceToPlayer / this.escapeDistance);
            moveSpeed = 0.015 + (panicFactor * 0.025); // Escalate from wander to escape speed
          }
          
          // Update direction immediately when escaping
          this.wanderDirection = escapeDirection;
        }
      }
    }
    
    // Wander behavior (only when not escaping)
    if (!isEscaping) {
      this.wanderTimer += deltaTime;
      
      if (this.wanderTimer > 1 + Math.random() * 2) {
        // Change direction randomly (chickens are more erratic)
        this.wanderDirection = Math.random() * Math.PI * 2;
        this.wanderTimer = 0;
      }
    } else {
      // When escaping, occasionally add some randomness to make it look more natural
      this.wanderTimer += deltaTime;
      if (this.wanderTimer > 0.3) {
        // Add slight random variation to escape direction
        const variation = (Math.random() - 0.5) * 0.3; // ±15 degrees variation
        this.wanderDirection = escapeDirection + variation;
        this.wanderTimer = 0;
      }
    }

    // Move in current direction
    this.position.x += Math.sin(this.wanderDirection) * moveSpeed;
    this.position.z += Math.cos(this.wanderDirection) * moveSpeed;

    // Keep within bounds
    const maxDistance = 80;
    const distanceFromOrigin = Math.sqrt(this.position.x ** 2 + this.position.z ** 2);
    if (distanceFromOrigin > maxDistance) {
      // Turn back towards center
      this.wanderDirection = Math.atan2(-this.position.x, -this.position.z);
    }

    // Update mesh position (keep y at 0.225 so feet touch ground - adjusted for 3x scale)
    this.mesh.position.set(this.position.x, 0.225, this.position.z);
    this.mesh.rotation.y = this.wanderDirection;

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
    this.engine.scene.remove(this.mesh);
    this.body.geometry.dispose();
    (this.body.material as THREE.Material).dispose();
    this.head.geometry.dispose();
    (this.head.material as THREE.Material).dispose();
    this.beak.geometry.dispose();
    (this.beak.material as THREE.Material).dispose();
    this.comb.geometry.dispose();
    (this.comb.material as THREE.Material).dispose();
    
    for (const leg of this.legs) {
      leg.geometry.dispose();
      (leg.material as THREE.Material).dispose();
    }
    
    console.log('[Chicken] Disposed');
  }

  getMesh(): THREE.Group {
    return this.mesh;
  }
}
