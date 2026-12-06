// =====================================================
// ATLAS — 3D SPACE EXPERIENCE
// Three.js scene: starfield tunnel, planets, asteroids,
// and a glass sphere gallery that rotates with scroll.
// =====================================================

// ---------- Gallery data ----------
const PHOTOS = [
    { src: "1.jpg",  title: "Brotherhood",     desc: "Good friends, good sky. Moments that stay with you." },
    { src: "2.jpg",  title: "Golden Hour",     desc: "Resting out in the open field, chairs out, nowhere to be." },
    { src: "3.jpg",  title: "Celebration",     desc: "Dressed up, laughing loud, and making the day unforgettable." },
    { src: "4.jpg",  title: "The Squad",       desc: "The whole crew in one frame. Peace signs up." },
    { src: "5.jpg",  title: "Ceremony",        desc: "A proud walk past the school grounds on a formal day." },
    { src: "6.jpg",  title: "Formation",       desc: "Standing in line, shoulder to shoulder." },
    { src: "7.jpg",  title: "Work Mode",       desc: "Out on the showroom floor, ready for the day." },
    { src: "8.jpg",  title: "Portrait",        desc: "Sharp suit, easy smile. Next chapter loading." },
    { src: "9.jpg",  title: "Shop Break",      desc: "Taking it easy at the shop, scrolling the phone." },
    { src: "10.jpg", title: "Standing Tall",   desc: "By the flagpole with the school behind." },
    { src: "11.jpg", title: "Paperwork Day",   desc: "Busy with files and forms, still smiling." },
    { src: "12.jpg", title: "Classroom Vibes", desc: "A loud classroom full of laughter." },
    { src: "13.jpg", title: "Looking Up",      desc: "Lost in thought about what comes next." },
    { src: "14.jpg", title: "Field Selfie",    desc: "Selfie first, before the evening slips away." },
    { src: "15.jpg", title: "Moment of Honour",desc: "A handshake in front of everyone." },
    { src: "16.jpg", title: "Proud Moment",    desc: "One second worth remembering." },
    { src: "17.jpg", title: "Smile After",     desc: "Hard work paid back. Thank you all." }
];
const N = PHOTOS.length;
const TAU = Math.PI * 2;

// ---------- DOM ----------
const $ = (id) => document.getElementById(id);
const track = $("bubbleTrack");
const wrapper = $("bubbleWrapper");
const overlay = $("overlay");
const popupImage = $("popupImage");
const popupTitle = $("popupTitle");
const popupDesc = $("popupDesc");
const popupIndex = $("popupIndex");
const popupCounter = $("popupCounterPill");

// ---------- Helpers ----------
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const pad = (n) => String(n).padStart(2, "0");

// =====================================================
// THREE.JS SETUP
// =====================================================
const canvas = $("spaceCanvas");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputEncoding = THREE.sRGBEncoding;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x050508, 0.0028);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 2000);
camera.position.set(0, 0, 0);

scene.add(new THREE.AmbientLight(0x9a88c8, 0.9));
const sun = new THREE.DirectionalLight(0xffffff, 1.4);
sun.position.set(30, 20, 40);
scene.add(sun);

// ---------- Textures ----------
function glowTexture(inner, outer) {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d");
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, inner);
    grd.addColorStop(0.4, outer);
    grd.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
}

function planetTexture(palette, seed) {
    const c = document.createElement("canvas");
    c.width = 512; c.height = 256;
    const g = c.getContext("2d");
    let s = seed;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let y = 0; y < 256; y += 2) {
        const col = palette[Math.floor(rnd() * palette.length)];
        g.fillStyle = col;
        g.globalAlpha = 0.55 + rnd() * 0.4;
        g.fillRect(0, y, 512, 3);
    }
    g.globalAlpha = 0.12;
    for (let i = 0; i < 90; i++) {
        g.fillStyle = palette[Math.floor(rnd() * palette.length)];
        g.beginPath();
        g.ellipse(rnd() * 512, rnd() * 256, 20 + rnd() * 70, 4 + rnd() * 10, 0, 0, TAU);
        g.fill();
    }
    return new THREE.CanvasTexture(c);
}

// ---------- Starfield (3 depth layers, flown through on scroll) ----------
const starTex = glowTexture("rgba(255,255,255,1)", "rgba(200,190,255,0.35)");
const starLayers = [];

