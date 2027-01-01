/**
 * Gedanken Palast - Experiencia 3D
 * Portada: bola de obsidiana sobre blanco. Entrada: membrana viscosa.
 * Interior: superclúster de Laniakea con cinco cúmulos de conocimiento que se abren en ramas (cúmulo → subrama →
 * tema), filamentos de flujo hacia El Gran Atractor, buscador, filtros y panel de temario.
 * Datos: atlas.js (cúmulos y temas), knowledgeData.js (metodologías), conocimientos.js (temarios).
 */

// ==========================================================================
// 0. DATOS DEL ATLAS
// ==========================================================================
const CLUSTER_BY_ID = Object.fromEntries(CLUSTERS.map(c => [c.id, c]));
const GA_METHOD = KNOWLEDGE_GRAPH.find(n => n.id === 'gran_atractor');

const ALL_TOPICS = [
    {
        id: 'gran_atractor', cluster: null, name: 'El Gran Atractor',
        desc: GA_METHOD.description, method: GA_METHOD,
        related: GA_METHOD.upstream
    },
    ...TOPICS,
    ...KNOWLEDGE_GRAPH.filter(n => METHOD_CLUSTER[n.category]).map(n => ({
        id: n.id, cluster: METHOD_CLUSTER[n.category], name: n.shortName,
        desc: n.description, method: n,
        related: [...n.upstream, ...n.downstream]
    }))
];
const TOPIC_BY_ID = Object.fromEntries(ALL_TOPICS.map(t => [t.id, t]));

// Relaciones simétricas y solo entre temas que existen en el atlas
const NEIGHBOURS = Object.fromEntries(ALL_TOPICS.map(t => [t.id, new Set()]));
ALL_TOPICS.forEach(t => (t.related || []).forEach(id => {
    if (TOPIC_BY_ID[id] && id !== t.id) {
        NEIGHBOURS[t.id].add(id);
        NEIGHBOURS[id].add(t.id);
    }
}));

// Recursos de cada tema para los modos de lista: guía, fórmulas, calculadora y código
function resourcesOf(topic) {
    const k = topic.knowledge && KNOWLEDGE[topic.knowledge];
    const out = [];
    if (k) {
        const types = new Set(k.sections.flatMap(s => s.blocks.map(b => b.type)));
        if (k.guide) out.push('Guía');
        if (types.has('formula')) out.push('Fórmulas');
        if (types.has('calculator')) out.push('Calculadora');
        if (types.has('code')) out.push('Código');
    } else if (topic.method) {
        if (topic.method.math) out.push('Fórmulas');
        if (topic.method.code) out.push('Código');
    }
    return out;
}
const RESOURCES = Object.fromEntries(ALL_TOPICS.map(t => [t.id, resourcesOf(t)]));

// Estado de estudio de cada tema (0 por estudiar, 1 estudiando, 2 dominado), guardado en este navegador
const STUDY_NAMES = ['Por estudiar', 'Estudiando', 'Dominado'];
const Study = (() => {
    const KEY = 'gedankenpalast.estudio';
    let map = {};
    try { map = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { map = {}; }
    const listeners = [];
    return {
        get: (id) => (map[id] === 1 || map[id] === 2 ? map[id] : 0),
        set(id, k) {
            if (k) map[id] = k;
            else delete map[id];
            try { localStorage.setItem(KEY, JSON.stringify(map)); } catch { /* sin localStorage: dura hasta recargar */ }
            listeners.forEach(fn => fn(id, k));
        },
        onChange: (fn) => listeners.push(fn)
    };
})();

// Subrama de cada tema (para la ruta de su página)
const BRANCH_OF = Object.fromEntries(BRANCHES.flatMap(b => b.topics.map(id => [id, b])));

const LANGUAGES = ['Python', 'R', 'LaTeX', 'Excel/VBA'];
const FRAMEWORKS = ['Solvencia II', 'IFRS 17', 'Tarificación', 'Reservas', 'ALM'];

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ==========================================================================
// 1. RENDERER, ESCENA, CÁMARA
// ==========================================================================
const container = document.getElementById('webgl-container');
const scene = new THREE.Scene();
const COLOR_WHITE = new THREE.Color(0xffffff);
const COLOR_SPACE = new THREE.Color(0x000000);
// Fondo de la portada: el mismo degradado que luizluzuriaga.github.io
// (radial-gradient(120% 90% at 70% 10%, #0b1220 0%, #07080b 62%))
function makeBackdrop() {
    const w = 512, h = 512;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    g.fillStyle = '#07080b';
    g.fillRect(0, 0, w, h);
    g.save();
    g.translate(w * 0.7, h * 0.1);
    g.scale(1.2 * w, 0.9 * h); // elipse 120% x 90% del lienzo, como en CSS
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, '#0b1220');
    gr.addColorStop(0.62, '#07080b');
    gr.addColorStop(1, '#07080b');
    g.fillStyle = gr;
    g.fillRect(-2, -2, 4, 4);
    g.restore();
    const t = new THREE.CanvasTexture(c);
    return t;
}
const BACKDROP = makeBackdrop();
const COLOR_STUDIO = BACKDROP; // fondo de la portada
scene.background = COLOR_STUDIO;

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.5, 20000);
const CAM_PORTADA = new THREE.Vector3(0, 225, 710); // algo elevada, como una foto de producto
const CAM_OVERVIEW = new THREE.Vector3(430, 250, 840);
// En pantallas verticales el campo horizontal es estrecho: la cámara se aleja para que quepa la esfera de la portada
// y, en el cosmos, algo más, para que quepa la estrella entera de cúmulos y ramas
const portadaScale = () => Math.max(1, Math.pow(1.5 / camera.aspect, 0.6));
const viewScale = () => Math.max(1, Math.pow(1.5 / camera.aspect, 0.85));
const overviewPosition = () => CAM_OVERVIEW.clone().multiplyScalar(viewScale());
camera.position.copy(CAM_PORTADA).multiplyScalar(portadaScale());

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
container.appendChild(renderer.domElement);

const controls = new THREE.OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.rotateSpeed = 0.6;
controls.zoomSpeed = 0.9;
controls.enablePan = false;
const DISTANCE_LIMITS = { portada: [185, 1400], cosmos: [12, 3200] };
[controls.minDistance, controls.maxDistance] = DISTANCE_LIMITS.portada;
controls.autoRotateSpeed = 0.18;
controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };

// Puntos nítidos a cualquier zoom: disco calculado por píxel, sin textura
const pointUniforms = {
    uScale: { value: 1 },
    uPixelRatio: { value: renderer.getPixelRatio() },
    uMaxSize: { value: 12 }
};

function createPointMaterial(opacity) {
    return new THREE.ShaderMaterial({
        uniforms: { ...pointUniforms, uOpacity: { value: opacity } },
        vertexShader: `
            attribute float size;
            attribute vec3 color;
            uniform float uScale, uPixelRatio, uMaxSize, uOpacity;
            varying vec3 vColor;
            varying float vAlpha;
            void main() {
                vec4 mv = modelViewMatrix * vec4(position, 1.0);
                gl_Position = projectionMatrix * mv;
                float px = size * uScale / max(-mv.z, 0.001);
                gl_PointSize = clamp(px, 1.0, uMaxSize) * uPixelRatio;
                // Los puntos de menos de un píxel se atenúan en vez de parpadear, y los cercanos
                // también, para que al acercarse no se sumen hasta quemar la imagen en blanco
                vAlpha = uOpacity * clamp(px, 0.25, 1.0) * clamp(3.0 / px, 0.16, 1.0);
                vColor = color;
            }`,
        fragmentShader: `
            varying vec3 vColor;
            varying float vAlpha;
            void main() {
                float d = length(gl_PointCoord - 0.5) * 2.0;
                float disc = 1.0 - smoothstep(0.72, 1.0, d);
                float core = 1.0 - smoothstep(0.0, 0.55, d);
                float a = vAlpha * (disc * 0.55 + core * 0.45);
                if (a < 0.01) discard;
                gl_FragColor = vec4(vColor, a);
            }`,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
    });
}

function updatePointScale() {
    pointUniforms.uScale.value = window.innerHeight / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
    pointUniforms.uPixelRatio.value = renderer.getPixelRatio();
}
updatePointScale();

// Generador pseudoaleatorio reproducible: el cosmos es el mismo en cada visita
let seed = 20261025;
function rand() {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
}
const randSigned = () => rand() * 2 - 1;
function randInSphere() {
    const th = rand() * Math.PI * 2;
    const ph = Math.acos(randSigned());
    return new THREE.Vector3(Math.sin(ph) * Math.cos(th), Math.sin(ph) * Math.sin(th), Math.cos(ph));
}

// ==========================================================================
// 2. PORTADA: BOLA DE OBSIDIANA
// ==========================================================================
const portada = new THREE.Group();
scene.add(portada);

const SPHERE_RADIUS = 140;
const pointer = new THREE.Vector2();
const obsidianMat = new THREE.ShaderMaterial({
    uniforms: {
        uPointer: { value: new THREE.Vector2() },
        uOpacity: { value: 1 }
    },
    vertexShader: `
        varying vec3 vN;
        varying vec3 vWorldPos;
        void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            vN = normalize(mat3(modelMatrix) * normal);
            gl_Position = projectionMatrix * viewMatrix * wp;
        }`,
    fragmentShader: `
        uniform vec2 uPointer;
        uniform float uOpacity;
        varying vec3 vN;
        varying vec3 vWorldPos;

        // Entorno nocturno de la web: cielo azul marino casi negro, luz fría de frente arriba a la izquierda,
        // contraluz azul a la derecha y un toque dorado abajo. Las luces están fijas en el mundo.
        vec3 studio(vec3 R) {
            float up = smoothstep(0.2, 1.0, R.y * 0.5 + 0.5);
            vec3 col = mix(vec3(0.004, 0.006, 0.013), vec3(0.035, 0.055, 0.115), up);
            col += vec3(0.31, 0.44, 1.0) * 1.25 * pow(max(dot(R, normalize(vec3(0.8, 0.2, -0.55))), 0.0), 5.0);
            col += vec3(0.89, 0.74, 0.47) * 0.38 * pow(max(dot(R, normalize(vec3(-0.6, -0.4, 0.6))), 0.0), 7.0);
            col += vec3(0.66, 0.76, 1.0) * 0.95 * pow(max(dot(R, normalize(vec3(-0.55, 0.55, 0.65))), 0.0), 12.0);
            return col;
        }

        void main() {
            vec3 N = normalize(vN);
            vec3 V = normalize(cameraPosition - vWorldPos);
            vec3 R = reflect(-V, N);
            float NdV = clamp(dot(N, V), 0.0, 1.0);

            // Reflectancia de laca/vidrio pulido: algo de reflejo de frente, más hacia los bordes,
            // pero sin llegar a un aro blanco en la silueta
            float F = 0.3 + 0.5 * pow(1.0 - NdV, 3.0);
            vec3 col = vec3(0.003, 0.004, 0.007) + studio(R) * F;

            // Destello: un solo punto diminuto y nítido arriba a la derecha, con un halo apenas visible
            vec3 Lp = normalize(vec3(-0.55 + uPointer.x * 0.06, 0.55 + uPointer.y * 0.04, 0.65));
            float s = max(dot(R, Lp), 0.0);
            col += vec3(0.75, 0.85, 1.0) * (pow(s, 2600.0) * 2.4 + pow(s, 220.0) * 0.06);

            gl_FragColor = vec4(min(col, vec3(1.0)), uOpacity);
        }`,
    transparent: true
});
const obsidian = new THREE.Mesh(new THREE.SphereGeometry(SPHERE_RADIUS, 160, 120), obsidianMat);
portada.add(obsidian);

