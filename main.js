/**
 * Main Application Controller
 * Handles screen transitions, user interactions, and game management
 */

class CasinoApp {
    constructor() {
        this.currentScreen = 'login';
        this.currentGame = null;
        this.userBalance = 0;
        this.isInitialized = false;
        
        this.init();
    }

    /**
     * Initialize the application
     */
    async init() {
        if (this.isInitialized) return;
        
        // Wait for DOM to be ready
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => this.init());
            return;
        }

        // Check if user is already logged in
        await this.checkExistingSession();
        
        // Setup event listeners
        this.setupEventListeners();
        
        // Initialize screens
        this.initializeScreens();
        
        this.isInitialized = true;
        console.log('🎰 Casino App initialized');
    }

    /**
     * Check for existing session
     */
    async checkExistingSession() {
        const apiKey = window.tornAPI?.getAPIKey();
        const paymentVerified = window.tornAPI?.getCachedPaymentVerification();
        
        if (apiKey && paymentVerified) {
            try {
                const userData = window.tornAPI.getCachedUserData();
                if (userData) {
                    this.userBalance = userData.money;
                    this.showScreen('casino');
                    this.updateUserInterface(userData);
                    return;
                }
            } catch (error) {
                console.error('Session check failed:', error);
                this.logout();
            }
        }
        
        this.showScreen('login');
    }

    /**
     * Setup event listeners
     */
    setupEventListeners() {
        // Login form
        const loginBtn = document.getElementById('loginBtn');
        const apiKeyInput = document.getElementById('apiKey');
        
        if (loginBtn) {
            loginBtn.addEventListener('click', () => this.handleLogin());
        }
        
        if (apiKeyInput) {
            apiKeyInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.handleLogin();
                }
            });
        }

        // Logout button
        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => this.logout());
        }

        // Game cards
        const gameCards = document.querySelectorAll('.game-card');
        gameCards.forEach(card => {
            card.addEventListener('click', () => {
                const gameType = card.getAttribute('data-game');
                this.startGame(gameType);
            });
        });

        // Back to lobby button
        const backToLobby = document.getElementById('backToLobby');
        if (backToLobby) {
            backToLobby.addEventListener('click', () => {
                this.showScreen('casino');
            });
        }

        // Game-specific event listeners
        this.setupGameEventListeners();
    }

    /**
     * Setup game-specific event listeners
     */
    setupGameEventListeners() {
        // Slots game
        const spinBtn = document.getElementById('spinBtn');
        if (spinBtn) {
            spinBtn.addEventListener('click', () => this.playSlots());
        }

        // Blackjack game
        const dealBtn = document.getElementById('dealBtn');
        const hitBtn = document.getElementById('hitBtn');
        const standBtn = document.getElementById('standBtn');
        const doubleBtn = document.getElementById('doubleBtn');

        if (dealBtn) dealBtn.addEventListener('click', () => this.playBlackjack('deal'));
        if (hitBtn) hitBtn.addEventListener('click', () => this.playBlackjack('hit'));
        if (standBtn) standBtn.addEventListener('click', () => this.playBlackjack('stand'));
        if (doubleBtn) doubleBtn.addEventListener('click', () => this.playBlackjack('double'));
    }

    /**
     * Initialize screens
     */
    initializeScreens() {
        // Hide all screens except active one
        const screens = document.querySelectorAll('.screen');
        screens.forEach(screen => {
            screen.classList.remove('active');
        });
        
        this.showScreen(this.currentScreen);
    }

    /**
     * Show specific screen
     */
    showScreen(screenName) {
        const screens = document.querySelectorAll('.screen');
        screens.forEach(screen => {
            screen.classList.remove('active');
        });

        const targetScreen = document.getElementById(`${screenName}Screen`);
        if (targetScreen) {
            targetScreen.classList.add('active');
            this.currentScreen = screenName;
        }
    }

    /**
     * Show loading overlay
     */
    showLoading(message = 'Loading...') {
        const loadingScreen = document.getElementById('loadingScreen');
        const loadingText = loadingScreen?.querySelector('p');
        
        if (loadingScreen) {
            if (loadingText) loadingText.textContent = message;
            loadingScreen.classList.add('active');
        }
    }

    /**
     * Hide loading overlay
     */
    hideLoading() {
        const loadingScreen = document.getElementById('loadingScreen');
        if (loadingScreen) {
            loadingScreen.classList.remove('active');
        }
    }

    /**
     * Handle login process
     */
    async handleLogin() {
        const apiKeyInput = document.getElementById('apiKey');
        const loginStatus = document.getElementById('loginStatus');
        const apiKey = apiKeyInput?.value?.trim();

        if (!apiKey) {
            this.showLoginStatus('Please enter your API key', 'error');
            return;
        }

        if (!window.tornAPI.isValidAPIKeyFormat(apiKey)) {
            this.showLoginStatus('Invalid API key format', 'error');
            return;
        }

        this.showLoading('Verifying API key and payment...');

        try {
            // Test API key
            await window.tornAPI.testAPIKey(apiKey);
            window.tornAPI.setAPIKey(apiKey);

            // Get access status (includes payment verification)
            const accessStatus = await window.tornAPI.getAccessStatus();

            this.hideLoading();

            if (accessStatus.hasAccess) {
                this.userBalance = accessStatus.userData.money;
                this.showLoginStatus('Access granted! Welcome to the casino.', 'success');
                
                setTimeout(() => {
                    this.showScreen('casino');
                    this.updateUserInterface(accessStatus.userData);
                }, 1500);
            } else {
                this.showLoginStatus(accessStatus.reason, 'error');
            }

        } catch (error) {
            this.hideLoading();
            this.showLoginStatus(`Login failed: ${error.message}`, 'error');
        }
    }

    /**
     * Show login status message
     */
    showLoginStatus(message, type) {
        const loginStatus = document.getElementById('loginStatus');
        if (loginStatus) {
            loginStatus.textContent = message;
            loginStatus.className = `login-status ${type}`;
        }
    }

    /**
     * Update user interface with user data
     */
    updateUserInterface(userData) {
        // Update header information
        const userName = document.getElementById('userName');
        const userMoney = document.getElementById('userMoney');
        const userLevel = document.getElementById('userLevel');
        const gameBalance = document.getElementById('gameBalance');

        if (userName) userName.textContent = userData.name;
        if (userMoney) userMoney.textContent = this.formatMoney(userData.money);
        if (userLevel) userLevel.textContent = `Level ${userData.level}`;
        if (gameBalance) gameBalance.textContent = this.formatMoney(userData.money);

        this.userBalance = userData.money;
    }

    /**
     * Format money display
     */
    formatMoney(amount) {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
        }).format(amount);
    }

    /**
     * Start a game
     */
    startGame(gameType) {
        this.currentGame = gameType;
        this.showScreen('game');
        
        // Update game title
        const gameTitle = document.getElementById('currentGameTitle');
        const gameNames = {
            slots: 'Slot Machine',
            blackjack: 'Blackjack',
            roulette: 'Roulette',
            poker: 'Video Poker',
            dice: 'Dice Roll',
            crash: 'Crash',
            baccarat: 'Baccarat',
            keno: 'Keno'
        };
        
        if (gameTitle) {
            gameTitle.textContent = gameNames[gameType] || 'Game';
        }

        // Show appropriate game content
        const gameContents = document.querySelectorAll('.game-content');
        gameContents.forEach(content => {
            content.classList.remove('active');
        });

        const targetGame = document.getElementById(`${gameType}Game`);
        if (targetGame) {
            targetGame.classList.add('active');
        }

        // Initialize game-specific UI
        this.initializeGameUI(gameType);
    }

    /**
     * Initialize game-specific UI
     */
    initializeGameUI(gameType) {
        switch (gameType) {
            case 'slots':
                this.initializeSlotsUI();
                break;
            case 'blackjack':
                this.initializeBlackjackUI();
                break;
            case 'roulette':
                this.initializeRouletteUI();
                break;
            case 'poker':
                this.initializePokerUI();
                break;
            case 'dice':
                this.initializeDiceUI();
                break;
            case 'crash':
                this.initializeCrashUI();
                break;
            case 'baccarat':
                this.initializeBaccaratUI();
                break;
            case 'keno':
                this.initializeKenoUI();
                break;
        }
    }

    /**
     * Initialize slots UI
     */
    initializeSlotsUI() {
        const slotsResult = document.getElementById('slotsResult');
        if (slotsResult) {
            slotsResult.textContent = '';
            slotsResult.className = 'slots-result';
        }

        // Reset reels
        for (let i = 1; i <= 3; i++) {
            const reel = document.getElementById(`reel${i}`);
            if (reel) {
                const symbol = reel.querySelector('.symbol');
                if (symbol) {
                    symbol.textContent = '❓';
                }
            }
        }
    }

    /**
     * Initialize blackjack UI
     */
    initializeBlackjackUI() {
        const dealerCards = document.getElementById('dealerCards');
        const playerCards = document.getElementById('playerCards');
        const dealerValue = document.getElementById('dealerValue');
        const playerValue = document.getElementById('playerValue');
        const blackjackResult = document.getElementById('blackjackResult');

        if (dealerCards) dealerCards.innerHTML = '';
        if (playerCards) playerCards.innerHTML = '';
        if (dealerValue) dealerValue.textContent = '0';
        if (playerValue) playerValue.textContent = '0';
        if (blackjackResult) {
            blackjackResult.textContent = '';
            blackjackResult.className = 'blackjack-result';
        }

        // Reset button states
        this.updateBlackjackButtons(false, false, false, false);
    }

    /**
     * Play slots game
     */
    async playSlots() {
        const betInput = document.getElementById('slotsBet');
        const spinBtn = document.getElementById('spinBtn');
        const slotsResult = document.getElementById('slotsResult');
        
        const betAmount = parseInt(betInput?.value) || 100;
        
        if (betAmount > this.userBalance) {
            this.showGameMessage('slotsResult', 'Insufficient funds!', 'lose');
            return;
        }

        // Disable spin button
        if (spinBtn) spinBtn.disabled = true;

        try {
            // Animate reels
            this.animateSlotReels();

            // Play the game
            const result = await window.casinoGames.playGame('slots', 'spin', {
                betAmount,
                timestamp: Date.now()
            });

            // Update reels with results
            setTimeout(() => {
                this.updateSlotReels(result.reels);
                this.updateBalance(result.netResult);
                
                // Show result
                if (result.isWin) {
                    this.showGameMessage('slotsResult', 
                        `🎉 You won ${this.formatMoney(result.winAmount)}! (${result.multiplier}x)`, 'win');
                } else {
                    this.showGameMessage('slotsResult', 
                        `Better luck next time! Lost ${this.formatMoney(betAmount)}`, 'lose');
                }

                // Re-enable spin button
                if (spinBtn) spinBtn.disabled = false;
            }, 1500);

        } catch (error) {
            console.error('Slots game error:', error);
            this.showGameMessage('slotsResult', `Error: ${error.message}`, 'lose');
            if (spinBtn) spinBtn.disabled = false;
        }
    }

    /**
     * Animate slot reels
     */
    animateSlotReels() {
        for (let i = 1; i <= 3; i++) {
            const reel = document.getElementById(`reel${i}`);
            if (reel) {
                reel.classList.add('spinning');
                setTimeout(() => {
                    reel.classList.remove('spinning');
                }, 1500 + (i * 200)); // Stagger the stops
            }
        }
    }

    /**
     * Update slot reels with results
     */
    updateSlotReels(reels) {
        reels.forEach((symbol, index) => {
            const reel = document.getElementById(`reel${index + 1}`);
            if (reel) {
                const symbolElement = reel.querySelector('.symbol');
                if (symbolElement) {
                    symbolElement.textContent = symbol;
                }
            }
        });
    }

    /**
     * Play blackjack game
     */
    async playBlackjack(action) {
        const betInput = document.getElementById('blackjackBet');
        const betAmount = parseInt(betInput?.value) || 100;

        if (action === 'deal' && betAmount > this.userBalance) {
            this.showGameMessage('blackjackResult', 'Insufficient funds!', 'lose');
            return;
        }

        try {
            const result = await window.casinoGames.playGame('blackjack', action, {
                betAmount,
                timestamp: Date.now()
            });

            this.updateBlackjackUI(result);

            if (result.gameState === 'finished') {
                this.updateBalance(result.netResult || (result.isWin ? result.winAmount - betAmount : -betAmount));
                this.showBlackjackResult(result);
            }

        } catch (error) {
            console.error('Blackjack game error:', error);
            this.showGameMessage('blackjackResult', `Error: ${error.message}`, 'lose');
        }
    }

    /**
     * Update blackjack UI
     */
    updateBlackjackUI(result) {
        // Update cards
        this.updateCards('dealerCards', result.dealerHand);
        this.updateCards('playerCards', result.playerHand);

        // Update values
        const dealerValue = document.getElementById('dealerValue');
        const playerValue = document.getElementById('playerValue');
        
        if (dealerValue) dealerValue.textContent = result.dealerValue || 0;
        if (playerValue) playerValue.textContent = result.playerValue || 0;

        // Update button states
        const canHit = result.gameState === 'playing' && result.playerValue < 21;
        const canStand = result.gameState === 'playing';
        const canDouble = result.gameState === 'playing' && result.playerHand?.length === 2;
        const canDeal = result.gameState === 'finished' || result.gameState === 'waiting';

        this.updateBlackjackButtons(canDeal, canHit, canStand, canDouble);
    }

    /**
     * Update card display
     */
    updateCards(containerId, cards) {
        const container = document.getElementById(containerId);
        if (!container || !cards) return;

        container.innerHTML = '';
        
        cards.forEach(card => {
            const cardElement = document.createElement('div');
            cardElement.className = 'card';
            
            if (card.suit === '♥' || card.suit === '♦') {
                cardElement.classList.add('red');
            }
            
            cardElement.textContent = card.display || `${card.rank}${card.suit}`;
            container.appendChild(cardElement);
        });
    }

    /**
     * Update blackjack button states
     */
    updateBlackjackButtons(canDeal, canHit, canStand, canDouble) {
        const dealBtn = document.getElementById('dealBtn');
        const hitBtn = document.getElementById('hitBtn');
        const standBtn = document.getElementById('standBtn');
        const doubleBtn = document.getElementById('doubleBtn');

        if (dealBtn) dealBtn.disabled = !canDeal;
        if (hitBtn) hitBtn.disabled = !canHit;
        if (standBtn) standBtn.disabled = !canStand;
        if (doubleBtn) doubleBtn.disabled = !canDouble;
    }

    /**
     * Show blackjack result
     */
    showBlackjackResult(result) {
        const messages = {
            'blackjack': '🎉 Blackjack! You win!',
            'player_wins': '🎉 You win!',
            'dealer_wins': '💸 Dealer wins',
            'dealer_bust': '🎉 Dealer busts! You win!',
            'bust': '💥 Bust! You lose',
            'push': '🤝 Push - It\'s a tie'
        };

        const message = messages[result.result] || 'Game over';
        const type = result.isWin ? 'win' : (result.result === 'push' ? 'push' : 'lose');
        
        this.showGameMessage('blackjackResult', message, type);
    }

    /**
     * Show game message
     */
    showGameMessage(elementId, message, type) {
        const element = document.getElementById(elementId);
        if (element) {
            element.textContent = message;
            element.className = `${elementId.replace('Result', '-result')} ${type}`;
        }
    }

    /**
     * Update user balance
     */
    updateBalance(change) {
        this.userBalance += change;
        
        // Update cached user data
        window.tornAPI?.updateCachedMoney(this.userBalance);
        
        // Update UI
        const userMoney = document.getElementById('userMoney');
        const gameBalance = document.getElementById('gameBalance');
        
        if (userMoney) userMoney.textContent = this.formatMoney(this.userBalance);
        if (gameBalance) gameBalance.textContent = this.formatMoney(this.userBalance);
    }

    /**
     * Initialize roulette UI
     */
    initializeRouletteUI() {
        this.generateRouletteNumbers();
        this.setupRouletteBetting();
        const rouletteResult = document.getElementById('rouletteResult');
        if (rouletteResult) {
            rouletteResult.textContent = '';
            rouletteResult.className = 'roulette-result';
        }
    }

    generateRouletteNumbers() {
        const numberGrid = document.getElementById('numberGrid');
        if (!numberGrid) return;

        numberGrid.innerHTML = '';
        const redNumbers = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36];
        
        for (let i = 0; i <= 36; i++) {
            const btn = document.createElement('button');
            btn.className = 'number-btn';
            btn.textContent = i.toString();
            btn.setAttribute('data-number', i);
            
            if (i === 0) {
                btn.classList.add('green');
            } else if (redNumbers.includes(i)) {
                btn.classList.add('red');
            }
            
            btn.addEventListener('click', () => this.placeRouletteBet(i.toString()));
            numberGrid.appendChild(btn);
        }
    }

    setupRouletteBetting() {
        const betButtons = document.querySelectorAll('#rouletteGame .bet-btn');
        betButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                const betType = btn.getAttribute('data-bet');
                this.placeRouletteBet(betType);
            });
        });

        const spinBtn = document.getElementById('spinRouletteBtn');
        const clearBtn = document.getElementById('clearBetsBtn');
        
        if (spinBtn) spinBtn.addEventListener('click', () => this.spinRoulette());
        if (clearBtn) clearBtn.addEventListener('click', () => this.clearRouletteBets());
    }

    async placeRouletteBet(betType) {
        const betInput = document.getElementById('rouletteBet');
        const betAmount = parseInt(betInput?.value) || 100;
        
        if (betAmount > this.userBalance) {
            this.showGameMessage('rouletteResult', 'Insufficient funds!', 'lose');
            return;
        }

        try {
            await window.casinoGames.playGame('roulette', 'placeBet', {
                betAmount,
                betType,
                timestamp: Date.now()
            });
            
            // Visual feedback
            const targetBtn = document.querySelector(`[data-bet="${betType}"], [data-number="${betType}"]`);
            if (targetBtn) targetBtn.classList.add('selected');
            
        } catch (error) {
            this.showGameMessage('rouletteResult', `Error: ${error.message}`, 'lose');
        }
    }

    async spinRoulette() {
        try {
            const result = await window.casinoGames.playGame('roulette', 'spin', {
                timestamp: Date.now()
            });

            // Animate wheel
            const wheel = document.getElementById('rouletteWheel');
            const winningNumber = document.getElementById('winningNumber');
            
            if (wheel) wheel.classList.add('spinning');
            if (winningNumber) winningNumber.textContent = result.winningNumber;

            setTimeout(() => {
                if (wheel) wheel.classList.remove('spinning');
                this.updateBalance(result.netResult);
                
                if (result.isWin) {
                    this.showGameMessage('rouletteResult', 
                        `🎉 Number ${result.winningNumber} (${result.color})! Won ${this.formatMoney(result.totalWin)}!`, 'win');
                } else {
                    this.showGameMessage('rouletteResult', 
                        `Number ${result.winningNumber} (${result.color}). Better luck next time!`, 'lose');
                }
                
                // Clear selected bets
                this.clearRouletteBets();
            }, 3000);

        } catch (error) {
            this.showGameMessage('rouletteResult', `Error: ${error.message}`, 'lose');
        }
    }

    clearRouletteBets() {
        const selectedBtns = document.querySelectorAll('#rouletteGame .selected');
        selectedBtns.forEach(btn => btn.classList.remove('selected'));
    }

    /**
     * Initialize poker UI
     */
    initializePokerUI() {
        const pokerResult = document.getElementById('pokerResult');
        if (pokerResult) {
            pokerResult.textContent = '';
            pokerResult.className = 'poker-result';
        }

        const dealBtn = document.getElementById('dealPokerBtn');
        const drawBtn = document.getElementById('drawBtn');
        
        if (dealBtn) dealBtn.addEventListener('click', () => this.playPoker('deal'));
        if (drawBtn) drawBtn.addEventListener('click', () => this.playPoker('draw'));
    }

    async playPoker(action) {
        const betInput = document.getElementById('pokerBet');
        const betAmount = parseInt(betInput?.value) || 100;

        if (action === 'deal' && betAmount > this.userBalance) {
            this.showGameMessage('pokerResult', 'Insufficient funds!', 'lose');
            return;
        }

        try {
            let heldCards = [];
            if (action === 'draw') {
                heldCards = Array.from(document.querySelectorAll('.hold-btn.active')).map(btn => 
                    parseInt(btn.getAttribute('data-index'))
                );
            }

            const result = await window.casinoGames.playGame('poker', action, {
                betAmount,
                heldCards,
                timestamp: Date.now()
            });

            this.updatePokerUI(result);

            if (result.gameState === 'finished') {
                this.updateBalance(result.isWin ? result.winAmount - betAmount : -betAmount);
                
                if (result.isWin) {
                    this.showGameMessage('pokerResult', 
                        `🎉 ${result.handRank.replace('_', ' ').toUpperCase()}! Won ${this.formatMoney(result.winAmount)}!`, 'win');
                } else {
                    this.showGameMessage('pokerResult', 'No winning hand. Try again!', 'lose');
                }
            }

        } catch (error) {
            this.showGameMessage('pokerResult', `Error: ${error.message}`, 'lose');
        }
    }

    updatePokerUI(result) {
        const pokerCards = document.getElementById('pokerCards');
        const holdButtons = document.getElementById('holdButtons');
        const dealBtn = document.getElementById('dealPokerBtn');
        const drawBtn = document.getElementById('drawBtn');

        if (pokerCards && result.hand) {
            pokerCards.innerHTML = '';
            result.hand.forEach((card, index) => {
                const cardElement = document.createElement('div');
                cardElement.className = 'poker-card';
                if (card.suit === '♥' || card.suit === '♦') {
                    cardElement.classList.add('red');
                }
                cardElement.textContent = card.display;
                pokerCards.appendChild(cardElement);
            });
        }

        if (holdButtons && result.gameState === 'holding') {
            holdButtons.innerHTML = '';
            for (let i = 0; i < 5; i++) {
                const holdBtn = document.createElement('button');
                holdBtn.className = 'hold-btn';
                holdBtn.textContent = 'HOLD';
                holdBtn.setAttribute('data-index', i);
                holdBtn.addEventListener('click', () => {
                    holdBtn.classList.toggle('active');
                });
                holdButtons.appendChild(holdBtn);
            }
        }

        if (dealBtn) dealBtn.disabled = result.gameState === 'holding';
        if (drawBtn) drawBtn.disabled = result.gameState !== 'holding';
    }

    /**
     * Initialize dice UI
     */
    initializeDiceUI() {
        this.setupDiceBetting();
        this.updateDiceDisplay(1, 1);
        
        const diceResult = document.getElementById('diceResult');
        if (diceResult) {
            diceResult.textContent = '';
            diceResult.className = 'dice-result';
        }

        const rollBtn = document.getElementById('rollDiceBtn');
        if (rollBtn) rollBtn.addEventListener('click', () => this.rollDice());
    }

    setupDiceBetting() {
        const diceBetBtns = document.querySelectorAll('.dice-bet-btn');
        diceBetBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                // Clear previous selections
                diceBetBtns.forEach(b => b.classList.remove('selected'));
                btn.classList.add('selected');
                
                const betType = btn.getAttribute('data-bet');
                const selectedBet = document.getElementById('selectedBet');
                const rollBtn = document.getElementById('rollDiceBtn');
                
                if (selectedBet) selectedBet.textContent = `Selected: ${btn.textContent}`;
                if (rollBtn) rollBtn.disabled = false;
                
                this.selectedDiceBet = betType;
            });
        });
    }

    updateDiceDisplay(dice1, dice2) {
        const dice1Element = document.getElementById('dice1');
        const dice2Element = document.getElementById('dice2');
        const diceSumElement = document.getElementById('diceSum');

        if (dice1Element) this.renderDice(dice1Element, dice1);
        if (dice2Element) this.renderDice(dice2Element, dice2);
        if (diceSumElement) diceSumElement.textContent = dice1 + dice2;
    }

    renderDice(element, value) {
        element.innerHTML = '';
        const positions = {
            1: [[50, 50]],
            2: [[25, 25], [75, 75]],
            3: [[25, 25], [50, 50], [75, 75]],
            4: [[25, 25], [75, 25], [25, 75], [75, 75]],
            5: [[25, 25], [75, 25], [50, 50], [25, 75], [75, 75]],
            6: [[25, 25], [75, 25], [25, 50], [75, 50], [25, 75], [75, 75]]
        };

        positions[value].forEach(([x, y]) => {
            const dot = document.createElement('div');
            dot.className = 'dice-dot';
            dot.style.left = `${x}%`;
            dot.style.top = `${y}%`;
            dot.style.transform = 'translate(-50%, -50%)';
            element.appendChild(dot);
        });
    }

    async rollDice() {
        if (!this.selectedDiceBet) {
            this.showGameMessage('diceResult', 'Please select a bet first!', 'lose');
            return;
        }

        const betInput = document.getElementById('diceBet');
        const betAmount = parseInt(betInput?.value) || 100;
        
        if (betAmount > this.userBalance) {
            this.showGameMessage('diceResult', 'Insufficient funds!', 'lose');
            return;
        }

        const rollBtn = document.getElementById('rollDiceBtn');
        if (rollBtn) rollBtn.disabled = true;

        try {
            // Animate dice
            const dice1Element = document.getElementById('dice1');
            const dice2Element = document.getElementById('dice2');
            
            if (dice1Element) dice1Element.classList.add('rolling');
            if (dice2Element) dice2Element.classList.add('rolling');

            const result = await window.casinoGames.playGame('dice', 'roll', {
                betAmount,
                betType: this.selectedDiceBet,
                timestamp: Date.now()
            });

            setTimeout(() => {
                if (dice1Element) dice1Element.classList.remove('rolling');
                if (dice2Element) dice2Element.classList.remove('rolling');
                
                this.updateDiceDisplay(result.dice1, result.dice2);
                this.updateBalance(result.netResult);
                
                if (result.isWin) {
                    this.showGameMessage('diceResult', 
                        `🎉 Rolled ${result.sum}! Won ${this.formatMoney(result.winAmount)} (${result.multiplier}:1)!`, 'win');
                } else {
                    this.showGameMessage('diceResult', 
                        `Rolled ${result.sum}. Better luck next time!`, 'lose');
                }

                if (rollBtn) rollBtn.disabled = false;
            }, 1000);

        } catch (error) {
            this.showGameMessage('diceResult', `Error: ${error.message}`, 'lose');
            if (rollBtn) rollBtn.disabled = false;
        }
    }

    /**
     * Initialize crash UI
     */
    initializeCrashUI() {
        this.setupCrashGame();
        const crashResult = document.getElementById('crashResult');
        if (crashResult) {
            crashResult.textContent = '';
            crashResult.className = 'crash-result';
        }
        
        this.initializeCrashHistory();
    }

    setupCrashGame() {
        const placeBetBtn = document.getElementById('placeCrashBetBtn');
        const cashOutBtn = document.getElementById('cashOutBtn');
        
        if (placeBetBtn) placeBetBtn.addEventListener('click', () => this.placeCrashBet());
        if (cashOutBtn) cashOutBtn.addEventListener('click', () => this.crashCashOut());
    }

    initializeCrashHistory() {
        const historyContainer = document.getElementById('historyMultipliers');
        if (!historyContainer) return;

        // Generate some sample history
        const sampleHistory = [2.34, 1.02, 5.67, 1.89, 12.45, 1.15, 3.21, 1.67, 8.90, 2.11];
        historyContainer.innerHTML = '';
        
        sampleHistory.forEach(multiplier => {
            const span = document.createElement('span');
            span.className = 'history-multiplier';
            span.textContent = `${multiplier.toFixed(2)}x`;
            
            if (multiplier < 2) span.classList.add('low');
            else if (multiplier < 5) span.classList.add('medium');
            else span.classList.add('high');
            
            historyContainer.appendChild(span);
        });
    }

    async placeCrashBet() {
        const betInput = document.getElementById('crashBet');
        const autoCashoutInput = document.getElementById('autoCashout');
        const betAmount = parseInt(betInput?.value) || 100;
        const autoCashout = parseFloat(autoCashoutInput?.value) || null;
        
        if (betAmount > this.userBalance) {
            this.showGameMessage('crashResult', 'Insufficient funds!', 'lose');
            return;
        }

        try {
            await window.casinoGames.playGame('crash', 'placeBet', {
                betAmount,
                autoCashout,
                timestamp: Date.now()
            });

            // Start the crash game
            setTimeout(() => this.startCrashGame(), 1000);
            
        } catch (error) {
            this.showGameMessage('crashResult', `Error: ${error.message}`, 'lose');
        }
    }

    async startCrashGame() {
        try {
            const result = await window.casinoGames.playGame('crash', 'start', {
                timestamp: Date.now()
            });

            this.animateCrashMultiplier(result.crashPoint);
            
        } catch (error) {
            this.showGameMessage('crashResult', `Error: ${error.message}`, 'lose');
        }
    }

    animateCrashMultiplier(crashPoint) {
        const multiplierDisplay = document.getElementById('multiplierDisplay');
        const cashOutBtn = document.getElementById('cashOutBtn');
        const placeBetBtn = document.getElementById('placeCrashBetBtn');
        
        if (placeBetBtn) placeBetBtn.disabled = true;
        if (cashOutBtn) cashOutBtn.disabled = false;

        let currentMultiplier = 1.0;
        const startTime = Date.now();
        const duration = Math.min(crashPoint * 1000, 10000); // Max 10 seconds

        const animate = () => {
            const elapsed = Date.now() - startTime;
            currentMultiplier = 1 + (elapsed / duration) * (crashPoint - 1);

            if (multiplierDisplay) {
                multiplierDisplay.textContent = `${currentMultiplier.toFixed(2)}x`;
            }

            if (currentMultiplier >= crashPoint) {
                // Crash!
                if (multiplierDisplay) {
                    multiplierDisplay.classList.add('crashed');
                    multiplierDisplay.textContent = 'CRASHED!';
                }
                
                this.updateBalance(-100); // Lost bet
                this.showGameMessage('crashResult', 
                    `💥 Crashed at ${crashPoint.toFixed(2)}x! You lost your bet.`, 'lose');
                
                setTimeout(() => {
                    this.resetCrashGame();
                }, 2000);
                
                return;
            }

            requestAnimationFrame(animate);
        };

        animate();
    }

    async crashCashOut() {
        try {
            const result = await window.casinoGames.playGame('crash', 'cashOut', {
                timestamp: Date.now()
            });

            this.updateBalance(result.netResult);
            this.showGameMessage('crashResult', 
                `🎉 Cashed out at ${result.multiplier.toFixed(2)}x! Won ${this.formatMoney(result.winAmount)}!`, 'win');
            
            setTimeout(() => {
                this.resetCrashGame();
            }, 2000);
            
        } catch (error) {
            this.showGameMessage('crashResult', `Error: ${error.message}`, 'lose');
        }
    }

    resetCrashGame() {
        const multiplierDisplay = document.getElementById('multiplierDisplay');
        const cashOutBtn = document.getElementById('cashOutBtn');
        const placeBetBtn = document.getElementById('placeCrashBetBtn');
        
        if (multiplierDisplay) {
            multiplierDisplay.classList.remove('crashed');
            multiplierDisplay.textContent = '1.00x';
        }
        
        if (cashOutBtn) cashOutBtn.disabled = true;
        if (placeBetBtn) placeBetBtn.disabled = false;
    }

    /**
     * Initialize baccarat UI
     */
    initializeBaccaratUI() {
        this.setupBaccaratBetting();
        
        const baccaratResult = document.getElementById('baccaratResult');
        if (baccaratResult) {
            baccaratResult.textContent = '';
            baccaratResult.className = 'baccarat-result';
        }

        const dealBtn = document.getElementById('dealBaccaratBtn');
        if (dealBtn) dealBtn.addEventListener('click', () => this.playBaccarat());
    }

    setupBaccaratBetting() {
        const betBtns = document.querySelectorAll('.baccarat-bet-btn');
        betBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                betBtns.forEach(b => b.classList.remove('selected'));
                btn.classList.add('selected');
                
                const betType = btn.getAttribute('data-bet');
                const selectedBet = document.getElementById('baccaratSelectedBet');
                const dealBtn = document.getElementById('dealBaccaratBtn');
                
                if (selectedBet) selectedBet.textContent = `Selected: ${betType.toUpperCase()}`;
                if (dealBtn) dealBtn.disabled = false;
                
                this.selectedBaccaratBet = betType;
            });
        });
    }

    async playBaccarat() {
        if (!this.selectedBaccaratBet) {
            this.showGameMessage('baccaratResult', 'Please select a bet first!', 'lose');
            return;
        }

        const betInput = document.getElementById('baccaratBet');
        const betAmount = parseInt(betInput?.value) || 100;
        
        if (betAmount > this.userBalance) {
            this.showGameMessage('baccaratResult', 'Insufficient funds!', 'lose');
            return;
        }

        try {
            const result = await window.casinoGames.playGame('baccarat', 'deal', {
                betAmount,
                betType: this.selectedBaccaratBet,
                timestamp: Date.now()
            });

            this.updateBaccaratUI(result);
            this.updateBalance(result.netResult);
            
            const resultMessages = {
                player: 'Player wins!',
                banker: 'Banker wins!',
                tie: 'It\'s a tie!'
            };

            if (result.isWin) {
                this.showGameMessage('baccaratResult', 
                    `🎉 ${resultMessages[result.result]} Won ${this.formatMoney(result.winAmount)}!`, 'win');
            } else if (result.result === 'tie' && result.betType !== 'tie') {
                this.showGameMessage('baccaratResult', 
                    `🤝 ${resultMessages[result.result]} Your bet pushes.`, 'tie');
            } else {
                this.showGameMessage('baccaratResult', 
                    `${resultMessages[result.result]} Better luck next time!`, 'lose');
            }

        } catch (error) {
            this.showGameMessage('baccaratResult', `Error: ${error.message}`, 'lose');
        }
    }

    updateBaccaratUI(result) {
        this.updateCards('bankerCards', result.bankerHand);
        this.updateCards('baccaratPlayerCards', result.playerHand);
        
        const bankerValue = document.getElementById('bankerValue');
        const playerValue = document.getElementById('baccaratPlayerValue');
        
        if (bankerValue) bankerValue.textContent = result.bankerValue;
        if (playerValue) playerValue.textContent = result.playerValue;
    }

    /**
     * Initialize keno UI
     */
    initializeKenoUI() {
        this.generateKenoBoard();
        this.selectedKenoNumbers = [];
        
        const kenoResult = document.getElementById('kenoResult');
        if (kenoResult) {
            kenoResult.textContent = '';
            kenoResult.className = 'keno-result';
        }

        const quickPickBtn = document.getElementById('quickPickBtn');
        const clearKenoBtn = document.getElementById('clearKenoBtn');
        const drawKenoBtn = document.getElementById('drawKenoBtn');
        
        if (quickPickBtn) quickPickBtn.addEventListener('click', () => this.quickPickKeno());
        if (clearKenoBtn) clearKenoBtn.addEventListener('click', () => this.clearKenoSelection());
        if (drawKenoBtn) drawKenoBtn.addEventListener('click', () => this.drawKeno());
    }

    generateKenoBoard() {
        const kenoBoard = document.getElementById('kenoBoard');
        if (!kenoBoard) return;

        kenoBoard.innerHTML = '';
        for (let i = 1; i <= 80; i++) {
            const btn = document.createElement('button');
            btn.className = 'keno-number';
            btn.textContent = i.toString();
            btn.setAttribute('data-number', i);
            
            btn.addEventListener('click', () => this.toggleKenoNumber(i));
            kenoBoard.appendChild(btn);
        }
    }

    toggleKenoNumber(number) {
        const btn = document.querySelector(`[data-number="${number}"]`);
        const selectedCount = document.getElementById('selectedCount');
        const drawBtn = document.getElementById('drawKenoBtn');
        
        if (this.selectedKenoNumbers.includes(number)) {
            // Remove number
            this.selectedKenoNumbers = this.selectedKenoNumbers.filter(n => n !== number);
            btn.classList.remove('selected');
        } else {
            // Add number (max 10)
            if (this.selectedKenoNumbers.length < 10) {
                this.selectedKenoNumbers.push(number);
                btn.classList.add('selected');
            } else {
                this.showGameMessage('kenoResult', 'Maximum 10 numbers can be selected!', 'lose');
                return;
            }
        }
        
        if (selectedCount) selectedCount.textContent = this.selectedKenoNumbers.length;
        if (drawBtn) drawBtn.disabled = this.selectedKenoNumbers.length === 0;
        
        this.updateSelectedNumbersDisplay();
    }

    updateSelectedNumbersDisplay() {
        const selectedNumbers = document.getElementById('selectedNumbers');
        if (selectedNumbers) {
            selectedNumbers.textContent = this.selectedKenoNumbers.sort((a, b) => a - b).join(', ');
        }
    }

    quickPickKeno() {
        this.clearKenoSelection();
        
        const numbers = Array.from({length: 80}, (_, i) => i + 1);
        const selected = [];
        
        for (let i = 0; i < 10; i++) {
            const randomIndex = Math.floor(Math.random() * numbers.length);
            selected.push(numbers.splice(randomIndex, 1)[0]);
        }
        
        selected.forEach(number => this.toggleKenoNumber(number));
    }

    clearKenoSelection() {
        this.selectedKenoNumbers = [];
        const selectedBtns = document.querySelectorAll('.keno-number.selected');
        selectedBtns.forEach(btn => btn.classList.remove('selected'));
        
        const selectedCount = document.getElementById('selectedCount');
        const drawBtn = document.getElementById('drawKenoBtn');
        
        if (selectedCount) selectedCount.textContent = '0';
        if (drawBtn) drawBtn.disabled = true;
        
        this.updateSelectedNumbersDisplay();
    }

    async drawKeno() {
        if (this.selectedKenoNumbers.length === 0) {
            this.showGameMessage('kenoResult', 'Please select some numbers first!', 'lose');
            return;
        }

        const betInput = document.getElementById('kenoBet');
        const betAmount = parseInt(betInput?.value) || 100;
        
        if (betAmount > this.userBalance) {
            this.showGameMessage('kenoResult', 'Insufficient funds!', 'lose');
            return;
        }

        try {
            const result = await window.casinoGames.playGame('keno', 'draw', {
                betAmount,
                selectedNumbers: this.selectedKenoNumbers,
                timestamp: Date.now()
            });

            // Animate the draw
            this.animateKenoDraw(result);
            
        } catch (error) {
            this.showGameMessage('kenoResult', `Error: ${error.message}`, 'lose');
        }
    }

    animateKenoDraw(result) {
        const kenoNumbers = document.querySelectorAll('.keno-number');
        
        // First, highlight all drawn numbers
        result.drawnNumbers.forEach((number, index) => {
            setTimeout(() => {
                const btn = document.querySelector(`[data-number="${number}"]`);
                if (btn) {
                    btn.style.background = 'rgba(78, 205, 196, 0.3)';
                    btn.style.borderColor = '#4ecdc4';
                }
            }, index * 50);
        });

        // Then highlight hits
        setTimeout(() => {
            result.hits.forEach(number => {
                const btn = document.querySelector(`[data-number="${number}"]`);
                if (btn) {
                    btn.classList.add('hit');
                }
            });

            this.updateBalance(result.netResult);
            
            if (result.isWin) {
                this.showGameMessage('kenoResult', 
                    `🎉 ${result.hitCount} hits out of ${result.numbersSelected}! Won ${this.formatMoney(result.winAmount)} (${result.multiplier}x)!`, 'win');
            } else {
                this.showGameMessage('kenoResult', 
                    `${result.hitCount} hits out of ${result.numbersSelected}. Better luck next time!`, 'lose');
            }

            // Reset after a delay
            setTimeout(() => {
                kenoNumbers.forEach(btn => {
                    btn.style.background = '';
                    btn.style.borderColor = '';
                    btn.classList.remove('hit');
                });
            }, 3000);

        }, result.drawnNumbers.length * 50 + 500);
    }

    /**
     * Logout user
     */
    logout() {
        // Clear all stored data
        window.tornAPI?.clearAPIKey();
        
        // Reset state
        this.userBalance = 0;
        this.currentGame = null;
        
        // Show login screen
        this.showScreen('login');
        
        // Clear login form
        const apiKeyInput = document.getElementById('apiKey');
        const loginStatus = document.getElementById('loginStatus');
        
        if (apiKeyInput) apiKeyInput.value = '';
        if (loginStatus) {
            loginStatus.textContent = '';
            loginStatus.className = 'login-status';
        }
    }
}

// Initialize the application when the page loads
const casinoApp = new CasinoApp();

// Make it globally available
window.casinoApp = casinoApp;