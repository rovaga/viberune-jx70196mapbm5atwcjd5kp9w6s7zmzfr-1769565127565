/**
 * AI-EDITABLE: Giant Chicken Player Controller
 *
 * Este archivo contiene la lógica del pollo gigante (el pollo) - el personaje jugable.
 * Incluye movimiento, controles de cámara, saltos y sistema de vidas.
 */

import * as THREE from 'three';
import type { Engine } from '../../engine/Engine';

export class GiantChickenPlayer {
  private engine: Engine;
  private mesh: THREE.Group;
  private body: THREE.Mesh;
  private head: THREE.Mesh;
  private beak: THREE.Mesh;
  private comb: THREE.Mesh[];
  private wattle: THREE.Mesh;
  private eyes: THREE.Mesh[];
  private legs: THREE.Mesh[];
  private feet: THREE.Mesh[];
  private wings: THREE.Mesh[];
  private tailFeathers: THREE.Mesh[];
  private attachedFeathers: THREE.Mesh[] = []; // Feathers stuck to the chicken (makes it look ugly)
  private lightBeam: THREE.Group;
  private spotlight: THREE.SpotLight;
  private beamCone: THREE.Mesh;
  private innerBeam: THREE.Mesh;

  // Player state
  private position: THREE.Vector3;
  private velocity: THREE.Vector3;
  private rotation: number = 0;
  private onGround: boolean = false;
  private lives: number = 3; // Player starts with 3 lives
  private baseScale: number = 1.0; // Base scale for growth calculations
  private currentScale: number = 1.0; // Current scale of the chicken
  private sizeBonus: number = 0.0; // Size bonus from unlocked chickens (cumulative percentage)

  // Effect multipliers (modified by caught chickens)
  private speedMultiplier: number = 1.0; // Reduced by zombie chickens
  private beamRadiusMultiplier: number = 1.0; // Increased by nuclear chickens

  // Player settings (giant chicken is bigger, so adjust accordingly)
  private readonly speed = 0.12;
  private readonly jumpForce = 0.4;
  private readonly gravity = -0.015;
  private baseGroundY = 1.5; // Base ground Y position
  private get groundY(): number {
    return this.baseGroundY * this.currentScale;
  }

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

    // Create body (large, round chicken body with better proportions)
    const bodyGeometry = new THREE.SphereGeometry(0.8, 16, 16);
    const bodyMaterial = new THREE.MeshStandardMaterial({
      color: 0xf5f5dc, // Cream/beige color for more realistic chicken
      roughness: 0.7,
      metalness: 0.1,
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
      roughness: 0.6,
      metalness: 0.05,
    });
    this.head = new THREE.Mesh(headGeometry, headMaterial);
    this.head.position.set(0, 1.2, 0.5);
    this.head.castShadow = true;
    this.mesh.add(this.head);

    // Create beak (large orange beak, more detailed)
    const beakGeometry = new THREE.ConeGeometry(0.1, 0.25, 8);
    const beakMaterial = new THREE.MeshStandardMaterial({
      color: 0xff8c00, // Orange
      roughness: 0.5,
    });
    this.beak = new THREE.Mesh(beakGeometry, beakMaterial);
    this.beak.position.set(0, 1.2, 0.75);
    this.beak.rotation.x = Math.PI / 2;
    this.beak.castShadow = true;
    this.mesh.add(this.beak);

    // Create comb (red crest on head - multiple spikes for more detail)
    this.comb = [];
    const combMaterial = new THREE.MeshStandardMaterial({
      color: 0xcc0000, // Deep red
      roughness: 0.6,
    });
    
    // Main comb spike (center)
    const mainCombGeometry = new THREE.ConeGeometry(0.12, 0.4, 6);
    const mainComb = new THREE.Mesh(mainCombGeometry, combMaterial);
    mainComb.position.set(0, 1.5, 0.4);
    mainComb.rotation.x = -Math.PI / 4;
    mainComb.castShadow = true;
    this.mesh.add(mainComb);
    this.comb.push(mainComb);

    // Left comb spike
    const leftCombGeometry = new THREE.ConeGeometry(0.08, 0.3, 6);
    const leftComb = new THREE.Mesh(leftCombGeometry, combMaterial);
    leftComb.position.set(-0.15, 1.45, 0.35);
    leftComb.rotation.x = -Math.PI / 5;
    leftComb.rotation.z = -0.2;
    leftComb.castShadow = true;
    this.mesh.add(leftComb);
    this.comb.push(leftComb);

