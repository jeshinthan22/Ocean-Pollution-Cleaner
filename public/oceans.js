
const oceanCards = document.querySelectorAll(".ocean-card");

const bubblesContainer = document.getElementById("bubbles");

for (let i = 0; i < 35; i++) {
  const bubble = document.createElement("span");

  bubble.className = "bubble";
  bubble.style.setProperty("--left", `${Math.random() * 100}%`);
  bubble.style.setProperty("--size", `${8 + Math.random() * 22}px`);
  bubble.style.setProperty("--duration", `${8 + Math.random() * 14}s`);
  bubble.style.setProperty("--delay", `${-Math.random() * 20}s`);

  bubblesContainer.appendChild(bubble);
}

const plantsContainer = document.getElementById("plants");
const plantIcons = ["🌿", "🪸", "🌱", "🌾", "🪸", "🌿", "🌱", "🪸", "🌿", "🌱", "🪸", "🌿", "🌾", "🪸", "🌱", "🌿", "🪸", "🌱", "🌿", "🪸"];

plantIcons.forEach((icon, index) => {
  const plant = document.createElement("span");

  plant.className = "plant";
  plant.textContent = icon;
  plant.style.setProperty("--size", `${30 + (index % 4) * 10}px`);
  plant.style.setProperty("--duration", `${2 + (index % 5) * 0.4}s`);

  plantsContainer.appendChild(plant);
});

oceanCards.forEach((card) => {
  card.addEventListener("click", () => {
    const selectedOcean = card.dataset.ocean;

    sessionStorage.setItem("selectedOcean", selectedOcean);

    window.location.href =
      "game.html?ocean=" + encodeURIComponent(selectedOcean);
  });
});