function makeStars(count, size, zFrom, zTo, spread, minRadius) {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const palette = [new THREE.Color("#ffffff"), new THREE.Color("#7ff3ff"), new THREE.Color("#9ec5ff"), new THREE.Color("#ffd9b8")];
    for (let i = 0; i < count; i++) {
        let x, y;
        do {
            x = (Math.random() - 0.5) * spread;
            y = (Math.random() - 0.5) * spread;
        } while (Math.hypot(x, y) < minRadius);
        pos[i * 3] = x;
        pos[i * 3 + 1] = y;
        pos[i * 3 + 2] = zFrom + Math.random() * (zTo - zFrom);
        const c = palette[Math.floor(Math.random() * palette.length)];
        col.set([c.r, c.g, c.b], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({
        size, map: starTex, vertexColors: true, transparent: true,
        depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true
    });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    scene.add(pts);
    starLayers.push(pts);
    return pts;
}

const DEPTH = -700; // end of the flight path
makeStars(2600, 1.4, 60, DEPTH, 520, 4);
makeStars(1200, 2.6, 60, DEPTH, 360, 7);
makeStars(260, 5.5, 60, DEPTH, 260, 10);

// ---------- Nebula clouds ----------
const nebulae = [];
[
    ["rgba(167,123,226,0.9)", "rgba(90,50,160,0.35)", -30, 18, -90, 90],
    ["rgba(80,140,255,0.8)",  "rgba(30,70,170,0.30)",  40, -20, -160, 110],
    ["rgba(255,120,190,0.7)", "rgba(150,40,110,0.28)", -45, -25, -250, 120],
    ["rgba(120,90,255,0.8)",  "rgba(50,30,150,0.30)",  35, 28, -340, 130],
    ["rgba(90,220,230,0.6)",  "rgba(20,100,120,0.25)", -20, 5, -450, 140],
    ["rgba(200,140,255,0.8)", "rgba(80,40,150,0.30)",  30, -10, -560, 150]
].forEach(([a, b, x, y, z, s]) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTexture(a, b), transparent: true, opacity: 0.55,
        blending: THREE.AdditiveBlending, depthWrite: false
    }));
    sp.position.set(x, y, z);
    sp.scale.set(s, s, 1);
    sp.userData.spin = (Math.random() - 0.5) * 0.002;
    scene.add(sp);
    nebulae.push(sp);
});

// ---------- Planets ----------
function makePlanet(radius, palette, seed, x, y, z, ring) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(
        new THREE.SphereGeometry(radius, 48, 48),
        new THREE.MeshStandardMaterial({ map: planetTexture(palette, seed), roughness: 0.9, metalness: 0 })
    );
    g.add(body);
    const atmo = new THREE.Mesh(
        new THREE.SphereGeometry(radius * 1.08, 48, 48),
        new THREE.ShaderMaterial({
            transparent: true, blending: THREE.AdditiveBlending, side: THREE.BackSide, depthWrite: false,
            uniforms: { c: { value: new THREE.Color(palette[0]) } },
            vertexShader: "varying vec3 n; void main(){ n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
            fragmentShader: "varying vec3 n; uniform vec3 c; void main(){ float i = pow(0.72 - dot(n, vec3(0.0,0.0,1.0)), 3.0); gl_FragColor = vec4(c, 1.0) * i * 1.6; }"
        })
    );
    g.add(atmo);
    if (ring) {
        const rg = new THREE.RingGeometry(radius * 1.45, radius * 2.3, 96, 1);
        const rm = new THREE.MeshBasicMaterial({
            map: planetTexture(["#d9c7ff", "#8f78c9", "#fff2d9", "#4b3a7a"], seed + 7),
            side: THREE.DoubleSide, transparent: true, opacity: 0.75, depthWrite: false
        });
        const r = new THREE.Mesh(rg, rm);
        r.rotation.x = Math.PI / 2.2;
        r.rotation.y = 0.25;
        g.add(r);
    }
    g.position.set(x, y, z);
    g.userData.spin = 0.0016 + Math.random() * 0.002;
    g.userData.body = body;
    scene.add(g);
    return g;
}

