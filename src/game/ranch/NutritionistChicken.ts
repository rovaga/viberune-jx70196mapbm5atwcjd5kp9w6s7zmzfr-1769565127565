/**
 * AI-EDITABLE: Nutritionist Chicken Component
 *
 * Un pollito nutriólogo que hace al jugador 15% más chico cuando lo atrapas.
 */

import * as THREE from 'three';
import type { Engine } from '../../engine/Engine';
import { Chicken } from './Chicken';

interface NutritionistChickenConfig {
  position: THREE.Vector3;
  getPlayerPosition?: () => THREE.Vector3 | null;
}

export class NutritionistChicken extends Chicken {
  private apron: THREE.Mesh;
  private nutritionChart: THREE.Mesh;
  private chefHat: THREE.Mesh;

  constructor(engine: Engine, config: NutritionistChickenConfig) {
    super(engine, config);
    
    // Change body color to a healthy green tint
    (this.body.material as THREE.MeshStandardMaterial).color.setHex(0xe8f5e9); // Light green
    
    // Add white apron (nutritionist/chef style)
    const apronGeometry = new THREE.BoxGeometry(0.22, 0.3, 0.22);
    const apronMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff, // White
      roughness: 0.6,
      metalness: 0.1,
    });
    this.apron = new THREE.Mesh(apronGeometry, apronMaterial);
    this.apron.position.set(0, 0.22, 0);
    this.apron.castShadow = true;
    this.mesh.add(this.apron);

    // Add chef/nutritionist hat
    const hatGeometry = new THREE.CylinderGeometry(0.09, 0.1, 0.08, 8);
    const hatMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff, // White
      roughness: 0.5,
    });
    this.chefHat = new THREE.Mesh(hatGeometry, hatMaterial);
    this.chefHat.position.set(0, 0.36, 0.05);
    this.chefHat.rotation.x = Math.PI / 2;
    this.chefHat.castShadow = true;
    this.mesh.add(this.chefHat);

    // Add nutrition chart/scale (represents healthy eating)
    const chartGeometry = new THREE.BoxGeometry(0.06, 0.08, 0.01);
    const chartMaterial = new THREE.MeshStandardMaterial({
      color: 0x4caf50, // Green (healthy)
      roughness: 0.5,
    });
    this.nutritionChart = new THREE.Mesh(chartGeometry, chartMaterial);
    this.nutritionChart.position.set(0, 0.22, 0.11);
    this.mesh.add(this.nutritionChart);

    // Add a small scale icon on the chart
    const scaleGeometry = new THREE.BoxGeometry(0.03, 0.02, 0.01);
    const scaleMaterial = new THREE.MeshStandardMaterial({
      color: 0x2196f3, // Blue
      roughness: 0.5,
    });
    const scaleIcon = new THREE.Mesh(scaleGeometry, scaleMaterial);
    scaleIcon.position.set(0, 0.22, 0.12);
    this.mesh.add(scaleIcon);

    console.log('[NutritionistChicken] Created at', config.position);
  }

  dispose(): void {
    this.apron.geometry.dispose();
    (this.apron.material as THREE.Material).dispose();
    this.nutritionChart.geometry.dispose();
    (this.nutritionChart.material as THREE.Material).dispose();
    this.chefHat.geometry.dispose();
    (this.chefHat.material as THREE.Material).dispose();
    
    super.dispose();
    console.log('[NutritionistChicken] Disposed');
  }
}
