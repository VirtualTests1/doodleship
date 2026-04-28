var gameState = {
    isRunning: false,
    isPaused: false,
    playerName: "Player",
    score: 0,
    combo: 0,
    maxCombo: 0,
    playerX: 50,
    playerY: 60,
    targetPlayerX: 50,
    targetPlayerY: 60,
    playerWidth: 5,
    playerHeight: 37,
    moveSpeed: 1.5,
    gameLoop: null,
    robots: [],
    obstacles: [],
    maxObstacles: 8,
    minObstacles: 4,
    spawnTimer: 0,
    spawnInterval: 120
};

var OBSTACLE_TYPES = {
    NORMAL: { name: 'normal', color: 'Yellow', speed: 1, points: 1, weight: 50 },
    DIAGONAL_LEFT: { name: 'diagonal_left', color: 'Orange', speed: 1.2, horizontalSpeed: 0.8, points: 2, weight: 15 },
    DIAGONAL_RIGHT: { name: 'diagonal_right', color: 'Orange', speed: 1.2, horizontalSpeed: -0.8, points: 2, weight: 15 },
    TRACKING: { name: 'tracking', color: 'Red', speed: 0.8, points: 3, weight: 10 },
    SLOW: { name: 'slow', color: 'Cyan', speed: 0.4, points: 1, weight: 8 },
    SPLITTER: { name: 'splitter', color: 'Magenta', speed: 1, points: 5, canSplit: true, weight: 2 }
};

var playerElement;
var scoreElement;
var comboElement;
var comboIndicator;
var robotContainer;
var scoreFloatContainer;
var gameWindow;
var tutorialOverlay;
var gameOverOverlay;
var finalScoreElement;
var maxComboElement;
var nameElement;
var playerNameInput;
var setNameBtn;
var newPlayerNameInput;
var changeNameBtn;

var keysPressed = {};
var mouseTarget = null;
var mouseHolding = false;

function initGame() {
    playerElement = document.querySelector("#player");
    scoreElement = document.querySelector("#score");
    comboElement = document.querySelector("#combo");
    comboIndicator = document.querySelector("#comboIndicator");
    robotContainer = document.querySelector("#robotContainer");
    scoreFloatContainer = document.querySelector("#scoreFloatContainer");
    gameWindow = document.querySelector("#gameWindow");
    tutorialOverlay = document.querySelector("#tutorialOverlay");
    gameOverOverlay = document.querySelector("#gameOverOverlay");
    finalScoreElement = document.querySelector("#finalScore");
    maxComboElement = document.querySelector("#maxCombo");
    nameElement = document.querySelector("#name");
    playerNameInput = document.querySelector("#playerNameInput");
    setNameBtn = document.querySelector("#setNameBtn");
    newPlayerNameInput = document.querySelector("#newPlayerNameInput");
    changeNameBtn = document.querySelector("#changeNameBtn");

    updatePlayerNameDisplay();

    document.querySelector("#startGameBtn").addEventListener("click", function() {
        if (playerNameInput && playerNameInput.value.trim()) {
            gameState.playerName = playerNameInput.value.trim();
            updatePlayerNameDisplay();
        }
        startGame();
    });
    
    document.querySelector("#restartBtn").addEventListener("click", function() {
        if (newPlayerNameInput && newPlayerNameInput.value.trim()) {
            gameState.playerName = newPlayerNameInput.value.trim();
            updatePlayerNameDisplay();
        }
        restartGame();
    });

    if (setNameBtn) {
        setNameBtn.addEventListener("click", function() {
            if (playerNameInput && playerNameInput.value.trim()) {
                gameState.playerName = playerNameInput.value.trim();
                updatePlayerNameDisplay();
            }
        });
    }

    if (changeNameBtn) {
        changeNameBtn.addEventListener("click", function() {
            if (newPlayerNameInput && newPlayerNameInput.value.trim()) {
                gameState.playerName = newPlayerNameInput.value.trim();
                updatePlayerNameDisplay();
            }
        });
    }

    if (nameElement) {
        nameElement.addEventListener("click", function() {
            var newName = prompt("Enter new player name:");
            if (newName && newName.trim()) {
                gameState.playerName = newName.trim();
                updatePlayerNameDisplay();
            }
        });
    }

    setupKeyboardControls();
    setupMouseControls();
    setupTouchControls();

    initializeObstacles();
}