const planets = [
    makePlanet(9,  ["#a77be2", "#6a3fb0", "#d9b8ff", "#3a2270"], 11, -34, 14, -110, false),
    makePlanet(13, ["#4b8bff", "#1d4fa8", "#9fd0ff", "#0d2a66"], 23,  46, -16, -230, true),
    makePlanet(7,  ["#ff9a6b", "#c4532f", "#ffd1a8", "#7a2c14"], 37, -38, -18, -360, false),
    makePlanet(16, ["#6be3d0", "#1f8f86", "#c8fff3", "#0e4f4c"], 51,  50, 22, -500, true)
];

// ---------- Asteroids ----------
const ROCKS = 140;
const rockMesh = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(1, 0),
    new THREE.MeshStandardMaterial({ color: 0x8a7fa3, roughness: 1, flatShading: true }),
    ROCKS
);
const rockData = [];
const dummy = new THREE.Object3D();
for (let i = 0; i < ROCKS; i++) {
    let x, y;
    do {
        x = (Math.random() - 0.5) * 110;
        y = (Math.random() - 0.5) * 70;
    } while (Math.hypot(x, y) < 14);
    const d = {
        x, y, z: 30 - Math.random() * 640,
        s: 0.25 + Math.random() * 1.4,
        rx: Math.random() * TAU, ry: Math.random() * TAU,
        vx: (Math.random() - 0.5) * 0.01, vy: (Math.random() - 0.5) * 0.01
    };
    rockData.push(d);
}
scene.add(rockMesh);

// =====================================================
// GLASS SPHERE GALLERY
// =====================================================
const gallery = new THREE.Group();
scene.add(gallery);

const spinGroup = new THREE.Group();   // rotates with scroll
gallery.add(spinGroup);

const SPHERE_R = 5.1;
const CARD_R = 4.4;

// glass shell (fresnel)
const shell = new THREE.Mesh(
    new THREE.SphereGeometry(SPHERE_R, 64, 64),
    new THREE.ShaderMaterial({
        transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.FrontSide,
        uniforms: { c1: { value: new THREE.Color("#7ff3ff") }, c2: { value: new THREE.Color("#9ec5ff") } },
        vertexShader: "varying vec3 n; varying vec3 v; void main(){ n = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.0); v = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
        fragmentShader: "varying vec3 n; varying vec3 v; uniform vec3 c1; uniform vec3 c2; void main(){ float f = pow(1.0 - abs(dot(n, v)), 2.6); vec3 col = mix(c2, c1, f); gl_FragColor = vec4(col, f * 0.85 + 0.03); }"
    })
);
gallery.add(shell);

// wireframe lattice (counter-rotates)
const lattice = new THREE.Mesh(
    new THREE.IcosahedronGeometry(SPHERE_R * 1.04, 3),
    new THREE.MeshBasicMaterial({ color: 0x9ff5ff, wireframe: true, transparent: true, opacity: 0.09, depthWrite: false })
);
gallery.add(lattice);

// orbit rings
const rings = [];
[[SPHERE_R * 1.35, 0.35, 0.2], [SPHERE_R * 1.6, -0.9, 0.6], [SPHERE_R * 1.9, 1.2, -0.4]].forEach(([r, rx, rz], i) => {
    const ring = new THREE.Mesh(
        new THREE.TorusGeometry(r, 0.012 + i * 0.004, 8, 180),
        new THREE.MeshBasicMaterial({ color: i % 2 ? 0x9ec5ff : 0x9ff5ff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending })
    );
    ring.rotation.set(rx, 0, rz);
    // little satellite on each ring
    const sat = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 16), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    sat.position.set(r, 0, 0);
    ring.add(sat);
    ring.userData = { speed: 0.003 + i * 0.002, dir: i % 2 ? -1 : 1 };
    gallery.add(ring);
    rings.push(ring);
});

// core glow
const core = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture("rgba(120,240,255,0.9)", "rgba(30,150,200,0.25)"),
    transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false
}));
core.scale.set(SPHERE_R * 3.2, SPHERE_R * 3.2, 1);
gallery.add(core);

