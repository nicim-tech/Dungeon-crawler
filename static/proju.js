const DEBUG = true;

//--connecting to html--
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

//--settings

const saveSettingsBtn = document.getElementById("save-settings-btn");
saveSettingsBtn.hidden = (screen !== gameScreen);
saveSettingsBtn.addEventListener("click", () => {
    if (!gameState) return;
    saveGame();
    settingsMenu.style.display = "none";
});
//--screens--
const startScreen = document.getElementById("start-screen");
const gameScreen = document.getElementById("game-screen");
const endScreen = document.getElementById("end-screen");

//--player--
const bossHpBar = document.getElementById("boss-hp-bar");
const bossHpFill = document.getElementById("boss-hp-fill");
const playerHpFill = document.getElementById("hp-fill");
const playerHpText = document.getElementById("hp-text");
const inventoryP = document.getElementById("inventory");
const messageP = document.getElementById("message") || (() => {
    const p = document.createElement("p");
    p.id = "message";
    gameScreen.appendChild(p);
    return p;
})();
const startBtn = document.getElementById("start-btn");
const loadBtn = document.getElementById("load-btn");
const restartBtn = document.getElementById("restart-btn");
const startMsg = document.getElementById("start-msg");
const floorText = document.getElementById("floor");

//CHEST/CHESTROOMS
//--chestroom--
const chestRoom = document.getElementById("chest-room");
const chestCanvas = document.getElementById("chestroom");
const chestCtx = chestCanvas.getContext("2d"); null;
const chestImage = new Image();
let inChestRoom = false;

//--roomimg
chestImage.src = "/static/images/arkkuhuone2.png";
chestImage.onload = () => drawChestRoom();

function drawChestRoom() {
    chestCtx.drawImage(chestImage, 0, 0, chestCanvas.width, chestCanvas.height);
}

function showChestRoom() {
    document.getElementById("room").hidden = true;
    chestRoom.hidden = false;
    inChestRoom = true;
    drawChestRoom();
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

//images
const CHEST_IMG = {}
function loading(name, file) {
    const img = new Image();
    img.src = "/static/images/" + file;
    CHEST_IMG[name] = img;
}
loading("hall", "peli.1.png");
loading("door", "peli.2.png");
loading("player", "player.png");

function imgReady(img) {
    return img && img.complete && img.naturalWidth > 0;
}

//CHARACTER OVERALL

// --character--
const player = {x:40, y:330, w:90, h:160, speed:4};
const Walk_Top = 220;
const DOOR = { x: canvas.width * 0.44, y: 0, w: canvas.width * 0.18, h: canvas.height };

//--game state(gets saved!)--
function newState() {
    return {
        room: "start",
        player: {x: 100, y: 250, hp: 100, maxHp: 100},
        inventory: [],
        openedChests: [],
        bossesDefeted: [],

    };
}

let gameState = null;
let boss = null;
let hitCooldown = 0;
let dying = false;
let pendingItem = null;
const keys = {};

//doordistance
function newDoorDistance() {
    return 2 + Math.floor(Math.random() * 3);
}


//--helpers--
function overlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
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
    if (!inChestRoom && k === "1") useItem("potion");
    if (!inChestRoom && k === "2") useItem("cupcake");
    if (k === "k") saveGame();
});
window.addEventListener("keyup", e => { keys[e.key.toLowerCase()] = false; });

function updateHud() {
    const p = gameState.player;
    playerHpFill.style.width = (100 * p.hp / p.maxHp) + "%";
    playerHpText.textContent = "HP " + p.hp + "/" + p.maxHp;
    floorText.textContent = gameState.floor;
    inventoryP.textContent = gameState.inventory.map(n => ITEMS[n].name).join(", ") || "(empty)";
}

function update() {
    if (!gameState || gameScreen.hidden || inChestRoom) return;

    if (keys["arrowup"] || keys["w"]) player.y -= player.speed;
    if (keys["arrowdown"] || keys["s"]) player.y += player.speed;
    if (keys["arrowleft"] || keys["a"]) player.x -= player.speed;
    if (keys["arrowright"] || keys["d"]) player.x += player.speed;

    if (player.y < Walk_Top) player.y = Walk_Top;
    if (player.y + player.h > canvas.height) player.y = canvas.height - player.h;
    if (player.x < 0) player.x = 0;
    if (player.x + player.w > canvas.width) {
        if (doorHere()) player.x = canvas.width - player.w;
        else { gameState.steps++; player.x = 0; }
    }
    updateHud();
};