// Sombras sobre el suelo: contacto muy oscuro bajo la bola, oclusión alrededor de su base
// y una sombra proyectada suave hacia delante a la izquierda (la luz viene de arriba a la derecha)
const SHADOW_EXTENT = 6; // el plano mide 6 radios de lado
const shadowMat = new THREE.ShaderMaterial({
    uniforms: { uOpacity: { value: 1 } },
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
            vec2 p = (vUv - 0.5) * ${SHADOW_EXTENT.toFixed(1)}; // en radios de la bola; -y es hacia la cámara
            float r = length(p);
            float contact = exp(-pow(r / 0.24, 2.0)) * 0.7;
            float occlusion = exp(-pow(r / 1.05, 2.0)) * 0.46;
            vec2 d = normalize(vec2(-0.85, -0.5));
            vec2 q = p - d * 0.75;
            float along = dot(q, d);
            float across = d.x * q.y - d.y * q.x;
            float castShadow = exp(-pow(along / 1.15, 2.0) - pow(across / 0.62, 2.0)) * 0.26;
            float sh = 1.0 - (1.0 - contact) * (1.0 - occlusion) * (1.0 - castShadow);
            // Suelo: charco de luz azul bajo la bola para que la sombra se lea sobre el fondo oscuro
            float pool = exp(-pow(r / 1.7, 2.0)) * 0.2;
            float a = 1.0 - (1.0 - pool) * (1.0 - sh);
            vec3 rgb = vec3(0.1, 0.17, 0.4) * pool * (1.0 - sh) / max(a, 0.0001);
            gl_FragColor = vec4(rgb, a * uOpacity);
        }`,
    transparent: true,
    depthWrite: false
});
const contactShadow = new THREE.Mesh(new THREE.PlaneGeometry(SPHERE_RADIUS * SHADOW_EXTENT, SPHERE_RADIUS * SHADOW_EXTENT), shadowMat);
contactShadow.rotation.x = -Math.PI / 2;
contactShadow.position.y = -SPHERE_RADIUS - 1;
portada.add(contactShadow);

// Halo azul detrás de la bola, como en la web
function glowTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.18, 'rgba(255,255,255,0.55)');
    gr.addColorStop(0.5, 'rgba(255,255,255,0.12)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
}
const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture(), color: 0x3b5bb8, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending
}));
halo.scale.set(SPHERE_RADIUS * 5, SPHERE_RADIUS * 5, 1);
halo.renderOrder = -1;
portada.add(halo);

// ==========================================================================
// 3. INTERIOR: SUPERCLÚSTER DE LANIAKEA
// ==========================================================================
const cosmos = new THREE.Group();
cosmos.visible = false;
scene.add(cosmos);

const GA_POS = new THREE.Vector3(0, 0, 0);
const clusterCenters = Object.fromEntries(CLUSTERS.map(c => [c.id, new THREE.Vector3(...c.center)]));
const clusterTints = Object.fromEntries(CLUSTERS.map(c => [c.id, new THREE.Color(c.hue).lerp(COLOR_WHITE, 0.2)]));
const COLOR_CORE = new THREE.Color(0xfff1d6);
const COLOR_DEEP = new THREE.Color(0x2f5e9e);

// A) LÍNEAS DE FLUJO: cada cúmulo desagua hacia El Gran Atractor y recibe afluentes del vacío
const flowCurves = []; // { curve, from: Color, to: Color, toAttractor: bool }

CLUSTERS.forEach((c, ci) => {
    const center = clusterCenters[c.id];
    const toGA = GA_POS.clone().sub(center);
    const dist = toGA.length();
    // Cada puente se curva hacia un lado distinto para dar la forma de cuenca de Laniakea
    const bend = new THREE.Vector3().crossVectors(toGA, new THREE.Vector3(0, 1, 0)).normalize()
        .multiplyScalar(dist * (ci % 2 ? 0.28 : -0.28)).add(new THREE.Vector3(0, dist * 0.22, 0));

    for (let i = 0; i < 170; i++) {
        const p0 = center.clone().add(randInSphere().multiplyScalar(c.radius * Math.cbrt(rand()) * 0.9));
        const p1 = center.clone().lerp(GA_POS, 0.33).add(bend).add(randInSphere().multiplyScalar(c.radius * 0.55));
        const p2 = center.clone().lerp(GA_POS, 0.72).add(bend.clone().multiplyScalar(0.25)).add(randInSphere().multiplyScalar(c.radius * 0.25));
        const p3 = GA_POS.clone().add(randInSphere().multiplyScalar(22 * rand()));
        flowCurves.push({ curve: new THREE.CubicBezierCurve3(p0, p1, p2, p3), from: clusterTints[c.id], to: COLOR_CORE, toAttractor: true });
    }

    // Afluentes: llegan al cúmulo desde el lado opuesto al Atractor
    const away = center.clone().normalize();
    for (let i = 0; i < 80; i++) {
        const dir = away.clone().multiplyScalar(1.1).add(randInSphere()).normalize();
        const p0 = center.clone().add(dir.multiplyScalar(c.radius * (2.4 + rand() * 1.6)));
        const p1 = p0.clone().lerp(center, 0.35).add(randInSphere().multiplyScalar(c.radius * 0.6));
        const p2 = p0.clone().lerp(center, 0.75).add(randInSphere().multiplyScalar(c.radius * 0.3));
        const p3 = center.clone().add(randInSphere().multiplyScalar(c.radius * 0.25));
        flowCurves.push({ curve: new THREE.CubicBezierCurve3(p0, p1, p2, p3), from: COLOR_DEEP, to: clusterTints[c.id], toAttractor: false });
    }
});

// Bóveda: arcos amplios que caen sobre El Gran Atractor desde arriba
for (let i = 0; i < 140; i++) {
    const u = rand();
    const p0 = new THREE.Vector3(-380 + u * 760, 260 + (1 - Math.pow(u * 2 - 1, 2)) * 170 + randSigned() * 40, randSigned() * 240);
    const p1 = p0.clone().multiply(new THREE.Vector3(0.7, 0.62, 0.7));
    const p2 = new THREE.Vector3(randSigned() * 70, 40 + randSigned() * 20, randSigned() * 50);
    const p3 = GA_POS.clone().add(randInSphere().multiplyScalar(20 * rand()));
    flowCurves.push({ curve: new THREE.CubicBezierCurve3(p0, p1, p2, p3), from: COLOR_DEEP, to: COLOR_CORE, toAttractor: true });
}

const filaments = new THREE.Group();
cosmos.add(filaments);
{
    const SEGMENTS = 28;
    const positions = new Float32Array(flowCurves.length * SEGMENTS * 6);
    const colors = new Float32Array(flowCurves.length * SEGMENTS * 6);
    const tmp = new THREE.Color();
    let o = 0;
    flowCurves.forEach(({ curve, from, to }) => {
        const pts = curve.getPoints(SEGMENTS);
        for (let j = 0; j < SEGMENTS; j++) {
            [j, j + 1].forEach(k => {
                positions.set([pts[k].x, pts[k].y, pts[k].z], o);
                tmp.copy(from).lerp(to, Math.pow(k / SEGMENTS, 1.5));
                colors.set([tmp.r, tmp.g, tmp.b], o);
                o += 3;
            });
        }
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    filaments.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({
        vertexColors: true, transparent: true, opacity: 0.3,
        blending: THREE.AdditiveBlending, depthWrite: false
    })));
}

// B) GALAXIAS: a lo largo del flujo, condensadas en los cúmulos, en el núcleo y en el campo
{
    const COUNT = 110000;
    const positions = new Float32Array(COUNT * 3);
    const colors = new Float32Array(COUNT * 3);
    const sizes = new Float32Array(COUNT);
    const col = new THREE.Color();
    const p = new THREE.Vector3();

    for (let i = 0; i < COUNT; i++) {
        const dice = rand();
        let size = 0.8 + rand() * 1.3;
        if (dice < 0.56) {
            const f = flowCurves[Math.floor(rand() * flowCurves.length)];
            const t = rand();
            f.curve.getPoint(t, p);
            const spread = (1 - t * 0.7) * 10 * (rand() + 0.15);
            p.add(randInSphere().multiplyScalar(spread));
            col.copy(f.from).lerp(f.to, Math.pow(t, 1.5)).multiplyScalar(0.75 + rand() * 0.25);
        } else if (dice < 0.8) {
            const c = CLUSTERS[Math.floor(rand() * CLUSTERS.length)];
            const r = Math.pow(rand(), 1.9) * c.radius * 1.2;
            p.copy(randInSphere()).multiply(new THREE.Vector3(1, 0.7, 0.85)).multiplyScalar(r).add(clusterCenters[c.id]);
            col.copy(clusterTints[c.id]).lerp(COLOR_WHITE, rand() * 0.25).multiplyScalar(0.7 + rand() * 0.3);
            size += r < c.radius * 0.3 ? 0.6 : 0.2;
        } else if (dice < 0.88) {
            const r = Math.pow(rand(), 2.4) * 70;
            p.copy(randInSphere()).multiply(new THREE.Vector3(1, 0.6, 1)).multiplyScalar(r);
            col.copy(COLOR_CORE);
            size += 0.6;
        } else {
            p.copy(randInSphere()).multiplyScalar(250 + rand() * 900);
            col.copy(COLOR_DEEP).lerp(COLOR_WHITE, rand() * 0.3).multiplyScalar(0.55);
            size *= 0.8;
        }
        // Todos los puntos son blancos: el tono de cada zona solo se conserva como brillo
        const lum = Math.min(1, Math.max(col.r, col.g, col.b) * 1.15);
        positions.set([p.x, p.y, p.z], i * 3);
        colors.set([lum, lum, lum], i * 3);
        sizes[i] = size;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    cosmos.add(new THREE.Points(geo, createPointMaterial(0.72)));
}

// C) PULSOS: materia que fluye por los filamentos hacia su destino
const pulseCurves = flowCurves.filter(f => f.toAttractor);
const PULSE_COUNT = 700;
const pulseState = [];
const pulseGeo = new THREE.BufferGeometry();
{
    const positions = new Float32Array(PULSE_COUNT * 3);
    const colors = new Float32Array(PULSE_COUNT * 3);
    const sizes = new Float32Array(PULSE_COUNT).fill(2.6);
    for (let i = 0; i < PULSE_COUNT; i++) {
        pulseState.push({ f: pulseCurves[Math.floor(rand() * pulseCurves.length)], t: rand(), speed: 0.03 + rand() * 0.05 });
        colors.set([1, 1, 1], i * 3);
    }
    pulseGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    pulseGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    pulseGeo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    filaments.add(new THREE.Points(pulseGeo, createPointMaterial(0.85)));
}

// D) MODELO FUSIONADO: nebulosa de fondo + 50.000 puntos reales moldeados en los cúmulos
new THREE.GLTFLoader().load('gedankenpalast_cosmos.glb?v=9.27', (gltf) => {
    gltf.scene.traverse((child) => {
        if (child.isPoints) {
            const n = child.geometry.attributes.position.count;
            const sizes = new Float32Array(n);
            for (let i = 0; i < n; i++) sizes[i] = 0.7 + rand() * 1.4;
            child.geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
            child.material = createPointMaterial(0.5);
        } else if (child.isMesh) {
            const map = child.material.map;
            if (map) map.anisotropy = renderer.capabilities.getMaxAnisotropy();
            child.material = new THREE.MeshBasicMaterial({
                map, side: THREE.BackSide, transparent: true, opacity: 0.16, depthWrite: false
            });
            child.renderOrder = -1;
        }
    });
    cosmos.add(gltf.scene);
}, undefined, (err) => console.warn('gedankenpalast_cosmos.glb no se pudo cargar:', err));

// E) RAMAS: cada cúmulo se abre hacia fuera en subramas (BRANCHES en atlas.js) y de cada subrama cuelgan sus
// temas, como el mapa de un plan de estudios. Los temas quedan quietos en la punta de su rama; una luna
// (TOPIC_PARENTS) cuelga de su tema, un poco más allá.
const hasGuide = (topic) => RESOURCES[topic.id].includes('Guía');
const VIEW_FORWARD = GA_POS.clone().sub(CAM_OVERVIEW).normalize(); // hacia dónde mira la vista general
const UP = new THREE.Vector3(0, 1, 0);

// Plano de cada árbol: `out` sale del Atractor, `side` va de lado en la pantalla de la vista general y `normal`
// mira hacia esa cámara, así el abanico se ve abierto y no de canto. `mid` es el centro del árbol.
const trees = Object.fromEntries(CLUSTERS.map(c => {
    const center = clusterCenters[c.id];
    const out = center.clone().sub(GA_POS).normalize();
    const side = new THREE.Vector3().crossVectors(out, VIEW_FORWARD).normalize();
    const normal = new THREE.Vector3().crossVectors(side, out).normalize();
    if (normal.dot(VIEW_FORWARD) > 0) normal.negate();
    return [c.id, {
        center, out, side, normal,
        mid: center.clone().addScaledVector(out, c.radius * 1.45),
        // Sitios para el nombre del cúmulo: en la raíz del árbol o, si ahí choca (pantallas estrechas), a lo largo del tronco
        spots: [-0.45, 0, 0.5, -0.9, 0.9].map(k => center.clone().addScaledVector(out, c.radius * k))
            .concat([0.7, -0.7, 1.2, -1.2].map(k => center.clone().addScaledVector(side, c.radius * k)))
    }];
}));

const topicNodes = [];
const branchHubs = [];   // subramas: { branch, cluster, pos, dir, trunk }
const branchPaths = [];  // trazos que se dibujan: { curve, cluster, strength }
const pulsePaths = [];   // del centro del cúmulo a cada tema, para la luz que recorre las ramas
const hitGeo = new THREE.SphereGeometry(10, 8, 6);
const hitMat = new THREE.MeshBasicMaterial({ visible: false });

CLUSTERS.forEach(c => {
    const { center, out, side, normal } = trees[c.id];
    const R = c.radius;
    const branches = BRANCHES.filter(b => b.cluster === c.id);
    const gap = THREE.MathUtils.degToRad(branches.length > 3 ? 40 : branches.length > 2 ? 50 : 70);
    branches.forEach((b, j) => {
        const phi = (j - (branches.length - 1) / 2) * gap;
        const dir = out.clone().multiplyScalar(Math.cos(phi)).addScaledVector(side, Math.sin(phi))
            .addScaledVector(normal, j % 2 ? 0.14 : -0.14).normalize();
        const hub = center.clone().addScaledVector(dir, R * 1.1);
        // Tronco: sale del cúmulo hacia fuera y se dobla hacia su subrama
        const trunk = new THREE.CubicBezierCurve3(center.clone(), center.clone().addScaledVector(out, R * 0.5),
            hub.clone().addScaledVector(dir, -R * 0.35), hub.clone());
        branchPaths.push({ curve: trunk, cluster: c.id, strength: 1 });
        // Sitios para el nombre de la subrama, a lo largo de su rama: se usa el primero libre (ver updateCosmos).
        // Una de cada dos empieza algo más afuera, para que las vecinas no se pisen.
        const spots = [0, 0.42, 0.7, 0.95, -0.25].map(k => hub.clone().addScaledVector(dir, R * k));
        if (j % 2) [spots[0], spots[1]] = [spots[1], spots[0]];
        branchHubs.push({ branch: b, cluster: c.id, pos: hub, spots, dir, trunk });

        // Hojas: un abanico estrecho que sigue la dirección de la subrama, con alturas alternas para que los
        // nombres no se pisen
        const across = new THREE.Vector3().crossVectors(normal, dir).normalize();
        const leaves = b.topics.filter(id => !TOPIC_PARENTS[id]);
        const width = Math.min(R * 1.05, R * 0.24 * (leaves.length - 1));
        leaves.forEach((id, i) => {
            const topic = TOPIC_BY_ID[id];
            const u = leaves.length > 1 ? i / (leaves.length - 1) - 0.5 : 0;
            const reach = R * (0.85 + 0.4 * (i % 2));
            const pos = hub.clone().addScaledVector(dir, reach).addScaledVector(across, u * width)
                .addScaledVector(normal, (rand() - 0.5) * R * 0.25);
            const twig = new THREE.QuadraticBezierCurve3(hub.clone(), hub.clone().addScaledVector(dir, reach * 0.5), pos.clone());
            branchPaths.push({ curve: twig, cluster: c.id, strength: hasGuide(topic) ? 0.95 : 0.6 });
            const path = new THREE.CurvePath();
            path.add(trunk);
            path.add(twig);
            pulsePaths.push(path);
            topicNodes.push({ topic, pos, cluster: c.id, dir, path, hub });
        });
    });
});
Object.entries(TOPIC_PARENTS).forEach(([moonId, parentId], k) => {
    const parent = topicNodes.find(n => n.topic.id === parentId);
    if (!parent || !TOPIC_BY_ID[moonId]) return;
    const R = CLUSTER_BY_ID[parent.cluster].radius;
    const across = new THREE.Vector3().crossVectors(trees[parent.cluster].normal, parent.dir).normalize();
    const pos = parent.pos.clone().addScaledVector(parent.dir, R * 0.5).addScaledVector(across, R * (k % 2 ? 0.18 : -0.18));
    const twig = new THREE.QuadraticBezierCurve3(parent.pos.clone(), parent.pos.clone().addScaledVector(parent.dir, R * 0.25), pos.clone());
    const topic = TOPIC_BY_ID[moonId];
    branchPaths.push({ curve: twig, cluster: parent.cluster, strength: hasGuide(topic) ? 0.95 : 0.5 });
    const path = new THREE.CurvePath();
    parent.path.curves.forEach(cv => path.add(cv));
    path.add(twig);
    pulsePaths.push(path);
    topicNodes.push({ topic, moon: true, pos, cluster: parent.cluster, dir: parent.dir, path, hub: parent.hub });
});
topicNodes.push({ topic: TOPIC_BY_ID.gran_atractor, pos: GA_POS.clone(), cluster: null });

// Dibujo de las ramas: un trazo del color del cúmulo y unas hebras finas a su alrededor, que se juntan en cada
// nudo; encima, polvo de estrellas a lo largo de la rama y luces que van del cúmulo a cada tema
const branchGroup = new THREE.Group();
cosmos.add(branchGroup);
{
    const SEGMENTS = 36;
    const STRANDS = 6;
    const positions = [];
    const colors = [];
    const base = new THREE.Color();
    branchPaths.forEach(({ curve, cluster, strength }) => {
        base.set(CLUSTER_BY_ID[cluster].hue).lerp(COLOR_WHITE, 0.15);
        const amp = curve.getLength() * 0.06;
        for (let s = 0; s < STRANDS; s++) {
            const strand = curve.clone();
            if (s > 0) ['v1', 'v2'].forEach(k => { if (strand[k]) strand[k].add(randInSphere().multiplyScalar(amp)); });
            const pts = strand.getPoints(SEGMENTS);
            const k = s === 0 ? strength : strength * 0.22;
            for (let j = 0; j < SEGMENTS; j++) {
                [j, j + 1].forEach(q => {
                    const fade = k * (0.7 + 0.3 * (1 - q / SEGMENTS));
                    positions.push(pts[q].x, pts[q].y, pts[q].z);
                    colors.push(base.r * fade, base.g * fade, base.b * fade);
                });
            }
        }
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    branchGroup.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({
        vertexColors: true, transparent: true, opacity: 0.85,
        blending: THREE.AdditiveBlending, depthWrite: false
    })));
}
{
    const positions = [];
    const colors = [];
    const sizes = [];
    const p = new THREE.Vector3();
    branchPaths.forEach(({ curve, strength }) => {
        const count = Math.round(curve.getLength() * 0.9 * strength);
        for (let i = 0; i < count; i++) {
            curve.getPoint(rand(), p).add(randInSphere().multiplyScalar(1.5 + rand() * 4.5));
            const lum = Math.min(1, 0.4 + rand() * 0.5 * strength);
            positions.push(p.x, p.y, p.z);
            colors.push(lum, lum, lum);
            sizes.push(0.8 + rand() * 1.3);
        }
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setAttribute('size', new THREE.Float32BufferAttribute(sizes, 1));
    branchGroup.add(new THREE.Points(geo, createPointMaterial(0.8)));
}
const BRANCH_PULSES = 170;
const branchPulseState = [];
const branchPulseGeo = new THREE.BufferGeometry();
{
    branchPulseGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(BRANCH_PULSES * 3), 3));
    branchPulseGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(BRANCH_PULSES * 3).fill(1), 3));
    branchPulseGeo.setAttribute('size', new THREE.BufferAttribute(new Float32Array(BRANCH_PULSES).fill(2.3), 1));
    for (let i = 0; i < BRANCH_PULSES; i++) {
        branchPulseState.push({ path: pulsePaths[i % pulsePaths.length], t: rand(), speed: 0.07 + rand() * 0.08 });
    }
    branchGroup.add(new THREE.Points(branchPulseGeo, createPointMaterial(0.9)));
}

// Los nodos son discos de tamaño fijo en pantalla: nítidos y nunca gigantes al acercarse
const NODE_SIZE = { topic: 7, moon: 5, guide: 9, core: 12, selected: 12, event: 11 };
const baseNodeSize = (n) => !n.topic.cluster ? NODE_SIZE.core : n.nextEvent ? NODE_SIZE.event
    : hasGuide(n.topic) ? NODE_SIZE.guide : n.moon ? NODE_SIZE.moon : NODE_SIZE.topic;
const nodeGeo = new THREE.BufferGeometry();
nodeGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(topicNodes.length * 3), 3));
nodeGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(topicNodes.length * 3), 3));
nodeGeo.setAttribute('size', new THREE.BufferAttribute(new Float32Array(topicNodes.length), 1));
nodeGeo.setAttribute('alpha', new THREE.BufferAttribute(new Float32Array(topicNodes.length).fill(1), 1));
// pulse = 1 en los temas con un evento en los próximos 30 días: laten como un quásar tenue
nodeGeo.setAttribute('pulse', new THREE.BufferAttribute(new Float32Array(topicNodes.length), 1));
// glow = 1 en los temas con guía: un halo del color de su cúmulo
nodeGeo.setAttribute('glow', new THREE.BufferAttribute(new Float32Array(topicNodes.length), 1));
nodeGeo.setAttribute('tint', new THREE.BufferAttribute(new Float32Array(topicNodes.length * 3), 3));
// study = 1 estudiando (medio anillo azul), 2 dominado (anillo verde), como los iconos de las listas
nodeGeo.setAttribute('study', new THREE.BufferAttribute(new Float32Array(topicNodes.length), 1));
const PULSE_SPREAD = 4.0; // el sprite de un tema que late es 4 veces mayor para que quepa su anillo
const GLOW_SPREAD = 3.0;  // y el de un tema con guía, 3 veces, para su halo
const nodeUniforms = { uPixelRatio: pointUniforms.uPixelRatio, uTime: { value: 0 } };
const nodePoints = new THREE.Points(nodeGeo, new THREE.ShaderMaterial({
    uniforms: nodeUniforms,
    vertexShader: `
        attribute float size;
        attribute float alpha;
        attribute float pulse;
        attribute float glow;
        attribute float study;
        attribute vec3 color;
        attribute vec3 tint;
        uniform float uPixelRatio;
        varying vec3 vColor;
        varying vec3 vTint;
        varying float vAlpha;
        varying float vSize;
        varying float vPulse;
        varying float vSpread;
        varying float vStudy;
        varying float vGlow;
        void main() {
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            vSize = size * uPixelRatio;
            vPulse = pulse;
            vStudy = study;
            vGlow = glow;
            vSpread = pulse > 0.5 ? ${PULSE_SPREAD.toFixed(1)} : max(mix(1.0, ${GLOW_SPREAD.toFixed(1)}, glow), study > 0.5 ? 2.2 : 1.0);
            gl_PointSize = vSize * vSpread;
            vColor = color;
            vTint = tint;
            vAlpha = alpha;
        }`,
    fragmentShader: `
        uniform float uTime;
        varying vec3 vColor;
        varying vec3 vTint;
        varying float vAlpha;
        varying float vSize;
        varying float vPulse;
        varying float vSpread;
        varying float vStudy;
        varying float vGlow;
        void main() {
            // d = 1 en el borde del disco del nodo, también en los sprites ampliados
            float d = length(gl_PointCoord - 0.5) * 2.0 * vSpread;
            float beat = 0.5 + 0.5 * sin(uTime * 2.6);
            float coreR = 1.0 + 0.3 * beat * vPulse;
            float a = 1.0 - smoothstep(coreR - 3.0 / vSize, coreR, d);
            vec3 col = vColor;
            if (vGlow > 0.5 && vPulse < 0.5) {
                // Tema con guía: el disco blanco dentro de un halo suave del color de su cúmulo
                float halo = exp(-(d - 1.0) * (d - 1.0) * 0.9) * 0.55 * step(1.0, d);
                col = mix(vTint, vColor, a);
                a = max(a, halo);
            }
            if (vPulse > 0.5) {
                // Anillo que nace en el nodo, se expande y se apaga cada 2,4 s, y un halo que respira
                float t = fract(uTime / 2.4);
                float ring = (1.0 - smoothstep(0.0, 0.32, abs(d - (1.1 + t * 2.6)))) * (1.0 - t) * 0.9;
                float halo = exp(-d * d * 0.35) * 0.4 * beat;
                a = max(a, ring + halo);
            }
            if (vStudy > 0.5) {
                // Estado de estudio: anillo fino alrededor del disco; estudiando, solo su mitad izquierda
                float ring = 1.0 - smoothstep(0.16, 0.16 + 2.5 / vSize, abs(d - 1.6));
                if (vStudy < 1.5) ring *= step(gl_PointCoord.x, 0.5);
                vec3 rc = vStudy < 1.5 ? vec3(0.298, 0.702, 0.941) : vec3(0.361, 0.788, 0.541);
                col = mix(col, rc, ring);
                a = max(a, ring);
            }
            a *= vAlpha;
            if (a < 0.01) discard;
            gl_FragColor = vec4(col, a);
        }`,
    transparent: true,
    depthWrite: false
}));
nodePoints.frustumCulled = false;
cosmos.add(nodePoints);

const tintColor = new THREE.Color();
topicNodes.forEach((n, i) => {
    n.index = i;
    nodeGeo.attributes.position.setXYZ(i, n.pos.x, n.pos.y, n.pos.z); // los temas no se mueven
    nodeGeo.attributes.color.setXYZ(i, 1, 1, 1); // todos los puntos son blancos
    nodeGeo.attributes.size.setX(i, baseNodeSize(n));
    if (n.topic.cluster && hasGuide(n.topic)) {
        tintColor.set(CLUSTER_BY_ID[n.topic.cluster].hue);
        nodeGeo.attributes.glow.setX(i, 1);
        nodeGeo.attributes.tint.setXYZ(i, tintColor.r, tintColor.g, tintColor.b);
    }
    n.hit = new THREE.Mesh(hitGeo, hitMat);
    n.hit.userData.topicId = n.topic.id;
    n.hit.position.copy(n.pos);
    cosmos.add(n.hit);
});
const NODE_BY_ID = Object.fromEntries(topicNodes.map(n => [n.topic.id, n]));
function refreshStudyNodes() {
    topicNodes.forEach(n => nodeGeo.attributes.study.setX(n.index, Study.get(n.topic.id)));
    nodeGeo.attributes.study.needsUpdate = true;
}
refreshStudyNodes();

// Líneas de relación del tema seleccionado
const relationGeo = new THREE.BufferGeometry();
relationGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(64 * 6), 3));
const relationLines = new THREE.LineSegments(relationGeo, new THREE.LineBasicMaterial({
    color: 0xffffff, transparent: true, opacity: 0.4, depthWrite: false
}));
relationLines.visible = false;
cosmos.add(relationLines);

// ==========================================================================
// 4. MEMBRANA VISCOSA (post-proceso de la transición)
// ==========================================================================
const post = { warp: 0, reveal: 1, flash: 0 };
const sceneTarget = new THREE.WebGLRenderTarget(1, 1);
const postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const postMat = new THREE.ShaderMaterial({
    uniforms: {
        tScene: { value: sceneTarget.texture },
        uWarp: { value: 0 },
        uReveal: { value: 1 },
        uTime: { value: 0 },
        uAspect: { value: 1 },
        uFlash: { value: 0 }
    },
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: `
        uniform sampler2D tScene;
        uniform float uWarp, uReveal, uTime, uAspect, uFlash;
        varying vec2 vUv;

        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
            vec2 i = floor(p), f = fract(p);
            vec2 u = f * f * (3.0 - 2.0 * f);
            return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0)), u.x), u.y);
        }
        float fbm(vec2 p) {
            float v = 0.0, a = 0.5;
            for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
            return v;
        }

        void main() {
            vec2 c = vUv - 0.5;
            c.x *= uAspect;
            float r = length(c);
            vec2 dir = r > 0.0 ? c / r : vec2(0.0);

            // Campo viscoso: el espacio se pliega y fluye hacia el centro
            vec2 flow = vec2(fbm(c * 3.5 + vec2(uTime * 0.22, -uTime * 0.17)), fbm(c * 3.5 - vec2(uTime * 0.19, uTime * 0.21))) - 0.5;
            vec2 q = c - dir * uWarp * 0.32 * smoothstep(0.0, 1.0, r) + flow * 0.11 * uWarp;
            q.x /= uAspect;
            vec2 uv = q + 0.5;

            // Estelas radiales y separación cromática al atravesar la membrana
            vec3 col = vec3(0.0);
            for (int i = 0; i < 20; i++) {
                float k = float(i) / 19.0;
                vec2 s = (uv - 0.5) * (1.0 - k * 0.34 * uWarp) + 0.5;
                vec2 ab = (s - 0.5) * 0.026 * uWarp;
                col.r += texture2D(tScene, s + ab).r;
                col.g += texture2D(tScene, s).g;
                col.b += texture2D(tScene, s - ab).b;
            }
            col /= 20.0;

            // Velocidad luz: estrellas que se estiran en rayos desde el centro y destellos que brillan al pasar
            float ang = atan(c.y, c.x);
            float w = clamp(uWarp, 0.0, 1.0);
            for (int j = 0; j < 3; j++) {
                float fj = float(j);
                float lanes = 150.0 + fj * 110.0;
                float id = floor(ang / 6.2831853 * lanes);
                float h1 = hash(vec2(id, fj * 7.0));
                float h2 = hash(vec2(id + 31.0, fj * 3.0));
                float speed = 0.5 + h2 * 1.4;
                float head = fract(uTime * speed * (0.6 + w * 1.6) + h1);
                float rr = r * 2.2;
                float len = 0.04 + w * (0.5 + h1 * 0.5);
                float streak = pow(smoothstep(head - len, head, rr), 3.0) * (1.0 - smoothstep(head, head + 0.02, rr));
                float lane = 1.0 - smoothstep(0.0, 0.32, abs(fract(ang / 6.2831853 * lanes) - 0.5));
                float on = step(0.55, h1) * smoothstep(0.05, 0.5, r);
                vec3 tint = mix(vec3(0.55, 0.72, 1.0), vec3(1.0, 0.9, 0.65), step(0.82, h2));
                col += tint * streak * lane * on * w * (0.9 + 0.5 * fj);
            }
            // Brillos: puntos que centellean y aumentan con la velocidad
            vec2 cell = (c + 0.5) * vec2(46.0 * uAspect, 46.0);
            vec2 gp = floor(cell);
            vec2 off = fract(cell) - 0.5 + (vec2(hash(gp + 3.1), hash(gp + 7.7)) - 0.5) * 0.5;
            float gh = hash(gp + floor(uTime * 6.0 + hash(gp) * 5.0));
            float gl = step(0.985, gh) * smoothstep(0.12, 0.6, r) * exp(-dot(off, off) * 90.0);
            col += vec3(0.8, 0.9, 1.0) * gl * (0.4 + 2.2 * w);
            // Resplandor central cuando se atraviesa la membrana
            float glow = exp(-r * r * 9.0) * uFlash;
            col += vec3(0.62, 0.75, 1.0) * glow * 1.3 + vec3(1.0, 0.93, 0.8) * exp(-r * r * 60.0) * uFlash * 1.2;
            col += vec3(0.4, 0.55, 1.0) * uFlash * 0.18 * smoothstep(0.2, 1.0, r);

            // Iris líquido: se cierra al entrar en la obsidiana y se abre ya dentro
            float n = fbm(c * 5.0 + uTime * 0.35);
            float edge = uReveal * 1.25 - r + (n - 0.5) * 0.22;
            float mask = smoothstep(-0.015, 0.015, edge);
            float meniscus = (1.0 - smoothstep(0.0, 0.035, abs(edge))) * step(0.001, uReveal) * step(uReveal, 0.999);
            col = col * mask + vec3(0.55, 0.62, 0.7) * meniscus * 0.35;

            gl_FragColor = vec4(col, 1.0);
        }`,
    depthTest: false,
    depthWrite: false
});
const postScene = new THREE.Scene();
postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat));

function resizeTargets() {
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    sceneTarget.setSize(size.x, size.y);
    postMat.uniforms.uAspect.value = size.x / size.y;
}
resizeTargets();

// ==========================================================================
// 5. INTERFAZ
// ==========================================================================
const $ = (id) => document.getElementById(id);
const portadaHeader = $('portada-header');
const portadaHint = $('portada-hint');
const portadaBits = [portadaHeader, portadaHint]; // título, firma y pista se muestran y ocultan juntos
const viewRoot = $('view-root');
const panelCosmos = $('panel-cosmos');
const panelPage = $('panel-page');
const panelStudy = $('panel-study');
const panelLinks = $('panel-links');
const pageBack = $('page-back');
const pageCrumb = $('page-crumb');
const app = $('app');
const labelsLayer = $('labels');
const clusterNav = $('cluster-nav');
const searchInput = $('search-input');
const searchResults = $('search-results');
const filtersButton = $('filters-button');
const filtersMenu = $('filters-menu');
const filtersCount = $('filters-count');
const actions = $('actions');
const topbar = document.querySelector('.topbar');
const panel = $('panel');
const panelScope = $('panel-scope');
const panelTitle = $('panel-title');
const panelDesc = $('panel-desc');
const panelTabs = $('panel-tabs');
const panelBody = $('panel-body');
const panelEvent = $('panel-event');
const panelResize = $('panel-resize');
const guide = $('guide');
const guideFrame = $('guide-frame');
const guideOpen = $('guide-open');
const labelsButton = $('labels-button');
const labelsMenu = $('labels-menu');
const labelsCount = $('labels-count');
const guideFull = $('guide-full');

const state = {
    scene: 'portada',
    view: 'cosmos',           // cosmos | indice | tabla | tarjetas
    transitioning: false,
    focusCluster: null,
    selected: null,
    page: false,              // página completa del tema abierta desde el cosmos
    filamentsOn: true,
    branchesOn: true,
    clusterNamesOn: false,        // nombres de los cúmulos: ocultos hasta activarlos en «Ajustes de vista»
    branchNamesOn: false,         // nombres de las ramas: idem
    spinOn: !prefersReducedMotion, // la vista general gira despacio
    hoverLabel: false,
    hoverNode: false,
    filters: { language: null, framework: null },
    labelGroups: new Set() // cúmulos cuyas etiquetas de disciplina se muestran todas
};

const esc = (s) => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const hueOf = (topic) => topic.cluster ? CLUSTER_BY_ID[topic.cluster].hue : '#fff1d6';
const clusterNameOf = (topic) => topic.cluster ? CLUSTER_BY_ID[topic.cluster].name : 'Núcleo del atlas';

// --- Etiquetas proyectadas ---
CLUSTERS.forEach(c => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'cluster-label';
    el.style.setProperty('--hue', c.hue);
    el.innerHTML = `<span class="dot"></span>${esc(c.name)}`;
    el.addEventListener('click', () => focusCluster(c.id));
    labelsLayer.appendChild(el);
    c.labelEl = el;
});

// Subramas: siempre con nombre, como los cúmulos; al pulsarla la cámara se acerca a sus temas
branchHubs.forEach(h => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'branch-label';
    el.style.setProperty('--hue', CLUSTER_BY_ID[h.cluster].hue);
    el.textContent = h.branch.name;
    el.addEventListener('click', () => focusBranch(h));
    labelsLayer.appendChild(el);
    h.labelEl = el;
});

topicNodes.forEach(n => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'topic-label' + (n.topic.cluster ? '' : ' is-core') + (n.moon ? ' is-moon' : '')
        + (n.topic.cluster && hasGuide(n.topic) ? ' has-guide' : '');
    el.style.setProperty('--hue', hueOf(n.topic));
    el.innerHTML = `<span class="dot"></span><span class="name">${esc(n.topic.name)}</span><span class="countdown"></span>`;
    el.title = n.topic.name; // los nombres muy largos se recortan en la etiqueta
    el.addEventListener('click', () => selectTopic(n.topic.id));
    el.addEventListener('pointerenter', () => { state.hoverLabel = true; });
    el.addEventListener('pointerleave', () => { state.hoverLabel = false; });
    labelsLayer.appendChild(el);
    n.labelEl = el;
    n.countdownEl = el.querySelector('.countdown');
});

// --- Agenda: temas con un evento en los próximos 30 días laten y muestran la cuenta atrás ---
let agendaDay = Agenda.today();

function refreshPulses() {
    topicNodes.forEach(n => {
        n.nextEvent = Agenda.upcomingFor(n.topic.id)[0] || null;
        nodeGeo.attributes.pulse.setX(n.index, n.nextEvent ? 1 : 0);
        n.labelEl.classList.toggle('has-event', !!n.nextEvent);
        n.countdownEl.textContent = n.nextEvent ? Agenda.relative(n.nextEvent.date) : '';
    });
    nodeGeo.attributes.pulse.needsUpdate = true;
    syncLabelStates(); // los temas con evento próximo son más grandes
}

Agenda.init({
    topics: ALL_TOPICS,
    groups: [{ label: 'Núcleo del atlas', topics: [TOPIC_BY_ID.gran_atractor] }].concat(CLUSTERS.map(c => ({
        label: c.name,
        topics: ALL_TOPICS.filter(t => t.cluster === c.id).sort((a, b) => a.name.localeCompare(b.name, 'es'))
    })).filter(g => g.topics.length)),
    hueOf: (id) => TOPIC_BY_ID[id] ? hueOf(TOPIC_BY_ID[id]) : '#ffffff',
    onTopic: (id) => { if (state.scene === 'cosmos' && !state.transitioning) selectTopic(id); }
});
Agenda.onChange(() => {
    refreshPulses();
    refreshListView();
    if (state.selected) renderPanelEvent(TOPIC_BY_ID[state.selected]);
});
refreshPulses();

// A medianoche cambian las cuentas atrás y los eventos pasados dejan de latir
setInterval(() => {
    if (Agenda.today() === agendaDay) return;
    agendaDay = Agenda.today();
    refreshPulses();
    Agenda.refresh();
}, 60000);

// --- Navegación por cúmulos ---
function renderClusterNav() {
    const items = [{ id: null, name: 'Vista general', count: ALL_TOPICS.length, hue: null }]
        .concat(CLUSTERS.map(c => ({ id: c.id, name: c.name, count: ALL_TOPICS.filter(t => t.cluster === c.id).length, hue: c.hue })));
    clusterNav.innerHTML = items.map(item => `
        <button type="button" class="cluster-item${item.id === state.focusCluster ? ' is-active' : ''}" data-cluster="${item.id || ''}">
            ${item.hue ? `<span class="dot" style="--hue:${item.hue}"></span>` : '<span class="dot dot-all"></span>'}
            <span class="cluster-name">${esc(item.name)}</span>
            <span class="cluster-count num">${item.count}</span>
        </button>`).join('');
}
clusterNav.addEventListener('click', (e) => {
    const item = e.target.closest('.cluster-item');
    if (item) focusCluster(item.dataset.cluster || null);
});

// --- Filtros por lenguaje y marco regulatorio ---
function topicMatches(topic) {
    const { language, framework } = state.filters;
    if (!language && !framework) return true;
    if (!topic.method) return false;
    return (!language || topic.method.languages.includes(language)) && (!framework || topic.method.frameworks.includes(framework));
}

function renderFilters() {
    const group = (key, title, values) => `
        <fieldset class="filter-group">
            <legend>${title}</legend>
            ${[null, ...values].map(v => `
                <button type="button" class="chip${state.filters[key] === v ? ' is-on' : ''}" data-key="${key}" data-value="${v || ''}" aria-pressed="${state.filters[key] === v}">
                    ${v ? esc(v) : 'Todos'}
                </button>`).join('')}
        </fieldset>`;
    const matching = ALL_TOPICS.filter(topicMatches).length;
    filtersMenu.innerHTML = group('language', 'Lenguaje', LANGUAGES) + group('framework', 'Marco regulatorio', FRAMEWORKS)
        + `<p class="filter-result"><span class="num">${matching}</span> de <span class="num">${ALL_TOPICS.length}</span> temas</p>`;
    const active = [state.filters.language, state.filters.framework].filter(Boolean).length;
    filtersCount.textContent = active ? String(active) : '';
    filtersCount.hidden = !active;
    topicNodes.forEach(n => {
        const on = topicMatches(n.topic);
        n.labelEl.classList.toggle('is-dim', !on);
        nodeGeo.attributes.alpha.setX(n.index, on ? 1 : 0.22);
    });
    nodeGeo.attributes.alpha.needsUpdate = true;
    refreshListView();
}
filtersMenu.addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    state.filters[chip.dataset.key] = chip.dataset.value || null;
    renderFilters();
});
filtersButton.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = filtersMenu.hidden;
    filtersMenu.hidden = !open;
    filtersButton.setAttribute('aria-expanded', String(open));
    if (open) labelsMenu.hidden = true;
});

// --- Ajustes de vista: filamentos, ramas, giro y nombres de temas siempre visibles por gran grupo ---
// Sin activar nada, un cúmulo muestra los nombres de sus temas al acercarse a él o al enfocarlo.
function renderLabelsMenu() {
    const all = state.labelGroups.size === CLUSTERS.length;
    const sceneChip = (key, label, on) =>
        `<button type="button" class="chip${on ? ' is-on' : ''}" data-toggle="${key}" aria-pressed="${on}">${label}</button>`;
    labelsMenu.innerHTML = `<fieldset class="filter-group">
        <legend>Escena</legend>
        ${sceneChip('filaments', 'Filamentos', state.filamentsOn)}
        ${sceneChip('branches', 'Ramas', state.branchesOn)}
        ${sceneChip('spin', 'Girar', state.spinOn)}
        ${sceneChip('clusterNames', 'Nombres de grupos', state.clusterNamesOn)}
        ${sceneChip('branchNames', 'Nombres de ramas', state.branchNamesOn)}
    </fieldset>
    <fieldset class="filter-group">
        <legend>Nombres de temas siempre visibles</legend>
        <button type="button" class="chip${all ? ' is-on' : ''}" data-group="*" aria-pressed="${all}">Todos los grupos</button>
        ${CLUSTERS.map(c => {
            const on = state.labelGroups.has(c.id);
            return `<button type="button" class="chip${on ? ' is-on' : ''}" data-group="${c.id}" aria-pressed="${on}">${esc(c.name)}</button>`;
        }).join('')}
    </fieldset>
    <p class="filter-result">Los nombres de los temas solo se ven en los grupos que actives aquí (y los de eventos próximos).</p>
    <p class="study-legend" aria-label="Anillo del estado de estudio">${STUDY_NAMES.map((name, i) =>
        `<span><span class="st-icon is-${i}" aria-hidden="true"></span>${name}</span>`).join('')}</p>`;
    labelsCount.textContent = String(state.labelGroups.size);
    labelsCount.hidden = !state.labelGroups.size;
}
labelsMenu.addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    if (chip.dataset.toggle === 'filaments') {
        state.filamentsOn = !state.filamentsOn;
        filaments.visible = state.filamentsOn;
        renderLabelsMenu();
        return;
    }
    if (chip.dataset.toggle === 'branches') {
        state.branchesOn = !state.branchesOn;
        branchGroup.visible = state.branchesOn;
        renderLabelsMenu();
        return;
    }
    if (chip.dataset.toggle === 'clusterNames' || chip.dataset.toggle === 'branchNames') {
        const key = chip.dataset.toggle + 'On';
        state[key] = !state[key];
        renderLabelsMenu();
        return;
    }
    if (chip.dataset.toggle === 'spin') {
        state.spinOn = !state.spinOn;
        renderLabelsMenu();
        return;
    }
    const id = chip.dataset.group;
    if (id === '*') {
        state.labelGroups = state.labelGroups.size === CLUSTERS.length ? new Set() : new Set(CLUSTERS.map(c => c.id));
    } else if (!state.labelGroups.delete(id)) {
        state.labelGroups.add(id);
    }
    renderLabelsMenu();
});
labelsButton.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = labelsMenu.hidden;
    labelsMenu.hidden = !open;
    labelsButton.setAttribute('aria-expanded', String(open));
    if (open) filtersMenu.hidden = true;
});

// --- Modos de vista (pestaña en el borde derecho): Cosmos en 3D; Índice, Tabla y Tarjetas en 2D; y Agenda ---
const VIEW_NAMES = { cosmos: 'Cosmos', indice: 'Índice', tabla: 'Tabla', tarjetas: 'Tarjetas' };
const viewDock = $('view-dock');
const viewDockLabel = $('view-dock-label');
const edgeHandle = $('edge-handle');
const edgeIcon = $('edge-icon');

// Lo que se recuerda entre visitas: la vista y el tema abiertos (la esfera queda para la primera vez y «Salir»)
const STORE = { vista: 'gedankenpalast.vista', tema: 'gedankenpalast.tema' };
function remember(key, value) {
    try {
        if (value == null) localStorage.removeItem(key);
        else localStorage.setItem(key, value);
    } catch { /* sin localStorage: no se recuerda */ }
}
function recall(key) {
    try { return localStorage.getItem(key); } catch { return null; }
}

function renderViewDock() {
    const agendaOpen = Agenda.isOpen();
    const inScene = state.scene === 'cosmos';
    viewDock.querySelectorAll('[data-view]').forEach(b =>
        b.setAttribute('aria-pressed', String(inScene && !agendaOpen && b.dataset.view === state.view)));
    const label = agendaOpen ? 'Agenda' : inScene ? VIEW_NAMES[state.view] : '';
    viewDockLabel.textContent = label;
    // La pestaña cerrada enseña el icono del modo en que estás
    const current = agendaOpen ? $('agenda-tab') : viewDock.querySelector(`[data-view="${inScene ? state.view : 'cosmos'}"]`);
    edgeIcon.innerHTML = current.querySelector('svg').outerHTML;
    edgeHandle.setAttribute('aria-label', label ? `Modos de vista: ${label}` : 'Modos de vista');
}

// Abrir y cerrar la pestaña: con el ratón al pasar por encima; con el dedo, tocándola
let edgeTimer = null;
let lastPointer = 'mouse';
function setEdge(open) {
    clearTimeout(edgeTimer);
    viewDock.classList.toggle('is-open', open);
    edgeHandle.setAttribute('aria-expanded', String(open));
}
const edgeIsOpen = () => viewDock.classList.contains('is-open');
viewDock.addEventListener('pointerdown', (e) => { lastPointer = e.pointerType; });
viewDock.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') setEdge(true); });
viewDock.addEventListener('pointerleave', (e) => {
    if (e.pointerType !== 'mouse') return;
    clearTimeout(edgeTimer);
    edgeTimer = setTimeout(() => setEdge(false), 280);
});
edgeHandle.addEventListener('click', (e) => {
    // Con el ratón ya está abierta al pasar por encima: el clic no la cierra. Con el dedo o el teclado, alterna.
    setEdge(e.detail > 0 && lastPointer === 'mouse' ? true : !edgeIsOpen());
});
viewDock.addEventListener('focusout', (e) => {
    if (e.relatedTarget && !viewDock.contains(e.relatedTarget)) setEdge(false);
});
document.addEventListener('pointerdown', (e) => {
    if (edgeIsOpen() && !viewDock.contains(e.target)) setEdge(false);
});
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && edgeIsOpen()) { setEdge(false); edgeHandle.focus(); }
});

// Índice, Tabla y Tarjetas tapan el cosmos, que deja de dibujarse (ver animate) pero sigue en memoria
function setView(view) {
    state.view = VIEW_NAMES[view] ? view : 'cosmos';
    const list = state.view !== 'cosmos';
    app.classList.toggle('is-list-view', list);
    viewRoot.hidden = !list;
    if (list) Vistas.render(state.view);
    if (state.scene === 'cosmos' && !state.transitioning) remember(STORE.vista, state.view);
    renderViewDock();
    renderPageMode();
}
const refreshListView = () => { if (state.view !== 'cosmos') Vistas.render(); };

viewDock.addEventListener('click', (e) => {
    // Con el dedo, la pestaña se recoge al elegir; con el ratón, al salir de ella
    if (e.target.closest('[data-view], #agenda-tab') && lastPointer !== 'mouse') setEdge(false);
    const button = e.target.closest('[data-view]');
    if (!button) return;
    if (Agenda.isOpen()) Agenda.close();
    const view = button.dataset.view;
    if (view === 'cosmos') state.page = false;
    else if (state.selected) closePanel();
    // Desde la portada, el Cosmos entra con su viaje; las listas abren directamente
    if (state.scene === 'portada') {
        if (state.transitioning) return;
        if (view === 'cosmos') enterCosmos();
        else enterCosmosDirect();
    }
    setView(view);
});
Agenda.onToggle(renderViewDock);
panelCosmos.addEventListener('click', () => { state.page = false; setView('cosmos'); selectTopic(state.selected); });

Vistas.init({
    topics: ALL_TOPICS,
    clusters: CLUSTERS,
    hueOf,
    groupName: clusterNameOf,
    matches: topicMatches,
    query: () => searchInput.value,
    resources: (id) => RESOURCES[id],
    links: (id) => NEIGHBOURS[id].size,
    nextEvent: (id) => {
        const next = Agenda.upcomingFor(id)[0];
        return next ? Agenda.relative(next.date) : '';
    },
    selected: () => state.selected,
    onTopic: (id) => selectTopic(id),
    study: (id) => Study.get(id),
    setStudy: (id, k) => Study.set(id, k),
    studyNames: STUDY_NAMES
});

$('exit-button').addEventListener('click', () => exitCosmos());
$('menu-button').addEventListener('click', (e) => {
    const open = !actions.classList.contains('is-open');
    actions.classList.toggle('is-open', open);
    e.currentTarget.setAttribute('aria-expanded', String(open));
});

// --- Buscador ---
const normalise = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const SEARCH_INDEX = ALL_TOPICS.map(t => ({
    topic: t,
    name: normalise(t.name),
    text: normalise([t.name, t.method ? t.method.name : '', t.desc, clusterNameOf(t)].join(' '))
}));
let searchActive = -1;

function runSearch() {
    const q = normalise(searchInput.value.trim());
    if (!q) {
        searchResults.hidden = true;
        return;
    }
    const words = q.split(/\s+/);
    const hits = SEARCH_INDEX
        .filter(e => words.every(w => e.text.includes(w)))
        .sort((a, b) => (b.name.startsWith(q) - a.name.startsWith(q)) || (b.name.includes(q) - a.name.includes(q)))
        .slice(0, 8);
    searchActive = hits.length ? 0 : -1;
    searchResults.innerHTML = hits.length
        ? hits.map((e, i) => `
            <li role="option" id="result-${i}" aria-selected="${i === 0}">
                <button type="button" data-id="${e.topic.id}" tabindex="-1">
                    <span class="dot" style="--hue:${hueOf(e.topic)}"></span>
                    <span class="result-name">${esc(e.topic.name)}</span>
                    <span class="result-scope">${esc(clusterNameOf(e.topic))}</span>
                </button>
            </li>`).join('')
        : `<li class="result-empty">Ningún tema contiene «${esc(searchInput.value.trim())}».</li>`;
    searchResults.hidden = false;
}

function moveSearch(step) {
    const options = [...searchResults.querySelectorAll('[role="option"]')];
    if (!options.length) return;
    searchActive = (searchActive + step + options.length) % options.length;
    options.forEach((o, i) => o.setAttribute('aria-selected', String(i === searchActive)));
    searchInput.setAttribute('aria-activedescendant', options[searchActive].id);
}

function chooseResult(id) {
    searchResults.hidden = true;
    searchInput.value = '';
    searchInput.blur();
    selectTopic(id);
    refreshListView();
}

searchInput.addEventListener('input', runSearch);
searchInput.addEventListener('input', refreshListView); // en Índice, Tabla y Tarjetas el buscador también filtra la lista
searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); moveSearch(1); }
    if (e.key === 'ArrowUp') { e.preventDefault(); moveSearch(-1); }
    if (e.key === 'Enter') {
        const option = searchResults.querySelectorAll('[role="option"] button')[searchActive];
        if (option) chooseResult(option.dataset.id);
    }
    if (e.key === 'Escape') { searchInput.value = ''; searchResults.hidden = true; searchInput.blur(); }
});
searchResults.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-id]');
    if (b) chooseResult(b.dataset.id);
});

document.addEventListener('click', (e) => {
    // composedPath() y no closest(): al pulsar una opción el menú se vuelve a dibujar y el botón pulsado ya no
    // está en la página, así que closest() no lo encontraba y el menú se cerraba solo tras cada clic
    const path = e.composedPath();
    if (!e.target.closest('.search')) searchResults.hidden = true;
    if (!path.includes(filtersMenu) && !path.includes(filtersButton)) {
        filtersMenu.hidden = true;
        filtersButton.setAttribute('aria-expanded', 'false');
    }
    if (!path.includes(labelsMenu) && !path.includes(labelsButton)) {
        labelsMenu.hidden = true;
        labelsButton.setAttribute('aria-expanded', 'false');
    }
});

window.addEventListener('keydown', (e) => {
    if (state.scene !== 'cosmos') return;
    // "/" abre el buscador salvo si se está escribiendo en otro campo (p. ej. un evento de la agenda)
    if (e.key === '/' && !e.target.closest('input, textarea, select')) {
        e.preventDefault();
        searchInput.focus();
    }
    // ← → recorren los temas del mismo cúmulo mientras hay uno abierto
    if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && state.selected && !e.target.closest('input, textarea, select, [role="separator"]')) {
        const current = TOPIC_BY_ID[state.selected];
        const siblings = ALL_TOPICS.filter(t => t.cluster === current.cluster);
        const i = siblings.indexOf(current);
        if (siblings.length > 1 && i >= 0) {
            e.preventDefault();
            selectTopic(siblings[(i + (e.key === 'ArrowRight' ? 1 : -1) + siblings.length) % siblings.length].id);
        }
    }
    if (e.key === 'Escape' && document.activeElement !== searchInput) {
        if (!filtersMenu.hidden) filtersMenu.hidden = true;
        else if (!labelsMenu.hidden) labelsMenu.hidden = true;
        else if (panel.classList.contains('is-full')) setGuideFull(false);
        else if (!guide.hidden) closeGuide();
        else if (state.selected && state.page && state.view === 'cosmos') { state.page = false; selectTopic(state.selected); }
        else if (state.selected) closePanel();
    }
});

// ==========================================================================
// 6. PANEL DEL TEMA
// ==========================================================================
function renderMath(tex, displayMode) {
    if (window.katex) return katex.renderToString(tex, { displayMode, throwOnError: false });
    return `<code>${esc(tex)}</code>`;
}

// Texto con matemáticas en línea entre $...$ (contenido propio de conocimientos.js, puede incluir <b>)
function renderRich(text) {
    return text.split(/\$([^$]+)\$/).map((part, i) => (i % 2 ? renderMath(part, false) : part)).join('');
}

// Texto de knowledgeData.js: líneas con $$...$$, viñetas "- " y \textbf{...}
function renderMethodMath(src) {
    const html = [];
    let list = [];
    const flushList = () => {
        if (list.length) html.push(`<ul class="kb-list">${list.map(li => `<li>${li}</li>`).join('')}</ul>`);
        list = [];
    };
    const inline = (text) => text.split(/\$([^$]+)\$/).map((part, i) => i % 2
        ? renderMath(part, false)
        : esc(part).replace(/\\textbf\{([^}]*)\}/g, '<b>$1</b>')).join('');

    src.trim().split('\n').map(l => l.trim()).filter(Boolean).forEach(line => {
        const parts = line.split(/\$\$([^$]+)\$\$/);
        if (parts.length > 1) {
            flushList();
            parts.forEach((part, i) => {
                if (i % 2) html.push(`<div class="kb-formula">${renderMath(part, true)}</div>`);
                else if (part.trim()) html.push(`<p class="kb-p">${inline(part.trim())}</p>`);
            });
        } else if (line.startsWith('- ')) {
            list.push(inline(line.slice(2)));
        } else {
            flushList();
            html.push(`<p class="kb-p">${inline(line)}</p>`);
        }
    });
    flushList();
    return html.join('');
}

const CODE_NAMES = { python: 'Python', r: 'R', vba: 'Excel/VBA' };

function renderBlock(block) {
    switch (block.type) {
        case 'p':
            return `<p class="kb-p">${renderRich(block.text)}</p>`;
        case 'callout':
            return `<p class="kb-callout">${renderRich(block.text)}</p>`;
        case 'list':
            return `${block.title ? `<h4 class="kb-h">${renderRich(block.title)}</h4>` : ''}
                <ul class="kb-list">${block.items.map(item => `<li>${renderRich(item)}</li>`).join('')}</ul>`;
        case 'formula':
            return `<div class="kb-formula">
                <p class="kb-formula-label">${renderRich(block.label)}</p>
                ${renderMath(block.tex, true)}
                ${block.note ? `<p class="kb-note">${renderRich(block.note)}</p>` : ''}
            </div>`;
        case 'steps':
            return `<ol class="kb-steps">${block.items.map(step => `<li>
                <h4 class="kb-h">${renderRich(step.title)}</h4>
                <p class="kb-p">${renderRich(step.text)}</p>
                ${step.tex ? renderMath(step.tex, true) : ''}
            </li>`).join('')}</ol>`;
        case 'table': {
            // Columnas de cifras a la derecha, cabecera incluida
            const isFigure = (s) => /^[−+-]?\d[\d.,]*\s*(%|um|€)?$/.test(s.trim());
            const numeric = block.head.map((_, i) => block.rows.every(row => isFigure(row[i])));
            const cls = (i) => numeric[i] ? ' class="num"' : '';
            return `<div class="kb-table-wrap"><table class="kb-table">
                ${block.caption ? `<caption>${renderRich(block.caption)}</caption>` : ''}
                <thead><tr>${block.head.map((h, i) => `<th${cls(i)}>${renderRich(h)}</th>`).join('')}</tr></thead>
                <tbody>${block.rows.map(row => `<tr>${row.map((cell, i) => `<td${cls(i)}>${renderRich(cell)}</td>`).join('')}</tr>`).join('')}</tbody>
            </table></div>`;
        }
        case 'sources':
            return `<ul class="kb-sources">${block.items.map(item => `<li>${renderRich(item)}</li>`).join('')}</ul>`;
        case 'calculator':
            return `<div class="kb-calc" data-calc="${block.id}"></div>`;
        case 'guide':
            return `<div class="kb-guide">
                <p class="kb-p">${renderRich(block.text)}</p>
            </div>`;
        case 'html':
            return block.html;
        case 'code': {
            const langs = Object.keys(block.code);
            return `<div class="kb-code">
                <div class="segmented" role="tablist">${langs.map((l, i) => `<button type="button" role="tab" class="segment${i ? '' : ' is-on'}" data-lang="${l}" aria-selected="${!i}">${CODE_NAMES[l] || l}</button>`).join('')}</div>
                ${langs.map((l, i) => `<pre class="code-block" data-lang="${l}"${i ? ' hidden' : ''}><code>${esc(block.code[l].trim())}</code></pre>`).join('')}
                ${langs.some(l => l.toLowerCase() === 'python') ? `<div class="kb-run"><button type="button" class="control run-py">Ejecutar el Python en el navegador</button><span class="lab-status" role="status"></span></div><pre class="run-out" hidden></pre><div class="run-figs"></div>` : ''}
            </div>`;
        }
        case 'related':
            return `<ul class="related-list">${block.ids.map(id => {
                const t = TOPIC_BY_ID[id];
                return `<li><button type="button" class="related-row" data-id="${id}">
                    <span class="dot" style="--hue:${hueOf(t)}"></span>
                    <span class="related-name">${esc(t.name)}</span>
                    <span class="related-scope">${esc(clusterNameOf(t))}</span>
                </button></li>`;
            }).join('')}</ul>`;
        default:
            return '';
    }
}

function sectionsFor(topic) {
    let sections;
    if (topic.knowledge && KNOWLEDGE[topic.knowledge]) {
        sections = KNOWLEDGE[topic.knowledge].sections.slice();
    } else if (topic.method) {
        const m = topic.method;
        sections = [
            { id: 'idea', title: 'Idea clave', blocks: [
                { type: 'p', text: esc(m.description) },
                { type: 'html', html: `<dl class="kb-meta">
                    <div><dt>Lenguajes</dt><dd>${m.languages.map(esc).join(', ')}</dd></div>
                    <div><dt>Marcos</dt><dd>${m.frameworks.map(esc).join(', ')}</dd></div>
                </dl>` }
            ] },
            { id: 'formulas', title: 'Fórmulas', blocks: [{ type: 'html', html: renderMethodMath(m.math) }] },
            { id: 'codigo', title: 'Código', blocks: [{ type: 'code', code: m.code }] }
        ];
        // Fuentes y destinos de knowledgeData.js que no son temas del atlas (datos, comités, supervisores)
        const external = (ids) => ids.filter(id => !TOPIC_BY_ID[id]).map(id => esc(id.replace(/_/g, ' ')));
        const inputs = external(m.upstream);
        const outputs = external(m.downstream);
        if (inputs.length) sections[0].blocks.push({ type: 'list', title: 'Se apoya en', items: inputs });
        if (outputs.length) sections[0].blocks.push({ type: 'list', title: 'Alimenta a', items: outputs });
    } else {
        sections = [{ id: 'idea', title: 'Idea clave', blocks: [{ type: 'p', text: esc(topic.desc) }] }];
    }
    const neighbours = [...NEIGHBOURS[topic.id]];
    if (neighbours.length) {
        sections.push({ id: 'relaciones', title: 'Relaciones', blocks: [{ type: 'related', ids: neighbours }] });
    }
    return sections;
}

function openPanel(topic) {
    const sections = sectionsFor(topic);
    panel.style.setProperty('--hue', hueOf(topic));
    panelScope.textContent = clusterNameOf(topic);
    panelTitle.textContent = topic.method && topic.method.name ? topic.method.name : topic.name;
    panelDesc.textContent = topic.knowledge || !topic.method ? topic.desc : '';
    panelDesc.hidden = !panelDesc.textContent || !topic.knowledge;
    renderPanelEvent(topic);
    panelTabs.innerHTML = sections.map((s, i) =>
        `<button type="button" role="tab" class="tab${i ? '' : ' is-on'}" data-section="${s.id}" aria-selected="${!i}">${s.title}</button>`).join('');
    panelBody.innerHTML = sections.map((s, i) =>
        `<section class="kb-section" data-section="${s.id}"${i ? ' hidden' : ''}>${s.blocks.map(renderBlock).join('')}</section>`).join('');
    panelBody.querySelectorAll('.kb-calc').forEach(mountCalculator);
    panelBody.scrollTop = 0;
    panel.hidden = false;
    app.classList.add('has-panel');
    // Los temas con guía de estudio la ofrecen con un botón; se abre dentro de este mismo panel
    const src = topic.knowledge && KNOWLEDGE[topic.knowledge] ? KNOWLEDGE[topic.knowledge].guide : null;
    panel.dataset.guide = src || '';
    guideOpen.hidden = !src;
    closeGuide();
    renderStudy(topic);
    renderLinks(topic);
    const branch = BRANCH_OF[topic.id];
    pageCrumb.innerHTML = [clusterNameOf(topic), branch && branch.name].filter(Boolean).map(esc).join(' › ')
        + ` › <span aria-current="page">${esc(topic.name)}</span>`;
    panel.scrollTop = 0;
    renderPageMode();
}

// --- Estado de estudio en el tema: tres botones, como en el prototipo ---
function renderStudy(topic) {
    const k = Study.get(topic.id);
    panelStudy.innerHTML = STUDY_NAMES.map((name, i) => `
        <button type="button" class="study-pill${i === k ? ' is-on' : ''}" data-study="${i}" aria-pressed="${i === k}">
            <span class="st-icon is-${i}" aria-hidden="true"></span>${name}
        </button>`).join('');
}
panelStudy.addEventListener('click', (e) => {
    const b = e.target.closest('[data-study]');
    if (b && state.selected) Study.set(state.selected, Number(b.dataset.study));
});
Study.onChange((id) => {
    refreshStudyNodes();
    refreshListView();
    if (state.selected) {
        renderStudy(TOPIC_BY_ID[state.selected]);
        renderLinks(TOPIC_BY_ID[state.selected]);
    }
});

// --- Conexiones del tema: mini-grafo radial (hasta 12 vecinos) y la lista completa ---
const shortName = (name, n) => (name.length > n ? `${name.slice(0, n - 1).trimEnd()}…` : name);
function renderLinks(topic) {
    const order = Object.fromEntries(CLUSTERS.map((c, i) => [c.id, i]));
    const rels = [...NEIGHBOURS[topic.id]].map(id => TOPIC_BY_ID[id])
        .sort((a, b) => ((order[a.cluster] ?? -1) - (order[b.cluster] ?? -1)) || a.name.localeCompare(b.name, 'es'));
    const count = rels.length === 1 ? '1 tema conectado' : `${rels.length} temas conectados`;
    if (!rels.length) {
        panelLinks.innerHTML = `<h3 class="links-title" id="links-title">Conexiones</h3>
            <p class="links-note">Este tema aún no tiene conexiones.</p>`;
        return;
    }
    const W = 360, H = 300, CX = 180, CY = 150, R = 104;
    const shown = rels.slice(0, 12);
    const nodes = shown.map((t, k) => {
        const a = -Math.PI / 2 + (k * 2 * Math.PI) / shown.length;
        const x = CX + R * Math.cos(a), y = CY + R * Math.sin(a);
        // El nombre, centrado sobre su punto (debajo en la mitad inferior), para que no se salga del recuadro
        const below = Math.sin(a) > 0.2;
        return { t, x, y, anchor: 'middle', lx: Math.min(W - 62, Math.max(62, x)), ly: below ? y + 22 : y - 13 };
    });
    const svg = `<svg class="mini-graph" viewBox="0 0 ${W} ${H}" role="group" aria-label="Mini-grafo de conexiones">
        ${nodes.map(n => `<line x1="${CX}" y1="${CY}" x2="${n.x.toFixed(1)}" y2="${n.y.toFixed(1)}" style="--hue:${hueOf(n.t)}"/>`).join('')}
        <circle class="mg-center" cx="${CX}" cy="${CY}" r="13" style="--hue:${hueOf(topic)}"/>
        <text class="mg-label mg-label-center" x="${CX}" y="${CY + 32}" text-anchor="middle">${esc(shortName(topic.name, 30))}</text>
        ${nodes.map(n => `<g class="mg-node" data-id="${n.t.id}" role="button" tabindex="0" aria-label="${esc(n.t.name)}" style="--hue:${hueOf(n.t)}">
            <circle class="mg-hit" cx="${n.x.toFixed(1)}" cy="${n.y.toFixed(1)}" r="16"/>
            <circle class="mg-dot" cx="${n.x.toFixed(1)}" cy="${n.y.toFixed(1)}" r="7"/>
            <text class="mg-label" x="${n.lx.toFixed(1)}" y="${n.ly.toFixed(1)}" text-anchor="${n.anchor}">${esc(shortName(n.t.name, 19))}</text>
        </g>`).join('')}
    </svg>`;
    const list = `<ul class="links-list">${rels.map(t => `
        <li><button type="button" class="related-row" data-id="${t.id}">
            <span class="dot" style="--hue:${hueOf(t)}"></span>
            <span class="related-name">${esc(t.name)}</span>
            <span class="st-icon is-${Study.get(t.id)}" role="img" aria-label="${STUDY_NAMES[Study.get(t.id)]}" title="${STUDY_NAMES[Study.get(t.id)]}"></span>
        </button></li>`).join('')}</ul>`;
    panelLinks.innerHTML = `<h3 class="links-title" id="links-title">Conexiones</h3>
        <p class="links-note">${count}${rels.length > shown.length ? ` · el grafo muestra ${shown.length}` : ''} · pulsa uno para ir a él</p>
        ${svg}${list}`;
}
panelLinks.addEventListener('click', (e) => {
    const target = e.target.closest('[data-id]');
    if (target) selectTopic(target.dataset.id);
});
panelLinks.addEventListener('keydown', (e) => {
    const node = e.target.closest('.mg-node');
    if (node && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        selectTopic(node.dataset.id);
    }
});

// --- Página completa del tema ---
// Desde Índice, Tabla y Tarjetas el tema se abre a toda página; en el cosmos, en el panel lateral, con un botón
// «Página completa». Cada página tiene su enlace (…/Fundacion/#id_del_tema).
const pageOn = () => !!state.selected && !panel.hidden && (state.view !== 'cosmos' || state.page);
function renderPageMode() {
    const on = pageOn();
    panel.classList.toggle('is-page', on);
    app.classList.toggle('has-page', on);
    panelPage.hidden = on || !state.selected;
    panelCosmos.hidden = !on;
    pageBack.textContent = `← Volver a ${state.view === 'cosmos' ? 'Cosmos' : VIEW_NAMES[state.view]}`;
    // La pestaña «Relaciones» sobra junto al mini-grafo: si estaba abierta, se vuelve a la primera
    const active = panelTabs.querySelector('.tab.is-on');
    if (on && active && active.dataset.section === 'relaciones') panelTabs.querySelector('.tab').click();
    updatePanelOccupied();
    syncHash();
}
function syncHash() {
    const want = pageOn() ? `#${state.selected}` : '';
    if ((location.hash || '') === want) return;
    try { history.replaceState(null, '', want || `${location.pathname}${location.search}`); } catch { /* sin historial */ }
}
const topicFromHash = () => {
    const id = decodeURIComponent(location.hash.slice(1));
    return TOPIC_BY_ID[id] ? id : null;
};
// Un enlace a …/#tema abre esa página (también si se cambia a mano la dirección)
window.addEventListener('hashchange', () => {
    const id = topicFromHash();
    if (!id || id === state.selected || state.transitioning) return;
    if (state.scene === 'portada') { enterCosmosDirect(); setView('indice'); }
    if (state.view === 'cosmos') state.page = true;
    selectTopic(id);
});
// Volver: a la lista de la que se vino o, en el cosmos, al panel lateral (y la cámara encuadra el tema junto a él)
pageBack.addEventListener('click', () => {
    if (state.view === 'cosmos') { state.page = false; selectTopic(state.selected); }
    else closePanel();
});
panelPage.addEventListener('click', () => { state.page = true; renderPageMode(); });