// inner dust
{
    const n = 500, p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
        const r = Math.cbrt(Math.random()) * SPHERE_R * 0.95;
        const th = Math.random() * TAU, ph = Math.acos(2 * Math.random() - 1);
        p[i * 3] = r * Math.sin(ph) * Math.cos(th);
        p[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th);
        p[i * 3 + 2] = r * Math.cos(ph);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    const dust = new THREE.Points(g, new THREE.PointsMaterial({
        size: 0.06, map: starTex, color: 0xdffcff, transparent: true, opacity: 0.8,
        depthWrite: false, blending: THREE.AdditiveBlending
    }));
    spinGroup.add(dust);
}

// photo cards
const loader = new THREE.TextureLoader();
const cards = [];
let textureFailures = 0;

PHOTOS.forEach((ph, i) => {
    const holder = new THREE.Group();
    const ang = (i / N) * TAU;
    const lat = [0, 0.5, -0.5][i % 3];
    // position on the sphere, facing outward
    const dir = new THREE.Vector3(Math.sin(ang) * Math.cos(lat), Math.sin(lat), Math.cos(ang) * Math.cos(lat));
    holder.position.copy(dir).multiplyScalar(CARD_R);
    holder.lookAt(dir.clone().multiplyScalar(CARD_R * 2));

    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    mesh.userData.index = i;
    holder.add(mesh);

    // glowing frame
    const frame = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.PlaneGeometry(1, 1)),
        new THREE.LineBasicMaterial({ color: 0xdffcff, transparent: true, opacity: 0.8 })
    );
    frame.position.z = 0.005;
    holder.add(frame);

    // soft halo behind the card
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTexture("rgba(120,240,255,0.8)", "rgba(30,140,200,0.25)"),
        transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false
    }));
    halo.position.z = -0.05;
    holder.add(halo);

    function fit(w, h) {
        const maxW = 1.55, maxH = 2.05;
        const k = Math.min(maxW / w, maxH / h);
        mesh.scale.set(w * k, h * k, 1);
        frame.scale.set(w * k, h * k, 1);
        halo.scale.set(w * k * 1.9, h * k * 1.9, 1);
    }
    fit(3, 4);

    loader.load(
        ph.src,
        (tex) => {
            tex.encoding = THREE.sRGBEncoding;
            tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
            mat.map = tex;
            mat.needsUpdate = true;
            fit(tex.image.width, tex.image.height);
        },
        undefined,
        () => {
            mat.color.set(0x2b2340);
            if (++textureFailures === 1) showTextureHelp();
        }
    );

    spinGroup.add(holder);
    cards.push({ holder, mesh, mat, frame, halo, base: holder.position.clone(), s: 1 });
});

function showTextureHelp() {
    const t = document.createElement("div");
    t.textContent = "Photos and video can't load from file://. Run a local server (e.g. VS Code Live Server, or: python -m http.server) and open http://localhost:8000";
    t.style.cssText = "position:fixed;left:50%;top:90px;transform:translateX(-50%);z-index:10002;max-width:min(560px,90vw);padding:12px 18px;border-radius:14px;background:rgba(30,20,50,.92);border:1px solid rgba(200,166,247,.5);font-size:12px;line-height:1.6;letter-spacing:.5px;text-align:center";
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 12000);
}

// ---------- Floating photos flying past in space ----------
const floaters = [];
(function () {
    let sd = 11;
    const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 22; i++) {
        const ph = PHOTOS[(i * 5) % N];
        const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.92 });
        const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
        const side = i % 2 ? 1 : -1;
        m.position.set(side * (11 + r() * 13), (r() - 0.5) * 16, -30 - i * 24);
        m.rotation.y = -side * (0.35 + r() * 0.4);
        m.scale.set(4.2, 5.6, 1);
        m.userData = { by: m.position.y, ry: m.rotation.y, ph: r() * TAU, sp: 0.3 + r() * 0.5 };
        loader.load(ph.src, (tex) => {
            tex.encoding = THREE.sRGBEncoding;
            mat.map = tex; mat.needsUpdate = true;
            const a = tex.image.width / tex.image.height;
            m.scale.set(Math.min(5.6 * a, 7.2), 5.6, 1);
        });
        scene.add(m);
        floaters.push(m);
    }
})();
function animateFloaters(t) {
    floaters.forEach((m) => {
        const d = m.userData;
        m.position.y = d.by + Math.sin(t * d.sp + d.ph) * 0.8;
        m.rotation.y = d.ry + Math.sin(t * 0.4 + d.ph) * 0.15;
        m.rotation.z = Math.sin(t * 0.3 + d.ph) * 0.05;
    });
}

