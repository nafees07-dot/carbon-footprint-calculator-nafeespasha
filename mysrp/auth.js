const modeButtons = document.querySelectorAll("[data-mode]");
const authTitle = document.getElementById("authTitle");
const authSubtitle = document.getElementById("authSubtitle");
const authHelper = document.getElementById("authHelper");
const authSubmit = document.getElementById("authSubmit");
const authForm = document.getElementById("authForm");

let authMode = "signin";

const modeCopy = {
  signin: {
    title: "Sign In to Continue",
    subtitle: "Access your carbon dashboard and keep your emissions records in one refined workspace.",
    helper: "Use your account credentials to continue.",
    button: "Enter Dashboard",
  },
  signup: {
    title: "Create a New Account",
    subtitle: "Start a cleaner, data-driven view of your yearly impact with an elegant onboarding flow.",
    helper: "Your information is stored locally for demo flow and can later map to Spring Boot APIs.",
    button: "Create & Continue",
  },
};

function setMode(mode) {
  authMode = mode;
  modeButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.mode === mode);
  });

  const currentCopy = modeCopy[mode];
  authTitle.textContent = currentCopy.title;
  authSubtitle.textContent = currentCopy.subtitle;
  authHelper.textContent = currentCopy.helper;
  authSubmit.textContent = currentCopy.button;
}

modeButtons.forEach((button) => {
  button.addEventListener("click", () => setMode(button.dataset.mode));
});

authForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const email = document.getElementById("email").value.trim();
  const userId = document.getElementById("userId").value.trim();
  const password = document.getElementById("password").value;

  const userPayload = {
    mode: authMode,
    email,
    userId,
    passwordLength: password.length,
    initials: (userId || email || "CF")
      .replace(/[^a-zA-Z0-9]/g, "")
      .slice(0, 2)
      .toUpperCase(),
    memberSince: new Date().getFullYear(),
  };

  sessionStorage.setItem("carbonUser", JSON.stringify(userPayload));
  window.location.href = "hub.html";
});

setMode(authMode);