function updatePlayerNameDisplay() {
    if (nameElement) {
        nameElement.innerHTML = gameState.playerName;
    }
    if (playerNameInput) {
        playerNameInput.value = gameState.playerName;
    }
    if (newPlayerNameInput) {
        newPlayerNameInput.value = gameState.playerName;
    }
}

function setupKeyboardControls() {
    document.addEventListener("keydown", function(e) {
        keysPressed[e.key.toLowerCase()] = true;
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
            e.preventDefault();
        }
    });

    document.addEventListener("keyup", function(e) {
        keysPressed[e.key.toLowerCase()] = false;
    });
}

function setupMouseControls() {
    gameWindow.addEventListener("mousedown", function(e) {
        mouseHolding = true;
        updateMouseTarget(e);
    });

    gameWindow.addEventListener("mousemove", function(e) {
        if (mouseHolding) {
            updateMouseTarget(e);
        }
    });

    gameWindow.addEventListener("mouseup", function() {
        mouseHolding = false;
        mouseTarget = null;
    });

    gameWindow.addEventListener("mouseleave", function() {
        mouseHolding = false;
        mouseTarget = null;
    });
}

function setupTouchControls() {
    gameWindow.addEventListener("touchstart", function(e) {
        e.preventDefault();
        mouseHolding = true;
        updateTouchTarget(e);
    });

    gameWindow.addEventListener("touchmove", function(e) {
        e.preventDefault();
        if (mouseHolding) {
            updateTouchTarget(e);
        }
    });

    gameWindow.addEventListener("touchend", function() {
        mouseHolding = false;
        mouseTarget = null;
    });
}

function updateMouseTarget(e) {
    var rect = gameWindow.getBoundingClientRect();
    var scaleX = 100 / rect.width;
    var scaleY = 100 / rect.height;
    
    mouseTarget = {
        x: (e.clientX - rect.left) * scaleX,
        y: (e.clientY - rect.top) * scaleY
    };
}

function updateTouchTarget(e) {
    if (e.touches.length > 0) {
        var touch = e.touches[0];
        var rect = gameWindow.getBoundingClientRect();
        var scaleX = 100 / rect.width;
        var scaleY = 100 / rect.height;
        
        mouseTarget = {
            x: (touch.clientX - rect.left) * scaleX,
            y: (touch.clientY - rect.top) * scaleY
        };
    }
}

function initializeObstacles() {
    robotContainer.innerHTML = "";
    gameState.obstacles = [];
    gameState.spawnTimer = 0;
    
    var initialCount = gameState.minObstacles;
    var allPositions = [3, 11, 19, 27, 35, 43, 51, 59, 67, 75, 83, 91];
    var shuffled = shuffleArray(allPositions);
    
    for (var i = 0; i < initialCount; i++) {
        var yOffset = Math.random() * 30;
        createObstacle(shuffled[i], 9 + yOffset, getRandomObstacleType(), true);
    }
}

function shuffleArray(array) {
    var shuffled = array.slice();
    for (var i = shuffled.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var temp = shuffled[i];
        shuffled[i] = shuffled[j];
        shuffled[j] = temp;
    }
    return shuffled;
}

function getRandomObstacleType() {
    var totalWeight = 0;
    for (var key in OBSTACLE_TYPES) {
        totalWeight += OBSTACLE_TYPES[key].weight;
    }
    
    var rand = Math.random() * totalWeight;
    var cumulative = 0;
    
    for (var key in OBSTACLE_TYPES) {
        cumulative += OBSTACLE_TYPES[key].weight;
        if (rand < cumulative) {
            return OBSTACLE_TYPES[key];
        }
    }
    
    return OBSTACLE_TYPES.NORMAL;
}

