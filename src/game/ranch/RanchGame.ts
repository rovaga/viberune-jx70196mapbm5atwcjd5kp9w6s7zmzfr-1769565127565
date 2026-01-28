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
  
  // Track collections per chicken type
  private collectedRegular: number = 0;
  private collectedMilitary: number = 0;
  private collectedDoctor: number = 0;
  private collectedNuclear: number = 0;
  private collectedZombie: number = 0;
  
  // Store initial counts for progress bars
  private initialRegular: number = 0;
  private initialMilitary: number = 0;
  private initialDoctor: number = 0;
  private initialNuclear: number = 0;
  private initialZombie: number = 0;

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
    this.initialMilitary = 5;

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
    this.initialDoctor = 5;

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
    this.initialNuclear = 5;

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
    this.initialZombie = 5;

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
    this.initialRegular = 20;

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
      
      // Create progress bars for each chicken type
      this.collectedChickensUI.appendChild(
        createProgressBar('Pollitos', this.collectedRegular, this.initialRegular, '🐥', '#4CAF50')
      );
      this.collectedChickensUI.appendChild(
        createProgressBar('Militares', this.collectedMilitary, this.initialMilitary, '🪖', '#2d5016')
      );
      this.collectedChickensUI.appendChild(
        createProgressBar('Doctores', this.collectedDoctor, this.initialDoctor, '👨‍⚕️', '#e0e0e0')
      );
      this.collectedChickensUI.appendChild(
        createProgressBar('Nucleares', this.collectedNuclear, this.initialNuclear, '☢️', '#00ff00')
      );
      this.collectedChickensUI.appendChild(
        createProgressBar('Zombies', this.collectedZombie, this.initialZombie, '🧟', '#5a5a3a')
      );
    }
  }

  private checkChickenCollection(): void {
    const beamArea = this.player.getLightBeamArea();
    let totalCollected = 0;
    
    // Check each collectible chicken (regular chickens)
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
        this.collectedRegular++;
        totalCollected++;
        console.log(`[RanchGame] Collected regular chicken! Total regular: ${this.collectedRegular}`);
      }
    }
    
    // Check each army chicken (military, doctor, nuclear, zombie)
    for (let i = this.army.length - 1; i >= 0; i--) {
      const chicken = this.army[i];
      const chickenPos = chicken.getMesh().position;
      
      // Calculate distance from chicken to beam center
      const dx = chickenPos.x - beamArea.center.x;
      const dz = chickenPos.z - beamArea.center.z;
      const distance = Math.sqrt(dx * dx + dz * dz);
      
      // Check if chicken is within the beam radius
      if (distance <= beamArea.radius) {
        // Determine chicken type and update appropriate counter
        if (chicken instanceof MilitaryChicken) {
          this.collectedMilitary++;
          console.log(`[RanchGame] Collected military chicken! Total military: ${this.collectedMilitary}`);
        } else if (chicken instanceof DoctorChicken) {
          this.collectedDoctor++;
          console.log(`[RanchGame] Collected doctor chicken! Total doctor: ${this.collectedDoctor}`);
        } else if (chicken instanceof NuclearChicken) {
          this.collectedNuclear++;
          console.log(`[RanchGame] Collected nuclear chicken! Total nuclear: ${this.collectedNuclear}`);
        } else if (chicken instanceof ZombieChicken) {
          this.collectedZombie++;
          console.log(`[RanchGame] Collected zombie chicken! Total zombie: ${this.collectedZombie}`);
        }
        
        // Collect the chicken
        chicken.dispose();
        this.army.splice(i, 1);
        totalCollected++;
      }
    }
    
    // Update UI and player growth if any chickens were collected
    if (totalCollected > 0) {
      this.updateCollectedChickensUI();
      const totalChickensCollected = this.collectedRegular + this.collectedMilitary + 
                                     this.collectedDoctor + this.collectedNuclear + 
                                     this.collectedZombie;
      this.player.grow(totalChickensCollected);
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
