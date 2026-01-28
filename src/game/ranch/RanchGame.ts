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
import { FriedChicken } from './FriedChicken';
import { NutritionistChicken } from './NutritionistChicken';
import { Chicken } from './Chicken'; // Base class for pollitos (military, doctor, nuclear, zombie, free range, fried, nutritionist)
import { Egg } from './Egg';
import { Feather } from './Feather';

export class RanchGame implements Game {
  private engine: Engine;
  private player: GiantChickenPlayer; // El pollo (gigante) - el personaje jugable
  private livesUI: HTMLElement | null = null;
  private collectedChickensUI: HTMLElement | null = null;
  private army: Chicken[] = []; // Los pollitos (militares, doctores, nucleares, zombies, fritos, pelones)
  private eggs: Egg[] = []; // Huevos disparados por los pollos militares
  private feathers: Feather[] = []; // Plumas (no longer used, kept for compatibility)
  
  // Track collections per pollito type
  private collectedMilitary: number = 0;
  private collectedDoctor: number = 0;
  private collectedNuclear: number = 0;
  private collectedZombie: number = 0;
  private collectedFreeRange: number = 0;
  private collectedFried: number = 0;
  private collectedNutritionist: number = 0;
  
  // Store initial counts for progress bars
  private initialMilitary: number = 0;
  private initialDoctor: number = 0;
  private initialNuclear: number = 0;
  private initialZombie: number = 0;
  private initialFreeRange: number = 0;
  private initialFried: number = 0;
  private initialNutritionist: number = 0;

  // Track previous lives to detect when they reach 0
  private previousLives: number = 3;

  // Win tracking
  private wins: number = 0;
  private hasWonThisRound: boolean = false;
  private hasLostThisRound: boolean = false;

  // Game state
  private hasStarted: boolean = false;
  private introOverlay: HTMLElement | null = null;

  constructor(engine: Engine) {
    this.engine = engine;

    // Setup desert lighting (bright, warm sun)
    this.setupDesertLighting();

    // Create desert ground
    this.createDesertGround();

    // Position camera initially
    this.engine.camera.position.set(0, 5, 10);
    this.engine.camera.lookAt(0, 0, 0);

    // Load wins from localStorage BEFORE creating army (needed for unlock logic)
    this.loadWins();

    // Create player (el pollo gigante - el personaje jugable)
    this.player = new GiantChickenPlayer(engine);

    // Create army of pollitos (militares, doctores, nucleares, zombies)
    // This needs wins to be loaded first to determine which chickens to unlock
    this.createChickenArmy();

    // Setup UI for lives
    this.setupLivesUI();

    // Setup UI for collected chickens
    this.setupCollectedChickensUI();

    // Initialize previous lives tracker
    this.previousLives = this.player.getLives();

    // Apply unlocked chicken bonuses
    this.applyUnlockedBonuses();

    // Show intro screen at the start
    this.showIntroScreen();

    console.log('[RanchGame] Initialized');
  }

  private createChickenArmy(): void {
    // Create a function to get player position for escape behavior
    const getPlayerPosition = (): THREE.Vector3 | null => {
      return this.player ? this.player.getPosition() : null;
    };

    // New unlock system:
    // Game 1 (wins = 0): Military (8), Doctor (8), Free Range (8) = 24
    // Game 2 (wins >= 1): Military (8), Doctor (8), Free Range (8), Nuclear (8) = 32
    // Game 3 (wins >= 2): + Zombie (8) = 40
    // Game 4 (wins >= 3): + Fried (8) = 48
    // Game 5 (wins >= 4): + Nutritionist (8) = 56
    const isGame2 = this.wins >= 1;
    const isGame3 = this.wins >= 2;
    const isGame4 = this.wins >= 3;
    const isGame5 = this.wins >= 4;
    
    let totalChickens = 24; // Base: Game 1
    if (isGame2) totalChickens += 8; // + Nuclear
    if (isGame3) totalChickens += 8; // + Zombie
    if (isGame4) totalChickens += 8; // + Fried
    if (isGame5) totalChickens += 8; // + Nutritionist

    // Generate random positions for all chickens to mix them up
    const positions: THREE.Vector3[] = [];
    
    // Generate positions in a wider area (radius 5 to 20)
    for (let i = 0; i < totalChickens; i++) {
      // Random angle and radius for better mixing
      const angle = Math.random() * Math.PI * 2;
      const radius = 5 + Math.random() * 15; // Spread from 5 to 20
      const position = new THREE.Vector3(
        Math.cos(angle) * radius,
        0,
        Math.sin(angle) * radius
      );
      positions.push(position);
    }

    // Shuffle positions to ensure random mixing
    for (let i = positions.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [positions[i], positions[j]] = [positions[j], positions[i]];
    }

    let positionIndex = 0;

    // Reset initial counts
    this.initialMilitary = 0;
    this.initialDoctor = 0;
    this.initialNuclear = 0;
    this.initialZombie = 0;
    this.initialFreeRange = 0;
    this.initialFried = 0;
    this.initialNutritionist = 0;

    // Spawn pollitos based on game number
    // Military chickens are always available (8)
    for (let i = 0; i < 8; i++) {
      this.army.push(new MilitaryChicken(this.engine, { 
        position: positions[positionIndex++], 
        getPlayerPosition 
      }));
    }
    this.initialMilitary = 8;

    // Doctor chickens are always available (8)
    for (let i = 0; i < 8; i++) {
      this.army.push(new DoctorChicken(this.engine, { 
        position: positions[positionIndex++], 
        getPlayerPosition 
      }));
    }
    this.initialDoctor = 8;

    // Free Range chickens are always available (8)
    for (let i = 0; i < 8; i++) {
      this.army.push(new FreeRangeChicken(this.engine, { 
        position: positions[positionIndex++], 
        getPlayerPosition 
      }));
    }
    this.initialFreeRange = 8;

    // Nuclear chickens unlocked in Game 2 (wins >= 1)
    if (isGame2) {
      for (let i = 0; i < 8; i++) {
        this.army.push(new NuclearChicken(this.engine, { 
          position: positions[positionIndex++], 
          getPlayerPosition 
        }));
      }
      this.initialNuclear = 8;
    }

    // Zombie chickens unlocked in Game 3 (wins >= 2)
    if (isGame3) {
      for (let i = 0; i < 8; i++) {
        this.army.push(new ZombieChicken(this.engine, { 
          position: positions[positionIndex++], 
          getPlayerPosition 
        }));
      }
      this.initialZombie = 8;
    }

    // Fried chickens unlocked in Game 4 (wins >= 3)
    if (isGame4) {
      console.log(`[RanchGame] Creating 8 fried chickens for Game 4 (wins: ${this.wins})`);
      for (let i = 0; i < 8; i++) {
        this.army.push(new FriedChicken(this.engine, { 
          position: positions[positionIndex++], 
          getPlayerPosition 
        }));
      }
      this.initialFried = 8;
      console.log(`[RanchGame] Created ${this.initialFried} fried chickens, total army size: ${this.army.length}`);
    } else {
      console.log(`[RanchGame] Fried chickens not unlocked yet (wins: ${this.wins}, need >= 3)`);
    }

    // Nutritionist chickens unlocked in Game 5 (wins >= 4)
    if (isGame5) {
      for (let i = 0; i < 8; i++) {
        this.army.push(new NutritionistChicken(this.engine, { 
          position: positions[positionIndex++], 
          getPlayerPosition
        }));
      }
      this.initialNutritionist = 8;
    }

    const gameNumber = isGame5 ? 5 : isGame4 ? 4 : isGame3 ? 3 : isGame2 ? 2 : 1;
    const unlockedTypes = isGame5 ? 7 : isGame4 ? 6 : isGame3 ? 5 : isGame2 ? 4 : 3;
    console.log(`[RanchGame] Created army of ${this.army.length} pollitos for Game ${gameNumber} (${unlockedTypes} types)`);
  }

