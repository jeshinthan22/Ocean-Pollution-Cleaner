
import * as THREE from "three";

const container = document.getElementById("gameContainer");

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x068fc4);
scene.fog = new THREE.FogExp2(0x068fc4, 0.008);

const camera = new THREE.PerspectiveCamera(
  65,
  window.innerWidth / window.innerHeight,
  0.1,
  500
);

const renderer = new THREE.WebGLRenderer({
  antialias: true
});

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(
  Math.min(window.devicePixelRatio, 2)
);
renderer.shadowMap.enabled = true;

container.appendChild(renderer.domElement);

// Lighting
scene.add(new THREE.HemisphereLight(
  0xb9faff, 0x064b69, 3
));

const sunlight = new THREE.DirectionalLight(
  0xffffff, 2.5
);
sunlight.position.set(-30, 60, 20);
scene.add(sunlight);

// Ocean floor
const floorGeometry = new THREE.PlaneGeometry(2000, 2000);
const floorMaterial = new THREE.MeshStandardMaterial({
  color: 0xe5c28a,
  roughness: 1
});

const floor = new THREE.Mesh(
  floorGeometry, floorMaterial
);

floor.rotation.x = -Math.PI / 2;
floor.position.y = -15;
scene.add(floor);

// Materials
function mat(color) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.65
  });
}

// Create 3D Cartoon Fish
function createFish(color = 0xff9025) {
  const group = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.SphereGeometry(1, 24, 16),
    mat(color)
  );

  body.scale.set(1.5, 0.85, 0.65);
  group.add(body);

  const tail = new THREE.Mesh(
    new THREE.ConeGeometry(0.8, 1.5, 3),
    mat(color)
  );

  tail.rotation.z = -Math.PI / 2;
  tail.position.x = -1.8;
  group.add(tail);

  const fin = new THREE.Mesh(
    new THREE.ConeGeometry(0.5, 1, 3),
    mat(0xffc34c)
  );

  fin.position.y = 0.9;
  group.add(fin);

  // Eyes
  for (const z of [-0.55, 0.55]) {
    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.19, 12, 12),
      mat(0xffffff)
    );

    eye.position.set(0.75, 0.25, z);
    group.add(eye);

    const pupil = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 10, 10),
      mat(0x101827)
    );

    pupil.position.set(
      0.83, 0.25, z * 1.3
    );

    group.add(pupil);
  }

  group.userData.tail = tail;
  return group;
}

const player = createFish();
player.position.set(0, 0, 0);
scene.add(player);

// Coral
function createCoral(x, z, color) {
  const group = new THREE.Group();

  const coralMaterial = mat(color);

  for (let i = 0; i < 5; i++) {
    const branch = new THREE.Mesh(
      new THREE.CylinderGeometry(
        0.1, 0.25, 2 + Math.random() * 2, 7
      ),
      coralMaterial
    );

    branch.position.set(
      (Math.random() - 0.5) * 2,
      1.5,
      (Math.random() - 0.5) * 2
    );

    branch.rotation.z =
      (Math.random() - 0.5) * 0.8;

    group.add(branch);
  }

  group.position.set(x, -15, z);
  scene.add(group);
}

// Seaweed
function createSeaweed(x, z) {
  const group = new THREE.Group();

  const material = mat(0x13a568);

  for (let i = 0; i < 4; i++) {
    const leaf = new THREE.Mesh(
      new THREE.CapsuleGeometry(
        0.18, 2 + Math.random() * 3, 4, 8
      ),
      material
    );

    leaf.position.set(
      (i - 1.5) * 0.4,
      2,
      0
    );

    leaf.rotation.z = (i - 1.5) * 0.25;
    group.add(leaf);
  }

  group.position.set(x, -15, z);
  scene.add(group);
}

// Rocks
function createRock(x, z) {
  const rock = new THREE.Mesh(
    new THREE.DodecahedronGeometry(
      1 + Math.random() * 2
    ),
    mat(0x688b8b)
  );

  rock.scale.y = 0.6;
  rock.position.set(x, -14, z);
  scene.add(rock);
}