// Próximo evento del tema en la agenda, sobre las pestañas del panel
function renderPanelEvent(topic) {
    const next = topic ? Agenda.upcomingFor(topic.id)[0] : null;
    panelEvent.hidden = !next;
    if (!next) return;
    const d = new Date(`${next.date}T00:00`);
    const date = d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
    const when = Agenda.relative(next.date);
    panelEvent.textContent = `${next.title} · ${when === date ? date : `${when}, ${date}`}${next.start ? `, ${next.start}` : ''}`;
}

// --- Borde del panel: arrastrar para cambiar el ancho ---
// Más allá de 7/8 de la pantalla hacia la izquierda el panel ocupa todo; más allá de 7/8 hacia la derecha se cierra
const PANEL_MIN = 340;
const PANEL_EDGE = 7 / 8;
const panelMax = () => window.innerWidth * PANEL_EDGE;
const wantsClose = (w) => w < window.innerWidth * (1 - PANEL_EDGE);
const wantsFull = (w) => w > panelMax();
const clampPanel = (w) => Math.round(Math.min(panelMax(), Math.max(PANEL_MIN, w)));
let panelWidth = null;
try {
    const saved = Number(localStorage.getItem('gedankenpalast.panelWidth'));
    if (saved) panelWidth = saved;
} catch { /* sin localStorage: ancho por defecto */ }

