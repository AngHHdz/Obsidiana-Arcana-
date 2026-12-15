import { Game } from "./core/Game.js";

const startScreen = document.querySelector("#start-screen");
const startButton = document.querySelector("#start-button");
const startMessage = document.querySelector("#start-message");
let game = null;
let starting = false;

// Inicialización diferida: un error de WebGL ya no impide registrar el botón.
startButton.addEventListener("click", async () => {
  if (starting) return;
  starting = true;
  startButton.disabled = true;
  startButton.textContent = "ABRIENDO EL UMBRAL…";
  if (startMessage) startMessage.textContent = "Preparando el mundo 3D…";

  try {
    if (!game) {
      const root = document.querySelector("#game-root");
      game = new Game(root);
    }
    game.start();
    startScreen.classList.add("hidden");
  } catch (error) {
    console.error("No se pudo iniciar Obsidiana Arcana:", error);
    startButton.disabled = false;
    startButton.textContent = "REINTENTAR";
    if (startMessage) {
      const detail = error?.message || "Error desconocido";
      startMessage.textContent = "No se pudo iniciar el motor 3D. " + detail;
    }
    starting = false;
  }
});

window.addEventListener("beforeunload", () => game?.dispose());
