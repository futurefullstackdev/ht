/**
 * Casino Games Module
 * Implements various casino games with fair RNG and proper game mechanics
 */

class CasinoGames {
    constructor() {
        this.games = {
            slots: new SlotMachine(),
            blackjack: new BlackjackGame(),
            roulette: new RouletteGame(),
            poker: new VideoPoker()
        };
        
        this.rng = new SecureRNG();
        this.gameHistory = [];
        this.maxHistorySize = 1000;
    }

    /**
     * Get game instance
     */
    getGame(gameType) {
        return this.games[gameType];
    }

    /**
     * Play a game
     */
    async playGame(gameType, action, data) {
        // Validate with anti-cheat system
        const actionId = window.antiCheat?.validateGameAction(action, data);
        if (!actionId) {
            throw new Error('Action validation failed');
        }

        const game = this.getGame(gameType);
        if (!game) {
            throw new Error(`Game ${gameType} not found`);
        }

        try {
            const result = await game.play(action, data, this.rng);
            
            // Verify action integrity
            if (!window.antiCheat?.verifyActionIntegrity(actionId, result)) {
                throw new Error('Action integrity verification failed');
            }

            // Update behavior metrics
            window.antiCheat?.updateBehaviorMetrics(action, result);

            // Store in history
            this.addToHistory(gameType, action, data, result);

            return result;
        } catch (error) {
            console.error(`Game ${gameType} error:`, error);
            throw error;
        }
    }

    /**
     * Add game result to history
     */
    addToHistory(gameType, action, data, result) {
        const entry = {
            timestamp: Date.now(),
            gameType,
            action,
            data,
            result,
            sessionId: window.antiCheat?.gameSession
        };

        this.gameHistory.push(entry);

        // Keep history size manageable
        if (this.gameHistory.length > this.maxHistorySize) {
            this.gameHistory.shift();
        }
    }

    /**
     * Get game statistics
     */
    getGameStats(gameType) {
        const gameHistory = this.gameHistory.filter(entry => entry.gameType === gameType);
        
        if (gameHistory.length === 0) {
            return {
                totalGames: 0,
                totalBet: 0,
                totalWon: 0,
                winRate: 0,
                netResult: 0
            };
        }

        const totalGames = gameHistory.length;
        const totalBet = gameHistory.reduce((sum, entry) => sum + (entry.data.betAmount || 0), 0);
        const totalWon = gameHistory.reduce((sum, entry) => sum + (entry.result.winAmount || 0), 0);
        const wins = gameHistory.filter(entry => entry.result.isWin).length;
        
        return {
            totalGames,
            totalBet,
            totalWon,
            winRate: wins / totalGames,
            netResult: totalWon - totalBet
        };
    }
}

/**
 * Secure Random Number Generator
 */
class SecureRNG {
    constructor() {
        this.seed = this.generateSeed();
    }

    /**
     * Generate cryptographically secure seed
     */
    generateSeed() {
        const array = new Uint32Array(4);
        crypto.getRandomValues(array);
        return Array.from(array).join('');
    }

    /**
     * Generate random number between 0 and 1
     */
    random() {
        const array = new Uint32Array(1);
        crypto.getRandomValues(array);
        return array[0] / (0xffffffff + 1);
    }

    /**
     * Generate random integer between min and max (inclusive)
     */
    randomInt(min, max) {
        return Math.floor(this.random() * (max - min + 1)) + min;
    }

    /**
     * Shuffle array using Fisher-Yates algorithm
     */
    shuffle(array) {
        const shuffled = [...array];
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = this.randomInt(0, i);
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        return shuffled;
    }
}

/**
 * Slot Machine Game
 */
class SlotMachine {
    constructor() {
        this.symbols = ['🍒', '🍋', '🍊', '🍇', '🔔', '⭐', '💎', '7️⃣'];
        this.payTable = {
            '🍒🍒🍒': 10,
            '🍋🍋🍋': 15,
            '🍊🍊🍊': 20,
            '🍇🍇🍇': 25,
            '🔔🔔🔔': 50,
            '⭐⭐⭐': 100,
            '💎💎💎': 500,
            '7️⃣7️⃣7️⃣': 1000
        };
        this.rtp = 0.965; // 96.5% RTP
    }

