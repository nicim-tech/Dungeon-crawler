const DEBUG = false;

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
const music = new Audio("/static/audio/music.mp3");  
music.loop = true;
music.volume = volumeRange ? volumeRange.value / 100 : 0.5;

if (inventoryP) inventoryP.hidden = true;
const oldChestRoom = document.getElementById("chest-room");
if (oldChestRoom) oldChestRoom.hidden = true;  

window.addEventListener("error", e => { say("ERROR: " + e.message); });

//item, floor and char settings
const playerSpeed = 3;
const MAX_FLOOR = 3;
const doors_per_floor = 3;   
//bossroom
const sword_damage = 16;
//equipped
const Fist_damage = 5;
const potion_heal = 40;
const cupcake_heal = 30;
const max_shield = 50;

//levels
const LEVELS = {
    1: { bossHp: 60,  bossDamage: 6,  bossSpeed: 1.2, bossW: 150, bossH: 190 },
    2: { bossHp: 120, bossDamage: 12, bossSpeed: 1.6, bossW: 175, bossH: 220 },
    3: { bossHp: 200, bossDamage: 18, bossSpeed: 2.0, bossW: 200, bossH: 250 },
};

//--item definitions--
const ITEMS = {
    sword: {name: "Sword", file: "sword.png", damage: sword_damage, letter: "3"},
    potion: {name: "potion", file: "potion.png", heal: 40, letter: "1"},
    cupcake: {name: "cupcake", file: "cupcake.png", heal: 30, letter: "2"}
};
//-hotbar--
const HotBar = ["sword", "potion", "cupcake"];

//--chest types--
const CHEST_TYPES = [
    { name: "1 chest", loot: ["potion", "cupcake"] },
    { name: "2 chest",   loot: ["potion"] },
    { name: "3 chest", loot: ["sword"] },
];

function pickChestLoot() {
    const type = CHEST_TYPES[Math.floor(Math.random() * CHEST_TYPES.length)];
    let loot = type.loot.filter(n => !(n === "sword" && countOf("sword") > 0));
    if (loot.length === 0) loot = ["potion"];
    return { type, item: loot[Math.floor(Math.random() * loot.length)] };
}
function countOf(name) {
    return gameState.inventory.filter(n => n === name).length; }

//--ITEMS pick up, equip, use--
function giveItem(name) {
    gameState.inventory.push(name);
    if (name === "sword") gameState.swordEquipped = true;   // equipped right away
    found = { name, timer: 260 };
    say("You found a " + ITEMS[name].name + "!");
}
function useSlot(name) {
    const p = gameState.player;

    if (name === "sword") {
        if (countOf("sword") === 0) { say("You don't have a sword yet."); return; }
        gameState.swordEquipped = !gameState.swordEquipped;
        say(gameState.swordEquipped ? "Sword equipped!" : "Sword put away.");
        return;
    }
    if (countOf(name) === 0) { say("You have no " + ITEMS[name].name + "."); return; }

    if (name === "potion") {
        if (p.shield >= p.maxShield) { say("Your shield is already full."); return; }
        gameState.inventory.splice(gameState.inventory.indexOf("potion"), 1);
        p.shield = Math.min(p.maxShield, p.shield + POTION_SHIELD);
        say("Potion: +" + POTION_SHIELD + " shield");
    }
    if (name === "cupcake") {
        if (p.hp >= p.maxHp) { say("Your HP is already full."); return; }
        gameState.inventory.splice(gameState.inventory.indexOf("cupcake"), 1);
        p.hp = Math.min(p.maxHp, p.hp + CUPCAKE_HEAL);
        say("Cupcake: +" + CUPCAKE_HEAL + " HP");
    }
}
function damagePlayer(amount) {
    const p = gameState.player;
    const absorbed = Math.min(p.shield, amount);
    p.shield -= absorbed;
    p.hp -= amount - absorbed;
    if (absorbed > 0 && p.shield === 0) say("Your shield broke!");
    else say("The boss hit you! -" + amount);
}



