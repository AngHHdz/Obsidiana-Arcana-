import { Game } from "./core/Game.js";
import "./styles.css";

const game = new Game(document.querySelector("#game-root"));
document.querySelector("#start-button").addEventListener("click", () => {
  document.querySelector("#start-screen").classList.add("hidden");
  game.start();
});
window.addEventListener("beforeunload", () => game.dispose());