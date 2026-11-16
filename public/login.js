
/* ===================================
   OCEAN POLLUTION CLEANER
   LOGIN PAGE
=================================== */

// Login Form
const loginForm = document.getElementById("loginForm");

const message = document.getElementById("message");

const loginButton = document.querySelector(".login-btn");

// Password Show / Hide
const passwordInput = document.getElementById("password");

const togglePassword = document.getElementById("togglePassword");

togglePassword.addEventListener("click", () => {

  const isHidden = passwordInput.type === "password";

  passwordInput.type = isHidden ? "text" : "password";

  togglePassword.textContent = isHidden ? "◉" : "◉";

  togglePassword.setAttribute(
    "aria-label",
    isHidden ? "Hide password" : "Show password"
  );

});

// Login Function
loginForm.addEventListener("submit", async (event) => {

  event.preventDefault();

  const username = document
    .getElementById("username")
    .value.trim();

  const password = passwordInput.value;

  message.textContent = "Logging in...";

  loginButton.disabled = true;

  try {

    const response = await fetch("/api/login", {
      method: "POST",

      headers: {
        "Content-Type": "application/json"
      },

      body: JSON.stringify({
        username: username,
        password: password
      })
    });

    const data = await response.json();

    if (response.ok && data.success) {

      sessionStorage.setItem(
        "oceanPlayer",
        data.user.username
      );

      sessionStorage.setItem(
        "oceanUserId",
        String(data.user.id)
      );

      message.style.color = "#70ffb3";

      message.textContent = "Login Successful!";

      setTimeout(() => {
        window.location.href = "home.html";
      }, 700);

    } else {

      message.style.color = "#ffe48d";

      message.textContent =
        data.message || "Invalid username or password";

    }

  } catch (error) {

    console.error("Login Error:", error);

    message.style.color = "#ffb5b5";

    message.textContent =
      "Cannot connect to server. Check Node.js backend.";

  } finally {

    loginButton.disabled = false;

  }

});

/* REGISTER LINK */

document.getElementById("registerLink")
  .addEventListener("click", (event) => {

    event.preventDefault();

    window.location.href = "register.html";

  });

/* ANIMATED BUBBLES */

const bubblesContainer = document.getElementById("bubbles");

for (let i = 0; i < 45; i++) {

  const bubble = document.createElement("span");

  bubble.className = "bubble";

  bubble.style.setProperty(
    "--left",
    `${Math.random() * 100}%`
  );

  bubble.style.setProperty(
    "--size",
    `${8 + Math.random() * 24}px`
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

/* ANIMATED SEA PLANTS */

const plantsContainer = document.getElementById("plants");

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