    /**
     * Play slot machine
     */
    async play(action, data, rng) {
        if (action !== 'spin') {
            throw new Error('Invalid slot machine action');
        }

        const { betAmount } = data;
        if (!betAmount || betAmount <= 0) {
            throw new Error('Invalid bet amount');
        }

        // Generate reel results
        const reels = [
            this.symbols[rng.randomInt(0, this.symbols.length - 1)],
            this.symbols[rng.randomInt(0, this.symbols.length - 1)],
            this.symbols[rng.randomInt(0, this.symbols.length - 1)]
        ];

        // Calculate win
        const combination = reels.join('');
        const multiplier = this.payTable[combination] || 0;
        const winAmount = betAmount * multiplier;
        const isWin = winAmount > 0;

        // Apply RTP adjustment (house edge)
        const adjustedWinAmount = this.applyRTPAdjustment(winAmount, betAmount, rng);

        return {
            reels,
            combination,
            multiplier,
            winAmount: adjustedWinAmount,
            isWin: adjustedWinAmount > 0,
            netResult: adjustedWinAmount - betAmount
        };
    }

    /**
     * Apply RTP adjustment to maintain house edge
     */
    applyRTPAdjustment(winAmount, betAmount, rng) {
        if (winAmount === 0) return 0;

        // Random adjustment factor based on RTP
        const randomFactor = rng.random();
        const rtpThreshold = this.rtp;

        // If random factor is above RTP threshold, reduce win
        if (randomFactor > rtpThreshold) {
            const reductionFactor = rng.random() * 0.3; // Up to 30% reduction
            return Math.floor(winAmount * (1 - reductionFactor));
        }

        return winAmount;
    }
}

/**
 * Blackjack Game
 */
class BlackjackGame {
    constructor() {
        this.deck = this.createDeck();
        this.playerHand = [];
        this.dealerHand = [];
        this.gameState = 'waiting'; // waiting, playing, finished
    }

    /**
     * Create standard 52-card deck
     */
    createDeck() {
        const suits = ['♠', '♥', '♦', '♣'];
        const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
        const deck = [];

        for (const suit of suits) {
            for (const rank of ranks) {
                deck.push({
                    rank,
                    suit,
                    value: this.getCardValue(rank),
                    display: `${rank}${suit}`
                });
            }
        }

        return deck;
    }

    /**
     * Get card value for blackjack
     */
    getCardValue(rank) {
        if (rank === 'A') return 11;
        if (['J', 'Q', 'K'].includes(rank)) return 10;
        return parseInt(rank);
    }

    /**
     * Calculate hand value
     */
    calculateHandValue(hand) {
        let value = 0;
        let aces = 0;

        for (const card of hand) {
            value += card.value;
            if (card.rank === 'A') aces++;
        }

        // Adjust for aces
        while (value > 21 && aces > 0) {
            value -= 10;
            aces--;
        }

        return value;
    }

    /**
     * Play blackjack
     */
    async play(action, data, rng) {
        const { betAmount } = data;

        switch (action) {
            case 'deal':
                return this.deal(betAmount, rng);
            case 'hit':
                return this.hit(rng);
            case 'stand':
                return this.stand(rng);
            case 'double':
                return this.double(rng);
            default:
                throw new Error('Invalid blackjack action');
        }
    }

    /**
     * Deal initial cards
     */
    deal(betAmount, rng) {
        if (!betAmount || betAmount <= 0) {
            throw new Error('Invalid bet amount');
        }

        // Shuffle deck
        this.deck = rng.shuffle(this.createDeck());
        this.playerHand = [];
        this.dealerHand = [];
        this.gameState = 'playing';

        // Deal initial cards
        this.playerHand.push(this.deck.pop());
        this.dealerHand.push(this.deck.pop());
        this.playerHand.push(this.deck.pop());
        this.dealerHand.push(this.deck.pop());

        const playerValue = this.calculateHandValue(this.playerHand);
        const dealerValue = this.calculateHandValue(this.dealerHand);

        // Check for blackjack
        if (playerValue === 21) {
            this.gameState = 'finished';
            const winAmount = dealerValue === 21 ? betAmount : betAmount * 2.5; // Blackjack pays 3:2
            return {
                playerHand: this.playerHand,
                dealerHand: this.dealerHand,
                playerValue,
                dealerValue,
                result: dealerValue === 21 ? 'push' : 'blackjack',
                winAmount,
                isWin: dealerValue !== 21,
                gameState: this.gameState
            };
        }

        return {
            playerHand: this.playerHand,
            dealerHand: [this.dealerHand[0]], // Hide dealer's second card
            playerValue,
            dealerValue: this.dealerHand[0].value,
            result: 'continue',
            winAmount: 0,
            isWin: false,
            gameState: this.gameState
        };
    }

