/**
 * Campus Snake & Ladder - Game Logic
 * A university-themed twist on the classic board game.
 */

document.addEventListener('DOMContentLoaded', () => {
    // --- Game Configuration ---
    const BOARD_SIZE = 100;
    const ROWS = 10;
    const COLS = 10;

    // Attributes Initial State
    let gameState = {
        playerPosition: 1,
        energy: 100,
        study: 0,
        stress: 0,
        isGameOver: false,
        isMoving: false
    };

    // Special Tiles: Ladders (Good) and Snakes (Bad)
    // Format: { destination: number, message: string, emoji: string, effects: { energy, study, stress } }
    const SPECIAL_TILES = {
        // Ladders (Good Events)
        4: { 
            dest: 25, 
            msg: "Found a great study group!", 
            emoji: "👥", 
            effects: { energy: -5, study: +15, stress: -10 } 
        },
        13: { 
            dest: 46, 
            msg: "Aced the midterm exam!", 
            emoji: "💯", 
            effects: { energy: -10, study: +20, stress: -15 } 
        },
        33: { 
            dest: 49, 
            msg: "Got a summer internship offer!", 
            emoji: "💼", 
            effects: { energy: -5, study: +10, stress: -5 } 
        },
        50: { 
            dest: 69, 
            msg: "Professor gave you a glowing recommendation!", 
            emoji: "📝", 
            effects: { energy: -5, study: +15, stress: -5 } 
        },
        62: { 
            dest: 81, 
            msg: "Completed a major research project!", 
            emoji: "🔬", 
            effects: { energy: -20, study: +25, stress: +10 } 
        },
        74: { 
            dest: 92, 
            msg: "Dean's List achievement!", 
            emoji: "🏆", 
            effects: { energy: 0, study: +20, stress: -10 } 
        },

        // Snakes (Bad Events)
        27: { 
            dest: 5, 
            msg: "Slept through an important lecture...", 
            emoji: "😴", 
            effects: { energy: +10, study: -10, stress: +15 } 
        },
        40: { 
            dest: 19, 
            msg: "Hard drive crashed before deadline!", 
            emoji: "💻", 
            effects: { energy: -10, study: -5, stress: +30 } 
        },
        54: { 
            dest: 35, 
            msg: "Forgot about a surprise quiz.", 
            emoji: "❓", 
            effects: { energy: -5, study: -10, stress: +20 } 
        },
        76: { 
            dest: 58, 
            msg: "Failed a prerequisite course.", 
            emoji: "❌", 
            effects: { energy: -15, study: -20, stress: +25 } 
        },
        89: { 
            dest: 68, 
            msg: "Burnout! Too many late nights.", 
            emoji: "😫", 
            effects: { energy: -30, study: -5, stress: +40 } 
        },
        99: { 
            dest: 41, 
            msg: "Missing credits for graduation!", 
            emoji: "🚫", 
            effects: { energy: -10, study: -10, stress: +50 } 
        }
    };

    // --- DOM Elements ---
    const boardEl = document.getElementById('board');
    const rollBtn = document.getElementById('roll-btn');
    const diceResultEl = document.getElementById('dice-result');
    const currentPosEl = document.getElementById('current-position');
    const energyBar = document.getElementById('energy-bar');
    const energyVal = document.getElementById('energy-val');
    const studyBar = document.getElementById('study-bar');
    const studyVal = document.getElementById('study-val');
    const stressBar = document.getElementById('stress-bar');
    const stressVal = document.getElementById('stress-val');
    const logMessages = document.getElementById('log-messages');
    const popupOverlay = document.getElementById('popup-overlay');
    const popupTitle = document.getElementById('popup-title');
    const popupEmoji = document.getElementById('popup-emoji');
    const popupMsg = document.getElementById('popup-message');
    const popupEffects = document.getElementById('popup-effects');
    const popupClose = document.getElementById('popup-close');
    const resultOverlay = document.getElementById('result-overlay');
    const resultTitle = document.getElementById('result-title');
    const resultEmoji = document.getElementById('result-emoji');
    const resultMsg = document.getElementById('result-message');
    const scoreDetails = document.getElementById('score-details');
    const restartBtn = document.getElementById('restart-btn');

    // --- Initialization ---
    function initBoard() {
        boardEl.innerHTML = '';
        // Create tiles in reverse order for zigzag display
        // Tile 1 is bottom-left, Tile 100 is top-left/right depending on row
        for (let r = ROWS - 1; r >= 0; r--) {
            const isRowEven = r % 2 === 0;
            if (isRowEven) {
                // Left to right: (9, 8, 7...) -> Tiles are actually (r*10 + 1) to (r*10 + 10)
                for (let c = 0; c < COLS; c++) {
                    createTile(r * 10 + c + 1);
                }
            } else {
                // Right to left
                for (let c = COLS - 1; c >= 0; c--) {
                    createTile(r * 10 + c + 1);
                }
            }
        }
        updatePlayerToken();
    }

    function createTile(number) {
        const tile = document.createElement('div');
        tile.className = 'tile';
        tile.id = `tile-${number}`;
        
        const numSpan = document.createElement('span');
        numSpan.className = 'tile-number';
        numSpan.textContent = number;
        tile.appendChild(numSpan);

        // Visual indicator for special tiles
        if (SPECIAL_TILES[number]) {
            const isLadder = SPECIAL_TILES[number].dest > number;
            tile.classList.add(isLadder ? 'special-ladder' : 'special-snake');
            const icon = document.createElement('span');
            icon.style.fontSize = '1.2rem';
            icon.textContent = SPECIAL_TILES[number].emoji;
            tile.appendChild(icon);
        }

        boardEl.appendChild(tile);
    }

    function updatePlayerToken() {
        // Remove existing token and active class
        const oldToken = document.getElementById('player-token');
        if (oldToken) oldToken.remove();
        
        document.querySelectorAll('.tile.active-tile').forEach(t => t.classList.remove('active-tile'));

        // Create new token at current position
        const currentTile = document.getElementById(`tile-${gameState.playerPosition}`);
        if (currentTile) {
            currentTile.classList.add('active-tile');
            const token = document.createElement('div');
            token.id = 'player-token';
            token.textContent = '🎓';
            currentTile.appendChild(token);
        }
        currentPosEl.textContent = gameState.playerPosition;
    }

    // --- Game Actions ---

    async function rollDice() {
        if (gameState.isGameOver || gameState.isMoving) return;

        gameState.isMoving = true;
        rollBtn.disabled = true;

        // Visual dice roll effect
        let roll = 0;
        for (let i = 0; i < 10; i++) {
            roll = Math.floor(Math.random() * 6) + 1;
            diceResultEl.textContent = roll;
            await new Promise(r => setTimeout(r, 50));
        }

        addLog(`Rolled a ${roll}.`);
        await movePlayer(roll);
        
        gameState.isMoving = false;
        if (!gameState.isGameOver) rollBtn.disabled = false;
    }

    async function movePlayer(steps) {
        const startPos = gameState.playerPosition;
        let targetPos = startPos + steps;

        // Can't overshoot 100
        if (targetPos > BOARD_SIZE) {
            addLog("Too high! Need exact roll to reach 100.");
            return;
        }

        // Move step by step
        for (let i = 1; i <= steps; i++) {
            gameState.playerPosition++;
            updatePlayerToken();
            
            // Deduct basic energy for movement
            updateAttributes({ energy: -1, stress: +0.5 });
            
            if (checkGameOver()) return;
            await new Promise(r => setTimeout(r, 300));
        }

        // Check for special tiles
        if (SPECIAL_TILES[gameState.playerPosition]) {
            await handleSpecialTile(gameState.playerPosition);
        }
    }

    async function handleSpecialTile(pos) {
        const event = SPECIAL_TILES[pos];
        
        // Show Popup
        popupTitle.textContent = event.dest > pos ? "Good News!" : "Setback!";
        popupEmoji.textContent = event.emoji;
        popupMsg.textContent = event.msg;
        
        let effectStr = "";
        if (event.effects.energy !== 0) effectStr += `Energy ${event.effects.energy > 0 ? '+' : ''}${event.effects.energy} `;
        if (event.effects.study !== 0) effectStr += `Study ${event.effects.study > 0 ? '+' : ''}${event.effects.study} `;
        if (event.effects.stress !== 0) effectStr += `Stress ${event.effects.stress > 0 ? '+' : ''}${event.effects.stress} `;
        popupEffects.textContent = effectStr;

        popupOverlay.classList.remove('hidden');
        
        // Wait for user to close popup
        await new Promise(resolve => {
            const closeHandler = () => {
                popupOverlay.classList.add('hidden');
                popupClose.removeEventListener('click', closeHandler);
                resolve();
            };
            popupClose.addEventListener('click', closeHandler);
        });

        // Apply effects
        updateAttributes(event.effects);
        addLog(`${event.emoji} ${event.msg}`);

        // Move to destination
        gameState.playerPosition = event.dest;
        updatePlayerToken();
        
        checkGameOver();
    }

    function updateAttributes(effects) {
        if (effects.energy) gameState.energy = Math.max(0, Math.min(100, gameState.energy + effects.energy));
        if (effects.study) gameState.study = Math.max(0, Math.min(100, gameState.study + effects.study));
        if (effects.stress) gameState.stress = Math.max(0, Math.min(100, gameState.stress + effects.stress));

        // Update UI
        energyBar.style.width = `${gameState.energy}%`;
        energyVal.textContent = Math.round(gameState.energy);
        
        studyBar.style.width = `${gameState.study}%`;
        studyVal.textContent = Math.round(gameState.study);
        
        stressBar.style.width = `${gameState.stress}%`;
        stressVal.textContent = Math.round(gameState.stress);

        // Visual feedback for stress
        if (gameState.stress > 80) {
            stressBar.parentElement.classList.add('shake');
        } else {
            stressBar.parentElement.classList.remove('shake');
        }
    }

    function addLog(msg) {
        const p = document.createElement('p');
        p.textContent = msg;
        logMessages.prepend(p);
    }

    function checkGameOver() {
        if (gameState.playerPosition >= BOARD_SIZE) {
            endGame(true, "Congratulations! You've graduated with honors!");
            return true;
        }
        if (gameState.energy <= 0) {
            endGame(false, "Exhausted! You ran out of energy and had to take a break from campus.");
            return true;
        }
        if (gameState.stress >= 100) {
            endGame(false, "Too much stress! You need to prioritize your mental health.");
            return true;
        }
        return false;
    }

    function endGame(isWin, message) {
        gameState.isGameOver = true;
        rollBtn.disabled = true;

        resultTitle.textContent = isWin ? "🎓 Graduation Day!" : "🎒 Semester Break";
        resultEmoji.textContent = isWin ? "🎉" : "📉";
        resultMsg.textContent = message;

        // Calculate score
        const score = isWin 
            ? Math.round((gameState.study * 10) + (gameState.energy * 5) - (gameState.stress * 2))
            : Math.round(gameState.study * 5);

        scoreDetails.innerHTML = `
            <p><strong>Final Statistics:</strong></p>
            <ul>
                <li>Position reached: ${gameState.playerPosition}</li>
                <li>Study Points: ${Math.round(gameState.study)}</li>
                <li>Remaining Energy: ${Math.round(gameState.energy)}</li>
                <li>Final Stress Level: ${Math.round(gameState.stress)}</li>
            </ul>
            <p style="margin-top:15px; font-size:1.2rem; color:var(--primary)">
                <strong>Campus Score: ${score}</strong>
            </p>
        `;

        resultOverlay.classList.remove('hidden');
    }

    function restartGame() {
        gameState = {
            playerPosition: 1,
            energy: 100,
            study: 0,
            stress: 0,
            isGameOver: false,
            isMoving: false
        };
        
        diceResultEl.textContent = '-';
        logMessages.innerHTML = '<p>Welcome back! Let\'s try to graduate this time.</p>';
        resultOverlay.classList.add('hidden');
        rollBtn.disabled = false;
        
        updateAttributes({}); // Refresh UI
        initBoard();
    }

    // --- Event Listeners ---
    rollBtn.addEventListener('click', rollDice);
    restartBtn.addEventListener('click', restartGame);

    // Initial setup
    initBoard();
});