function createObstacle(x, y, type, isInitial) {
    if (gameState.obstacles.length >= gameState.maxObstacles) {
        return null;
    }
    
    var obstacle = {
        element: document.createElement("div"),
        x: x,
        y: y,
        type: type,
        speed: calculateBaseSpeed(type) * (1 + Math.random() * 0.3),
        horizontalSpeed: type.horizontalSpeed || 0,
        originalX: x,
        isActive: true,
        isNew: !isInitial,
        pendingReset: false,
        resetTimer: 0
    };
    
    obstacle.element.className = "obstacle obstacle-" + type.name;
    obstacle.element.style.left = x + "vw";
    obstacle.element.style.top = y + "vh";
    
    if (isInitial) {
        obstacle.element.classList.add("spawned");
    } else {
        setTimeout(function() {
            obstacle.element.classList.add("spawned");
        }, 50);
    }
    
    robotContainer.appendChild(obstacle.element);
    gameState.obstacles.push(obstacle);
    
    return obstacle;
}

function calculateBaseSpeed(type) {
    var baseSpeed = type.speed;
    var k = (Math.random() ** 2) * 5;
    if (k < 0.8) k = 0.8;
    return baseSpeed * k;
}

function startGame() {
    tutorialOverlay.style.display = "none";
    gameState.isRunning = true;
    gameLoop();
}

function gameLoop() {
    if (!gameState.isRunning) return;
    
    handlePlayerMovement();
    updatePlayerPosition();
    checkCollisions();
    updateObstacles();
    handleSpawning();
    
    gameState.gameLoop = requestAnimationFrame(gameLoop);
}

function handlePlayerMovement() {
    var moveX = 0;
    var moveY = 0;
    
    if (keysPressed['w'] || keysPressed['arrowup']) {
        moveY -= gameState.moveSpeed;
    }
    if (keysPressed['s'] || keysPressed['arrowdown']) {
        moveY += gameState.moveSpeed;
    }
    if (keysPressed['a'] || keysPressed['arrowleft']) {
        moveX -= gameState.moveSpeed;
    }
    if (keysPressed['d'] || keysPressed['arrowright']) {
        moveX += gameState.moveSpeed;
    }
    
    if (mouseTarget && mouseHolding) {
        var dx = mouseTarget.x - gameState.targetPlayerX;
        var dy = mouseTarget.y - gameState.targetPlayerY;
        var dist = Math.sqrt(dx * dx + dy * dy);
        
        if (dist > 2) {
            var speed = Math.min(gameState.moveSpeed * 1.5, dist * 0.1);
            moveX = (dx / dist) * speed;
            moveY = (dy / dist) * speed;
        }
    }
    
    gameState.targetPlayerX += moveX;
    gameState.targetPlayerY += moveY;
    
    gameState.targetPlayerX = Math.max(0, Math.min(95, gameState.targetPlayerX));
    gameState.targetPlayerY = Math.max(8, Math.min(93, gameState.targetPlayerY));
}

function updatePlayerPosition() {
    var smoothing = 0.2;
    
    gameState.playerX += (gameState.targetPlayerX - gameState.playerX) * smoothing;
    gameState.playerY += (gameState.targetPlayerY - gameState.playerY) * smoothing;
    
    playerElement.style.left = gameState.playerX + "vw";
    playerElement.style.top = gameState.playerY + "vh";
}

function checkCollisions() {
    var playerLeft = gameState.playerX;
    var playerRight = gameState.playerX + gameState.playerWidth;
    var playerTop = gameState.playerY;
    var playerBottom = gameState.playerY + 4;
    
    for (var i = 0; i < gameState.obstacles.length; i++) {
        var obstacle = gameState.obstacles[i];
        if (!obstacle.isActive) continue;
        
        var obsLeft = obstacle.x;
        var obsRight = obstacle.x + 5;
        var obsTop = obstacle.y;
        var obsBottom = obstacle.y + 4;
        
        if (playerRight > obsLeft && playerLeft < obsRight &&
            playerBottom > obsTop && playerTop < obsBottom) {
            gameOver();
            return;
        }
    }
}