// ---------- 3D tilt cards ----------
const tiltWraps = [...document.querySelectorAll(".tilt-wrap")];
document.querySelectorAll(".tilt-card").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
        const b = card.getBoundingClientRect();
        const x = (e.clientX - b.left) / b.width - 0.5;
        const y = (e.clientY - b.top) / b.height - 0.5;
        card.style.transform = `rotateY(${x * 22}deg) rotateX(${-y * 22}deg) scale(1.04)`;
        card.style.setProperty("--gx", `${(x + 0.5) * 100}%`);
        card.style.setProperty("--gy", `${(y + 0.5) * 100}%`);
    });
    card.addEventListener("pointerleave", () => { card.style.transform = ""; });
    card.addEventListener("click", () => openPopup(+card.dataset.photo));
});
function animateTilt() {
    tiltWraps.forEach((w, i) => {
        const b = w.getBoundingClientRect();
        const k = smooth((window.innerHeight - b.top - i * 30) / (window.innerHeight * 0.7));
        w.style.opacity = 0.15 + k * 0.85;
        w.style.transform = `translateZ(${(1 - k) * -260}px) rotateX(${(1 - k) * 38}deg) rotateY(${(1 - k) * (i - 1) * -18}deg)`;
    });
}

// ---------- 3D video screen ----------
const vDev = $("videoDevice"), vid = $("storyVideo"), soundBtn = $("soundBtn");
let vtx = 0, vty = 0, vcx = 0, vcy = 0, musicWasOn = false;
vDev.addEventListener("pointermove", (e) => {
    const b = vDev.getBoundingClientRect();
    vty = ((e.clientX - b.left) / b.width - 0.5) * 30;
    vtx = -((e.clientY - b.top) / b.height - 0.5) * 30;
});
vDev.addEventListener("pointerleave", () => { vtx = 0; vty = 0; });
vDev.addEventListener("click", () => { vid.paused ? vid.play().catch(() => {}) : vid.pause(); });
new IntersectionObserver((en) => {
    en.forEach((x) => { x.isIntersecting ? vid.play().catch(() => {}) : vid.pause(); });
}, { threshold: 0.35 }).observe(vDev);
soundBtn.addEventListener("click", () => {
    if (vid.muted) {
        musicWasOn = !music.paused;
        music.pause();
        vid.muted = false;
        vid.play().catch(() => {});
        soundBtn.textContent = "SOUND ON";
    } else {
        vid.muted = true;
        soundBtn.textContent = "SOUND OFF";
        if (musicWasOn) music.play().catch(() => {});
    }
});
function animateVideo(t) {
    const b = vDev.getBoundingClientRect();
    const k = smooth((window.innerHeight - b.top) / (window.innerHeight * 0.8));
    vcx += (vtx - vcx) * 0.1;
    vcy += (vty - vcy) * 0.1;
    vDev.style.transform = `translateZ(${(1 - k) * -300}px) rotateX(${vcx + (1 - k) * 35}deg) rotateY(${vcy + (1 - k) * -40 + Math.sin(t * 0.6) * 4}deg)`;
    vDev.style.opacity = 0.2 + k * 0.8;
}

// =====================================================
// SCROLL STATE
// =====================================================
let vh = window.innerHeight;
let trackTop = 0, trackH = 1;

function measure() {
    vh = window.innerHeight;
    trackTop = track.offsetTop;
    trackH = Math.max(1, track.offsetHeight - vh);
}

let scrollY = window.scrollY;
let smoothScroll = scrollY;
let lastScroll = scrollY;
let velocity = 0;

let rotCur = 0;           // current gallery rotation (radians)
let activeIndex = 0;
let galleryEnter = 0;
let galleryExit = 0;

// drag-to-spin: dragging the sphere scrolls the page (keeps everything in sync)
let drag = null;
let mouseNX = 0, mouseNY = 0;
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();

function scrollToProgress(p) {
    window.scrollTo({ top: trackTop + clamp(p) * trackH, behavior: "smooth" });
}

