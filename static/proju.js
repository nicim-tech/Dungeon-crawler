const DEBUG = true;

//--connecting to html--
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

//--screens--
const startScreen = document.getElementById("start-screen");
const gameScreen = document.getElementById("game-screen");
const endScreen = document.getElementById("end-screen");

//--hud and buttons--
const playerHpFill = document.getElementById("hp-fill");
const playerHpText = document.getElementById("hp-text");
const shieldText = document.getElementById("shield-text");
const shieldFill = document.getElementById("shield-fill");
const inventoryP = document.getElementById("inventory");
const messageP = document.getElementById("message") || (() => {
    const p = document.createElement("p");
    p.id = "message";
    gameScreen.appendChild(p);
    return p;
})();
const endMsg = document.getElementById("end-msg") || (() => {
    const p = document.createElement("p");
    p.id = "end-msg";
    endScreen.prepend(p);
    return p;
})();
const startBtn = document.getElementById("start-btn");
const loadBtn = document.getElementById("load-btn");
const restartBtn = document.getElementById("restart-btn");
const startMsg = document.getElementById("start-msg");
const floorText = document.getElementById("floor");
const quitBtn = document.getElementById("quit-btn");

//--settings elements--
const settingsBtn = document.getElementById("settings-btn");
const settingsMenu = document.getElementById("settings-menu");
const saveSettingsBtn = document.getElementById("save-settings-btn");
const musicToggle = document.getElementById("music-toggle");
const volumeRange = document.getElementById("volume-range");

//--music--
const music = new Audio("/static/audio/music.mp3");   // rename your file to music.mp3
music.loop = true;
music.volume = volumeRange.value / 100;

//CHEST/CHESTROOMS
//--chestroom--
const chestRoom = document.getElementById("chest-room");
const chestCanvas = document.getElementById("chestroom");
<<<<<<< HEAD
const chestCtx = chestCanvas.getContext("2d"); null;
=======
const chestCtx = chestCanvas.getContext("2d");
const chestImage = new Image();
let inChestRoom = false;
>>>>>>> origin/nici-branch

let inChestRoom = false;
let chestRoomFloor = 1;

//one chest room picture per floor (arkkuhuone1.png, 2, 3)
const CHEST_ROOM_IMG = {};
for (let n = 1; n <= 3; n++) {
    const img = new Image();
    img.src = "/static/images/arkkuhuone" + n + ".png";
    CHEST_ROOM_IMG[n] = img;
}

function drawChestRoom() {
    chestCtx.clearRect(0, 0, chestCanvas.width, chestCanvas.height);
    const img = CHEST_ROOM_IMG[chestRoomFloor];
    if (imgReady(img)) chestCtx.drawImage(img, 0, 0, chestCanvas.width, chestCanvas.height);
    drawPlayer(chestCtx);          // drawn AFTER the picture, so the player is on top
    drawToast(chestCtx, chestCanvas);
}

function showChestRoom() {
    document.getElementById("room").hidden = true;
    chestRoom.hidden = false;
    inChestRoom = true;
    player.x = 40;
    player.y = chestCanvas.height - player.h - 20;
}

function hideChestRoom() {
    chestRoom.hidden = true;
    document.getElementById("room").hidden = false;
    inChestRoom = false;
}

//--item definitions--
const ITEMS = {
    sword: {name: "Sword"},
    potion: {name: "potion", heal: 40},
    cupcake: {name: "cupcake", heal: 30}
};

const CHEST_TYPES = [
    { name: "1 chest", loot: ["potion", "cupcake"] },
    { name: "2 chest",   loot: ["potion"] },
    { name: "3 chest", loot: ["sword"] },
];

function pickChestLoot() {
    const type = CHEST_TYPES[Math.floor(Math.random() * CHEST_TYPES.length)];
    // don't give a second sword
    let loot = type.loot.filter(n => !(n === "sword" && gameState.inventory.includes("sword")));
    if (loot.length === 0) loot = ["potion"];
    return { type, item: loot[Math.floor(Math.random() * loot.length)] };
}

