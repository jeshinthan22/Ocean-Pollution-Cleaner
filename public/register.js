
const registerForm = document.getElementById("registerForm");
const message = document.getElementById("message");

registerForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const username = document
    .getElementById("username").value.trim();

  const email = document
    .getElementById("email").value.trim();

  const password = document
    .getElementById("password").value;

  const confirmPassword = document
    .getElementById("confirmPassword").value;

  if (password !== confirmPassword) {
    message.style.color = "#ffb5b5";
    message.textContent = "Passwords do not match!";
    return;
  }

  if (password.length < 8) {
    message.style.color = "#ffb5b5";
    message.textContent =
      "Password must contain at least 8 characters.";
    return;
  }

  const button = registerForm.querySelector(
    "button[type='submit']"
  );

  button.disabled = true;
  message.textContent = "Creating account...";

  try {
    const response = await fetch("/api/register", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        username,
        email,
        password
      })
    });

    const data = await response.json();

    if (response.ok && data.success) {
      message.style.color = "#70ffb3";
      message.textContent =
        "Registration Successful! Redirecting to Login...";

      registerForm.reset();

      setTimeout(() => {
        window.location.href = "login.html";
      }, 1500);

    } else {
      message.style.color = "#ffb5b5";
      message.textContent =
        data.message || "Registration failed!";
    }

  } catch (error) {
    console.error(error);
    message.style.color = "#ffb5b5";
    message.textContent =
      "Server connection failed!";
  } finally {
    button.disabled = false;
  }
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
  "🌿", "🪸", "🌱", "🌿", "🪸"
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
