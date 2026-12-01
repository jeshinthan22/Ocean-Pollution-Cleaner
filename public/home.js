
/* ======================================
   OCEAN POLLUTION CLEANER
   HOME PAGE
====================================== */

let authenticatedPlayerName = "";

fetch("/api/session", { cache: "no-store" })
  .then(async response => {
    if (response.status === 401) {
      window.location.replace("login.html");
      return null;
    }

    if (!response.ok) {
      throw new Error("Unable to verify login session");
    }

    return response.json();
  })
  .then(data => {
    if (!data) return;

    authenticatedPlayerName = data.user.username;
    document.getElementById("playerName").textContent =
      authenticatedPlayerName;
    document.getElementById("navUsername").textContent =
      authenticatedPlayerName;
  })
  .catch(error => {
    console.error("Session check failed:", error);
  });

/* PLAY GAME */

document.getElementById("playBtn")
  .addEventListener("click", () => {
    window.location.href = "oceans.html";
  });

/* LOGOUT */

document.getElementById("logoutBtn")
  .addEventListener("click", async () => {
    try {
      const response = await fetch("/api/logout", {
        method: "POST"
      });

      if (!response.ok) {
        throw new Error("Logout request failed");
      }

      window.location.replace("login.html");
    } catch (error) {
      console.error("Logout failed:", error);
      alert("Could not log out. Please try again.");
    }
  });

/* HOW TO PLAY MODAL */

const modal = document.getElementById("howToPlayModal");

const howToPlayBtn =
  document.getElementById("howToPlayBtn");

const closeModal =
  document.getElementById("closeModal");

howToPlayBtn.addEventListener("click", () => {
  modal.hidden = false;
  closeModal.focus();
});

closeModal.addEventListener("click", () => {
  modal.hidden = true;
  howToPlayBtn.focus();
});

modal.addEventListener("click", (event) => {
  if (event.target === modal) {
    modal.hidden = true;
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !modal.hidden) {
    modal.hidden = true;
    howToPlayBtn.focus();
  }
});

document.getElementById("modalPlayBtn")
  .addEventListener("click", () => {
    window.location.href = "game.html";
  });

/* ANIMATED BUBBLES */

const bubblesContainer =
  document.getElementById("bubbles");

for (let i = 0; i < 55; i++) {

  const bubble = document.createElement("span");

  bubble.className = "bubble";

  bubble.style.setProperty(
    "--left",
    `${Math.random() * 100}%`
  );

  bubble.style.setProperty(
    "--size",
    `${8 + Math.random() * 25}px`
  );

  bubble.style.setProperty(
    "--duration",
    `${8 + Math.random() * 14}s`
  );

  bubble.style.setProperty(
    "--delay",
    `${-Math.random() * 20}s`
  );

  bubblesContainer.appendChild(bubble);
}

/* ANIMATED OCEAN PLANTS */

const plantsContainer =
  document.getElementById("plants");

const plantIcons = [
  "🌿", "🪸", "🌱", "🌾", "🪸",
  "🌿", "🌱", "🪸", "🌿", "🌱",
  "🪸", "🌿", "🌾", "🪸", "🌱",
  "🌿", "🪸", "🌱", "🌿", "🪸",
  "🌾", "🌱", "🪸", "🌿", "🌱"
];

plantIcons.forEach((icon, index) => {

  const plant = document.createElement("span");

  plant.className = "plant";
  plant.textContent = icon;

  plant.style.setProperty(
    "--size",
    `${30 + (index % 4) * 10}px`
  );

  plant.style.setProperty(
    "--duration",
    `${2 + (index % 5) * 0.4}s`
  );

  plantsContainer.appendChild(plant);
});


// ==========================================
// LEADERBOARD + MY PROFILE
// ==========================================