// quick-jump dots
const dotsBox = $("lensDots");
const dotBtns = PHOTOS.map((ph, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "lens-dot-btn";
    b.innerHTML = `<span>${pad(i + 1)}</span><span class="lens-dot-indicator"></span>`;
    b.addEventListener("click", (e) => { e.stopPropagation(); scrollToProgress(i / (N - 1)); });
    dotsBox.appendChild(b);
    return b;
});

$("backToTopBtn").addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

// =====================================================
// POPUP
// =====================================================
let popupI = 0;
function openPopup(i) {
    popupI = (i + N) % N;
    const ph = PHOTOS[popupI];
    popupImage.src = ph.src;
    popupTitle.textContent = ph.title;
    popupDesc.textContent = ph.desc;
    popupIndex.textContent = `ATLAS COLLECTION • ${pad(popupI + 1)}`;
    popupCounter.textContent = `${pad(popupI + 1)} / ${pad(N)}`;
    overlay.classList.add("active");
}
const closePopup = () => overlay.classList.remove("active");

$("closePopup").addEventListener("click", closePopup);
$("prevPhotoBtn").addEventListener("click", () => openPopup(popupI - 1));
$("nextPhotoBtn").addEventListener("click", () => openPopup(popupI + 1));
overlay.addEventListener("click", (e) => { if (e.target === overlay) closePopup(); });
document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closePopup();
    if (overlay.classList.contains("active")) {
        if (e.key === "ArrowLeft") openPopup(popupI - 1);
        if (e.key === "ArrowRight") openPopup(popupI + 1);
    }
});

// =====================================================
// POINTER INTERACTION ON THE SPHERE
// =====================================================
function setNDC(e) {
    ndc.x = (e.clientX / window.innerWidth) * 2 - 1;
    ndc.y = -(e.clientY / window.innerHeight) * 2 + 1;
}

function pickCard(e) {
    setNDC(e);
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(cards.map(c => c.mesh), false);
    return hits.length ? hits[0].object.userData.index : -1;
}

wrapper.addEventListener("pointerdown", (e) => {
    drag = { x: e.clientX, startX: e.clientX, startY: e.clientY, moved: false };
    wrapper.setPointerCapture(e.pointerId);
});

wrapper.addEventListener("pointermove", (e) => {
    if (drag) {
        const dx = e.clientX - drag.x;
        drag.x = e.clientX;
        if (Math.abs(e.clientX - drag.startX) + Math.abs(e.clientY - drag.startY) > 6) drag.moved = true;
        if (drag.moved) window.scrollTo({ top: window.scrollY - dx * 3, behavior: "instant" });
    }
});

wrapper.addEventListener("pointerup", (e) => {
    if (drag && !drag.moved) {
        const i = pickCard(e);
        if (i >= 0) openPopup(i);
    }
    drag = null;
});
wrapper.addEventListener("pointercancel", () => { drag = null; });

window.addEventListener("pointermove", (e) => {
    mouseNX = (e.clientX / window.innerWidth) * 2 - 1;
    mouseNY = (e.clientY / window.innerHeight) * 2 - 1;
});

// =====================================================
// HUD ELEMENTS
// =====================================================
const hud = {
    rotation: $("rotationReadout"),
    counter: $("activeCounter"),
    code: $("sideSpecimenCode"),
    meter: $("scrollMeterFill"),
    percent: $("meterPercent"),
    capIdx: $("captionIndex"),
    capTitle: $("captionTitle"),
    h1: document.querySelector(".hero h1"),
    hero: document.querySelector(".hero")
};
let lastActive = -1;

function updateHUD(p, rotDeg) {
    hud.rotation.textContent = `ROTATION ${String(Math.round(((rotDeg % 360) + 360) % 360)).padStart(3, "0")}°`;
    hud.meter.style.width = `${Math.round(p * 100)}%`;
    hud.percent.textContent = `${Math.round(p * 100)}%`;
    if (activeIndex !== lastActive) {
        lastActive = activeIndex;
        const ph = PHOTOS[activeIndex];
        hud.counter.textContent = `${pad(activeIndex + 1)} / ${pad(N)} — SCROLL OR CLICK LENS`;
        hud.code.textContent = `ARC-${pad(activeIndex + 1)}`;
        hud.capIdx.textContent = pad(activeIndex + 1);
        hud.capTitle.textContent = ph.title;
        dotBtns.forEach((b, i) => b.classList.toggle("active", i === activeIndex));
    }
}