//--images--
const IMG = {};
function loadImg(name, file) {
    const img = new Image();
    img.src = "/static/images/" + file;
    IMG[name] = img;
}
loadImg("hall", "peli.1.png");
loadImg("door", "peli.2.png");
loadImg("player", "player.png");

function imgReady(img) {
    return img && img.complete && img.naturalWidth > 0;
}

//CHARACTER OVERALL

// --character--
const player = {x:40, y:330, w:90, h:160, speed:4};
const Walk_Top = 220;
const DOOR = { x: canvas.width * 0.44, y: 0, w: canvas.width * 0.18, h: canvas.height };

<<<<<<< HEAD

//--floors
const MAX_FLOOR = 3;
const DOORS_PER_FLOOR = 3;      // doors you walk through before the boss shows up
const LEVELS = {
    1: { bossHp: 60,  bossDamage: 8,  bossSpeed: 1.2, bossW: 150, bossH: 190 },
    2: { bossHp: 120, bossDamage: 12, bossSpeed: 1.6, bossW: 175, bossH: 220 },
    3: { bossHp: 200, bossDamage: 18, bossSpeed: 2.0, bossW: 200, bossH: 250 },
};

//--game state(gets saved!)--
function newState() {
    return {
        room: "start",
        player: {x: 100, y: 250, hp: 100, maxHp: 100},
        inventory: [],
        openedChests: [],
        bossesDefeated: [],

    };
}

=======
//--game state (comes from flask, gets saved)--
>>>>>>> origin/nici-branch
let gameState = null;
let pendingItem = null;
const keys = {};

//--doors--
function newDoorDistance() {
    return 2 + Math.floor(Math.random() * 3);
}

function doorHere() {
    return gameState.steps >= gameState.doorAt;
}

function openDoor() {
    if (!doorHere()) { messageP.textContent = "There is no door here."; return; }
    const middle = player.x + player.w / 2;
    if (middle < DOOR.x || middle > DOOR.x + DOOR.w) { messageP.textContent = "Walk up to the door first."; return; }
    gameState.steps = 0;
    gameState.doorAt = newDoorDistance();
    gameState.floor++;
    player.x = 40; player.y = 330;
    messageP.textContent = "You went through the door!";
    if (Math.random() < 1 / 3) {
        const found = pickChestLoot();
        pendingItem = found.item;
        showChestRoom();
        messageP.textContent = "You found a " + found.type.name + "! Press E to open it.";
    }
}

function takeChestItem() {
    if (pendingItem) {
        gameState.inventory.push(pendingItem);
        messageP.textContent = "You found a " + ITEMS[pendingItem].name + "!";
        pendingItem = null;
    }
    hideChestRoom();
}

//--helpers--

function useItem(name) {
    const i = gameState.inventory.indexOf(name);
    if (i === -1) return;
    gameState.inventory.splice(i, 1);
    const p = gameState.player;
    p.hp = Math.min(p.maxHp, p.hp + ITEMS[name].heal);
}

//--keyboard input--
window.addEventListener("keydown", e => {
    if (!gameState || gameScreen.hidden) return;
    const k = e.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
    keys[k] = true;
    if (e.repeat) return;
    if (k === "e") { if (inChestRoom) takeChestItem(); else openDoor(); }
    if (!inChestRoom && k === " ") attack();
    if (!inChestRoom && k === "1") useItem("potion");
    if (!inChestRoom && k === "2") useItem("cupcake");
    if (k === "k") saveGame();
});
window.addEventListener("keyup", e => { keys[e.key.toLowerCase()] = false; });

<<<<<<< HEAD
//--messages (drawn on the canvas so you always see them)--
let toast = "";
let toastTimer = 0;
let attackCooldown = 0;
let attackFlash = 0;

function say(text) {
    messageP.textContent = text;
    toast = text;
    toastTimer = 180;      // about 3 seconds
}

function drawToast(c, cv) {
    if (toastTimer <= 0) return;
    c.font = "20px sans-serif";
    c.textAlign = "center";
    const w = c.measureText(toast).width + 30;
    c.fillStyle = "rgba(0, 0, 0, 0.65)";
    c.fillRect(cv.width / 2 - w / 2, 45, w, 34);
    c.fillStyle = "yellow";
    c.fillText(toast, cv.width / 2, 68);
    c.textAlign = "left";
}

