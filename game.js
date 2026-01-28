import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// ============================================
// AUDIO MANAGER - Metall Sounds
// ============================================
class AudioManager {
    constructor() {
        this.audioContext = null;
        this.initialized = false;
    }

    init() {
        if (this.initialized) return;
        this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        this.initialized = true;
    }

    // Metallischer Klick-Sound
    playMetalClick() {
        if (!this.initialized) this.init();

        const ctx = this.audioContext;
        const now = ctx.currentTime;

        // Oszillator für metallischen Ton
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const filter = ctx.createBiquadFilter();

        osc.type = 'square';
        osc.frequency.setValueAtTime(800, now);
        osc.frequency.exponentialRampToValueAtTime(200, now + 0.1);

        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1500, now);
        filter.Q.setValueAtTime(5, now);

        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now);
        osc.stop(now + 0.15);
    }

    // Metallisches Aufprall-Geräusch
    playMetalDrop() {
        if (!this.initialized) this.init();

        const ctx = this.audioContext;
        const now = ctx.currentTime;

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const filter = ctx.createBiquadFilter();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(400, now);
        osc.frequency.exponentialRampToValueAtTime(100, now + 0.2);

        filter.type = 'highpass';
        filter.frequency.setValueAtTime(200, now);

        gain.gain.setValueAtTime(0.4, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now);
        osc.stop(now + 0.3);
    }

    // Verpuff-Sound (wenn Würfel sich auflösen)
    playPoof() {
        if (!this.initialized) this.init();

        const ctx = this.audioContext;
        const now = ctx.currentTime;

        // Weißes Rauschen für Verpuffen
        const bufferSize = ctx.sampleRate * 0.3;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);

        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 2);
        }

        const noise = ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(2000, now);
        filter.frequency.exponentialRampToValueAtTime(200, now + 0.3);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);

        noise.start(now);
    }

    // Umwandlungs-Sound (1 → 10)
    playTransform() {
        if (!this.initialized) this.init();

        const ctx = this.audioContext;
        const now = ctx.currentTime;

        // Aufsteigender metallischer Ton
        for (let i = 0; i < 5; i++) {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.type = 'sine';
            osc.frequency.setValueAtTime(300 + i * 100, now + i * 0.05);

            gain.gain.setValueAtTime(0, now + i * 0.05);
            gain.gain.linearRampToValueAtTime(0.15, now + i * 0.05 + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.01, now + i * 0.05 + 0.15);

            osc.connect(gain);
            gain.connect(ctx.destination);

            osc.start(now + i * 0.05);
            osc.stop(now + i * 0.05 + 0.15);
        }
    }

    // Erfolgs-Sound
    playSuccess() {
        if (!this.initialized) this.init();

        const ctx = this.audioContext;
        const now = ctx.currentTime;

        const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6

        notes.forEach((freq, i) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now);

            gain.gain.setValueAtTime(0, now + i * 0.15);
            gain.gain.linearRampToValueAtTime(0.2, now + i * 0.15 + 0.05);
            gain.gain.exponentialRampToValueAtTime(0.01, now + i * 0.15 + 0.4);

            osc.connect(gain);
            gain.connect(ctx.destination);

            osc.start(now + i * 0.15);
            osc.stop(now + i * 0.15 + 0.5);
        });
    }
}

// ============================================
// GAME STATE
// ============================================
class GameState {
    constructor() {
        this.minuend = 0;
        this.subtrahend = 0;
        this.reset();
    }

    reset() {
        // Generiere zwei Zufallszahlen zwischen 100 und 999
        const num1 = Math.floor(Math.random() * 900) + 100;
        const num2 = Math.floor(Math.random() * 900) + 100;

        // Größere Zahl ist der Minuend
        this.minuend = Math.max(num1, num2);
        this.subtrahend = Math.min(num1, num2);

        // Spielfeld: [Hunderter, Zehner, Einer]
        this.row1 = this.numberToDigits(this.minuend);  // Minuend (oben)
        this.row2 = this.numberToDigits(this.subtrahend); // Subtrahend (unten)
        this.row3 = [0, 0, 0]; // Ergebnis

        this.isComplete = false;
    }

    numberToDigits(num) {
        return [
            Math.floor(num / 100),      // Hunderter
            Math.floor((num % 100) / 10), // Zehner
            num % 10                     // Einer
        ];
    }

    digitsToNumber(digits) {
        return digits[0] * 100 + digits[1] * 10 + digits[2];
    }

    // Prüft ob ein Würfel von Zeile 2 nach Zeile 1 gezogen werden kann
    canPullUp(column) {
        return this.row1[column] > 0 && this.row2[column] > 0;
    }

    // Prüft ob ein Übertrag möglich ist (links → rechts)
    canCarryOver(fromColumn) {
        const toColumn = fromColumn + 1;
        if (toColumn > 2) return false; // Keine Spalte rechts von Einern
        if (this.row1[fromColumn] <= 0) return false; // Keine Würfel zum Übertragen

        // Übertrag nur erlaubt wenn Zielspalte weniger Würfel hat als Zeile 2
        return this.row1[toColumn] < this.row2[toColumn];
    }

    // Führt das Hochziehen aus
    pullUp(column) {
        if (!this.canPullUp(column)) return false;

        this.row1[column]--;
        this.row2[column]--;

        this.checkCompletion();
        return true;
    }

    // Führt den Übertrag aus
    carryOver(fromColumn) {
        if (!this.canCarryOver(fromColumn)) return false;

        const toColumn = fromColumn + 1;
        this.row1[fromColumn]--;
        this.row1[toColumn] += 10;

        return true;
    }

    checkCompletion() {
        // Spiel ist fertig wenn Zeile 2 komplett leer ist
        if (this.row2[0] === 0 && this.row2[1] === 0 && this.row2[2] === 0) {
            this.row3 = [...this.row1];
            this.isComplete = true;
        }
    }