// =====================================================
// RENDER LOOP
// =====================================================
const clock = new THREE.Clock();
const narrow = () => window.innerWidth / window.innerHeight < 0.85;

function frame() {
    requestAnimationFrame(frame);
    const t = clock.getElapsedTime();

    scrollY = window.scrollY;
    smoothScroll += (scrollY - smoothScroll) * 0.08;
    velocity += ((scrollY - lastScroll) - velocity) * 0.12;
    lastScroll = scrollY;

    // --- camera flies through space as you scroll ---
    const travel = -smoothScroll * 0.055;
    camera.position.z = travel;
    camera.position.x += (mouseNX * 1.6 - camera.position.x) * 0.04;
    camera.position.y += (-mouseNY * 1.0 - camera.position.y) * 0.04;
    camera.rotation.z = Math.sin(t * 0.25) * 0.015 - velocity * 0.0008;
    camera.rotation.y = -mouseNX * 0.03;
    camera.rotation.x = mouseNY * 0.02;
    // warp feel: FOV widens with scroll speed
    camera.fov += ((60 + Math.min(Math.abs(velocity), 90) * 0.28) - camera.fov) * 0.08;
    camera.updateProjectionMatrix();

    // stars twinkle / drift
    starLayers.forEach((s, i) => { s.rotation.z = t * 0.004 * (i + 1) + smoothScroll * 0.00006 * (i + 1); });

    animateFloaters(t);
    animateTilt();
    animateVideo(t);
    // nebula + planets + rocks
    nebulae.forEach(n => { n.material.rotation += n.userData.spin; });
    planets.forEach(p => { p.userData.body.rotation.y += p.userData.spin; p.rotation.z = Math.sin(t * 0.1) * 0.05; });
    for (let i = 0; i < ROCKS; i++) {
        const d = rockData[i];
        d.rx += d.vx; d.ry += d.vy;
        dummy.position.set(d.x, d.y + Math.sin(t * 0.4 + i) * 0.4, d.z);
        dummy.rotation.set(d.rx, d.ry, 0);
        dummy.scale.setScalar(d.s);
        dummy.updateMatrix();
        rockMesh.setMatrixAt(i, dummy.matrix);
    }
    rockMesh.instanceMatrix.needsUpdate = true;

    // --- gallery state ---
    const p = clamp((scrollY - trackTop) / trackH);
    galleryEnter = smooth((scrollY - (trackTop - vh * 0.95)) / (vh * 0.95));
    galleryExit = smooth((scrollY - (trackTop + trackH)) / (vh * 0.9));
    const vis = galleryEnter * (1 - galleryExit);

    gallery.visible = vis > 0.003;
    const dist = narrow() ? 21 : 14.5;
    gallery.position.set(0, Math.sin(t * 0.7) * 0.12, camera.position.z - dist);
    // zoom out of deep space on entry, blast past the camera on exit
    const sc = 0.02 + vis * 0.98 + galleryExit * 0.0;
    gallery.scale.setScalar(sc);
    gallery.position.z -= (1 - galleryEnter) * 60;
    gallery.position.z += galleryExit * (dist + 6);

    // rotation driven by scroll: one lap across the track, plus a spin burst on entry
    const targetRot = -(p * (N - 1) * (TAU / N)) - (1 - galleryEnter) * 2.4 + galleryExit * 1.5;
    rotCur += (targetRot - rotCur) * 0.09;
    spinGroup.rotation.y = rotCur;
    spinGroup.rotation.x += ((-mouseNY * 0.25) - spinGroup.rotation.x) * 0.05;
    spinGroup.rotation.z = Math.sin(t * 0.3) * 0.04;

    shell.rotation.y = t * 0.05;
    lattice.rotation.y = -t * 0.08 + rotCur * 0.4;
    lattice.rotation.x = t * 0.03;
    rings.forEach((r, i) => { r.rotation.z += r.userData.speed * r.userData.dir; r.children[0].position.applyAxisAngle(new THREE.Vector3(0, 0, 1), 0.012 * (i + 1) * r.userData.dir); });
    core.material.opacity = 0.45 + Math.sin(t * 1.6) * 0.1;

    // active card = the one most facing the camera
    activeIndex = ((Math.round(-rotCur / (TAU / N)) % N) + N) % N;
    const hovered = (!drag && mouseNX > -2) ? hoverIndex : -1;
    cards.forEach((c, i) => {
        const on = i === activeIndex;
        const target = on ? 1.3 : (i === hovered ? 1.1 : 0.9);
        c.s += (target - c.s) * 0.1;
        c.holder.scale.setScalar(c.s);
        c.holder.position.copy(c.base).multiplyScalar(on ? 1.14 : 1);
        const b = on ? 1 : 0.62;
        c.mat.color.lerp(c.mat.map ? new THREE.Color(b, b, b) : new THREE.Color(0x2b2340), 0.12);
        c.halo.material.opacity += ((on ? 0.7 : 0.12) - c.halo.material.opacity) * 0.1;
        c.frame.material.opacity = on ? 1 : 0.45;
    });

    // --- hero text: 3D tilt + fly-away on scroll ---
    const heroFade = clamp(1 - scrollY / (vh * 0.7));
    hud.hero.style.opacity = heroFade;
    hud.h1.style.transform =
        `rotateY(${mouseNX * 9}deg) rotateX(${-mouseNY * 6}deg) translateZ(${scrollY * 0.6}px) translateY(${-scrollY * 0.15}px)`;

    updateHUD(p, (rotCur * 180) / Math.PI * -1);
    renderer.render(scene, camera);
}