function applyPanelWidth(w) {
    if (w) panel.style.setProperty('--panel-width', `${w}px`);
    else panel.style.removeProperty('--panel-width');
}
if (panelWidth) applyPanelWidth(clampPanel(panelWidth));

function storePanelWidth(w) {
    panelWidth = w;
    applyPanelWidth(w);
    try { localStorage.setItem('gedankenpalast.panelWidth', String(w)); } catch { /* opcional */ }
}

// La agenda se centra en el espacio que el panel deja libre (ver .agenda en style.css)
function updatePanelOccupied() {
    const occupied = panel.hidden || panel.classList.contains('is-page') || window.innerWidth <= 760
        ? 0 : panel.getBoundingClientRect().width + 14;
    document.documentElement.style.setProperty('--panel-occupied', `${occupied}px`);
}
new ResizeObserver(updatePanelOccupied).observe(panel);

let resizing = null;
panelResize.addEventListener('pointerdown', (e) => {
    resizing = { closing: false, full: false };
    panelResize.setPointerCapture(e.pointerId);
    panel.classList.add('is-resizing');
    e.preventDefault();
});
panelResize.addEventListener('pointermove', (e) => {
    if (!resizing) return;
    const w = window.innerWidth - e.clientX - 14;
    resizing.closing = wantsClose(w);
    resizing.full = wantsFull(w);
    resizing.width = w;
    panel.classList.toggle('is-closing', resizing.closing);
    panel.classList.toggle('is-full', resizing.full); // vista previa de la pantalla completa
    // Mientras se arrastra el panel sigue al cursor sin salir de [mínimo visible, 7/8]
    applyPanelWidth(Math.round(Math.min(panelMax(), Math.max(PANEL_MIN * 0.5, w))));
});
function endResize() {
    if (!resizing) return;
    const { closing, full, width } = resizing;
    resizing = null;
    panel.classList.remove('is-resizing', 'is-closing');
    if (closing) {
        panel.classList.remove('is-full');
        applyPanelWidth(panelWidth ? clampPanel(panelWidth) : PANEL_MIN);
        closePanel();
    } else if (full) {
        // Se queda a pantalla completa; el ancho anterior se conserva para restaurarlo
        applyPanelWidth(panelWidth ? clampPanel(panelWidth) : PANEL_MIN);
    } else if (width) {
        panel.classList.remove('is-full');
        storePanelWidth(clampPanel(width));
    }
}
panelResize.addEventListener('pointerup', endResize);
panelResize.addEventListener('pointercancel', endResize);
panelResize.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    panel.classList.remove('is-full');
    const current = panel.getBoundingClientRect().width;
    storePanelWidth(clampPanel(current + (e.key === 'ArrowLeft' ? 24 : -24)));
});