=======
//--hud, update, draw--
>>>>>>> origin/nici-branch
function updateHud() {
    const p = gameState.player;
    const hp = Math.max(0, p.hp);
    playerHpFill.style.width = (100 * hp / p.maxHp) + "%";
    playerHpText.textContent = hp + "/" + p.maxHp;
    floorText.textContent = gameState.floor;
    inventoryP.textContent = gameState.inventory.map(n => ITEMS[n].name).join(", ") || "(empty)";
}

//--hit boxes (smaller than the pictures)--
function playerBox() {
    return { x: player.x + player.w * 0.3, y: player.y, w: player.w * 0.4, h: player.h };
}
function bossBox() {
    return { x: boss.x + boss.w * 0.2, y: boss.y, w: boss.w * 0.6, h: boss.h };
}
function attackBox() {
    return { x: player.x - 15, y: player.y, w: player.w + 30, h: player.h };
}

//--boss--
function spawnBoss() {
    const L = LEVELS[gameState.floor];
    boss = {
        hp: L.bossHp, maxHp: L.bossHp,
        damage: L.bossDamage, speed: L.bossSpeed,
        w: L.bossW, h: L.bossH,
        x: canvas.width - L.bossW - 40, y: 0
    };
    say("A boss guards the door! SPACE = attack");
}

function showEnd(text) {
    endMsg.textContent = text;
    showScreen(endScreen);
}

function die() {
    boss = null;
    updateHud();
    showEnd("You died on floor " + gameState.floor + "...");
}

function updateBoss() {
    if (!boss) return;
    const pb = playerBox();
    const bossMid = boss.x + boss.w / 2;
    const playerMid = pb.x + pb.w / 2;
    if (Math.abs(playerMid - bossMid) > boss.speed) {
        boss.x += Math.sign(playerMid - bossMid) * boss.speed;
    }
    boss.y = player.y + player.h - boss.h;     // boss stands on the same floor line as you

    if (hitCooldown === 0 && overlap(pb, bossBox())) {
        gameState.player.hp -= boss.damage;
        hitCooldown = 60;                       // 1 second of safety after a hit
        say("The boss hit you! -" + boss.damage + " HP");
        if (gameState.player.hp <= 0) die();
    }
}

function attack() {
    if (!boss || attackCooldown > 0) return;
    attackCooldown = 20;
    attackFlash = 8;
    if (overlap(attackBox(), bossBox())) {
        boss.hp -= gameState.inventory.includes("sword") ? 15 : 6;
        if (boss.hp <= 0) {
            boss = null;
            gameState.bossBeaten = true;
            say("Boss defeated! Walk to the door and press E.");
            saveGame();
        }
    }
}

//--moving--
function movePlayer(height) {
    if (keys["arrowup"] || keys["w"]) player.y -= player.speed;
    if (keys["arrowdown"] || keys["s"]) player.y += player.speed;
    if (keys["arrowleft"] || keys["a"]) player.x -= player.speed;
    if (keys["arrowright"] || keys["d"]) player.x += player.speed;

    if (player.y < Walk_Top) player.y = Walk_Top;
    if (player.y + player.h > height) player.y = height - player.h;
    if (player.x < 0) player.x = 0;
}

function update() {
    if (!gameState || gameScreen.hidden) return;

    if (hitCooldown > 0) hitCooldown--;
    if (attackCooldown > 0) attackCooldown--;
    if (attackFlash > 0) attackFlash--;
    if (toastTimer > 0) toastTimer--;

    if (inChestRoom) {                  // you can walk around in the chest room too
        movePlayer(chestCanvas.height);
        if (player.x + player.w > chestCanvas.width) player.x = chestCanvas.width - player.w;
        return;
    }

    movePlayer(canvas.height);
    if (player.x + player.w > canvas.width) {
        if (doorHere()) player.x = canvas.width - player.w;
        else { gameState.steps++; player.x = 0; }
    }

    if (!boss && doorHere() && bossNeeded()) spawnBoss();
    updateBoss();
    updateHud();
}
<<<<<<< HEAD