//--images--
const IMG = {};
function loadImg(name, file) {
    const img = new Image();
    img.src = "/static/images/" + file;
    IMG[name] = img;
}
loadImg("hall", "peli.2.png");    
loadImg("door", "peli.1.png");    
loadImg("player", "player.png");
loadImg("boss", "boss1.png");
loadImg("boss", "boss2.png");
loadImg("boss", "boss3.png");
loadImg("bossroom", "bossroom.png");
loadImg("chest1", "arkkuhuone1.png"); 
loadImg("chest1", "arkkuhuone2.png"); 
loadImg("chest1", "arkkuhuone3.png"); 
for (const n of HotBar) loadImg(n, ITEMS[n].file);

function imgReady(img) {
    return img && img.complete && img.naturalWidth > 0;
}

//CHARACTER OVERALL

// --character--
const player = {x:40, y:330, w:90, h:160, speed:4};
const Walk_Top = 220;
const DOOR = { x: W * 0.44, y: 0, w: W * 0.18, h: H };

//--game state (comes from flask, gets saved)--
//--game variables--
let gameState = null;
let boss = null;
let pendingItem = null;
let inChestRoom = false;
let inBossRoom = false;
let chestRoomFloor = 1;
let hitCooldown = 0;
let attackCooldown = 0;
let attackFlash = 0;
let toast = "";
let toastTimer = 0;
let found = { name: null, timer: 0 }; 
const keys = {};

// --character--
const player = {x:40, y:330, w:90, h:160, speed: playerSpeed};
const Walk_Top = 220;
const door = { x: canvas.width * 0.44, y: 0, w: canvas.width * 0.18, h: canvas.height };

function newDoorDistance() {
    return 2 + Math.floor(Math.random() * 3);
}
function spawnPlayer() {
    player.x = 40;
    player.y = Math.max(Walk_Top, canvas.height - player.h - 20);
}
function doorHere() {
    return gameState.steps >= gameState.doorAt;
}
function overlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
function say(text) {
    messageP.textContent = text;
    toast = text;
    toastTimer = 180;
}

//--hud update
function updateHud() {
    const p = gameState.player;
    const hp = Math.max(0, p.hp);
    if (playerHpFill) playerHpFill.style.width = (100 * hp / p.maxHp) + "%";
    if (playerHpText) playerHpText.textContent = hp + "/" + p.maxHp;
    if (shieldFill) shieldFill.style.width = (100 * p.shield / max_shield) + "%";
    if (shieldText) shieldText.textContent = p.shield + "/" + max_shield;
    if (floorText) floorText.textContent = gameState.floor;
}

//--hit boxes--
function playerBox() {
    return { x: player.x + player.w * 0.3, y: player.y, w: player.w * 0.4, h: player.h };
}
function bossBox() {
    return { x: boss.x + boss.w * 0.2, y: boss.y, w: boss.w * 0.6, h: boss.h };
}
function attackBox() {
    return { x: player.x - 15, y: player.y, w: player.w + 30, h: player.h };
}


function bossNeeded() {
    return gameState.doorsPassed >= doors_per_floor && !gameState.bossBeaten;
}

function doorHere() {
    return gameState.steps >= gameState.doorAt;
}

function openChest(floorNumber) {
    const found = pickChestLoot();
    pendingItem = found.item;
    chestRoomFloor = floorNumber;
    showChestRoom();
    say("You found a " + found.type.name + "! Press E to open it.");
}

function takeChestItem() {
    if (pendingItem) {
        giveItem(pendingItem);
        pendingItem = null;
    }
    inChestRoom = false;
    spawnPlayer();
}
//--chestroom
function enterChestRoom(floorNumber) {
    const result = pickChestLoot();
    pendingItem = result.item;
    chestRoomFloor = floorNumber;
    inChestRoom = true;
    boss = null;
    inBossRoom = false;
    spawnPlayer();
    say("You found a " + result.type.name + "! Press E to open it.");
}

function takeChestItem() {
    if (pendingItem) {
        giveItem(pendingItem);
        pendingItem = null;
    }
    inChestRoom = false;
    spawnPlayer();
}
//doors bossroom floors
function openDoor() {
    if (!doorHere()) { say("There is no door here."); return; }
    const middle = player.x + player.w / 2;
    if (middle < door.x || middle > door.x + door.w) { say("Walk up to the door first."); return; }
    if (boss || bossNeeded()) { say("The boss blocks the door! Press SPACE to attack."); return; }

    const clearedFloor = gameState.floor;
    gameState.doorsPassed++;
    gameState.steps = 0;
    gameState.doorAt = newDoorDistance();
    spawnPlayer();
    if (Math.random() < 1 / 3) enterChestRoom(clearedFloor);
    else say("You went through the door!");
}

