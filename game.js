const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const startScreen = document.getElementById("startScreen");
const endScreen = document.getElementById("endScreen");
const pauseScreen = document.getElementById("pauseScreen");
const winnerText = document.getElementById("winnerText");
const characterSelect = document.getElementById("characterSelect");
const mapSelect = document.getElementById("mapSelect");
const inGameControls = document.getElementById("inGameControls");
const playerOneGameControls = document.getElementById("playerOneGameControls");
const playerTwoGameControls = document.getElementById("playerTwoGameControls");
const controlsCard = document.getElementById("controlsCard");
const fighterGrid = document.getElementById("fighterGrid");
const mapGrid = document.getElementById("mapGrid");
const parryHint = document.getElementById("parryHint");
const selectingLabel = document.getElementById("selectingLabel");
const playerPickName = document.getElementById("playerPickName");
const opponentPickName = document.getElementById("opponentPickName");
const opponentPickRole = document.getElementById("opponentPickRole");

const fighterRoster = [
  {
    id: "ryuji", name: "RYUJI", title: "THE RED COMET",
    description: "A balanced brawler who turns clean hits into explosive pressure.",
    specialName: "Flame Wave", specialDescription: "A long-range burst of fire.",
    specialStyle: "wave", abilityName: "Rising Ember",
    abilityDescription: "A rising strike that catches close rivals.",
    abilityStyle: "rising",
    primary: "#d84b73", accent: "#ffca62", dark: "#2d173e", skin: "#d89b74",
    hairStyle: "spikes", outfitStyle: "gi"
  },
  {
    id: "kaze", name: "KAZE", title: "THE BLUE TEMPEST",
    description: "A nimble counter-fighter built around quick movement and reach.",
    specialName: "Gale Cutter", specialDescription: "A sweeping gust with extra reach.",
    specialStyle: "gale", abilityName: "Wind Step",
    abilityDescription: "A quick forward dash with a sharp strike.",
    abilityStyle: "wind",
    primary: "#277eaa", accent: "#70ebda", dark: "#13264d", skin: "#c78c68",
    hairStyle: "topknot", outfitStyle: "gi"
  },
  {
    id: "volt", name: "VOLT", title: "THE NEON STORM",
    description: "A high-speed tech fighter with a dash and a stunning arc pulse.",
    specialName: "Thunder Dash", specialDescription: "A lightning-fast charging strike.",
    specialStyle: "dash", abilityName: "Arc Pulse",
    abilityDescription: "A close-range electric burst that stuns.",
    abilityStyle: "pulse",
    primary: "#7651bd", accent: "#78f7ed", dark: "#211641", skin: "#c98f71",
    hairStyle: "crest", outfitStyle: "tech"
  }
];
const arenas = [
  {
    id: "rooftop",
    name: "NEON ROOFTOP",
    description: "Periodic crosswinds push both fighters across the rooftop.",
    className: "rooftop",
    accent: "#45e2d6"
  },
  {
    id: "dojo",
    name: "EMBER DOJO",
    description: "Floor embers flare in marked zones. Jump or block to avoid them.",
    className: "dojo",
    accent: "#ffad53"
  }
];

let width = 1280;
let height = 720;
let running = false;
let gameOver = false;
let paused = false;
let gameMode = "ai";
let selectionSlot = "player";
let selectedArena = "rooftop";
const selectedCharacters = { player: "ryuji", opponent: "kaze" };
let lastTime = 0;
let roundTimer = 99;
let timerAccumulator = 0;
let screenShake = 0;
let flash = 0;
const mapHazard = {
  phase: "idle",
  phaseTime: 0,
  direction: 1,
  zoneX: 640,
  hitPlayer: false,
  hitEnemy: false
};

const keys = {};
const particles = [];
const stars = [];
const playerOneBindings = {
  left: "a", right: "d", jump: "w", block: "s",
  punch: "j", kick: "k", special: "l", ability: "e"
};
const playerTwoBindings = {
  left: "arrowleft", right: "arrowright", jump: "arrowup", block: "arrowdown",
  punch: "u", kick: "i", special: "o", ability: "p"
};

function controlsMarkup(bindings, includeLabel = false, label = "") {
  const key = name => `<kbd>${bindings[name] === "arrowleft" ? "←"
    : bindings[name] === "arrowright" ? "→"
    : bindings[name] === "arrowup" ? "↑"
    : bindings[name] === "arrowdown" ? "↓"
    : bindings[name].toUpperCase()}</kbd>`;
  const labelMarkup = includeLabel ? `<strong class="control-set-label">${label}</strong>` : "";
  return `${labelMarkup}
    <span><strong>MOVE</strong>${key("left")}${key("right")}</span>
    <span><strong>JUMP</strong>${key("jump")}</span>
    <span><strong>BLOCK</strong>${key("block")}</span>
    <span><strong>PUNCH</strong>${key("punch")}</span>
    <span><strong>KICK</strong>${key("kick")}</span>
    <span><strong>SPECIAL</strong>${key("special")}</span>
    <span><strong>SKILL</strong>${key("ability")}</span>`;
}