//--drawing--
function drawPlayer(c) {
    if (hitCooldown > 0 && Math.floor(hitCooldown / 6) % 2 === 0) return;   // blink when hurt
    if (imgReady(CHEST_IMG.player)) {
        c.drawImage(CHEST_IMG.player, player.x, player.y, player.w, player.h);
    } else {
        c.fillStyle = "royalblue";
        c.fillRect(player.x, player.y, player.w, player.h);
    }
}

function drawBoss() {
    if (imgReady(IMG.boss)) {
        ctx.drawImage(IMG.boss, boss.x, boss.y, boss.w, boss.h);
    } else {
        ctx.fillStyle = "crimson";
        ctx.fillRect(boss.x, boss.y, boss.w, boss.h);
    }
    const barW = 300;
    const barX = (canvas.width - barW) / 2;
    ctx.fillStyle = "#400";
    ctx.fillRect(barX, 15, barW, 14);
    ctx.fillStyle = "red";
    ctx.fillRect(barX, 15, barW * Math.max(0, boss.hp) / boss.maxHp, 14);
    ctx.strokeStyle = "white";
    ctx.strokeRect(barX, 15, barW, 14);
}
=======
>>>>>>> origin/nici-branch

function draw() {
    if (!gameState || gameScreen.hidden) return;

    if (inChestRoom) { drawChestRoom(); return; }

    const bg = doorHere() ? IMG.door : IMG.hall;
    if (imgReady(bg)) ctx.drawImage(bg, 0, 0, canvas.width, canvas.height);
<<<<<<< HEAD

    if (boss) drawBoss();
    drawPlayer(ctx);

    if (attackFlash > 0) {
        const a = attackBox();
        ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
        ctx.fillRect(a.x, a.y, a.w, a.h);
=======
    if (imgReady(IMG.player)) {
        ctx.drawImage(IMG.player, player.x, player.y, player.w, player.h);
    } else {
        ctx.fillStyle = "royalblue";
        ctx.fillRect(player.x, player.y, player.w, player.h);
>>>>>>> origin/nici-branch
    }
    if (DEBUG) {
        ctx.strokeStyle = "pink";
        const p = playerBox();
        ctx.strokeRect(p.x, p.y, p.w, p.h);
        if (boss) { const b = bossBox(); ctx.strokeRect(b.x, b.y, b.w, b.h); }
        if (doorHere()) { ctx.strokeStyle = "yellow"; ctx.strokeRect(DOOR.x, DOOR.y, DOOR.w, DOOR.h); }
    }
    drawToast(ctx, canvas);
};
=======
}
>>>>>>> origin/nici-branch

function loop() { update(); draw(); requestAnimationFrame(loop); }

//--talk to flask--
async function api(url, method = "POST", body = null) {
    const options = { method };
    if (body) {
        options.headers = { "Content-Type": "application/json" };
        options.body = JSON.stringify(body);      // turn the object into text
    }
    const res = await fetch(url, options);
    if (!res.ok) throw new Error("Server error " + res.status);
    return res.json();
}

async function saveGame() {
    try {
        await api("/api/save", "POST", gameState);
        messageP.textContent = "Game saved!";
    } catch (err) {
        messageP.textContent = "Save failed: " + err.message;
    }
}

//--screens--
function showScreen(screen) {
    for (const s of [startScreen, gameScreen, endScreen]) s.hidden = true;
    screen.hidden = false;
    saveSettingsBtn.hidden = (screen !== gameScreen);   // save button only while playing
    quitBtn.hidden = (screen !== gameScreen);
}

function showGame(data) {
    gameState = data;
    gameState.steps = gameState.steps ?? 0;
    gameState.doorAt = gameState.doorAt ?? newDoorDistance();
    gameState.floor = Math.min(MAX_FLOOR, Math.max(1, gameState.floor ?? 1));
    gameState.doorsPassed = gameState.doorsPassed ?? 0;
    gameState.bossBeaten = gameState.bossBeaten ?? false;
    gameState.player = gameState.player || { hp: 100, maxHp: 100 };
    gameState.inventory = gameState.inventory || [];
    player.x = 40; player.y = 330;
    boss = null;
    hitCooldown = 0;
    attackCooldown = 0;
    hideChestRoom();
    if (data.status === undefined || data.status === "playing") {
        showScreen(gameScreen);
        if (musicToggle.checked) music.play().catch(() => {});   // allowed because of the click
    } else {
        showScreen(endScreen);
    }
}