    getResult() {
        return this.digitsToNumber(this.row3);
    }
}

// ============================================
// CUBE MANAGER - 3D Würfel
// ============================================
class CubeManager {
    constructor(scene) {
        this.scene = scene;
        this.cubes = {
            row1: [[], [], []], // [Hunderter, Zehner, Einer]
            row2: [[], [], []]
        };
        this.resultCubes = [[], [], []];
        this.numberSprites = {
            row1: [null, null, null],
            row2: [null, null, null],
            row3: [null, null, null]
        };

        // Materialien für die verschiedenen Würfel
        this.materials = {
            gold: new THREE.MeshStandardMaterial({
                color: 0xffd700,
                metalness: 0.8,
                roughness: 0.2,
                emissive: 0xffd700,
                emissiveIntensity: 0.1
            }),
            silver: new THREE.MeshStandardMaterial({
                color: 0xc0c0c0,
                metalness: 0.9,
                roughness: 0.1,
                emissive: 0xc0c0c0,
                emissiveIntensity: 0.05
            }),
            bronze: new THREE.MeshStandardMaterial({
                color: 0xcd7f32,
                metalness: 0.7,
                roughness: 0.3,
                emissive: 0xcd7f32,
                emissiveIntensity: 0.1
            })
        };

        // Positionen für die Spalten
        this.columnPositions = [-6, 0, 6]; // Hunderter, Zehner, Einer
        this.rowPositions = [3, -1.5, -6]; // Zeile 1, Zeile 2, Zeile 3

        this.cubeSize = 0.8;
        this.cubeSpacing = 0.9;
        this.maxPerRow = 5; // Maximal 5 Würfel pro Reihe
        this.rowDepthSpacing = 1.0; // Abstand zwischen den Reihen (Z-Achse)
    }

    getMaterialForColumn(column) {
        return [this.materials.gold, this.materials.silver, this.materials.bronze][column];
    }

    getColorNameForColumn(column) {
        return ['gold', 'silver', 'bronze'][column];
    }

    createCube(column, isRow1, index) {
        const geometry = new RoundedBoxGeometry(this.cubeSize, this.cubeSize, this.cubeSize, 4, 0.1);
        const material = this.getMaterialForColumn(column).clone();
        const cube = new THREE.Mesh(geometry, material);

        // Position wird in repositionCubes gesetzt
        cube.position.set(0, 0, 0);
        cube.castShadow = true;
        cube.receiveShadow = true;

        // Metadaten für Interaktion
        cube.userData = {
            type: 'cube',
            column: column,
            row: isRow1 ? 1 : 2,
            index: index,
            colorName: this.getColorNameForColumn(column),
            originalY: isRow1 ? this.rowPositions[0] : this.rowPositions[1]
        };

        this.scene.add(cube);

        if (isRow1) {
            this.cubes.row1[column].push(cube);
        } else {
            this.cubes.row2[column].push(cube);
        }

        return cube;
    }

    // Berechnet Position für einen Würfel im 5x2 Grid
    calculateCubePosition(column, row, index, totalCount) {
        const rowIndex = row === 1 ? 0 : 1;

        // Welche Reihe (0 = vorne, 1 = hinten) und Position in der Reihe
        const gridRow = Math.floor(index / this.maxPerRow); // 0 oder 1
        const gridCol = index % this.maxPerRow; // 0-4

        // Wie viele Würfel in dieser Grid-Reihe?
        const cubesInThisGridRow = gridRow === 0
            ? Math.min(totalCount, this.maxPerRow)
            : totalCount - this.maxPerRow;

        // X-Position: zentriert in der Spalte
        const offsetX = (gridCol - (cubesInThisGridRow - 1) / 2) * this.cubeSpacing;
        const x = this.columnPositions[column] + offsetX;

        // Y-Position: Zeile
        const y = this.rowPositions[rowIndex];

        // Z-Position: vordere oder hintere Reihe
        const z = gridRow * this.rowDepthSpacing;

        return { x, y, z };
    }

    // Positioniert alle Würfel einer Zeile/Spalte neu
    repositionCubes(row, column) {
        const cubeArray = row === 1 ? this.cubes.row1[column] : this.cubes.row2[column];
        const totalCount = cubeArray.length;

        cubeArray.forEach((cube, index) => {
            const pos = this.calculateCubePosition(column, row, index, totalCount);

            // Animierte Bewegung
            this.animatePosition(cube, pos.x, pos.y, pos.z);

            // Original Y speichern für Kollisions-Animation
            cube.userData.originalY = pos.y;
        });
    }

    animatePosition(cube, targetX, targetY, targetZ, duration = 300) {
        const startX = cube.position.x;
        const startY = cube.position.y;
        const startZ = cube.position.z;
        const startTime = Date.now();

        const animate = () => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / duration, 1);

            // Easing function (ease-out)
            const eased = 1 - Math.pow(1 - progress, 3);

            cube.position.x = startX + (targetX - startX) * eased;
            cube.position.y = startY + (targetY - startY) * eased;
            cube.position.z = startZ + (targetZ - startZ) * eased;

