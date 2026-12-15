export class HUD {
  constructor(player, combat) { this.player = player; this.combat = combat; }
  update() {
    const hp = Math.round(this.player.hp), mana = Math.round(this.player.mana);
    document.querySelector("#hp-value").textContent = `${hp} / 100`;
    document.querySelector("#mana-value").textContent = `${mana} / 100`;
    document.querySelector("#hp-meter").style.width = hp + "%";
    document.querySelector("#mana-meter").style.width = mana + "%";
    document.querySelectorAll(".spell").forEach((el, i) => el.classList.toggle("active", i+1 === this.player.selectedSpell));
  }
}