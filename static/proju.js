// if you switch this to true it shows hit boxes!!
const DEBUG = false;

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
const music = new Audio("/static/audio/music.mp3");  
music.loop = true;
music.volume = volumeRange ? volumeRange.value / 100 : 0.5;

//--inv--
if (inventoryP) inventoryP.hidden = true;
const oldSlots = document.getElementById("inventory-slots");
if (oldSlots) oldSlots.hidden = true;
const oldChestRoom = document.getElementById("chest-room");
if (oldChestRoom) oldChestRoom.hidden = true;

window.addEventListener("error", e => { say("ERROR: " + e.message); });

//item, floor and char settings
const playerSpeed = 4;
const MAX_FLOOR = 3;
const doors_per_floor = 3;   
//bossroom
const sword_damage = 16;
//equipped
const Fist_damage = 5;
const potion_shield = 40;
const cupcake_heal = 30;
const max_shield = 50;
const chest_chance = 1 / 3;
const extra_chance = 1 / 6;

//levels
const LEVELS = {
    1: { bossHp: 60,  bossDamage: 6,  bossSpeed: 1.2, bossW: 150, bossH: 190 },
    2: { bossHp: 120, bossDamage: 12, bossSpeed: 1.6, bossW: 175, bossH: 220 },
    3: { bossHp: 200, bossDamage: 18, bossSpeed: 2.0, bossW: 200, bossH: 250 },
};

//--boss animation--
const boss_frame = 360;
const boss_sprite = 220;
const boss_feet_x = 180;
const boss_feet_y = 350;
const idle_frames = 8, idle_fps = 8;
const attack_frames = 12, attack_fps = 12;
const attack_hit_frame = 5;
const attack_reach = 50;
const attack_pause = 700;

//--player animation--
const player_frame_w = 380, player_frame_h = 400;
const player_sprite = 320;
const player_feet_x = 100, player_feet_y = 392;
const p_idle = {frames: 8, fps: 6};
const p_walk = {frames: 8, fps: 10};
const p_attack = {frames: 10, fps: 16};
const p_attack_hit_frame = 5;
const sword_reach = 70;
const fist_reach = 35;


//--item definitions--
const ITEMS = {
    sword:   { name: "Sword",   file: "sword.png",   color: "#9aa5b1", letter: "3" },
    potion:  { name: "Potion",  file: "potion.png",  color: "#3b82f6", letter: "1" },
    cupcake: { name: "Cupcake", file: "cupcake.png", color: "#ec6fa5", letter: "2" },
};
//-hotbar (slot 1, 2, 3)--
const HotBar = ["potion", "cupcake", "sword"];

//--chest types--
const CHEST_TYPES = [
    { name: "1 chest", loot: ["potion", "cupcake"] },
    { name: "2 chest",   loot: ["potion"] },
    { name: "3 chest", loot: ["sword", "cupcake"] },
];

function pickChestLoot() {
    const type = CHEST_TYPES[Math.floor(Math.random() * CHEST_TYPES.length)];
    let loot = type.loot.filter(n => !(n === "sword" && countOf("sword") > 0));
    if (loot.length === 0) loot = ["potion"];
    return { type, item: loot[Math.floor(Math.random() * loot.length)] };
}
function countOf(name) {
    return gameState.inventory.filter(n => n === name).length; }