            if (progress < 1) {
                requestAnimationFrame(animate);
            }
        };

        animate();
    }

    // Animiert das Hochziehen eines Würfels mit Kollision
    animatePullUpWithCollision(bottomCube, topCube, onCollision) {
        const startY = bottomCube.position.y;
        const targetY = topCube.position.y - this.cubeSize * 0.1; // Leicht unter dem oberen Würfel
        const startTime = Date.now();
        const duration = 350;

        const animate = () => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / duration, 1);

            // Easing für natürliche Bewegung (ease-out)
            const eased = 1 - Math.pow(1 - progress, 2);

            bottomCube.position.y = startY + (targetY - startY) * eased;

            // Leichte Rotation während der Bewegung
            bottomCube.rotation.x = progress * 0.1;

            if (progress < 1) {
                requestAnimationFrame(animate);
            } else {
                // Kollision erreicht!
                onCollision();
            }
        };

        animate();
    }

    // Schüttelt beide Würfel bei Kollision
    shakeOnCollision(cube1, cube2, onComplete) {
        const startTime = Date.now();
        const duration = 150;
        const intensity = 0.08;

        const pos1 = cube1.position.clone();
        const pos2 = cube2.position.clone();

        const animate = () => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / duration, 1);

            // Schnelles Schütteln das abnimmt
            const shake = Math.sin(progress * Math.PI * 6) * intensity * (1 - progress);

            cube1.position.x = pos1.x + shake;
            cube2.position.x = pos2.x - shake;

            // Leichtes Zusammendrücken
            const squish = 1 - Math.sin(progress * Math.PI) * 0.15;
            cube1.scale.y = squish;
            cube2.scale.y = squish;

            if (progress < 1) {
                requestAnimationFrame(animate);
            } else {
                cube1.scale.y = 1;
                cube2.scale.y = 1;
                onComplete();
            }
        };

        animate();
    }

    // Entfernt einen Würfel mit Verpuff-Animation
    removeCubeWithAnimation(cube, onComplete) {
        const startScale = cube.scale.x;
        const startTime = Date.now();
        const duration = 400;

        // Partikel erstellen
        this.createParticles(cube.position, cube.userData.colorName);

        const animate = () => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / duration, 1);

            // Schrumpfen und ausblenden
            const scale = startScale * (1 - progress);
            cube.scale.set(scale, scale, scale);
            cube.material.opacity = 1 - progress;
            cube.material.transparent = true;

            // Rotation beim Verschwinden
            cube.rotation.x += 0.1;
            cube.rotation.y += 0.15;

            if (progress < 1) {
                requestAnimationFrame(animate);
            } else {
                this.scene.remove(cube);
                if (onComplete) onComplete();
            }
        };

        animate();
    }

    // Entfernt zwei Würfel gleichzeitig nach Kollision
    removeBothCubesWithAnimation(cube1, cube2, onComplete) {
        // Mittelpunkt für Partikel
        const midPoint = new THREE.Vector3().addVectors(cube1.position, cube2.position).multiplyScalar(0.5);

        // Mehr Partikel für die Kollision
        this.createParticles(midPoint, cube1.userData.colorName);
        this.createParticles(midPoint, cube2.userData.colorName);

        const startTime = Date.now();
        const duration = 350;

        const animate = () => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / duration, 1);

            // Schrumpfen und ausblenden
            const scale = 1 - progress;
            cube1.scale.set(scale, scale, scale);
            cube2.scale.set(scale, scale, scale);

            cube1.material.opacity = 1 - progress;
            cube2.material.opacity = 1 - progress;
            cube1.material.transparent = true;
            cube2.material.transparent = true;

            // Nach außen fliegen
            cube1.position.y += 0.02;
            cube2.position.y -= 0.02;

            // Rotation
            cube1.rotation.x += 0.15;
            cube1.rotation.y += 0.1;
            cube2.rotation.x -= 0.15;
            cube2.rotation.y -= 0.1;

            if (progress < 1) {
                requestAnimationFrame(animate);
            } else {
                this.scene.remove(cube1);
                this.scene.remove(cube2);
                if (onComplete) onComplete();
            }
        };

        animate();
    }

    createParticles(position, colorName) {
        const colors = {
            gold: 0xffd700,
            silver: 0xc0c0c0,
            bronze: 0xcd7f32
        };

        const particleCount = 20;
        const particles = [];

        for (let i = 0; i < particleCount; i++) {
            const geometry = new THREE.SphereGeometry(0.05, 8, 8);
            const material = new THREE.MeshBasicMaterial({
                color: colors[colorName],
                transparent: true
            });
            const particle = new THREE.Mesh(geometry, material);

            particle.position.copy(position);
            particle.userData.velocity = new THREE.Vector3(
                (Math.random() - 0.5) * 0.2,
                Math.random() * 0.15 + 0.05,
                (Math.random() - 0.5) * 0.2
            );

            this.scene.add(particle);
            particles.push(particle);
        }

        // Partikel-Animation
        const startTime = Date.now();
        const duration = 800;

        const animateParticles = () => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / duration, 1);

            particles.forEach(particle => {
                particle.position.add(particle.userData.velocity);
                particle.userData.velocity.y -= 0.005; // Gravitation
                particle.material.opacity = 1 - progress;
                particle.scale.setScalar(1 - progress * 0.5);
            });

            if (progress < 1) {
                requestAnimationFrame(animateParticles);
            } else {
                particles.forEach(p => this.scene.remove(p));
            }
        };

        animateParticles();
    }

    // Transformation 1 → 10 Animation
    transformCube(cube, targetColumn, onComplete) {
        const startPosition = cube.position.clone();
        const startTime = Date.now();
        const duration = 600;

        // Phase 1: Würfel bewegt sich nach rechts und pulsiert
        const animate = () => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / duration, 1);

            // Pulsieren
            const pulse = 1 + Math.sin(progress * Math.PI * 4) * 0.2;
            cube.scale.set(pulse, pulse, pulse);

            // Nach rechts bewegen
            const targetX = this.columnPositions[targetColumn];
            cube.position.x = startPosition.x + (targetX - startPosition.x) * progress;

            // Leuchten verstärken
            cube.material.emissiveIntensity = 0.1 + progress * 0.5;

            if (progress < 1) {
                requestAnimationFrame(animate);
            } else {
                // Phase 2: Explosion in 10 Würfel
                this.scene.remove(cube);
                if (onComplete) onComplete();
            }
        };

        animate();
    }

    clearAllCubes() {
        ['row1', 'row2'].forEach(rowKey => {
            this.cubes[rowKey].forEach(column => {
                column.forEach(cube => this.scene.remove(cube));
                column.length = 0;
            });
        });

        this.resultCubes.forEach(column => {
            column.forEach(cube => this.scene.remove(cube));
            column.length = 0;
        });

        // Zahlen-Sprites entfernen
        ['row1', 'row2', 'row3'].forEach(rowKey => {
            this.numberSprites[rowKey].forEach((sprite, i) => {
                if (sprite) {
                    this.scene.remove(sprite);
                    this.numberSprites[rowKey][i] = null;
                }
            });
        });
    }

    // Erstellt ein Text-Sprite für eine Zahl
    createNumberSprite(number, color) {
        const canvas = document.createElement('canvas');
        const size = 128;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');

        // Hintergrund transparent
        ctx.clearRect(0, 0, size, size);

        // Text zeichnen
        ctx.font = 'bold 80px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = color;
        ctx.fillText(number.toString(), size / 2, size / 2);

        const texture = new THREE.CanvasTexture(canvas);
        const material = new THREE.SpriteMaterial({
            map: texture,
            transparent: true
        });
        const sprite = new THREE.Sprite(material);
        sprite.scale.set(1.2, 1.2, 1);

        return sprite;
    }

    // Aktualisiert die Zahlen-Anzeige für eine Zeile/Spalte
    updateNumberDisplay(row, column, count) {
        const rowKey = row === 1 ? 'row1' : (row === 2 ? 'row2' : 'row3');
        const colors = ['#ffd700', '#c0c0c0', '#cd7f32']; // Gold, Silber, Bronze

        // Altes Sprite entfernen
        if (this.numberSprites[rowKey][column]) {
            this.scene.remove(this.numberSprites[rowKey][column]);
        }

        // Neues Sprite erstellen
        const sprite = this.createNumberSprite(count, colors[column]);

        // Position: VOR den Würfeln (positive Z-Richtung = näher zur Kamera)
        const x = this.columnPositions[column];
        const rowIndex = row === 1 ? 0 : (row === 2 ? 1 : 2);
        const y = this.rowPositions[rowIndex];
        const z = 4; // VOR den Würfeln (näher zur Kamera)

        sprite.position.set(x, y, z);
        this.scene.add(sprite);
        this.numberSprites[rowKey][column] = sprite;
    }

    // Aktualisiert alle Zahlen-Anzeigen
    updateAllNumberDisplays(gameState) {
        for (let col = 0; col < 3; col++) {
            this.updateNumberDisplay(1, col, gameState.row1[col]);
            this.updateNumberDisplay(2, col, gameState.row2[col]);
            if (gameState.isComplete) {
                this.updateNumberDisplay(3, col, gameState.row3[col]);
            }
        }
    }

    setupFromGameState(gameState) {
        this.clearAllCubes();

        // Zeile 1 (Minuend)
        for (let col = 0; col < 3; col++) {
            for (let i = 0; i < gameState.row1[col]; i++) {
                this.createCube(col, true, i);
            }
            this.repositionCubes(1, col);
        }

        // Zeile 2 (Subtrahend)
        for (let col = 0; col < 3; col++) {
            for (let i = 0; i < gameState.row2[col]; i++) {
                this.createCube(col, false, i);
            }
            this.repositionCubes(2, col);
        }

        // Zahlen-Anzeigen aktualisieren
        this.updateAllNumberDisplays(gameState);
    }

    // Holt den letzten Würfel einer Spalte/Zeile
    getLastCube(row, column) {
        const cubeArray = row === 1 ? this.cubes.row1[column] : this.cubes.row2[column];
        return cubeArray.length > 0 ? cubeArray[cubeArray.length - 1] : null;
    }

    // Entfernt den letzten Würfel einer Spalte/Zeile
    removeLastCube(row, column) {
        const cubeArray = row === 1 ? this.cubes.row1[column] : this.cubes.row2[column];
        if (cubeArray.length > 0) {
            return cubeArray.pop();
        }
        return null;
    }

    // Entfernt einen bestimmten Würfel aus dem Array
    removeCubeFromArray(row, column, cube) {
        const cubeArray = row === 1 ? this.cubes.row1[column] : this.cubes.row2[column];
        const index = cubeArray.indexOf(cube);
        if (index > -1) {
            cubeArray.splice(index, 1);
            return cube;
        }
        return null;
    }

    // Fügt Würfel zu einer Spalte hinzu
    addCubesToColumn(row, column, count) {
        const isRow1 = row === 1;
        const cubeArray = isRow1 ? this.cubes.row1[column] : this.cubes.row2[column];
        const startIndex = cubeArray.length;

        for (let i = 0; i < count; i++) {
            const cube = this.createCube(column, isRow1, startIndex + i);
            // Einflug-Animation
            cube.scale.set(0, 0, 0);

            // Position berechnen
            const totalAfter = startIndex + i + 1;
            const pos = this.calculateCubePosition(column, row, startIndex + i, totalAfter);
            cube.position.set(pos.x, pos.y + 2, pos.z); // Startet von oben
        }

        // Animiere alle neuen Würfel
        const newCubes = cubeArray.slice(startIndex);
        newCubes.forEach((cube, i) => {
            const delay = i * 40;

            setTimeout(() => {
                const startTime = Date.now();
                const startY = cube.position.y;
                const totalCount = cubeArray.length;
                const targetPos = this.calculateCubePosition(column, row, startIndex + i, totalCount);

                const animateCube = () => {
                    const elapsed = Date.now() - startTime;
                    const progress = Math.min(elapsed / 300, 1);

                    // Scale
                    const scale = progress;
                    cube.scale.set(scale, scale, scale);

                    // Position (fallen von oben)
                    const eased = 1 - Math.pow(1 - progress, 2);
                    cube.position.y = startY + (targetPos.y - startY) * eased;

                    if (progress < 1) {
                        requestAnimationFrame(animateCube);
                    }
                };
                animateCube();
            }, delay);
        });

        // Repositioniere alle Würfel nach der Animation
        setTimeout(() => {
            this.repositionCubes(row, column);
        }, count * 40 + 350);
    }

    showResultCubes(gameState) {
        for (let col = 0; col < 3; col++) {
            const count = gameState.row3[col];
            for (let i = 0; i < count; i++) {
                setTimeout(() => {
                    const geometry = new RoundedBoxGeometry(this.cubeSize, this.cubeSize, this.cubeSize, 4, 0.1);
                    const material = this.getMaterialForColumn(col).clone();
                    const cube = new THREE.Mesh(geometry, material);

                    // Position im 5x2 Grid berechnen
                    const gridRow = Math.floor(i / this.maxPerRow);
                    const gridCol = i % this.maxPerRow;
                    const cubesInThisRow = gridRow === 0 ? Math.min(count, this.maxPerRow) : count - this.maxPerRow;
                    const offsetX = (gridCol - (cubesInThisRow - 1) / 2) * this.cubeSpacing;

                    const x = this.columnPositions[col] + offsetX;
                    const y = this.rowPositions[2];
                    const z = gridRow * this.rowDepthSpacing;

                    cube.position.set(x, y + 3, z); // Startet von oben
                    cube.scale.set(0, 0, 0);

                    this.scene.add(cube);
                    this.resultCubes[col].push(cube);

                    // Einflug-Animation mit Bounce
                    const startTime = Date.now();
                    const startY = cube.position.y;

                    const animateCube = () => {
                        const elapsed = Date.now() - startTime;
                        const progress = Math.min(elapsed / 500, 1);

                        // Bounce-Effekt für Scale
                        const scaleProgress = progress < 0.6
                            ? Math.pow(progress / 0.6, 2) * 1.15
                            : 1.15 - (progress - 0.6) / 0.4 * 0.15;

                        cube.scale.set(scaleProgress, scaleProgress, scaleProgress);

                        // Fallen mit Bounce
                        const fallProgress = 1 - Math.pow(1 - progress, 2);
                        cube.position.y = startY + (y - startY) * fallProgress;

                        if (progress < 1) {
                            requestAnimationFrame(animateCube);
                        } else {
                            cube.scale.set(1, 1, 1);
                            cube.position.y = y;
                        }
                    };
                    animateCube();
                }, (col * 10 + i) * 80);
            }
        }
    }
}

