/**
 * AI-EDITABLE: Chicken Component
 *
 * Chickens that roam around the desert ranch.
 */

import * as THREE from 'three';
import type { Engine } from '../../engine/Engine';
import { Bullet } from './Bullet';

interface ChickenConfig {
  position: THREE.Vector3;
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
  protected health: number = 3;
  protected maxHealth: number = 3;
  protected isDead: boolean = false;
  protected shootCooldown: number = 0;
  protected readonly shootCooldownTime: number = 1.0; // 1 second between shots
  protected shootTimer: number = 0;
  protected readonly shootInterval: number = 2.0; // Shoot every 2 seconds
  protected rotation: number = 0;
  protected isSelected: boolean = false;
  protected isPlayable: boolean = false;
  protected velocity: THREE.Vector3 = new THREE.Vector3(0, 0, 0);
  protected onGround: boolean = true;
  protected readonly speed: number = 0.08;
  protected readonly jumpForce: number = 0.3;
  protected readonly gravity: number = -0.015;
  protected readonly groundY: number = 0.075;

  constructor(engine: Engine, config: ChickenConfig) {
    this.engine = engine;
    this.position = config.position.clone();
    this.wanderDirection = Math.random() * Math.PI * 2;

    // Create chicken group
    this.mesh = new THREE.Group();
    this.mesh.position.set(this.position.x, 0.075, this.position.z); // Position so feet touch ground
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

  update(deltaTime: number, allChickens: Chicken[] = [], bullets: Bullet[] = []): void {
    if (this.isDead) return;

    // Update shoot cooldown
    if (this.shootCooldown > 0) {
      this.shootCooldown -= deltaTime;
    }

    // Handle playable chicken controls
    if (this.isPlayable) {
      this.handlePlayableInput(deltaTime);
      this.applyPhysics();
      this.checkGroundCollision();
    } else {
      // Wander behavior (faster, more erratic than cows)
      this.wanderTimer += deltaTime;
      
      if (this.wanderTimer > 1 + Math.random() * 2) {
        // Change direction randomly (chickens are more erratic)
        this.wanderDirection = Math.random() * Math.PI * 2;
        this.wanderTimer = 0;
      }

      // Move in wander direction
      const speed = 0.015;
      this.position.x += Math.sin(this.wanderDirection) * speed;
      this.position.z += Math.cos(this.wanderDirection) * speed;

      // Keep within bounds
      const maxDistance = 80;
      const distanceFromOrigin = Math.sqrt(this.position.x ** 2 + this.position.z ** 2);
      if (distanceFromOrigin > maxDistance) {
        // Turn back towards center
        this.wanderDirection = Math.atan2(-this.position.x, -this.position.z);
      }

      this.rotation = this.wanderDirection;

      // Auto-shoot at nearby chickens
      this.shootTimer += deltaTime;
      if (this.shootTimer >= this.shootInterval && this.shootCooldown <= 0) {
        const target = this.findNearestEnemy(allChickens);
        if (target) {
          this.shootAt(target, bullets);
          this.shootTimer = 0;
        }
      }
    }

    // Update mesh position (keep y at groundY so feet touch ground)
    this.mesh.position.set(this.position.x, this.position.y, this.position.z);
    this.mesh.rotation.y = this.rotation;

    // Animate legs (pecking/walking motion)
    const walkSpeed = 0.2;
    const isMoving = Math.abs(this.velocity.x) > 0.01 || Math.abs(this.velocity.z) > 0.01 || 
                     (!this.isPlayable && Math.abs(Math.sin(this.wanderDirection)) > 0.01);
    
    if (isMoving) {
      for (let i = 0; i < this.legs.length; i++) {
        const legOffset = Math.sin(Date.now() * walkSpeed + i * Math.PI) * 0.1;
        this.legs[i].rotation.x = legOffset;
      }
    }

    // Bobbing motion (chickens bob as they walk)
    this.body.position.y = 0.15 + Math.sin(Date.now() * 0.005) * 0.02;
    this.head.position.y = 0.25 + Math.sin(Date.now() * 0.005) * 0.02;
  }

  private handlePlayableInput(deltaTime: number): void {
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
      this.position.x += moveDirection.x * this.speed;
      this.position.z += moveDirection.z * this.speed;
      this.rotation = Math.atan2(moveDirection.x, moveDirection.z);
    }

    // Jump (keyboard or mobile button)
    const shouldJump = isMobile
      ? mobileInput.isJumpPressed()
      : input.isKeyPressed('Space');

    if (shouldJump && this.onGround) {
      this.velocity.y = this.jumpForce;
      this.onGround = false;
    }

    // Shooting (left mouse button - Mouse0 is the code for left click)
    // Note: We'll handle shooting through RanchGame's update method
    // by checking mouse clicks there and calling shoot on the playable chicken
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

  private findNearestEnemy(allChickens: Chicken[]): Chicken | null {
    let nearest: Chicken | null = null;
    let nearestDistance = Infinity;
    const shootRange = 15; // Maximum shooting range

    for (const chicken of allChickens) {
      if (chicken === this || chicken.isDead) continue;

      const distance = this.position.distanceTo(chicken.position);
      if (distance < nearestDistance && distance <= shootRange) {
        nearestDistance = distance;
        nearest = chicken;
      }
    }

    return nearest;
  }

  private shootAt(target: Chicken, bullets: Bullet[]): void {
    if (this.shootCooldown > 0 || this.isDead) return;

    const direction = new THREE.Vector3()
      .subVectors(target.position, this.position)
      .normalize();

    // Adjust for chicken height
    const shootPosition = this.position.clone();
    shootPosition.y += 0.25; // Shoot from head height

    const bullet = new Bullet(this.engine, shootPosition, direction, this);
    bullets.push(bullet);
    this.shootCooldown = this.shootCooldownTime;

    console.log('[Chicken] Shot bullet at target');
  }

  shoot(direction: THREE.Vector3): Bullet | null {
    if (this.shootCooldown > 0 || this.isDead) return null;

    const shootPosition = this.position.clone();
    shootPosition.y += 0.25; // Shoot from head height

    const bullet = new Bullet(this.engine, shootPosition, direction, this);
    this.shootCooldown = this.shootCooldownTime;

    return bullet;
  }

  takeDamage(amount: number = 1): void {
    if (this.isDead) return;

    this.health -= amount;
    
    // Visual feedback: flash red
    const originalColor = (this.body.material as THREE.MeshStandardMaterial).color.clone();
    (this.body.material as THREE.MeshStandardMaterial).color.setHex(0xff0000);
    
    setTimeout(() => {
      if (!this.isDead) {
        (this.body.material as THREE.MeshStandardMaterial).color.copy(originalColor);
      }
    }, 200);

    if (this.health <= 0) {
      this.die();
    }

    console.log(`[Chicken] Took damage! Health: ${this.health}/${this.maxHealth}`);
  }

  private die(): void {
    if (this.isDead) return;
    
    this.isDead = true;
    this.isPlayable = false;
    this.isSelected = false;
    
    // Make chicken fade out and fall
    this.mesh.visible = false;
    
    console.log('[Chicken] Died');
  }

  getPosition(): THREE.Vector3 {
    return this.position.clone();
  }

  getRadius(): number {
    return 0.2; // Collision radius for selection
  }

  isAlive(): boolean {
    return !this.isDead;
  }

  setSelected(selected: boolean): void {
    this.isSelected = selected;
  }

  isCurrentlySelected(): boolean {
    return this.isSelected;
  }

  setPlayable(playable: boolean): void {
    this.isPlayable = playable;
  }

  isCurrentlyPlayable(): boolean {
    return this.isPlayable;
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