<<<<<<< HEAD
//--background--

const IMG = {};
function loadImg(name, file) {
    const img = new Image();
    img.src = "/static/images/" + file;
    IMG[name] = img;
}
loadImg("door", "peli.1.png");
loadImg("hall", "peli.2.png");
loadImg("boss", "boss1.png");
//-doors
function doorHere() {
    return gameState.steps >= gameState.doorAt;
}

function takeChestItem() {
    if (pendingItem) {
        gameState.inventory.push(pendingItem);
        say("You found a " + ITEMS[pendingItem].name + "!");
        pendingItem = null;
    }
    hideChestRoom();
    player.x = 40;
}

function bossNeeded() {
    return gameState.doorsPassed >= DOORS_PER_FLOOR && !gameState.bossBeaten;
}

function enterChestRoom(floorNumber) {
    const found = pickChestLoot();
    pendingItem = found.item;
    chestRoomFloor = floorNumber;
    showChestRoom();
    say("You found a " + found.type.name + "! Press E to open it.");
}

function openDoor() {
    if (!doorHere()) { say("There is no door here."); return; }
    const middle = player.x + player.w / 2;
    if (middle < DOOR.x || middle > DOOR.x + DOOR.w) { say("Walk up to the door first."); return; }
    if (boss || bossNeeded()) { say("The boss blocks the door! Press SPACE to attack."); return; }

    const clearedFloor = gameState.floor;
    gameState.steps = 0;
    gameState.doorAt = newDoorDistance();
    player.x = 40;

    if (gameState.doorsPassed >= DOORS_PER_FLOOR) {
        // this was the boss door -> next floor
        if (gameState.floor >= MAX_FLOOR) { showEnd("You beat the dungeon! You win!"); return; }
        gameState.floor++;
        gameState.doorsPassed = 0;
        gameState.bossBeaten = false;
        enterChestRoom(clearedFloor);      // reward chest
        return;
    }

    gameState.doorsPassed++;
    if (Math.random() < 1 / 3) enterChestRoom(clearedFloor);
    else say("You went through the door!");
}

function loop() { update(); draw(); requestAnimationFrame(loop); }

//--save/load(talk to flask)---
function saveGame() { saveBtn.onclick(); }

=======
>>>>>>> origin/nici-branch
//BUTTONS

//--start button, loadbutton, restart button--
startBtn.onclick = async () => {
    try { showGame(await api("/api/reset", "POST")); }
    catch (err) { startMsg.textContent = "Could not start: " + err.message; }
};
loadBtn.onclick = async () => {
    try { showGame(await api("/api/state", "GET")); }
    catch (err) { startMsg.textContent = "Could not load: " + err.message; }
};
restartBtn.onclick = async () => {
    try { showGame(await api("/api/reset", "POST")); }
    catch (err) { console.error(err); }
};
(async () => {
    try {
        const { exists } = await api("/api/has_save", "GET");
        loadBtn.disabled = !exists;
    } catch (err) { console.error(err); }
})();

//--quit button--

quitBtn.onclick = async () => {
    music.pause();
    hideChestRoom();
    showScreen(startScreen);
    startMsg.textContent = "";
    try {
        const { exists } = await api("/api/has_save", "GET");
        loadBtn.disabled = !exists;
    } catch (err) { console.error(err); }
};

//--settings--
settingsBtn.addEventListener("click", () => {
    settingsMenu.style.display = settingsMenu.style.display === "block" ? "none" : "block";
});

saveSettingsBtn.addEventListener("click", () => {
    if (!gameState) return;
    saveGame();
    settingsMenu.style.display = "none";
});

musicToggle.addEventListener("change", () => {
    if (musicToggle.checked) music.play().catch(() => {});
    else music.pause();
});
volumeRange.addEventListener("input", () => {
    music.volume = volumeRange.value / 100;
});

// ---------- LOOP ----------
loop();