function enterBossRoom() {
    inBossRoom = true;
    spawnPlayer();
    spawnBoss();
}
function leaveBossRoom() {
    if (boss) { say("Defeat the boss first!"); return; }
    advanceFloor();
}
function advanceFloor() {
    const clearedFloor = gameState.floor;
    inBossRoom = false;
    if (clearedFloor >= MAX_FLOOR) { showEnd("You beat the dungeon! You win!"); return; }
    gameState.floor++;
    gameState.doorsPassed = 0;
    gameState.bossBeaten = false;
    gameState.steps = 0;
    gameState.doorAt = newDoorDistance();
    enterChestRoom(clearedFloor);
}

//--boss--
function spawnBoss() {
    const L = LEVELS[gameState.floor];
    boss = {
        hp: L.bossHp, maxHp: L.bossHp,
        damage: L.bossDamage, speed: L.bossSpeed,
        w: L.bossW, h: L.bossH,
        x: canvas.width - L.bossW - 80, y: 0
    };
    say("A boss guards the door! SPACE = attack");
}

function showEnd(text) {
    boss = null;
    endMsg.textContent = text;
    showScreen(endScreen);
}

function die() {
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
    boss.y = Math.max(0, player.y + player.h - boss.h);

    if (hitCooldown === 0 && overlap(pb, bossBox())) {
        hitCooldown = 60;        
        damagePlayer(boss.damage);          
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

//--keyboard input--
window.addEventListener("keydown", e => {
    if (!gameState || gameScreen.hidden) return;
    const k = e.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
    keys[k] = true;
    if (e.repeat) return;
    if (k === "e") { if (inChestRoom) takeChestItem(); else openDoor(); }
    if (!inChestRoom && k === " ") attack();
    if (!inChestRoom && k === "3") useItem("potion");
    if (!inChestRoom && k === "2") useItem("cupcake");
    if (k === "1") useItem("sword");
    if (k === "k") saveGame();
});
window.addEventListener("keyup", e => { keys[e.key.toLowerCase()] = false; });

function slotRect(i) {
    const size = 64, gap = 12;
    const total = HOTBAR.length * size + (HOTBAR.length - 1) * gap;
    return { x: (canvas.width - total) / 2 + i * (size + gap), y: canvas.height - size - 16, w: size, h: size };
}
canvas.addEventListener("click", e => {
    if (!gameState || gameScreen.hidden || inChestRoom) return;
    const r = canvas.getBoundingClientRect();
    const mx = (e.clientX - r.left) * canvas.width / r.width;
    const my = (e.clientY - r.top) * canvas.height / r.height;
    HOTBAR.forEach((name, i) => {
        const s = slotRect(i);
        if (mx >= s.x && mx <= s.x + s.w && my >= s.y && my <= s.y + s.h) useSlot(name);
    });
});

//CHEST/CHESTROOMS
//--chestroom--
const chestRoom = document.getElementById("chest-room");
const chestCanvas = document.getElementById("chestroom");
const chestCtx = chestCanvas.getContext("2d");
const chestImage = new Image();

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


function imgReady(img) {
    return img && img.complete && img.naturalWidth > 0;
}



//--update--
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
    if (found.timer > 0) found.timer--;

    movePlayer(canvas.height);

    if (inChestRoom || inBossRoom) {    
        if (player.x + player.w > chestCanvas.width) player.x = chestCanvas.width - player.w;
        if (inBossRoom) updateBoss();
        updateHud();
        return;
    }
    if (player.x + player.w > canvas.width) {
        if (doorHere()) player.x = canvas.width - player.w;
        else { gameState.steps++; player.x = 0; }
    }
    updateHud();
}
//--DRAWWWWWW--
function drawPlayer() {
    if (hitCooldown > 0 && Math.floor(hitCooldown / 6) % 2 === 0) return;   // blinks when hurt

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

function drawIcon(name, x, y, size) {
    if (imgReady(IMG[name])) {
        ctx.drawImage(IMG[name], x, y, size, size);
    } else {
        ctx.fillStyle = ITEMS[name].color;
        ctx.fillRect(x + 4, y + 4, size - 8, size - 8);
        ctx.fillStyle = "white";
        ctx.font = "bold " + Math.floor(size * 0.5) + "px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(ITEMS[name].letter, x + size / 2, y + size * 0.67);
        ctx.textAlign = "left";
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

function drawHotbar() {
    HotBar.forEach((name, i) => {
        const s = slotRect(i);
        const count = countOf(name);
        const equipped = name === "sword" && gameState.swordEquipped && count > 0;

        ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
        ctx.fillRect(s.x, s.y, s.w, s.h);
        ctx.lineWidth = equipped ? 4 : 2;
        ctx.strokeStyle = equipped ? "gold" : "#888";
        ctx.strokeRect(s.x, s.y, s.w, s.h);
        ctx.lineWidth = 1;

        ctx.globalAlpha = count > 0 ? 1 : 0.25;      // faded when you don't have it
        drawIcon(name, s.x + 8, s.y + 8, s.w - 16);
        ctx.globalAlpha = 1;

        ctx.fillStyle = "white";
        ctx.font = "13px sans-serif";
        ctx.fillText(String(i + 1), s.x + 5, s.y + 15);            // key number
        if (name !== "sword" && count > 0) ctx.fillText("x" + count, s.x + s.w - 24, s.y + s.h - 6);
        if (equipped) ctx.fillText("on", s.x + s.w - 20, s.y + 15);
    });
}

function drawToast() {
    if (toastTimer <= 0) return;
    ctx.font = "20px sans-serif";
    ctx.textAlign = "center";
    const w = ctx.measureText(toast).width + 30;
    ctx.fillStyle = "rgba(0, 0, 0, 0.65)";
    ctx.fillRect(canvas.width / 2 - w / 2, 45, w, 34);
    ctx.fillStyle = "yellow";
    ctx.fillText(toast, canvas.width / 2, 68);
    ctx.textAlign = "left";
}

function drawFoundBanner() {
    if (found.timer <= 0 || !found.name) return;
    const text = "You found a " + ITEMS[found.name].name + "!";
    ctx.font = "bold 26px sans-serif";
    const w = ctx.measureText(text).width + 110;
    const x = canvas.width / 2 - w / 2;
    ctx.fillStyle = "rgba(0, 0, 0, 0.75)";
    ctx.fillRect(x, 100, w, 80);
    ctx.strokeStyle = "gold";
    ctx.strokeRect(x, 100, w, 80);
    drawIcon(found.name, x + 12, 108, 64);
    ctx.fillStyle = "gold";
    ctx.fillText(text, x + 90, 150);
}

function drawOverlay() {
    drawFoundBanner();
    drawToast();
}

function draw() {
    if (!gameState || gameScreen.hidden) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
 

    if (inChestRoom) {
        const img = IMG ["chest" + chestRoomFloor];
        if (imgReady(img)) ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        drawPlayer(ctx);
        ctx.font = "22px sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "white";
        ctx.fillText("Press E to open the chest", canvas.width / 2, canvas.height - 30);
        ctx.textAlign = "left";
        drawOverlay(ctx);
        return;
    }
    if (inBossRoom) {
        if (imgReady(IMG.bossroom)) {
            ctx.drawImage(IMG.bossroom, 0, 0, canvas.width, canvas.height);
        } else {
            ctx.fillStyle = "#2a0a0a";
            ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
    } else {

    const bg = doorHere() ? IMG.door : IMG.hall;
    if (imgReady(bg)) ctx.drawImage(bg, 0, 0, canvas.width, canvas.height);
    }
    if (boss) drawBoss();
    drawPlayer(ctx);
    if (attackFlash > 0) {
        const a = attackBox();
        ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
        ctx.fillRect(a.x, a.y, a.w, a.h);
    }
    if (DEBUG) {
        ctx.strokeStyle = "pink";
        const p = playerBox();
        ctx.strokeRect(p.x, p.y, p.w, p.h);
        if (boss) { const b = bossBox(); ctx.strokeRect(b.x, b.y, b.w, b.h); }
        if (!inBossRoom && doorHere()) { ctx.strokeStyle = "yellow"; ctx.strokeRect(DOOR.x, DOOR.y, DOOR.w, DOOR.h); }
    }
        if (inBossRoom && !boss) {
        ctx.font = "22px sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "white";
        ctx.fillText("Press E to continue", canvas.width / 2, canvas.height - 100);
        ctx.textAlign = "left";
    }

    drawHotbar();
    drawOverlay();
}

let loopErrorShown = false;
function loop() {
    try {
        update();
        draw();
    } catch (err) {
        if (!loopErrorShown) { console.error(err); loopErrorShown = true; }
        messageP.textContent = "ERROR: " + err.message;
    }
    requestAnimationFrame(loop);
}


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

function showScreen(screen) {
    for (const s of [startScreen, gameScreen, endScreen]) s.hidden = true;
    screen.hidden = false;
    if (saveSettingsBtn) saveSettingsBtn.hidden = (screen !== gameScreen);   
    if (quitBtn) quitBtn.hidden = (screen !== gameScreen);
}

//fresh
function showGame(data, fresh) {
    gameState = data;

    if (fresh) {
        gameState.floor = 1;
        gameState.steps = 0;
        gameState.doorsPassed = 0;
        gameState.bossBeaten = false;
        gameState.inventory = [];
        gameState.swordEquipped = false;
        gameState.player = { hp: 100, maxHp: 100, shield: 0, maxShield: max_shield };
        gameState.status = "playing";
    }

    gameState.player = gameState.player || {};
    gameState.player.maxHp = gameState.player.maxHp ?? 100;
    gameState.player.hp = gameState.player.hp ?? gameState.player.maxHp;
    gameState.player.maxShield = max_shield;
    gameState.player.shield = Math.min(max_shield, gameState.player.shield ?? 0);
    gameState.inventory = gameState.inventory || [];
    gameState.swordEquipped = gameState.swordEquipped ?? false;
    gameState.steps = gameState.steps ?? 0;
    gameState.doorAt = gameState.doorAt ?? newDoorDistance();
    gameState.floor = Math.min(MAX_FLOOR, Math.max(1, gameState.floor ?? 1));
    gameState.doorsPassed = gameState.doorsPassed ?? 0;
    gameState.bossBeaten = gameState.bossBeaten ?? false;

    boss = null;
    pendingItem = null;
    inChestRoom = false;
    inBossRoom = false;
    hitCooldown = 0;
    attackCooldown = 0;
    toastTimer = 0;
    found = { name: null, timer: 0 };
    spawnPlayer();
    messageP.textContent = "";

    if (gameState.status === undefined || gameState.status === "playing") {
        showScreen(gameScreen);
        if (musicToggle && musicToggle.checked) music.play().catch(() => {});   // allowed because of the click
    } else {
        showScreen(endScreen);
    }
}

async function refreshLoadButton() {
    try {
        const { exists } = await api("/api/has_save", "GET");
        loadBtn.disabled = !exists;
    } catch (err) { console.error(err); }
}

//BUTTONS
//--start button, loadbutton, restart button, quit button--
startBtn.onclick = async () => {
    try { showGame(await api("/api/reset", "POST"), true); }
    catch (err) { startMsg.textContent = "Could not start: " + err.message; }
};
loadBtn.onclick = async () => {
    try { showGame(await api("/api/state", "GET"),); }
    catch (err) { startMsg.textContent = "Could not load: " + err.message; }
};
restartBtn.onclick = async () => {
    try { showGame(await api("/api/reset", "POST"), true); }
    catch (err) { console.error(err); }
};
(async () => {
    try {
        const { exists } = await api("/api/has_save", "GET");
        loadBtn.disabled = !exists;
    } catch (err) { console.error(err); }
})();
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
if (settingsBtn) {
    settingsBtn.addEventListener("click", () => {
        settingsMenu.style.display = settingsMenu.style.display === "block" ? "none" : "block";
    });
}
if (saveSettingsBtn) {
    saveSettingsBtn.addEventListener("click", () => {
        if (!gameState) return;
        saveGame();
        settingsMenu.style.display = "none";
    });
}
if (musicToggle) {
    musicToggle.addEventListener("change", () => {
        if (musicToggle.checked) music.play().catch(() => {});
        else music.pause();
    });
}
if (volumeRange) {
    volumeRange.addEventListener("input", () => {
    music.volume = volumeRange.value / 100;
});
<<<<<<< HEAD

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
=======
}
// ---------- LOOP ---------
refreshLoadButton();
>>>>>>> ella-branch
loop();