    /**
     * Hit (draw a card)
     */
    hit(rng) {
        if (this.gameState !== 'playing') {
            throw new Error('Game not in playing state');
        }

        this.playerHand.push(this.deck.pop());
        const playerValue = this.calculateHandValue(this.playerHand);

        if (playerValue > 21) {
            this.gameState = 'finished';
            return {
                playerHand: this.playerHand,
                dealerHand: this.dealerHand,
                playerValue,
                dealerValue: this.calculateHandValue(this.dealerHand),
                result: 'bust',
                winAmount: 0,
                isWin: false,
                gameState: this.gameState
            };
        }

        return {
            playerHand: this.playerHand,
            dealerHand: [this.dealerHand[0]], // Still hide dealer's second card
            playerValue,
            dealerValue: this.dealerHand[0].value,
            result: 'continue',
            winAmount: 0,
            isWin: false,
            gameState: this.gameState
        };
    }

    /**
     * Stand (dealer plays)
     */
    stand(rng) {
        if (this.gameState !== 'playing') {
            throw new Error('Game not in playing state');
        }

        this.gameState = 'finished';
        const playerValue = this.calculateHandValue(this.playerHand);
        let dealerValue = this.calculateHandValue(this.dealerHand);

        // Dealer draws until 17 or higher
        while (dealerValue < 17) {
            this.dealerHand.push(this.deck.pop());
            dealerValue = this.calculateHandValue(this.dealerHand);
        }

        // Determine winner
        let result, winAmount, isWin;
        const betAmount = 100; // Default bet amount, should be passed from game state

        if (dealerValue > 21) {
            result = 'dealer_bust';
            winAmount = betAmount * 2;
            isWin = true;
        } else if (playerValue > dealerValue) {
            result = 'player_wins';
            winAmount = betAmount * 2;
            isWin = true;
        } else if (playerValue < dealerValue) {
            result = 'dealer_wins';
            winAmount = 0;
            isWin = false;
        } else {
            result = 'push';
            winAmount = betAmount;
            isWin = false;
        }

        return {
            playerHand: this.playerHand,
            dealerHand: this.dealerHand,
            playerValue,
            dealerValue,
            result,
            winAmount,
            isWin,
            gameState: this.gameState
        };
    }

    /**
     * Double down
     */
    double(rng) {
        if (this.gameState !== 'playing' || this.playerHand.length !== 2) {
            throw new Error('Cannot double in current state');
        }

        // Draw one card and stand
        this.playerHand.push(this.deck.pop());
        const playerValue = this.calculateHandValue(this.playerHand);

        if (playerValue > 21) {
            this.gameState = 'finished';
            return {
                playerHand: this.playerHand,
                dealerHand: this.dealerHand,
                playerValue,
                dealerValue: this.calculateHandValue(this.dealerHand),
                result: 'bust',
                winAmount: 0,
                isWin: false,
                gameState: this.gameState,
                doubled: true
            };
        }

        // Dealer plays
        return this.stand(rng);
    }
}

/**
 * Roulette Game (placeholder)
 */
class RouletteGame {
    constructor() {
        this.numbers = Array.from({length: 37}, (_, i) => i); // 0-36
        this.rtp = 0.973;
    }

    async play(action, data, rng) {
        // Placeholder implementation
        throw new Error('Roulette game not yet implemented');
    }
}

/**
 * Video Poker (placeholder)
 */
class VideoPoker {
    constructor() {
        this.rtp = 0.989;
    }

    async play(action, data, rng) {
        // Placeholder implementation
        throw new Error('Video Poker game not yet implemented');
    }
}

// Create global instance
window.casinoGames = new CasinoGames();

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { CasinoGames, SlotMachine, BlackjackGame, SecureRNG };
}