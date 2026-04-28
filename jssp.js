var gameState = {
    isRunning: false,
    isPaused: false,
    playerName: "",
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
    obstacles: []
};

var OBSTACLE_TYPES = {
    NORMAL: { name: 'normal', color: 'Yellow', speed: 1, points: 1 },
    DIAGONAL_LEFT: { name: 'diagonal_left', color: 'Orange', speed: 1.2, horizontalSpeed: 0.8, points: 2 },
    DIAGONAL_RIGHT: { name: 'diagonal_right', color: 'Orange', speed: 1.2, horizontalSpeed: -0.8, points: 2 },
    TRACKING: { name: 'tracking', color: 'Red', speed: 0.8, points: 3 },
    SLOW: { name: 'slow', color: 'Cyan', speed: 0.4, points: 1 },
    SPLITTER: { name: 'splitter', color: 'Magenta', speed: 1, points: 5, canSplit: true }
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

    gameState.playerName = prompt("Enter your name: ") || "Player";
    document.querySelector("#name").innerHTML = gameState.playerName;

    document.querySelector("#startGameBtn").addEventListener("click", startGame);
    document.querySelector("#restartBtn").addEventListener("click", restartGame);

    setupKeyboardControls();
    setupMouseControls();
    setupTouchControls();

    initializeObstacles();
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
    
    var initialPositions = [3, 11, 19, 27, 35, 43, 51, 59, 67, 75, 83, 91];
    
    for (var i = 0; i < initialPositions.length; i++) {
        createObstacle(initialPositions[i], 9, getRandomObstacleType(), true);
    }
}

function getRandomObstacleType() {
    var rand = Math.random();
    if (rand < 0.5) {
        return OBSTACLE_TYPES.NORMAL;
    } else if (rand < 0.65) {
        return Math.random() < 0.5 ? OBSTACLE_TYPES.DIAGONAL_LEFT : OBSTACLE_TYPES.DIAGONAL_RIGHT;
    } else if (rand < 0.80) {
        return OBSTACLE_TYPES.TRACKING;
    } else if (rand < 0.90) {
        return OBSTACLE_TYPES.SLOW;
    } else {
        return OBSTACLE_TYPES.SPLITTER;
    }
}

function createObstacle(x, y, type, isInitial) {
    var obstacle = {
        element: document.createElement("div"),
        x: x,
        y: y,
        type: type,
        speed: calculateBaseSpeed(type) * (1 + Math.random() * 0.5),
        horizontalSpeed: type.horizontalSpeed || 0,
        originalX: x,
        isActive: true,
        isNew: !isInitial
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
    var k = (Math.random() ** 2) * 7;
    if (k < 1) k = 1;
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
        if (!obstacle.isActive) continue;
        
        if (obstacle.type.name === 'tracking') {
            var dx = gameState.playerX - obstacle.x;
            var dy = gameState.playerY - obstacle.y;
            var dist = Math.sqrt(dx * dx + dy * dy);
            if (dist > 0) {
                obstacle.x += (dx / dist) * obstacle.speed * 0.3;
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
    
    if (obstacle.type.canSplit && Math.random() < 0.5) {
        createSplitObstacles(obstacle);
    }
    
    resetObstacle(obstacle);
}

function createSplitObstacles(parentObstacle) {
    var splitTypes = [OBSTACLE_TYPES.NORMAL, OBSTACLE_TYPES.SLOW];
    
    for (var i = 0; i < 2; i++) {
        var type = splitTypes[i % splitTypes.length];
        var newX = parentObstacle.x + (i === 0 ? -6 : 6);
        newX = Math.max(3, Math.min(91, newX));
        
        createObstacle(newX, 9, type, false);
    }
}

function resetObstacle(obstacle) {
    obstacle.y = 9;
    obstacle.x = 3 + Math.floor(Math.random() * 12) * 8;
    obstacle.type = getRandomObstacleType();
    obstacle.speed = calculateBaseSpeed(obstacle.type) * (1 + Math.random() * 0.5);
    obstacle.horizontalSpeed = obstacle.type.horizontalSpeed || 0;
    
    obstacle.element.className = "obstacle obstacle-" + obstacle.type.name;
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
    
    scoreElement.innerHTML = 0;
    comboElement.innerHTML = 0;
    comboIndicator.style.display = 'none';
    
    initializeObstacles();
    
    gameState.playerName = prompt("Enter new player name: ") || "Player";
    document.querySelector("#name").innerHTML = gameState.playerName;
    
    gameState.isRunning = true;
    gameLoop();
}

window.addEventListener("DOMContentLoaded", initGame);
