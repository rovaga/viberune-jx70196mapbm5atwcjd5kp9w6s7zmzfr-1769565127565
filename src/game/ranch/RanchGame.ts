/**
 * AI-EDITABLE: Desert Ranch Game Implementation
 *
 * This file contains the main desert ranch game logic.
 */

import * as THREE from 'three';
import type { Engine } from '../../engine/Engine';
import type { Game } from '../../engine/Types';
import { GiantChickenPlayer } from './GiantChickenPlayer';
import { MilitaryChicken } from './MilitaryChicken';
import { DoctorChicken } from './DoctorChicken';
import { NuclearChicken } from './NuclearChicken';
import { ZombieChicken } from './ZombieChicken';
import { Chicken } from './Chicken';
import { Bullet } from './Bullet';

export class RanchGame implements Game {
  private engine: Engine;
  private player: GiantChickenPlayer;
  private livesUI: HTMLElement | null = null;
  private army: Chicken[] = [];
  private bullets: Bullet[] = [];
  private selectedChicken: Chicken | null = null;
  private selectionLight: THREE.SpotLight | null = null;
  private selectionLightHelper: THREE.Mesh | null = null;
  private playableChicken: Chicken | null = null;
  private cameraRotationY: number = 0;
  private cameraRotationX: number = 0.3;
  private lastMouseClick: number = 0;
  private mouseButtonDown: boolean = false;

  constructor(engine: Engine) {
    this.engine = engine;

    // Setup desert lighting (bright, warm sun)
    this.setupDesertLighting();

    // Create desert ground
    this.createDesertGround();

    // Position camera initially (will be updated when chicken is selected)
    this.engine.camera.position.set(0, 5, 10);
    this.engine.camera.lookAt(0, 0, 0);
    
    // Initialize camera rotation
    this.cameraRotationY = Math.PI; // Face forward initially
    this.cameraRotationX = 0.3;

    // Create player (giant chicken)
    this.player = new GiantChickenPlayer(engine);

    // Create army of chickens
    this.createChickenArmy();

    // Setup UI for lives
    this.setupLivesUI();

    // Setup mouse click detection
    this.setupMouseClickDetection();

    console.log('[RanchGame] Initialized');
  }

  private setupMouseClickDetection(): void {
    // Listen for mouse down/up events
    window.addEventListener('mousedown', (e) => {
      if (e.button === 0) { // Left mouse button
        this.mouseButtonDown = true;
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) {
        this.mouseButtonDown = false;
      }
    });
  }

  private createChickenArmy(): void {
    // Spawn military chickens
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2;
      const radius = 5 + Math.random() * 3;
      const position = new THREE.Vector3(
        Math.cos(angle) * radius,
        0,
        Math.sin(angle) * radius
      );
      this.army.push(new MilitaryChicken(this.engine, { position }));
    }