// La guía ocupa el cuerpo del panel; una guía necesita sitio, así que el panel se ensancha si es estrecho
function openGuide(src) {
    if (guideFrame.getAttribute('src') !== src) guideFrame.setAttribute('src', src);
    guide.hidden = false;
    panel.classList.add('is-guide');
    if (window.innerWidth > 760 && !panel.classList.contains('is-full')) {
        const wanted = Math.round(window.innerWidth * 0.6);
        if (panel.getBoundingClientRect().width < wanted) applyPanelWidth(wanted);
    }
}

// El cambio de tamaño se anima (FLIP con la API de animaciones): se mide el panel antes y después y se interpola
// left/width. Durante la animación el iframe conserva el ancho mayor para que la guía no se recomponga en cada
// fotograma (eso era lo que hacía el cambio brusco y entrecortado); se recompone una sola vez al terminar.
let guideFullAnim = null;
function setGuideFull(on) {
    const before = panel.getBoundingClientRect();
    const radiusBefore = getComputedStyle(panel).borderRadius;
    if (guideFullAnim) guideFullAnim.cancel();
    panel.classList.toggle('is-full', on);
    guideFull.textContent = on ? 'Volver al atlas' : 'Pantalla completa';
    guideFull.setAttribute('aria-pressed', String(on));
    if (!on) applyPanelWidth(panelWidth ? clampPanel(panelWidth) : '');
    const after = panel.getBoundingClientRect();
    const same = ['left', 'top', 'width', 'height'].every(k => Math.abs(before[k] - after[k]) < 2);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !panel.animate || same) return;
    // El iframe conserva el tamaño mayor durante el desplazamiento (sin recomponer la guía en cada fotograma);
    // se recompone una sola vez al terminar y el panel recorta lo que sobra mientras se mueve.
    guideFrame.style.width = Math.ceil(Math.max(before.width, after.width)) + 'px';
    guideFrame.style.height = Math.ceil(Math.max(before.height, after.height)) + 'px';
    guideFrame.style.flex = 'none';
    panel.style.overflow = 'hidden';
    panel.style.willChange = 'left, top, width, height';
    const release = () => {
        guideFullAnim = null;
        guideFrame.style.width = guideFrame.style.height = guideFrame.style.flex = '';
        panel.style.overflow = panel.style.willChange = '';
    };
    const px = (r) => ({ left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    guideFullAnim = panel.animate(
        [{ ...px(before), borderRadius: radiusBefore }, { ...px(after), borderRadius: getComputedStyle(panel).borderRadius }],
        { duration: 420, easing: 'cubic-bezier(0.22, 0.8, 0.24, 1)' });
    guideFullAnim.onfinish = release;
    guideFullAnim.oncancel = release;
    setTimeout(() => { if (guideFullAnim && guideFullAnim.playState === 'finished') release(); }, 520); // red de seguridad
}
guideFull.addEventListener('click', () => setGuideFull(!panel.classList.contains('is-full')));

function closeGuide() {
    guide.hidden = true;
    panel.classList.remove('is-guide');
    guideFull.textContent = 'Pantalla completa';
    guideFull.setAttribute('aria-pressed', String(panel.classList.contains('is-full')));
    if (panel.classList.contains('is-full')) guideFull.textContent = 'Volver al atlas';
    // Si la guía ensanchó el panel, vuelve al ancho que el usuario tenía
    applyPanelWidth(panelWidth ? clampPanel(panelWidth) : '');
}

function closePanel() {
    closeGuide();
    panel.classList.remove('is-full', 'is-closing', 'is-page');
    panel.hidden = true;
    app.classList.remove('has-panel', 'has-page');
    state.page = false;
    state.selected = null;
    relationLines.visible = false;
    syncLabelStates();
    remember(STORE.tema, null);
    refreshListView();
    updatePanelOccupied();
    syncHash();
}

panelTabs.addEventListener('click', (e) => {
    const tab = e.target.closest('.tab');
    if (!tab) return;
    panelTabs.querySelectorAll('.tab').forEach(t => {
        t.classList.toggle('is-on', t === tab);
        t.setAttribute('aria-selected', String(t === tab));
    });
    panelBody.querySelectorAll('.kb-section').forEach(s => { s.hidden = s.dataset.section !== tab.dataset.section; });
    panelBody.scrollTop = 0;
});

panelBody.addEventListener('click', (e) => {
    const segment = e.target.closest('.segment');
    if (segment) {
        const wrap = segment.closest('.kb-code');
        wrap.querySelectorAll('.segment').forEach(s => {
            s.classList.toggle('is-on', s === segment);
            s.setAttribute('aria-selected', String(s === segment));
        });
        wrap.querySelectorAll('.code-block').forEach(b => { b.hidden = b.dataset.lang !== segment.dataset.lang; });
    }
    const row = e.target.closest('.related-row');
    if (row) selectTopic(row.dataset.id);
});

guideOpen.addEventListener('click', () => { if (panel.dataset.guide) openGuide(panel.dataset.guide); });

$('panel-close').addEventListener('click', closePanel);
$('guide-close').addEventListener('click', closeGuide);

function mountCalculator(el) {
    const calc = CALCULATORS[el.dataset.calc];
    if (!calc) return;
    const values = {};
    calc.inputs.forEach(input => { values[input.id] = input.value; });

    el.innerHTML = `
        <h4 class="kb-h">${renderRich(calc.title)}</h4>
        <div class="kb-calc-inputs">${calc.inputs.map(input => `
            <label class="kb-field">
                <span>${renderRich(input.label)}</span>
                <input type="number" inputmode="decimal" step="${input.step}" value="${input.value}" data-id="${input.id}">
            </label>`).join('')}
        </div>
        <div class="kb-calc-outputs"></div>
        <div class="kb-chart"></div>`;

    const outputsEl = el.querySelector('.kb-calc-outputs');
    const chartEl = el.querySelector('.kb-chart');
    const update = () => {
        const result = calc.compute(values);
        outputsEl.innerHTML = result.outputs.map(o => `
            <div class="kb-out">
                <span class="kb-out-label">${renderRich(o.label)}</span>
                <span class="kb-out-value num">${o.value}</span>
                ${o.note ? `<span class="kb-note">${renderRich(o.note)}</span>` : ''}
            </div>`).join('');
        chartEl.innerHTML = result.chart ? renderBarChart(result.chart) : '';
    };
    el.querySelectorAll('input').forEach(input => {
        input.addEventListener('input', () => {
            const v = parseFloat(input.value);
            if (Number.isFinite(v)) {
                values[input.dataset.id] = v;
                update();
            }
        });
    });
    update();
}

// Barras agrupadas por edad, escala con pasos redondos por encima del máximo
function renderBarChart(chart) {
    const W = 640, H = 220, padL = 34, padR = 8, padT = 10, padB = 24;
    const n = chart.series[0].values.length;
    const rawMax = Math.max(1e-9, ...chart.series.flatMap(s => s.values.filter(Number.isFinite)));
    const step = Math.pow(10, Math.floor(Math.log10(rawMax / 4)));
    const tick = [1, 2, 2.5, 5, 10].map(m => m * step).find(s => rawMax / s <= 4) || step * 10;
    const max = Math.ceil(rawMax / tick) * tick;
    const slot = (W - padL - padR) / n;
    const barW = (slot * 0.85) / chart.series.length;
    const y = v => padT + (H - padT - padB) * (1 - Math.max(0, v) / max);

    let bars = '';
    chart.series.forEach((s, k) => {
        s.values.forEach((v, i) => {
            if (!Number.isFinite(v)) return;
            const x = padL + i * slot + k * barW;
            bars += `<rect x="${x.toFixed(1)}" y="${y(v).toFixed(1)}" width="${Math.max(barW - 0.4, 0.6).toFixed(1)}" height="${(H - padB - y(v)).toFixed(1)}" style="fill:${s.color}"/>`;
        });
    });
    let axes = '';
    for (let v = 0; v <= max + 1e-9; v += tick) {
        const yy = y(v);
        axes += `<line x1="${padL}" x2="${W - padR}" y1="${yy}" y2="${yy}" class="kb-grid"/>
            <text x="${padL - 6}" y="${yy + 3}" text-anchor="end" class="kb-axis">${v.toLocaleString('es-ES', { maximumFractionDigits: 1 })}</text>`;
    }
    for (let i = 0; i < n; i++) {
        const age = chart.startAge + i;
        if (age % 10 === 0) axes += `<text x="${(padL + (i + 0.5) * slot).toFixed(1)}" y="${H - 6}" text-anchor="middle" class="kb-axis">${age}</text>`;
    }
    const xr = padL + chart.retireIndex * slot;
    axes += `<line x1="${xr}" x2="${xr}" y1="${padT}" y2="${H - padB}" class="kb-retire"/>`;
    const legend = chart.series.map(s => `<span><i style="background:${s.color}"></i>${s.name}</span>`).join('');
    return `<figure class="kb-figure">
        <figcaption>${chart.caption}<span class="kb-legend">${legend}</span></figcaption>
        <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${chart.caption}">${axes}${bars}</svg>
        <p class="kb-note">La línea discontinua marca la jubilación.</p>
    </figure>`;
}

// ==========================================================================
// 7. NAVEGACIÓN DE CÁMARA
// ==========================================================================
function flyTo(position, target, duration = 1.4) {
    gsap.killTweensOf(camera.position);
    gsap.killTweensOf(controls.target);
    gsap.to(camera.position, { duration, x: position.x, y: position.y, z: position.z, ease: 'power3.inOut' });
    gsap.to(controls.target, { duration, x: target.x, y: target.y, z: target.z, ease: 'power3.inOut' });
}

function focusCluster(id) {
    state.focusCluster = id;
    renderClusterNav();
    syncLabelStates();
    if (!id) {
        flyTo(overviewPosition(), GA_POS, 1.6);
        return;
    }
    // De frente al abanico de ramas, a la distancia justa para que quepa el árbol entero
    const c = CLUSTER_BY_ID[id];
    const tree = trees[id];
    const pos = tree.mid.clone().addScaledVector(tree.normal, c.radius * 6 * viewScale()).addScaledVector(UP, c.radius * 0.4);
    flyTo(pos, tree.mid, 1.6);
}

function focusBranch(h) {
    state.focusCluster = h.cluster;
    renderClusterNav();
    syncLabelStates();
    const R = CLUSTER_BY_ID[h.cluster].radius;
    const target = h.pos.clone().addScaledVector(h.dir, R * 0.6);
    const pos = target.clone().addScaledVector(trees[h.cluster].normal, R * 2.7 * viewScale()).addScaledVector(UP, R * 0.25);
    flyTo(pos, target, 1.4);
}

function selectTopic(id) {
    const topic = TOPIC_BY_ID[id];
    if (!topic) return;
    if (topic.book) { Cultura.abrir(topic.book); return; } // un libro se abre en el lector, no en el panel
    state.selected = id;
    state.focusCluster = topic.cluster;
    renderClusterNav();
    openPanel(topic);
    syncLabelStates();
    const node = NODE_BY_ID[id];
    // De frente a su rama (y un poco desde fuera), para ver el tema con su subrama y sus vecinos
    const tree = topic.cluster && trees[topic.cluster];
    const out = tree ? tree.normal.clone().addScaledVector(tree.out, 0.3).normalize() : new THREE.Vector3(0.45, 0.35, 0.82).normalize();
    const pos = node.pos.clone().addScaledVector(out, 230 * portadaScale()).add(new THREE.Vector3(0, 40, 0));
    const target = node.pos.clone();

    // En escritorio el panel ocupa la derecha: el tema queda en el centro del espacio libre
    if (window.innerWidth > 760 && !panel.classList.contains('is-page')) {
        const panelShare = Math.min(0.7, (panel.getBoundingClientRect().width + 14) / window.innerWidth);
        const distance = pos.distanceTo(target);
        const visibleWidth = 2 * distance * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * camera.aspect;
        const right = new THREE.Vector3().crossVectors(target.clone().sub(pos), camera.up).normalize();
        const shift = right.multiplyScalar(visibleWidth * panelShare / 2);
        pos.add(shift);
        target.add(shift);
    }
    flyTo(pos, target, 1.3);
    remember(STORE.tema, id);
    refreshListView();
}

function syncLabelStates() {
    topicNodes.forEach(n => {
        const selected = state.selected === n.topic.id;
        const related = state.selected && NEIGHBOURS[state.selected].has(n.topic.id);
        n.labelEl.classList.toggle('is-selected', selected);
        n.labelEl.classList.toggle('is-related', !!related);
        nodeGeo.attributes.size.setX(n.index, selected ? NODE_SIZE.selected : baseNodeSize(n));
    });
    nodeGeo.attributes.size.needsUpdate = true;
}

// ==========================================================================
// 8. ENTRAR Y SALIR DE LA OBSIDIANA
// ==========================================================================
function showCosmos() {
    portada.visible = false;
    cosmos.visible = true;
    scene.background = COLOR_SPACE.clone();
    state.scene = 'cosmos';
    document.body.classList.replace('scene-portada', 'scene-cosmos');
    // La interfaz aparece cuando la membrana termina de abrirse (finishTransition)
    if (state.transitioning) app.classList.add('is-arriving');
    app.hidden = false;
    controls.enablePan = true;
    controls.target.copy(GA_POS);
}

function showPortada() {
    closePanel();
    cosmos.visible = false;
    portada.visible = true;
    scene.background = COLOR_STUDIO;
    state.scene = 'portada';
    state.focusCluster = null;
    document.body.classList.replace('scene-cosmos', 'scene-portada');
    app.hidden = true;
    controls.enablePan = false;
    controls.autoRotate = false;
    controls.target.set(0, 0, 0);
}

// Durante una transición la cámara cruza los límites de distancia de ambas escenas
function beginTransition() {
    state.transitioning = true;
    controls.enabled = false;
    controls.autoRotate = false;
    controls.minDistance = 0.1;
    controls.maxDistance = 1e5;
}

function refreshFov() {
    camera.updateProjectionMatrix();
    updatePointScale();
}

function enterCosmos() {
    if (state.transitioning || state.scene !== 'portada') return;
    beginTransition();
    portadaBits.forEach(el => el.classList.add('is-hidden'));

    if (prefersReducedMotion) {
        gsap.timeline({ onComplete: finishTransition })
            .to(post, { reveal: 0, duration: 0.4 })
            .call(() => { showCosmos(); camera.position.copy(overviewPosition()); })
            .to(post, { reveal: 1, duration: 0.4 });
        return;
    }

    const toward = camera.position.clone().normalize();
    const surface = toward.multiplyScalar(SPHERE_RADIUS * 1.04);
    const { x, y, z } = overviewPosition();
    const overview = { x, y, z };
    gsap.timeline({ onComplete: finishTransition })
        .to(camera.position, { duration: 1.5, x: surface.x, y: surface.y, z: surface.z, ease: 'power3.in', onUpdate: () => camera.lookAt(0, 0, 0) }, 0)
        .to(post, { warp: 1, duration: 1.5, ease: 'power2.in' }, 0)
        .to(post, { reveal: 0, duration: 0.6, ease: 'power2.in' }, 0.95)
        .call(showCosmos, null, 1.55)
        .fromTo(camera.position, { x: 6, y: 4, z: 26 }, { ...overview, duration: 3, ease: 'power2.out', immediateRender: false, onUpdate: () => camera.lookAt(GA_POS) }, 1.6)
        .to(post, { reveal: 1, duration: 1.3, ease: 'power2.out' }, 1.65)
        .to(post, { warp: 0, duration: 2.4, ease: 'power2.out' }, 1.65)
        // Destello al cruzar y campo de visión que se abre como en un salto a velocidad luz
        .to(post, { flash: 1, duration: 0.45, ease: 'power2.in' }, 1.1)
        .to(post, { flash: 0, duration: 1.6, ease: 'power2.out' }, 1.6)
        .to(camera, { fov: 105, duration: 1.5, ease: 'power3.in', onUpdate: refreshFov }, 0)
        .to(camera, { fov: 50, duration: 2.6, ease: 'power3.out', onUpdate: refreshFov }, 1.6);
}

// Entrar sin el viaje por la membrana: al volver a la web o al pulsar Índice, Tabla o Tarjetas en la portada
function enterCosmosDirect() {
    if (state.transitioning || state.scene !== 'portada') return;
    portadaBits.forEach(el => el.classList.add('is-hidden'));
    showCosmos();
    camera.position.copy(overviewPosition());
    camera.lookAt(GA_POS);
    finishTransition();
}

function exitCosmos() {
    if (state.transitioning || state.scene !== 'cosmos') return;
    setView('cosmos');
    beginTransition();
    actions.classList.remove('is-open');
    app.classList.add('is-arriving');
    portadaBits.forEach(el => { el.hidden = false; }); // siguen con .is-hidden hasta que la membrana se abre en la portada

    gsap.killTweensOf(camera.position);
    gsap.killTweensOf(controls.target);
    gsap.timeline({ onComplete: () => { portadaBits.forEach(el => el.classList.remove('is-hidden')); finishTransition(); } })
        .to(camera.position, { duration: 1.2, x: 4, y: 3, z: 20, ease: 'power3.in', onUpdate: () => camera.lookAt(GA_POS) }, 0)
        .to(post, { warp: 1, duration: 1.2, ease: 'power2.in' }, 0)
        .to(post, { reveal: 0, duration: 0.5, ease: 'power2.in' }, 0.7)
        .call(showPortada, null, 1.25)
        .fromTo(camera.position, { x: 0, y: 30, z: SPHERE_RADIUS * 1.15 }, { x: CAM_PORTADA.x * portadaScale(), y: CAM_PORTADA.y * portadaScale(), z: CAM_PORTADA.z * portadaScale(), duration: 2, ease: 'power2.out', immediateRender: false, onUpdate: () => camera.lookAt(0, 0, 0) }, 1.3)
        .to(post, { reveal: 1, duration: 1, ease: 'power2.out' }, 1.35)
        .to(post, { warp: 0, duration: 1.6, ease: 'power2.out' }, 1.35)
        .to(post, { flash: 1, duration: 0.4, ease: 'power2.in' }, 0.9)
        .to(post, { flash: 0, duration: 1.2, ease: 'power2.out' }, 1.3)
        .to(camera, { fov: 100, duration: 1.2, ease: 'power3.in', onUpdate: refreshFov }, 0)
        .to(camera, { fov: 50, duration: 2, ease: 'power3.out', onUpdate: refreshFov }, 1.3);
}

function finishTransition() {
    camera.fov = 50;
    refreshFov();
    [controls.minDistance, controls.maxDistance] = DISTANCE_LIMITS[state.scene];
    app.classList.remove('is-arriving');
    portadaBits.forEach(el => { el.hidden = state.scene === 'cosmos'; });
    remember(STORE.vista, state.scene === 'cosmos' ? state.view : 'portada');
    renderViewDock();
    state.transitioning = false;
    controls.enabled = true;
    controls.update();
}

// ==========================================================================
// 9. PUNTERO Y TACTO
// ==========================================================================
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();

function hitAt(clientX, clientY, objects) {
    ndc.set((clientX / window.innerWidth) * 2 - 1, -(clientY / window.innerHeight) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    return raycaster.intersectObjects(objects, false)[0] || null;
}

// Un solo clic (o toque) sobre la bola entra; arrastrar la hace girar sin entrar
let tapStart = null;
renderer.domElement.addEventListener('pointerdown', (e) => {
    tapStart = { x: e.clientX, y: e.clientY, time: performance.now() };
});
renderer.domElement.addEventListener('pointerup', (e) => {
    if (!tapStart || state.transitioning) return;
    const moved = Math.hypot(e.clientX - tapStart.x, e.clientY - tapStart.y);
    const quick = performance.now() - tapStart.time < 350;
    tapStart = null;
    if (moved > 8 || !quick) return;

    if (state.scene === 'portada') {
        if (hitAt(e.clientX, e.clientY, [obsidian])) enterCosmos();
        return;
    }

    const hit = hitAt(e.clientX, e.clientY, topicNodes.map(n => n.hit));
    if (hit) selectTopic(hit.object.userData.topicId);
    else if (state.selected) closePanel();
});

window.addEventListener('pointermove', (e) => {
    pointer.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    if (state.transitioning || e.target !== renderer.domElement) return;
    state.hoverLabel = false; // el puntero está sobre el lienzo, no sobre una etiqueta
    if (state.scene === 'portada') {
        document.body.style.cursor = hitAt(e.clientX, e.clientY, [obsidian]) ? 'pointer' : '';
        return;
    }
    state.hoverNode = !!hitAt(e.clientX, e.clientY, topicNodes.map(n => n.hit));
    document.body.style.cursor = state.hoverNode ? 'pointer' : '';
});

// En la portada, acercarse con la rueda o el pellizco hasta casi tocar la superficie también entra
controls.addEventListener('change', () => {
    if (state.scene === 'portada' && !state.transitioning && camera.position.length() < DISTANCE_LIMITS.portada[0] + 30) enterCosmos();
});

// ==========================================================================
// 10. BUCLE
// ==========================================================================
const clock = new THREE.Clock();
const projected = new THREE.Vector3();

let labelRightEdge = Infinity; // borde izquierdo del panel abierto: las etiquetas no se asoman bajo él
let labelTopEdge = 0;          // bajo la barra superior
const LABEL_MARGIN = 16;
// Un cúmulo muestra los nombres de sus temas cuando la cámara está a menos de este número de radios del centro
// de su árbol (al enfocarlo queda a unos 6); los temas con guía, ya desde GUIDE_NEAR veces más lejos
const LABEL_NEAR = 6.6;
const GUIDE_NEAR = 1.45;

// side < 0: el nombre del tema va a la izquierda de su punto (en las ramas que se abren hacia la izquierda)
function placeLabel(el, worldPos, visible, side = 1) {
    projected.copy(worldPos).project(camera);
    const x = Math.round((projected.x * 0.5 + 0.5) * window.innerWidth);
    const y = Math.round((-projected.y * 0.5 + 0.5) * window.innerHeight);
    // Geometría según el anclaje de cada tipo (ver translate en style.css)
    const w = el.offsetWidth, h = el.offsetHeight;
    const centred = el.classList.contains('cluster-label') || el.classList.contains('branch-label');
    const isCore = el.classList.contains('is-core');
    const toLeft = !centred && !isCore && side < 0;
    if (!centred) el.classList.toggle('is-left', toLeft);
    const left = centred || isCore ? x - w / 2 : toLeft ? x - 10 - w : x + 10;
    const top = centred ? y - h / 2 : isCore ? y + 14 : y - h / 2;
    const rect = { left: left - 4, right: left + w + 4, top: top - 2, bottom: top + h + 2 };
    const onScreen = visible && projected.z < 1
        && left >= LABEL_MARGIN && left + w <= Math.min(labelRightEdge, window.innerWidth - LABEL_MARGIN)
        && y >= labelTopEdge && y <= window.innerHeight - LABEL_MARGIN
        && !placedLabels.some(r => r.left < rect.right && rect.left < r.right && r.top < rect.bottom && rect.top < r.bottom);
    el.classList.toggle('is-off', !onScreen);
    if (!onScreen) return false;
    placedLabels.push(rect);
    el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    return true;
}

// Una etiqueta que choca con otra ya colocada no se dibuja: seleccionado, núcleo, cúmulos, el resto
const placedLabels = [];
// Seleccionado, después el núcleo y los temas con evento próximo, luego cúmulos y el resto
const labelPriority = (n) => state.selected === n.topic.id ? 0 : (!n.topic.cluster || n.nextEvent) ? 1 : 2;

function updateCosmos(dt) {
    const paused = state.hoverLabel || state.hoverNode;
    const p = new THREE.Vector3();

    if (filaments.visible) {
        const arr = pulseGeo.attributes.position.array;
        pulseState.forEach((s, i) => {
            s.t += s.speed * dt;
            if (s.t > 1) s.t -= 1;
            s.f.curve.getPoint(s.t, p);
            arr[i * 3] = p.x; arr[i * 3 + 1] = p.y; arr[i * 3 + 2] = p.z;
        });
        pulseGeo.attributes.position.needsUpdate = true;
    }

    // Luces que salen de cada cúmulo y recorren sus ramas hasta los temas
    if (branchGroup.visible) {
        const arr = branchPulseGeo.attributes.position.array;
        branchPulseState.forEach((s, i) => {
            s.t += s.speed * dt;
            if (s.t > 1) s.t -= 1;
            s.path.getPoint(s.t, p);
            arr[i * 3] = p.x; arr[i * 3 + 1] = p.y; arr[i * 3 + 2] = p.z;
        });
        branchPulseGeo.attributes.position.needsUpdate = true;
    }

    if (state.selected) {
        const from = NODE_BY_ID[state.selected].pos;
        const arr = relationGeo.attributes.position.array;
        let k = 0;
        NEIGHBOURS[state.selected].forEach(id => {
            const to = NODE_BY_ID[id].pos;
            arr.set([from.x, from.y, from.z, to.x, to.y, to.z], k * 6);
            k++;
        });
        relationGeo.setDrawRange(0, k * 2);
        relationGeo.attributes.position.needsUpdate = true;
        relationLines.visible = k > 0;
    }

    // Etiquetas: cúmulos y subramas siempre; los temas de un cúmulo al acercarse o al enfocarlo
    labelRightEdge = panel.hidden || window.innerWidth <= 760 ? Infinity : panel.getBoundingClientRect().left - 8;
    labelTopEdge = topbar.getBoundingClientRect().bottom + LABEL_MARGIN + 15; // media altura de etiqueta incluida
    placedLabels.length = 0;
    // La etiqueta del Gran Atractor nunca se ve. Las de los temas salen solas en el cúmulo enfocado o cuando
    // la cámara se acerca a uno (las de los temas con guía, antes), y siempre en los grupos activados en «Ajustes de vista».
    // Las que no son del tema elegido, ni sus vecinas, ni de la agenda, se dibujan pequeñas y de vidrio.
    const isFocal = (n) => state.selected === n.topic.id || n.nextEvent
        || (state.selected && NEIGHBOURS[state.selected].has(n.topic.id));
    topicNodes.forEach(n => n.labelEl.classList.toggle('is-glass', !!n.topic.cluster && !isFocal(n)));
    // Al abrir no hay nombres de temas: solo salen los de los grupos activados en «Ajustes de vista», el tema elegido y los temas con evento próximo
    const topicVisible = (n) => !!n.topic.cluster && (state.selected === n.topic.id || !!n.nextEvent || state.labelGroups.has(n.topic.cluster));
    // El nombre de un tema va hacia fuera de su rama: a la izquierda si en pantalla queda a la izquierda de su nudo
    const sideOf = (n) => {
        if (!n.hub) return 1;
        const hubX = projected.copy(n.hub).project(camera).x;
        return projected.copy(n.pos).project(camera).x < hubX ? -1 : 1;
    };
    const ordered = [...topicNodes].sort((a, b) => labelPriority(a) - labelPriority(b)
        || Number(hasGuide(b.topic)) - Number(hasGuide(a.topic)));
    const [first, rest] = [ordered.filter(n => labelPriority(n) < 2), ordered.filter(n => labelPriority(n) === 2)];
    first.forEach(n => placeLabel(n.labelEl, n.pos, topicVisible(n), sideOf(n)));
    CLUSTERS.forEach(c => trees[c.id].spots.some(spot => placeLabel(c.labelEl, spot, state.clusterNamesOn)));
    branchHubs.forEach(h => h.spots.some(spot => placeLabel(h.labelEl, spot, state.branchesOn && state.branchNamesOn)));
    rest.forEach(n => placeLabel(n.labelEl, n.pos, topicVisible(n), sideOf(n)));

    controls.autoRotate = state.spinOn && !state.selected && !paused && !state.transitioning;
}

// Con una guía abierta el cosmos no necesita 60 fps: se pausa si la guía está a pantalla completa o la pestaña
// está oculta, y se baja a ~20 fps si la guía solo tapa parte de la escena. No se destruye ni se recrea nada
// (escena, modelos, texturas y post-proceso siguen en memoria), así que al cerrar la guía se continúa en el acto.
const GUIDE_FRAME_S = 1 / 20;
let idleAccum = 0;
function animate() {
    requestAnimationFrame(animate);
    if (document.documentElement.classList.contains('en-cultura')) return; // leyendo: el 3D descansa
    const raw = clock.getDelta();
    const guideShown = !guide.hidden;
    if (document.hidden || (guideShown && panel.classList.contains('is-full'))) { idleAccum = 0; return; }
    // En Índice, Tabla y Tarjetas el cosmos queda tapado: no se dibuja (escena y modelos siguen en memoria)
    if (state.scene === 'cosmos' && (state.view !== 'cosmos' || panel.classList.contains('is-page')) && !state.transitioning) { idleAccum = 0; return; }
    let dt;
    if (guideShown) {
        idleAccum += raw;
        if (idleAccum < GUIDE_FRAME_S) return;
        dt = Math.min(idleAccum, 0.05);
        idleAccum = 0;
    } else {
        dt = Math.min(raw, 0.05);
    }
    const t = clock.elapsedTime;

    if (state.scene === 'portada') {
        obsidianMat.uniforms.uPointer.value.lerp(pointer, 0.06);
    } else {
        nodeUniforms.uTime.value = t;
        updateCosmos(dt);
    }
    controls.update();

    const usePost = post.warp > 0.001 || post.reveal < 0.999 || post.flash > 0.001;
    if (usePost) {
        postMat.uniforms.uWarp.value = post.warp;
        postMat.uniforms.uReveal.value = post.reveal;
        postMat.uniforms.uTime.value = t;
        postMat.uniforms.uFlash.value = post.flash;
        renderer.setRenderTarget(sceneTarget);
        renderer.render(scene, camera);
        renderer.setRenderTarget(null);
        renderer.render(postScene, postCamera);
    } else {
        renderer.render(scene, camera);
    }
}

renderClusterNav();
renderFilters();
renderLabelsMenu();
renderViewDock();
camera.lookAt(0, 0, 0);

// Visitas siguientes: la web abre en la vista y el tema donde se dejó; la primera vez, la esfera
// Un enlace a un tema (…/#id) abre su página sobre la última lista usada (Índice la primera vez)
const savedView = recall(STORE.vista);
const hashTopic = topicFromHash();
if (hashTopic || (savedView && savedView !== 'portada' && VIEW_NAMES[savedView])) {
    enterCosmosDirect();
    setView(hashTopic && (!VIEW_NAMES[savedView] || savedView === 'cosmos') ? 'indice' : savedView);
    const topic = hashTopic || recall(STORE.tema);
    if (topic && TOPIC_BY_ID[topic]) selectTopic(topic);
}
animate();

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    updatePointScale();
    resizeTargets();
});
