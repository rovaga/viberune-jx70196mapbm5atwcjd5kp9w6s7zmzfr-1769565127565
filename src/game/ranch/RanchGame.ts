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
import { FreeRangeChicken } from './FreeRangeChicken';
import { Chicken } from './Chicken'; // Base class for pollitos (military, doctor, nuclear, zombie, free range)
import { Egg } from './Egg';

export class RanchGame implements Game {
  private engine: Engine;
  private player: GiantChickenPlayer; // El pollo (gigante) - el personaje jugable
  private livesUI: HTMLElement | null = null;
  private collectedChickensUI: HTMLElement | null = null;
  private army: Chicken[] = []; // Los pollitos (militares, doctores, nucleares, zombies)
  private eggs: Egg[] = []; // Huevos disparados por los pollos militares
  
  // Track collections per pollito type
  private collectedMilitary: number = 0;
  private collectedDoctor: number = 0;
  private collectedNuclear: number = 0;
  private collectedZombie: number = 0;
  private collectedFreeRange: number = 0;
  
  // Store initial counts for progress bars
  private initialMilitary: number = 0;
  private initialDoctor: number = 0;
  private initialNuclear: number = 0;
  private initialZombie: number = 0;
  private initialFreeRange: number = 0;

  constructor(engine: Engine) {
    this.engine = engine;

    // Setup desert lighting (bright, warm sun)
    this.setupDesertLighting();

    // Create desert ground
    this.createDesertGround();

    // Position camera initially
    this.engine.camera.position.set(0, 5, 10);
    this.engine.camera.lookAt(0, 0, 0);

    // Create player (el pollo gigante - el personaje jugable)
    this.player = new GiantChickenPlayer(engine);

    // Create army of pollitos (militares, doctores, nucleares, zombies)
    this.createChickenArmy();

    // Setup UI for lives
    this.setupLivesUI();

    // Setup UI for collected chickens
    this.setupCollectedChickensUI();

    console.log('[RanchGame] Initialized');
  }

  private createChickenArmy(): void {
    // Spawn pollitos militares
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
    this.initialMilitary = 5;

    // Spawn pollitos doctores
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
    this.initialDoctor = 5;

    // Spawn pollitos nucleares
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
    this.initialNuclear = 5;

    // Spawn pollitos zombies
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
    this.initialZombie = 5;

    // Spawn pollitos free range
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2 + Math.PI;
      const radius = 17 + Math.random() * 3;
      const position = new THREE.Vector3(
        Math.cos(angle) * radius,
        0,
        Math.sin(angle) * radius
      );
      this.army.push(new FreeRangeChicken(this.engine, { position }));
    }
    this.initialFreeRange = 5;

