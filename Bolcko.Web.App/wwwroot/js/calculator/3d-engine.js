/**
 * ══════════════════════════════════════════════════════════════════════════════
 * BLOCKO BIM 3D ENGINE 2.0 - PROFESSIONAL ARCHITECTURAL & CIVIL ENGINEERING BIM
 * Realistic Revit / AutoCAD / 3ds Max Style High-Fidelity BIM Viewport
 * ══════════════════════════════════════════════════════════════════════════════
 */

class ProceduralTextureFactory {
    constructor() {
        this.cache = new Map();
        this.renderer = null;
    }

    setRenderer(renderer) {
        this.renderer = renderer;
    }

    getStonePbrTextures(stoneType, stoneFinish, courseHeightCm = 25, jointStyle = 'recessed', bondPattern = 'free_length', stoneThicknessCm = 5) {
        const key = `${stoneType}_${stoneFinish}_${courseHeightCm}_${jointStyle}_${bondPattern}_${stoneThicknessCm}`;
        if (this.cache.has(key)) {
            return this.cache.get(key);
        }

        const TEX_RES = 2048;
        const diffCanvas = document.createElement('canvas');
        diffCanvas.width = TEX_RES;
        diffCanvas.height = TEX_RES;
        const diffCtx = diffCanvas.getContext('2d');

        const bumpCanvas = document.createElement('canvas');
        bumpCanvas.width = TEX_RES;
        bumpCanvas.height = TEX_RES;
        const bumpCtx = bumpCanvas.getContext('2d');

        // Authentic Jordanian stone base palettes
        let baseR = 226, baseG = 210, baseB = 182; // Ruwaished desert limestone
        let jointColor = '#16110b';
        let highlightColor = 'rgba(255,255,255,0.75)';
        let shadowColor = 'rgba(18,12,8,0.70)';

        if (stoneType === 'Natural_Maan') {
            baseR = 248; baseG = 246; baseB = 242; // Ma'an pure white calcite
            jointColor = '#2d2720';
            highlightColor = 'rgba(255,255,255,0.90)';
            shadowColor = 'rgba(35,30,24,0.55)';
        } else if (stoneType === 'Natural_Hayyan') {
            baseR = 215; baseG = 198; baseB = 178; // Hayyan hard beige-grey
            jointColor = '#1a1612';
            shadowColor = 'rgba(20,16,12,0.75)';
        } else if (stoneType === 'Natural_Ajloun') {
            baseR = 234; baseG = 220; baseB = 190; // Ajloun warm creamy yellow
            jointColor = '#221c15';
        } else if (stoneType === 'Natural_Travertine') {
            baseR = 218; baseG = 200; baseB = 170; // Jordanian Travertine
            jointColor = '#1e1810';
        } else if (stoneType === 'Artificial_HighDensity') {
            baseR = 214; baseG = 210; baseB = 204; // Cast engineered stone
            jointColor = '#1e1c18';
        }

        // Base fill
        diffCtx.fillStyle = `rgb(${baseR}, ${baseG}, ${baseB})`;
        diffCtx.fillRect(0, 0, TEX_RES, TEX_RES);

        bumpCtx.fillStyle = '#808080';
        bumpCtx.fillRect(0, 0, TEX_RES, TEX_RES);

        // Dynamic course calculations based on 4.0m wall height
        const wallHeightMeters = 4.0;
        const courseHeightMeters = Math.max(0.15, Math.min(0.50, courseHeightCm / 100.0));
        const numCourses = Math.max(6, Math.min(28, Math.round(wallHeightMeters / courseHeightMeters)));
        const coursePixelHeight = TEX_RES / numCourses;

        const jointGapPx = jointStyle === 'dry_joint' ? 2.5 : (jointStyle === 'flush' ? 5.0 : 8.5);

        for (let r = 0; r < numCourses; r++) {
            const y = r * coursePixelHeight;
            let courseOffset = 0;

            if (bondPattern === 'running') {
                courseOffset = (r % 2) * (TEX_RES / 4);
            } else if (bondPattern === 'free_length') {
                courseOffset = ((r * 197.3) % (TEX_RES / 3));
            } else {
                courseOffset = 0; // Stacked / Grid
            }

            let x = -courseOffset - 400;

            while (x < TEX_RES + 600) {
                const seed = Math.abs(Math.floor((r * 53.7 + x * 23.9) % 1000));
                let blockWidth = 0;

                if (bondPattern === 'stacked') {
                    blockWidth = TEX_RES / (numCourses * 0.7);
                } else if (bondPattern === 'running') {
                    blockWidth = (TEX_RES / 4);
                } else {
                    // Free length: varied natural lengths 40-80cm equivalent
                    blockWidth = coursePixelHeight * (1.6 + ((seed % 140) / 100.0));
                }

                const tint = (seed % 28) - 14;
                const rCol = Math.min(255, Math.max(0, baseR + tint));
                const gCol = Math.min(255, Math.max(0, baseG + tint));
                const bCol = Math.min(255, Math.max(0, baseB + tint));

                const bx = x + jointGapPx / 2;
                const by = y + jointGapPx / 2;
                const bw = blockWidth - jointGapPx;
                const bh = coursePixelHeight - jointGapPx;

                // Diffuse block base with subtle sandstone grain
                diffCtx.fillStyle = `rgb(${rCol}, ${gCol}, ${bCol})`;
                diffCtx.fillRect(bx, by, bw, bh);

                // Bump block base
                bumpCtx.fillStyle = '#969696';
                bumpCtx.fillRect(bx, by, bw, bh);

                // ──────────────── AUTHENTIC FINISH SCULPTING ────────────────
                if (stoneFinish === 'Tabzeh') {
                    // 1. TABZEH: Drafted Margin (السفيحة) + Central Rock Boss (الكوشة)
                    const margin = Math.max(8, Math.min(24, Math.round(coursePixelHeight * 0.12)));
                    const innerX = bx + margin;
                    const innerY = by + margin;
                    const innerW = bw - margin * 2;
                    const innerH = bh - margin * 2;

                    // Drafted Margin Chisel Border
                    diffCtx.strokeStyle = 'rgba(0,0,0,0.30)';
                    diffCtx.lineWidth = 1.5;
                    diffCtx.strokeRect(innerX, innerY, innerW, innerH);

                    bumpCtx.strokeStyle = '#282828';
                    bumpCtx.lineWidth = 2.0;
                    bumpCtx.strokeRect(innerX, innerY, innerW, innerH);

                    // Central Rock Boss with Multi-Octave Fractal Rock Relief
                    const numBossX = Math.max(3, Math.floor(innerW / 40));
                    const numBossY = Math.max(2, Math.floor(innerH / 30));
                    const facetW = innerW / numBossX;
                    const facetH = innerH / numBossY;

                    for (let fy = 0; fy < numBossY; fy++) {
                        for (let fx = 0; fx < numBossX; fx++) {
                            const fcx = innerX + fx * facetW;
                            const fcy = innerY + fy * facetH;
                            const fSeed = (seed * 19 + fx * 31 + fy * 47) % 100;

                            const distFromCenterX = Math.abs((fx + 0.5) - numBossX / 2) / (numBossX / 2);
                            const distFromCenterY = Math.abs((fy + 0.5) - numBossY / 2) / (numBossY / 2);
                            const dist = Math.sqrt(distFromCenterX * distFromCenterX + distFromCenterY * distFromCenterY);
                            const rockProtrusion = Math.max(0, 1.0 - Math.pow(dist, 1.4) * 0.75);

                            const thicknessFactor = Math.min(1.4, stoneThicknessCm / 5.0);
                            const bumpVal = Math.min(255, Math.floor(150 + rockProtrusion * 95 * thicknessFactor + (fSeed % 28)));
                            const bHex = bumpVal.toString(16).padStart(2, '0');
                            bumpCtx.fillStyle = `#${bHex}${bHex}${bHex}`;
                            bumpCtx.fillRect(fcx + 1, fcy + 1, facetW - 1, facetH - 1);

                            // Facet Lighting & Micro-Rock Cleavage
                            if ((fx + fy + fSeed) % 2 === 0) {
                                diffCtx.fillStyle = `rgba(255,255,255,${0.18 + (fSeed % 12) * 0.015})`;
                            } else {
                                diffCtx.fillStyle = `rgba(15,10,5,${0.20 + (fSeed % 12) * 0.015})`;
                            }
                            diffCtx.fillRect(fcx + 1, fcy + 1, facetW - 1, facetH - 1);

                            // Crystalline Chisel Ridge Lines
                            diffCtx.strokeStyle = 'rgba(0,0,0,0.40)';
                            diffCtx.lineWidth = 1.8;
                            diffCtx.beginPath();
                            diffCtx.moveTo(fcx, fcy);
                            diffCtx.lineTo(fcx + facetW * 0.85, fcy + facetH * 0.9);
                            diffCtx.stroke();

                            bumpCtx.strokeStyle = '#121212';
                            bumpCtx.lineWidth = 2.2;
                            bumpCtx.beginPath();
                            bumpCtx.moveTo(fcx, fcy);
                            bumpCtx.lineTo(fcx + facetW * 0.85, fcy + facetH * 0.9);
                            bumpCtx.stroke();
                        }
                    }
                } else if (stoneFinish === 'Musamsam') {
                    // 2. MUSAMSAM: High-Density Toothed Claw Chisel Comb Grooves
                    const toothSpacing = 5.5; // Fine teeth spacing
                    diffCtx.strokeStyle = shadowColor;
                    diffCtx.lineWidth = 1.4;
                    bumpCtx.lineWidth = 1.8;

                    for (let line = 4; line < bw - 4; line += toothSpacing) {
                        const lx = bx + line;

                        // Chisel groove shadow
                        diffCtx.strokeStyle = shadowColor;
                        diffCtx.beginPath();
                        diffCtx.moveTo(lx, by + 3);
                        diffCtx.lineTo(lx, by + bh - 3);
                        diffCtx.stroke();

                        bumpCtx.strokeStyle = '#141414';
                        bumpCtx.beginPath();
                        bumpCtx.moveTo(lx, by + 3);
                        bumpCtx.lineTo(lx, by + bh - 3);
                        bumpCtx.stroke();

                        // Chisel ridge highlight
                        diffCtx.strokeStyle = highlightColor;
                        diffCtx.beginPath();
                        diffCtx.moveTo(lx + 1.8, by + 3);
                        diffCtx.lineTo(lx + 1.8, by + bh - 3);
                        diffCtx.stroke();

                        bumpCtx.strokeStyle = '#ffffff';
                        bumpCtx.beginPath();
                        bumpCtx.moveTo(lx + 1.8, by + 3);
                        bumpCtx.lineTo(lx + 1.8, by + bh - 3);
                        bumpCtx.stroke();
                    }
                } else if (stoneFinish === 'Monaqqar') {
                    // 3. MONAQQAR: Dense Bush-Hammered Pyramidal Micro-Pits
                    const numPits = Math.floor((bw * bh) / 140);
                    for (let p = 0; p < numPits; p++) {
                        const px = bx + 4 + ((p * 79 + seed * 17) % (bw - 8));
                        const py = by + 4 + ((p * 113 + seed * 23) % (bh - 8));

                        // Deep impact crater
                        diffCtx.fillStyle = shadowColor;
                        diffCtx.fillRect(px, py, 2.2, 2.2);

                        bumpCtx.fillStyle = '#0a0a0a';
                        bumpCtx.fillRect(px, py, 2.0, 2.0);

                        // White crushed calcite halo
                        diffCtx.fillStyle = highlightColor;
                        diffCtx.fillRect(px + 1.2, py + 1.2, 1.4, 1.4);

                        bumpCtx.fillStyle = '#ffffff';
                        bumpCtx.fillRect(px + 1.2, py + 1.2, 1.6, 1.6);
                    }
                } else if (stoneFinish === 'Honed') {
                    // 4. HONED: Smooth Sawn Face with Delicate Sedimentary Calcite Veins
                    const numVeins = 2;
                    for (let v = 0; v < numVeins; v++) {
                        diffCtx.strokeStyle = 'rgba(140, 115, 85, 0.28)';
                        diffCtx.lineWidth = 1.6;
                        diffCtx.beginPath();
                        const vStart = by + ((seed * 23 + v * 53) % bh);
                        diffCtx.moveTo(bx + 4, vStart);
                        diffCtx.bezierCurveTo(
                            bx + bw * 0.35, vStart + ((seed % 20) - 10),
                            bx + bw * 0.70, vStart + (((seed * 7) % 24) - 12),
                            bx + bw - 4, vStart + ((seed % 14) - 7)
                        );
                        diffCtx.stroke();
                    }

                    bumpCtx.fillStyle = '#a0a0a0';
                    bumpCtx.fillRect(bx + 4, by + 4, bw - 8, bh - 8);
                } else {
                    // 5. MUFAJJAR: Natural Split-Face Rock Fracture
                    const numFractures = Math.max(3, Math.floor(bw / 50));
                    const fW = (bw - 6) / numFractures;
                    for (let fi = 0; fi < numFractures; fi++) {
                        const fx = bx + 3 + fi * fW;
                        const fSeed = (seed * 29 + fi * 43) % 60;

                        const bumpColor = (fSeed % 2 === 0) ? '#d8d8d8' : '#686868';
                        bumpCtx.fillStyle = bumpColor;
                        bumpCtx.fillRect(fx, by + 3, fW, bh - 6);

                        // Natural Fracture Strata Lines
                        bumpCtx.strokeStyle = '#101010';
                        bumpCtx.lineWidth = 2.2;
                        bumpCtx.beginPath();
                        bumpCtx.moveTo(fx, by + 3);
                        bumpCtx.lineTo(fx + fW * 0.55, by + bh - 3);
                        bumpCtx.stroke();

                        diffCtx.strokeStyle = 'rgba(0,0,0,0.38)';
                        diffCtx.lineWidth = 1.8;
                        diffCtx.beginPath();
                        diffCtx.moveTo(fx, by + 3);
                        diffCtx.lineTo(fx + fW * 0.55, by + bh - 3);
                        diffCtx.stroke();
                    }
                }

                // 3D Bevel Edge Chamfers (حواف الحجر المشطافة)
                diffCtx.fillStyle = highlightColor;
                diffCtx.fillRect(bx, by, bw, 3.0);
                diffCtx.fillRect(bx, by, 3.0, bh);

                bumpCtx.fillStyle = '#f2f2f2';
                bumpCtx.fillRect(bx, by, bw, 3.0);
                bumpCtx.fillRect(bx, by, 3.0, bh);

                diffCtx.fillStyle = shadowColor;
                diffCtx.fillRect(bx, by + bh - 3.0, bw, 3.0);
                diffCtx.fillRect(bx + bw - 3.0, by, 3.0, bh);

                bumpCtx.fillStyle = '#181818';
                bumpCtx.fillRect(bx, by + bh - 3.0, bw, 3.0);
                bumpCtx.fillRect(bx + bw - 3.0, by, 3.0, bh);

                // Mortar joints (الكحلة بين الأحجار)
                if (jointStyle !== 'dry_joint') {
                    diffCtx.fillStyle = jointColor;
                    diffCtx.fillRect(bx + bw, by - 2, jointGapPx, bh + 4);

                    bumpCtx.fillStyle = '#000000';
                    bumpCtx.fillRect(bx + bw, by - 2, jointGapPx, bh + 4);
                }

                x += blockWidth;
            }

            // Horizontal Mortar Bed Joint (كحلة المدماك الأفقية)
            if (jointStyle !== 'dry_joint') {
                diffCtx.fillStyle = jointColor;
                diffCtx.fillRect(0, y + coursePixelHeight - jointGapPx / 2, TEX_RES, jointGapPx);

                bumpCtx.fillStyle = '#000000';
                bumpCtx.fillRect(0, y + coursePixelHeight - jointGapPx / 2, TEX_RES, jointGapPx);
            }
        }

        const diffTexture = new THREE.CanvasTexture(diffCanvas);
        diffTexture.wrapS = THREE.RepeatWrapping;
        diffTexture.wrapT = THREE.RepeatWrapping;
        diffTexture.generateMipmaps = true;

        const bumpTexture = new THREE.CanvasTexture(bumpCanvas);
        bumpTexture.wrapS = THREE.RepeatWrapping;
        bumpTexture.wrapT = THREE.RepeatWrapping;
        bumpTexture.generateMipmaps = true;

        const result = { diffTexture, bumpTexture };
        this.cache.set(key, result);
        return result;
    }

    getExposedConcreteTextures() {
        const key = 'exposed_concrete_pbr';
        if (this.cache.has(key)) return this.cache.get(key);

        const size = 512;
        const diff = document.createElement('canvas');
        diff.width = size; diff.height = size;
        const ctx = diff.getContext('2d');

        const bump = document.createElement('canvas');
        bump.width = size; bump.height = size;
        const bctx = bump.getContext('2d');

        ctx.fillStyle = '#9aa1a9';
        ctx.fillRect(0, 0, size, size);
        bctx.fillStyle = '#808080';
        bctx.fillRect(0, 0, size, size);

        // Subtle concrete mottling
        for (let i = 0; i < 4500; i++) {
            const x = (i * 73) % size;
            const y = (i * 139 + Math.floor(i / 7) * 19) % size;
            const shade = 140 + ((i * 29) % 34);
            ctx.fillStyle = `rgba(${shade},${shade + 2},${shade + 5},0.16)`;
            ctx.fillRect(x, y, 6, 4);
            bctx.fillStyle = `rgba(${shade},${shade},${shade},0.14)`;
            bctx.fillRect(x, y, 5, 4);
        }

        // Architectural formwork panel seams (4x2 grid)
        const pw = size / 2, ph = size / 4;
        ctx.strokeStyle = 'rgba(40,48,58,0.55)';
        ctx.lineWidth = 3;
        bctx.strokeStyle = '#202020';
        bctx.lineWidth = 4;
        for (let r = 0; r <= 4; r++) {
            ctx.beginPath(); ctx.moveTo(0, r * ph); ctx.lineTo(size, r * ph); ctx.stroke();
            bctx.beginPath(); bctx.moveTo(0, r * ph); bctx.lineTo(size, r * ph); bctx.stroke();
        }
        for (let c = 0; c <= 2; c++) {
            ctx.beginPath(); ctx.moveTo(c * pw, 0); ctx.lineTo(c * pw, size); ctx.stroke();
            bctx.beginPath(); bctx.moveTo(c * pw, 0); bctx.lineTo(c * pw, size); bctx.stroke();
        }

        // Form-tie holes
        for (let r = 0; r < 4; r++) {
            for (let c = 0; c < 2; c++) {
                [0.2, 0.8].forEach(fx => {
                    const hx = c * pw + pw * fx;
                    const hy = r * ph + ph * 0.5;
                    ctx.fillStyle = '#3e4650';
                    ctx.beginPath(); ctx.arc(hx, hy, 4, 0, Math.PI * 2); ctx.fill();
                    bctx.fillStyle = '#101010';
                    bctx.beginPath(); bctx.arc(hx, hy, 5, 0, Math.PI * 2); bctx.fill();
                });
            }
        }

        const diffTexture = new THREE.CanvasTexture(diff);
        diffTexture.wrapS = diffTexture.wrapT = THREE.RepeatWrapping;
        const bumpTexture = new THREE.CanvasTexture(bump);
        bumpTexture.wrapS = bumpTexture.wrapT = THREE.RepeatWrapping;

        const res = { diffTexture, bumpTexture };
        this.cache.set(key, res);
        return res;
    }