// ============================================
// INTERACTION MANAGER
// ============================================
class InteractionManager {
    constructor(scene, camera, cubeManager, gameState, audioManager, onUpdate) {
        this.scene = scene;
        this.camera = camera;
        this.cubeManager = cubeManager;
        this.gameState = gameState;
        this.audioManager = audioManager;
        this.onUpdate = onUpdate;

        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();

        this.highlightedCubes = [];

        this.setupEventListeners();
    }

    setupEventListeners() {
        const canvas = document.querySelector('canvas');

        canvas.addEventListener('click', (e) => this.onClick(e));
        canvas.addEventListener('mousemove', (e) => this.onMouseMove(e));

        // Touch-Events für mobile Geräte
        canvas.addEventListener('touchend', (e) => this.onTouchEnd(e));
    }

    updateMouse(event) {
        const rect = event.target.getBoundingClientRect();
        this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    }

    getIntersectedCube() {
        this.raycaster.setFromCamera(this.mouse, this.camera);

        const allCubes = [
            ...this.cubeManager.cubes.row1.flat(),
            ...this.cubeManager.cubes.row2.flat()
        ];

        const intersects = this.raycaster.intersectObjects(allCubes);
        return intersects.length > 0 ? intersects[0].object : null;
    }

    onClick(event) {
        if (this.gameState.isComplete) return;

        this.updateMouse(event);
        const cube = this.getIntersectedCube();

        if (cube && cube.userData.type === 'cube') {
            const column = cube.userData.column;
            const row = cube.userData.row;

            if (row === 2) {
                // Klick auf Zeile 2 → Hochziehen (mit dem angeklickten Würfel)
                this.tryPullUp(column, cube);
            } else if (row === 1) {
                // Klick auf Zeile 1 → Übertrag nach rechts (mit dem angeklickten Würfel)
                this.tryCarryOver(column, cube);
            }
        }
    }