function updateObstacles() {
    for (var i = gameState.obstacles.length - 1; i >= 0; i--) {
        var obstacle = gameState.obstacles[i];
        
        if (!obstacle.isActive) {
            continue;
        }
        
        if (obstacle.pendingReset) {
            obstacle.resetTimer++;
            if (obstacle.resetTimer > getResetDelay()) {
                resetObstacle(obstacle);
            }
            continue;
        }
        
        if (obstacle.type.name === 'tracking') {
            var dx = gameState.playerX - obstacle.x;
            var dy = gameState.playerY - obstacle.y;
            var dist = Math.sqrt(dx * dx + dy * dy);
            if (dist > 0) {
                obstacle.x += (dx / dist) * obstacle.speed * 0.25;
            }
        }
        
        if (obstacle.type.name === 'diagonal_left' || obstacle.type.name === 'diagonal_right') {
            obstacle.x += obstacle.horizontalSpeed;
            if (obstacle.x <= 0 || obstacle.x >= 95) {
                obstacle.horizontalSpeed *= -1;
            }
        }
        
        obstacle.y += obstacle.speed;
        obstacle.element.style.left = obstacle.x + "vw";
        obstacle.element.style.top = obstacle.y + "vh";
        
        if (obstacle.y >= 94) {
            onObstacleDodged(obstacle, i);
        }
    }
}

function getResetDelay() {
    var baseDelay = 60;
    var scoreFactor = Math.floor(gameState.score / 50);
    return Math.max(20, baseDelay - scoreFactor * 5);
}

function handleSpawning() {
    gameState.spawnTimer++;
    
    var dynamicInterval = gameState.spawnInterval - Math.floor(gameState.score / 100) * 10;
    dynamicInterval = Math.max(40, dynamicInterval);
    
    if (gameState.spawnTimer >= dynamicInterval) {
        gameState.spawnTimer = 0;
        
        if (gameState.obstacles.length < gameState.maxObstacles) {
            var activeCount = gameState.obstacles.filter(function(o) { 
                return o.isActive && !o.pendingReset; 
            }).length;
            
            if (activeCount < gameState.minObstacles + Math.floor(gameState.score / 100)) {
                spawnNewObstacle();
            }
        }
    }
}

function spawnNewObstacle() {
    var allPositions = [3, 11, 19, 27, 35, 43, 51, 59, 67, 75, 83, 91];
    var usedPositions = gameState.obstacles.map(function(o) { return Math.round(o.x); });
    
    var availablePositions = allPositions.filter(function(pos) {
        return usedPositions.indexOf(pos) === -1;
    });
    
    if (availablePositions.length === 0) {
        return;
    }
    
    var newX = availablePositions[Math.floor(Math.random() * availablePositions.length)];
    createObstacle(newX, 9, getRandomObstacleType(), false);
}

function onObstacleDodged(obstacle, index) {
    var points = obstacle.type.points * (1 + gameState.combo * 0.5);
    points = Math.floor(points);
    
    gameState.score += points;
    gameState.combo++;
    gameState.maxCombo = Math.max(gameState.maxCombo, gameState.combo);
    
    scoreElement.innerHTML = gameState.score;
    comboElement.innerHTML = gameState.combo;
    
    showScoreFloat(obstacle.x, 90, "+" + points);
    updateComboIndicator();
    
    if (obstacle.type.canSplit && Math.random() < 0.25) {
        createSplitObstacles(obstacle);
    }
    
    obstacle.pendingReset = true;
    obstacle.resetTimer = 0;
    obstacle.element.style.opacity = '0.3';
}

function createSplitObstacles(parentObstacle) {
    if (gameState.obstacles.length >= gameState.maxObstacles - 1) {
        return;
    }
    
    var splitTypes = [OBSTACLE_TYPES.NORMAL, OBSTACLE_TYPES.SLOW];
    
    for (var i = 0; i < 2; i++) {
        if (gameState.obstacles.length >= gameState.maxObstacles) break;
        
        var type = splitTypes[i % splitTypes.length];
        var newX = parentObstacle.x + (i === 0 ? -8 : 8);
        newX = Math.max(3, Math.min(91, newX));
        
        createObstacle(newX, 9, type, false);
    }
}