    // Right comb spike
    const rightCombGeometry = new THREE.ConeGeometry(0.08, 0.3, 6);
    const rightComb = new THREE.Mesh(rightCombGeometry, combMaterial);
    rightComb.position.set(0.15, 1.45, 0.35);
    rightComb.rotation.x = -Math.PI / 5;
    rightComb.rotation.z = 0.2;
    rightComb.castShadow = true;
    this.mesh.add(rightComb);
    this.comb.push(rightComb);

    // Create wattle (red hanging part under beak)
    const wattleGeometry = new THREE.SphereGeometry(0.08, 8, 8);
    const wattleMaterial = new THREE.MeshStandardMaterial({
      color: 0xcc0000, // Deep red
      roughness: 0.6,
    });
    this.wattle = new THREE.Mesh(wattleGeometry, wattleMaterial);
    this.wattle.position.set(0, 1.05, 0.7);
    this.wattle.scale.set(1, 1.5, 1);
    this.wattle.castShadow = true;
    this.mesh.add(this.wattle);

    // Create eyes
    this.eyes = [];
    const eyeGeometry = new THREE.SphereGeometry(0.06, 8, 8);
    const eyeWhiteMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.3,
    });
    const eyePupilMaterial = new THREE.MeshStandardMaterial({
      color: 0x000000,
      roughness: 0.1,
    });

    // Left eye
    const leftEyeWhite = new THREE.Mesh(eyeGeometry, eyeWhiteMaterial);
    leftEyeWhite.position.set(-0.12, 1.25, 0.65);
    leftEyeWhite.castShadow = true;
    this.mesh.add(leftEyeWhite);
    this.eyes.push(leftEyeWhite);

    const leftEyePupil = new THREE.Mesh(
      new THREE.SphereGeometry(0.03, 6, 6),
      eyePupilMaterial
    );
    leftEyePupil.position.set(-0.12, 1.25, 0.68);
    this.mesh.add(leftEyePupil);
    this.eyes.push(leftEyePupil);

    // Right eye
    const rightEyeWhite = new THREE.Mesh(eyeGeometry, eyeWhiteMaterial);
    rightEyeWhite.position.set(0.12, 1.25, 0.65);
    rightEyeWhite.castShadow = true;
    this.mesh.add(rightEyeWhite);
    this.eyes.push(rightEyeWhite);

    const rightEyePupil = new THREE.Mesh(
      new THREE.SphereGeometry(0.03, 6, 6),
      eyePupilMaterial
    );
    rightEyePupil.position.set(0.12, 1.25, 0.68);
    this.mesh.add(rightEyePupil);
    this.eyes.push(rightEyePupil);

    // Create legs (2 legs for chicken with better proportions)
    this.legs = [];
    const legGeometry = new THREE.CylinderGeometry(0.1, 0.12, 0.8, 8);
    const legMaterial = new THREE.MeshStandardMaterial({
      color: 0xff8c00, // Orange legs
      roughness: 0.7,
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

    // Create feet with claws
    this.feet = [];
    const footMaterial = new THREE.MeshStandardMaterial({
      color: 0xff8c00, // Orange feet
      roughness: 0.7,
    });
    const clawMaterial = new THREE.MeshStandardMaterial({
      color: 0x654321, // Brown claws
      roughness: 0.8,
    });

    // Left foot
    const leftFootGeometry = new THREE.BoxGeometry(0.15, 0.05, 0.2);
    const leftFoot = new THREE.Mesh(leftFootGeometry, footMaterial);
    leftFoot.position.set(-0.25, 0, 0.05);
    leftFoot.castShadow = true;
    this.mesh.add(leftFoot);
    this.feet.push(leftFoot);

    // Left foot claws (3 claws)
    for (let i = 0; i < 3; i++) {
      const clawGeometry = new THREE.ConeGeometry(0.015, 0.08, 4);
      const claw = new THREE.Mesh(clawGeometry, clawMaterial);
      claw.position.set(
        -0.25 + (i - 1) * 0.04,
        0,
        0.15 + i * 0.02
      );
      claw.rotation.x = Math.PI / 2;
      claw.castShadow = true;
      this.mesh.add(claw);
      this.feet.push(claw);
    }

    // Right foot
    const rightFootGeometry = new THREE.BoxGeometry(0.15, 0.05, 0.2);
    const rightFoot = new THREE.Mesh(rightFootGeometry, footMaterial);
    rightFoot.position.set(0.25, 0, 0.05);
    rightFoot.castShadow = true;
    this.mesh.add(rightFoot);
    this.feet.push(rightFoot);

    // Right foot claws (3 claws)
    for (let i = 0; i < 3; i++) {
      const clawGeometry = new THREE.ConeGeometry(0.015, 0.08, 4);
      const claw = new THREE.Mesh(clawGeometry, clawMaterial);
      claw.position.set(
        0.25 + (i - 1) * 0.04,
        0,
        0.15 + i * 0.02
      );
      claw.rotation.x = Math.PI / 2;
      claw.castShadow = true;
      this.mesh.add(claw);
      this.feet.push(claw);
    }

    // Create wings (2 wings with more feather-like shape)
    this.wings = [];
    const wingMaterial = new THREE.MeshStandardMaterial({
      color: 0xf5f5dc, // Cream color matching body
      roughness: 0.7,
      metalness: 0.1,
    });

    // Left wing (more curved, feather-like)
    const leftWingGeometry = new THREE.BoxGeometry(0.25, 0.7, 0.12);
    const leftWing = new THREE.Mesh(leftWingGeometry, wingMaterial);
    leftWing.position.set(-0.6, 0.7, 0);
    leftWing.rotation.z = Math.PI / 6;
    leftWing.rotation.y = -0.1;
    leftWing.castShadow = true;
    this.mesh.add(leftWing);
    this.wings.push(leftWing);

    // Right wing
    const rightWingGeometry = new THREE.BoxGeometry(0.25, 0.7, 0.12);
    const rightWing = new THREE.Mesh(rightWingGeometry, wingMaterial);
    rightWing.position.set(0.6, 0.7, 0);
    rightWing.rotation.z = -Math.PI / 6;
    rightWing.rotation.y = 0.1;
    rightWing.castShadow = true;
    this.mesh.add(rightWing);
    this.wings.push(rightWing);

    // Create tail feathers (multiple feathers for more detail)
    this.tailFeathers = [];
    const tailFeatherMaterial = new THREE.MeshStandardMaterial({
      color: 0xd3d3d3, // Light gray for tail feathers
      roughness: 0.6,
    });

    // Create 5 tail feathers in a fan shape
    for (let i = 0; i < 5; i++) {
      const featherGeometry = new THREE.BoxGeometry(0.08, 0.4, 0.05);
      const feather = new THREE.Mesh(featherGeometry, tailFeatherMaterial);
      const angle = (i - 2) * 0.3; // Spread feathers in a fan
      feather.position.set(
        Math.sin(angle) * 0.3,
        0.6,
        -0.6 - Math.abs(angle) * 0.2
      );
      feather.rotation.z = angle;
      feather.rotation.x = -0.2;
      feather.castShadow = true;
      this.mesh.add(feather);
      this.tailFeathers.push(feather);
    }

    // Create flying saucer light beam effect
    this.createLightBeam();

    // Initialize scale
    this.updateScale();

    console.log('[GiantChickenPlayer] Created with enhanced details');
  }

  private createLightBeam(): void {
    // Create light beam group
    this.lightBeam = new THREE.Group();
    this.mesh.add(this.lightBeam);

    // Create spotlight pointing downward
    this.spotlight = new THREE.SpotLight(0x88ccff, 2, 15, Math.PI / 4, 0.3, 2);
    this.spotlight.position.set(0, 0.2, 0); // Just below the body
    this.spotlight.target.position.set(0, -10, 0); // Point downward
    this.spotlight.castShadow = true;
    this.lightBeam.add(this.spotlight);
    this.lightBeam.add(this.spotlight.target);

    // Create visible beam cone (flying saucer style)
    const beamGeometry = new THREE.ConeGeometry(2, 10, 32, 1, true);
    const beamMaterial = new THREE.MeshStandardMaterial({
      color: 0x88ccff,
      emissive: 0x4488cc,
      emissiveIntensity: 0.8,
      transparent: true,
      opacity: 0.3,
      side: THREE.DoubleSide,
    });
    this.beamCone = new THREE.Mesh(beamGeometry, beamMaterial);
    this.beamCone.position.set(0, -5, 0); // Position below the chicken
    this.beamCone.rotation.x = Math.PI; // Flip to point downward
    this.lightBeam.add(this.beamCone);

    // Add inner brighter core
    const innerBeamGeometry = new THREE.ConeGeometry(1, 10, 16, 1, true);
    const innerBeamMaterial = new THREE.MeshStandardMaterial({
      color: 0xaaffff,
      emissive: 0x88ccff,
      emissiveIntensity: 1.2,
      transparent: true,
      opacity: 0.5,
      side: THREE.DoubleSide,
    });
    this.innerBeam = new THREE.Mesh(innerBeamGeometry, innerBeamMaterial);
    this.innerBeam.position.set(0, -5, 0);
    this.innerBeam.rotation.x = Math.PI;
    this.lightBeam.add(this.innerBeam);
  }

  /**
   * Get the light beam area (circular area on the ground)
   * Returns the center position and radius
   */
  getLightBeamArea(): { center: THREE.Vector3; radius: number } {
    return {
      center: new THREE.Vector3(this.position.x, 0, this.position.z),
      radius: 2.0 * this.currentScale * this.beamRadiusMultiplier, // Radius scales with chicken size and nuclear effect
    };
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
      // WASD controls
      if (input.isKeyPressed('KeyW')) moveDirection.z += 1;
      if (input.isKeyPressed('KeyS')) moveDirection.z -= 1;
      if (input.isKeyPressed('KeyA')) moveDirection.x -= 1;
      if (input.isKeyPressed('KeyD')) moveDirection.x += 1;
      
      // Arrow key controls
      if (input.isKeyPressed('ArrowUp')) moveDirection.z += 1;
      if (input.isKeyPressed('ArrowDown')) moveDirection.z -= 1;
      if (input.isKeyPressed('ArrowLeft')) moveDirection.x -= 1;
      if (input.isKeyPressed('ArrowRight')) moveDirection.x += 1;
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

      // Move player (apply speed multiplier for zombie effect)
      const currentSpeed = this.speed * this.speedMultiplier;
      this.position.x += worldMoveDirection.x * currentSpeed;
      this.position.z += worldMoveDirection.z * currentSpeed;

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

    // Animate light beam (pulsing effect and apply radius multiplier)
    const time = Date.now() * 0.001;
    if (this.beamCone) {
      const pulse = 1 + Math.sin(time * 3) * 0.1;
      // Apply beam radius multiplier to visual beam
      const baseScale = this.beamRadiusMultiplier;
      this.beamCone.scale.set(pulse * baseScale, 1, pulse * baseScale);
      if (this.innerBeam) {
        this.innerBeam.scale.set(pulse * baseScale, 1, pulse * baseScale);
      }
      if (this.spotlight) {
        this.spotlight.intensity = 2 + Math.sin(time * 3) * 0.5;
        // Update spotlight angle to match beam width
        this.spotlight.angle = (Math.PI / 4) * this.beamRadiusMultiplier;
      }
    }

    // Animate legs when moving
    const isMoving = Math.abs(this.velocity.x) > 0.01 || Math.abs(this.velocity.z) > 0.01;
    
    if (isMoving) {
      const walkSpeed = 0.1;
      const legOffset = Math.sin(time * walkSpeed * 10) * 0.2;
      this.legs[0].rotation.x = legOffset;
      this.legs[1].rotation.x = -legOffset;

      // Animate wings (flapping slightly when walking)
      const wingFlap = Math.sin(time * walkSpeed * 20) * 0.08;
      this.wings[0].rotation.z = Math.PI / 6 + wingFlap;
      this.wings[1].rotation.z = -Math.PI / 6 - wingFlap;

      // Bobbing motion (chicken bobs as it walks)
      const bobAmount = Math.sin(time * 5) * 0.05;
      this.body.position.y = 0.8 + bobAmount;
      this.head.position.y = 1.2 + bobAmount;

      // Animate head bobbing (chickens bob their heads when walking)
      const headBob = Math.sin(time * 10) * 0.03;
      this.head.position.y += headBob;

      // Animate wattle (swings slightly when moving)
      const wattleSwing = Math.sin(time * 8) * 0.05;
      this.wattle.position.x = wattleSwing;

      // Animate tail feathers (slight sway)
      this.tailFeathers.forEach((feather, index) => {
        const sway = Math.sin(time * 6 + index * 0.5) * 0.05;
        feather.rotation.z += sway * 0.1;
      });
    } else {
      // Idle animations
      this.legs[0].rotation.x = 0;
      this.legs[1].rotation.x = 0;
      this.wings[0].rotation.z = Math.PI / 6;
      this.wings[1].rotation.z = -Math.PI / 6;
      
      // Gentle breathing/idle bob
      const idleBob = Math.sin(time * 2) * 0.02;
      this.body.position.y = 0.8 + idleBob;
      this.head.position.y = 1.2 + idleBob;

      // Head slight rotation (looking around)
      const headLook = Math.sin(time * 0.5) * 0.1;
      this.head.rotation.y = headLook;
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
    return 0.9 * this.currentScale; // Radius scales with chicken size
  }

  getLives(): number {
    return this.lives;
  }

  /**
   * Add lives to the player (used by doctor chickens)
   */
  addLives(amount: number): void {
    this.lives += amount;
    console.log(`[GiantChickenPlayer] Added ${amount} lives! Total lives: ${this.lives}`);
  }

  /**
   * Set lives directly (used when respawning)
   */
  setLives(amount: number): void {
    this.lives = amount;
    console.log(`[GiantChickenPlayer] Lives set to ${this.lives}`);
  }

  /**
   * Reset multipliers to default values (used when respawning)
   */
  resetMultipliers(): void {
    this.speedMultiplier = 1.0;
    this.beamRadiusMultiplier = 1.0;
    this.removeAllFeathers(); // Also remove feathers when respawning
    console.log('[GiantChickenPlayer] Multipliers reset to default');
  }

  /**
   * Apply size bonus from unlocked chickens (e.g., Pollo Frito, Pollo Nutriólogo)
   * @param bonusPercentage Percentage increase (e.g., 0.1 for 10%)
   */
  applySizeBonus(bonusPercentage: number): void {
    this.sizeBonus += bonusPercentage;
    this.updateScale();
    console.log(`[GiantChickenPlayer] Applied size bonus: ${(bonusPercentage * 100).toFixed(0)}% (Total bonus: ${(this.sizeBonus * 100).toFixed(0)}%)`);
  }

  /**
   * Reset size bonus (used when respawning)
   */
  resetSizeBonus(): void {
    this.sizeBonus = 0.0;
    this.updateScale();
    console.log('[GiantChickenPlayer] Size bonus reset');
  }

  /**
   * Update the scale based on base scale and size bonus
   */
  private updateScale(): void {
    // Calculate total scale: base scale * (1 + size bonus)
    const totalScale = this.baseScale * (1 + this.sizeBonus);
    this.currentScale = totalScale;
    
    // Apply scale to the entire mesh
    this.mesh.scale.set(this.currentScale, this.currentScale, this.currentScale);
    
    // Adjust camera distance based on scale
    this.cameraDistance = 12 * this.currentScale;
    this.cameraHeight = 6 * this.currentScale;
    
    // Update position to keep feet on ground
    this.position.y = this.groundY;
  }

  /**
   * Modify speed multiplier (used by zombie chickens)
   * @param amount Amount to change speed multiplier by (negative values slow down)
   */
  modifySpeed(amount: number): void {
    this.speedMultiplier = Math.max(0.1, Math.min(2.0, this.speedMultiplier + amount)); // Clamp between 0.1 and 2.0
    console.log(`[GiantChickenPlayer] Speed multiplier changed to ${this.speedMultiplier.toFixed(2)}`);
  }

  /**
   * Modify beam radius multiplier (used by nuclear chickens)
   * @param amount Amount to change beam radius multiplier by (positive values widen beam)
   */
  modifyBeamRadius(amount: number): void {
    this.beamRadiusMultiplier = Math.max(0.5, Math.min(3.0, this.beamRadiusMultiplier + amount)); // Clamp between 0.5 and 3.0
    console.log(`[GiantChickenPlayer] Beam radius multiplier changed to ${this.beamRadiusMultiplier.toFixed(2)}`);
  }

  /**
   * Attach a feather to the chicken (makes it look ugly)
   * @param featherPosition Position where feather hit the chicken
   */
  attachFeather(featherPosition: THREE.Vector3): void {
    // Create a feather mesh attached to the chicken
    const featherGeometry = new THREE.PlaneGeometry(0.15, 0.25, 1, 1);
    const featherMaterial = new THREE.MeshStandardMaterial({
      color: 0xd3d3d3, // Light gray/white feather color
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
      roughness: 0.7,
    });
    
    const attachedFeather = new THREE.Mesh(featherGeometry, featherMaterial);
    
    // Calculate local position relative to chicken
    const localPosition = featherPosition.clone().sub(this.position);
    // Convert to local space (accounting for rotation)
    const localX = Math.cos(-this.rotation) * localPosition.x - Math.sin(-this.rotation) * localPosition.z;
    const localZ = Math.sin(-this.rotation) * localPosition.x + Math.cos(-this.rotation) * localPosition.z;
    
    attachedFeather.position.set(localX, localPosition.y, localZ);
    
    // Random rotation
    attachedFeather.rotation.set(
      Math.random() * Math.PI * 2,
      Math.random() * Math.PI * 2,
      Math.random() * Math.PI * 2
    );
    
    attachedFeather.castShadow = true;
    this.mesh.add(attachedFeather);
    this.attachedFeathers.push(attachedFeather);
    
    console.log(`[GiantChickenPlayer] Feather attached! Total feathers: ${this.attachedFeathers.length}`);
  }

  /**
   * Remove all attached feathers (used when respawning)
   */
  removeAllFeathers(): void {
    for (const feather of this.attachedFeathers) {
      this.mesh.remove(feather);
      feather.geometry.dispose();
      (feather.material as THREE.Material).dispose();
    }
    this.attachedFeathers = [];
    console.log('[GiantChickenPlayer] All feathers removed');
  }

  /**
   * Grow the giant chicken based on the number of chickens collected
   * Each chicken increases size by a small amount
   */
  grow(totalChickensCollected: number): void {
    // Calculate new scale: base scale + growth per chicken
    // Each chicken adds 0.02 to the scale (so 10 chickens = 20% larger)
    const growthFactor = 0.02;
    const newScale = this.baseScale + (totalChickensCollected * growthFactor);
    
    // Cap maximum growth at 3x the original size
    const maxScale = 3.0;
    this.currentScale = Math.min(newScale, maxScale);
    
    // Apply scale to the entire mesh
    this.mesh.scale.set(this.currentScale, this.currentScale, this.currentScale);
    
    // Adjust camera distance based on scale
    this.cameraDistance = 12 * this.currentScale;
    this.cameraHeight = 6 * this.currentScale;
    
    // Update position to keep feet on ground
    this.position.y = this.groundY;
    
    console.log(`[GiantChickenPlayer] Grew to scale ${this.currentScale.toFixed(2)} (${totalChickensCollected} chickens collected)`);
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
    this.wattle.geometry.dispose();
    (this.wattle.material as THREE.Material).dispose();
    
    for (const combPiece of this.comb) {
      combPiece.geometry.dispose();
      (combPiece.material as THREE.Material).dispose();
    }
    
    for (const eye of this.eyes) {
      eye.geometry.dispose();
      (eye.material as THREE.Material).dispose();
    }
    
    for (const leg of this.legs) {
      leg.geometry.dispose();
      (leg.material as THREE.Material).dispose();
    }
    
    for (const foot of this.feet) {
      foot.geometry.dispose();
      (foot.material as THREE.Material).dispose();
    }
    
    for (const wing of this.wings) {
      wing.geometry.dispose();
      (wing.material as THREE.Material).dispose();
    }
    
    for (const feather of this.tailFeathers) {
      feather.geometry.dispose();
      (feather.material as THREE.Material).dispose();
    }
    
    // Dispose attached feathers
    for (const feather of this.attachedFeathers) {
      feather.geometry.dispose();
      (feather.material as THREE.Material).dispose();
    }
    
    // Dispose light beam
    if (this.beamCone) {
      this.beamCone.geometry.dispose();
      (this.beamCone.material as THREE.Material).dispose();
    }
    if (this.innerBeam) {
      this.innerBeam.geometry.dispose();
      (this.innerBeam.material as THREE.Material).dispose();
    }
    if (this.spotlight) {
      this.spotlight.dispose();
    }
    
    console.log('[GiantChickenPlayer] Disposed');
  }
}