    onMouseMove(event) {
        this.updateMouse(event);

        // Hover-Effekt
        this.clearHighlights();
        const cube = this.getIntersectedCube();
        if (cube) {
            this.highlightCube(cube);
        }
    }

    tryPullUp(column, clickedCube) {
        if (this.gameState.canPullUp(column)) {
            // Sofort Würfel aus Arrays entfernen und Spielstand aktualisieren
            // damit weitere Klicks möglich sind
            const bottomCube = clickedCube;
            const topCube = this.cubeManager.getLastCube(1, column);

            if (!topCube || !bottomCube) {
                return;
            }

            // Sofort aus Arrays entfernen
            this.cubeManager.removeCubeFromArray(1, column, topCube);
            this.cubeManager.removeCubeFromArray(2, column, bottomCube);

            // Spielstand sofort aktualisieren
            this.gameState.pullUp(column);
            this.onUpdate();

            this.audioManager.playMetalClick();

            // Animation läuft parallel
            this.cubeManager.animatePullUpWithCollision(bottomCube, topCube, () => {
                this.audioManager.playMetalDrop();

                this.cubeManager.shakeOnCollision(topCube, bottomCube, () => {
                    this.audioManager.playPoof();
                    this.cubeManager.removeBothCubesWithAnimation(topCube, bottomCube, () => {
                        // Würfel neu positionieren
                        this.cubeManager.repositionCubes(1, column);
                        this.cubeManager.repositionCubes(2, column);

                        // Prüfen ob Spiel fertig
                        if (this.gameState.isComplete) {
                            this.showResult();
                        }
                    });
                });
            });
        } else {
            // Nicht erlaubt
            this.audioManager.playMetalDrop();
        }
    }

