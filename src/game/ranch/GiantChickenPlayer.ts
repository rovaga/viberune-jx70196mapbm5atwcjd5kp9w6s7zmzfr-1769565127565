/**
 * AI-EDITABLE: Giant Chicken Player Controller
 *
 * This file contains the giant chicken character logic including movement,
 * camera controls, jumping, and lives system.
 */

import * as THREE from 'three';
import type { Engine } from '../../engine/Engine';

export class GiantChickenPlayer {
  private engine: Engine;
  private mesh: THREE.Group;
  private body: THREE.Mesh;
  private head: THREE.Mesh;
  private beak: THREE.Mesh;
  private comb: THREE.Mesh;
  private legs: THREE.Mesh[];
  private wings: THREE.Mesh[];

  // Player state
  private position: THREE.Vector3;
  private velocity: THREE.Vector3;
  private rotation: number = 0;
  private onGround: boolean = false;
  private lives: number = 3;

  // Player settings (giant chicken is bigger, so adjust accordingly)
  private readonly speed = 0.12;
  private readonly jumpForce = 0.4;
  private readonly gravity = -0.015;
  private readonly groundY = 1.5; // Giant chicken height when on ground (feet at y=0)

  // Camera settings (adjusted for giant chicken)
  private cameraDistance = 12;
  private cameraHeight = 6;
  private cameraRotationY = 0;
  private cameraRotationX = 0.3;

  // Damage cooldown to prevent multiple hits in quick succession
  private damageCooldown: number = 0;
  private readonly damageCooldownTime = 1.0; // 1 second cooldown