    // Spawn doctor chickens
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2 + Math.PI / 4;
      const radius = 8 + Math.random() * 3;
      const position = new THREE.Vector3(
        Math.cos(angle) * radius,
        0,
        Math.sin(angle) * radius
      );
      this.army.push(new DoctorChicken(this.engine, { position }));
    }

    // Spawn nuclear chickens
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2 + Math.PI / 2;
      const radius = 11 + Math.random() * 3;
      const position = new THREE.Vector3(
        Math.cos(angle) * radius,
        0,
        Math.sin(angle) * radius
      );
      this.army.push(new NuclearChicken(this.engine, { position }));
    }

    // Spawn zombie chickens
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2 + (3 * Math.PI / 4);
      const radius = 14 + Math.random() * 3;
      const position = new THREE.Vector3(
        Math.cos(angle) * radius,
        0,
        Math.sin(angle) * radius
      );
      this.army.push(new ZombieChicken(this.engine, { position }));
    }

    console.log(`[RanchGame] Created army of ${this.army.length} chickens`);
  }

  private setupDesertLighting(): void {
    // Bright ambient light
    const ambient = new THREE.AmbientLight(0xffffff, 0.7);
    this.engine.scene.add(ambient);

    // Bright sun
    const directional = new THREE.DirectionalLight(0xffffff, 1.2);
    directional.position.set(15, 25, 10);
    directional.castShadow = true;
    directional.shadow.camera.left = -60;
    directional.shadow.camera.right = 60;
    directional.shadow.camera.top = 60;
    directional.shadow.camera.bottom = -60;
    directional.shadow.mapSize.width = 2048;
    directional.shadow.mapSize.height = 2048;
    this.engine.scene.add(directional);

    // Blue sky
    this.engine.scene.background = new THREE.Color(0x87ceeb);
    this.engine.scene.fog = new THREE.Fog(0x87ceeb, 30, 100);
  }

  private createDesertGround(): void {
    // Large green grass ground
    const groundGeometry = new THREE.PlaneGeometry(200, 200);
    const groundMaterial = new THREE.MeshStandardMaterial({
      color: 0x4a7c3f, // Green grass color
      roughness: 0.9,
    });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = 0;
    ground.receiveShadow = true;
    this.engine.scene.add(ground);
  }


  private setupLivesUI(): void {
    // Create lives display
    this.livesUI = document.createElement('div');
    this.livesUI.id = 'lives-ui';
    this.livesUI.style.position = 'fixed';
    this.livesUI.style.top = '20px';
    this.livesUI.style.left = '20px';
    this.livesUI.style.color = '#fff';
    this.livesUI.style.fontSize = '24px';
    this.livesUI.style.fontWeight = 'bold';
    this.livesUI.style.textShadow = '2px 2px 4px rgba(0,0,0,0.8)';
    this.livesUI.style.zIndex = '1000';
    document.body.appendChild(this.livesUI);
    this.updateLivesUI();
  }

  private updateLivesUI(): void {
    if (this.livesUI) {
      const lives = this.player.getLives();
      this.livesUI.textContent = `❤️ Vidas: ${lives}`;
      
      if (lives <= 0) {
        this.livesUI.textContent = '💀 ¡Game Over!';
        this.livesUI.style.color = '#ff0000';
      }
    }
  }

  update(deltaTime: number): void {
    // Update player (giant chicken)
    // Skip camera update if a chicken is playable (camera follows playable chicken instead)
    this.player.update(deltaTime, !!this.playableChicken);

    // Check for selection (giant chicken on top of a chicken)
    this.checkSelection();

    // Update bullets
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const bullet = this.bullets[i];
      bullet.update(deltaTime);

      // Check bullet collisions with chickens
      for (const chicken of this.army) {
        if (chicken.isAlive() && bullet.getShooter() !== chicken) {
          const distance = bullet.getPosition().distanceTo(chicken.getPosition());
          if (distance < chicken.getRadius() + 0.1) {
            chicken.takeDamage(1);
            bullet.destroy();
            this.bullets.splice(i, 1);
            break;
          }
        }
      }

      // Remove inactive bullets
      if (!bullet.isActive()) {
        this.bullets.splice(i, 1);
      }
    }

    // Update army of chickens
    for (const chicken of this.army) {
      chicken.update(deltaTime, this.army, this.bullets);
      
      // If playable chicken died, deselect it
      if (chicken === this.playableChicken && !chicken.isAlive()) {
        this.selectedChicken = null;
        this.playableChicken = null;
        console.log('[RanchGame] Playable chicken died, returning control to giant chicken');
      }
    }

    // Handle shooting for playable chicken
    this.handlePlayableShooting();

    // Update camera for playable chicken
    if (this.playableChicken) {
      this.updatePlayableCamera();
    }

    // Update selection light
    this.updateSelectionLight();
  }

  private checkSelection(): void {
    const playerPos = this.player.getPosition();
    let nearestChicken: Chicken | null = null;
    let nearestDistance = Infinity;
    const selectionRadius = 2.0; // Distance threshold for selection

    // Find nearest chicken to giant chicken
    for (const chicken of this.army) {
      if (!chicken.isAlive()) continue;

      const distance = playerPos.distanceTo(chicken.getPosition());
      if (distance < nearestDistance && distance < selectionRadius) {
        // Check if giant chicken is "on top" (vertically aligned)
        const verticalDistance = Math.abs(playerPos.y - chicken.getPosition().y);
        if (verticalDistance < 3.0) { // Allow some vertical tolerance
          nearestDistance = distance;
          nearestChicken = chicken;
        }
      }
    }

    // Select or deselect chicken
    if (nearestChicken && nearestChicken !== this.selectedChicken) {
      // Deselect previous chicken
      if (this.selectedChicken) {
        this.selectedChicken.setSelected(false);
        this.selectedChicken.setPlayable(false);
      }

      // Select new chicken
      this.selectedChicken = nearestChicken;
      this.selectedChicken.setSelected(true);
      this.selectedChicken.setPlayable(true);
      this.playableChicken = this.selectedChicken;

      console.log('[RanchGame] Chicken selected!');
    } else if (!nearestChicken && this.selectedChicken) {
      // Deselect if giant chicken moved away
      this.selectedChicken.setSelected(false);
      this.selectedChicken.setPlayable(false);
      this.selectedChicken = null;
      this.playableChicken = null;
      console.log('[RanchGame] Chicken deselected');
    }
  }

  private updateSelectionLight(): void {
    if (this.selectedChicken && this.selectedChicken.isAlive()) {
      const chickenPos = this.selectedChicken.getPosition();
      
      // Create or update green UFO light
      if (!this.selectionLight) {
        // Create green spotlight (UFO-like)
        this.selectionLight = new THREE.SpotLight(0x00ff00, 2, 10, Math.PI / 6, 0.5, 2);
        this.selectionLight.castShadow = true;
        this.engine.scene.add(this.selectionLight);

        // Create a visible light source (glowing sphere)
        const lightGeometry = new THREE.SphereGeometry(0.3, 16, 16);
        const lightMaterial = new THREE.MeshStandardMaterial({
          color: 0x00ff00,
          emissive: 0x00ff00,
          emissiveIntensity: 1.0,
        });
        this.selectionLightHelper = new THREE.Mesh(lightGeometry, lightMaterial);
        this.engine.scene.add(this.selectionLightHelper);
      }

      // Position light above chicken (UFO position)
      const lightHeight = 3.0;
      this.selectionLight.position.set(
        chickenPos.x,
        chickenPos.y + lightHeight,
        chickenPos.z
      );
      this.selectionLight.target.position.copy(chickenPos);
      this.selectionLight.target.updateMatrixWorld();

      if (this.selectionLightHelper) {
        this.selectionLightHelper.position.set(
          chickenPos.x,
          chickenPos.y + lightHeight,
          chickenPos.z
        );
        
        // Animate pulsing effect
        const pulse = Math.sin(Date.now() * 0.003) * 0.1 + 1.0;
        this.selectionLightHelper.scale.set(pulse, pulse, pulse);
      }
    } else {
      // Remove light if no selection
      if (this.selectionLight) {
        this.engine.scene.remove(this.selectionLight);
        this.selectionLight.dispose();
        this.selectionLight = null;
      }
      if (this.selectionLightHelper) {
        this.engine.scene.remove(this.selectionLightHelper);
        this.selectionLightHelper.geometry.dispose();
        (this.selectionLightHelper.material as THREE.Material).dispose();
        this.selectionLightHelper = null;
      }
    }
  }

  private handlePlayableShooting(): void {
    if (!this.playableChicken || !this.playableChicken.isAlive()) return;

    const now = Date.now();
    
    // Check for mouse click (left button) with cooldown
    if (this.mouseButtonDown && now - this.lastMouseClick > 200) {
      this.lastMouseClick = now;
      
      // Get camera direction for shooting
      const camera = this.engine.camera;
      const direction = new THREE.Vector3();
      camera.getWorldDirection(direction);
      direction.y = 0; // Keep shooting horizontal
      direction.normalize();

      const bullet = this.playableChicken.shoot(direction);
      if (bullet) {
        this.bullets.push(bullet);
      }
    }
  }

  private updatePlayableCamera(): void {
    if (!this.playableChicken || !this.playableChicken.isAlive()) {
      // If playable chicken dies, reset to follow giant chicken
      const playerPos = this.player.getPosition();
      const cameraDistance = 12;
      const cameraHeight = 6;
      const cameraOffset = new THREE.Vector3(
        Math.sin(this.cameraRotationY) * Math.cos(this.cameraRotationX) * cameraDistance,
        Math.sin(this.cameraRotationX) * cameraDistance + cameraHeight,
        Math.cos(this.cameraRotationY) * Math.cos(this.cameraRotationX) * cameraDistance
      );
      this.engine.camera.position.copy(playerPos).add(cameraOffset);
      this.engine.camera.lookAt(playerPos);
      return;
    }

    const input = this.engine.input;
    const mobileInput = this.engine.mobileInput;
    const isMobile = mobileInput.isMobileControlsActive();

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

    // Position camera behind playable chicken
    const chickenPos = this.playableChicken.getPosition();
    const cameraDistance = 5;
    const cameraHeight = 3;

    const cameraOffset = new THREE.Vector3();
    cameraOffset.x =
      Math.sin(this.cameraRotationY) *
      Math.cos(this.cameraRotationX) *
      cameraDistance;
    cameraOffset.y =
      Math.sin(this.cameraRotationX) * cameraDistance + cameraHeight;
    cameraOffset.z =
      Math.cos(this.cameraRotationY) *
      Math.cos(this.cameraRotationX) *
      cameraDistance;

    this.engine.camera.position.copy(chickenPos).add(cameraOffset);
    this.engine.camera.lookAt(chickenPos);
  }

  onResize(width: number, height: number): void {
    // Handle resize if needed
  }

  dispose(): void {
    this.player.dispose();

    // Dispose bullets
    for (const bullet of this.bullets) {
      bullet.dispose();
    }
    this.bullets = [];

    // Dispose selection light
    if (this.selectionLight) {
      this.engine.scene.remove(this.selectionLight);
      this.selectionLight.dispose();
    }
    if (this.selectionLightHelper) {
      this.engine.scene.remove(this.selectionLightHelper);
      this.selectionLightHelper.geometry.dispose();
      (this.selectionLightHelper.material as THREE.Material).dispose();
    }

    // Dispose army of chickens
    for (const chicken of this.army) {
      chicken.dispose();
    }
    this.army = [];

    if (this.livesUI) {
      document.body.removeChild(this.livesUI);
    }

    console.log('[RanchGame] Disposed');
  }
}