    tryCarryOver(fromColumn, clickedCube) {
        if (this.gameState.canCarryOver(fromColumn)) {
            const toColumn = fromColumn + 1;

            // Sofort aus Array entfernen und Spielstand aktualisieren
            this.cubeManager.removeCubeFromArray(1, fromColumn, clickedCube);
            this.gameState.carryOver(fromColumn);
            this.onUpdate();

            this.audioManager.playTransform();

            // Animation läuft parallel
            this.cubeManager.transformCube(clickedCube, toColumn, () => {
                // 10 neue Würfel zur Zielspalte hinzufügen
                this.cubeManager.addCubesToColumn(1, toColumn, 10);

                setTimeout(() => {
                    this.cubeManager.repositionCubes(1, fromColumn);
                }, 600);
            });
        } else {
            // Nicht erlaubt
            this.audioManager.playMetalDrop();
        }
    }

    showResult() {
        // Callback an das Hauptspiel senden
        if (this.onGameComplete) {
            this.onGameComplete();
        }
    }

    setOnGameComplete(callback) {
        this.onGameComplete = callback;
    }

    highlightCube(cube) {
        cube.material.emissiveIntensity = 0.2;
        this.highlightedCubes.push(cube);
    }

    clearHighlights() {
        this.highlightedCubes.forEach(cube => {
            if (cube.material) {
                cube.material.emissiveIntensity = 0.1;
            }
        });
        this.highlightedCubes = [];
    }

    // Touch-Event (einfacher Tap)
    onTouchEnd(event) {
        event.preventDefault();
        const touch = event.changedTouches[0];
        this.onClick({ clientX: touch.clientX, clientY: touch.clientY, target: event.target });
    }
}

// ============================================
// STOPWATCH
// ============================================
class Stopwatch {
    constructor() {
        this.startTime = 0;
        this.elapsedTime = 0;
        this.isRunning = false;
        this.intervalId = null;
    }

    start() {
        if (this.isRunning) return;
        this.startTime = Date.now() - this.elapsedTime;
        this.isRunning = true;
        this.intervalId = setInterval(() => this.update(), 100);
    }

    stop() {
        if (!this.isRunning) return;
        this.elapsedTime = Date.now() - this.startTime;
        this.isRunning = false;
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
        }
    }

    reset() {
        this.stop();
        this.elapsedTime = 0;
        this.updateDisplay();
    }

    update() {
        this.elapsedTime = Date.now() - this.startTime;
        this.updateDisplay();
    }

    updateDisplay() {
        const totalSeconds = Math.floor(this.elapsedTime / 1000);
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;
        const tenths = Math.floor((this.elapsedTime % 1000) / 100);

        const display = document.getElementById('stopwatch-time');
        if (display) {
            display.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}.${tenths}`;
        }
    }

    getFormattedTime() {
        const totalSeconds = Math.floor(this.elapsedTime / 1000);
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;
        const tenths = Math.floor((this.elapsedTime % 1000) / 100);
        return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}.${tenths}`;
    }

    getElapsedMs() {
        return this.elapsedTime;
    }
}

// ============================================
// HIGHSCORE MANAGER
// ============================================
class HighscoreManager {
    constructor() {
        this.storageKeyPrefix = 'wuerfel-subtraktion-highscore-';
        this.maxEntries = 10;
        this.currentEquation = null;
    }

    // Setzt die aktuelle Aufgabe
    setEquation(minuend, subtrahend) {
        this.currentEquation = `${minuend}-${subtrahend}`;
    }

    getStorageKey() {
        return this.storageKeyPrefix + this.currentEquation;
    }

    getScores() {
        if (!this.currentEquation) return [];
        const data = localStorage.getItem(this.getStorageKey());
        return data ? JSON.parse(data) : [];
    }

    addScore(name, timeMs) {
        if (!this.currentEquation) return [];

        const scores = this.getScores();
        scores.push({
            name: name,
            timeMs: timeMs,
            date: new Date().toISOString()
        });

        // Nach Zeit sortieren (schnellste zuerst)
        scores.sort((a, b) => a.timeMs - b.timeMs);

        // Nur die besten behalten
        const trimmed = scores.slice(0, this.maxEntries);

        localStorage.setItem(this.getStorageKey(), JSON.stringify(trimmed));
        return trimmed;
    }

    isHighscore(timeMs) {
        const scores = this.getScores();
        if (scores.length < this.maxEntries) return true;
        return timeMs < scores[scores.length - 1].timeMs;
    }