function resetObstacle(obstacle) {
    obstacle.pendingReset = false;
    obstacle.resetTimer = 0;
    obstacle.y = 9;
    
    var allPositions = [3, 11, 19, 27, 35, 43, 51, 59, 67, 75, 83, 91];
    var usedPositions = gameState.obstacles
        .filter(function(o) { return o !== obstacle && !o.pendingReset; })
        .map(function(o) { return Math.round(o.x); });
    
    var availablePositions = allPositions.filter(function(pos) {
        return usedPositions.indexOf(pos) === -1;
    });
    
    if (availablePositions.length > 0) {
        obstacle.x = availablePositions[Math.floor(Math.random() * availablePositions.length)];
    } else {
        obstacle.x = 3 + Math.floor(Math.random() * 12) * 8;
    }
    
    obstacle.type = getRandomObstacleType();
    obstacle.speed = calculateBaseSpeed(obstacle.type) * (1 + Math.random() * 0.3);
    obstacle.horizontalSpeed = obstacle.type.horizontalSpeed || 0;
    
    obstacle.element.className = "obstacle obstacle-" + obstacle.type.name;
    obstacle.element.style.opacity = '1';
    obstacle.element.classList.remove("spawned");
    
    setTimeout(function() {
        obstacle.element.classList.add("spawned");
    }, 50);
    
    obstacle.element.style.left = obstacle.x + "vw";
    obstacle.element.style.top = obstacle.y + "vh";
}

function showScoreFloat(x, y, text) {
    var floatEl = document.createElement("div");
    floatEl.className = "score-float";
    floatEl.innerHTML = text;
    floatEl.style.left = x + "vw";
    floatEl.style.top = y + "vh";
    
    if (gameState.combo >= 5) {
        floatEl.classList.add("combo-bonus");
    }
    
    scoreFloatContainer.appendChild(floatEl);
    
    var animation = floatEl.animate([
        { transform: 'translateY(0) scale(1)', opacity: 1 },
        { transform: 'translateY(-50px) scale(1.5)', opacity: 0 }
    ], {
        duration: 1000,
        easing: 'ease-out'
    });
    
    animation.onfinish = function() {
        floatEl.remove();
    };
}

function updateComboIndicator() {
    comboIndicator.style.display = 'block';
    
    if (gameState.combo >= 10) {
        comboIndicator.className = "combo-indicator combo-insane";
        comboIndicator.innerHTML = "🔥 INSANE COMBO x" + gameState.combo + "!";
    } else if (gameState.combo >= 5) {
        comboIndicator.className = "combo-indicator combo-great";
        comboIndicator.innerHTML = "💥 GREAT COMBO x" + gameState.combo + "!";
    } else if (gameState.combo >= 3) {
        comboIndicator.className = "combo-indicator combo-good";
        comboIndicator.innerHTML = "✨ GOOD COMBO x" + gameState.combo + "!";
    } else {
        comboIndicator.style.display = 'none';
    }
}

function gameOver() {
    gameState.isRunning = false;
    cancelAnimationFrame(gameState.gameLoop);
    
    playerElement.classList.add("explosion");
    
    setTimeout(function() {
        finalScoreElement.innerHTML = gameState.score;
        maxComboElement.innerHTML = gameState.maxCombo;
        if (newPlayerNameInput) {
            newPlayerNameInput.value = gameState.playerName;
        }
        gameOverOverlay.style.display = "flex";
    }, 500);
}

function restartGame() {
    gameOverOverlay.style.display = "none";
    playerElement.classList.remove("explosion");
    
    gameState.score = 0;
    gameState.combo = 0;
    gameState.maxCombo = 0;
    gameState.playerX = 50;
    gameState.playerY = 60;
    gameState.targetPlayerX = 50;
    gameState.targetPlayerY = 60;
    gameState.spawnTimer = 0;
    
    scoreElement.innerHTML = 0;
    comboElement.innerHTML = 0;
    comboIndicator.style.display = 'none';
    
    initializeObstacles();
    
    gameState.isRunning = true;
    gameLoop();
}

window.addEventListener("DOMContentLoaded", initGame);