    getGroundSurfaceTexture(subType = 'grass') {
        const key = `ground_${subType}`;
        if (this.cache.has(key)) return this.cache.get(key);

        const size = 512;
        const canvas = document.createElement('canvas');
        canvas.width = size; canvas.height = size;
        const ctx = canvas.getContext('2d');

        if (subType.includes('sand')) {
            ctx.fillStyle = '#b45338';
            ctx.fillRect(0, 0, size, size);
            for (let i = 0; i < 6500; i++) {
                const x = (i * 97) % size;
                const y = (i * 53 + (i % 13) * 11) % size;
                const r = 165 + (i % 45);
                const g = 75 + (i % 35);
                const b = 45 + (i % 25);
                ctx.fillStyle = `rgba(${r},${g},${b},0.45)`;
                ctx.fillRect(x, y, 3, 2);
            }
            // Subtle wind ripples
            ctx.strokeStyle = 'rgba(225,130,90,0.18)';
            ctx.lineWidth = 4;
            for (let y = 16; y < size; y += 32) {
                ctx.beginPath();
                ctx.moveTo(0, y);
                ctx.bezierCurveTo(size * 0.3, y - 6, size * 0.7, y + 6, size, y);
                ctx.stroke();
            }
        } else if (subType.includes('paving') || subType.includes('stone')) {
            ctx.fillStyle = '#cbd5e1';
            ctx.fillRect(0, 0, size, size);
            const rows = 8, cols = 4;
            const rw = size / cols, rh = size / rows;
            for (let r = 0; r < rows; r++) {
                const off = (r % 2) * (rw / 2);
                for (let c = -1; c <= cols; c++) {
                    const shade = 192 + (((r * 17 + c * 31) & 15) * 2);
                    ctx.fillStyle = `rgb(${shade},${shade - 2},${shade - 6})`;
                    ctx.fillRect(c * rw + off + 3, r * rh + 3, rw - 6, rh - 6);
                }
            }
        } else {
            ctx.fillStyle = '#2f6f3e';
            ctx.fillRect(0, 0, size, size);
            for (let i = 0; i < 6000; i++) {
                const x = (i * 89) % size;
                const y = (i * 67 + (i % 11) * 13) % size;
                const g = 98 + (i % 48);
                ctx.fillStyle = `rgba(42,${g},50,0.5)`;
                ctx.fillRect(x, y, 2, 5);
            }
            // Subtle mowing stripes
            ctx.fillStyle = 'rgba(134,239,172,0.06)';
            for (let x = 0; x < size; x += 64) {
                ctx.fillRect(x, 0, 32, size);
            }
        }

        const tex = new THREE.CanvasTexture(canvas);
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        this.cache.set(key, tex);
        return tex;
    }

    getMashrabiyaTexture() {
        const key = 'mashrabiya_lattice';
        if (this.cache.has(key)) return this.cache.get(key);

        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size; canvas.height = size;
        const ctx = canvas.getContext('2d');

        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, size, size);
        ctx.strokeStyle = '#d6b98b';
        ctx.lineWidth = 6;
        const step = 64;
        for (let y = 0; y <= size; y += step) {
            for (let x = 0; x <= size; x += step) {
                ctx.strokeRect(x + 8, y + 8, step - 16, step - 16);
                ctx.beginPath();
                ctx.moveTo(x + step / 2, y + 2);
                ctx.lineTo(x + step - 2, y + step / 2);
                ctx.lineTo(x + step / 2, y + step - 2);
                ctx.lineTo(x + 2, y + step / 2);
                ctx.closePath();
                ctx.stroke();
            }
        }

        const tex = new THREE.CanvasTexture(canvas);
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        this.cache.set(key, tex);
        return tex;
    }
}

class LightingEnvironmentManager {
    constructor(scene) {
        this.scene = scene;
        this.currentMode = 'day';
        this.ambientLight = null;
        this.sunLight = null;
        this.fillLight = null;
        this.nightLights = [];
        this.initLights();
    }

    initLights() {
        this.ambientLight = new THREE.AmbientLight(0xffffff, 0.75);
        this.scene.add(this.ambientLight);

        this.sunLight = new THREE.DirectionalLight(0xfff8ee, 1.25);
        this.sunLight.position.set(40, 60, 40);
        this.sunLight.castShadow = true;
        this.sunLight.shadow.mapSize.width = 2048;
        this.sunLight.shadow.mapSize.height = 2048;
        this.sunLight.shadow.camera.near = 0.5;
        this.sunLight.shadow.camera.far = 200;
        this.sunLight.shadow.camera.left = -40;
        this.sunLight.shadow.camera.right = 40;
        this.sunLight.shadow.camera.top = 40;
        this.sunLight.shadow.camera.bottom = -40;
        this.sunLight.shadow.bias = -0.0005;
        this.scene.add(this.sunLight);

        this.fillLight = new THREE.DirectionalLight(0xbfdbfe, 0.45);
        this.fillLight.position.set(-30, 25, -30);
        this.scene.add(this.fillLight);
    }

    setMode(mode) {
        this.currentMode = mode;
        this.clearNightLights();

        if (mode === 'golden') {
            this.ambientLight.color.setHex(0xffe4cc);
            this.ambientLight.intensity = 0.65;

            this.sunLight.color.setHex(0xffaa44);
            this.sunLight.intensity = 1.6;
            this.sunLight.position.set(55, 20, 25);

            this.fillLight.color.setHex(0x60a5fa);
            this.fillLight.intensity = 0.35;
            this.scene.background = new THREE.Color(0x1a1528);
        } else if (mode === 'night') {
            this.ambientLight.color.setHex(0x1e293b);
            this.ambientLight.intensity = 0.35;

            this.sunLight.color.setHex(0x38bdf8);
            this.sunLight.intensity = 0.3;
            this.sunLight.position.set(20, 50, 20);

            this.fillLight.intensity = 0.1;
            this.scene.background = new THREE.Color(0x060913);

            this.addNightArchLights();
        } else {
            // Day mode default
            this.ambientLight.color.setHex(0xffffff);
            this.ambientLight.intensity = 0.75;

            this.sunLight.color.setHex(0xfff8ee);
            this.sunLight.intensity = 1.25;
            this.sunLight.position.set(40, 60, 40);

            this.fillLight.color.setHex(0xbfdbfe);
            this.fillLight.intensity = 0.45;
            this.scene.background = new THREE.Color(0x0f172a);
        }
    }

    addNightArchLights() {
        const warmLed = new THREE.PointLight(0xffb74d, 1.8, 25);
        warmLed.position.set(0, 3.5, 9);
        this.scene.add(warmLed);
        this.nightLights.push(warmLed);

        const spot1 = new THREE.SpotLight(0xffd59e, 2.2, 30, Math.PI / 4, 0.4);
        spot1.position.set(-8, 0.5, 10);
        spot1.target.position.set(-8, 8, 0);
        this.scene.add(spot1);
        this.scene.add(spot1.target);
        this.nightLights.push(spot1, spot1.target);

        const spot2 = new THREE.SpotLight(0xffd59e, 2.2, 30, Math.PI / 4, 0.4);
        spot2.position.set(8, 0.5, 10);
        spot2.target.position.set(8, 8, 0);
        this.scene.add(spot2);
        this.scene.add(spot2.target);
        this.nightLights.push(spot2, spot2.target);
    }

    clearNightLights() {
        this.nightLights.forEach(l => this.scene.remove(l));
        this.nightLights = [];
    }
}

class ThreeEngine3D {
    constructor() {
        this.canvas = null;
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.controls = null;
        this.lightingManager = null;
        this.textureFactory = new ProceduralTextureFactory();

        this.houseGroup = null;
        this.skeletonGroup = null;
        this.aiSiteGroup = null;
        this.siteSkeletonGroup = null;
        this.dimGroup = null;
        this.isXRayMode = false;
        this.isEngineeringDimMode = false;
        this.isInitialized = false;

        // Unified Real-Meter Coordinate Scale (1 real meter = 0.55 Three.js world units)
        this.meterScale = 0.55;
        this.activeAiData = null;
        this.savedAiData = null;
        this.designMode = 'demo'; // 'demo' | 'ai'
        this.currentRealBounds = null;
        this.currentColumnAxes = { x: [], z: [], columns: [] };
        this.currentPlotBounds = null;
        this.currentPoolBounds = null;
        this.lastParams = {};

        // Camera animation & Drone Orbit
        this.cameraTargetPos = null;
        this.controlsTargetPos = null;
        this.isCameraAnimating = false;
        this.isDroneOrbiting = false;
        this.droneAngle = 0;

        // Building Settings
        this.currentArchStyle = 'classic';
        this.currentModernConcept = 'cantilever';
    }

    m2u(meters) {
        return Number(meters || 0) * this.meterScale;
    }

    clearAiScene(keepSaved = true) {
        this.designMode = 'demo';
        this.activeAiData = null;
        if (!keepSaved) this.savedAiData = null;
        if (this.lastParams) this.lastParams.fromAi = false;
        if (this.aiSiteGroup) { this.scene.remove(this.aiSiteGroup); this.aiSiteGroup = null; }
        if (this.siteSkeletonGroup) { this.scene.remove(this.siteSkeletonGroup); this.siteSkeletonGroup = null; }
        if (this.dynamicRoofGroup && this.houseGroup) { this.houseGroup.remove(this.dynamicRoofGroup); this.dynamicRoofGroup = null; }
        this.currentPlotBounds = null;
        this.currentPoolBounds = null;
    }

    restoreSavedAiScene() {
        if (this.savedAiData) {
            this.applyAiBimScene(this.savedAiData);
            return true;
        }
        return false;
    }

    applyAiBimScene(aiData) {
        if (!aiData || !aiData.building) return;
        this.designMode = 'ai';
        this.savedAiData = aiData;
        this.activeAiData = aiData;
        const b = aiData.building;
        const groundMasses = Array.isArray(b.masses) ? b.masses.filter(m => (Number(m.startFloor) || 0) === 0) : [];
        const groundAreaSum = groundMasses.length > 0
            ? groundMasses.reduce((sum, m) => sum + ((Number(m.widthMeters) || 8) * (Number(m.depthMeters) || 8)), 0)
            : ((Number(b.widthMeters) || 14) * (Number(b.depthMeters) || 12));
        const areaApprox = Math.max(50, Math.round(groundAreaSum));
        const merged = {
            ...this.lastParams,
            area: areaApprox,
            floors: b.floors || 2,
            archStyle: b.style || this.currentArchStyle,
            modernConcept: b.shape === 'cantilever' ? 'cantilever' : (this.lastParams.modernConcept || 'cantilever'),
            fromAi: true
        };
        this.updateScene(merged);
        this.renderAiSceneComponents(aiData.sceneComponents || [], aiData.site || null);
        this.updateOverlayInfo();
        this.fitCameraToScene();
        if (this.isEngineeringDimMode) {
            this.buildEngineeringDimensions();
        }
    }

    updateOverlayInfo() {
        const el = document.getElementById('canvasOverlayInfo');
        if (!el) return;
        if (this.activeAiData?.building) {
            const b = this.activeAiData.building;
            const label = b.title || (b.shape ? b.shape.replace(/_/g, ' ').toUpperCase() : b.style);
            const floorsTxt = `${b.floors || 1} ${(b.floors || 1) === 1 ? 'Floor' : 'Floors'}`;
            const dimsTxt = `${Number(b.widthMeters || 0).toFixed(1)}×${Number(b.depthMeters || 0).toFixed(1)}m`;
            const matTxt = (b.facadeMaterial || 'stone').replace(/_/g, ' ');
            el.textContent = `${label} • ${floorsTxt} • ${dimsTxt} • ${matTxt}`;
            return;
        }
        const p = this.lastParams || {};
        const styleNames = {
            classic: 'Classic Villa',
            modern: 'Modern Villa',
            l_shape: 'L-Shape Courtyard',
            apartment: 'Multi-Story Building'
        };
        const st = styleNames[p.archStyle || this.currentArchStyle] || 'Custom BIM';
        const fl = p.floors || 2;
        const stone = (p.stoneType || 'Natural_Ruwaished').replace('Natural_', '').replace('Artificial_', '') + ' Stone';
        el.textContent = `${st} • ${fl} ${fl === 1 ? 'Floor' : 'Floors'} • ${stone}`;
    }

    fitCameraToScene() {
        if (!this.camera || !this.controls) return;
        const b = this.currentPlotBounds || this.currentRealBounds;
        if (!b) return;
        const span = Math.max(b.widthM || 18, b.depthM || 18);
        const h = (this.currentRealBounds?.totalHeightM || 6.4);
        const dist = Math.max(16, this.m2u(span) * 1.15);
        this.cameraTargetPos = new THREE.Vector3(dist * 0.72, Math.max(8.5, this.m2u(h) * 1.65 + dist * 0.32), dist * 0.82);
        this.controlsTargetPos = new THREE.Vector3(0, this.m2u(h) * 0.42, this.m2u(1.0));
        this.isCameraAnimating = true;
    }

    init(canvasId) {
        this.canvas = document.getElementById(canvasId);
        if (!this.canvas) return;

        const container = this.canvas.parentElement;
        const width = container.clientWidth || 800;
        const height = container.clientHeight || 480;

        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x0f172a);