    formatTime(ms) {
        const totalSeconds = Math.floor(ms / 1000);
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;
        const tenths = Math.floor((ms % 1000) / 100);
        return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}.${tenths}`;
    }

    renderList() {
        const list = document.getElementById('highscore-entries');
        const title = document.getElementById('highscore-title');
        if (!list) return;

        // Titel mit aktueller Aufgabe aktualisieren
        if (title && this.currentEquation) {
            const parts = this.currentEquation.split('-');
            title.textContent = `${parts[0]} − ${parts[1]}`;
        }

        const scores = this.getScores();
        list.innerHTML = '';

        if (scores.length === 0) {
            list.innerHTML = '<li style="color: rgba(255,255,255,0.5); text-align: center;">Noch keine Einträge</li>';
            return;
        }

        scores.forEach((score, index) => {
            const li = document.createElement('li');
            li.innerHTML = `
                <span class="rank">${index + 1}.</span>
                <span class="name">${score.name}</span>
                <span class="time">${this.formatTime(score.timeMs)}</span>
            `;
            list.appendChild(li);
        });
    }
}

// ============================================
// MAIN GAME CLASS
// ============================================
class SubtractionGame {
    constructor() {
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.controls = null;

        this.gameState = new GameState();
        this.audioManager = new AudioManager();
        this.cubeManager = null;
        this.interactionManager = null;

        this.stopwatch = new Stopwatch();
        this.highscoreManager = new HighscoreManager();
        this.gameFinished = false;

        this.init();
    }

    init() {
        // Scene
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x1a1a2e);

        // Camera - statisch, gute Übersicht über das Spielfeld
        this.camera = new THREE.PerspectiveCamera(
            50,
            window.innerWidth / window.innerHeight,
            0.1,
            1000
        );
        this.camera.position.set(0, 12, 18);
        this.camera.lookAt(0, -1, 0);

        // Renderer
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        document.getElementById('canvas-container').appendChild(this.renderer.domElement);

        // Lighting
        this.setupLighting();

        // Spielfeld-Hintergrund
        this.createPlayfield();

        // Kamera ist statisch - keine OrbitControls

        // Manager initialisieren
        this.cubeManager = new CubeManager(this.scene);
        this.interactionManager = new InteractionManager(
            this.scene,
            this.camera,
            this.cubeManager,
            this.gameState,
            this.audioManager,
            () => this.updateUI()
        );

        // Callback für Spielende durch Würfel
        this.interactionManager.setOnGameComplete(() => this.finishGame());

        // Event Listeners
        window.addEventListener('resize', () => this.onWindowResize());
        document.getElementById('new-game-btn').addEventListener('click', () => this.newGame());

        // Antwort-Eingabe
        document.getElementById('submit-answer-btn').addEventListener('click', () => this.checkAnswer());
        document.getElementById('answer-input').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.checkAnswer();
        });

        // Highscore speichern
        document.getElementById('save-score-btn').addEventListener('click', () => this.saveHighscore());
        document.getElementById('player-name').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.saveHighscore();
        });

        // Highscore-Liste anzeigen
        this.highscoreManager.renderList();

        // Erstes Spiel starten
        this.newGame();

        // Animation Loop
        this.animate();
    }

    setupLighting() {
        // Ambient Light
        const ambientLight = new THREE.AmbientLight(0x404040, 0.5);
        this.scene.add(ambientLight);

        // Main Directional Light
        const mainLight = new THREE.DirectionalLight(0xffffff, 1);
        mainLight.position.set(10, 20, 10);
        mainLight.castShadow = true;
        mainLight.shadow.mapSize.width = 2048;
        mainLight.shadow.mapSize.height = 2048;
        mainLight.shadow.camera.near = 0.5;
        mainLight.shadow.camera.far = 50;
        mainLight.shadow.camera.left = -20;
        mainLight.shadow.camera.right = 20;
        mainLight.shadow.camera.top = 20;
        mainLight.shadow.camera.bottom = -20;
        this.scene.add(mainLight);

        // Fill Light
        const fillLight = new THREE.DirectionalLight(0x4a90d9, 0.3);
        fillLight.position.set(-10, 10, -10);
        this.scene.add(fillLight);

        // Gold Accent Light
        const goldLight = new THREE.PointLight(0xffd700, 0.5, 20);
        goldLight.position.set(-6, 5, 5);
        this.scene.add(goldLight);

        // Silver Accent Light
        const silverLight = new THREE.PointLight(0xc0c0c0, 0.3, 20);
        silverLight.position.set(0, 5, 5);
        this.scene.add(silverLight);

        // Bronze Accent Light
        const bronzeLight = new THREE.PointLight(0xcd7f32, 0.4, 20);
        bronzeLight.position.set(6, 5, 5);
        this.scene.add(bronzeLight);
    }

    createPlayfield() {
        // Hauptplatte - größer für 2 Reihen Würfel
        const plateGeometry = new THREE.BoxGeometry(22, 0.5, 16);
        const plateMaterial = new THREE.MeshStandardMaterial({
            color: 0x2a2a4a,
            metalness: 0.3,
            roughness: 0.7
        });
        const plate = new THREE.Mesh(plateGeometry, plateMaterial);
        plate.position.set(0, -2, 0.5);
        plate.receiveShadow = true;
        this.scene.add(plate);

        // Trennlinien zwischen Zeilen (horizontal)
        const lineMaterial = new THREE.MeshStandardMaterial({
            color: 0x4a4a6a,
            metalness: 0.5,
            roughness: 0.5
        });

        // Linie zwischen Zeile 1 und Zeile 2
        const line1Geometry = new THREE.BoxGeometry(20, 0.1, 0.15);
        const line1 = new THREE.Mesh(line1Geometry, lineMaterial);
        line1.position.set(0, -1.7, 0.5);
        this.scene.add(line1);

        // Linie zwischen Zeile 2 und Zeile 3
        const line2Geometry = new THREE.BoxGeometry(20, 0.1, 0.15);
        const line2 = new THREE.Mesh(line2Geometry, lineMaterial);
        line2.position.set(0, -1.7, 0.5);
        line2.position.y = -3.8;
        this.scene.add(line2);

        // Spalten-Trennlinien (vertikal)
        for (let i = 0; i < 2; i++) {
            const lineGeometry = new THREE.BoxGeometry(0.1, 0.1, 14);
            const line = new THREE.Mesh(lineGeometry, lineMaterial);
            line.position.set(i === 0 ? -3 : 3, -1.7, 0.5);
            this.scene.add(line);
        }

        // Spalten-Beschriftungen als 3D-Balken
        const columnColors = [0xffd700, 0xc0c0c0, 0xcd7f32];
        const columnX = [-6, 0, 6];

        columnColors.forEach((color, i) => {
            const indicatorGeometry = new THREE.BoxGeometry(5, 0.15, 0.4);
            const indicatorMaterial = new THREE.MeshStandardMaterial({
                color: color,
                metalness: 0.8,
                roughness: 0.2,
                emissive: color,
                emissiveIntensity: 0.2
            });
            const indicator = new THREE.Mesh(indicatorGeometry, indicatorMaterial);
            indicator.position.set(columnX[i], -1.7, -6);
            this.scene.add(indicator);
        });
    }

    newGame() {
        // Popup verstecken
        document.getElementById('result-popup').classList.remove('show');
        document.getElementById('highscore-entry').classList.remove('show');

        // Spielstand zurücksetzen
        this.gameState.reset();
        this.gameFinished = false;

        // Interaktionsmanager aktualisieren
        if (this.interactionManager) {
            this.interactionManager.gameState = this.gameState;
        }

        // Würfel neu aufbauen
        this.cubeManager.setupFromGameState(this.gameState);

        // Eingabefeld zurücksetzen
        const answerInput = document.getElementById('answer-input');
        answerInput.value = '';
        answerInput.classList.remove('correct', 'wrong');
        answerInput.disabled = false;
        document.getElementById('submit-answer-btn').disabled = false;

        // Stoppuhr zurücksetzen und starten
        this.stopwatch.reset();
        this.stopwatch.start();

        // Highscore für diese Aufgabe setzen
        this.highscoreManager.setEquation(this.gameState.minuend, this.gameState.subtrahend);
        this.highscoreManager.renderList();

        // UI aktualisieren
        this.updateUI();

        // Sound
        this.audioManager.playMetalDrop();
    }

    checkAnswer() {
        if (this.gameFinished) return;

        const input = document.getElementById('answer-input');
        const userAnswer = parseInt(input.value, 10);
        const correctAnswer = this.gameState.minuend - this.gameState.subtrahend;

        if (isNaN(userAnswer)) {
            input.classList.add('wrong');
            setTimeout(() => input.classList.remove('wrong'), 300);
            return;
        }

        if (userAnswer === correctAnswer) {
            // Richtig!
            input.classList.add('correct');
            this.finishGame();
        } else {
            // Falsch
            input.classList.add('wrong');
            setTimeout(() => input.classList.remove('wrong'), 300);
        }
    }

    finishGame() {
        if (this.gameFinished) return;
        this.gameFinished = true;

        // Stoppuhr stoppen
        this.stopwatch.stop();

        // Eingabe deaktivieren
        document.getElementById('answer-input').disabled = true;
        document.getElementById('submit-answer-btn').disabled = true;

        // Spielstand als fertig markieren
        this.gameState.isComplete = true;
        this.gameState.row3 = [...this.gameState.row1];

        // Ergebnis berechnen
        const result = this.gameState.minuend - this.gameState.subtrahend;

        // UI aktualisieren
        document.getElementById('result').textContent = result;
        document.getElementById('final-result').textContent = result;
        document.getElementById('final-time').textContent = `Zeit: ${this.stopwatch.getFormattedTime()}`;

        // Prüfen ob Highscore
        const isHighscore = this.highscoreManager.isHighscore(this.stopwatch.getElapsedMs());
        if (isHighscore) {
            document.getElementById('highscore-entry').classList.add('show');
            document.getElementById('player-name').focus();
        }

        // Popup anzeigen
        setTimeout(() => {
            this.audioManager.playSuccess();
            this.cubeManager.showResultCubes(this.gameState);
            document.getElementById('result-popup').classList.add('show');
        }, 300);
    }

    saveHighscore() {
        const nameInput = document.getElementById('player-name');
        const name = nameInput.value.trim() || 'Anonym';

        this.highscoreManager.addScore(name, this.stopwatch.getElapsedMs());
        this.highscoreManager.renderList();

        // Eingabe verstecken
        document.getElementById('highscore-entry').classList.remove('show');
        nameInput.value = '';
    }

    updateUI() {
        document.getElementById('minuend').textContent = this.gameState.minuend;
        document.getElementById('subtrahend').textContent = this.gameState.subtrahend;

        // Zeile 1 (Minuend) - aktuelle Werte
        const row1 = this.gameState.row1;
        document.getElementById('row1-h').textContent = row1[0];
        document.getElementById('row1-z').textContent = row1[1];
        document.getElementById('row1-e').textContent = row1[2];
        document.getElementById('row1-total').textContent = this.gameState.digitsToNumber(row1);

        // Zeile 2 (Subtrahend) - aktuelle Werte
        const row2 = this.gameState.row2;
        document.getElementById('row2-h').textContent = row2[0];
        document.getElementById('row2-z').textContent = row2[1];
        document.getElementById('row2-e').textContent = row2[2];
        document.getElementById('row2-total').textContent = this.gameState.digitsToNumber(row2);

        // Zeile 3 (Ergebnis)
        if (this.gameState.isComplete) {
            const row3 = this.gameState.row3;
            document.getElementById('row3-h').textContent = row3[0];
            document.getElementById('row3-z').textContent = row3[1];
            document.getElementById('row3-e').textContent = row3[2];
            document.getElementById('row3-total').textContent = this.gameState.getResult();
            document.getElementById('result').textContent = this.gameState.getResult();
        } else {
            document.getElementById('row3-h').textContent = '-';
            document.getElementById('row3-z').textContent = '-';
            document.getElementById('row3-e').textContent = '-';
            document.getElementById('row3-total').textContent = '?';
            document.getElementById('result').textContent = '?';
        }

        // 3D-Zahlen im Spielfeld aktualisieren
        this.cubeManager.updateAllNumberDisplays(this.gameState);
    }

    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        this.renderer.render(this.scene, this.camera);
    }
}

// Spiel starten
window.addEventListener('DOMContentLoaded', () => {
    new SubtractionGame();
});