// hover detection for cards (cheap, only while pointer is over the sphere area)
let hoverIndex = -1;
wrapper.addEventListener("pointermove", (e) => { hoverIndex = pickCard(e); wrapper.style.cursor = hoverIndex >= 0 ? "none" : "none"; });
wrapper.addEventListener("pointerleave", () => { hoverIndex = -1; });

// ---------- Resize ----------
function onResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    measure();
}
window.addEventListener("resize", onResize);
window.addEventListener("load", measure);
measure();
frame();


// =====================================================
// 3D HAND CURSOR
// =====================================================
const hand = document.getElementById("hand");

let mouseX = window.innerWidth / 2;
let mouseY = window.innerHeight / 2;
let currentX = mouseX;
let currentY = mouseY;
let lastX = mouseX;
let rotation = 0;
const handWidth = 190;

window.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    mouseX = e.clientX;
    mouseY = e.clientY;
});
window.addEventListener("pointerdown", () => hand.classList.add("tap"));
window.addEventListener("pointerup", () => hand.classList.remove("tap"));
window.addEventListener("pointercancel", () => hand.classList.remove("tap"));

function animateHand() {
    currentX += (mouseX - currentX) * 0.12;
    currentY += (mouseY - currentY) * 0.12;
    const dx = currentX - lastX;
    const targetRotation = Math.max(-12, Math.min(12, dx * 0.3));
    rotation += (targetRotation - rotation) * 0.1;
    hand.style.transform = `translate3d(${currentX - handWidth * 0.80}px, ${currentY - 28}px, 0) rotate(${rotation}deg)`;
    lastX = currentX;
    requestAnimationFrame(animateHand);
}
animateHand();


// =====================================================
// BACKGROUND MUSIC
// =====================================================
const music = document.getElementById("bgMusic");
const musicBtn = document.getElementById("musicBtn");
const musicText = document.getElementById("musicText");
music.volume = 0.4;

function updateMusicUI() {
    if (music.paused) {
        musicText.textContent = "MUSIC OFF";
        musicBtn.classList.remove("playing");
    } else {
        musicText.textContent = "MUSIC ON";
        musicBtn.classList.add("playing");
    }
}

window.addEventListener("load", async () => {
    try { await music.play(); updateMusicUI(); }
    catch (error) { musicText.textContent = "CLICK TO PLAY"; }
});

musicBtn.addEventListener("click", async (e) => {
    e.stopPropagation();
    if (music.paused) { try { await music.play(); } catch (err) { console.log(err); } }
    else { music.pause(); }
    updateMusicUI();
});

document.addEventListener("pointerdown", async function startMusic(e) {
    if (e.target.closest("#musicBtn")) return;
    if (music.paused) { try { await music.play(); updateMusicUI(); } catch (err) { console.log(err); } }
}, { once: true });

music.addEventListener("play", updateMusicUI);
music.addEventListener("pause", updateMusicUI);