// Generate ocean decorations
for (let i = 0; i < 150; i++) {
  const x = (Math.random() - 0.5) * 350;
  const z = (Math.random() - 0.5) * 350;

  const type = Math.floor(Math.random() * 3);

  if (type === 0) {
    const colors = [
      0xff6e83,
      0xffab55,
      0xb56dff,
      0xffd45c
    ];

    createCoral(
      x, z,
      colors[Math.floor(Math.random() * colors.length)]
    );
  } else if (type === 1) {
    createSeaweed(x, z);
  } else {
    createRock(x, z);
  }
}

// Animated bubbles
const bubbles = [];

for (let i = 0; i < 100; i++) {
  const bubble = new THREE.Mesh(
    new THREE.SphereGeometry(0.1 + Math.random() * 0.25, 8, 8),
    new THREE.MeshBasicMaterial({
      color: 0xcaffff,
      transparent: true,
      opacity: 0.3
    })
  );

  bubble.position.set(
    (Math.random() - 0.5) * 150,
    -12 + Math.random() * 35,
    (Math.random() - 0.5) * 150
  );

  scene.add(bubble);
  bubbles.push(bubble);
}

// Controls
const keys = {};
let started = false;

document.addEventListener("keydown", e => {
  keys[e.key.toLowerCase()] = true;
});

document.addEventListener("keyup", e => {
  keys[e.key.toLowerCase()] = false;
});

let mouseX = 0;
let mouseY = 0;

window.addEventListener("mousemove", e => {
  mouseX = (e.clientX / window.innerWidth) * 2 - 1;
  mouseY = (e.clientY / window.innerHeight) * 2 - 1;
});

const startBtn = document.getElementById("startBtn");
const startScreen = document.getElementById("startScreen");

startBtn.addEventListener("click", () => {
  console.log("START GAME CLICKED");

  started = true;
  startScreen.classList.add("hidden");
});

document.getElementById("homeBtn")
  .addEventListener("click", () => {
    window.location.href = "home.html";
  });

// Game Loop
const clock = new THREE.Clock();
const lookTarget = new THREE.Vector3();

function animate() {
  requestAnimationFrame(animate);

  const dt = Math.min(clock.getDelta(), 0.05);
  const time = clock.elapsedTime;

  if (started) {
    const speed = 12 * dt;

    // Continuous forward movement
    player.position.x += speed;

    // Keyboard movement
    if (keys["w"] || keys["arrowup"]) {
      player.position.y += speed;
    }

    if (keys["s"] || keys["arrowdown"]) {
      player.position.y -= speed;
    }

    if (keys["a"] || keys["arrowleft"]) {
      player.position.z -= speed;
    }

    if (keys["d"] || keys["arrowright"]) {
      player.position.z += speed;
    }

    // Mouse steering
    player.position.z += mouseX * speed * 0.6;
    player.position.y -= mouseY * speed * 0.35;

    player.position.y = THREE.MathUtils.clamp(
      player.position.y, -11, 25
    );

    // Fish swimming animation
    player.userData.tail.rotation.y =
      Math.sin(time * 12) * 0.55;

    player.rotation.z =
      Math.sin(time * 3) * 0.06;

    // Camera follows fish
    const desiredCamera = new THREE.Vector3(
      player.position.x - 13,
      player.position.y + 5,
      player.position.z + 13
    );

    camera.position.lerp(
      desiredCamera,
      Math.min(1, dt * 3)
    );

    lookTarget.set(
      player.position.x + 8,
      player.position.y,
      player.position.z
    );

    camera.lookAt(lookTarget);
  } else {
    camera.position.set(-13, 5, 13);
    camera.lookAt(player.position);
  }

  for (const bubble of bubbles) {
    bubble.position.y += dt * 1.5;

    if (bubble.position.y > 28) {
      bubble.position.y = -13;
    }
  }

  renderer.render(scene, camera);
}

window.addEventListener("resize", () => {
  camera.aspect =
    window.innerWidth / window.innerHeight;

  camera.updateProjectionMatrix();

  renderer.setSize(
    window.innerWidth,
    window.innerHeight
  );
});

animate();