(() => {
  const $stats = id => document.getElementById(id);

  const leaderboardModal = $stats("leaderboardModal");
  const profileModal = $stats("profileModal");

  function openStatsModal(modal) {
    modal.hidden = false;
  }

  function closeStatsModal(modal) {
    modal.hidden = true;
  }

  function getPlayerName() {
    return authenticatedPlayerName;
  }

  // LEADERBOARD

  async function loadLeaderboard() {
    const tbody = $stats("leaderboardBody");

    tbody.replaceChildren();

    const loadingRow = tbody.insertRow();
    const loadingCell = loadingRow.insertCell();
    loadingCell.colSpan = 4;
    loadingCell.textContent = "Loading leaderboard...";

    try {
      const response = await fetch(
        "/api/scores",
        { cache: "no-store" }
      );

      if (!response.ok) {
        throw new Error("Unable to load scores");
      }

      const data = await response.json();

      if (!data.success || !Array.isArray(data.scores)) {
        throw new Error("Invalid scores response");
      }

      // Best score per player
      const bestPlayers = new Map();

      for (const item of data.scores) {
        const name = String(item.name || "Guest");
        const score = Number(item.score) || 0;
        const treasure = Number(item.treasure_box) || 0;

        const previous = bestPlayers.get(name);

        if (!previous || score > previous.score) {
          bestPlayers.set(name, {
            name,
            score,
            treasure
          });
        }
      }

      const topPlayers = [...bestPlayers.values()]
        .sort((a, b) => b.score - a.score)
        .slice(0, 10);

      tbody.replaceChildren();

      if (topPlayers.length === 0) {
        const row = tbody.insertRow();
        const cell = row.insertCell();

        cell.colSpan = 4;
        cell.textContent = "No scores yet. Play the game!";
        return;
      }

      const medals = ["🥇", "🥈", "🥉"];

      topPlayers.forEach((player, index) => {
        const row = tbody.insertRow();

        const rank = row.insertCell();
        const name = row.insertCell();
        const score = row.insertCell();
        const treasure = row.insertCell();

        rank.textContent = medals[index] || `#${index + 1}`;
        name.textContent = player.name;
        score.textContent = player.score;
        treasure.textContent = player.treasure;
      });

    } catch (error) {
      tbody.replaceChildren();

      const row = tbody.insertRow();
      const cell = row.insertCell();

      cell.colSpan = 4;
      cell.textContent = "Could not load leaderboard.";

      console.error(error);
    }
  }

  $stats("leaderboardBtn").addEventListener(
    "click",
    () => {
      openStatsModal(leaderboardModal);
      loadLeaderboard();
    }
  );

  $stats("refreshLeaderboard").addEventListener(
    "click",
    loadLeaderboard
  );

  $stats("closeLeaderboard").addEventListener(
    "click",
    () => closeStatsModal(leaderboardModal)
  );

  // ========================================
  // MY PROFILE
  // ========================================

  async function loadProfile() {
    const username = getPlayerName();

    $stats("profileUsername").textContent = username;

    $stats("profileBestScore").textContent = "0";
    $stats("profileGames").textContent = "0";
    $stats("profileTreasures").textContent = "0";
    $stats("profileTotalScore").textContent = "0";
    $stats("profileMessage").textContent = "Loading...";

    try {
      const response = await fetch(
        "/api/scores",
        { cache: "no-store" }
      );

      if (!response.ok) {
        throw new Error("Unable to load profile");
      }

      const data = await response.json();

      if (!data.success || !Array.isArray(data.scores)) {
        throw new Error("Invalid scores response");
      }

      const myScores = data.scores.filter(item =>
        String(item.name || "").toLowerCase() ===
        username.toLowerCase()
      );

      const gamesPlayed = myScores.length;

      const bestScore = myScores.reduce(
        (max, item) =>
          Math.max(max, Number(item.score) || 0),
        0
      );

      const totalScore = myScores.reduce(
        (total, item) =>
          total + (Number(item.score) || 0),
        0
      );

      const totalTreasures = myScores.reduce(
        (total, item) =>
          total + (Number(item.treasure_box) || 0),
        0
      );

      $stats("profileBestScore").textContent = bestScore;
      $stats("profileGames").textContent = gamesPlayed;
      $stats("profileTreasures").textContent = totalTreasures;
      $stats("profileTotalScore").textContent = totalScore;

      $stats("profileMessage").textContent =
        gamesPlayed === 0
          ? "Play your first game to see your stats!"
          : "Keep cleaning the ocean! 🌊";

    } catch (error) {
      console.error(error);

      $stats("profileMessage").textContent =
        "Could not load your profile stats.";
    }
  }

  $stats("profileBtn").addEventListener(
    "click",
    () => {
      openStatsModal(profileModal);
      loadProfile();
    }
  );

  $stats("closeProfile").addEventListener(
    "click",
    () => closeStatsModal(profileModal)
  );

  $stats("profilePlayBtn").addEventListener(
    "click",
    () => {
      window.location.href = "game.html";
    }
  );

  // Close popup when clicking outside
  for (const modal of [
    leaderboardModal,
    profileModal
  ]) {
    modal.addEventListener("click", event => {
      if (event.target === modal) {
        closeStatsModal(modal);
      }
    });
  }

  // Escape key closes popup
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      closeStatsModal(leaderboardModal);
      closeStatsModal(profileModal);
    }
  });

})();