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

  // Track previous lives to detect when they reach 0
  private previousLives: number = 3;

  // Win tracking
  private wins: number = 0;
  private hasWonThisRound: boolean = false;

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

    // Create player (el pollo gigante - el personaje jugable)
    this.player = new GiantChickenPlayer(engine);

    // Create army of pollitos (militares, doctores, nucleares, zombies)
    this.createChickenArmy();

    // Setup UI for lives
    this.setupLivesUI();

    // Setup UI for collected chickens
    this.setupCollectedChickensUI();

    // Initialize previous lives tracker
    this.previousLives = this.player.getLives();

    // Load wins from localStorage
    this.loadWins();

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
    // Game 1 (wins = 0): Military (8), Doctor (8), Free Range (8)
    // Game 2 (wins >= 1): Military (8), Doctor (8), Free Range (8), Nuclear (8)
    const isGame2 = this.wins >= 1;
    const totalChickens = isGame2 ? 32 : 24; // 24 for Game 1, 32 for Game 2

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

    const gameNumber = isGame2 ? 2 : 1;
    const unlockedTypes = isGame2 ? 4 : 3;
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

    // Reset collected counts
    this.collectedMilitary = 0;
    this.collectedDoctor = 0;
    this.collectedNuclear = 0;
    this.collectedZombie = 0;
    this.collectedFreeRange = 0;

    // Reset player multipliers
    this.player.resetMultipliers();

    // Reset size bonus and reapply unlocked bonuses
    this.player.resetSizeBonus();
    this.applyUnlockedBonuses();

    // Reset win flag for new round
    this.hasWonThisRound = false;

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

  private showWinMessage(): void {
    // Create win message overlay
    const winOverlay = document.createElement('div');
    winOverlay.style.position = 'fixed';
    winOverlay.style.top = '50%';
    winOverlay.style.left = '50%';
    winOverlay.style.transform = 'translate(-50%, -50%)';
    winOverlay.style.backgroundColor = 'rgba(0, 0, 0, 0.9)';
    winOverlay.style.padding = '40px 60px';
    winOverlay.style.borderRadius = '20px';
    winOverlay.style.color = '#fff';
    winOverlay.style.fontSize = '32px';
    winOverlay.style.fontWeight = 'bold';
    winOverlay.style.textAlign = 'center';
    winOverlay.style.zIndex = '2000';
    winOverlay.style.boxShadow = '0 0 30px rgba(255, 215, 0, 0.5)';
    winOverlay.style.border = '3px solid #ffd700';

    let message = `🎉 ¡Victoria! 🎉\n\nHas atrapado todos los pollos!\n\n`;
    
    // Check for unlocks - Game 1 unlocks Nuclear chickens for Game 2
    // Note: this.wins was just incremented in handleWin(), so it's the new count
    if (this.wins === 1) {
      message += `✨ ¡Desbloqueado: Pollitos Nucleares! ✨\nSe agregaron 8 pollitos nucleares al juego.`;
    } else if (this.wins > 1) {
      message += `Total de victorias: ${this.wins}`;
    }

    winOverlay.textContent = message;
    winOverlay.style.whiteSpace = 'pre-line';
    document.body.appendChild(winOverlay);

    // Remove overlay after 3 seconds
    setTimeout(() => {
      if (winOverlay.parentNode) {
        document.body.removeChild(winOverlay);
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

  private showIntroScreen(): void {
    // Remove existing intro overlay if present
    if (this.introOverlay && this.introOverlay.parentNode) {
      document.body.removeChild(this.introOverlay);
    }

    // Determine which chickens are available in this level
    const isGame2 = this.wins >= 1;
    const gameNumber = isGame2 ? 2 : 1;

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
    this.introOverlay.style.justifyContent = 'center';
    this.introOverlay.style.alignItems = 'center';
    this.introOverlay.style.zIndex = '3000';
    this.introOverlay.style.color = '#fff';
    this.introOverlay.style.fontFamily = 'Arial, sans-serif';

    // Create content container
    const contentContainer = document.createElement('div');
    contentContainer.style.maxWidth = '600px';
    contentContainer.style.padding = '40px';
    contentContainer.style.textAlign = 'center';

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

    // Helper function to create chicken description
    const createChickenDescription = (
      emoji: string,
      name: string,
      power: string,
      count: number
    ): HTMLElement => {
      const chickenDiv = document.createElement('div');
      chickenDiv.style.backgroundColor = 'rgba(255, 255, 255, 0.1)';
      chickenDiv.style.padding = '15px 20px';
      chickenDiv.style.borderRadius = '10px';
      chickenDiv.style.border = '2px solid rgba(255, 255, 255, 0.2)';

      const nameDiv = document.createElement('div');
      nameDiv.style.fontSize = '24px';
      nameDiv.style.fontWeight = 'bold';
      nameDiv.style.marginBottom = '8px';
      nameDiv.style.color = '#ffd700';
      nameDiv.textContent = `${emoji} ${name} (x${count})`;
      chickenDiv.appendChild(nameDiv);

      const powerDiv = document.createElement('div');
      powerDiv.style.fontSize = '18px';
      powerDiv.style.color = '#fff';
      powerDiv.textContent = `Poder: ${power}`;
      chickenDiv.appendChild(powerDiv);

      return chickenDiv;
    };

    // Always show Military chickens
    chickensContainer.appendChild(
      createChickenDescription(
        '🪖',
        'Pollitos Militares',
        'Disparan huevos que te quitan vida',
        this.initialMilitary
      )
    );

    // Always show Doctor chickens
    chickensContainer.appendChild(
      createChickenDescription(
        '👨‍⚕️',
        'Pollitos Doctores',
        'Te dan +1 vida cuando los atrapas',
        this.initialDoctor
      )
    );

    // Always show Free Range chickens
    chickensContainer.appendChild(
      createChickenDescription(
        '🐓',
        'Pollitos Free Range',
        'Aumentan tu velocidad en 10%',
        this.initialFreeRange
      )
    );

    // Show Nuclear chickens only in Game 2
    if (this.initialNuclear > 0) {
      chickensContainer.appendChild(
        createChickenDescription(
          '☢️',
          'Pollitos Nucleares',
          'Amplían tu rayo láser en 20%',
          this.initialNuclear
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
  }

  update(deltaTime: number): void {
    // Don't update game if intro screen is showing
    if (!this.hasStarted) {
      return;
    }

    // Update el pollo (el personaje jugable)
    this.player.update(deltaTime);

    // Check if lives reached 0 (game over) and respawn all chicks
    const currentLives = this.player.getLives();
    if (this.previousLives > 0 && currentLives <= 0) {
      // Lives just reached 0, respawn all chicks
      this.respawnAllChicks();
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

    if (this.introOverlay && this.introOverlay.parentNode) {
      document.body.removeChild(this.introOverlay);
    }

    console.log('[RanchGame] Disposed');
  }
}