  constructor(engine: Engine) {
    this.engine = engine;
    this.position = new THREE.Vector3(0, this.groundY, 0);
    this.velocity = new THREE.Vector3(0, 0, 0);

    // Create player group
    this.mesh = new THREE.Group();
    engine.scene.add(this.mesh);

    // Create body (large, round chicken body)
    const bodyGeometry = new THREE.SphereGeometry(0.8, 16, 16);
    const bodyMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff, // White chicken
      roughness: 0.8,
    });
    this.body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    this.body.position.y = 0.8;
    this.body.scale.set(1, 1.2, 1.1);
    this.body.castShadow = true;
    this.body.receiveShadow = true;
    this.mesh.add(this.body);

    // Create head (large chicken head)
    const headGeometry = new THREE.SphereGeometry(0.4, 16, 16);
    const headMaterial = new THREE.MeshStandardMaterial({
      color: 0xffd700, // Golden/yellow
      roughness: 0.8,
    });
    this.head = new THREE.Mesh(headGeometry, headMaterial);
    this.head.position.set(0, 1.2, 0.5);
    this.head.castShadow = true;
    this.mesh.add(this.head);

    // Create beak (large orange beak)
    const beakGeometry = new THREE.ConeGeometry(0.1, 0.25, 6);
    const beakMaterial = new THREE.MeshStandardMaterial({
      color: 0xff8c00, // Orange
      roughness: 0.8,
    });
    this.beak = new THREE.Mesh(beakGeometry, beakMaterial);
    this.beak.position.set(0, 1.2, 0.75);
    this.beak.rotation.x = Math.PI / 2;
    this.beak.castShadow = true;
    this.mesh.add(this.beak);

    // Create comb (red crest on head)
    const combGeometry = new THREE.ConeGeometry(0.15, 0.4, 6);
    const combMaterial = new THREE.MeshStandardMaterial({
      color: 0xff0000, // Red
      roughness: 0.8,
    });
    this.comb = new THREE.Mesh(combGeometry, combMaterial);
    this.comb.position.set(0, 1.5, 0.4);
    this.comb.rotation.x = -Math.PI / 4;
    this.comb.castShadow = true;
    this.mesh.add(this.comb);

    // Create legs (2 legs for chicken)
    this.legs = [];
    const legGeometry = new THREE.CylinderGeometry(0.1, 0.1, 0.8, 8);
    const legMaterial = new THREE.MeshStandardMaterial({
      color: 0xff8c00, // Orange legs
      roughness: 0.8,
    });

    // Left leg
    const leftLeg = new THREE.Mesh(legGeometry, legMaterial);
    leftLeg.position.set(-0.25, 0.4, 0);
    leftLeg.castShadow = true;
    this.mesh.add(leftLeg);
    this.legs.push(leftLeg);

    // Right leg
    const rightLeg = new THREE.Mesh(legGeometry, legMaterial);
    rightLeg.position.set(0.25, 0.4, 0);
    rightLeg.castShadow = true;
    this.mesh.add(rightLeg);
    this.legs.push(rightLeg);

    // Create wings (2 wings)
    this.wings = [];
    const wingGeometry = new THREE.BoxGeometry(0.3, 0.6, 0.1);
    const wingMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.8,
    });

    // Left wing
    const leftWing = new THREE.Mesh(wingGeometry, wingMaterial);
    leftWing.position.set(-0.6, 0.7, 0);
    leftWing.rotation.z = Math.PI / 6;
    leftWing.castShadow = true;
    this.mesh.add(leftWing);
    this.wings.push(leftWing);

    // Right wing
    const rightWing = new THREE.Mesh(wingGeometry, wingMaterial);
    rightWing.position.set(0.6, 0.7, 0);
    rightWing.rotation.z = -Math.PI / 6;
    rightWing.castShadow = true;
    this.mesh.add(rightWing);
    this.wings.push(rightWing);

    console.log('[GiantChickenPlayer] Created');
  }

  update(deltaTime: number): void {
    // Update damage cooldown
    if (this.damageCooldown > 0) {
      this.damageCooldown -= deltaTime;
    }

    this.handleInput();
    this.applyPhysics();
    this.checkGroundCollision();
    this.updateMesh();
    this.updateCamera();
  }

  private handleInput(): void {
    const input = this.engine.input;
    const mobileInput = this.engine.mobileInput;
    const isMobile = mobileInput.isMobileControlsActive();

    const moveDirection = new THREE.Vector3();

    // Get movement input (keyboard or mobile joystick)
    if (isMobile) {
      const joystick = mobileInput.getJoystickVector();
      moveDirection.x = joystick.x;
      moveDirection.z = joystick.y;
    } else {
      if (input.isKeyPressed('KeyW')) moveDirection.z += 1;
      if (input.isKeyPressed('KeyS')) moveDirection.z -= 1;
      if (input.isKeyPressed('KeyA')) moveDirection.x -= 1;
      if (input.isKeyPressed('KeyD')) moveDirection.x += 1;
    }

    // Apply movement
    if (moveDirection.length() > 0) {
      moveDirection.normalize();

      // Calculate movement relative to camera direction
      const angle = this.cameraRotationY;
      const forward = new THREE.Vector3(-Math.sin(angle), 0, -Math.cos(angle));
      const right = new THREE.Vector3(Math.cos(angle), 0, -Math.sin(angle));

      const worldMoveDirection = new THREE.Vector3();
      worldMoveDirection.addScaledVector(forward, moveDirection.z);
      worldMoveDirection.addScaledVector(right, moveDirection.x);
      worldMoveDirection.normalize();

      // Move player
      this.position.x += worldMoveDirection.x * this.speed;
      this.position.z += worldMoveDirection.z * this.speed;

      // Rotate player to face movement direction
      this.rotation = Math.atan2(worldMoveDirection.x, worldMoveDirection.z);
    }

    // Jump (keyboard or mobile button)
    const shouldJump = isMobile
      ? mobileInput.isJumpPressed()
      : input.isKeyPressed('Space');

    if (shouldJump && this.onGround) {
      this.velocity.y = this.jumpForce;
      this.onGround = false;
    }

    // Camera control (mouse or touch)
    if (isMobile) {
      const touchDelta = mobileInput.getCameraDelta();
      this.cameraRotationY -= touchDelta.x * 0.005;
      this.cameraRotationX -= touchDelta.y * 0.005;
      this.cameraRotationX = Math.max(
        -Math.PI / 3,
        Math.min(Math.PI / 3, this.cameraRotationX)
      );
    } else if (input.isPointerLocked()) {
      const mouseDelta = input.getMouseDelta();
      this.cameraRotationY -= mouseDelta.x * 0.002;
      this.cameraRotationX -= mouseDelta.y * 0.002;
      this.cameraRotationX = Math.max(
        -Math.PI / 3,
        Math.min(Math.PI / 3, this.cameraRotationX)
      );
    }
  }

  private applyPhysics(): void {
    // Apply gravity
    this.velocity.y += this.gravity;
    this.position.y += this.velocity.y;
  }

  private checkGroundCollision(): void {
    if (this.position.y <= this.groundY) {
      this.position.y = this.groundY;
      this.velocity.y = 0;
      this.onGround = true;
    } else {
      this.onGround = false;
    }
  }

  private updateMesh(): void {
    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.rotation;

    // Animate legs when moving
    const isMoving = Math.abs(this.velocity.x) > 0.01 || Math.abs(this.velocity.z) > 0.01;
    if (isMoving) {
      const walkSpeed = 0.1;
      const legOffset = Math.sin(Date.now() * walkSpeed) * 0.2;
      this.legs[0].rotation.x = legOffset;
      this.legs[1].rotation.x = -legOffset;

      // Animate wings (flapping slightly)
      const wingFlap = Math.sin(Date.now() * walkSpeed * 2) * 0.1;
      this.wings[0].rotation.z = Math.PI / 6 + wingFlap;
      this.wings[1].rotation.z = -Math.PI / 6 - wingFlap;

      // Bobbing motion (chicken bobs as it walks)
      this.body.position.y = 0.8 + Math.sin(Date.now() * 0.005) * 0.05;
      this.head.position.y = 1.2 + Math.sin(Date.now() * 0.005) * 0.05;
    } else {
      this.legs[0].rotation.x = 0;
      this.legs[1].rotation.x = 0;
      this.wings[0].rotation.z = Math.PI / 6;
      this.wings[1].rotation.z = -Math.PI / 6;
    }
  }

  private updateCamera(): void {
    const camera = this.engine.camera;
    const cameraOffset = new THREE.Vector3();

    cameraOffset.x =
      Math.sin(this.cameraRotationY) *
      Math.cos(this.cameraRotationX) *
      this.cameraDistance;
    cameraOffset.y =
      Math.sin(this.cameraRotationX) * this.cameraDistance + this.cameraHeight;
    cameraOffset.z =
      Math.cos(this.cameraRotationY) *
      Math.cos(this.cameraRotationX) *
      this.cameraDistance;

    camera.position.copy(this.position).add(cameraOffset);

    // Prevent camera from going below ground
    if (camera.position.y < 1.0) {
      camera.position.y = 1.0;
    }

    camera.lookAt(this.position);
  }

  takeDamage(): void {
    if (this.damageCooldown <= 0 && this.lives > 0) {
      this.lives--;
      this.damageCooldown = this.damageCooldownTime;
      
      // Visual feedback: flash red
      const originalColor = (this.body.material as THREE.MeshStandardMaterial).color.clone();
      (this.body.material as THREE.MeshStandardMaterial).color.setHex(0xff0000);
      
      setTimeout(() => {
        (this.body.material as THREE.MeshStandardMaterial).color.copy(originalColor);
      }, 200);

      console.log(`[GiantChickenPlayer] Took damage! Lives remaining: ${this.lives}`);
    }
  }

  getPosition(): THREE.Vector3 {
    return this.position.clone();
  }

  getRadius(): number {
    return 0.9; // Larger radius for giant chicken
  }

  getLives(): number {
    return this.lives;
  }

  getMesh(): THREE.Group {
    return this.mesh;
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
    
    for (const wing of this.wings) {
      wing.geometry.dispose();
      (wing.material as THREE.Material).dispose();
    }
    
    console.log('[GiantChickenPlayer] Disposed');
  }
}