function draw() {
    if (!gameState || gameScreen.hidden || inChestRoom) return;
    const bg = doorHere() ? IMG.door : IMG.hall;
    if (imgReady(bg)) ctx.drawImage(bg, 0, 0, canvas.width, canvas.height);
    if (imgReady(CHEST_IMG.player)) {
        ctx.drawImage(CHEST_IMG.player, player.x, player.y, player.w, player.h);
    } else {
        ctx.fillStyle = "royalblue";
        ctx.fillRect(player.x, player.y, player.w, player.h);
    }
    if (DEBUG) {
        ctx.strokeStyle = "yellow";
        ctx.strokeRect(DOOR.x, DOOR.y, DOOR.w, DOOR.h);
    }
};

//--start screen--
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

function showScreen(screen) {
    for (const s of [startScreen, gameScreen, endScreen]) s.hidden = true;
    screen.hidden = false;
}

function showGame(data) {
    gameState = data;
    gameState.steps = gameState.steps ?? 0;
    gameState.doorAt = gameState.doorAt ?? newDoorDistance();
    gameState.floor = gameState.floor ?? 1;
    gameState.player = gameState.player || { hp: 100, maxHp: 100 };
    gameState.inventory = gameState.inventory || [];
    player.x = 40; player.y = 330;
    hideChestRoom();
    if (data.status === undefined || data.status === "playing") {
        showScreen(gameScreen);
    } else {
        showScreen(endScreen);
    }
}

//--background--

const IMG = {};
function loadImg(name, file) {
    const img = new Image();
    img.src = "/static/images/" + file;
    IMG[name] = img;
}
loadImg("hall", "peli.1.png");
loadImg("door", "peli.2.png");

//-doors
function doorHere() {
    return gameState.steps >= gameState.doorAt;
}

function takeChestItem() {
    if (pendingItem) {
        gameState.inventory.push(pendingItem);
        messageP.textContent = "You found a " + ITEMS[pendingItem].name + "!";
        pendingItem = null;
    }
    hideChestRoom();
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

function loop() { update(); draw(); requestAnimationFrame(loop); }

//--save/load(talk to flask)---
function saveGame() { saveBtn.onclick(); }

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
    try { showGame (await api("/api/reset", "POST")); }
    catch (err) { console.error(err); }
};
(async () => {
    try {
        const { exists } = await api("/api/has_save", "GET");
        loadBtn.disabled = !exists;    
    } catch (err) { console.error(err); }
})();

//--save button--
const saveBtn = document.getElementById("save-btn");
saveBtn.onclick = async () => {
    try {
        await api("/api/save", "POST", gameState);
        messageP.textContent = "Game saved!";
    } catch (err) {
        messageP.textContent = "Save failed: " + err.message;
    }
};

//--quit button--
const quitBtn = document.getElementById("quit-btn");
console.log("quitBtn is:", quitBtn);

quitBtn.onclick = async () => {
    console.log("quit clicked");
    hideChestRoom();
    showScreen(startScreen);
    startMsg.textContent = "";
    try {
        const { exists } = await api("/api/has_save", "GET");
        loadBtn.disabled = !exists;
    } catch (err) { console.error(err); }
};
//--settings--
const settingsBtn = document.getElementById("settings-btn");
const settingsMenu = document.getElementById("settings-menu");

settingsBtn.addEventListener("click", () => {
    settingsMenu.style.display = settingsMenu.style.display === "block" ? "none" : "block";
});

document.getElementById("save-settings-btn").addEventListener("click", () => {
    saveGame();
});

//--music--

const Music = new Audio("/static/audio/Musiikin reitti");
Music.loop = true
Music.volume = 0.5
let musicMuted = true;

const MuteBtn = Document.getElementById("mute-btn")

MuteBtn.AddEventListener("Click", () => {
    musicMuted = !musicMuted;

    if (musicMuted) {
        musicMuted = !musicMuted;
        musicMuted.pause();
        muteBtn.textContent = "🔇";
    } else {
        musicMuted.play();
        muteBtn.textContent = "🔊";
    }
});

// ---------- LOOP ----------
loop();