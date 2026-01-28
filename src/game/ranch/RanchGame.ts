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

export class RanchGame implements Game {
  private engine: Engine;
  private player: GiantChickenPlayer;
  private livesUI: HTMLElement | null = null;
  private collectedChickensUI: HTMLElement | null = null;
  private army: Chicken[] = [];
  private collectibleChickens: Chicken[] = [];
  private collectedChickens: number = 0;

  constructor(engine: Engine) {
    this.engine = engine;

    // Setup desert lighting (bright, warm sun)
    this.setupDesertLighting();

    // Create desert ground
    this.createDesertGround();

    // Position camera initially
    this.engine.camera.position.set(0, 5, 10);
    this.engine.camera.lookAt(0, 0, 0);

    // Create player (giant chicken)
    this.player = new GiantChickenPlayer(engine);

    // Create army of chickens
    this.createChickenArmy();

    // Create collectible chickens
    this.createCollectibleChickens();

    // Setup UI for lives
    this.setupLivesUI();

    // Setup UI for collected chickens
    this.setupCollectedChickensUI();

    console.log('[RanchGame] Initialized');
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

  private createCollectibleChickens(): void {
    // Spawn regular chickens that can be collected
    for (let i = 0; i < 20; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 5 + Math.random() * 30;
      const position = new THREE.Vector3(
        Math.cos(angle) * radius,
        0,
        Math.sin(angle) * radius
      );
      this.collectibleChickens.push(new Chicken(this.engine, { position }));
    }

    console.log(`[RanchGame] Created ${this.collectibleChickens.length} collectible chickens`);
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

  private setupCollectedChickensUI(): void {
    // Create collected chickens display bar
    this.collectedChickensUI = document.createElement('div');
    this.collectedChickensUI.id = 'collected-chickens-ui';
    this.collectedChickensUI.style.position = 'fixed';
    this.collectedChickensUI.style.bottom = '20px';
    this.collectedChickensUI.style.left = '50%';
    this.collectedChickensUI.style.transform = 'translateX(-50%)';
    this.collectedChickensUI.style.backgroundColor = 'rgba(0, 0, 0, 0.7)';
    this.collectedChickensUI.style.padding = '15px 30px';
    this.collectedChickensUI.style.borderRadius = '10px';
    this.collectedChickensUI.style.color = '#fff';
    this.collectedChickensUI.style.fontSize = '20px';
    this.collectedChickensUI.style.fontWeight = 'bold';
    this.collectedChickensUI.style.textShadow = '2px 2px 4px rgba(0,0,0,0.8)';
    this.collectedChickensUI.style.zIndex = '1000';
    this.collectedChickensUI.style.display = 'flex';
    this.collectedChickensUI.style.alignItems = 'center';
    this.collectedChickensUI.style.gap = '10px';
    document.body.appendChild(this.collectedChickensUI);
    this.updateCollectedChickensUI();
  }

  private updateCollectedChickensUI(): void {
    if (this.collectedChickensUI) {
      // Create visual bar with chicken icons
      const barContent = document.createElement('div');
      barContent.style.display = 'flex';
      barContent.style.alignItems = 'center';
      barContent.style.gap = '5px';
      
      const label = document.createElement('span');
      label.textContent = '🐥 Pollitos:';
      barContent.appendChild(label);
      
      // Show collected chickens as icons
      for (let i = 0; i < this.collectedChickens; i++) {
        const icon = document.createElement('span');
        icon.textContent = '🐥';
        icon.style.fontSize = '24px';
        barContent.appendChild(icon);
      }
      
      // Show count
      const count = document.createElement('span');
      count.textContent = `${this.collectedChickens}`;
      count.style.marginLeft = '10px';
      barContent.appendChild(count);
      
      this.collectedChickensUI.innerHTML = '';
      this.collectedChickensUI.appendChild(barContent);
    }
  }

  private checkChickenCollection(): void {
    const beamArea = this.player.getLightBeamArea();
    
    // Check each collectible chicken
    for (let i = this.collectibleChickens.length - 1; i >= 0; i--) {
      const chicken = this.collectibleChickens[i];
      const chickenPos = chicken.getMesh().position;
      
      // Calculate distance from chicken to beam center
      const dx = chickenPos.x - beamArea.center.x;
      const dz = chickenPos.z - beamArea.center.z;
      const distance = Math.sqrt(dx * dx + dz * dz);
      
      // Check if chicken is within the beam radius
      if (distance <= beamArea.radius) {
        // Collect the chicken
        chicken.dispose();
        this.collectibleChickens.splice(i, 1);
        this.collectedChickens++;
        this.updateCollectedChickensUI();
        
        console.log(`[RanchGame] Collected chicken! Total: ${this.collectedChickens}`);
      }
    }
  }

  private checkArmyChickenRecruitment(): void {
    const beamArea = this.player.getLightBeamArea();
    const playerPosition = this.player.getPosition();
    
    // Check each army chicken
    for (const chicken of this.army) {
      const chickenPos = chicken.getMesh().position;
      
      // Calculate distance from chicken to beam center
      const dx = chickenPos.x - beamArea.center.x;
      const dz = chickenPos.z - beamArea.center.z;
      const distance = Math.sqrt(dx * dx + dz * dz);
      
      // Check if chicken is within the beam radius
      if (distance <= beamArea.radius) {
        // Recruit the chicken to follow the giant chicken
        if (!chicken.getIsFollowing()) {
          chicken.startFollowing(playerPosition);
          console.log(`[RanchGame] Recruited army chicken to follow!`);
        } else {
          // Update follow target to current player position
          chicken.updateFollowTarget(playerPosition);
        }
      } else {
        // If chicken is outside beam and was following, stop following
        if (chicken.getIsFollowing()) {
          // Only stop following if they're far enough away (to prevent flickering)
          if (distance > beamArea.radius * 1.5) {
            chicken.stopFollowing();
            console.log(`[RanchGame] Army chicken stopped following`);
          }
        }
      }
    }
  }

  update(deltaTime: number): void {
    // Update player
    this.player.update(deltaTime);

    // Update army of chickens
    for (const chicken of this.army) {
      chicken.update(deltaTime);
    }

    // Update collectible chickens
    for (const chicken of this.collectibleChickens) {
      chicken.update(deltaTime);
    }

    // Check for chicken collection
    this.checkChickenCollection();

    // Check for army chicken recruitment (el pollo gigante debe comandar)
    this.checkArmyChickenRecruitment();
  }

  onResize(width: number, height: number): void {
    // Handle resize if needed
  }

  dispose(): void {
    this.player.dispose();

    // Dispose army of chickens
    for (const chicken of this.army) {
      chicken.dispose();
    }
    this.army = [];

    // Dispose collectible chickens
    for (const chicken of this.collectibleChickens) {
      chicken.dispose();
    }
    this.collectibleChickens = [];

    if (this.livesUI) {
      document.body.removeChild(this.livesUI);
    }

    if (this.collectedChickensUI) {
      document.body.removeChild(this.collectedChickensUI);
    }

    console.log('[RanchGame] Disposed');
  }
}
