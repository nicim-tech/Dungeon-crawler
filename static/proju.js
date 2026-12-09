// if you switch this to true it shows hit boxes!!
const DEBUG = true;

//--connecting to html--
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const W = 800, H = 450;   // game size used for positions
canvas.width = W * 2;     // double resolution
canvas.height = H * 2;
ctx.setTransform(2, 0, 0, 2, 0, 0);
ctx.imageSmoothingQuality = "high";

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
const chestCtx = chestCanvas.getContext("2d");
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
const DOOR = { x: W * 0.44, y: 0, w: W * 0.18, h: H };

//--game state (comes from flask, gets saved)--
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
    if (!inChestRoom && k === "1") useItem("potion");
    if (!inChestRoom && k === "2") useItem("cupcake");
    if (k === "k") saveGame();
});
window.addEventListener("keyup", e => { keys[e.key.toLowerCase()] = false; });

//--hud, update, draw--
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
}

function draw() {
    if (!gameState || gameScreen.hidden || inChestRoom) return;
    const bg = doorHere() ? IMG.door : IMG.hall;
    if (imgReady(bg)) ctx.drawImage(bg, 0, 0, W, H);
    if (imgReady(IMG.player)) {
        player.w = player.h * IMG.player.naturalWidth / IMG.player.naturalHeight;
        ctx.drawImage(IMG.player, player.x, player.y, player.w, player.h);
    } else {
        ctx.fillStyle = "royalblue";
        ctx.fillRect(player.x, player.y, player.w, player.h);
    }
    if (DEBUG) {
        ctx.strokeStyle = "yellow";
        ctx.strokeRect(DOOR.x, DOOR.y, DOOR.w, DOOR.h);
    }

    if (currentRoom === "hallway") {
        gameScreen.style.backgroundImage = "url('/static/images/peli.1.png')";
    }

    if (currentRoom === "room1") {
        gameScreen.style.backgroundImage = "url('/static/images/huone1.png')";
    }
    if (currentRoom === "room2") {
        gameScreen.style.backgroundImage = "url('/static/images/huone2.png')";
    }
}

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
alert("Ohjeet:\n\n1. Ohjeet pelin pelaamiseen. Näin pelaat: Paina 'start game' aloittaaksesi pelin. Liikkuaksesi pelissä voit käyttää nuolinäppäimiä ja välilyönti näppäimellä teet vahinkoa vihollisiin, paina ok jatkaaksesi ");
// pelin käynnistys tulee tämän jälkeen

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
    gameState.floor = gameState.floor ?? 1;
    gameState.player = gameState.player || { hp: 100, maxHp: 100 };
    gameState.inventory = gameState.inventory || [];
    player.x = 40; player.y = 330;
    hideChestRoom();
    if (data.status === undefined || data.status === "playing") {
        showScreen(gameScreen);
        if (musicToggle.checked) music.play().catch(() => {});   // allowed because of the click
    } else {
        showScreen(endScreen);
    }
}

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

//--entering rooms--

function enterRoom(roomId) {
    document.querySelectorAll(".room").forEach(room => { room.classList.remove("active"); });
    document.getElementById(roomId).classList.add("active");
}


const leftDoor = document.getElementById("door-left");
const rightDoor = document.getElementById("door-right");

console.log(leftDoor);
console.log(rightDoor);

leftDoor.addEventListener("click", () => {
    goToRoom("/static/images/huone1.png");
});

rightDoor.addEventListener("click", () => {
    goToRoom("/static/images/huone2.png");
});

function goToRoom(imagePath) {
    const gameScreen = document.getElementById("game-screen");

    gameScreen.innerHTML = ""; // Clear existing content

    gameScreen.style.backgroundImage = `url('${imagePath}')`;
    gameScreen.style.backgroundSize = "cover";
    gameScreen.style.backgroundPosition = "center";}
    gameScreen.style.width = "100%";
    gameScreen.style.height = "100%";

document.getElementById("door-left").addEventListener("click", () => {

    document.getElementById("new-room").style.backgroundImage = "url('/static/images/huone1.png')";
    document.getElementById("new-room").style.backgroundSize = "cover";
    document.getElementById("new-room").style.backgroundPosition = "center";
});

document.getElementById("door-right").addEventListener("click", () => {
    goToRoom("/static/images/huone2.png");
});

let currentRoom = hallway;

const backBtn = document.getElementById("back-btn");

leftDoor.addEventListener("click", () => {
    currentRoom = "room1";
    backBtn.style.display = "block";
    document.getElementById("game-screen").style.display = "block";  
});

rightDoor.addEventListener("click", () => {
    currentRoom = "room2";
    backBtn.style.display = "block";
    document.getElementById("game-screen").style.display = "block";
});

document.getElementById("back-btn").addEventListener("click", () => {
    currentRoom = "hallway";
   
    backBtn.style.display = "none";
});

// ---------- LOOP ----------
loop();