//--ITEMS pick up, equip, use etc--
function giveItem(name) {
    gameState.inventory.push(name);
    if (name === "sword") gameState.swordEquipped = true;   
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
        if (p.shield >= max_shield) { say("Your shield is already full."); return; }
        gameState.inventory.splice(gameState.inventory.indexOf("potion"), 1);
        p.shield = Math.min(p.max_shield, p.shield + potion_shield);
        say("Potion: +" + potion_shield + " shield");
    }
    if (name === "cupcake") {
        if (p.hp >= p.maxHp) { say("Your HP is already full."); return; }
        gameState.inventory.splice(gameState.inventory.indexOf("cupcake"), 1);
        p.hp = Math.min(p.maxHp, p.hp + cupcake_heal);
        say("Cupcake: +" + cupcake_heal + " HP");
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
for (const anim of ["idle","walk","attack"]) {
    loadImg("player_" + anim, "player_" + anim + ".png");                
    loadImg("player_" + anim + "_sword", "player_" + anim + "_sword.png");
}
loadImg("boss1", "boss1.png");
loadImg("boss2", "boss2.png");
loadImg("boss3", "boss3.png");
for (let n = 1; n <= 3; n++) {
    loadImg("boss" + n + "_idle", "boss" + n + "_idle.png");
    loadImg("boss" + n + "_attack", "boss" + n + "_attack.png");
}
loadImg("bossroom", "bossroom.png");
loadImg("chest1", "arkkuhuone1.png"); 
loadImg("chest2", "arkkuhuone2.png"); 
loadImg("chest3", "arkkuhuone3.png"); 
loadImg("extra1", "huone1.png");
loadImg("extra2", "huone2.png");
for (const n of HotBar) loadImg(n, ITEMS[n].file);

function imgReady(img) {
    return img && img.complete && img.naturalWidth > 0;
}

//--game state (comes from flask, gets saved)--
//--game variables--
let gameState = null;
let boss = null;
let pendingItem = null;
let inChestRoom = false;
let inBossRoom = false;
let inExtraRoom = false;
let extraRoomNumber = 1;
let chestRoomFloor = 1;
let hitCooldown = 0;
let attackCooldown = 0;
let attackFlash = 0;
let toast = "";
let toastTimer = 0;
let found = { name: null, timer: 0 }; 
const keys = {};


const player = {
    x: 40, y: 330, w: 90, h: 160, speed: PLAYER_SPEED,
    facing: 1,           
    moving: false,        
    state: "idle",        
    attackStart: 0,      
    hitDone: false,       
};
const Walk_Top = 220;
const door = { x: canvas.width * 0.44, y: 0, w: canvas.width * 0.18, h: canvas.height };

function newDoorDistance() {
    return 2 + Math.floor(Math.random() * 3);
}
function spawnPlayer() {
    player.state = "idle";
    player.moving = false;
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

//--hud--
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
function isArmed() {
    return !!gameState && gameState.swordEquipped && countOf("sword") > 0;
}
function attackBox() {
    const reach = isArmed() ? SWORD_REACH : FIST_REACH;
    return player.facing > 0
        ? { x: player.x, y: player.y, w: player.w + reach, h: player.h }
        : { x: player.x - reach, y: player.y, w: player.w + reach, h: player.h };
}

//--chestroom
function enterChestRoom(floorNumber) {
    const result = pickChestLoot();
    pendingItem = result.item;
    chestRoomFloor = floorNumber;
    inChestRoom = true;
    inBossRoom = false;
    inExtraRoom = false;
    boss = null;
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
function enterExtraRoom() {
    extraRoomNumber = Math.random() < 0.5 ? 1 : 2;
    inExtraRoom = true;
    spawnPlayer();
    say("A quiet room. Look around, press E to go back.");
}

function leaveExtraRoom() {
    inExtraRoom = false;
    spawnPlayer();
}
//--doors, bossroom floors,floors--
function openDoor() {
    if (!doorHere()) { say("There is no door here."); return; }
    const middle = player.x + player.w / 2;
    if (middle < door.x || middle > door.x + door.w) { say("Walk up to the door first."); return; }

    if (gameState.doorsPassed >= doors_per_floor) {
        if (!gameState.bossBeaten) enterBossRoom();
        else advanceFloor();
        return;
    }

    const clearedFloor = gameState.floor;
    gameState.doorsPassed++;
    gameState.steps = 0;
    gameState.doorAt = newDoorDistance();
    spawnPlayer();

    const roll = Math.random();
    if (roll < chest_chance) enterChestRoom(clearedFloor);
    else if (roll < chest_chance + extra_chance) enterExtraRoom();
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
        x: canvas.width - L.bossW - 80, y: 0,
        state: "idle",                      
        animStart: 0,                     
        hitDone: false,                  
        facing: -1,                      
        nextAttack: performance.now() + 900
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

function bossReach() {
    const b = bossBox();
    return { x: b.x - attack_reach, y: b.y, w: b.w + attack_reach * 2, h: b.h };
}

function updateBoss() {
    if (!boss) return;
    const now = performance.now();
    const pb = playerBox();
    const bossMid = boss.x + boss.w / 2;
    const playerMid = pb.x + pb.w / 2;
    boss.y = Math.max(0, player.y + player.h - boss.h);   

    if (boss.state === "attack") {
        const f = Math.floor((now - boss.animStart) / 1000 * attack_fps);
        if (!boss.hitDone && f >= attack_hit_frame) {
            boss.hitDone = true;
            if (hitCooldown === 0 && overlap(pb, bossReach())) {
                hitCooldown = 60;                          
                damagePlayer(boss.damage);
                if (gameState.player.hp <= 0) { die(); return; }
            }
        }
        if (f >= attack_frames) {
            boss.state = "idle";
            boss.nextAttack = now + attack_pause;
        }
        return;
    }
    boss.facing = playerMid < bossMid ? -1 : 1;
    if (Math.abs(playerMid - bossMid) > boss.speed) {
        boss.x += Math.sign(playerMid - bossMid) * boss.speed;
    }
    if (now >= boss.nextAttack && overlap(pb, bossReach())) {
        boss.state = "attack";
        boss.animStart = now;
        boss.hitDone = false;
    }
}

function attack() {
    if (!boss || attackCooldown > 0) return;
    attackCooldown = 20;
    attackFlash = 8;
    if (overlap(attackBox(), bossBox())) {
        const armed = gameState.swordEquipped && countOf("sword") > 0;
        boss.hp -= armed ? sword_damage : Fist_damage;
        if (boss.hp <= 0) {
            boss = null;
            gameState.bossBeaten = true;
            say("Boss defeated! Press E to continue!.");
            saveGame();
        }
    }
}

function updatePlayerAttack() {
    if (player.state !== "attack") return;
    const f = Math.floor((performance.now() - player.attackStart) / 1000 * p_attack.fps);

    if (!player.hitDone && f >= p_attack_hit_frame) {
        player.hitDone = true;
        if (boss && overlap(attackBox(), bossBox())) {
            boss.hp -= isArmed() ? sword_damage : Fist_damage;
            if (boss.hp <= 0) {
                boss = null;
                gameState.bossBeaten = true;
                say("Boss defeated! Press E to continue.");
                saveGame();
            }
        }
    }
    if (f >= p_attack.frames) player.state = "idle";
}

//--keyboard input--
window.addEventListener("keydown", e => {
    if (!gameState || gameScreen.hidden) return;
    const k = e.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
    keys[k] = true;
    if (e.repeat) return;
    
    if (k === "e") {
        if (inChestRoom) takeChestItem();
        else if (inBossRoom) leaveBossRoom();
        else if (inExtraRoom) leaveExtraRoom();
        else openDoor();
    }
    if (!inChestRoom && !inExtraRoom) {
        if (k === " ") attack();
        if (k === "1") useSlot("potion");
        if (k === "2") useSlot("cupcake");
        if (k === "3") useSlot("sword");
    }
    if (k === "k") saveGame();
});
window.addEventListener("keyup", e => { keys[e.key.toLowerCase()] = false;
});

function slotRect(i) {
    const size = 64, gap = 12;
    const total = HotBar.length * size + (HotBar.length - 1) * gap;
    return { x: (canvas.width - total) / 2 + i * (size + gap), y: canvas.height - size - 16, w: size, h: size };
}
canvas.addEventListener("click", e => {
    if (!gameState || gameScreen.hidden || inChestRoom) return;
    const r = canvas.getBoundingClientRect();
    const mx = (e.clientX - r.left) * canvas.width / r.width;
    const my = (e.clientY - r.top) * canvas.height / r.height;
    HotBar.forEach((name, i) => {
        const s = slotRect(i);
        if (mx >= s.x && mx <= s.x + s.w && my >= s.y && my <= s.y + s.h) useSlot(name);
    });
});

//--update--
function movePlayer(height) {
    player.moving = false;
    if (player.state !== "attack") {
    if (keys["arrowup"] || keys["w"]) { player.y -= player.speed; player.moving = true; }
    if (keys["arrowdown"] || keys["s"])  { player.y += player.speed; player.moving = true; }
    if (keys["arrowleft"] || keys["a"]) { player.x -= player.speed; player.moving = true; player.facing = -1; }
    if (keys["arrowright"] || keys["d"]) { player.x += player.speed; player.moving = true; player.facing = 1; }
    }
    if (player.y < Walk_Top) player.y = Walk_Top;
    if (player.y + player.h > canvas.height) player.y = canvas.height - player.h;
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
    updatePlayerAttack();

    if (inChestRoom || inBossRoom || inExtraRoom){    
        if (player.x + player.w > canvas.width) player.x = canvas.width - player.w;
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
    if (hitCooldown > 0 && Math.floor(hitCooldown / 6) % 2 === 0) return;
    
    
    const anim = player.state === "attack" ? "attack" : (player.moving ? "walk" : "idle");
    const info = anim === "attack" ? P_ATTACK : (anim === "walk" ? P_WALK : P_IDLE);
    const sheet = IMG["player_" + anim + (isArmed() ? "_sword" : "")];

    if (imgReady(sheet)) {
        const now = performance.now();
        let f = anim === "attack"
            ? Math.min(Math.floor((now - player.attackStart) / 1000 * info.fps), info.frames - 1)
            : Math.floor(now / 1000 * info.fps) % info.frames;

        const s = player.h / PLAYER_SPRITE_H;                       // scale so she is player.h tall
        ctx.save();
        ctx.translate(player.x + player.w / 2, player.y + player.h); // her feet
        if (player.facing < 0) ctx.scale(-1, 1);                    // the sheets look right, so flip them
        ctx.drawImage(sheet, f * PLAYER_FRAME_W, 0, PLAYER_FRAME_W, PLAYER_FRAME_H,
                      -PLAYER_FEET_X * s, -PLAYER_FEET_Y * s, PLAYER_FRAME_W * s, PLAYER_FRAME_H * s);
        ctx.restore();
    } else if (imgReady(IMG.player)) {                              // sheets missing: old single picture
        ctx.drawImage(IMG.player, player.x, player.y, player.w, player.h);
    } else {
        ctx.fillStyle = "royalblue";
        ctx.fillRect(player.x, player.y, player.w, player.h);
    }
}

function drawBoss() {
    const now = performance.now();
    const attacking = boss.state === "attack";
    const sheet = IMG["boss" + gameState.floor + (attacking ? "_attack" : "_idle")];

    if (imgReady(sheet)) {
        const frames = attacking ? ATTACK_FRAMES : IDLE_FRAMES;
        const fps = attacking ? ATTACK_FPS : IDLE_FPS;
        let f = Math.floor((now - (attacking ? boss.animStart : 0)) / 1000 * fps);
        f = attacking ? Math.min(f, frames - 1) : f % frames;

        const s = boss.h / BOSS_SPRITE;                      // scale so the boss is boss.h tall
        ctx.save();
        ctx.translate(boss.x + boss.w / 2, boss.y + boss.h); // the boss's feet
        if (boss.facing > 0) ctx.scale(-1, 1);               // the sheets look left, so flip them
        ctx.drawImage(sheet, f * BOSS_FRAME, 0, BOSS_FRAME, BOSS_FRAME,
                      -BOSS_FEET_X * s, -BOSS_FEET_Y * s, BOSS_FRAME * s, BOSS_FRAME * s);
        ctx.restore();
    } else {
        const still = IMG["boss" + gameState.floor];         // old single picture, if the sheets are missing
        if (imgReady(still)) {
            ctx.drawImage(still, boss.x, boss.y, boss.w, boss.h);
        } else {
            ctx.fillStyle = "crimson";
            ctx.fillRect(boss.x, boss.y, boss.w, boss.h);
        }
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

        ctx.globalAlpha = count > 0 ? 1 : 0.25; 
        drawIcon(name, s.x + 8, s.y + 8, s.w - 16);
        ctx.globalAlpha = 1;

        ctx.fillStyle = "white";
        ctx.font = "13px sans-serif";
        ctx.fillText(String(i + 1), s.x + 5, s.y + 15);      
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
    if (inExtraRoom) {
        const img = IMG["extra" + extraRoomNumber];
        if (imgReady(img)) ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        drawPlayer();
        ctx.font = "22px sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "white";
        ctx.fillText("Press E to go back", canvas.width / 2, canvas.height - 100);
        ctx.textAlign = "left";
        drawHotbar();
        drawOverlay();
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


    if (DEBUG) {
        ctx.strokeStyle = "pink";
        const p = playerBox();
        ctx.strokeRect(p.x, p.y, p.w, p.h);
        if (boss) { const b = bossBox(); ctx.strokeRect(b.x, b.y, b.w, b.h); }
        if (!inBossRoom && doorHere()) { ctx.strokeStyle = "yellow"; ctx.strokeRect(door.x, door.y, door.w, door.h); }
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
        options.body = JSON.stringify(body);     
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
    try { showGame(await api("/api/state", "GET"), false); }
    catch (err) { startMsg.textContent = "Could not load: " + err.message; }
};
restartBtn.onclick = async () => {
    try { showGame(await api("/api/reset", "POST"), true); }
    catch (err) { console.error(err); }
};


quitBtn.onclick = () => {
    music.pause();
    inChestRoom = false;
    inBossRoom = false;
    inExtraRoom = false;
    showScreen(startScreen);
    startMsg.textContent = "";
    refreshLoadButton();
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
}


// ---------- LOOP ----------
refreshLoadButton();
loop();


