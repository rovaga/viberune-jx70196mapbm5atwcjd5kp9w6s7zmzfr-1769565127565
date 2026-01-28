/**
 * AI-EDITABLE: Splattered Egg Visual Effect
 *
 * Visual effect for eggs that hit the chicken - creates a splattered/scrambled egg appearance.
 */

import * as THREE from 'three';
import type { Engine } from '../../engine/Engine';

export class SplatteredEgg {
  private engine: Engine;
  private group: THREE.Group;
  private pieces: THREE.Mesh[] = [];
  private age: number = 0;
  private readonly maxAge: number = 3; // Disappear after 3 seconds
  private readonly fadeStartAge: number = 2; // Start fading after 2 seconds

  constructor(engine: Engine, position: THREE.Vector3) {
    this.engine = engine;
    
    // Create group to hold all splattered pieces
    this.group = new THREE.Group();
    this.group.position.copy(position);
    this.engine.scene.add(this.group);

    // Create multiple pieces to simulate scrambled/splattered egg
    const eggColor = 0xf5f5dc; // Cream/beige color
    const yolkColor = 0xffd700; // Golden yellow for yolk

    // Create 6-8 random pieces scattered around the collision point
    const numPieces = 6 + Math.floor(Math.random() * 3); // 6-8 pieces
    
    for (let i = 0; i < numPieces; i++) {
      // Random position within a small radius
      const angle = Math.random() * Math.PI * 2;
      const radius = Math.random() * 0.3; // Spread pieces within 0.3 units
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const y = Math.random() * 0.1; // Slight height variation

      // Random size for each piece
      const size = 0.03 + Math.random() * 0.05; // 0.03 to 0.08
      
      // Create flattened piece (more like scrambled egg)
      const pieceGeometry = new THREE.SphereGeometry(size, 6, 4);
      pieceGeometry.scale(1, 0.3, 1); // Flatten it
      
      // Random rotation for natural look
      const rotationX = Math.random() * Math.PI;
      const rotationY = Math.random() * Math.PI;
      const rotationZ = Math.random() * Math.PI;

      // Mix of white (egg white) and yellow (yolk) pieces
      const isYolk = Math.random() > 0.6; // 40% chance of being yolk
      const pieceMaterial = new THREE.MeshStandardMaterial({
        color: isYolk ? yolkColor : eggColor,
        roughness: 0.7,
        metalness: 0.1,
      });

      const piece = new THREE.Mesh(pieceGeometry, pieceMaterial);
      piece.position.set(x, y, z);
      piece.rotation.set(rotationX, rotationY, rotationZ);
      piece.castShadow = true;
      piece.receiveShadow = true;
      
      this.group.add(piece);
      this.pieces.push(piece);
    }

    // Add some smaller scattered bits for more detail
    for (let i = 0; i < 4; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = Math.random() * 0.4;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const y = Math.random() * 0.05;

      const smallSize = 0.01 + Math.random() * 0.02;
      const smallGeometry = new THREE.SphereGeometry(smallSize, 4, 3);
      smallGeometry.scale(1, 0.4, 1);
      
      const smallMaterial = new THREE.MeshStandardMaterial({
        color: Math.random() > 0.5 ? yolkColor : eggColor,
        roughness: 0.7,
      });

      const smallPiece = new THREE.Mesh(smallGeometry, smallMaterial);
      smallPiece.position.set(x, y, z);
      smallPiece.rotation.set(
        Math.random() * Math.PI,
        Math.random() * Math.PI,
        Math.random() * Math.PI
      );
      
      this.group.add(smallPiece);
      this.pieces.push(smallPiece);
    }

    console.log('[SplatteredEgg] Created splattered egg effect at', position);
  }

  update(deltaTime: number): void {
    this.age += deltaTime;

    // Fade out effect
    if (this.age >= this.fadeStartAge) {
      const fadeProgress = (this.age - this.fadeStartAge) / (this.maxAge - this.fadeStartAge);
      const opacity = 1 - fadeProgress;
      
      for (const piece of this.pieces) {
        const material = piece.material as THREE.MeshStandardMaterial;
        material.transparent = true;
        material.opacity = opacity;
      }
    }

    // Slight rotation animation for visual interest
    this.group.rotation.y += deltaTime * 0.5;
  }

  isExpired(): boolean {
    return this.age >= this.maxAge;
  }

  dispose(): void {
    // Dispose all pieces
    for (const piece of this.pieces) {
      piece.geometry.dispose();
      (piece.material as THREE.Material).dispose();
    }
    
    // Remove group from scene
    this.engine.scene.remove(this.group);
    
    console.log('[SplatteredEgg] Disposed');
  }
}