    console.log(`[RanchGame] Created army of ${this.army.length} pollitos`);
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
    // Create collected chickens display container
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
    this.collectedChickensUI.style.fontSize = '16px';
    this.collectedChickensUI.style.fontWeight = 'bold';
    this.collectedChickensUI.style.textShadow = '2px 2px 4px rgba(0,0,0,0.8)';
    this.collectedChickensUI.style.zIndex = '1000';
    this.collectedChickensUI.style.display = 'flex';
    this.collectedChickensUI.style.flexDirection = 'column';
    this.collectedChickensUI.style.gap = '10px';
    this.collectedChickensUI.style.minWidth = '300px';
    document.body.appendChild(this.collectedChickensUI);
    this.updateCollectedChickensUI();
  }

  private updateCollectedChickensUI(): void {
    if (this.collectedChickensUI) {
      this.collectedChickensUI.innerHTML = '';
      
      // Helper function to create a progress bar for each chicken type
      const createProgressBar = (
        label: string,
        collected: number,
        total: number,
        emoji: string,
        color: string
      ): HTMLElement => {
        const barContainer = document.createElement('div');
        barContainer.style.display = 'flex';
        barContainer.style.alignItems = 'center';
        barContainer.style.gap = '10px';
        barContainer.style.width = '100%';
        
        const labelSpan = document.createElement('span');
        labelSpan.textContent = `${emoji} ${label}:`;
        labelSpan.style.minWidth = '120px';
        labelSpan.style.fontSize = '14px';
        barContainer.appendChild(labelSpan);
        
        const progressContainer = document.createElement('div');
        progressContainer.style.flex = '1';
        progressContainer.style.height = '20px';
        progressContainer.style.backgroundColor = 'rgba(255, 255, 255, 0.2)';
        progressContainer.style.borderRadius = '10px';
        progressContainer.style.overflow = 'hidden';
        progressContainer.style.position = 'relative';
        
        const progressBar = document.createElement('div');
        const percentage = total > 0 ? (collected / total) * 100 : 0;
        progressBar.style.width = `${percentage}%`;
        progressBar.style.height = '100%';
        progressBar.style.backgroundColor = color;
        progressBar.style.transition = 'width 0.3s ease';
        progressContainer.appendChild(progressBar);
        
        const countSpan = document.createElement('span');
        countSpan.textContent = `${collected}/${total}`;
        countSpan.style.minWidth = '50px';
        countSpan.style.textAlign = 'right';
        countSpan.style.fontSize = '14px';
        
        barContainer.appendChild(progressContainer);
        barContainer.appendChild(countSpan);
        
        return barContainer;
      };
      
      // Create progress bars for each pollito type
      this.collectedChickensUI.appendChild(
        createProgressBar('Pollitos Militares', this.collectedMilitary, this.initialMilitary, '🪖', '#2d5016')
      );
      this.collectedChickensUI.appendChild(
        createProgressBar('Pollitos Doctores', this.collectedDoctor, this.initialDoctor, '👨‍⚕️', '#e0e0e0')
      );
      this.collectedChickensUI.appendChild(
        createProgressBar('Pollitos Nucleares', this.collectedNuclear, this.initialNuclear, '☢️', '#00ff00')
      );
      this.collectedChickensUI.appendChild(
        createProgressBar('Pollitos Zombies', this.collectedZombie, this.initialZombie, '🧟', '#5a5a3a')
      );
      this.collectedChickensUI.appendChild(
        createProgressBar('Pollitos Free Range', this.collectedFreeRange, this.initialFreeRange, '🐓', '#ffd700')
      );
    }
  }

  private checkChickenCollection(): void {
    const beamArea = this.player.getLightBeamArea();
    let totalCollected = 0;
    
    // Check each pollito in the army (militares, doctores, nucleares, zombies)
    for (let i = this.army.length - 1; i >= 0; i--) {
      const pollito = this.army[i];
      const pollitoPos = pollito.getMesh().position;
      
      // Calculate distance from pollito to beam center
      const dx = pollitoPos.x - beamArea.center.x;
      const dz = pollitoPos.z - beamArea.center.z;
      const distance = Math.sqrt(dx * dx + dz * dz);
      
      // Check if pollito is within the beam radius
      if (distance <= beamArea.radius) {
        // Determine pollito type and apply effects
        if (pollito instanceof MilitaryChicken) {
          this.collectedMilitary++;
          console.log(`[RanchGame] Collected pollito militar! Total militares: ${this.collectedMilitary}`);
          // Military chickens do nothing when caught
        } else if (pollito instanceof DoctorChicken) {
          this.collectedDoctor++;
          console.log(`[RanchGame] Collected pollito doctor! Total doctores: ${this.collectedDoctor}`);
          // Doctor chickens give lives
          this.player.addLives(1);
          this.updateLivesUI();
        } else if (pollito instanceof NuclearChicken) {
          this.collectedNuclear++;
          console.log(`[RanchGame] Collected pollito nuclear! Total nucleares: ${this.collectedNuclear}`);
          // Nuclear chickens widen the laser beam
          this.player.modifyBeamRadius(0.2); // Increase beam radius by 20%
        } else if (pollito instanceof ZombieChicken) {
          this.collectedZombie++;
          console.log(`[RanchGame] Collected pollito zombie! Total zombies: ${this.collectedZombie}`);
          // Zombie chickens take lives when caught
          this.player.takeDamage();
          this.updateLivesUI();
        } else if (pollito instanceof FreeRangeChicken) {
          this.collectedFreeRange++;
          console.log(`[RanchGame] Collected pollito free range! Total free range: ${this.collectedFreeRange}`);
          // Free range chickens make the player faster
          this.player.modifySpeed(0.1); // Increase speed by 10%
        }
        
        // Collect the pollito
        pollito.dispose();
        this.army.splice(i, 1);
        totalCollected++;
      }
    }
    
    // Update UI if any pollitos were collected
    if (totalCollected > 0) {
      this.updateCollectedChickensUI();
    }
  }

  update(deltaTime: number): void {
    // Update el pollo (el personaje jugable)
    this.player.update(deltaTime);

    // Update pollitos (militares, doctores, nucleares, zombies)
    for (const pollito of this.army) {
      pollito.update(deltaTime);
    }

    // Make military chickens shoot eggs at player
    this.handleMilitaryChickenShooting(deltaTime);

    // Update eggs
    this.updateEggs(deltaTime);

    // Check for egg collisions with player
    this.checkEggCollisions();

    // Check for pollito collection
    this.checkChickenCollection();
  }

  private handleMilitaryChickenShooting(deltaTime: number): void {
    const playerPosition = this.player.getPosition();

    for (const pollito of this.army) {
      if (pollito instanceof MilitaryChicken) {
        const egg = pollito.tryShoot(playerPosition, deltaTime);
        if (egg) {
          this.eggs.push(egg);
        }
      }
    }
  }

  private updateEggs(deltaTime: number): void {
    for (let i = this.eggs.length - 1; i >= 0; i--) {
      const egg = this.eggs[i];
      egg.update(deltaTime);

      // Remove expired eggs
      if (egg.isExpired()) {
        egg.dispose();
        this.eggs.splice(i, 1);
      }
    }
  }

  private checkEggCollisions(): void {
    const playerPosition = this.player.getPosition();
    const playerRadius = this.player.getRadius();

    for (let i = this.eggs.length - 1; i >= 0; i--) {
      const egg = this.eggs[i];
      const eggPosition = egg.getPosition();
      const eggRadius = egg.getRadius();

      // Check collision with player (GiantChickenPlayer)
      const dx = eggPosition.x - playerPosition.x;
      const dy = eggPosition.y - playerPosition.y;
      const dz = eggPosition.z - playerPosition.z;
      const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);

      if (distance < playerRadius + eggRadius) {
        // Hit player! Take damage
        this.player.takeDamage();
        this.updateLivesUI();

        // Remove egg
        egg.dispose();
        this.eggs.splice(i, 1);

        console.log('[RanchGame] Player hit by egg! Lives remaining:', this.player.getLives());
        continue; // Skip to next egg
      }

      // Check collision with DoctorChicken (chicken in the sky)
      for (let j = this.army.length - 1; j >= 0; j--) {
        const pollito = this.army[j];
        if (pollito instanceof DoctorChicken) {
          // Use mesh position for accurate collision detection (includes floating animation)
          const pollitoMeshPosition = pollito.getMesh().position;
          const pollitoRadius = pollito.getRadius();
          
          // Calculate distance between egg and DoctorChicken
          const eggDx = eggPosition.x - pollitoMeshPosition.x;
          const eggDy = eggPosition.y - pollitoMeshPosition.y;
          const eggDz = eggPosition.z - pollitoMeshPosition.z;
          const eggDistance = Math.sqrt(eggDx * eggDx + eggDy * eggDy + eggDz * eggDz);

          // Check collision (spheres)
          if (eggDistance < pollitoRadius + eggRadius) {
            // Hit DoctorChicken! Remove it
            console.log('[RanchGame] DoctorChicken hit by egg!');
            pollito.dispose();
            this.army.splice(j, 1);
            
            // Update collected count (if needed)
            // Note: DoctorChicken hit by egg doesn't count as collected, just removed
            
            // Remove egg
            egg.dispose();
            this.eggs.splice(i, 1);
            break; // Exit inner loop, continue with next egg
          }
        }
      }
    }
  }

  onResize(width: number, height: number): void {
    // Handle resize if needed
  }

  dispose(): void {
    this.player.dispose();

    // Dispose pollitos (militares, doctores, nucleares, zombies)
    for (const pollito of this.army) {
      pollito.dispose();
    }
    this.army = [];

    // Dispose eggs
    for (const egg of this.eggs) {
      egg.dispose();
    }
    this.eggs = [];

    if (this.livesUI) {
      document.body.removeChild(this.livesUI);
    }

    if (this.collectedChickensUI) {
      document.body.removeChild(this.collectedChickensUI);
    }

    console.log('[RanchGame] Disposed');
  }
}
