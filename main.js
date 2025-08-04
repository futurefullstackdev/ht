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
            poker: 'Video Poker'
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