  private respawnAllChicks(): void {
    console.log('[RanchGame] Respawning all chicks...');
    
    // Dispose all existing chicks
    for (const pollito of this.army) {
      pollito.dispose();
    }
    this.army = [];

    // Dispose all existing eggs
    for (const egg of this.eggs) {
      egg.dispose();
    }
    this.eggs = [];

    // Dispose all existing feathers
    for (const feather of this.feathers) {
      feather.dispose();
    }
    this.feathers = [];

    // Reset collected counts
    this.collectedMilitary = 0;
    this.collectedDoctor = 0;
    this.collectedNuclear = 0;
    this.collectedZombie = 0;
    this.collectedFreeRange = 0;
    this.collectedFried = 0;
    this.collectedNutritionist = 0;

    // Reset player multipliers
    this.player.resetMultipliers();

    // Reset size bonus and reapply unlocked bonuses
    this.player.resetSizeBonus();
    this.applyUnlockedBonuses();

    // Reset win/loss flags for new round
    this.hasWonThisRound = false;
    this.hasLostThisRound = false;

    // Reset game started flag to show intro again
    this.hasStarted = false;

    // Give player 3 lives again
    this.player.setLives(3);

    // Respawn all chicks
    this.createChickenArmy();

    // Update UI
    this.updateLivesUI();
    this.updateCollectedChickensUI();

    // Show intro screen again for new round
    this.showIntroScreen();

    console.log('[RanchGame] All chicks respawned!');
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
    // Hide initially until game starts
    this.livesUI.style.display = this.hasStarted ? 'block' : 'none';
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
    this.collectedChickensUI.style.display = this.hasStarted ? 'flex' : 'none';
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
      
      // Create progress bars only for unlocked pollito types
      // Military chickens are always available (Game 1 and Game 2)
      if (this.initialMilitary > 0) {
        this.collectedChickensUI.appendChild(
          createProgressBar('Pollitos Militares', this.collectedMilitary, this.initialMilitary, '🪖', '#2d5016')
        );
      }
      
      // Doctor chickens are always available (Game 1 and Game 2)
      if (this.initialDoctor > 0) {
        this.collectedChickensUI.appendChild(
          createProgressBar('Pollitos Doctores', this.collectedDoctor, this.initialDoctor, '👨‍⚕️', '#e0e0e0')
        );
      }
      
      // Free Range chickens are always available (Game 1 and Game 2)
      if (this.initialFreeRange > 0) {
        this.collectedChickensUI.appendChild(
          createProgressBar('Pollitos Free Range', this.collectedFreeRange, this.initialFreeRange, '🐓', '#ffd700')
        );
      }
      
      // Nuclear chickens unlocked in Game 2 (wins >= 1)
      if (this.initialNuclear > 0) {
        this.collectedChickensUI.appendChild(
          createProgressBar('Pollitos Nucleares', this.collectedNuclear, this.initialNuclear, '☢️', '#00ff00')
        );
      }
      
      // Zombie chickens unlocked in Game 3 (wins >= 2)
      if (this.initialZombie > 0) {
        this.collectedChickensUI.appendChild(
          createProgressBar('Pollitos Zombies', this.collectedZombie, this.initialZombie, '🧟', '#4a5a3a')
        );
      }
      
      // Fried chickens unlocked in Game 4 (wins >= 3)
      if (this.initialFried > 0) {
        this.collectedChickensUI.appendChild(
          createProgressBar('Pollitos Fritos', this.collectedFried, this.initialFried, '🍗', '#d4a574')
        );
      }
      
      // Nutritionist chickens unlocked in Game 5 (wins >= 4)
      if (this.initialNutritionist > 0) {
        this.collectedChickensUI.appendChild(
          createProgressBar('Pollitos Nutriólogos', this.collectedNutritionist, this.initialNutritionist, '🥗', '#4caf50')
        );
      }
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
          this.player.modifyBeamRadius(0.1); // Increase beam radius by 10%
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
        } else if (pollito instanceof FriedChicken) {
          this.collectedFried++;
          console.log(`[RanchGame] Collected pollito frito! Total fritos: ${this.collectedFried}`);
          // Fried chickens make the player 10% bigger
          this.player.applySizeBonus(0.1); // Increase size by 10%
        } else if (pollito instanceof NutritionistChicken) {
          this.collectedNutritionist++;
          console.log(`[RanchGame] Collected pollito nutriólogo! Total nutriólogos: ${this.collectedNutritionist}`);
          // Nutritionist chickens make the player 15% smaller
          this.player.applySizeBonus(-0.15); // Reduce size by 15%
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

  private checkWinCondition(): void {
    // Check if all chickens have been collected
    if (this.army.length === 0 && !this.hasWonThisRound) {
      this.hasWonThisRound = true;
      this.handleWin();
    }
  }

  private handleWin(): void {
    console.log('[RanchGame] All chickens collected! Game won!');
    
    // Increment wins
    this.wins++;
    this.saveWins();

    // Show win message and unlock notification
    this.showWinMessage();

    // Respawn all chicks for next round (bonuses will be reapplied in respawnAllChicks)
    setTimeout(() => {
      this.respawnAllChicks();
    }, 3000); // Wait 3 seconds before respawning
  }

  private handleGameOver(): void {
    console.log('[RanchGame] Game over! Resetting to level 1...');
    
    // Show game over message
    this.showGameOverMessage();

    // Reset wins to 0 to go back to level 1
    this.wins = 0;
    this.saveWins();

    // Respawn all chicks after showing message (will reset to level 1)
    setTimeout(() => {
      this.respawnAllChicks();
    }, 3000); // Wait 3 seconds before respawning
  }

  private showWinMessage(): void {
    // Create win message overlay with consistent size and format
    const winOverlay = document.createElement('div');
    winOverlay.style.position = 'fixed';
    winOverlay.style.top = '0';
    winOverlay.style.left = '0';
    winOverlay.style.width = '100%';
    winOverlay.style.height = '100%';
    winOverlay.style.backgroundColor = 'rgba(0, 0, 0, 0.95)';
    winOverlay.style.display = 'flex';
    winOverlay.style.flexDirection = 'column';
    winOverlay.style.justifyContent = 'center';
    winOverlay.style.alignItems = 'center';
    winOverlay.style.zIndex = '2000';
    winOverlay.style.color = '#fff';
    winOverlay.style.fontFamily = 'Arial, sans-serif';

    // Create content container with fixed size
    const contentContainer = document.createElement('div');
    contentContainer.style.maxWidth = '700px';
    contentContainer.style.padding = '40px';
    contentContainer.style.textAlign = 'center';
    contentContainer.style.backgroundColor = 'rgba(0, 0, 0, 0.9)';
    contentContainer.style.borderRadius = '20px';
    contentContainer.style.border = '3px solid #ffd700';
    contentContainer.style.boxShadow = '0 0 30px rgba(255, 215, 0, 0.5)';

    // Congratulations title
    const title = document.createElement('h1');
    title.textContent = '🎉 ¡Victoria! 🎉';
    title.style.fontSize = '48px';
    title.style.marginBottom = '10px';
    title.style.color = '#ffd700';
    title.style.textShadow = '2px 2px 4px rgba(0,0,0,0.8)';
    contentContainer.appendChild(title);

    // Subtitle
    const subtitle = document.createElement('h2');
    subtitle.textContent = 'Has atrapado todos los pollos!';
    subtitle.style.fontSize = '32px';
    subtitle.style.marginBottom = '30px';
    subtitle.style.color = '#fff';
    subtitle.style.textShadow = '2px 2px 4px rgba(0,0,0,0.8)';
    contentContainer.appendChild(subtitle);

    // Check for unlocks - Note: this.wins was just incremented in handleWin(), so it's the new count
    let unlockedChicken: { emoji: string; name: string; description: string; type: string } | null = null;
    
    if (this.wins === 1) {
      unlockedChicken = {
        emoji: '☢️',
        name: 'Pollitos Nucleares',
        description: 'Aumentan el rasho láser en 10%',
        type: 'nuclear'
      };
    } else if (this.wins === 2) {
      unlockedChicken = {
        emoji: '🧟',
        name: 'Pollitos Zombies',
        description: 'Te quitan una vida cuando los atrapas',
        type: 'zombie'
      };
    } else if (this.wins === 3) {
      unlockedChicken = {
        emoji: '🍗',
        name: 'Pollitos Fritos',
        description: 'Te hacen 10% más grande cuando los atrapas',
        type: 'fried'
      };
    } else if (this.wins === 4) {
      unlockedChicken = {
        emoji: '🥗',
        name: 'Pollitos Nutriólogos',
        description: 'Te hacen 15% más chico cuando los atrapas',
        type: 'nutritionist'
      };
    }

    // Show unlocked chicken information if there is one
    if (unlockedChicken) {
      // Unlock label
      const unlockLabel = document.createElement('div');
      unlockLabel.textContent = '✨ ¡Nuevo Pollito Desbloqueado! ✨';
      unlockLabel.style.fontSize = '28px';
      unlockLabel.style.marginBottom = '20px';
      unlockLabel.style.color = '#ffd700';
      unlockLabel.style.textShadow = '2px 2px 4px rgba(0,0,0,0.8)';
      contentContainer.appendChild(unlockLabel);

      // Create chicken description with preview image (same format as intro screen)
      const chickenDiv = document.createElement('div');
      chickenDiv.style.backgroundColor = 'rgba(255, 255, 255, 0.1)';
      chickenDiv.style.padding = '15px 20px';
      chickenDiv.style.borderRadius = '10px';
      chickenDiv.style.border = '2px solid rgba(255, 255, 255, 0.2)';
      chickenDiv.style.display = 'flex';
      chickenDiv.style.alignItems = 'center';
      chickenDiv.style.gap = '15px';
      chickenDiv.style.marginBottom = '20px';

      // Create preview image container
      const previewContainer = document.createElement('div');
      previewContainer.style.flexShrink = '0';
      previewContainer.style.width = '100px';
      previewContainer.style.height = '100px';
      previewContainer.style.display = 'flex';
      previewContainer.style.alignItems = 'center';
      previewContainer.style.justifyContent = 'center';
      previewContainer.style.backgroundColor = 'rgba(0, 0, 0, 0.3)';
      previewContainer.style.borderRadius = '8px';
      previewContainer.style.border = '2px solid rgba(255, 255, 255, 0.2)';

      // Create preview canvas with error handling
      try {
        const previewCanvas = this.createChickenPreview(unlockedChicken.type);
        previewCanvas.style.width = '100%';
        previewCanvas.style.height = '100%';
        previewCanvas.style.objectFit = 'contain';
        previewContainer.appendChild(previewCanvas);
      } catch (error) {
        console.error(`[RanchGame] Error creating preview for ${unlockedChicken.type}:`, error);
        // Add fallback emoji or placeholder
        const fallback = document.createElement('div');
        fallback.textContent = unlockedChicken.emoji;
        fallback.style.fontSize = '48px';
        previewContainer.appendChild(fallback);
      }
      chickenDiv.appendChild(previewContainer);

      // Create text container
      const textContainer = document.createElement('div');
      textContainer.style.flex = '1';
      textContainer.style.textAlign = 'left';

      const nameDiv = document.createElement('div');
      nameDiv.style.fontSize = '24px';
      nameDiv.style.fontWeight = 'bold';
      nameDiv.style.marginBottom = '8px';
      nameDiv.style.color = '#ffd700';
      nameDiv.textContent = `${unlockedChicken.emoji} ${unlockedChicken.name}`;
      textContainer.appendChild(nameDiv);

      const descriptionDiv = document.createElement('div');
      descriptionDiv.style.fontSize = '18px';
      descriptionDiv.style.color = '#fff';
      descriptionDiv.textContent = `Poder: ${unlockedChicken.description}`;
      textContainer.appendChild(descriptionDiv);

      chickenDiv.appendChild(textContainer);
      contentContainer.appendChild(chickenDiv);
    } else if (this.wins > 4) {
      // Show total wins for levels beyond 4
      const winsLabel = document.createElement('div');
      winsLabel.textContent = `Total de victorias: ${this.wins}`;
      winsLabel.style.fontSize = '24px';
      winsLabel.style.marginTop = '20px';
      winsLabel.style.color = '#ffd700';
      contentContainer.appendChild(winsLabel);
    }

    winOverlay.appendChild(contentContainer);
    document.body.appendChild(winOverlay);

    // Remove overlay after 3 seconds
    setTimeout(() => {
      if (winOverlay.parentNode) {
        document.body.removeChild(winOverlay);
      }
    }, 3000);
  }

  private showGameOverMessage(): void {
    // Create game over message overlay
    const gameOverOverlay = document.createElement('div');
    gameOverOverlay.style.position = 'fixed';
    gameOverOverlay.style.top = '50%';
    gameOverOverlay.style.left = '50%';
    gameOverOverlay.style.transform = 'translate(-50%, -50%)';
    gameOverOverlay.style.backgroundColor = 'rgba(0, 0, 0, 0.9)';
    gameOverOverlay.style.padding = '40px 60px';
    gameOverOverlay.style.borderRadius = '20px';
    gameOverOverlay.style.color = '#fff';
    gameOverOverlay.style.fontSize = '32px';
    gameOverOverlay.style.fontWeight = 'bold';
    gameOverOverlay.style.textAlign = 'center';
    gameOverOverlay.style.zIndex = '2000';
    gameOverOverlay.style.boxShadow = '0 0 30px rgba(255, 0, 0, 0.5)';
    gameOverOverlay.style.border = '3px solid #ff0000';

    const message = `💀 ¡Perdiste! 💀\n\nSe te acabaron las vidas.\n\nVolviendo al Nivel 1...`;

    gameOverOverlay.textContent = message;
    gameOverOverlay.style.whiteSpace = 'pre-line';
    document.body.appendChild(gameOverOverlay);

    // Remove overlay after 3 seconds
    setTimeout(() => {
      if (gameOverOverlay.parentNode) {
        document.body.removeChild(gameOverOverlay);
      }
    }, 3000);
  }

  private loadWins(): void {
    try {
      const savedWins = localStorage.getItem('ranchGame_wins');
      if (savedWins) {
        this.wins = parseInt(savedWins, 10) || 0;
        console.log(`[RanchGame] Loaded ${this.wins} wins from localStorage`);
      }
    } catch (error) {
      console.warn('[RanchGame] Failed to load wins from localStorage:', error);
      this.wins = 0;
    }
  }

  private saveWins(): void {
    try {
      localStorage.setItem('ranchGame_wins', this.wins.toString());
      console.log(`[RanchGame] Saved ${this.wins} wins to localStorage`);
    } catch (error) {
      console.warn('[RanchGame] Failed to save wins to localStorage:', error);
    }
  }

  private applyUnlockedBonuses(): void {
    // Size bonuses removed - chicken should not change size after victories
    // Game 2 (wins >= 1): Nuclear chickens unlocked
    // No size bonus applied
  }

  /**
   * Creates a preview canvas of a chicken type for display in the intro screen
   */
  private createChickenPreview(chickenType: string): HTMLCanvasElement {
    try {
      // Create chicken instance based on type (positioned far away from main scene)
      // Position it at a location that won't interfere with the game
      const position = new THREE.Vector3(1000, 0, 1000);
      let chicken: Chicken | null = null;
      
      switch (chickenType) {
        case 'military':
          chicken = new MilitaryChicken(this.engine, { position });
          break;
        case 'doctor':
          chicken = new DoctorChicken(this.engine, { position });
          break;
        case 'freeRange':
          chicken = new FreeRangeChicken(this.engine, { position });
          break;
        case 'nuclear':
          chicken = new NuclearChicken(this.engine, { position });
          break;
        case 'zombie':
          chicken = new ZombieChicken(this.engine, { position });
          break;
        case 'fried':
          chicken = new FriedChicken(this.engine, { position });
          break;
        case 'nutritionist':
          chicken = new NutritionistChicken(this.engine, { position });
          break;
      }
      
      if (!chicken) {
        // Fallback: create a simple canvas
        return this.createFallbackCanvas();
      }
      
      // Get the chicken mesh
      const chickenMesh = chicken.getMesh();
      
      // Create a temporary scene for preview
      const previewScene = new THREE.Scene();
      previewScene.background = new THREE.Color(0x1a1a1a); // Dark background
      
      // Setup lighting
      const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
      previewScene.add(ambientLight);
      
      const directionalLight = new THREE.DirectionalLight(0xffffff, 0.6);
      directionalLight.position.set(5, 10, 5);
      directionalLight.castShadow = false; // Disable shadows for preview to avoid issues
      previewScene.add(directionalLight);
      
      // Temporarily move the chicken mesh to preview scene for rendering
      // Store original parent and position
      const originalParent = chickenMesh.parent;
      const originalPosition = chickenMesh.position.clone();
      const originalRotation = chickenMesh.rotation.clone();
      const originalScale = chickenMesh.scale.clone();
      
      // Reset mesh transform for preview
      chickenMesh.position.set(0, 0, 0);
      chickenMesh.rotation.set(0, Math.PI / 4, 0); // Slight angle for better view
      chickenMesh.scale.set(1, 1, 1); // Reset scale to compute bounding box correctly
      
      // Move mesh to preview scene
      if (originalParent) {
        originalParent.remove(chickenMesh);
      }
      previewScene.add(chickenMesh);
      
      // Compute bounding box to center the chicken properly
      const box = new THREE.Box3().setFromObject(chickenMesh);
      const center = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      
      // Check if bounding box is valid
      if (size.x === 0 && size.y === 0 && size.z === 0) {
        // Invalid bounding box, restore mesh and return fallback
        previewScene.remove(chickenMesh);
        chickenMesh.position.copy(originalPosition);
        chickenMesh.rotation.copy(originalRotation);
        chickenMesh.scale.copy(originalScale);
        if (originalParent) {
          originalParent.add(chickenMesh);
        } else {
          this.engine.scene.add(chickenMesh);
        }
        chicken.dispose();
        return this.createFallbackCanvas();
      }
      
      // Center the chicken at origin
      chickenMesh.position.sub(center);
      
      // Create camera
      const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
      
      // Calculate camera distance to fit the entire chicken
      // Use the largest dimension to ensure everything fits
      const maxDim = Math.max(size.x, size.y, size.z);
      const distance = maxDim > 0 ? maxDim * 2.5 : 5; // Add padding, fallback to 5 if invalid
      
      // Position camera to view the chicken from slightly above and in front
      camera.position.set(distance * 0.3, distance * 0.4, distance);
      camera.lookAt(0, 0, 0); // Look at the centered chicken
      
      // Create renderer
      const canvas = document.createElement('canvas');
      canvas.width = 128;
      canvas.height = 128;
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
      renderer.setSize(128, 128);
      renderer.shadowMap.enabled = false; // Disable shadows for preview
      
      // Render the preview
      renderer.render(previewScene, camera);
      
      // Move mesh back to original position, rotation, scale and parent before disposing
      previewScene.remove(chickenMesh);
      chickenMesh.position.copy(originalPosition);
      chickenMesh.rotation.copy(originalRotation);
      chickenMesh.scale.copy(originalScale);
      if (originalParent) {
        originalParent.add(chickenMesh);
      } else {
        this.engine.scene.add(chickenMesh);
      }
      
      // Dispose the temporary chicken instance (this will remove it from main scene)
      chicken.dispose();
      
      // Dispose renderer
      renderer.dispose();
      
      return canvas;
    } catch (error) {
      console.error(`[RanchGame] Error creating chicken preview for type "${chickenType}":`, error);
      // Return fallback canvas on any error
      return this.createFallbackCanvas();
    }
  }

  /**
   * Creates a fallback canvas when preview creation fails
   */
  private createFallbackCanvas(): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#666';
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#fff';
      ctx.font = '16px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('?', 64, 64);
    }
    return canvas;
  }

  private showIntroScreen(): void {
    try {
      // Remove existing intro overlay if present
      if (this.introOverlay && this.introOverlay.parentNode) {
        document.body.removeChild(this.introOverlay);
      }

      // Determine which chickens are available in this level
      const isGame2 = this.wins >= 1;
      const isGame3 = this.wins >= 2;
      const isGame4 = this.wins >= 3;
      const isGame5 = this.wins >= 4;
      const gameNumber = isGame5 ? 5 : isGame4 ? 4 : isGame3 ? 3 : isGame2 ? 2 : 1;

      // Create intro overlay
      this.introOverlay = document.createElement('div');
      this.introOverlay.style.position = 'fixed';
      this.introOverlay.style.top = '0';
      this.introOverlay.style.left = '0';
      this.introOverlay.style.width = '100%';
      this.introOverlay.style.height = '100%';
      this.introOverlay.style.backgroundColor = 'rgba(0, 0, 0, 0.95)';
      this.introOverlay.style.display = 'flex';
      this.introOverlay.style.flexDirection = 'column';
      this.introOverlay.style.justifyContent = 'flex-start';
      this.introOverlay.style.alignItems = 'center';
      this.introOverlay.style.overflowY = 'auto';
      this.introOverlay.style.zIndex = '3000';
      this.introOverlay.style.color = '#fff';
      this.introOverlay.style.fontFamily = 'Arial, sans-serif';

    // Create content container
    const contentContainer = document.createElement('div');
    contentContainer.style.maxWidth = '700px';
    contentContainer.style.padding = '40px';
    contentContainer.style.textAlign = 'center';
    contentContainer.style.marginTop = 'auto';
    contentContainer.style.marginBottom = 'auto';

    // Title
    const title = document.createElement('h1');
    title.textContent = `Nivel ${gameNumber}`;
    title.style.fontSize = '48px';
    title.style.marginBottom = '10px';
    title.style.color = '#ffd700';
    title.style.textShadow = '2px 2px 4px rgba(0,0,0,0.8)';
    contentContainer.appendChild(title);

    // Subtitle
    const subtitle = document.createElement('h2');
    subtitle.textContent = 'Pollitos en este nivel:';
    subtitle.style.fontSize = '32px';
    subtitle.style.marginBottom = '30px';
    subtitle.style.color = '#fff';
    subtitle.style.textShadow = '2px 2px 4px rgba(0,0,0,0.8)';
    contentContainer.appendChild(subtitle);

    // Chicken descriptions container
    const chickensContainer = document.createElement('div');
    chickensContainer.style.display = 'flex';
    chickensContainer.style.flexDirection = 'column';
    chickensContainer.style.gap = '20px';
    chickensContainer.style.marginBottom = '40px';
    chickensContainer.style.textAlign = 'left';

    // Helper function to create chicken description with preview image
    const createChickenDescription = (
      emoji: string,
      name: string,
      power: string,
      count: number,
      chickenType: string
    ): HTMLElement => {
      const chickenDiv = document.createElement('div');
      chickenDiv.style.backgroundColor = 'rgba(255, 255, 255, 0.1)';
      chickenDiv.style.padding = '15px 20px';
      chickenDiv.style.borderRadius = '10px';
      chickenDiv.style.border = '2px solid rgba(255, 255, 255, 0.2)';
      chickenDiv.style.display = 'flex';
      chickenDiv.style.alignItems = 'center';
      chickenDiv.style.gap = '15px';

      // Create preview image container
      const previewContainer = document.createElement('div');
      previewContainer.style.flexShrink = '0';
      previewContainer.style.width = '100px';
      previewContainer.style.height = '100px';
      previewContainer.style.display = 'flex';
      previewContainer.style.alignItems = 'center';
      previewContainer.style.justifyContent = 'center';
      previewContainer.style.backgroundColor = 'rgba(0, 0, 0, 0.3)';
      previewContainer.style.borderRadius = '8px';
      previewContainer.style.border = '2px solid rgba(255, 255, 255, 0.2)';

      // Create preview canvas with error handling
      try {
        const previewCanvas = this.createChickenPreview(chickenType);
        previewCanvas.style.width = '100%';
        previewCanvas.style.height = '100%';
        previewCanvas.style.objectFit = 'contain';
        previewContainer.appendChild(previewCanvas);
      } catch (error) {
        console.error(`[RanchGame] Error creating preview for ${chickenType}:`, error);
        // Add fallback emoji or placeholder
        const fallback = document.createElement('div');
        fallback.textContent = emoji;
        fallback.style.fontSize = '48px';
        previewContainer.appendChild(fallback);
      }
      chickenDiv.appendChild(previewContainer);

      // Create text container
      const textContainer = document.createElement('div');
      textContainer.style.flex = '1';

      const nameDiv = document.createElement('div');
      nameDiv.style.fontSize = '24px';
      nameDiv.style.fontWeight = 'bold';
      nameDiv.style.marginBottom = '8px';
      nameDiv.style.color = '#ffd700';
      nameDiv.textContent = `${emoji} ${name} (x${count})`;
      textContainer.appendChild(nameDiv);

      const powerDiv = document.createElement('div');
      powerDiv.style.fontSize = '18px';
      powerDiv.style.color = '#fff';
      powerDiv.textContent = `Poder: ${power}`;
      textContainer.appendChild(powerDiv);

      chickenDiv.appendChild(textContainer);

      return chickenDiv;
    };

    // Determine which chicken is the newest unlocked and show it first
    // The newest unlocked chicken is the one that was unlocked in the current game level
    // Game 5 (wins >= 4): Bald is newest
    // Game 4 (wins >= 3): Fried is newest
    // Game 3 (wins >= 2): Zombie is newest
    // Game 2 (wins >= 1): Nuclear is newest
    // Game 1: No new unlocks, show in default order

    // Track which chickens we've added to avoid duplicates
    const addedChickens = new Set<string>();

    // Show newest unlocked chicken first
    if (isGame5 && this.initialNutritionist > 0) {
      // Nutritionist chickens are newest in Game 5
      chickensContainer.appendChild(
        createChickenDescription(
          '🥗',
          'Pollitos Nutriólogos',
          'Te hacen 15% más chico cuando los atrapas',
          this.initialNutritionist,
          'nutritionist'
        )
      );
      addedChickens.add('nutritionist');
    } else if (isGame4 && this.initialFried > 0) {
      // Fried chickens are newest in Game 4
      chickensContainer.appendChild(
        createChickenDescription(
          '🍗',
          'Pollitos Fritos',
          'Te hacen 10% más grande cuando los atrapas',
          this.initialFried,
          'fried'
        )
      );
      addedChickens.add('fried');
    } else if (isGame3 && this.initialZombie > 0) {
      // Zombie chickens are newest in Game 3
      chickensContainer.appendChild(
        createChickenDescription(
          '🧟',
          'Pollitos Zombies',
          'Te quitan una vida cuando los atrapas',
          this.initialZombie,
          'zombie'
        )
      );
      addedChickens.add('zombie');
    } else if (isGame2 && this.initialNuclear > 0) {
      // Nuclear chickens are newest in Game 2
      chickensContainer.appendChild(
        createChickenDescription(
          '☢️',
          'Pollitos Nucleares',
          'Aumentan el rasho láser en 10%',
          this.initialNuclear,
          'nuclear'
        )
      );
      addedChickens.add('nuclear');
    }

    // Always show Military chickens
    chickensContainer.appendChild(
      createChickenDescription(
        '🪖',
        'Pollitos Militares',
        'Disparan huevos que te quitan vida',
        this.initialMilitary,
        'military'
      )
    );

    // Always show Doctor chickens
    chickensContainer.appendChild(
      createChickenDescription(
        '👨‍⚕️',
        'Pollitos Doctores',
        'Te dan +1 vida cuando los atrapas',
        this.initialDoctor,
        'doctor'
      )
    );

    // Always show Free Range chickens
    chickensContainer.appendChild(
      createChickenDescription(
        '🐓',
        'Pollitos Free Range',
        'Aumentan tu velocidad en 10%',
        this.initialFreeRange,
        'freeRange'
      )
    );

    // Show other unlocked chickens (if not already added as newest)
    if (this.initialNuclear > 0 && !addedChickens.has('nuclear')) {
      chickensContainer.appendChild(
        createChickenDescription(
          '☢️',
          'Pollitos Nucleares',
          'Aumentan el rasho láser en 10%',
          this.initialNuclear,
          'nuclear'
        )
      );
    }

    if (this.initialZombie > 0 && !addedChickens.has('zombie')) {
      chickensContainer.appendChild(
        createChickenDescription(
          '🧟',
          'Pollitos Zombies',
          'Te quitan una vida cuando los atrapas',
          this.initialZombie,
          'zombie'
        )
      );
    }

    if (this.initialFried > 0 && !addedChickens.has('fried')) {
      chickensContainer.appendChild(
        createChickenDescription(
          '🍗',
          'Pollitos Fritos',
          'Te hacen 10% más grande cuando los atrapas',
          this.initialFried,
          'fried'
        )
      );
    }

    if (this.initialNutritionist > 0 && !addedChickens.has('nutritionist')) {
      chickensContainer.appendChild(
        createChickenDescription(
          '🥗',
          'Pollitos Nutriólogos',
          'Te hacen 15% más chico cuando los atrapas',
          this.initialNutritionist,
          'nutritionist'
        )
      );
    }

    contentContainer.appendChild(chickensContainer);

    // Start button
    const startButton = document.createElement('button');
    startButton.textContent = 'Comenzar';
    startButton.style.fontSize = '28px';
    startButton.style.padding = '15px 50px';
    startButton.style.backgroundColor = '#4CAF50';
    startButton.style.color = '#fff';
    startButton.style.border = 'none';
    startButton.style.borderRadius = '10px';
    startButton.style.cursor = 'pointer';
    startButton.style.fontWeight = 'bold';
    startButton.style.boxShadow = '0 4px 8px rgba(0,0,0,0.3)';
    startButton.style.transition = 'all 0.3s ease';

    // Button hover effects
    startButton.addEventListener('mouseenter', () => {
      startButton.style.backgroundColor = '#45a049';
      startButton.style.transform = 'scale(1.05)';
    });
    startButton.addEventListener('mouseleave', () => {
      startButton.style.backgroundColor = '#4CAF50';
      startButton.style.transform = 'scale(1)';
    });

    // Start button click handler
    startButton.addEventListener('click', () => {
      this.hasStarted = true;
      if (this.introOverlay && this.introOverlay.parentNode) {
        document.body.removeChild(this.introOverlay);
        this.introOverlay = null;
      }
      // Show UI elements
      if (this.livesUI) {
        this.livesUI.style.display = 'block';
      }
      if (this.collectedChickensUI) {
        this.collectedChickensUI.style.display = 'flex';
      }
    });

    contentContainer.appendChild(startButton);

    this.introOverlay.appendChild(contentContainer);
    document.body.appendChild(this.introOverlay);
    } catch (error) {
      console.error('[RanchGame] Error showing intro screen:', error);
      // Ensure overlay is still shown even if there's an error
      if (this.introOverlay && !this.introOverlay.parentNode) {
        document.body.appendChild(this.introOverlay);
      }
      // If overlay creation failed completely, create a minimal one
      if (!this.introOverlay) {
        this.introOverlay = document.createElement('div');
        this.introOverlay.style.position = 'fixed';
        this.introOverlay.style.top = '0';
        this.introOverlay.style.left = '0';
        this.introOverlay.style.width = '100%';
        this.introOverlay.style.height = '100%';
        this.introOverlay.style.backgroundColor = 'rgba(0, 0, 0, 0.95)';
        this.introOverlay.style.display = 'flex';
        this.introOverlay.style.flexDirection = 'column';
        this.introOverlay.style.justifyContent = 'flex-start';
        this.introOverlay.style.alignItems = 'center';
        this.introOverlay.style.overflowY = 'auto';
        this.introOverlay.style.zIndex = '3000';
        this.introOverlay.style.color = '#fff';
        
        // Create container for error message and button
        const errorContainer = document.createElement('div');
        errorContainer.style.display = 'flex';
        errorContainer.style.flexDirection = 'column';
        errorContainer.style.alignItems = 'center';
        errorContainer.style.justifyContent = 'center';
        errorContainer.style.marginTop = 'auto';
        errorContainer.style.marginBottom = 'auto';
        errorContainer.style.padding = '40px';
        
        const errorMsg = document.createElement('div');
        errorMsg.textContent = 'Error al cargar la pantalla de introducción. Presiona "Comenzar" para jugar.';
        errorMsg.style.fontSize = '24px';
        errorMsg.style.marginBottom = '20px';
        errorMsg.style.textAlign = 'center';
        
        const startButton = document.createElement('button');
        startButton.textContent = 'Comenzar';
        startButton.style.fontSize = '28px';
        startButton.style.padding = '15px 50px';
        startButton.style.backgroundColor = '#4CAF50';
        startButton.style.color = '#fff';
        startButton.style.border = 'none';
        startButton.style.borderRadius = '10px';
        startButton.style.cursor = 'pointer';
        startButton.style.fontWeight = 'bold';
        startButton.style.boxShadow = '0 4px 8px rgba(0,0,0,0.3)';
        startButton.style.transition = 'all 0.3s ease';
        startButton.addEventListener('mouseenter', () => {
          startButton.style.backgroundColor = '#45a049';
          startButton.style.transform = 'scale(1.05)';
        });
        startButton.addEventListener('mouseleave', () => {
          startButton.style.backgroundColor = '#4CAF50';
          startButton.style.transform = 'scale(1)';
        });
        startButton.addEventListener('click', () => {
          this.hasStarted = true;
          if (this.introOverlay && this.introOverlay.parentNode) {
            document.body.removeChild(this.introOverlay);
            this.introOverlay = null;
          }
          if (this.livesUI) {
            this.livesUI.style.display = 'block';
          }
          if (this.collectedChickensUI) {
            this.collectedChickensUI.style.display = 'flex';
          }
        });
        
        errorContainer.appendChild(errorMsg);
        errorContainer.appendChild(startButton);
        this.introOverlay.appendChild(errorContainer);
        document.body.appendChild(this.introOverlay);
      }
    }
  }

  update(deltaTime: number): void {
    // Don't update game if intro screen is showing
    if (!this.hasStarted) {
      return;
    }

    // Update el pollo (el personaje jugable)
    this.player.update(deltaTime);

    // Check if lives reached 0 (game over) and reset to level 1
    const currentLives = this.player.getLives();
    if (this.previousLives > 0 && currentLives <= 0 && !this.hasLostThisRound) {
      // Lives just reached 0, show game over message and reset to level 1
      this.hasLostThisRound = true;
      this.handleGameOver();
    }
    this.previousLives = currentLives;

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

    // Update feathers
    this.updateFeathers(deltaTime);

    // Check for feather collisions with player
    this.checkFeatherCollisions();

    // Check for pollito collection
    this.checkChickenCollection();

    // Check for win condition (all chickens collected)
    this.checkWinCondition();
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

      // Calculate distance between player and egg
      const dx = eggPosition.x - playerPosition.x;
      const dy = eggPosition.y - playerPosition.y;
      const dz = eggPosition.z - playerPosition.z;
      const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);

      // Check collision (spheres)
      if (distance < playerRadius + eggRadius) {
        // Hit! Take damage
        this.player.takeDamage();
        this.updateLivesUI();

        // Remove egg
        egg.dispose();
        this.eggs.splice(i, 1);

        console.log('[RanchGame] Player hit by egg! Lives remaining:', this.player.getLives());
      }
    }
  }

  private updateFeathers(deltaTime: number): void {
    for (let i = this.feathers.length - 1; i >= 0; i--) {
      const feather = this.feathers[i];
      feather.update(deltaTime);

      // Remove expired feathers
      if (feather.isExpired()) {
        feather.dispose();
        this.feathers.splice(i, 1);
      }
    }
  }

  private checkFeatherCollisions(): void {
    const playerPosition = this.player.getPosition();
    const playerRadius = this.player.getRadius();

    for (let i = this.feathers.length - 1; i >= 0; i--) {
      const feather = this.feathers[i];
      const featherPosition = feather.getPosition();
      const featherRadius = feather.getRadius();

      // Calculate distance between player and feather
      const dx = featherPosition.x - playerPosition.x;
      const dy = featherPosition.y - playerPosition.y;
      const dz = featherPosition.z - playerPosition.z;
      const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);

      // Check collision (spheres)
      if (distance < playerRadius + featherRadius) {
        // Hit! Attach feather to player (makes it look ugly)
        this.player.attachFeather(featherPosition);

        // Remove feather from scene
        feather.dispose();
        this.feathers.splice(i, 1);

        console.log('[RanchGame] Player hit by feather! Feather attached.');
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

    // Dispose feathers
    for (const feather of this.feathers) {
      feather.dispose();
    }
    this.feathers = [];

    if (this.livesUI) {
      document.body.removeChild(this.livesUI);
    }

    if (this.collectedChickensUI) {
      document.body.removeChild(this.collectedChickensUI);
    }

    if (this.introOverlay && this.introOverlay.parentNode) {
      document.body.removeChild(this.introOverlay);
    }

    console.log('[RanchGame] Disposed');
  }
}