        this.camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 1000);
        this.camera.position.set(0.2, 5.0, 16.0);

        this.renderer = new THREE.WebGLRenderer({
            canvas: this.canvas,
            antialias: true,
            alpha: false,
            powerPreference: 'high-performance'
        });
        this.renderer.setSize(width, height);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.05;

        this.textureFactory.setRenderer(this.renderer);

        this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.06;
        this.controls.maxPolarAngle = Math.PI / 2 - 0.02;
        this.controls.minDistance = 1.5;
        this.controls.maxDistance = 120;
        this.controls.target.set(0, 3.5, 0);
        // Immediately yield control to user on any mouse/touch/wheel interaction (never trap or fight user!)
        this.controls.addEventListener('start', () => {
            this.isCameraAnimating = false;
            this.isDroneOrbiting = false;
        });
        window.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.isInitialized) {
                this.setCameraPreset('iso');
            }
        });

        this.lightingManager = new LightingEnvironmentManager(this.scene);

        this.createGround();

        window.addEventListener('resize', () => this.onWindowResize());

        this.isInitialized = true;
        this.animate();
    }

    createGround() {
        const groundGeo = new THREE.PlaneGeometry(160, 160);
        const groundMat = new THREE.MeshStandardMaterial({
            color: 0x1e293b,
            roughness: 0.9,
            metalness: 0.1
        });
        const ground = new THREE.Mesh(groundGeo, groundMat);
        ground.rotation.x = -Math.PI / 2;
        ground.position.y = -0.05;
        ground.receiveShadow = true;
        this.scene.add(ground);

        // Grid lines (AutoCAD / Revit datum)
        const grid = new THREE.GridHelper(100, 40, 0x334155, 0x1e293b);
        grid.position.y = 0.01;
        this.scene.add(grid);
    }

    onWindowResize() {
        if (!this.canvas || !this.renderer || !this.camera) return;
        const container = this.canvas.parentElement;
        const width = container.clientWidth;
        const height = container.clientHeight;
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(width, height);
    }

    updateScene(params) {
        if (!this.isInitialized) return;
        const isFromAi = !!params?.fromAi;
        this.lastParams = { ...this.lastParams, ...params, fromAi: isFromAi };
        if (!isFromAi && this.designMode !== 'ai') {
            this.clearAiScene(true);
        }

        if (this.houseGroup) this.scene.remove(this.houseGroup);
        if (this.skeletonGroup) this.scene.remove(this.skeletonGroup);

        this.houseGroup = new THREE.Group();
        this.skeletonGroup = new THREE.Group();

        const p = this.lastParams;
        const area = Math.max(50, Number(p.area) || 250);
        const stoneType = p.stoneType || 'Natural_Ruwaished';
        const stoneFinish = p.stoneFinish || 'Mufajjar';
        const includeCornice = p.includeCornice ?? true;
        const columnCount = Number(p.columnCount ?? 2);
        const archStyle = p.archStyle || this.currentArchStyle || 'classic';
        const modernConcept = p.modernConcept || this.currentModernConcept || 'cantilever';
        const columnBars = p.columnBars || '6Bars';
        const courseHeight = Number(p.courseHeight) || 25;
        const stoneThickness = Number(p.stoneThickness) || 5;
        const jointStyle = p.jointStyle || 'recessed';
        const bondPattern = p.bondPattern || 'free_length';

        const aiB = this.activeAiData?.building || null;
        const floors = Math.max(1, Math.min(6, Number(aiB?.floors || p.floors) || 2));
        const floorHeightM = Math.max(2.8, Math.min(4.5, Number(aiB?.floorHeightMeters) || 3.2));
        const S = this.meterScale;
        const plinthHeightM = 0.42;

        // ── Resolve parametric masses in REAL METERS ──
        let masses = [];
        if (aiB && Array.isArray(aiB.masses) && aiB.masses.length > 0) {
            masses = aiB.masses.map((m, idx) => ({
                id: m.id || ('mass_' + idx),
                geometry: (m.geometry || 'box').toLowerCase(),
                posX: Number(m.posX) || 0,
                posZ: Number(m.posZ) || 0,
                startFloor: Math.max(0, Math.min(floors - 1, Number(m.startFloor) || 0)),
                floorCount: Math.max(1, Math.min(floors - (Number(m.startFloor) || 0), Number(m.floorCount) || 1)),
                widthMeters: Math.max(2.5, Number(m.widthMeters) || 10),
                depthMeters: Math.max(2.5, Number(m.depthMeters) || 8),
                rotationDeg: Number(m.rotationDeg) || 0,
                material: (m.material || aiB.facadeMaterial || 'stone').toLowerCase(),
                hasArches: !!m.hasArches,
                hasMashrabiya: !!m.hasMashrabiya,
                hasBalcony: !!m.hasBalcony
            }));
        } else {
            const baseW = Math.max(8, Math.min(26, Math.sqrt(area * 1.18)));
            const baseD = Math.max(7, Math.min(22, area / baseW));
            if (archStyle === 'l_shape') {
                masses = [
                    { id: 'main_wing', geometry: 'box', posX: -baseW * 0.12, posZ: -baseD * 0.22, startFloor: 0, floorCount: floors, widthMeters: baseW * 0.80, depthMeters: baseD * 0.48, rotationDeg: 0, material: 'stone', hasArches: false, hasMashrabiya: false, hasBalcony: floors > 1 },
                    { id: 'side_wing', geometry: 'box', posX: -baseW * 0.31, posZ: baseD * 0.22, startFloor: 0, floorCount: floors, widthMeters: baseW * 0.42, depthMeters: baseD * 0.48, rotationDeg: 0, material: 'stone', hasArches: false, hasMashrabiya: false, hasBalcony: false }
                ];
            } else if (archStyle === 'modern' && floors >= 2) {
                if (modernConcept === 'cantilever') {
                    masses = [
                        { id: 'ground_core', geometry: 'box', posX: -1.0, posZ: -0.8, startFloor: 0, floorCount: 1, widthMeters: baseW * 0.72, depthMeters: baseD * 0.74, rotationDeg: 0, material: 'stone', hasArches: false, hasMashrabiya: false, hasBalcony: false },
                        { id: 'upper_cantilever', geometry: 'box', posX: 1.5, posZ: 1.0, startFloor: 1, floorCount: floors - 1, widthMeters: baseW * 0.94, depthMeters: baseD * 0.82, rotationDeg: 0, material: 'exposed_concrete', hasArches: false, hasMashrabiya: false, hasBalcony: true }
                    ];
                } else if (modernConcept === 'cubic') {
                    masses = [
                        { id: 'cube_base', geometry: 'box', posX: 0, posZ: 0, startFloor: 0, floorCount: 1, widthMeters: baseW, depthMeters: baseD, rotationDeg: 0, material: 'stone', hasArches: false, hasMashrabiya: false, hasBalcony: false },
                        { id: 'cube_top', geometry: 'box', posX: -baseW * 0.12, posZ: -0.4, startFloor: 1, floorCount: floors - 1, widthMeters: baseW * 0.74, depthMeters: baseD * 0.86, rotationDeg: 0, material: 'exposed_concrete', hasArches: false, hasMashrabiya: false, hasBalcony: true }
                    ];
                } else {
                    masses = [
                        { id: 'horizon_base', geometry: 'box', posX: 0, posZ: 0, startFloor: 0, floorCount: 1, widthMeters: baseW * 0.92, depthMeters: baseD * 0.84, rotationDeg: 0, material: 'stone', hasArches: false, hasMashrabiya: false, hasBalcony: false },
                        { id: 'horizon_top', geometry: 'box', posX: 0, posZ: -0.4, startFloor: 1, floorCount: floors - 1, widthMeters: baseW * 1.10, depthMeters: baseD * 0.76, rotationDeg: 0, material: 'wood', hasArches: false, hasMashrabiya: false, hasBalcony: true }
                    ];
                }
            } else {
                masses = [
                    { id: 'main_body', geometry: 'box', posX: 0, posZ: 0, startFloor: 0, floorCount: floors, widthMeters: baseW, depthMeters: baseD, rotationDeg: 0, material: 'stone', hasArches: archStyle === 'classic', hasMashrabiya: false, hasBalcony: floors > 1 }
                ];
            }
        }

        let minXM = Infinity, maxXM = -Infinity, minZM = Infinity, maxZM = -Infinity, maxFloorEnd = 1;
        masses.forEach(m => {
            const hw = m.widthMeters / 2, hd = m.depthMeters / 2;
            minXM = Math.min(minXM, m.posX - hw);
            maxXM = Math.max(maxXM, m.posX + hw);
            minZM = Math.min(minZM, m.posZ - hd);
            maxZM = Math.max(maxZM, m.posZ + hd);
            maxFloorEnd = Math.max(maxFloorEnd, m.startFloor + m.floorCount);
        });
        const totalHeightM = plinthHeightM + maxFloorEnd * floorHeightM;
        this.currentRealBounds = {
            minX: minXM, maxX: maxXM, minZ: minZM, maxZ: maxZM,
            widthM: maxXM - minXM, depthM: maxZM - minZM,
            centerX: (minXM + maxXM) / 2, centerZ: (minZM + maxZM) / 2,
            plinthHeightM, floorHeightM, totalHeightM, floors: maxFloorEnd, masses
        };

        // ── Shared PBR Materials ──
        const { diffTexture, bumpTexture } = this.textureFactory.getStonePbrTextures(stoneType, stoneFinish, courseHeight, jointStyle, bondPattern, stoneThickness);
        diffTexture.repeat.set(2.5, 1.0);
        bumpTexture.repeat.set(2.5, 1.0);

        const concTex = this.textureFactory.getExposedConcreteTextures();
        concTex.diffTexture.repeat.set(2.0, 1.0);
        concTex.bumpTexture.repeat.set(2.0, 1.0);

        const mashTex = this.textureFactory.getMashrabiyaTexture();
        mashTex.repeat.set(2, 1.5);

        const stoneTrimColor = stoneType === 'Natural_Maan' ? 0xffffff : (stoneType === 'Natural_Ruwaished' ? 0xd8c59f : 0xb5afa3);
        const stonePlinthColor = stoneType === 'Natural_Maan' ? 0xd0cbbd : 0x7c6e5a;
        const baseBump = stoneFinish === 'Tabzeh' ? 0.05 : (stoneFinish === 'Honed' ? 0.008 : 0.042);

        const makeMat = (kind) => {
            if (kind.includes('concrete')) {
                return new THREE.MeshStandardMaterial({ map: concTex.diffTexture, bumpMap: concTex.bumpTexture, bumpScale: 0.03, roughness: 0.72, metalness: 0.06 });
            }
            if (kind.includes('glass')) {
                return new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transmission: 0.55, opacity: 0.78, transparent: true, roughness: 0.06, ior: 1.52, metalness: 0.15, clearcoat: 1.0 });
            }
            if (kind.includes('wood')) {
                return new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.62, metalness: 0.05 });
            }
            if (kind.includes('mashrabiya')) {
                return new THREE.MeshStandardMaterial({ map: mashTex, color: 0xe6cfa8, roughness: 0.65, metalness: 0.1 });
            }
            return new THREE.MeshStandardMaterial({ map: diffTexture, bumpMap: bumpTexture, bumpScale: baseBump * Math.min(1.5, Math.max(0.6, stoneThickness / 5)), roughness: stoneFinish === 'Honed' ? 0.38 : 0.8, metalness: 0.02 });
        };

        const stonePlinthMat = new THREE.MeshStandardMaterial({ color: stonePlinthColor, roughness: 0.82 });
        const stoneTrimMat = new THREE.MeshStandardMaterial({ color: stoneTrimColor, roughness: 0.55 });
        const floorSlabMat = new THREE.MeshStandardMaterial({ color: 0xd6d3cb, roughness: 0.65 });
        const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xdbeafe, transmission: 0.58, opacity: 0.82, transparent: true, roughness: 0.04, ior: 1.52, metalness: 0.12, clearcoat: 1.0 });
        const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.28, metalness: 0.85 });
        const shutterMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.42, metalness: 0.65 });
        const curtainMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9, transparent: true, opacity: 0.85 });
        const revealBackMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.95 });
        const warmSoffitMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.65 });
        const glassRailMat = new THREE.MeshPhysicalMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.38, roughness: 0.1, metalness: 0.2 });

        // ── Render every mass dynamically ──
        masses.forEach((m, mIdx) => {
            const mGroup = new THREE.Group();
            const mw = m.widthMeters * S;
            const md = m.depthMeters * S;
            const fh = floorHeightM * S;
            const plinthH = plinthHeightM * S;
            const mx = m.posX * S;
            const mz = m.posZ * S;

            mGroup.position.set(mx, 0, mz);
            if (m.rotationDeg) mGroup.rotation.y = (m.rotationDeg * Math.PI) / 180;

            const massMat = makeMat(m.material);
            const isPoly = m.geometry === 'hexagon' || m.geometry === 'octagon' || m.geometry === 'cylinder';
            const polySegs = m.geometry === 'hexagon' ? 6 : (m.geometry === 'octagon' ? 8 : 32);
            const polyR = Math.max(mw, md) / 2;

            if (m.startFloor === 0) {
                const pGeo = isPoly
                    ? new THREE.CylinderGeometry(polyR + 0.1, polyR + 0.14, plinthH, polySegs)
                    : new THREE.BoxGeometry(mw + 0.16, plinthH, md + 0.16);
                const pMesh = new THREE.Mesh(pGeo, stonePlinthMat);
                pMesh.position.y = plinthH / 2;
                pMesh.receiveShadow = true;
                mGroup.add(pMesh);
            }

            for (let fi = 0; fi < m.floorCount; fi++) {
                const globalFloor = m.startFloor + fi;
                const floorY = plinthH + globalFloor * fh;
                const slabH = 0.26 * S;
                const wallH = fh - slabH;

                const sGeo = isPoly
                    ? new THREE.CylinderGeometry(polyR + 0.14, polyR + 0.14, slabH, polySegs)
                    : new THREE.BoxGeometry(mw + 0.18, slabH, md + 0.18);
                const sMesh = new THREE.Mesh(sGeo, floorSlabMat);
                sMesh.position.y = floorY + slabH / 2;
                sMesh.castShadow = true;
                sMesh.receiveShadow = true;
                mGroup.add(sMesh);

                if (m.startFloor > 0 && fi === 0 && !isPoly) {
                    const soffit = new THREE.Mesh(new THREE.BoxGeometry(mw - 0.1, 0.06, md - 0.1), warmSoffitMat);
                    soffit.position.y = floorY - 0.02;
                    mGroup.add(soffit);
                    [[-mw * 0.42, md * 0.42], [mw * 0.42, md * 0.42]].forEach(([px, pz]) => {
                        const piloti = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * S, 0.18 * S, floorY, 12), darkMetalMat);
                        piloti.position.set(px, floorY / 2, pz);
                        piloti.castShadow = true;
                        mGroup.add(piloti);
                    });
                }

                const wGeo = isPoly
                    ? new THREE.CylinderGeometry(polyR, polyR, wallH, polySegs)
                    : new THREE.BoxGeometry(mw, wallH, md);
                const wMesh = new THREE.Mesh(wGeo, massMat);
                wMesh.position.y = floorY + slabH + wallH / 2;
                wMesh.castShadow = true;
                wMesh.receiveShadow = true;
                mGroup.add(wMesh);

                if (includeCornice && globalFloor > 0) {
                    const cGeo = isPoly
                        ? new THREE.CylinderGeometry(polyR + 0.18, polyR + 0.18, 0.18 * S, polySegs)
                        : new THREE.BoxGeometry(mw + 0.28, 0.18 * S, md + 0.28);
                    const cMesh = new THREE.Mesh(cGeo, stoneTrimMat);
                    cMesh.position.y = floorY + slabH / 2;
                    mGroup.add(cMesh);
                }

                if (isPoly) {
                    for (let v = 0; v < polySegs; v++) {
                        const a = (v / polySegs) * Math.PI * 2;
                        const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.1 * S, wallH + 0.04, 0.12 * S), darkMetalMat);
                        mullion.position.set(Math.sin(a) * polyR, floorY + slabH + wallH / 2, Math.cos(a) * polyR);
                        mullion.rotation.y = a;
                        mGroup.add(mullion);
                        const midA = ((v + 0.5) / polySegs) * Math.PI * 2;
                        const faceR = polyR * Math.cos(Math.PI / polySegs) + 0.03;
                        const faceW = 2 * polyR * Math.sin(Math.PI / polySegs) * 0.68;
                        const win = new THREE.Mesh(new THREE.BoxGeometry(faceW, wallH * 0.62, 0.06), glassMat);
                        win.position.set(Math.sin(midA) * faceR, floorY + slabH + wallH * 0.52, Math.cos(midA) * faceR);
                        win.rotation.y = midA;
                        mGroup.add(win);
                    }
                } else {
                    const frontZ = md / 2 + 0.03;
                    const winY = floorY + slabH + wallH * 0.52;
                    if (mIdx === 0 && globalFloor === 0) {
                        const doorH = Math.min(wallH * 0.88, 2.35 * S);
                        this.buildLuxuryEntranceDoorIn(mGroup, 0, floorY + slabH + doorH / 2, frontZ, 1.35 * S, doorH, darkMetalMat, stoneTrimMat);
                    }
                    const winCountSide = Math.max(1, Math.min(4, Math.floor(m.widthMeters / 4.2)));
                    for (let wi = 0; wi < winCountSide; wi++) {
                        const frac = (wi + 1) / (winCountSide + 1);
                        const wx = -mw / 2 + frac * mw;
                        if (mIdx === 0 && globalFloor === 0 && Math.abs(wx) < 1.1 * S) continue;
                        const ww = Math.min(mw / (winCountSide + 0.8), m.material.includes('concrete') || m.material.includes('glass') ? 2.4 * S : 1.35 * S);
                        const wh = m.material.includes('concrete') || m.material.includes('glass') ? wallH * 0.72 : wallH * 0.52;
                        this.buildArchitecturalWindowIn(mGroup, wx, winY, frontZ, ww, wh, 'front', stoneTrimMat, glassMat, darkMetalMat, shutterMat, curtainMat, revealBackMat, m.hasArches, m.material.includes('concrete'), !m.material.includes('glass'));

                        if (m.hasMashrabiya) {
                            const panel = new THREE.Mesh(new THREE.BoxGeometry(ww * 0.92, wh * 0.94, 0.05), new THREE.MeshStandardMaterial({ map: mashTex, color: 0xe7d3ae, roughness: 0.6 }));
                            panel.position.set(wx, winY, frontZ + 0.08);
                            mGroup.add(panel);
                        }
                        if (m.hasArches) {
                            const archGeo = new THREE.TorusGeometry(ww * 0.52, 0.09 * S, 8, 16, Math.PI);
                            const arch = new THREE.Mesh(archGeo, stoneTrimMat);
                            arch.position.set(wx, winY + wh * 0.42, frontZ + 0.09);
                            mGroup.add(arch);
                        }
                    }

                    const sw = Math.min(md * 0.34, 1.5 * S);
                    const sh = wallH * 0.52;
                    this.buildArchitecturalWindowIn(mGroup, mw / 2 + 0.03, winY, 0, sw, sh, 'side-right', stoneTrimMat, glassMat, darkMetalMat, shutterMat, curtainMat, revealBackMat, m.hasArches, false, true);
                    this.buildArchitecturalWindowIn(mGroup, -mw / 2 - 0.03, winY, 0, sw, sh, 'side-left', stoneTrimMat, glassMat, darkMetalMat, shutterMat, curtainMat, revealBackMat, m.hasArches, false, true);
                }

                if (m.hasBalcony && !isPoly) {
                    const railZ = md / 2 + 0.55 * S;
                    const balSlab = new THREE.Mesh(new THREE.BoxGeometry(mw * 0.86, 0.16 * S, 1.1 * S), floorSlabMat);
                    balSlab.position.set(0, floorY + 0.08 * S, md / 2 + 0.5 * S);
                    mGroup.add(balSlab);
                    const glassRail = new THREE.Mesh(new THREE.BoxGeometry(mw * 0.84, 0.95 * S, 0.05), glassRailMat);
                    glassRail.position.set(0, floorY + 0.62 * S, railZ);
                    mGroup.add(glassRail);
                    const handrail = new THREE.Mesh(new THREE.BoxGeometry(mw * 0.86, 0.06, 0.09), darkMetalMat);
                    handrail.position.set(0, floorY + 1.1 * S, railZ);
                    mGroup.add(handrail);
                }
            }

            const topY = plinthH + (m.startFloor + m.floorCount) * fh;
            const paraH = 0.72 * S;
            const pGeo = isPoly
                ? new THREE.CylinderGeometry(polyR + 0.1, polyR + 0.1, paraH, polySegs)
                : new THREE.BoxGeometry(mw + 0.12, paraH, md + 0.12);
            const pWall = new THREE.Mesh(pGeo, m.material.includes('glass') ? darkMetalMat : massMat);
            pWall.position.y = topY + paraH / 2;
            mGroup.add(pWall);

            const capGeo = isPoly
                ? new THREE.CylinderGeometry(polyR + 0.2, polyR + 0.2, 0.12 * S, polySegs)
                : new THREE.BoxGeometry(mw + 0.26, 0.12 * S, md + 0.26);
            const cap = new THREE.Mesh(capGeo, stoneTrimMat);
            cap.position.y = topY + paraH + 0.06 * S;
            mGroup.add(cap);

            if (!aiB && archStyle === 'classic' && mIdx === 0 && !isPoly && columnCount > 0) {
                this.buildClassicalPorticoIn(mGroup, mw, md, fh, columnCount, stoneTrimMat, plinthH);
            }

            this.houseGroup.add(mGroup);
        });

        this.buildStructuralSkeletonFromMasses(masses, floorHeightM, plinthHeightM, columnBars);

        this.scene.add(this.houseGroup);
        this.scene.add(this.skeletonGroup);

        this.applyXRayVisibility();
        this.updateOverlayInfo();

        if (this.isEngineeringDimMode) {
            this.buildEngineeringDimensions();
        }

        if (!p.fromAi && !this.activeAiData) {
            if (this.aiSiteGroup) { this.scene.remove(this.aiSiteGroup); this.aiSiteGroup = null; }
            if (this.siteSkeletonGroup) { this.scene.remove(this.siteSkeletonGroup); this.siteSkeletonGroup = null; }
            this.currentPlotBounds = null;
            this.currentPoolBounds = null;
            this.controls.target.set(this.currentRealBounds.centerX * S, this.m2u(totalHeightM * 0.42), this.currentRealBounds.centerZ * S);
        }
    }

    buildLuxuryEntranceDoorIn(parent, doorX, doorY, frontZ, doorW, doorH, darkMetalMat, stoneTrimMat) {
        const doorGroup = new THREE.Group();
        doorGroup.position.set(doorX, doorY, frontZ);
        const recess = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.18, doorH + 0.12, 0.12), stoneTrimMat);
        doorGroup.add(recess);
        const leaf = new THREE.Mesh(new THREE.BoxGeometry(doorW * 0.82, doorH * 0.94, 0.08), new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.38 }));
        leaf.position.set(0, 0, 0.04);
        doorGroup.add(leaf);
        const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, doorH * 0.48, 12), new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.9, roughness: 0.2 }));
        handle.position.set(-doorW * 0.28, 0, 0.09);
        doorGroup.add(handle);
        parent.add(doorGroup);
    }

    buildArchitecturalWindowIn(parent, posX, posY, posZ, width, height, orientation, trimMat, glassMat, metalMat, shutterMat, curtainMat, revealMat, isClassic, isModern, hasShutter = true) {
        const winGroup = new THREE.Group();
        winGroup.position.set(posX, posY, posZ);
        if (orientation === 'side-right') winGroup.rotation.y = Math.PI / 2;
        else if (orientation === 'side-left') winGroup.rotation.y = -Math.PI / 2;

        const cw = 0.07;
        const back = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.02), revealMat);
        back.position.z = -0.06;
        winGroup.add(back);

        const warm = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.9, height * 0.9), new THREE.MeshBasicMaterial({ color: 0xfeefc7 }));
        warm.position.z = -0.045;
        winGroup.add(warm);

        const glass = new THREE.Mesh(new THREE.BoxGeometry(width - cw * 1.4, height - cw * 1.4, 0.02), glassMat);
        glass.position.z = -0.01;
        winGroup.add(glass);

        const jambGeo = new THREE.BoxGeometry(cw, height + cw * 2, 0.09);
        const lj = new THREE.Mesh(jambGeo, trimMat); lj.position.set(-width / 2 - cw / 2, 0, 0.03); winGroup.add(lj);
        const rj = new THREE.Mesh(jambGeo, trimMat); rj.position.set(width / 2 + cw / 2, 0, 0.03); winGroup.add(rj);
        const top = new THREE.Mesh(new THREE.BoxGeometry(width + cw * 2, cw, 0.11), trimMat); top.position.set(0, height / 2 + cw / 2, 0.04); winGroup.add(top);
        const sill = new THREE.Mesh(new THREE.BoxGeometry(width + cw * 2 + 0.12, 0.07, 0.16), trimMat); sill.position.set(0, -height / 2 - cw / 2, 0.06); winGroup.add(sill);

        if (hasShutter) {
            const sh = Math.min(0.24, height * 0.2);
            const sb = new THREE.Mesh(new THREE.BoxGeometry(width, sh, 0.08), shutterMat);
            sb.position.set(0, height / 2 - sh / 2, 0.01);
            winGroup.add(sb);
        }
        const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.03, height, 0.06), metalMat);
        mullion.position.z = 0.005;
        winGroup.add(mullion);

        parent.add(winGroup);
    }

    buildClassicalPorticoIn(parent, w, d, fh, colCount, trimMat, plinthH) {
        const porticoW = Math.min(w * 0.52, 3.2);
        const porticoD = 1.2;
        const colH = fh - 0.25;
        const spacing = porticoW / (colCount + 1);
        for (let i = 1; i <= colCount; i++) {
            const cx = -porticoW / 2 + i * spacing;
            const col = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, colH, 16), trimMat);
            col.position.set(cx, plinthH + colH / 2, d / 2 + porticoD);
            col.castShadow = true;
            parent.add(col);
        }
        const ped = new THREE.Mesh(new THREE.BoxGeometry(porticoW + 0.4, 0.22, porticoD + 0.35), trimMat);
        ped.position.set(0, plinthH + colH + 0.11, d / 2 + porticoD / 2);
        parent.add(ped);
    }

    buildStructuralSkeletonFromMasses(masses, floorHeightM, plinthHeightM, columnBars) {
        const S = this.meterScale;
        const rebarMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.85, roughness: 0.25 });
        const stirrupMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.7, roughness: 0.3 });
        const concMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.8, transparent: true, opacity: 0.28 });
        const beamMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });

        const columns = [];
        const addCol = (xm, zm, topFloor) => {
            const existing = columns.find(c => Math.hypot(c.x - xm, c.z - zm) < 0.9);
            if (existing) {
                existing.topFloor = Math.max(existing.topFloor, topFloor);
                return;
            }
            columns.push({ x: Math.round(xm * 100) / 100, z: Math.round(zm * 100) / 100, topFloor });
        };

        masses.forEach(m => {
            const topF = m.startFloor + m.floorCount;
            const isPoly = m.geometry === 'hexagon' || m.geometry === 'octagon' || m.geometry === 'cylinder';
            if (isPoly) {
                const segs = m.geometry === 'hexagon' ? 6 : 8;
                const r = Math.max(m.widthMeters, m.depthMeters) / 2 * 0.92;
                for (let i = 0; i < segs; i++) {
                    const a = (i / segs) * Math.PI * 2;
                    addCol(m.posX + Math.sin(a) * r, m.posZ + Math.cos(a) * r, topF);
                }
                addCol(m.posX, m.posZ, topF);
            } else {
                const nx = Math.max(2, Math.ceil(m.widthMeters / 5.2) + 1);
                const nz = Math.max(2, Math.ceil(m.depthMeters / 5.2) + 1);
                for (let ix = 0; ix < nx; ix++) {
                    const cx = m.posX - m.widthMeters * 0.44 + (ix / (nx - 1)) * (m.widthMeters * 0.88);
                    for (let iz = 0; iz < nz; iz++) {
                        const cz = m.posZ - m.depthMeters * 0.44 + (iz / (nz - 1)) * (m.depthMeters * 0.88);
                        addCol(cx, cz, topF);
                    }
                }
            }
        });

        const clusterAxes = (vals) => {
            const sorted = [...vals].sort((a, b) => a - b);
            const axes = [];
            sorted.forEach(v => {
                if (axes.length === 0 || Math.abs(v - axes[axes.length - 1]) > 1.2) {
                    axes.push(Math.round(v * 100) / 100);
                }
            });
            return axes;
        };
        this.currentColumnAxes = {
            x: clusterAxes(columns.map(c => c.x)),
            z: clusterAxes(columns.map(c => c.z)),
            columns
        };

        const barCount = columnBars === '8Bars' ? 8 : (columnBars === '10Bars' ? 10 : 6);
        columns.forEach(col => {
            const x = col.x * S, z = col.z * S;
            const totalH = (plinthHeightM + col.topFloor * floorHeightM) * S;

            const fw = 1.35 * S, fh = 0.42 * S;
            const foot = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, fw), concMat);
            foot.position.set(x, fh / 2, z);
            this.skeletonGroup.add(foot);
            for (let t = -0.4; t <= 0.41; t += 0.4) {
                const bx = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, fw * 0.85, 6), rebarMat);
                bx.rotation.z = Math.PI / 2;
                bx.position.set(x, 0.06, z + t * S);
                this.skeletonGroup.add(bx);
                const bz = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, fw * 0.85, 6), rebarMat);
                bz.rotation.x = Math.PI / 2;
                bz.position.set(x + t * S, 0.08, z);
                this.skeletonGroup.add(bz);
            }

            const cMesh = new THREE.Mesh(new THREE.BoxGeometry(0.35 * S, totalH, 0.35 * S), concMat);
            cMesh.position.set(x, totalH / 2, z);
            this.skeletonGroup.add(cMesh);

            for (let b = 0; b < barCount; b++) {
                const ang = (b / barCount) * Math.PI * 2;
                const rr = 0.11 * S;
                const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, totalH + 0.35 * S, 6), rebarMat);
                bar.position.set(x + Math.cos(ang) * rr, (totalH + 0.35 * S) / 2, z + Math.sin(ang) * rr);
                this.skeletonGroup.add(bar);
            }

            const step = Math.max(0.2, 0.25 * S);
            const nSt = Math.min(24, Math.floor(totalH / step));
            for (let s = 1; s < nSt; s++) {
                const ring = new THREE.Mesh(new THREE.BoxGeometry(0.28 * S, 0.014, 0.28 * S), stirrupMat);
                ring.position.set(x, s * step, z);
                this.skeletonGroup.add(ring);
            }
        });

        masses.forEach(m => {
            const mx = m.posX * S, mz = m.posZ * S;
            const mw = m.widthMeters * S * 0.88, md = m.depthMeters * S * 0.88;
            for (let f = m.startFloor; f <= m.startFloor + m.floorCount; f++) {
                const by = (plinthHeightM + f * floorHeightM) * S;
                const bh = 0.28 * S, bw = 0.24 * S;
                [[mw, bh, bw, mx, by, mz - md / 2], [mw, bh, bw, mx, by, mz + md / 2], [bw, bh, md, mx - mw / 2, by, mz], [bw, bh, md, mx + mw / 2, by, mz]].forEach(([w, h, d, px, py, pz]) => {
                    const bm = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), beamMat);
                    bm.position.set(px, py, pz);
                    this.skeletonGroup.add(bm);
                });
            }
            const topY = (plinthHeightM + (m.startFloor + m.floorCount) * floorHeightM) * S;
            const jCount = 5;
            for (let j = 0; j < jCount; j++) {
                const jx = mx - mw / 2 + (j / (jCount - 1)) * mw;
                const joist = new THREE.Mesh(new THREE.BoxGeometry(0.11 * S, 0.20 * S, md), beamMat);
                joist.position.set(jx, topY - 0.1 * S, mz);
                this.skeletonGroup.add(joist);
            }
        });
    }

    buildLuxuryEntranceDoor(doorX, doorY, frontZ, doorW, doorH, darkMetalMat, stoneTrimMat) {
        const doorGroup = new THREE.Group();
        doorGroup.position.set(doorX, doorY, frontZ);

        // Recessed Entry Box
        const recessGeo = new THREE.BoxGeometry(doorW + 0.2, doorH + 0.15, 0.12);
        const recessMesh = new THREE.Mesh(recessGeo, stoneTrimMat);
        doorGroup.add(recessMesh);

        // Wood Door Leaf
        const leafGeo = new THREE.BoxGeometry(doorW * 0.80, doorH * 0.94, 0.08);
        const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.35 });
        const leafMesh = new THREE.Mesh(leafGeo, woodMat);
        leafMesh.position.set(0, 0, 0.04);
        doorGroup.add(leafMesh);

        // Brass Vertical Pull Handle
        const handleGeo = new THREE.CylinderGeometry(0.016, 0.016, 1.2, 16);
        const brassMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.9, roughness: 0.2 });
        const handleMesh = new THREE.Mesh(handleGeo, brassMat);
        handleMesh.position.set(-doorW * 0.28, 0, 0.10);
        doorGroup.add(handleMesh);

        // Outer Stone Door Frame
        const casingW = 0.14;
        const lintelGeo = new THREE.BoxGeometry(doorW + casingW * 2, casingW, 0.14);
        const lintelMesh = new THREE.Mesh(lintelGeo, stoneTrimMat);
        lintelMesh.position.set(0, doorH / 2 + casingW / 2, 0.06);
        lintelMesh.castShadow = true;
        doorGroup.add(lintelMesh);

        this.houseGroup.add(doorGroup);
    }

    buildArchitecturalWindow(posX, posY, posZ, width, height, orientation, trimMat, glassMat, metalMat, shutterMat, curtainMat, revealMat, isClassic, isModern, hasShutter = true) {
        const winGroup = new THREE.Group();
        winGroup.position.set(posX, posY, posZ);

        if (orientation === 'side-right') winGroup.rotation.y = Math.PI / 2;
        else if (orientation === 'side-left') winGroup.rotation.y = -Math.PI / 2;

        const casingW = 0.12; // 12cm stone architrave width
        const casingThick = 0.10; // 10cm stone thickness
        const revealDepth = 0.16; // 16cm recessed wall reveal depth

        // ──────────────── 1. RECESSED WALL REVEAL CAVITY (غاطس الشباك في الجدار) ────────────────
        const revealBoxGeo = new THREE.BoxGeometry(width, height, 0.02);
        const revealBackMesh = new THREE.Mesh(revealBoxGeo, revealMat);
        revealBackMesh.position.z = -revealDepth;
        winGroup.add(revealBackMesh);

        // Subtle warm interior glow backing
        const warmBackGeo = new THREE.PlaneGeometry(width * 0.95, height * 0.95);
        const warmBackMesh = new THREE.Mesh(warmBackGeo, new THREE.MeshBasicMaterial({ color: 0xffedd5 }));
        warmBackMesh.position.z = -revealDepth + 0.01;
        winGroup.add(warmBackMesh);

        // Elegant Pleated Interior Curtains (ستائر شيفون داخلية مطوية)
        const curtainGeo = new THREE.BoxGeometry(width * 0.92, height * 0.90, 0.02);
        const curtainMesh = new THREE.Mesh(curtainGeo, curtainMat);
        curtainMesh.position.set(0, 0, -revealDepth + 0.03);
        winGroup.add(curtainMesh);

        // ──────────────── 2. FOUR-PIECE HOLLOW STONE ARCHITRAVE (برواز الحجر المفرغ) ────────────────
        // A. Left Stone Jamb (سلاح حجر أيسر)
        const jambGeo = new THREE.BoxGeometry(casingW, height + casingW * 2, casingThick);
        const leftJamb = new THREE.Mesh(jambGeo, trimMat);
        leftJamb.position.set(-width / 2 - casingW / 2, 0, casingThick / 2);
        leftJamb.castShadow = true;
        winGroup.add(leftJamb);

        // B. Right Stone Jamb (سلاح حجر أيمن)
        const rightJamb = new THREE.Mesh(jambGeo, trimMat);
        rightJamb.position.set(width / 2 + casingW / 2, 0, casingThick / 2);
        rightJamb.castShadow = true;
        winGroup.add(rightJamb);

        // C. Top Stone Lintel (كشفة حجرية علوية)
        const lintelGeo = new THREE.BoxGeometry(width + casingW * 2, casingW, casingThick + 0.02);
        const topLintel = new THREE.Mesh(lintelGeo, trimMat);
        topLintel.position.set(0, height / 2 + casingW / 2, (casingThick + 0.02) / 2);
        topLintel.castShadow = true;
        winGroup.add(topLintel);

        // D. Bottom Stone Sill (برطاش حجري مائل مع تصريف وبروز 8 سم)
        const sillGeo = new THREE.BoxGeometry(width + casingW * 2 + 0.20, 0.10, 0.24);
        const stoneSill = new THREE.Mesh(sillGeo, trimMat);
        stoneSill.position.set(0, -height / 2 - casingW / 2 - 0.03, 0.10);
        stoneSill.rotation.x = 0.04; // Gentle drip slope
        stoneSill.castShadow = true;
        winGroup.add(stoneSill);

        // E. Classic Keystone Arch Crown (حجر تاج/قفل مائل كلاسيكي)
        if (isClassic) {
            const crownGeo = new THREE.BoxGeometry(width + casingW * 2 + 0.14, 0.12, 0.14);
            const crownMesh = new THREE.Mesh(crownGeo, trimMat);
            crownMesh.position.set(0, height / 2 + casingW + 0.06, 0.06);
            crownMesh.castShadow = true;
            winGroup.add(crownMesh);

            const keystoneGeo = new THREE.BoxGeometry(0.20, 0.22, 0.18);
            const keystoneMesh = new THREE.Mesh(keystoneGeo, trimMat);
            keystoneMesh.position.set(0, height / 2 + casingW + 0.08, 0.08);
            keystoneMesh.castShadow = true;
            winGroup.add(keystoneMesh);
        }

        // ──────────────── 3. MOTORIZED ROLLING SHUTTER BOX (صندوق أباجور ألمنيوم معزول علوي) ────────────────
        const shutterHeight = hasShutter ? Math.min(0.38, height * 0.22) : 0;
        const glassHeight = height - shutterHeight;
        const glassCenterY = -shutterHeight / 2;

        if (hasShutter && shutterHeight > 0) {
            // Shutter Box Housing
            const sBoxGeo = new THREE.BoxGeometry(width - 0.02, shutterHeight, 0.12);
            const sBoxMesh = new THREE.Mesh(sBoxGeo, shutterMat);
            sBoxMesh.position.set(0, height / 2 - shutterHeight / 2, -0.02);
            winGroup.add(sBoxMesh);

            // Horizontal Aluminum Slat Grooves
            const numSlats = 5;
            const slatH = shutterHeight / numSlats;
            for (let s = 1; s < numSlats; s++) {
                const slatLineGeo = new THREE.BoxGeometry(width - 0.04, 0.012, 0.125);
                const slatLine = new THREE.Mesh(slatLineGeo, metalMat);
                slatLine.position.set(0, height / 2 - s * slatH, -0.018);
                winGroup.add(slatLine);
            }
        }

        // ──────────────── 4. ALUMINUM THERMAL-BREAK SUBFRAME & SASHES ────────────────
        const frameThick = 0.035;
        const frameDepth = 0.08;

        // Outer Hollow Aluminum Perimeter Subframe
        const frameLeft = new THREE.Mesh(new THREE.BoxGeometry(frameThick, glassHeight, frameDepth), metalMat);
        frameLeft.position.set(-width / 2 + frameThick / 2, glassCenterY, -0.04);
        winGroup.add(frameLeft);

        const frameRight = new THREE.Mesh(new THREE.BoxGeometry(frameThick, glassHeight, frameDepth), metalMat);
        frameRight.position.set(width / 2 - frameThick / 2, glassCenterY, -0.04);
        winGroup.add(frameRight);

        const frameTop = new THREE.Mesh(new THREE.BoxGeometry(width, frameThick, frameDepth), metalMat);
        frameTop.position.set(0, glassCenterY + glassHeight / 2 - frameThick / 2, -0.04);
        winGroup.add(frameTop);

        const frameBottom = new THREE.Mesh(new THREE.BoxGeometry(width, frameThick, frameDepth), metalMat);
        frameBottom.position.set(0, glassCenterY - glassHeight / 2 + frameThick / 2, -0.04);
        winGroup.add(frameBottom);

        // Center Vertical Mullion (قاطع ألمنيوم رأسي)
        const centerMullion = new THREE.Mesh(new THREE.BoxGeometry(0.045, glassHeight, frameDepth), metalMat);
        centerMullion.position.set(0, glassCenterY, -0.04);
        winGroup.add(centerMullion);

        // Metallic Sash Handles (مقابض ألمنيوم للدرفات)
        const handleGeo = new THREE.BoxGeometry(0.015, 0.14, 0.03);
        const handleMesh1 = new THREE.Mesh(handleGeo, metalMat);
        handleMesh1.position.set(-0.04, glassCenterY, -0.01);
        winGroup.add(handleMesh1);

        const handleMesh2 = new THREE.Mesh(handleGeo, metalMat);
        handleMesh2.position.set(0.04, glassCenterY, -0.01);
        winGroup.add(handleMesh2);

        // ──────────────── 5. CRYSTAL-CLEAR DOUBLE GLAZING PANES ────────────────
        const glassGeo = new THREE.BoxGeometry(width - frameThick * 2, glassHeight - frameThick * 2, 0.018);
        const glassMesh = new THREE.Mesh(glassGeo, glassMat);
        glassMesh.position.set(0, glassCenterY, -0.04);
        winGroup.add(glassMesh);

        // Modern Vertical Stone Blades
        if (isModern) {
            const bladeGeo = new THREE.BoxGeometry(0.08, height + 0.3, 0.28);
            const leftBlade = new THREE.Mesh(bladeGeo, trimMat);
            leftBlade.position.set(-width / 2 - casingW - 0.06, 0, 0.12);
            leftBlade.castShadow = true;
            winGroup.add(leftBlade);

            const rightBlade = new THREE.Mesh(bladeGeo, trimMat);
            rightBlade.position.set(width / 2 + casingW + 0.06, 0, 0.12);
            rightBlade.castShadow = true;
            winGroup.add(rightBlade);
        }

        this.houseGroup.add(winGroup);
    }

    buildClassicalPortico(w, d, fh, colCount, trimMat) {
        const porticoW = Math.min(5.2, w * 0.55);
        const porticoD = 2.0;
        const porticoZ = d / 2 + porticoD / 2;

        const colRadius = 0.22;
        const colH = fh - 0.4;
        const colGeo = new THREE.CylinderGeometry(colRadius * 0.88, colRadius, colH, 24);

        const spacing = porticoW / (colCount + 1);
        for (let i = 1; i <= colCount; i++) {
            const cx = -porticoW / 2 + i * spacing;

            const col = new THREE.Mesh(colGeo, trimMat);
            col.position.set(cx, 0.42 + colH / 2, d / 2 + porticoD);
            col.castShadow = true;
            this.houseGroup.add(col);

            // Capital (تاج العمود)
            const cap = new THREE.Mesh(new THREE.BoxGeometry(colRadius * 2.8, 0.22, colRadius * 2.8), trimMat);
            cap.position.set(cx, 0.42 + colH + 0.11, d / 2 + porticoD);
            this.houseGroup.add(cap);
        }

        // Portico Entablature & Pediment (المثلث المعماري الكلاسيكي)
        const pedGeo = new THREE.BoxGeometry(porticoW + 0.6, 0.35, porticoD + 0.6);
        const pedMesh = new THREE.Mesh(pedGeo, trimMat);
        pedMesh.position.set(0, 0.42 + colH + 0.35, porticoZ);
        pedMesh.castShadow = true;
        this.houseGroup.add(pedMesh);
    }

    buildStructuralSkeleton(floors, floorHeight, baseWidth, baseDepth, columnBars) {
        const colTotalH = floors * floorHeight;
        const rebarBarMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.85, roughness: 0.25 }); // High-tensile steel
        const stirrupMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.7, roughness: 0.3 }); // Amber stirrup wire
        const concreteTransMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.8, transparent: true, opacity: 0.26 });
        const tieBeamMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });

        const colPositions = [
            [-baseWidth * 0.42, -baseDepth * 0.42],
            [baseWidth * 0.42, -baseDepth * 0.42],
            [-baseWidth * 0.42, baseDepth * 0.42],
            [baseWidth * 0.42, baseDepth * 0.42],
            [0, -baseDepth * 0.42],
            [0, baseDepth * 0.42]
        ];

        // 1. ISOLATED FOOTINGS WITH LOWER REBAR MESH (قواعد مسلحة مع فرش وغطاء)
        colPositions.forEach(pos => {
            const footW = 1.35;
            const footH = 0.42;
            const footGeo = new THREE.BoxGeometry(footW, footH, footW);
            const footMesh = new THREE.Mesh(footGeo, concreteTransMat);
            footMesh.position.set(pos[0], footH / 2, pos[1]);
            this.skeletonGroup.add(footMesh);

            // Rebar Mesh (فرش وغطاء)
            for (let m = -0.5; m <= 0.5; m += 0.25) {
                const barX = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.1, 6), rebarBarMat);
                barX.rotation.z = Math.PI / 2;
                barX.position.set(pos[0], 0.08, pos[1] + m);
                this.skeletonGroup.add(barX);

                const barZ = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.1, 6), rebarBarMat);
                barZ.rotation.x = Math.PI / 2;
                barZ.position.set(pos[0] + m, 0.11, pos[1]);
                this.skeletonGroup.add(barZ);
            }

            // Column Neck (رقبة العامود)
            const neckGeo = new THREE.BoxGeometry(0.36, 0.45, 0.36);
            const neckMesh = new THREE.Mesh(neckGeo, concreteTransMat);
            neckMesh.position.set(pos[0], footH + 0.22, pos[1]);
            this.skeletonGroup.add(neckMesh);
        });

        // 2. GROUND TIE BEAMS / SHANNAJAT (الميد والشناجات الأرضية)
        const tieH = 0.38;
        const tieW = 0.30;
        const tieY = 0.42 + tieH / 2;

        [-baseDepth * 0.42, 0, baseDepth * 0.42].forEach(tz => {
            const beamGeo = new THREE.BoxGeometry(baseWidth * 0.84, tieH, tieW);
            const beamMesh = new THREE.Mesh(beamGeo, tieBeamMat);
            beamMesh.position.set(0, tieY, tz);
            this.skeletonGroup.add(beamMesh);
        });

        [-baseWidth * 0.42, 0, baseWidth * 0.42].forEach(tx => {
            const beamGeo = new THREE.BoxGeometry(tieW, tieH, baseDepth * 0.84);
            const beamMesh = new THREE.Mesh(beamGeo, tieBeamMat);
            beamMesh.position.set(tx, tieY, 0);
            this.skeletonGroup.add(beamMesh);
        });

        // 3. REINFORCED COLUMNS WITH LONGITUDINAL BARS & SEISMIC STIRRUPS
        colPositions.forEach(pos => {
            const cGeo = new THREE.BoxGeometry(0.38, colTotalH, 0.38);
            const cMesh = new THREE.Mesh(cGeo, concreteTransMat);
            cMesh.position.set(pos[0], colTotalH / 2, pos[1]);
            this.skeletonGroup.add(cMesh);

            const barCount = columnBars === "8Bars" ? 8 : (columnBars === "10Bars" ? 10 : 6);
            for (let b = 0; b < barCount; b++) {
                const angle = (b / barCount) * Math.PI * 2;
                const r = 0.13;
                const bx = pos[0] + Math.cos(angle) * r;
                const bz = pos[1] + Math.sin(angle) * r;

                // Main Bar
                const barGeo = new THREE.CylinderGeometry(0.014, 0.014, colTotalH + 0.45, 8);
                const barMesh = new THREE.Mesh(barGeo, rebarBarMat);
                barMesh.position.set(bx, (colTotalH + 0.45) / 2, bz);
                this.skeletonGroup.add(barMesh);

                // Starter Dowel Hook (أشاير السطح)
                const hookGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.22, 8);
                const hookMesh = new THREE.Mesh(hookGeo, rebarBarMat);
                hookMesh.rotation.z = Math.PI / 3;
                hookMesh.position.set(bx + 0.08, colTotalH + 0.45, bz);
                this.skeletonGroup.add(hookMesh);
            }

            // Stirrups (الكانات)
            const numStirrups = Math.floor(colTotalH / 0.18);
            for (let s = 0; s < numStirrups; s++) {
                const sy = s * 0.18 + 0.10;
                const ringGeo = new THREE.BoxGeometry(0.30, 0.012, 0.30);
                const ringMesh = new THREE.Mesh(ringGeo, stirrupMat);
                ringMesh.position.set(pos[0], sy, pos[1]);
                this.skeletonGroup.add(ringMesh);
            }
        });

        // 4. RIBBED SLAB JOISTS & HOLLOW BLOCKS (أعصاب السقف وطوب الهوردي)
        for (let f = 1; f <= floors; f++) {
            const slabY = 0.42 + f * floorHeight;
            const joistCount = 7;
            const jSpacing = (baseWidth * 0.8) / (joistCount - 1);
            for (let j = 0; j < joistCount; j++) {
                const jx = -baseWidth * 0.4 + j * jSpacing;
                const jGeo = new THREE.BoxGeometry(0.15, 0.26, baseDepth * 0.84);
                const jMesh = new THREE.Mesh(jGeo, tieBeamMat);
                jMesh.position.set(jx, slabY - 0.13, 0);
                this.skeletonGroup.add(jMesh);

                // Rebar in Joist
                const jBar = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, baseDepth * 0.84, 6), rebarBarMat);
                jBar.rotation.x = Math.PI / 2;
                jBar.position.set(jx, slabY - 0.20, 0);
                this.skeletonGroup.add(jBar);
            }
        }
    }

    buildFurnishedInterior(baseWidth, baseDepth, plinthHeight) {
        const interiorGroup = new THREE.Group();
        interiorGroup.position.set(0, plinthHeight + 0.02, 0);

        // Living Room Sofa
        const sofaMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 });
        const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.45, 0.9), sofaMat);
        sofaBase.position.set(0, 0.22, -baseDepth * 0.2);
        interiorGroup.add(sofaBase);

        const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.55, 0.25), sofaMat);
        sofaBack.position.set(0, 0.65, -baseDepth * 0.2 - 0.32);
        interiorGroup.add(sofaBack);

        // Marble Coffee Table
        const tableMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2 });
        const table = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.35, 0.7), tableMat);
        table.position.set(0, 0.18, -baseDepth * 0.2 + 0.9);
        interiorGroup.add(table);

        this.houseGroup.add(interiorGroup);
    }

    toggleXRayMode() {
        this.isXRayMode = !this.isXRayMode;
        this.applyXRayVisibility();

        const btn = document.getElementById('xrayBtn');
        const text = document.getElementById('xrayBtnText');
        if (btn && text) {
            if (this.isXRayMode) {
                btn.className = 'px-3 py-1.5 rounded-xl border border-indigo-500 text-xs font-bold text-white bg-indigo-600 shadow-sm flex items-center gap-1.5 transition-all cursor-pointer';
                text.innerText = 'عرض الحجر المصمت';
            } else {
                btn.className = 'px-3 py-1.5 rounded-xl border border-slate-700 text-xs font-bold text-slate-200 bg-slate-800 hover:bg-slate-750 shadow-sm flex items-center gap-1.5 transition-all cursor-pointer';
                text.innerText = 'رؤية الهيكل العظم';
            }
        }
    }

    applyXRayVisibility() {
        if (this.houseGroup) {
            this.houseGroup.traverse(child => {
                if (child.isMesh && child.material) {
                    if (child.userData.origOpacity === undefined) {
                        child.userData.origOpacity = child.material.opacity;
                        child.userData.origTransparent = child.material.transparent;
                    }
                    if (this.isXRayMode) {
                        child.material.transparent = true;
                        child.material.opacity = 0.08;
                    } else {
                        child.material.transparent = child.userData.origTransparent;
                        child.material.opacity = child.userData.origOpacity;
                    }
                }
            });
        }
        if (this.aiSiteGroup) {
            this.aiSiteGroup.traverse(child => {
                if (child.isMesh && child.material && child.userData.solidBim) {
                    if (child.userData.origOpacity === undefined) {
                        child.userData.origOpacity = child.material.opacity;
                        child.userData.origTransparent = child.material.transparent;
                    }
                    if (this.isXRayMode) {
                        child.material.transparent = true;
                        child.material.opacity = 0.12;
                    } else {
                        child.material.transparent = child.userData.origTransparent;
                        child.material.opacity = child.userData.origOpacity;
                    }
                }
            });
        }
        if (this.skeletonGroup) this.skeletonGroup.visible = this.isXRayMode;
        if (this.siteSkeletonGroup) this.siteSkeletonGroup.visible = this.isXRayMode;
    }

    setCameraPreset(preset) {
        if (!this.camera || !this.controls) return;
        this.isDroneOrbiting = false;

        const targetLook = new THREE.Vector3(0, 3.5, 0);
        let targetPos = new THREE.Vector3(0.2, 5.0, 16.0);

        if (preset === 'front') {
            targetPos = new THREE.Vector3(0.2, 4.5, 15.5);
        } else if (preset === 'iso') {
            targetPos = new THREE.Vector3(14.0, 11.0, 15.0);
        } else if (preset === 'interior') {
            const rb = this.currentRealBounds || { centerX: 0, centerZ: 0, maxZ: 6 };
            const S = this.meterScale || 0.55;
            targetPos = new THREE.Vector3(rb.centerX * S + 1.8, 2.2, rb.maxZ * S + 2.8);
            targetLook.set(rb.centerX * S, 1.5, rb.centerZ * S);
        } else if (preset === 'macro') {
            const rb = this.currentRealBounds || { maxZ: 6, centerX: 0, totalHeightM: 6.4 };
            const S = this.meterScale || 0.55;
            const faceZ = rb.maxZ * S;
            const cx = rb.centerX * S;
            targetPos = new THREE.Vector3(cx + 2.6, 2.4, faceZ + 4.2);
            targetLook.set(cx, 2.0, faceZ);
        }

        this.cameraTargetPos = targetPos;
        this.controlsTargetPos = targetLook;
        this.isCameraAnimating = true;

        ['front', 'iso', 'interior', 'macro'].forEach(p => {
            const btn = document.getElementById('cam-btn-' + p);
            if (btn) {
                if (p === preset) {
                    btn.className = 'px-2.5 py-1 rounded-lg bg-indigo-600 text-white font-bold text-[11px] shadow-sm flex items-center gap-1 transition-all cursor-pointer';
                } else {
                    btn.className = 'px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium text-[11px] flex items-center gap-1 transition-all cursor-pointer';
                }
            }
        });
    }

    toggleDroneOrbit() {
        this.isDroneOrbiting = !this.isDroneOrbiting;
        const btn = document.getElementById('droneOrbitBtn');
        if (btn) {
            if (this.isDroneOrbiting) {
                btn.className = 'px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold text-[11px] shadow-sm flex items-center gap-1 transition-all cursor-pointer';
            } else {
                btn.className = 'px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium text-[11px] flex items-center gap-1 transition-all cursor-pointer';
            }
        }
    }

    renderAiSceneComponents(components, siteSpec = null) {
        if (!this.scene) return;
        if (this.aiSiteGroup) this.scene.remove(this.aiSiteGroup);
        if (this.siteSkeletonGroup) this.scene.remove(this.siteSkeletonGroup);

        this.aiSiteGroup = new THREE.Group();
        this.siteSkeletonGroup = new THREE.Group();
        this.currentPoolBounds = null;
        this.currentPlotBounds = null;

        if (!Array.isArray(components) || components.length === 0) {
            this.scene.add(this.aiSiteGroup);
            this.scene.add(this.siteSkeletonGroup);
            return;
        }

        const S = this.meterScale;
        const rb = this.currentRealBounds || { minX: -8, maxX: 8, minZ: -7, maxZ: 7, widthM: 16, depthM: 14, centerX: 0, centerZ: 0 };

        const fenceComp = components.find(c => (c.type || '').toLowerCase() === 'fence');
        const plotW = Math.max(Number(fenceComp?.width) || Number(siteSpec?.landWidthMeters) || (rb.widthM + 5.0), rb.widthM + 3.0);
        const plotD = Math.max(Number(fenceComp?.depth) || Number(siteSpec?.landDepthMeters) || (rb.depthM + 6.0), rb.depthM + 3.5);
        const plotCZ = rb.centerZ;
        this.currentPlotBounds = { widthM: plotW, depthM: plotD, centerX: rb.centerX, centerZ: plotCZ };

        const groundMasses = (rb.masses || []).filter(m => m.startFloor === 0);
        const overlapsBuilding = (x, z, pad = 2.0) => groundMasses.some(m =>
            Math.abs(x - m.posX) < (m.widthMeters / 2 + pad) &&
            Math.abs(z - m.posZ) < (m.depthMeters / 2 + pad)
        );
        const resolveSafePos = (x, z, pad = 1.8) => {
            let nx = Math.max(rb.centerX - plotW / 2 + 2.0, Math.min(rb.centerX + plotW / 2 - 2.0, x));
            let nz = Math.max(plotCZ - plotD / 2 + 2.0, Math.min(plotCZ + plotD / 2 - 2.0, z));
            if (overlapsBuilding(nx, nz, pad)) {
                nz = Math.min(plotCZ + plotD / 2 - 2.5, rb.maxZ + pad + 2.2);
            }
            return [nx, nz];
        };

        const matStoneRim = new THREE.MeshStandardMaterial({ color: 0xe7e5e0, roughness: 0.62 });
        const matMosaic = new THREE.MeshStandardMaterial({ color: 0x0c4a6e, roughness: 0.45 });
        const matWater = new THREE.MeshPhysicalMaterial({ color: 0x0284c7, roughness: 0.08, metalness: 0.15, transmission: 0.6, transparent: true, opacity: 0.82, clearcoat: 1.0 });
        const matTrunk = new THREE.MeshStandardMaterial({ color: 0x6b3e1f, roughness: 0.92 });
        const matFenceStone = new THREE.MeshStandardMaterial({ color: 0xd9cdb8, roughness: 0.78 });
        const matColumn = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.65 });
        const matWood = new THREE.MeshStandardMaterial({ color: 0x7c4a1d, roughness: 0.72 });
        const matGateSteel = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.82 });

        const xrConc = new THREE.MeshStandardMaterial({ color: 0x64748b, transparent: true, opacity: 0.32 });
        const xrWaterproof = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, transparent: true, opacity: 0.48, wireframe: true });
        const xrRebar = new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.8, roughness: 0.25 });
        const xrCageMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, wireframe: true });

        const markSolid = (mesh) => { mesh.userData.solidBim = true; return mesh; };

        components.forEach(c => {
            const type = (c.type || '').toLowerCase();
            const sub = (c.subType || '').toLowerCase();
            const rawX = Number(c.posX) || 0, rawZ = Number(c.posZ) || 0;
            const wM = Math.max(1.5, Number(c.width) || 4);
            const dM = Math.max(1.5, Number(c.depth) || 4);
            const hM = Math.max(0.2, Number(c.height) || 1.8);

            if (type === 'garden') {
                const isSand = sub.includes('sand');
                const isPaving = sub.includes('paving') || sub.includes('stone') || sub.includes('gravel');
                const tex = this.textureFactory.getGroundSurfaceTexture(isSand ? 'red_sand' : (isPaving ? 'stone_paving' : 'grass'));
                tex.repeat.set(Math.max(3, wM / 3), Math.max(3, dM / 3));
                const gColor = isSand ? (c.colorHex && c.colorHex !== '#22c55e' ? c.colorHex : '#c26a4a')
                             : isPaving ? (c.colorHex && c.colorHex !== '#22c55e' ? c.colorHex : '#d6d3cd')
                             : 0x4d7c43;
                const gMat = new THREE.MeshStandardMaterial({ map: tex, color: gColor, roughness: isSand ? 0.96 : 0.92 });
                const gw = wM * S, gd = dM * S;
                const gx = Math.max(rb.centerX - plotW / 2 + wM / 2 + 0.5, Math.min(rb.centerX + plotW / 2 - wM / 2 - 0.5, rawX));
                const gz = Math.max(plotCZ - plotD / 2 + dM / 2 + 0.5, Math.min(plotCZ + plotD / 2 - dM / 2 - 0.5, rawZ));
                const lawn = new THREE.Mesh(new THREE.BoxGeometry(gw, 0.08, gd), gMat);
                lawn.position.set(gx * S, 0.04, gz * S);
                lawn.receiveShadow = true;
                this.aiSiteGroup.add(lawn);

                // Architectural stone garden curb edging
                const curbH = 0.11, curbT = 0.10;
                [[gw + curbT, curbH, curbT, gx * S, curbH / 2, gz * S - gd / 2],
                 [gw + curbT, curbH, curbT, gx * S, curbH / 2, gz * S + gd / 2],
                 [curbT, curbH, gd, gx * S - gw / 2, curbH / 2, gz * S],
                 [curbT, curbH, gd, gx * S + gw / 2, curbH / 2, gz * S]].forEach(([cw, ch, cd, cxp, cyp, czp]) => {
                    const curb = markSolid(new THREE.Mesh(new THREE.BoxGeometry(cw, ch, cd), matStoneRim));
                    curb.position.set(cxp, cyp, czp);
                    curb.receiveShadow = true;
                    this.aiSiteGroup.add(curb);
                });

                // Stepping stone walkway + warm architectural bollard lights
                const stepsCount = Math.max(3, Math.min(7, Math.floor(gd / 0.75)));
                for (let si = 0; si < stepsCount; si++) {
                    const st = markSolid(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.05, 0.36), matStoneRim));
                    st.position.set(gx * S, 0.09, gz * S - gd * 0.38 + (si / Math.max(1, stepsCount - 1)) * gd * 0.76);
                    st.receiveShadow = true;
                    this.aiSiteGroup.add(st);
                }
                const bollardMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.7 });
                const glowMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 1.4, roughness: 0.2 });
                [[-gw * 0.42, -gd * 0.42], [gw * 0.42, gd * 0.42]].forEach(([bx, bz]) => {
                    const post = markSolid(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.42, 8), bollardMat));
                    post.position.set(gx * S + bx, 0.21, gz * S + bz);
                    post.castShadow = true;
                    this.aiSiteGroup.add(post);
                    const lamp = markSolid(new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.10, 8), glowMat));
                    lamp.position.set(gx * S + bx, 0.38, gz * S + bz);
                    this.aiSiteGroup.add(lamp);
                });
            } else if (type === 'pool') {
                const [pxM, pzM] = resolveSafePos(rawX, rawZ, Math.max(wM, dM) * 0.42);
                const px = pxM * S, pz = pzM * S, pw = wM * S, pd = dM * S;
                const isCirc = sub.includes('circ');
                const isInf = sub.includes('inf');
                this.currentPoolBounds = { xM: pxM, zM: pzM, wM, dM, isCirc, isInf };

                if (isCirc) {
                    const r = Math.max(pw, pd) / 2;
                    const coping = markSolid(new THREE.Mesh(new THREE.TorusGeometry(r + 0.14, 0.16, 10, 32), matStoneRim));
                    coping.rotation.x = Math.PI / 2;
                    coping.position.set(px, 0.16, pz);
                    this.aiSiteGroup.add(coping);

                    const basin = markSolid(new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.18, 32), matMosaic));
                    basin.position.set(px, 0.09, pz);
                    this.aiSiteGroup.add(basin);

                    const water = markSolid(new THREE.Mesh(new THREE.CylinderGeometry(r - 0.04, r - 0.04, 0.22, 32), matWater));
                    water.position.set(px, 0.12, pz);
                    this.aiSiteGroup.add(water);

                    // 2 Modern Teak Sun Loungers around circular pool deck (collision-safe)
                    const teakMatC = new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.65 });
                    const cushMatC = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });
                    [-0.45, 0.45].forEach(ang => {
                        const lx = px + Math.cos(ang) * (r + 0.62);
                        const lz = pz + Math.sin(ang) * (r + 0.62);
                        const frame = markSolid(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.72), teakMatC));
                        frame.position.set(lx, 0.16, lz);
                        frame.rotation.y = -ang;
                        frame.castShadow = true;
                        this.aiSiteGroup.add(frame);
                        const pad = markSolid(new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.05, 0.68), cushMatC));
                        pad.position.set(lx, 0.21, lz);
                        pad.rotation.y = -ang;
                        this.aiSiteGroup.add(pad);
                    });

                    const shell = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.18, r + 0.18, 1.45 * S, 24), xrConc);
                    shell.position.set(px, -0.72 * S, pz);
                    this.siteSkeletonGroup.add(shell);
                    const wp = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.06, r + 0.06, 1.35 * S, 18), xrWaterproof);
                    wp.position.set(px, -0.68 * S, pz);
                    this.siteSkeletonGroup.add(wp);
                    for (let ri = 0; ri < 4; ri++) {
                        const ring = new THREE.Mesh(new THREE.TorusGeometry(r + 0.08, 0.025, 6, 28), xrRebar);
                        ring.rotation.x = Math.PI / 2;
                        ring.position.set(px, -0.25 * S - ri * 0.34 * S, pz);
                        this.siteSkeletonGroup.add(ring);
                    }
                } else {
                    // Wide architectural travertine pool deck
                    const rim = markSolid(new THREE.Mesh(new THREE.BoxGeometry(pw + 1.15, 0.20, pd + 0.85), matStoneRim));
                    rim.position.set(px, 0.10, pz);
                    rim.receiveShadow = true;
                    this.aiSiteGroup.add(rim);

                    const basin = markSolid(new THREE.Mesh(new THREE.BoxGeometry(pw, 0.22, pd), matMosaic));
                    basin.position.set(px, 0.11, pz);
                    this.aiSiteGroup.add(basin);

                    const water = markSolid(new THREE.Mesh(new THREE.BoxGeometry(pw - 0.08, 0.25, pd - 0.08), matWater));
                    water.position.set(px, 0.13, pz);
                    this.aiSiteGroup.add(water);

                    // Underwater corner entry steps
                    for (let st = 0; st < 3; st++) {
                        const stepMesh = markSolid(new THREE.Mesh(new THREE.BoxGeometry(0.45 - st * 0.10, 0.08, 0.55 - st * 0.10), matStoneRim));
                        stepMesh.position.set(px - pw / 2 + 0.26, 0.16 - st * 0.04, pz - pd / 2 + 0.30);
                        this.aiSiteGroup.add(stepMesh);
                    }

                    // 2 Modern Teak & Cream-Cushion Sun Loungers on deck
                    const teakMat = new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.65 });
                    const cushMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });
                    [-0.45, 0.45].forEach(oz => {
                        const lx = px + pw / 2 + 0.32;
                        const lz = pz + oz;
                        const frame = markSolid(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.72), teakMat));
                        frame.position.set(lx, 0.24, lz);
                        frame.castShadow = true;
                        this.aiSiteGroup.add(frame);
                        const pad = markSolid(new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.05, 0.68), cushMat));
                        pad.position.set(lx, 0.29, lz);
                        this.aiSiteGroup.add(pad);
                        const back = markSolid(new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.05, 0.24), cushMat));
                        back.position.set(lx, 0.36, lz - 0.26);
                        back.rotation.x = 0.52;
                        this.aiSiteGroup.add(back);
                    });

                    if (isInf) {
                        const weir = markSolid(new THREE.Mesh(new THREE.BoxGeometry(pw + 0.1, 0.36, 0.08), new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45, roughness: 0.05 })));
                        weir.position.set(px, 0.22, pz + pd / 2 + 0.06);
                        this.aiSiteGroup.add(weir);
                    }

                    const railMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.15 });
                    [-0.18, 0.18].forEach(ox => {
                        const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.55, 8), railMat);
                        rail.position.set(px - pw * 0.38 + ox, 0.38, pz - pd * 0.46);
                        this.aiSiteGroup.add(rail);
                    });

                    const shell = new THREE.Mesh(new THREE.BoxGeometry(pw + 0.35, 1.55 * S, pd + 0.35), xrConc);
                    shell.position.set(px, -0.78 * S, pz);
                    this.siteSkeletonGroup.add(shell);
                    const wp = new THREE.Mesh(new THREE.BoxGeometry(pw + 0.08, 1.42 * S, pd + 0.08), xrWaterproof);
                    wp.position.set(px, -0.72 * S, pz);
                    this.siteSkeletonGroup.add(wp);
                    for (let ix = -2; ix <= 2; ix++) {
                        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, pd + 0.2, 6), xrRebar);
                        bar.rotation.x = Math.PI / 2;
                        bar.position.set(px + ix * (pw / 5), -1.45 * S, pz);
                        this.siteSkeletonGroup.add(bar);
                    }
                    for (let iz = -2; iz <= 2; iz++) {
                        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, pw + 0.2, 6), xrRebar);
                        bar.rotation.z = Math.PI / 2;
                        bar.position.set(px, -1.40 * S, pz + iz * (pd / 5));
                        this.siteSkeletonGroup.add(bar);
                    }
                }
            } else if (type === 'fountain') {
                const [fxM, fzM] = resolveSafePos(rawX, rawZ, 1.6);
                const fx = fxM * S, fz = fzM * S, fr = Math.max(0.8, wM * S * 0.45);
                const base = markSolid(new THREE.Mesh(new THREE.CylinderGeometry(fr, fr * 1.1, 0.36, 8), matStoneRim));
                base.position.set(fx, 0.18, fz);
                this.aiSiteGroup.add(base);
                const water = markSolid(new THREE.Mesh(new THREE.CylinderGeometry(fr * 0.86, fr * 0.86, 0.39, 8), matWater));
                water.position.set(fx, 0.19, fz);
                this.aiSiteGroup.add(water);
                const ped = markSolid(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 0.65, 8), matStoneRim));
                ped.position.set(fx, 0.48, fz);
                this.aiSiteGroup.add(ped);
                const tier = markSolid(new THREE.Mesh(new THREE.CylinderGeometry(fr * 0.46, fr * 0.26, 0.16, 8), matStoneRim));
                tier.position.set(fx, 0.82, fz);
                this.aiSiteGroup.add(tier);
                const jet = markSolid(new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.55, 10), new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.72 })));
                jet.position.set(fx, 1.15, fz);
                this.aiSiteGroup.add(jet);
            } else if (type === 'tree') {
                const [txM, tzM] = resolveSafePos(rawX, rawZ, 1.4);
                const tx = txM * S, tz = tzM * S;
                const th = Math.max(2.8, Math.min(6.5, hM)) * S;
                const barkMat = new THREE.MeshStandardMaterial({ color: 0x4a3525, roughness: 0.92 });
                const soilMat = new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.96 });

                // Circular stone tree planter ring
                const planter = markSolid(new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.08, 8, 18), matStoneRim));
                planter.rotation.x = Math.PI / 2;
                planter.position.set(tx, 0.08, tz);
                this.aiSiteGroup.add(planter);
                const soil = markSolid(new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.06, 14), soilMat));
                soil.position.set(tx, 0.05, tz);
                this.aiSiteGroup.add(soil);

                if (sub.includes('cypress')) {
                    const trunk = markSolid(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.10, th * 0.28, 8), barkMat));
                    trunk.position.set(tx, th * 0.14, tz);
                    this.aiSiteGroup.add(trunk);
                    const cPalette = [0x1b4332, 0x2d6a4f, 0x1e4d36, 0x24583c];
                    for (let i = 0; i < 6; i++) {
                        const r = (0.44 - i * 0.062) * (wM * S * 0.5);
                        const ch = th * (0.26 - i * 0.015);
                        const tier = markSolid(new THREE.Mesh(new THREE.ConeGeometry(Math.max(0.12, r), ch, 9), new THREE.MeshStandardMaterial({ color: cPalette[i % cPalette.length], roughness: 0.88 })));
                        tier.position.set(tx, th * (0.22 + i * 0.13), tz);
                        tier.castShadow = true;
                        this.aiSiteGroup.add(tier);
                    }
                } else if (sub.includes('palm')) {
                    for (let s = 0; s < 8; s++) {
                        const t = s / 7;
                        const seg = markSolid(new THREE.Mesh(new THREE.CylinderGeometry(0.11 - t * 0.03, 0.14 - t * 0.03, th * 0.14, 8), barkMat));
                        seg.position.set(tx + Math.sin(t * 1.1) * 0.18, s * th * 0.105 + 0.12, tz);
                        seg.rotation.z = -Math.cos(t * 1.1) * 0.08;
                        seg.castShadow = true;
                        this.aiSiteGroup.add(seg);
                    }
                    const topX = tx + Math.sin(1.1) * 0.18, topY = 0.85 * th;
                    const palmLeafMat = new THREE.MeshStandardMaterial({ color: 0x2d5a27, roughness: 0.82 });
                    for (let i = 0; i < 12; i++) {
                        const a = (i / 12) * Math.PI * 2;
                        const fLen = 1.0 + (i % 2) * 0.25;
                        const frond = markSolid(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, fLen), palmLeafMat));
                        frond.position.set(topX + Math.sin(a) * fLen * 0.44, topY + (i % 2 === 0 ? 0.1 : -0.05), tz + Math.cos(a) * fLen * 0.44);
                        frond.rotation.y = a;
                        frond.rotation.x = i % 2 === 0 ? 0.22 : 0.42;
                        this.aiSiteGroup.add(frond);
                    }
                } else {
                    // Realistic Multi-Branch Mediterranean Olive / Ornamental Tree
                    const trunk = markSolid(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.15, th * 0.44, 8), barkMat));
                    trunk.position.set(tx, th * 0.22, tz);
                    trunk.castShadow = true;
                    this.aiSiteGroup.add(trunk);

                    // 3 Angled Boughs
                    [0, 2.1, 4.2].forEach(ang => {
                        const bough = markSolid(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.065, th * 0.30, 6), barkMat));
                        bough.position.set(tx + Math.cos(ang) * 0.16, th * 0.44, tz + Math.sin(ang) * 0.16);
                        bough.rotation.z = -Math.cos(ang) * 0.55;
                        bough.rotation.x = Math.sin(ang) * 0.55;
                        bough.castShadow = true;
                        this.aiSiteGroup.add(bough);
                    });

                    // 11 Organic Layered Foliage Clusters (natural Mediterranean tones)
                    const foliagePalette = [0x264628, 0x335c31, 0x3e6b38, 0x4b7742, 0x2d502c];
                    const clusters = [
                        [0, 0.64, 0, 0.44], [0.34, 0.66, 0.18, 0.33], [-0.32, 0.64, -0.18, 0.34],
                        [0.18, 0.80, -0.24, 0.29], [-0.20, 0.78, 0.24, 0.28], [0.30, 0.55, -0.24, 0.26],
                        [-0.30, 0.56, 0.22, 0.25], [0.05, 0.88, 0.04, 0.27], [-0.14, 0.72, -0.32, 0.24],
                        [0.24, 0.74, 0.28, 0.24], [0.0, 0.58, 0.32, 0.25]
                    ];
                    const baseR = Math.max(0.70, wM * S * 0.56);
                    clusters.forEach(([ox, oy, oz, rr], idx) => {
                        const cl = markSolid(new THREE.Mesh(
                            new THREE.DodecahedronGeometry(baseR * rr, 1),
                            new THREE.MeshStandardMaterial({ color: foliagePalette[idx % foliagePalette.length], roughness: 0.88, flatShading: true })
                        ));
                        cl.position.set(tx + ox, th * oy, tz + oz);
                        cl.scale.set(1.12, 0.82, 1.08);
                        cl.rotation.set(idx * 0.7, idx * 1.1, idx * 0.4);
                        cl.castShadow = true;
                        cl.receiveShadow = true;
                        this.aiSiteGroup.add(cl);
                    });
                }
            } else if (type === 'pergola') {
                const [pxM, pzM] = resolveSafePos(rawX, rawZ, Math.max(wM, dM) * 0.4);
                const px = pxM * S, pz = pzM * S, pw = wM * S, pd = dM * S, ph = Math.max(2.4, hM) * S;
                const walnutMat = new THREE.MeshStandardMaterial({ color: 0x4a2f1d, roughness: 0.62, metalness: 0.05 });
                const ledMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xf59e0b, emissiveIntensity: 1.2 });

                // Travertine stone patio floor under pergola
                const patio = markSolid(new THREE.Mesh(new THREE.BoxGeometry(pw + 0.55, 0.12, pd + 0.55), matStoneRim));
                patio.position.set(px, 0.06, pz);
                patio.receiveShadow = true;
                this.aiSiteGroup.add(patio);

                [[-pw / 2, -pd / 2], [pw / 2, -pd / 2], [-pw / 2, pd / 2], [pw / 2, pd / 2]].forEach(([ox, oz]) => {
                    const post = markSolid(new THREE.Mesh(new THREE.BoxGeometry(0.14, ph, 0.14), walnutMat));
                    post.position.set(px + ox, ph / 2, pz + oz);
                    post.castShadow = true;
                    this.aiSiteGroup.add(post);
                });
                [-pd / 2, pd / 2].forEach(oz => {
                    const girder = markSolid(new THREE.Mesh(new THREE.BoxGeometry(pw + 0.3, 0.14, 0.12), walnutMat));
                    girder.position.set(px, ph, pz + oz);
                    this.aiSiteGroup.add(girder);
                    // Warm recessed LED strip under girder
                    const strip = markSolid(new THREE.Mesh(new THREE.BoxGeometry(pw - 0.1, 0.025, 0.04), ledMat));
                    strip.position.set(px, ph - 0.08, pz + oz);
                    this.aiSiteGroup.add(strip);
                });
                const rafters = Math.max(6, Math.round(wM * 1.6));
                for (let i = 0; i < rafters; i++) {
                    const rx = px - pw / 2 + (i / (rafters - 1)) * pw;
                    const raf = markSolid(new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.11, pd + 0.35), walnutMat));
                    raf.position.set(rx, ph + 0.08, pz);
                    raf.castShadow = true;
                    this.aiSiteGroup.add(raf);
                }

                // Modern Outdoor Lounge Table + Sofa under pergola
                const sofaMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.85 });
                const sofa = markSolid(new THREE.Mesh(new THREE.BoxGeometry(pw * 0.55, 0.28, 0.42), sofaMat));
                sofa.position.set(px, 0.26, pz - pd * 0.22);
                sofa.castShadow = true;
                this.aiSiteGroup.add(sofa);
                const table = markSolid(new THREE.Mesh(new THREE.BoxGeometry(pw * 0.36, 0.22, 0.32), walnutMat));
                table.position.set(px, 0.23, pz + pd * 0.12);
                table.castShadow = true;
                this.aiSiteGroup.add(table);
            } else if (type === 'courtyard') {
                const cw = (c.width && Number(c.width) >= 4 ? Number(c.width) : plotW) * S;
                const cd = (c.depth && Number(c.depth) >= 4 ? Number(c.depth) : plotD) * S;
                const paverMaps = this.buildProceduralPbrMaps(c.colorHex || '#d6d3cd', 'smooth', 60, 60);
                paverMaps.map.repeat.set(Math.max(4, cw / 1.8), Math.max(4, cd / 1.8));
                const courtyardMat = new THREE.MeshStandardMaterial({ map: paverMaps.map, bumpMap: paverMaps.bumpMap, bumpScale: 0.025, roughness: 0.85 });
                const courtyard = markSolid(new THREE.Mesh(new THREE.BoxGeometry(cw, 0.04, cd), courtyardMat));
                courtyard.position.set((Number(c.posX) || rb.centerX) * S, 0.01, (Number(c.posZ) || plotCZ) * S);
                courtyard.receiveShadow = true;
                this.aiSiteGroup.add(courtyard);
            } else if (type === 'driveway') {
                const dw = Math.max(2.2, Number(c.width) || 3.6) * S;
                const dd = Math.max(3.0, Number(c.depth) || 6.0) * S;
                const driveMat = new THREE.MeshStandardMaterial({ color: c.colorHex || '#64748b', roughness: 0.8 });
                const driveway = markSolid(new THREE.Mesh(new THREE.BoxGeometry(dw, 0.05, dd), driveMat));
                driveway.position.set((Number(c.posX) || rb.centerX) * S, 0.02, (Number(c.posZ) || (plotCZ + plotD * 0.28)) * S);
                driveway.receiveShadow = true;
                this.aiSiteGroup.add(driveway);
            } else if (type === 'door') {
                const dw = Math.max(1.1, Math.min(3.5, Number(c.width) || 1.8)) * S;
                const dh = Math.max(2.0, Math.min(3.8, Number(c.height) || 2.6)) * S;
                const doorCol = (c.colorHex && c.colorHex !== '#22c55e') ? c.colorHex : (sub.includes('steel') ? '#1e293b' : '#5c3a21');
                const frameMat = new THREE.MeshStandardMaterial({ color: c.secondaryColorHex || '#1e293b', metalness: 0.65, roughness: 0.35 });
                const leafMat = sub.includes('glass')
                    ? new THREE.MeshPhysicalMaterial({ color: doorCol, roughness: 0.1, metalness: 0.15, transparent: true, opacity: 0.72 })
                    : new THREE.MeshStandardMaterial({ color: doorCol, roughness: sub.includes('steel') ? 0.32 : 0.45, metalness: sub.includes('steel') ? 0.72 : 0.08 });
                // Snap flush onto the closest ground-floor mass front face (prevents floating door in U-shape courtyards)
                const desiredX = rb.centerX + (Number(c.offsetMeters) || 0);
                let targetMass = null;
                if (groundMasses.length > 0) {
                    const covering = groundMasses.filter(m => Math.abs(desiredX - m.posX) <= m.widthMeters / 2 + 0.5);
                    const poolList = covering.length > 0 ? covering : groundMasses;
                    targetMass = poolList.reduce((best, m) => (!best || (m.posZ + m.depthMeters / 2) > (best.posZ + best.depthMeters / 2)) ? m : best, null);
                }
                const dz = targetMass ? ((targetMass.posZ + targetMass.depthMeters / 2) * S + 0.08) : (rb.maxZ * S + 0.08);
                const dx = targetMass ? Math.max((targetMass.posX - targetMass.widthMeters / 2 + 1.0) * S, Math.min((targetMass.posX + targetMass.widthMeters / 2 - 1.0) * S, desiredX * S)) : (desiredX * S);
                const dy = (rb.plinthHeightM || 0.42) * S + dh / 2;
                const frame = markSolid(new THREE.Mesh(new THREE.BoxGeometry(dw + 0.16, dh + 0.12, 0.14), frameMat));
                frame.position.set(dx, dy, dz);
                this.aiSiteGroup.add(frame);
                const leaf = markSolid(new THREE.Mesh(new THREE.BoxGeometry(dw * 0.88, dh * 0.94, 0.16), leafMat));
                leaf.position.set(dx, dy, dz + 0.02);
                leaf.castShadow = true;
                this.aiSiteGroup.add(leaf);
                const handle = markSolid(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, dh * 0.48, 12), new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.92, roughness: 0.18 })));
                handle.position.set(dx - dw * 0.28, dy, dz + 0.12);
                this.aiSiteGroup.add(handle);
                if (c.hasLighting) {
                    const ledMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xf59e0b, emissiveIntensity: 1.6 });
                    [-dw * 0.56, dw * 0.56].forEach(ox => {
                        const sconce = markSolid(new THREE.Mesh(new THREE.BoxGeometry(0.06, dh * 0.65, 0.08), ledMat));
                        sconce.position.set(dx + ox, dy, dz + 0.08);
                        this.aiSiteGroup.add(sconce);
                    });
                }
            } else if (type === 'fence') {
                const courses = Math.max(2, Math.min(14, Number(c.courses) || (c.height ? Math.round(Number(c.height) / 0.28) : 6)));
                const fh = (c.height ? Math.max(0.8, Math.min(4.2, Number(c.height))) : (courses * 0.28)) * S;
                const fw = (c.width && Number(c.width) >= 6 ? Number(c.width) : plotW) * S;
                const fd = (c.depth && Number(c.depth) >= 6 ? Number(c.depth) : plotD) * S;
                const cx = rb.centerX * S, cz = plotCZ * S;
                const hw = fw / 2, hd = fd / 2;
                const t = Math.max(0.14, Math.min(0.45, Number(c.depth) < 1 ? Number(c.depth) : 0.22));

                const gateComp = components.find(gc => (gc.type || '').toLowerCase() === 'gate');
                const gateW = Math.min(fw * 0.45, Math.max(2.6, Number(gateComp?.width) || 4.0) * S);
                const sideFrontW = Math.max(0.8, (fw - gateW) / 2);

                // Smart Default Courtyard Rule: when a fence is requested and no explicit courtyard override exists,
                // pave the interior yard cleanly by default (explicit garden/red_sand/pool sit cleanly on top).
                const hasExplicitCourtyard = components.some(gc => (gc.type || '').toLowerCase() === 'courtyard');
                if (!hasExplicitCourtyard) {
                    const paverMaps = this.buildProceduralPbrMaps('#d8d4cc', 'smooth', 60, 60);
                    paverMaps.map.repeat.set(Math.max(4, fw / 1.8), Math.max(4, fd / 1.8));
                    paverMaps.bumpMap.repeat.set(Math.max(4, fw / 1.8), Math.max(4, fd / 1.8));
                    const defaultYardMat = new THREE.MeshStandardMaterial({
                        map: paverMaps.map, bumpMap: paverMaps.bumpMap, bumpScale: 0.02, roughness: 0.85
                    });
                    const defaultYard = markSolid(new THREE.Mesh(new THREE.BoxGeometry(fw - 0.16, 0.035, fd - 0.16), defaultYardMat));
                    defaultYard.position.set(cx, 0.01, cz);
                    defaultYard.receiveShadow = true;
                    this.aiSiteGroup.add(defaultYard);
                }

                let fenceMat = matFenceStone;
                if (sub.includes('concrete')) {
                    fenceMat = new THREE.MeshStandardMaterial({ color: (c.colorHex && c.colorHex !== '#22c55e') ? c.colorHex : '#94a3b8', roughness: 0.88 });
                } else if (c.colorHex && c.colorHex !== '#22c55e') {
                    fenceMat = matFenceStone.clone();
                    fenceMat.color = new THREE.Color(c.colorHex);
                }

                const walls = [
                    [fw, fh, t, cx, fh / 2, cz - hd, 'z'],
                    [sideFrontW, fh, t, cx - hw + sideFrontW / 2, fh / 2, cz + hd, 'z'],
                    [sideFrontW, fh, t, cx + hw - sideFrontW / 2, fh / 2, cz + hd, 'z'],
                    [t, fh, fd, cx - hw, fh / 2, cz, 'x'],
                    [t, fh, fd, cx + hw, fh / 2, cz, 'x']
                ];
                const isIronTop = sub.includes('iron') || sub.includes('slat');
                const slatMat = new THREE.MeshStandardMaterial({ color: c.secondaryColorHex || '#1e293b', metalness: 0.78, roughness: 0.32 });

                walls.forEach(([ww, wh, wd, wx, wy, wz, axis]) => {
                    const baseH = isIronTop ? wh * 0.48 : wh;
                    const wall = markSolid(new THREE.Mesh(new THREE.BoxGeometry(ww, baseH, wd), fenceMat));
                    wall.position.set(wx, baseH / 2, wz);
                    wall.castShadow = true;
                    wall.receiveShadow = true;
                    this.aiSiteGroup.add(wall);

                    const cap = markSolid(new THREE.Mesh(new THREE.BoxGeometry(ww + 0.08, 0.08, wd + 0.08), matStoneRim));
                    cap.position.set(wx, baseH + 0.04, wz);
                    this.aiSiteGroup.add(cap);

                    if (isIronTop) {
                        const slatH = Math.max(0.25, wh - baseH - 0.06);
                        const topBar = markSolid(new THREE.Mesh(new THREE.BoxGeometry(axis === 'z' ? ww : 0.06, 0.06, axis === 'z' ? 0.06 : wd), slatMat));
                        topBar.position.set(wx, wh, wz);
                        this.aiSiteGroup.add(topBar);
                        const span = axis === 'z' ? ww : wd;
                        const slatCount = Math.max(4, Math.min(36, Math.floor(span / 0.24)));
                        for (let si = 0; si < slatCount; si++) {
                            const off = -span / 2 + 0.12 + (si / Math.max(1, slatCount - 1)) * Math.max(0.1, span - 0.24);
                            const slat = markSolid(new THREE.Mesh(
                                new THREE.BoxGeometry(axis === 'z' ? 0.04 : 0.06, slatH, axis === 'z' ? 0.06 : 0.04),
                                slatMat
                            ));
                            slat.position.set(axis === 'z' ? wx + off : wx, baseH + 0.06 + slatH / 2, axis === 'z' ? wz : wz + off);
                            slat.castShadow = true;
                            this.aiSiteGroup.add(slat);
                        }
                    }

                    const strip = new THREE.Mesh(new THREE.BoxGeometry(ww + 0.18, 0.24, wd + 0.18), xrConc);
                    strip.position.set(wx, -0.1, wz);
                    this.siteSkeletonGroup.add(strip);
                });

                const gH = gateComp?.height ? Math.min(fh * 1.1, Number(gateComp.height) * S) : (fh * 0.92);
                const gMat = gateComp?.colorHex && gateComp.colorHex !== '#22c55e'
                    ? new THREE.MeshStandardMaterial({ color: gateComp.colorHex, roughness: 0.35, metalness: 0.75 })
                    : matGateSteel;
                const gate = markSolid(new THREE.Mesh(new THREE.BoxGeometry(gateW, gH, 0.09), gMat));
                gate.position.set(cx, gH / 2, cz + hd);
                gate.castShadow = true;
                this.aiSiteGroup.add(gate);

                const pierPositions = [
                    [cx - hw, cz - hd], [cx + hw, cz - hd], [cx - hw, cz + hd], [cx + hw, cz + hd],
                    [cx - gateW / 2, cz + hd], [cx + gateW / 2, cz + hd],
                    [cx, cz - hd], [cx - hw, cz], [cx + hw, cz]
                ];
                pierPositions.forEach(([px, pz]) => {
                    const pier = markSolid(new THREE.Mesh(new THREE.BoxGeometry(0.38, fh + 0.2, 0.38), matColumn));
                    pier.position.set(px, (fh + 0.2) / 2, pz);
                    this.aiSiteGroup.add(pier);

                    const cage = new THREE.Mesh(new THREE.BoxGeometry(0.24, fh + 0.35, 0.24), xrCageMat);
                    cage.position.set(px, (fh + 0.1) / 2, pz);
                    this.siteSkeletonGroup.add(cage);
                });
            }
        });

        this.scene.add(this.aiSiteGroup);
        this.scene.add(this.siteSkeletonGroup);
        this.applyXRayVisibility();
        if (this.isEngineeringDimMode) this.buildEngineeringDimensions();
    }

    toggleEngineeringDimensions() {
        this.isEngineeringDimMode = !this.isEngineeringDimMode;
        if (this.isEngineeringDimMode) {
            this.buildEngineeringDimensions();
        } else if (this.dimGroup) {
            this.scene.remove(this.dimGroup);
            this.dimGroup = null;
        }
        return this.isEngineeringDimMode;
    }

    buildEngineeringDimensions() {
        if (!this.scene) return;
        if (this.dimGroup) this.scene.remove(this.dimGroup);
        this.dimGroup = new THREE.Group();

        const S = this.meterScale;
        const rb = this.currentRealBounds || { minX: -8, maxX: 8, minZ: -7, maxZ: 7, widthM: 16, depthM: 14, totalHeightM: 6.4, plinthHeightM: 0.42, floorHeightM: 3.2, floors: 2 };
        const axes = this.currentColumnAxes || { x: [rb.minX, rb.maxX], z: [rb.minZ, rb.maxZ] };

        const gridLineMat = new THREE.LineDashedMaterial({ color: 0x38bdf8, dashSize: 0.45, gapSize: 0.28, transparent: true, opacity: 0.72 });
        const dimLineMat = new THREE.LineBasicMaterial({ color: 0xf59e0b });
        const extLineMat = new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.75 });
        const snapMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

        const makeSprite = (text, border = '#f59e0b', bg = 'rgba(15,23,42,0.92)', sizeW = 2.6, sizeH = 0.65) => {
            const c = document.createElement('canvas');
            c.width = 256; c.height = 64;
            const ctx = c.getContext('2d');
            ctx.fillStyle = bg;
            ctx.fillRect(10, 8, 236, 48);
            ctx.strokeStyle = border;
            ctx.lineWidth = 4;
            ctx.strokeRect(10, 8, 236, 48);
            ctx.fillStyle = '#f8fafc';
            ctx.font = 'bold 28px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(text, 128, 42);
            const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false }));
            sp.scale.set(sizeW, sizeH, 1);
            sp.renderOrder = 999;
            return sp;
        };

        const makeBubble = (label) => {
            const c = document.createElement('canvas');
            c.width = 96; c.height = 96;
            const ctx = c.getContext('2d');
            ctx.fillStyle = '#0f172a';
            ctx.beginPath(); ctx.arc(48, 48, 38, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 6;
            ctx.stroke();
            ctx.fillStyle = '#e0f2fe';
            ctx.font = 'bold 42px monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(label, 48, 50);
            const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false }));
            sp.scale.set(1.15, 1.15, 1);
            sp.renderOrder = 1000;
            return sp;
        };

        const addTick = (pt) => {
            const g = new THREE.BufferGeometry().setFromPoints([
                new THREE.Vector3(pt[0] - 0.22, pt[1], pt[2] - 0.22),
                new THREE.Vector3(pt[0] + 0.22, pt[1], pt[2] + 0.22)
            ]);
            this.dimGroup.add(new THREE.Line(g, dimLineMat));
            const dot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), snapMat);
            dot.position.set(...pt);
            this.dimGroup.add(dot);
        };

        const addDimSpan = (p1, p2, ext1, ext2, label, color = '#f59e0b') => {
            const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...p1), new THREE.Vector3(...p2)]);
            this.dimGroup.add(new THREE.Line(g, dimLineMat));
            if (ext1) this.dimGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...ext1), new THREE.Vector3(...p1)]), extLineMat));
            if (ext2) this.dimGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...ext2), new THREE.Vector3(...p2)]), extLineMat));
            addTick(p1);
            addTick(p2);
            const sp = makeSprite(label, color);
            sp.position.set((p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2 + 0.42, (p1[2] + p2[2]) / 2);
            this.dimGroup.add(sp);
        };

        const minX = rb.minX * S, maxX = rb.maxX * S, minZ = rb.minZ * S, maxZ = rb.maxZ * S;
        const padGrid = 2.4;

        const letters = 'ABCDEFGHJKLMN';
        axes.x.forEach((axM, i) => {
            const ax = axM * S;
            const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(ax, 0.08, minZ - padGrid), new THREE.Vector3(ax, 0.08, maxZ + padGrid)]);
            const line = new THREE.Line(g, gridLineMat);
            line.computeLineDistances();
            this.dimGroup.add(line);
            const bFront = makeBubble(letters[i] || String(i + 1));
            bFront.position.set(ax, 0.25, maxZ + padGrid + 0.65);
            this.dimGroup.add(bFront);
            const bBack = makeBubble(letters[i] || String(i + 1));
            bBack.position.set(ax, 0.25, minZ - padGrid - 0.65);
            this.dimGroup.add(bBack);
        });

        axes.z.forEach((azM, i) => {
            const az = azM * S;
            const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(minX - padGrid, 0.08, az), new THREE.Vector3(maxX + padGrid, 0.08, az)]);
            const line = new THREE.Line(g, gridLineMat);
            line.computeLineDistances();
            this.dimGroup.add(line);
            const bRight = makeBubble(String(i + 1));
            bRight.position.set(maxX + padGrid + 0.65, 0.25, az);
            this.dimGroup.add(bRight);
        });

        for (let i = 0; i < axes.x.length - 1; i++) {
            const x1 = axes.x[i] * S, x2 = axes.x[i + 1] * S;
            const spanM = Math.abs(axes.x[i + 1] - axes.x[i]);
            if (spanM >= 1.0) addDimSpan([x1, 0.14, maxZ + 1.0], [x2, 0.14, maxZ + 1.0], [x1, 0.14, maxZ], [x2, 0.14, maxZ], spanM.toFixed(1) + 'm', '#38bdf8');
        }

        addDimSpan([minX, 0.14, maxZ + 2.0], [maxX, 0.14, maxZ + 2.0], [minX, 0.14, maxZ], [maxX, 0.14, maxZ], 'W: ' + rb.widthM.toFixed(1) + ' m');
        addDimSpan([maxX + 2.0, 0.14, minZ], [maxX + 2.0, 0.14, maxZ], [maxX, 0.14, minZ], [maxX, 0.14, maxZ], 'D: ' + rb.depthM.toFixed(1) + ' m');

        const totalHU = rb.totalHeightM * S;
        addDimSpan([minX - 1.6, 0, minZ], [minX - 1.6, totalHU, minZ], [minX, 0, minZ], [minX, totalHU, minZ], 'H: ' + rb.totalHeightM.toFixed(1) + ' m');
        for (let f = 0; f <= rb.floors; f++) {
            const elevM = f === 0 ? 0 : rb.plinthHeightM + f * rb.floorHeightM;
            const ey = elevM * S;
            const sp = makeSprite(f === 0 ? '±0.00m' : '+' + elevM.toFixed(2) + 'm', '#38bdf8', 'rgba(15,23,42,0.9)', 2.1, 0.52);
            sp.position.set(minX - 2.9, ey + 0.1, minZ);
            this.dimGroup.add(sp);
        }

        if (this.currentPoolBounds) {
            const pb = this.currentPoolBounds;
            const sp = makeSprite(pb.isCirc ? ('Ø ' + pb.wM.toFixed(1) + 'm') : ('Pool ' + pb.wM.toFixed(1) + '×' + pb.dM.toFixed(1) + 'm'), '#0ea5e9', 'rgba(12,74,110,0.9)', 2.9, 0.58);
            sp.position.set(pb.xM * S, 1.0, pb.zM * S);
            this.dimGroup.add(sp);
        }

        this.scene.add(this.dimGroup);
    }

    setSectionCutRatio(ratio) {
        const r = Math.max(0.08, Math.min(1.0, parseFloat(ratio) || 1.0));
        if (!this.renderer) return;
        if (r >= 0.99) {
            this.renderer.localClippingEnabled = false;
            this.sectionPlane = null;
            [this.houseGroup, this.skeletonGroup].forEach(g => {
                if (!g) return;
                g.traverse(obj => {
                    if (obj.isMesh && obj.material) {
                        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
                        mats.forEach(m => { m.clippingPlanes = []; m.needsUpdate = true; });
                    }
                });
            });
            return;
        }
        this.renderer.localClippingEnabled = true;
        const maxH = this.lastRenderBounds ? (this.lastRenderBounds.totalHeightM * (this.meterScale || 0.55) + 0.6) : 8.5;
        const cutY = Math.max(0.4, maxH * r);
        this.sectionPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), cutY);
        [this.houseGroup, this.skeletonGroup].forEach(g => {
            if (!g) return;
            g.traverse(obj => {
                if (obj.isMesh && obj.material) {
                    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
                    mats.forEach(m => {
                        m.clippingPlanes = [this.sectionPlane];
                        m.clipShadows = true;
                        m.needsUpdate = true;
                    });
                }
            });
        });
    }

    setSunHour(hour) {
        const h = Math.max(6, Math.min(18, parseFloat(hour) || 13));
        const sun = this.sunLight || this.scene?.children.find(c => c.isDirectionalLight);
        if (!sun) return;
        const t = (h - 6) / 12; // 0 (6am) -> 1 (6pm)
        const angle = t * Math.PI;
        const radius = 28;
        sun.position.set(Math.cos(angle) * radius, Math.max(4, Math.sin(angle) * radius), 14 - Math.abs(t - 0.5) * 10);
        // Warm golden hour at dawn/dusk, crisp daylight at noon
        const noonFactor = Math.sin(angle);
        const r = 1.0;
        const g = 0.82 + 0.16 * noonFactor;
        const b = 0.62 + 0.34 * noonFactor;
        sun.color.setRGB(r, g, b);
        sun.intensity = 0.75 + 0.75 * noonFactor;
    }

    buildProceduralPbrMaps(baseHex, patternType, pieceLengthCm, pieceWidthCm) {
        const size = 1024;
        const cAlb = document.createElement('canvas');
        const cBump = document.createElement('canvas');
        const cRough = document.createElement('canvas');
        cAlb.width = cBump.width = cRough.width = size;
        cAlb.height = cBump.height = cRough.height = size;
        const ctxA = cAlb.getContext('2d');
        const ctxB = cBump.getContext('2d');
        const ctxR = cRough.getContext('2d');

        ctxA.fillStyle = baseHex || '#e8e3d5';
        ctxA.fillRect(0, 0, size, size);
        ctxB.fillStyle = '#888888';
        ctxB.fillRect(0, 0, size, size);
        ctxR.fillStyle = patternType === 'smooth' ? '#585858' : '#c8c8c8';
        ctxR.fillRect(0, 0, size, size);

        const rows = Math.max(4, Math.min(10, Math.round(160 / Math.max(15, pieceWidthCm || 25))));
        const cols = Math.max(2, Math.min(8, Math.round(220 / Math.max(20, pieceLengthCm || 50))));
        const rowH = size / rows;
        const colW = size / cols;

        if (patternType === 'wave_tile') {
            for (let y = 0; y < size; y += rowH) {
                for (let x = 0; x < size; x += colW * 0.5) {
                    const grad = ctxA.createLinearGradient(x, y, x + colW * 0.5, y);
                    grad.addColorStop(0, 'rgba(0,0,0,0.28)');
                    grad.addColorStop(0.5, 'rgba(255,255,255,0.18)');
                    grad.addColorStop(1, 'rgba(0,0,0,0.30)');
                    ctxA.fillStyle = grad;
                    ctxA.fillRect(x, y, colW * 0.5, rowH - 5);
                    ctxB.fillStyle = '#e8e8e8';
                    ctxB.fillRect(x + 3, y + 3, colW * 0.5 - 6, rowH - 8);
                }
                ctxA.fillStyle = 'rgba(0,0,0,0.48)';
                ctxA.fillRect(0, y + rowH - 5, size, 5);
                ctxB.fillStyle = '#141414';
                ctxB.fillRect(0, y + rowH - 5, size, 5);
            }
        } else {
            for (let r = 0; r < rows; r++) {
                const y = r * rowH;
                const offset = (r % 2 === 1) ? colW * 0.5 : 0;
                for (let c = -1; c <= cols; c++) {
                    const x = c * colW + offset;
                    const shade = ((r * 7 + c * 13) % 13) - 6;
                    ctxA.fillStyle = shade > 0 ? `rgba(255,255,255,${shade * 0.018})` : `rgba(0,0,0,${-shade * 0.020})`;
                    ctxA.fillRect(x + 4, y + 4, colW - 8, rowH - 8);

                    // Subtle inner chamfer bevel (Jordanian stone edge highlight)
                    ctxA.strokeStyle = 'rgba(255,255,255,0.28)';
                    ctxA.lineWidth = 2;
                    ctxA.strokeRect(x + 5, y + 5, colW - 10, rowH - 10);

                    if (patternType === 'chiseled' || patternType === 'rockface') {
                        // High-relief split-face / Tubzeh rock bossing
                        const isTubzeh = patternType === 'rockface';
                        const pad = isTubzeh ? 14 : 10;
                        ctxB.fillStyle = isTubzeh ? '#f2f2f2' : '#d6d6d6';
                        ctxB.fillRect(x + pad, y + pad, colW - pad * 2, rowH - pad * 2);
                        const facets = isTubzeh ? 68 : 42;
                        for (let i = 0; i < facets; i++) {
                            const dx = x + pad + ((i * 53 + r * 31) % Math.max(10, Math.floor(colW - pad * 2 - 12)));
                            const dy = y + pad + ((i * 37 + c * 43) % Math.max(10, Math.floor(rowH - pad * 2 - 10)));
                            const fw = isTubzeh ? 14 : 9;
                            const fh = isTubzeh ? 10 : 6;
                            ctxB.fillStyle = (i % 2 === 0) ? '#ffffff' : '#3a3a3a';
                            ctxB.fillRect(dx, dy, fw, fh);
                            ctxA.fillStyle = (i % 2 === 0) ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.11)';
                            ctxA.fillRect(dx, dy, fw, fh);
                            ctxR.fillStyle = (i % 2 === 0) ? '#f0f0f0' : '#a8a8a8';
                            ctxR.fillRect(dx, dy, fw, fh);
                        }
                    } else if (patternType === 'linear_groove') {
                        // Crisp Masmoum parallel chisel grooves
                        for (let gy = y + 10; gy < y + rowH - 8; gy += 9) {
                            ctxB.fillStyle = '#383838';
                            ctxB.fillRect(x + 6, gy, colW - 12, 3);
                            ctxB.fillStyle = '#dcdcdc';
                            ctxB.fillRect(x + 6, gy + 3, colW - 12, 2);
                            ctxA.fillStyle = 'rgba(0,0,0,0.09)';
                            ctxA.fillRect(x + 6, gy, colW - 12, 2.5);
                        }
                    } else if (patternType === 'bushhammered') {
                        // Dense Matabba bush-hammered stipple
                        for (let i = 0; i < 120; i++) {
                            const dx = x + 6 + ((i * 61 + r * 23) % Math.max(10, Math.floor(colW - 12)));
                            const dy = y + 6 + ((i * 29 + c * 37) % Math.max(10, Math.floor(rowH - 12)));
                            ctxB.fillStyle = (i % 2 === 0) ? '#d0d0d0' : '#4a4a4a';
                            ctxB.fillRect(dx, dy, 4, 4);
                            ctxA.fillStyle = (i % 2 === 0) ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)';
                            ctxA.fillRect(dx, dy, 4, 4);
                        }
                    }

                    // Deep recessed mortar joint (كحلة) with AO darkening
                    ctxA.strokeStyle = 'rgba(22,20,18,0.52)';
                    ctxA.lineWidth = 5;
                    ctxA.strokeRect(x, y, colW, rowH);
                    ctxB.strokeStyle = '#0d0d0d';
                    ctxB.lineWidth = 6;
                    ctxB.strokeRect(x, y, colW, rowH);
                    ctxR.strokeStyle = '#ffffff';
                    ctxR.lineWidth = 6;
                    ctxR.strokeRect(x, y, colW, rowH);
                }
            }
        }

        const map = new THREE.CanvasTexture(cAlb);
        const bumpMap = new THREE.CanvasTexture(cBump);
        const roughnessMap = new THREE.CanvasTexture(cRough);
        [map, bumpMap, roughnessMap].forEach(tex => {
            tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
            tex.repeat.set(3, 2);
            tex.anisotropy = 16;
        });
        return { map, bumpMap, roughnessMap };
    }

    applyDynamicMaterialSpec(spec, finish, dims = {}) {
        if (!spec || !this.houseGroup) return;
        const pattern = finish?.patternType || 'chiseled';
        const rough = Math.max(0.08, Math.min(0.98, (spec.roughness || 0.75) + (finish?.roughnessDelta || 0)));
        const bumpScale = Math.max(0.02, Math.min(0.26, (finish?.normalStrength || 1.0) * 0.11));

        if (spec.category === 'RoofTile') {
            if (this.dynamicRoofGroup) {
                this.houseGroup.remove(this.dynamicRoofGroup);
                this.dynamicRoofGroup = null;
            }
            const rb = this.lastRenderBounds || { widthM: 16, depthM: 16, totalHeightM: 7.2 };
            const S = this.meterScale || 0.55;
            const { map, bumpMap } = this.buildProceduralPbrMaps(spec.baseColorHex, 'wave_tile', dims.lengthCm || spec.defaultLengthCm, dims.widthCm || spec.defaultWidthCm);
            const roofMat = new THREE.MeshStandardMaterial({
                map, bumpMap, bumpScale, roughness: rough, metalness: spec.metalness || 0.06
            });
            const rw = rb.widthM * S * 1.04;
            const rd = rb.depthM * S * 1.04;
            const rh = Math.max(1.1, Math.min(2.6, Math.min(rw, rd) * 0.24));
            const roofGeo = new THREE.ConeGeometry(Math.max(rw, rd) * 0.72, rh, 4);
            const roofMesh = new THREE.Mesh(roofGeo, roofMat);
            roofMesh.rotation.y = Math.PI / 4;
            roofMesh.position.set(0, rb.totalHeightM * S + rh / 2 - 0.05, 0);
            roofMesh.castShadow = true;
            roofMesh.receiveShadow = true;
            this.dynamicRoofGroup = new THREE.Group();
            this.dynamicRoofGroup.add(roofMesh);
            this.houseGroup.add(this.dynamicRoofGroup);
            return;
        }

        if (spec.category === 'Glazing') {
            const tint = new THREE.Color(spec.baseColorHex || '#7dd3fc');
            this.houseGroup.traverse(obj => {
                if (obj.isMesh && obj.material && obj.material.transparent && obj.material.opacity < 0.9) {
                    obj.material.color.copy(tint);
                    obj.material.roughness = rough;
                    obj.material.metalness = spec.metalness || 0.2;
                    obj.material.needsUpdate = true;
                }
            });
            return;
        }

        // NaturalStone / ArtificialStone facade cladding
        const { map, bumpMap, roughnessMap } = this.buildProceduralPbrMaps(spec.baseColorHex, pattern, dims.lengthCm || spec.defaultLengthCm, dims.widthCm || spec.defaultWidthCm);
        this.houseGroup.traverse(obj => {
            if (!obj.isMesh || !obj.material || obj.material.transparent) return;
            if (this.dynamicRoofGroup && obj.parent === this.dynamicRoofGroup) return;
            const mat = obj.material;
            // Target main stone wall meshes (non-metallic, light/stone tones)
            if ((mat.metalness || 0) < 0.25 && mat.color && (mat.color.r + mat.color.g + mat.color.b) > 1.35) {
                mat.map = map;
                mat.bumpMap = bumpMap;
                mat.bumpScale = bumpScale;
                mat.roughnessMap = roughnessMap;
                mat.color.set('#ffffff');
                mat.roughness = rough;
                mat.needsUpdate = true;
            }
        });
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        if (this.isDroneOrbiting) {
            this.droneAngle += 0.008;
            const radius = 22;
            this.camera.position.x = Math.cos(this.droneAngle) * radius;
            this.camera.position.z = Math.sin(this.droneAngle) * radius;
            this.camera.position.y = 8 + Math.sin(this.droneAngle * 0.5) * 2.5;
            this.camera.lookAt(this.controls.target);
        } else if (this.isCameraAnimating && this.cameraTargetPos) {
            this.camera.position.lerp(this.cameraTargetPos, 0.08);
            this.controls.target.lerp(this.controlsTargetPos, 0.08);

            if (this.camera.position.distanceTo(this.cameraTargetPos) < 0.05) {
                this.isCameraAnimating = false;
            }
        }

        this.controls.update();
        this.renderer.render(this.scene, this.camera);
    }
}

// Global Export
window.Blocko3DEngine = new ThreeEngine3D();