function updateModeDisplay() {
  const twoPlayer = gameMode === "twoPlayer";
  document.querySelectorAll(".mode-button").forEach(button => {
    const selected = button.dataset.mode === gameMode;
    button.classList.toggle("selected", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
  controlsCard.innerHTML = twoPlayer
    ? `<div class="control-set">${controlsMarkup(playerOneBindings, true, "PLAYER 1")}</div>
       <div class="control-set">${controlsMarkup(playerTwoBindings, true, "PLAYER 2")}</div>`
    : `<div class="control-set">${controlsMarkup(playerOneBindings)}</div>`;
  playerOneGameControls.innerHTML = controlsMarkup(playerOneBindings);
  playerTwoGameControls.innerHTML = controlsMarkup(playerTwoBindings);
  playerTwoGameControls.classList.toggle("hidden", !twoPlayer);
  inGameControls.setAttribute("aria-label", twoPlayer ? "Two-player game controls" : "Game controls");
  parryHint.textContent = twoPlayer
    ? `PERFECT PARRY: TAP ${playerOneBindings.block.toUpperCase()} OR ${playerTwoBindings.block === "arrowdown" ? "↓" : playerTwoBindings.block.toUpperCase()} JUST BEFORE IMPACT`
    : `PERFECT PARRY: TAP ${playerOneBindings.block.toUpperCase()} JUST BEFORE IMPACT`;
}

function updateCharacterSelect() {
  const opponentTab = document.querySelector('[data-slot="opponent"]');
  opponentTab.textContent = gameMode === "ai" ? "CPU" : "PLAYER 2";
  opponentPickRole.textContent = gameMode === "ai" ? "CPU" : "PLAYER 2";
  document.querySelectorAll(".slot-button").forEach(button => {
    button.classList.toggle("selected", button.dataset.slot === selectionSlot);
  });
  selectingLabel.textContent = selectionSlot === "player"
    ? "SELECTING PLAYER 1"
    : `SELECTING ${gameMode === "ai" ? "CPU" : "PLAYER 2"}`;
  playerPickName.textContent = fighterRoster.find(f => f.id === selectedCharacters.player).name;
  opponentPickName.textContent = fighterRoster.find(f => f.id === selectedCharacters.opponent).name;

  fighterGrid.innerHTML = fighterRoster.map(fighter => {
    const isSelected = selectedCharacters[selectionSlot] === fighter.id;
    return `<button class="fighter-card${isSelected ? " selected" : ""}" data-character="${fighter.id}"
        style="--fighter-color:${fighter.primary};--fighter-accent:${fighter.accent};--fighter-dark:${fighter.dark}">
      <div class="fighter-portrait"><span class="portrait-band"></span></div>
      <h3>${fighter.name}</h3>
      <div class="fighter-title">${fighter.title}</div>
      <p>${fighter.description}</p>
      <div class="fighter-moves">
        <span><strong>SPECIAL · ${fighter.specialName}</strong> — ${fighter.specialDescription}</span>
        <span><strong>SKILL · ${fighter.abilityName}</strong> — ${fighter.abilityDescription}</span>
      </div>
    </button>`;
  }).join("");

  fighterGrid.querySelectorAll(".fighter-card").forEach(card => {
    card.addEventListener("click", () => {
      selectedCharacters[selectionSlot] = card.dataset.character;
      updateCharacterSelect();
      updateModeDisplay();
    });
  });
}

function updateMapSelect() {
  mapGrid.innerHTML = arenas.map(arena => `
    <button class="map-card${selectedArena === arena.id ? " selected" : ""}"
      data-map="${arena.id}" style="--map-accent:${arena.accent}"
      aria-pressed="${selectedArena === arena.id}">
      <div class="map-art ${arena.className}" aria-hidden="true"></div>
      <h3>${arena.name}</h3>
      <p>${arena.description}</p>
    </button>`).join("");

  mapGrid.querySelectorAll(".map-card").forEach(card => {
    card.addEventListener("click", () => {
      selectedArena = card.dataset.map;
      updateMapSelect();
    });
  });
}

for (let i = 0; i < 38; i++) {
  stars.push({
    x: Math.random(),
    y: Math.random() * 0.48,
    r: Math.random() * 1.5 + 0.4,
    a: Math.random() * 0.7 + 0.3
  });
}

function resize() {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  ctx.setTransform(dpr * rect.width / 1280, 0, 0, dpr * rect.height / 720, 0, 0);
  width = 1280;
  height = 720;
}

class Fighter {
  constructor(data) {
    Object.assign(this, data);
    this.w = 92;
    this.h = 210;
    this.vx = 0;
    this.vy = 0;
    this.grounded = true;
    this.health = 100;
    this.energy = 0;
    this.facing = data.facing;
    this.action = "idle";
    this.actionTime = 0;
    this.actionDuration = 0;
    this.hitstun = 0;
    this.hitstunDuration = 0;
    this.blocking = false;
    this.blockAge = Infinity;
    this.parryFlash = 0;
    this.fourthHitFlash = 0;
    this.hitsLanded = 0;
    this.abilityCooldown = 0;
  }

  get feet() { return this.y + this.h; }
  get centerX() { return this.x + this.w / 2; }

  update(dt) {
    this.actionTime = Math.max(0, this.actionTime - dt);
    this.hitstun = Math.max(0, this.hitstun - dt);
    this.abilityCooldown = Math.max(0, this.abilityCooldown - dt);
    this.parryFlash = Math.max(0, this.parryFlash - dt);
    this.fourthHitFlash = Math.max(0, this.fourthHitFlash - dt);
    if (this.blocking) this.blockAge += dt;
    if (this.actionTime === 0 && this.hitstun === 0) this.action = "idle";

    this.vy += 1550 * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    if (this.y + this.h >= 590) {
      this.y = 590 - this.h;
      this.vy = 0;
      this.grounded = true;
    }

    this.x = Math.max(100, Math.min(1088 - this.w, this.x));
    this.vx *= Math.pow(0.001, dt);
  }

  move(direction) {
    if (this.hitstun > 0) return;
    this.vx = direction * 330;
  }

  jump() {
    if (this.grounded && this.hitstun <= 0) {
      this.vy = -680;
      this.grounded = false;
      this.action = "jump";
      this.actionTime = 0.35;
      this.actionDuration = 0.35;
    }
  }

  punch() { this.attack("punch", 0.28, 7, 48, 210); }
  kick() { this.attack("kick", 0.38, 10, 66, 285); }
  special() {
    if (this.energy < 40 || this.hitstun > 0) return;
    this.energy -= 40;
    if (this.specialStyle === "dash") {
      this.attack("dash", 0.48, 18, 125, 480);
      this.vx = this.facing * 680;
    } else if (this.specialStyle === "gale") {
      this.attack("gale", 0.54, 15, 142, 360);
    } else {
      this.attack("special", 0.62, 16, 110, 410);
    }
  }

  ability() {
    if (this.energy < 25 || this.abilityCooldown > 0 || this.hitstun > 0) return;
    this.energy -= 25;
    this.abilityCooldown = 3.5;
    if (this.abilityStyle === "wind") {
      this.attack("wind", 0.45, 10, 135, 300);
      this.vx = this.facing * 460;
    } else if (this.abilityStyle === "pulse") {
      this.attack("pulse", 0.5, 10, 185, 180);
    } else {
      this.attack("rising", 0.48, 12, 86, 320);
      this.vy = -260;
      this.grounded = false;
    }
  }

  attack(type, duration, damage, reach, knockback) {
    if (this.hitstun > 0 || ["special", "dash", "gale", "wind", "pulse", "rising"].includes(this.action)) return;
    this.action = type;
    this.actionTime = duration;
    this.actionDuration = duration;
    this.attackData = { damage, reach, knockback, done: false };
  }

  block(value, canParry = true) {
    const shouldBlock = value && this.grounded && this.hitstun <= 0;
    if (shouldBlock && !this.blocking) this.blockAge = canParry ? 0 : Infinity;
    if (!shouldBlock) this.blockAge = Infinity;
    this.blocking = shouldBlock;
  }

  draw(time) {
    ctx.save();
    ctx.translate(this.centerX, this.feet);
    ctx.scale(this.facing, 1);
    ctx.translate(-this.w / 2, -this.h);

    const moving = this.grounded && Math.abs(this.vx) > 20 && !this.blocking;
    const walkPhase = time * 11;
    const breathing = Math.sin(time * 3.2);
    const progress = this.actionDuration > 0
      ? Math.max(0, Math.min(1, 1 - this.actionTime / this.actionDuration))
      : 0;
    const strike = Math.sin(progress * Math.PI);
    const punchDrive = this.action === "punch" ? strike : 0;
    const kickDrive = this.action === "kick" ? strike : 0;
    const specialDrive = ["special", "dash", "gale", "wind", "pulse", "rising"].includes(this.action)
      ? strike : 0;
    const rushDrive = ["dash", "wind"].includes(this.action) ? strike : 0;
    const galeDrive = this.action === "gale" ? strike : 0;
    const pulseDrive = this.action === "pulse" ? strike : 0;
    const hitProgress = this.hitstunDuration > 0
      ? Math.max(0, Math.min(1, 1 - this.hitstun / this.hitstunDuration))
      : 0;
    const recoil = this.hitstun > 0 ? Math.sin(hitProgress * Math.PI) : 0;
    const bob = moving ? Math.abs(Math.sin(walkPhase)) * 4 : breathing * 1.5;
    const stride = moving ? Math.sin(walkPhase) * 11 : 0;

    ctx.translate(punchDrive * 10 + rushDrive * 8 - recoil * 5, bob);
    ctx.translate(46, 110);
    ctx.rotate(-punchDrive * 0.08 + kickDrive * 0.12 + galeDrive * 0.38 + recoil * 0.18);
    ctx.translate(-46, -110);

    ctx.globalAlpha = this.hitstun > 0 ? 0.72 : 1;

    // Cape or shoulder aura
    ctx.fillStyle = this.accent;
    ctx.globalAlpha *= 0.16;
    ctx.beginPath();
    ctx.ellipse(46, 115, 90, 125, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = this.hitstun > 0 ? 0.72 : 1;

    const crouch = this.blocking ? 14 : 0;
    const beltSway = Math.sin(time * 7) * (moving ? 5 : 2);

    ctx.save();
    ctx.globalAlpha *= 0.3;
    ctx.fillStyle = "#080716";
    ctx.beginPath();
    ctx.ellipse(47, 205, this.grounded ? 43 : 32, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Footwork and the active kicking leg
    ctx.fillStyle = this.dark;
    ctx.strokeStyle = this.dark;
    ctx.lineWidth = 21;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(34, 151 + crouch);
    ctx.lineTo(31 - stride * 0.55, 181);
    ctx.lineTo(22 - stride, 198);
    ctx.stroke();
    if (this.action === "kick") {
      ctx.beginPath();
      ctx.moveTo(61, 151 + crouch);
      ctx.lineTo(66 + kickDrive * 17, 179 - kickDrive * 9);
      ctx.lineTo(79 + kickDrive * 50, 196 - kickDrive * 21);
      ctx.stroke();
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(79 + kickDrive * 50, 196 - kickDrive * 21);
      ctx.lineTo(94 + kickDrive * 48, 196 - kickDrive * 21);
      ctx.stroke();
    } else if (!this.grounded) {
      ctx.beginPath();
      ctx.moveTo(61, 151);
      ctx.lineTo(75, 171);
      ctx.lineTo(63, 182);
      ctx.stroke();
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(63, 182);
      ctx.lineTo(76, 182);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(61, 151 + crouch);
      ctx.lineTo(64 + stride * 0.55, 181);
      ctx.lineTo(75 + stride, 198);
      ctx.stroke();
    }
    ctx.strokeStyle = this.accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(13 - stride, 193);
    ctx.lineTo(25 - stride, 196);
    ctx.moveTo(69 + stride, 193);
    ctx.lineTo(81 + stride, 196);
    ctx.stroke();

    // Rear arm and gi sleeve
    ctx.lineCap = "round";
    ctx.strokeStyle = this.primary;
    ctx.lineWidth = 25;
    ctx.beginPath();
    ctx.moveTo(31, 96 + crouch);
    ctx.lineTo(22, 116 + crouch);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,245,220,.65)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(17, 112 + crouch);
    ctx.lineTo(28, 118 + crouch);
    ctx.stroke();
    ctx.strokeStyle = this.skin;
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.moveTo(22, 116 + crouch);
    ctx.lineTo(9, 139 + crouch);
    ctx.stroke();
    ctx.fillStyle = this.accent;
    ctx.beginPath();
    ctx.arc(8, 141 + crouch, 10, 0, Math.PI * 2);
    ctx.fill();

    // Torso
    ctx.fillStyle = this.primary;
    ctx.beginPath();
    ctx.moveTo(25, 82 + crouch + breathing);
    ctx.quadraticCurveTo(46, 68 + crouch + breathing, 68, 82 + crouch + breathing);
    ctx.lineTo(80, 155 + crouch);
    ctx.lineTo(18, 155 + crouch);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = this.dark;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Distinct gi folds or Volt's segmented chest armor
    ctx.lineJoin = "round";
    if (this.outfitStyle === "tech") {
      ctx.fillStyle = this.dark;
      ctx.beginPath();
      ctx.moveTo(26, 84 + crouch);
      ctx.lineTo(69, 84 + crouch);
      ctx.lineTo(63, 117 + crouch);
      ctx.lineTo(46, 128 + crouch);
      ctx.lineTo(29, 117 + crouch);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = this.accent;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = this.accent;
      ctx.globalAlpha = 0.9;
      ctx.fillRect(42, 91 + crouch, 9, 23);
      ctx.fillRect(33, 117 + crouch, 27, 3);
      ctx.globalAlpha = this.hitstun > 0 ? 0.72 : 1;
    } else {
      ctx.strokeStyle = "rgba(255,245,220,.78)";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(28, 82 + crouch);
      ctx.lineTo(45, 105 + crouch);
      ctx.lineTo(58, 82 + crouch);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(20,12,35,.28)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(33, 113 + crouch);
    ctx.lineTo(28, 139 + crouch);
    ctx.moveTo(62, 111 + crouch);
    ctx.lineTo(69, 139 + crouch);
    ctx.stroke();

    // Belt
    ctx.fillStyle = this.dark;
    ctx.fillRect(20, 148 + crouch, 58, 10);
    ctx.fillStyle = this.accent;
    ctx.fillRect(20, 148 + crouch, 58, 5);
    ctx.beginPath();
    ctx.moveTo(48, 153 + crouch);
    ctx.lineTo(58, 160 + crouch);
    ctx.lineTo(49, 171 + crouch + beltSway);
    ctx.lineTo(41, 160 + crouch);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(49, 157 + crouch);
    ctx.lineTo(49, 165 + crouch + beltSway);
    ctx.stroke();

    // Head
    const skinGradient = ctx.createLinearGradient(25, 50, 76, 80);
    skinGradient.addColorStop(0, "rgba(255,232,196,.95)");
    skinGradient.addColorStop(0.5, this.skin);
    skinGradient.addColorStop(1, "rgba(100,50,48,.85)");
    ctx.fillStyle = skinGradient;
    ctx.beginPath();
    ctx.ellipse(49, 58 + crouch, 28, 31, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = this.dark;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Ear, nose, jaw shadow, and expression
    ctx.fillStyle = this.skin;
    ctx.beginPath();
    ctx.ellipse(24, 64 + crouch, 6, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(83,43,51,.24)";
    ctx.beginPath();
    ctx.ellipse(64, 75 + crouch, 10, 8, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(83,43,51,.7)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(72, 66 + crouch);
    ctx.lineTo(76, 70 + crouch);
    ctx.lineTo(71, 72 + crouch);
    ctx.moveTo(60, 82 + crouch);
    ctx.quadraticCurveTo(67, 86 + crouch, 72, 81 + crouch);
    ctx.stroke();

    // Hair / headband
    ctx.fillStyle = this.dark;
    ctx.strokeStyle = this.dark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (this.hairStyle === "topknot") {
      ctx.moveTo(21, 54 + crouch);
      ctx.quadraticCurveTo(20, 21 + crouch, 47, 27 + crouch);
      ctx.quadraticCurveTo(69, 23 + crouch, 78, 52 + crouch);
      ctx.lineTo(68, 47 + crouch);
      ctx.lineTo(64, 58 + crouch);
      ctx.lineTo(54, 44 + crouch);
      ctx.lineTo(42, 56 + crouch);
      ctx.lineTo(32, 43 + crouch);
      ctx.lineTo(26, 58 + crouch);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(52, 23 + crouch, 11, 14, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (this.hairStyle === "crest") {
      ctx.moveTo(21, 51 + crouch);
      ctx.quadraticCurveTo(22, 23 + crouch, 48, 25 + crouch);
      ctx.lineTo(39, 9 + crouch);
      ctx.lineTo(58, 24 + crouch);
      ctx.lineTo(75, 15 + crouch);
      ctx.lineTo(70, 38 + crouch);
      ctx.quadraticCurveTo(82, 45 + crouch, 77, 56 + crouch);
      ctx.lineTo(65, 48 + crouch);
      ctx.lineTo(58, 59 + crouch);
      ctx.lineTo(48, 46 + crouch);
      ctx.lineTo(37, 57 + crouch);
      ctx.lineTo(29, 44 + crouch);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.moveTo(20, 49 + crouch);
      ctx.quadraticCurveTo(25, 17 + crouch, 55, 24 + crouch);
      ctx.quadraticCurveTo(79, 28 + crouch, 78, 54 + crouch);
      ctx.lineTo(69, 43 + crouch);
      ctx.lineTo(65, 58 + crouch);
      ctx.lineTo(56, 43 + crouch);
      ctx.lineTo(46, 57 + crouch);
      ctx.lineTo(38, 41 + crouch);
      ctx.lineTo(28, 56 + crouch);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Wind-swept headband with trailing ties
    ctx.fillStyle = this.accent;
    ctx.beginPath();
    ctx.moveTo(22, 43 + crouch);
    ctx.quadraticCurveTo(47, 34 + crouch, 75, 43 + crouch);
    ctx.lineTo(74, 50 + crouch);
    ctx.quadraticCurveTo(48, 42 + crouch, 23, 51 + crouch);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = this.dark;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(25, 47 + crouch);
    ctx.quadraticCurveTo(11, 42 + Math.sin(time * 8) * 3, -3, 49 + Math.sin(time * 8) * 5);
    ctx.lineTo(5, 57 + Math.sin(time * 8) * 5);
    ctx.quadraticCurveTo(16, 51 + Math.sin(time * 8) * 3, 25, 51 + crouch);
    ctx.closePath();
    ctx.fill();

    // Eye
    ctx.fillStyle = "#fdf7cb";
    ctx.fillRect(57, 55 + crouch, 12, 5);
    ctx.fillStyle = "#ffb32c";
    ctx.fillRect(63, 55 + crouch, 5, 5);
    ctx.strokeStyle = this.dark;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(56, 51 + crouch);
    ctx.lineTo(71, 52 + crouch);
    ctx.stroke();

    // Front arm
    let armAngle = -0.15;
    let armReach = 48;
    if (this.action === "punch") { armAngle = -0.05; armReach = 46 + punchDrive * 59; }
    if (["special", "dash", "gale", "wind"].includes(this.action)) {
      armAngle = this.action === "gale" ? -0.3 + galeDrive * 0.5 : -0.05;
      armReach = 46 + specialDrive * 62;
    }
    if (this.action === "pulse") { armAngle = -0.2; armReach = 50 + pulseDrive * 25; }
    if (this.action === "rising") { armAngle = -1.05; armReach = 56 + specialDrive * 18; }
    if (this.action === "kick") { armAngle = -0.55; armReach = 40; }
    if (!this.grounded && !this.blocking) { armAngle = -0.55; armReach = 49; }
    if (this.blocking) { armAngle = -1.1; armReach = 52; }

    ctx.save();
    ctx.translate(68, 99 + crouch);
    ctx.rotate(armAngle);
    ctx.strokeStyle = this.primary;
    ctx.lineWidth = 25;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(19, 4);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,245,220,.68)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(14, -8);
    ctx.lineTo(22, 1);
    ctx.stroke();
    ctx.strokeStyle = this.skin;
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.moveTo(18, 4);
    ctx.lineTo(armReach, 12);
    ctx.stroke();
    ctx.fillStyle = this.dark;
    ctx.beginPath();
    ctx.arc(armReach, 12, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = this.accent;
    ctx.beginPath();
    ctx.ellipse(armReach + 1, 10, 10, 8, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.58)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(armReach - 5, 7);
    ctx.lineTo(armReach + 4, 7);
    ctx.moveTo(armReach - 5, 11);
    ctx.lineTo(armReach + 4, 11);
    ctx.stroke();
    ctx.restore();

    // Character signature effects
    if (["special", "gale"].includes(this.action)) {
      ctx.save();
      ctx.translate(112 + specialDrive * 22, 112);
      ctx.rotate(this.action === "gale" ? -0.5 + galeDrive : -0.15);
      ctx.fillStyle = this.accent;
      ctx.globalAlpha = 0.2 + specialDrive * 0.55;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(40 + specialDrive * 45, -25, 75 + specialDrive * 80, 0);
      ctx.quadraticCurveTo(40 + specialDrive * 45, 25, 0, 0);
      ctx.fill();
      ctx.restore();
    }
    if (["dash", "wind"].includes(this.action)) {
      ctx.save();
      ctx.strokeStyle = this.accent;
      ctx.lineWidth = this.action === "dash" ? 7 : 5;
      ctx.globalAlpha = 0.25 + specialDrive * 0.7;
      ctx.shadowColor = this.accent;
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.moveTo(10, 78);
      ctx.lineTo(30, 67 + Math.sin(time * 30) * 5);
      ctx.lineTo(48, 84);
      ctx.lineTo(68, 61 + Math.cos(time * 27) * 7);
      ctx.lineTo(91 + specialDrive * 26, 76);
      ctx.stroke();
      ctx.restore();
    }
    if (this.action === "pulse") {
      ctx.save();
      ctx.strokeStyle = this.accent;
      ctx.lineWidth = 5;
      ctx.globalAlpha = 0.35 + pulseDrive * 0.6;
      ctx.shadowColor = this.accent;
      ctx.shadowBlur = 20;
      ctx.beginPath();
      ctx.ellipse(46, 118, 38 + pulseDrive * 62, 42 + pulseDrive * 28, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(46, 118, 22 + pulseDrive * 39, 27 + pulseDrive * 18, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    if (this.action === "rising") {
      ctx.save();
      ctx.strokeStyle = this.accent;
      ctx.lineWidth = 8;
      ctx.globalAlpha = 0.25 + specialDrive * 0.7;
      ctx.shadowColor = this.accent;
      ctx.shadowBlur = 15;
      ctx.beginPath();
      ctx.moveTo(20, 148);
      ctx.lineTo(44, 104 - specialDrive * 28);
      ctx.lineTo(64, 124);
      ctx.stroke();
      ctx.restore();
    }

    if (this.parryFlash > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, this.parryFlash * 2);
      ctx.strokeStyle = "#fff1a1";
      ctx.lineWidth = 5;
      ctx.shadowColor = "#ffdd72";
      ctx.shadowBlur = 22;
      ctx.beginPath();
      ctx.ellipse(46, 112, 62, 103, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#fff2ad";
      ctx.font = '900 15px "Russo One"';
      ctx.textAlign = "center";
      ctx.fillText("PERFECT PARRY!", 46, -3);
      ctx.restore();
    }

    if (this.fourthHitFlash > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, this.fourthHitFlash * 2);
      ctx.fillStyle = this.accent;
      ctx.shadowColor = this.accent;
      ctx.shadowBlur = 12;
      ctx.font = '900 15px "Russo One"';
      ctx.textAlign = "center";
      ctx.fillText("4TH HIT!", 46, -22 - (0.8 - this.fourthHitFlash) * 18);
      ctx.restore();
    }

    ctx.restore();
  }
}

const player = new Fighter({ ...fighterRoster[0], x: 270, y: 380, facing: 1 });
const enemy = new Fighter({ ...fighterRoster[1], x: 918, y: 380, facing: -1 });

function checkAttack(attacker, defender) {
  if (!attacker.attackData || attacker.attackData.done || attacker.actionTime <= 0) return;
  const activeWindow = {
    punch: 0.21, kick: 0.28, special: 0.48, dash: 0.34, gale: 0.34,
    wind: 0.3, pulse: 0.32, rising: 0.3
  }[attacker.action] || 0.48;
  const active = attacker.actionTime < activeWindow;
  if (!active) return;

  const direction = attacker.facing;
  const ax = attacker.centerX;
  const dx = defender.centerX;
  const distance = direction > 0 ? dx - ax : ax - dx;
  if (distance > 0 && distance < attacker.attackData.reach &&
      Math.abs(attacker.feet - defender.feet) < 150) {
    attacker.attackData.done = true;
    const data = attacker.attackData;
    if (defender.blocking && defender.facing !== attacker.facing) {
      if (defender.blockAge <= 0.16) {
        defender.energy = Math.min(100, defender.energy + 22);
        defender.parryFlash = 0.65;
        attacker.hitstun = 0.4;
        attacker.hitstunDuration = attacker.hitstun;
        attacker.action = "hit";
        attacker.actionTime = attacker.hitstun;
        attacker.actionDuration = attacker.hitstun;
        attacker.vx = -direction * 120;
        screenShake = Math.max(screenShake, 9);
        flash = 0.08;
        spawnHit((defender.centerX + ax) / 2, defender.y + 105, "#fff1a1", 18);
      } else {
        defender.health = Math.max(0, defender.health - Math.ceil(data.damage * 0.25));
        defender.energy = Math.min(100, defender.energy + 5);
        spawnHit((defender.centerX + ax) / 2, defender.y + 115, defender.accent, 5);
      }
    } else {
      defender.health = Math.max(0, defender.health - data.damage);
      const signatureMove = ["special", "dash", "gale", "wind", "pulse", "rising"].includes(attacker.action);
      attacker.hitsLanded += 1;
      const fourthHit = attacker.hitsLanded % 4 === 0;
      if (fourthHit) attacker.fourthHitFlash = 0.8;
      defender.hitstun = signatureMove ? 0.48 : 0.22;
      defender.hitstunDuration = defender.hitstun;
      defender.action = "hit";
      defender.actionTime = defender.hitstun;
      defender.actionDuration = defender.hitstun;
      defender.vx = direction * (data.knockback + (fourthHit ? 120 : 0));
      attacker.energy = Math.min(100, attacker.energy + 9);
      screenShake = signatureMove ? 12 : 7;
      flash = signatureMove ? 0.12 : 0;
      spawnHit((defender.centerX + ax) / 2, defender.y + 115, defender.accent, 14);
    }
  }
}

function spawnHit(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 100 + Math.random() * 350;
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.25 + Math.random() * 0.35,
      size: 3 + Math.random() * 8,
      color
    });
  }
}

function updateAI(dt) {
  const distance = player.centerX - enemy.centerX;
  enemy.facing = distance > 0 ? 1 : -1;
  enemy.blocking = false;

  if (enemy.hitstun > 0) return;
  const absDistance = Math.abs(distance);

  if (enemy.health < 35 && enemy.energy >= 40 && Math.random() < 0.012) {
    enemy.special();
  } else if (enemy.energy >= 25 && Math.random() < dt * 0.18) {
    enemy.ability();
  } else if (absDistance > 145) {
    enemy.move(Math.sign(distance));
  } else {
    enemy.move(0);
    if (Math.random() < dt * 0.75) {
      Math.random() < 0.42 ? enemy.punch() : enemy.kick();
    } else if (player.action === "punch" || player.action === "kick") {
      enemy.block(Math.random() < 0.7, false);
    }
  }

  if (Math.random() < dt * 0.05 && absDistance < 300) enemy.jump();
}

function startMapHazardWarning() {
  mapHazard.phase = "warning";
  mapHazard.phaseTime = selectedArena === "rooftop" ? 1.25 : 1.4;
  mapHazard.direction = Math.random() < 0.5 ? -1 : 1;
  mapHazard.zoneX = 250 + Math.random() * 780;
  mapHazard.hitPlayer = false;
  mapHazard.hitEnemy = false;
}

function damageFromMapHazard(fighter, isPlayer) {
  if (!fighter.grounded) return;
  const overlapsZone = fighter.x < mapHazard.zoneX + 82 &&
    fighter.x + fighter.w > mapHazard.zoneX - 82;
  if (!overlapsZone) return;
  if (isPlayer ? mapHazard.hitPlayer : mapHazard.hitEnemy) return;

  if (isPlayer) mapHazard.hitPlayer = true;
  else mapHazard.hitEnemy = true;

  const blocked = fighter.blocking;
  fighter.health = Math.max(0, fighter.health - (blocked ? 3 : 14));
  if (!blocked) {
    fighter.hitstun = 0.38;
    fighter.hitstunDuration = fighter.hitstun;
    fighter.action = "hit";
    fighter.actionTime = fighter.hitstun;
    fighter.actionDuration = fighter.hitstun;
    fighter.vx = Math.sign(fighter.centerX - mapHazard.zoneX || 1) * 260;
  }
  spawnHit(fighter.centerX, fighter.feet - 34, selectedArena === "dojo" ? "#ffb14d" : "#6ce9ed", 12);
  screenShake = Math.max(screenShake, 8);
}

function updateMapHazards(dt) {
  mapHazard.phaseTime -= dt;
  if (mapHazard.phaseTime <= 0) {
    if (mapHazard.phase === "idle") {
      startMapHazardWarning();
    } else if (mapHazard.phase === "warning") {
      mapHazard.phase = "active";
      mapHazard.phaseTime = selectedArena === "rooftop" ? 1.8 : 0.72;
      mapHazard.hitPlayer = false;
      mapHazard.hitEnemy = false;
    } else {
      mapHazard.phase = "idle";
      mapHazard.phaseTime = selectedArena === "rooftop" ? 7.2 : 6.1;
    }
  }

  if (mapHazard.phase !== "active") return;
  if (selectedArena === "rooftop") {
    for (const fighter of [player, enemy]) {
      const brace = fighter.blocking ? 0.35 : 1;
      fighter.vx += mapHazard.direction * 190 * brace * dt;
    }
  } else {
    damageFromMapHazard(player, true);
    damageFromMapHazard(enemy, false);
  }
}

function update(dt) {
  if (!running || gameOver || paused) return;
  timerAccumulator += dt;
  if (timerAccumulator >= 1) {
    timerAccumulator -= 1;
    roundTimer = Math.max(0, roundTimer - 1);
  }

  const direction = enemy.centerX >= player.centerX ? 1 : -1;
  player.facing = direction;
  enemy.facing = -direction;
  updateHumanControls(player, playerOneBindings, dt);
  if (gameMode === "ai") updateAI(dt);
  else updateHumanControls(enemy, playerTwoBindings, dt);
  updateMapHazards(dt);

  enemy.update(dt);
  player.update(dt);

  checkAttack(player, enemy);
  checkAttack(enemy, player);

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 900 * dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
  screenShake = Math.max(0, screenShake - 30 * dt);
  flash = Math.max(0, flash - dt);

  if (player.health <= 0 || enemy.health <= 0 || roundTimer <= 0) endMatch();
}

function endMatch() {
  gameOver = true;
  running = false;
  let winner;
  if (player.health === enemy.health) winner = "DRAW";
  else if (gameMode === "twoPlayer") {
    winner = player.health > enemy.health ? `${player.name} WINS` : `${enemy.name} WINS`;
  } else {
    winner = player.health > enemy.health ? "YOU WIN" : `${enemy.name} WINS`;
  }
  winnerText.textContent = winner;
  setTimeout(() => endScreen.classList.remove("hidden"), 450);
}

function drawBackground(time) {
  if (selectedArena === "dojo") {
    drawDojoBackground(time);
    return;
  }

  const sky = ctx.createLinearGradient(0, 0, 0, 590);
  sky.addColorStop(0, "#171344");
  sky.addColorStop(0.48, "#322257");
  sky.addColorStop(1, "#c15c61");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, 720);

  ctx.fillStyle = "#fff5c8";
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  ctx.arc(1050, 125, 47, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  for (const star of stars) {
    ctx.globalAlpha = star.a;
    ctx.fillStyle = "#d7d4ff";
    ctx.fillRect(star.x * 1280, star.y * 720, star.r, star.r);
  }
  ctx.globalAlpha = 1;

  // Distant skyline
  ctx.fillStyle = "#17142f";
  for (let i = 0; i < 16; i++) {
    const bw = 60 + (i % 4) * 14;
    const bh = 100 + ((i * 37) % 145);
    const bx = i * 84 - 20;
    ctx.fillRect(bx, 420 - bh, bw, bh + 170);
  }
  ctx.fillStyle = "#fba873";
  ctx.globalAlpha = 0.18;
  for (let i = 0; i < 12; i++) {
    ctx.fillRect(30 + i * 108, 330 + (i % 3) * 35, 5, 3);
  }
  ctx.globalAlpha = 1;

  // Rooftop
  ctx.fillStyle = "#171321";
  ctx.fillRect(0, 590, 1280, 130);
  ctx.fillStyle = "#28203a";
  ctx.fillRect(0, 590, 1280, 12);
  ctx.fillStyle = "#090912";
  for (let i = 0; i < 12; i++) ctx.fillRect(i * 115, 602, 62, 118);

  // Neon rail
  ctx.strokeStyle = "#39d4d0";
  ctx.lineWidth = 5;
  ctx.shadowColor = "#39d4d0";
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.moveTo(0, 610);
  ctx.lineTo(1280, 610);
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Red neon sign
  ctx.fillStyle = "rgba(255,82,76,.82)";
  ctx.shadowColor = "#ff4f54";
  ctx.shadowBlur = 18;
  ctx.fillRect(86, 470, 156, 54);
  ctx.fillStyle = "#241a34";
  ctx.fillRect(98, 482, 132, 30);
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#ff8c73";
  ctx.font = '900 26px "Russo One"';
  ctx.textAlign = "center";
  ctx.fillText("CLUB 88", 164, 505);
}

function drawMapHazard(time) {
  if (selectedArena === "rooftop") {
    if (mapHazard.phase === "warning") {
      ctx.globalAlpha = 0.18 + Math.sin(time * 16) * 0.08;
      ctx.fillStyle = "#75ebef";
      ctx.fillRect(0, 248, 1280, 230);
      ctx.globalAlpha = 1;
    } else if (mapHazard.phase === "active") {
      ctx.save();
      ctx.globalAlpha = 0.42;
      ctx.strokeStyle = "#83f7f2";
      ctx.lineWidth = 5;
      ctx.shadowColor = "#6ce9ed";
      ctx.shadowBlur = 14;
      for (let i = 0; i < 13; i++) {
        const x = ((time * 620 * mapHazard.direction + i * 155) % 1500 + 1500) % 1500 - 110;
        const y = 260 + ((i * 47) % 220);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + mapHazard.direction * 74, y - 10);
        ctx.lineTo(x + mapHazard.direction * 123, y - 7);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (mapHazard.phase === "warning" || mapHazard.phase === "active") {
      drawHazardBanner(mapHazard.phase === "warning" ? "CROSSWIND INCOMING" : "ROOFTOP GUST — BRACE OR MOVE",
        mapHazard.phase === "warning" ? "#b9ffff" : "#62eceb", time);
    }
    return;
  }

  const left = mapHazard.zoneX - 82;
  if (mapHazard.phase === "warning") {
    ctx.save();
    ctx.globalAlpha = 0.45 + Math.sin(time * 18) * 0.25;
    ctx.fillStyle = "#ffc05a";
    ctx.fillRect(left, 575, 164, 9);
    ctx.strokeStyle = "#ffcf72";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(mapHazard.zoneX, 577, 88, 18 + Math.sin(time * 12) * 3, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (mapHazard.phase === "active") {
    ctx.save();
    ctx.globalAlpha = 0.8;
    ctx.shadowColor = "#ff783d";
    ctx.shadowBlur = 22;
    const flame = ctx.createLinearGradient(0, 435, 0, 588);
    flame.addColorStop(0, "rgba(255,235,130,0)");
    flame.addColorStop(0.35, "#ffe08a");
    flame.addColorStop(1, "#ed493b");
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(left, 588);
    for (let i = 0; i <= 8; i++) {
      const x = left + i * 20.5;
      const y = 480 + Math.sin(time * 19 + i * 1.7) * 38 + (i % 2) * 25;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(left + 164, 588);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  if (mapHazard.phase === "warning" || mapHazard.phase === "active") {
    drawHazardBanner(mapHazard.phase === "warning" ? "EMBER FLOOR — JUMP OR BLOCK" : "EMBER SURGE!",
      mapHazard.phase === "warning" ? "#ffe39b" : "#ff9c52", time);
  }
}

function drawHazardBanner(label, color, time) {
  ctx.save();
  ctx.globalAlpha = 0.86 + Math.sin(time * 10) * 0.08;
  ctx.textAlign = "center";
  ctx.font = '900 19px "Russo One"';
  ctx.fillStyle = "rgba(13,10,26,.8)";
  ctx.fillRect(390, 181, 500, 35);
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 12;
  ctx.fillText(label, 640, 205);
  ctx.restore();
}

function drawDojoBackground(time) {
  const wall = ctx.createLinearGradient(0, 0, 0, 590);
  wall.addColorStop(0, "#24172f");
  wall.addColorStop(0.52, "#623747");
  wall.addColorStop(1, "#bd6745");
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, 1280, 720);

  // Warm light from high paper windows.
  ctx.fillStyle = "rgba(255,188,100,.32)";
  ctx.fillRect(0, 82, 1280, 5);
  for (let i = 0; i < 7; i++) {
    const x = 70 + i * 190;
    ctx.fillStyle = "#301e31";
    ctx.fillRect(x, 115, 132, 235);
    ctx.fillStyle = "#edaa68";
    ctx.fillRect(x + 9, 124, 114, 216);
    ctx.fillStyle = "rgba(255,225,171,.32)";
    ctx.fillRect(x + 17, 132, 98, 202);
    ctx.fillStyle = "#54303b";
    ctx.fillRect(x + 61, 124, 6, 216);
    ctx.fillRect(x + 9, 225, 114, 7);
  }

  // Heavy crossbeams and hanging lanterns.
  ctx.fillStyle = "#211626";
  ctx.fillRect(0, 95, 1280, 21);
  ctx.fillRect(0, 357, 1280, 18);
  ctx.fillStyle = "#432537";
  for (let i = 0; i < 9; i++) {
    const x = i * 160 + 35;
    ctx.fillRect(x, 0, 13, 374);
  }
  for (const x of [180, 640, 1100]) {
    ctx.strokeStyle = "#241622";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 68);
    ctx.stroke();
    ctx.fillStyle = "#f3a34e";
    ctx.shadowColor = "#ff9d43";
    ctx.shadowBlur = 24;
    ctx.beginPath();
    ctx.roundRect(x - 24, 65, 48, 68, 7);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#572638";
    ctx.fillRect(x - 17, 77, 34, 43);
    ctx.fillStyle = "#ffcf7a";
    ctx.globalAlpha = 0.75 + Math.sin(time * 5 + x) * 0.12;
    ctx.fillRect(x - 12, 82, 24, 32);
    ctx.globalAlpha = 1;
  }

  // Center crest and side weapon racks.
  ctx.fillStyle = "rgba(28,18,34,.72)";
  ctx.beginPath();
  ctx.arc(640, 262, 76, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#e8a451";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(640, 262, 64, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#ffe1a0";
  ctx.font = '900 42px "Russo One"';
  ctx.textAlign = "center";
  ctx.fillText("道", 640, 277);
  for (const x of [44, 1196]) {
    ctx.fillStyle = "#211626";
    ctx.fillRect(x, 422, 40, 125);
    ctx.strokeStyle = "#d4a36a";
    ctx.lineWidth = 5;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * 13 + 4, 444);
      ctx.lineTo(x + i * 13 + 29, 524);
      ctx.stroke();
    }
  }

  // Polished wooden floor, raised edge, and painted center lines.
  ctx.fillStyle = "#321e2d";
  ctx.fillRect(0, 548, 1280, 42);
  ctx.fillStyle = "#b96e43";
  ctx.fillRect(0, 554, 1280, 36);
  ctx.fillStyle = "#874836";
  for (let x = -30; x < 1280; x += 95) {
    ctx.fillRect(x, 554, 3, 36);
    ctx.fillRect(x + 11, 574, 42, 2);
  }
  ctx.fillStyle = "#241a25";
  ctx.fillRect(0, 590, 1280, 130);
  ctx.fillStyle = "#e8a451";
  ctx.fillRect(0, 588, 1280, 5);
  ctx.shadowColor = "#f0a44c";
  ctx.shadowBlur = 12;
  ctx.fillRect(0, 588, 1280, 3);
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#30202a";
  for (let i = 0; i < 12; i++) ctx.fillRect(i * 115, 602, 62, 118);
}

function drawHUD() {
  ctx.textAlign = "left";
  ctx.font = '900 31px "Russo One"';
  ctx.fillStyle = "#fff7df";
  ctx.fillText(gameMode === "twoPlayer" ? `P1 ${player.name}` : player.name, 78, 64);
  ctx.textAlign = "right";
  ctx.fillText(gameMode === "twoPlayer" ? `P2 ${enemy.name}` : enemy.name, 1202, 64);

  drawHealthBar(80, 82, 475, player.health, 1);
  drawHealthBar(725, 82, 475, enemy.health, -1);

  ctx.textAlign = "center";
  ctx.fillStyle = "#fff5b0";
  ctx.font = '900 52px "Russo One"';
  ctx.fillText(String(roundTimer).padStart(2, "0"), 640, 118);
  ctx.fillStyle = "#f5b63f";
  ctx.fillRect(621, 132, 38, 5);

  drawEnergy(80, 142, player.energy, false);
  drawEnergy(748, 142, enemy.energy, true);
}

function drawHealthBar(x, y, w, value, direction) {
  ctx.fillStyle = "rgba(17,12,35,.92)";
  ctx.fillRect(x - 6, y - 6, w + 12, 42);
  ctx.fillStyle = "#5d5369";
  ctx.fillRect(x, y, w, 30);
  ctx.fillStyle = "#f7b14d";
  ctx.fillRect(x, y, w * value / 100, 30);
  ctx.fillStyle = "#ffe46f";
  ctx.fillRect(x, y, w * value / 100, 8);
  ctx.fillStyle = "#9d423f";
  ctx.fillRect(direction > 0 ? x + w * value / 100 : x, y + 18, w * (100 - value) / 100, 12);
}

function drawEnergy(x, y, value, reverse) {
  ctx.fillStyle = "rgba(10,9,26,.8)";
  ctx.fillRect(x, y, 452, 10);
  ctx.fillStyle = "#4ed9cf";
  ctx.fillRect(x, y, 452 * value / 100, 10);
}

function draw(time) {
  ctx.save();
  if (screenShake > 0) {
    ctx.translate((Math.random() - 0.5) * screenShake, (Math.random() - 0.5) * screenShake);
  }
  drawBackground(time);
  drawHUD();
  drawMapHazard(time);
  player.draw(time);
  enemy.draw(time);

  for (const p of particles) {
    ctx.globalAlpha = Math.min(1, p.life * 4);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;

  if (flash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${flash * 5})`;
    ctx.fillRect(0, 0, 1280, 720);
  }
  ctx.restore();
}

function loop(timestamp) {
  const dt = Math.min((timestamp - lastTime) / 1000 || 0, 0.033);
  lastTime = timestamp;
  update(dt);
  draw(timestamp / 1000);
  requestAnimationFrame(loop);
}

function resetGame() {
  player.x = 270; player.y = 380; player.health = 100; player.energy = 0;
  player.abilityCooldown = 0;
  player.vx = 0; player.vy = 0; player.action = "idle"; player.actionTime = 0; player.actionDuration = 0;
  player.hitstun = 0; player.hitstunDuration = 0;
  player.attackData = null; player.blocking = false; player.blockAge = Infinity;
  player.parryFlash = 0; player.fourthHitFlash = 0; player.hitsLanded = 0; player.grounded = true;
  enemy.x = 918; enemy.y = 380; enemy.health = 100; enemy.energy = 0;
  enemy.abilityCooldown = 0;
  enemy.vx = 0; enemy.vy = 0; enemy.action = "idle"; enemy.actionTime = 0; enemy.actionDuration = 0;
  enemy.hitstun = 0; enemy.hitstunDuration = 0;
  enemy.attackData = null; enemy.blocking = false; enemy.blockAge = Infinity;
  enemy.parryFlash = 0; enemy.fourthHitFlash = 0; enemy.hitsLanded = 0; enemy.grounded = true;
  Object.keys(keys).forEach(key => { keys[key] = false; });
  roundTimer = 99; timerAccumulator = 0; particles.length = 0;
  mapHazard.phase = "idle";
  mapHazard.phaseTime = 5.5;
  mapHazard.direction = 1;
  mapHazard.zoneX = 640;
  mapHazard.hitPlayer = false;
  mapHazard.hitEnemy = false;
  gameOver = false; paused = false; running = true;
  endScreen.classList.add("hidden");
  pauseScreen.classList.add("hidden");
  inGameControls.classList.remove("hidden");
  parryHint.classList.remove("hidden");
  document.getElementById("pauseButton").classList.remove("hidden");
}

function togglePause(forcePause = !paused) {
  if (!running || gameOver) return;
  paused = forcePause;
  pauseScreen.classList.toggle("hidden", !paused);
  document.getElementById("pauseButton").classList.toggle("hidden", paused);
  if (paused) {
    player.block(false);
    enemy.block(false);
    Object.keys(keys).forEach(key => { keys[key] = false; });
  }
}

function exitToHome() {
  paused = false;
  running = false;
  gameOver = false;
  pauseScreen.classList.add("hidden");
  endScreen.classList.add("hidden");
  characterSelect.classList.add("hidden");
  mapSelect.classList.add("hidden");
  inGameControls.classList.add("hidden");
  parryHint.classList.add("hidden");
  document.getElementById("pauseButton").classList.add("hidden");
  startScreen.classList.remove("hidden");
}

document.getElementById("startButton").addEventListener("click", () => {
  startScreen.classList.add("hidden");
  characterSelect.classList.remove("hidden");
  selectionSlot = "player";
  updateCharacterSelect();
});
document.getElementById("restartButton").addEventListener("click", resetGame);
document.getElementById("resumeButton").addEventListener("click", () => togglePause(false));
document.getElementById("exitHomeButton").addEventListener("click", exitToHome);
document.getElementById("pauseButton").addEventListener("click", () => togglePause(true));
document.getElementById("backToModesButton").addEventListener("click", () => {
  characterSelect.classList.add("hidden");
  startScreen.classList.remove("hidden");
});
document.querySelectorAll(".slot-button").forEach(button => {
  button.addEventListener("click", () => {
    selectionSlot = button.dataset.slot;
    updateCharacterSelect();
  });
});
document.getElementById("beginMatchButton").addEventListener("click", () => {
  Object.assign(player, fighterRoster.find(fighter => fighter.id === selectedCharacters.player));
  Object.assign(enemy, fighterRoster.find(fighter => fighter.id === selectedCharacters.opponent));
  characterSelect.classList.add("hidden");
  mapSelect.classList.remove("hidden");
  updateMapSelect();
});
document.getElementById("backToFightersButton").addEventListener("click", () => {
  mapSelect.classList.add("hidden");
  characterSelect.classList.remove("hidden");
});
document.getElementById("startMatchButton").addEventListener("click", () => {
  mapSelect.classList.add("hidden");
  resetGame();
});
document.querySelectorAll(".mode-button").forEach(button => {
  button.addEventListener("click", () => {
    gameMode = button.dataset.mode;
    updateModeDisplay();
    if (!characterSelect.classList.contains("hidden")) updateCharacterSelect();
  });
});

window.addEventListener("resize", resize);
window.addEventListener("keydown", event => {
  const key = event.key.toLowerCase();
  if (key === "escape" && running && !gameOver) {
    event.preventDefault();
    togglePause();
    return;
  }
  if (paused) return;
  if (key.startsWith("arrow")) event.preventDefault();
  keys[key] = true;
  if (event.repeat) return;
  handleFighterKey(player, playerOneBindings, key, true);
  if (gameMode === "twoPlayer") handleFighterKey(enemy, playerTwoBindings, key, true);
});
window.addEventListener("keyup", event => {
  const key = event.key.toLowerCase();
  keys[key] = false;
  handleFighterKey(player, playerOneBindings, key, false);
  if (gameMode === "twoPlayer") handleFighterKey(enemy, playerTwoBindings, key, false);
});

function handleFighterKey(fighter, bindings, key, pressed) {
  if (!pressed || !running || gameOver) {
    if (key === bindings.block) fighter.block(false);
    return;
  }
  if (key === bindings.jump) fighter.jump();
  if (key === bindings.punch) fighter.punch();
  if (key === bindings.kick) fighter.kick();
  if (key === bindings.special) fighter.special();
  if (key === bindings.ability) fighter.ability();
}

function updateHumanControls(fighter, bindings, dt) {
  const direction = Number(Boolean(keys[bindings.right])) - Number(Boolean(keys[bindings.left]));
  if (direction) fighter.move(direction);
  else if (!fighter.blocking) fighter.vx *= Math.pow(0.001, dt);
  fighter.block(Boolean(keys[bindings.block]));
}

document.querySelectorAll("[data-key]").forEach(button => {
  const key = button.dataset.key;
  const start = event => {
    event.preventDefault();
    if (key === "left") keys.a = true;
    if (key === "right") keys.d = true;
    if (key === "block") { keys.s = true; player.block(true); }
    if (key === "punch") player.punch();
    if (key === "kick") player.kick();
    if (key === "special") player.special();
    if (key === "ability") player.ability();
  };
  const stop = event => {
    event.preventDefault();
    if (key === "left") keys.a = false;
    if (key === "right") keys.d = false;
    if (key === "block") { keys.s = false; player.block(false); }
  };
  button.addEventListener("pointerdown", event => { event.preventDefault(); start(event); });
  button.addEventListener("pointerup", stop);
  button.addEventListener("pointercancel", stop);
  button.addEventListener("pointerleave", stop);
});

resize();
updateModeDisplay();
requestAnimationFrame(loop);
