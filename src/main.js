import "./styles.css";
const startScreen = document.querySelector("#start-screen");
const startButton = document.querySelector("#start-button");
const startMessage = document.querySelector("#start-message");
let game = null;
let starting = false;

// Carga el motor solo después del toque. Así los fallos de importación también
// se capturan y se muestran en la pantalla inicial, en lugar de dejar un botón inerte.
startButton?.addEventListener("click", async () => {
  if (starting) return;
  starting = true;
  startButton.disabled = true;
  startButton.textContent = "ABRIENDO EL UMBRAL…";
  if (startMessage) startMessage.textContent = "Cargando el motor 3D…";

  try {
    if (!game) {
      const { Game } = await import("./core/Game.js");
      if (startMessage) startMessage.textContent = "Construyendo el santuario…";
      game = new Game(document.querySelector("#game-root"));
    }
    game.start();
    startScreen?.classList.add("hidden");
  } catch (error) {
    console.error("No se pudo iniciar Obsidiana Arcana:", error);
    startButton.disabled = false;
    startButton.textContent = "REINTENTAR";
    if (startMessage) {
      startMessage.textContent = "Error al iniciar: " + (error?.message || String(error));
    }
    starting = false;
  }
});

window.addEventListener("beforeunload", () => game?.dispose());
