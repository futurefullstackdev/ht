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
            poker: new VideoPoker(),
            dice: new DiceGame(),
            crash: new CrashGame(),
            baccarat: new BaccaratGame(),
            keno: new KenoGame()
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
 * Roulette Game
 */
class RouletteGame {
    constructor() {
        this.numbers = Array.from({length: 37}, (_, i) => i); // 0-36
        this.redNumbers = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36];
        this.blackNumbers = [2, 4, 6, 8, 10, 11, 13, 15, 17, 20, 22, 24, 26, 28, 29, 31, 33, 35];
        this.rtp = 0.973;
        this.bets = [];
    }

    async play(action, data, rng) {
        const { betAmount, betType } = data;

        switch (action) {
            case 'placeBet':
                return this.placeBet(betAmount, betType);
            case 'spin':
                return this.spin(rng);
            case 'clearBets':
                return this.clearBets();
            default:
                throw new Error('Invalid roulette action');
        }
    }

    placeBet(amount, betType) {
        this.bets.push({ amount, betType });
        return {
            success: true,
            bets: this.bets,
            totalBet: this.bets.reduce((sum, bet) => sum + bet.amount, 0)
        };
    }

    clearBets() {
        this.bets = [];
        return {
            success: true,
            bets: this.bets,
            totalBet: 0
        };
    }

    spin(rng) {
        if (this.bets.length === 0) {
            throw new Error('No bets placed');
        }

        const winningNumber = rng.randomInt(0, 36);
        let totalWin = 0;
        const results = [];

        for (const bet of this.bets) {
            const result = this.evaluateBet(bet, winningNumber);
            totalWin += result.winAmount;
            results.push(result);
        }

        const totalBet = this.bets.reduce((sum, bet) => sum + bet.amount, 0);
        
        // Clear bets after spin
        this.bets = [];

        return {
            winningNumber,
            results,
            totalWin,
            totalBet,
            netResult: totalWin - totalBet,
            isWin: totalWin > 0,
            color: this.getNumberColor(winningNumber)
        };
    }

    evaluateBet(bet, winningNumber) {
        const { amount, betType } = bet;
        let multiplier = 0;

        switch (betType) {
            case 'red':
                multiplier = this.redNumbers.includes(winningNumber) ? 2 : 0;
                break;
            case 'black':
                multiplier = this.blackNumbers.includes(winningNumber) ? 2 : 0;
                break;
            case 'even':
                multiplier = (winningNumber > 0 && winningNumber % 2 === 0) ? 2 : 0;
                break;
            case 'odd':
                multiplier = (winningNumber > 0 && winningNumber % 2 === 1) ? 2 : 0;
                break;
            case '1-18':
                multiplier = (winningNumber >= 1 && winningNumber <= 18) ? 2 : 0;
                break;
            case '19-36':
                multiplier = (winningNumber >= 19 && winningNumber <= 36) ? 2 : 0;
                break;
            default:
                // Straight number bet
                const number = parseInt(betType);
                multiplier = (winningNumber === number) ? 36 : 0;
                break;
        }

        return {
            betType,
            amount,
            multiplier,
            winAmount: amount * multiplier,
            isWin: multiplier > 0
        };
    }

    getNumberColor(number) {
        if (number === 0) return 'green';
        return this.redNumbers.includes(number) ? 'red' : 'black';
    }
}

/**
 * Video Poker (Jacks or Better)
 */
class VideoPoker {
    constructor() {
        this.deck = this.createDeck();
        this.hand = [];
        this.heldCards = [];
        this.rtp = 0.995;
        this.payTable = {
            'royal_flush': 4000,
            'straight_flush': 250,
            'four_of_a_kind': 125,
            'full_house': 45,
            'flush': 30,
            'straight': 20,
            'three_of_a_kind': 15,
            'two_pair': 10,
            'jacks_or_better': 5
        };
    }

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

    getCardValue(rank) {
        if (rank === 'A') return 1;
        if (['J', 'Q', 'K'].includes(rank)) return [11, 12, 13]['JQK'.indexOf(rank)] + 10;
        return parseInt(rank);
    }

    async play(action, data, rng) {
        const { betAmount, heldCards } = data;

        switch (action) {
            case 'deal':
                return this.deal(betAmount, rng);
            case 'draw':
                return this.draw(heldCards, rng);
            default:
                throw new Error('Invalid video poker action');
        }
    }

    deal(betAmount, rng) {
        if (!betAmount || betAmount <= 0) {
            throw new Error('Invalid bet amount');
        }

        // Shuffle deck and deal 5 cards
        this.deck = rng.shuffle(this.createDeck());
        this.hand = this.deck.splice(0, 5);
        this.heldCards = [];

        return {
            hand: this.hand,
            betAmount,
            gameState: 'holding'
        };
    }

    draw(heldCards, rng) {
        this.heldCards = heldCards || [];
        
        // Replace non-held cards
        for (let i = 0; i < 5; i++) {
            if (!this.heldCards.includes(i)) {
                this.hand[i] = this.deck.pop();
            }
        }

        // Evaluate final hand
        const handRank = this.evaluateHand(this.hand);
        const multiplier = this.payTable[handRank] || 0;
        const betAmount = 100; // Should be stored from deal
        const winAmount = betAmount * multiplier;

        return {
            hand: this.hand,
            handRank,
            multiplier,
            winAmount,
            isWin: winAmount > 0,
            gameState: 'finished'
        };
    }

    evaluateHand(hand) {
        const ranks = hand.map(card => card.rank);
        const suits = hand.map(card => card.suit);
        
        // Count rank occurrences
        const rankCounts = {};
        ranks.forEach(rank => {
            rankCounts[rank] = (rankCounts[rank] || 0) + 1;
        });
        
        const counts = Object.values(rankCounts).sort((a, b) => b - a);
        const isFlush = suits.every(suit => suit === suits[0]);
        const isStraight = this.isStraight(ranks);
        const isRoyalFlush = isFlush && isStraight && ranks.includes('A') && ranks.includes('K');

        // Evaluate hand
        if (isRoyalFlush) return 'royal_flush';
        if (isFlush && isStraight) return 'straight_flush';
        if (counts[0] === 4) return 'four_of_a_kind';
        if (counts[0] === 3 && counts[1] === 2) return 'full_house';
        if (isFlush) return 'flush';
        if (isStraight) return 'straight';
        if (counts[0] === 3) return 'three_of_a_kind';
        if (counts[0] === 2 && counts[1] === 2) return 'two_pair';
        if (counts[0] === 2) {
            // Check if it's Jacks or Better
            const pairRank = Object.keys(rankCounts).find(rank => rankCounts[rank] === 2);
            if (['J', 'Q', 'K', 'A'].includes(pairRank)) {
                return 'jacks_or_better';
            }
        }
        
        return 'no_pair';
    }

    isStraight(ranks) {
        const values = ranks.map(rank => {
            if (rank === 'A') return 1;
            if (rank === 'J') return 11;
            if (rank === 'Q') return 12;
            if (rank === 'K') return 13;
            return parseInt(rank);
        }).sort((a, b) => a - b);

        // Check for regular straight
        for (let i = 1; i < values.length; i++) {
            if (values[i] !== values[i-1] + 1) {
                // Check for A-high straight (10-J-Q-K-A)
                if (JSON.stringify(values) === JSON.stringify([1, 10, 11, 12, 13])) {
                    return true;
                }
                return false;
            }
        }
        return true;
    }
}

/**
 * Dice Game
 */
class DiceGame {
    constructor() {
        this.rtp = 0.98;
        this.payouts = {
            '2': 35, '3': 17, '4': 11, '5': 8, '6': 6,
            '8': 6, '9': 8, '10': 11, '11': 17, '12': 35,
            'under7': 2, '7': 5, 'over7': 2
        };
    }

    async play(action, data, rng) {
        if (action !== 'roll') {
            throw new Error('Invalid dice game action');
        }

        const { betAmount, betType } = data;
        if (!betAmount || betAmount <= 0) {
            throw new Error('Invalid bet amount');
        }

        if (!betType) {
            throw new Error('No bet selected');
        }

        // Roll two dice
        const dice1 = rng.randomInt(1, 6);
        const dice2 = rng.randomInt(1, 6);
        const sum = dice1 + dice2;

        // Evaluate bet
        let multiplier = 0;
        let isWin = false;

        switch (betType) {
            case 'under7':
                isWin = sum < 7;
                multiplier = isWin ? this.payouts.under7 : 0;
                break;
            case '7':
                isWin = sum === 7;
                multiplier = isWin ? this.payouts['7'] : 0;
                break;
            case 'over7':
                isWin = sum > 7;
                multiplier = isWin ? this.payouts.over7 : 0;
                break;
            default:
                // Specific number bet
                const targetSum = parseInt(betType);
                isWin = sum === targetSum;
                multiplier = isWin ? this.payouts[betType] : 0;
                break;
        }

        const winAmount = betAmount * multiplier;

        return {
            dice1,
            dice2,
            sum,
            betType,
            multiplier,
            winAmount,
            isWin,
            netResult: winAmount - betAmount
        };
    }
}

/**
 * Crash Game
 */
class CrashGame {
    constructor() {
        this.rtp = 0.99;
        this.gameState = 'waiting';
        this.currentMultiplier = 1.0;
        this.crashPoint = 1.0;
        this.history = [];
        this.maxHistory = 20;
    }

    async play(action, data, rng) {
        const { betAmount, autoCashout } = data;

        switch (action) {
            case 'placeBet':
                return this.placeBet(betAmount, autoCashout);
            case 'start':
                return this.startGame(rng);
            case 'cashOut':
                return this.cashOut();
            default:
                throw new Error('Invalid crash game action');
        }
    }

    placeBet(betAmount, autoCashout = null) {
        if (this.gameState !== 'waiting') {
            throw new Error('Cannot place bet during active game');
        }

        if (!betAmount || betAmount <= 0) {
            throw new Error('Invalid bet amount');
        }

        this.betAmount = betAmount;
        this.autoCashout = autoCashout;
        this.gameState = 'betting';

        return {
            success: true,
            betAmount: this.betAmount,
            autoCashout: this.autoCashout,
            gameState: this.gameState
        };
    }

    startGame(rng) {
        if (this.gameState !== 'betting') {
            throw new Error('No bet placed');
        }

        // Generate crash point using exponential distribution
        this.crashPoint = this.generateCrashPoint(rng);
        this.currentMultiplier = 1.0;
        this.gameState = 'flying';

        return {
            gameState: this.gameState,
            crashPoint: this.crashPoint, // In real game, this would be hidden
            currentMultiplier: this.currentMultiplier
        };
    }

    generateCrashPoint(rng) {
        // Use exponential distribution to generate crash point
        // This creates the house edge while maintaining fairness
        const random = rng.random();
        const crashPoint = Math.max(1.01, -Math.log(random) * 0.99 + 1);
        return Math.round(crashPoint * 100) / 100;
    }

    updateMultiplier(elapsed) {
        // Update multiplier based on elapsed time
        // This would be called continuously in a real implementation
        this.currentMultiplier = 1 + (elapsed / 1000) * 0.1;
        
        // Check for crash
        if (this.currentMultiplier >= this.crashPoint) {
            this.gameState = 'crashed';
            this.addToHistory(this.crashPoint);
            return this.crash();
        }

        // Check for auto cashout
        if (this.autoCashout && this.currentMultiplier >= this.autoCashout) {
            return this.cashOut();
        }

        return {
            currentMultiplier: this.currentMultiplier,
            gameState: this.gameState
        };
    }

    cashOut() {
        if (this.gameState !== 'flying') {
            throw new Error('Cannot cash out now');
        }

        const winAmount = this.betAmount * this.currentMultiplier;
        this.gameState = 'cashed_out';

        return {
            multiplier: this.currentMultiplier,
            winAmount,
            isWin: true,
            gameState: this.gameState,
            netResult: winAmount - this.betAmount
        };
    }

    crash() {
        this.gameState = 'crashed';
        
        return {
            crashPoint: this.crashPoint,
            winAmount: 0,
            isWin: false,
            gameState: this.gameState,
            netResult: -this.betAmount
        };
    }

    addToHistory(crashPoint) {
        this.history.unshift(crashPoint);
        if (this.history.length > this.maxHistory) {
            this.history.pop();
        }
    }

    reset() {
        this.gameState = 'waiting';
        this.currentMultiplier = 1.0;
        this.betAmount = 0;
        this.autoCashout = null;
    }
}

/**
 * Baccarat Game
 */
class BaccaratGame {
    constructor() {
        this.deck = this.createDeck();
        this.playerHand = [];
        this.bankerHand = [];
        this.rtp = 0.989;
    }

    createDeck() {
        const suits = ['♠', '♥', '♦', '♣'];
        const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
        const deck = [];

        for (const suit of suits) {
            for (const rank of ranks) {
                deck.push({
                    rank,
                    suit,
                    value: this.getBaccaratValue(rank),
                    display: `${rank}${suit}`
                });
            }
        }

        return deck;
    }

    getBaccaratValue(rank) {
        if (['J', 'Q', 'K'].includes(rank)) return 0;
        if (rank === 'A') return 1;
        return parseInt(rank);
    }

    calculateHandValue(hand) {
        const sum = hand.reduce((total, card) => total + card.value, 0);
        return sum % 10; // Baccarat uses modulo 10
    }

    async play(action, data, rng) {
        if (action !== 'deal') {
            throw new Error('Invalid baccarat action');
        }

        const { betAmount, betType } = data;
        if (!betAmount || betAmount <= 0) {
            throw new Error('Invalid bet amount');
        }

        if (!betType || !['player', 'banker', 'tie'].includes(betType)) {
            throw new Error('Invalid bet type');
        }

        // Shuffle deck
        this.deck = rng.shuffle(this.createDeck());
        
        // Deal initial cards
        this.playerHand = [this.deck.pop(), this.deck.pop()];
        this.bankerHand = [this.deck.pop(), this.deck.pop()];

        let playerValue = this.calculateHandValue(this.playerHand);
        let bankerValue = this.calculateHandValue(this.bankerHand);

        // Third card rules
        const playerThirdCard = this.shouldPlayerDrawThird(playerValue);
        if (playerThirdCard) {
            this.playerHand.push(this.deck.pop());
            playerValue = this.calculateHandValue(this.playerHand);
        }

        const bankerThirdCard = this.shouldBankerDrawThird(bankerValue, playerThirdCard ? this.playerHand[2].value : null);
        if (bankerThirdCard) {
            this.bankerHand.push(this.deck.pop());
            bankerValue = this.calculateHandValue(this.bankerHand);
        }

        // Determine winner
        let result, multiplier = 0;
        if (playerValue > bankerValue) {
            result = 'player';
            multiplier = betType === 'player' ? 2 : 0;
        } else if (bankerValue > playerValue) {
            result = 'banker';
            multiplier = betType === 'banker' ? 1.95 : 0; // 5% commission
        } else {
            result = 'tie';
            multiplier = betType === 'tie' ? 9 : (betType !== 'tie' ? 1 : 0); // Tie pays 8:1, other bets push
        }

        const winAmount = betAmount * multiplier;

        return {
            playerHand: this.playerHand,
            bankerHand: this.bankerHand,
            playerValue,
            bankerValue,
            result,
            betType,
            multiplier,
            winAmount,
            isWin: winAmount > betAmount,
            netResult: winAmount - betAmount
        };
    }

    shouldPlayerDrawThird(playerValue) {
        return playerValue <= 5;
    }

    shouldBankerDrawThird(bankerValue, playerThirdCardValue) {
        if (bankerValue >= 7) return false;
        if (bankerValue <= 2) return true;
        if (playerThirdCardValue === null) return bankerValue <= 5;

        // Complex third card rules for banker
        switch (bankerValue) {
            case 3: return playerThirdCardValue !== 8;
            case 4: return [2, 3, 4, 5, 6, 7].includes(playerThirdCardValue);
            case 5: return [4, 5, 6, 7].includes(playerThirdCardValue);
            case 6: return [6, 7].includes(playerThirdCardValue);
            default: return false;
        }
    }
}

/**
 * Keno Game
 */
class KenoGame {
    constructor() {
        this.numbers = Array.from({length: 80}, (_, i) => i + 1); // 1-80
        this.rtp = 0.95;
        this.payTable = {
            10: { 10: 10000, 9: 2000, 8: 500, 7: 100, 6: 25, 5: 5 },
            9: { 9: 5000, 8: 1000, 7: 200, 6: 50, 5: 10 },
            8: { 8: 2000, 7: 500, 6: 100, 5: 20 },
            7: { 7: 1000, 6: 200, 5: 40 },
            6: { 6: 500, 5: 80, 4: 5 },
            5: { 5: 200, 4: 20 }
        };
    }

    async play(action, data, rng) {
        if (action !== 'draw') {
            throw new Error('Invalid keno action');
        }

        const { betAmount, selectedNumbers } = data;
        if (!betAmount || betAmount <= 0) {
            throw new Error('Invalid bet amount');
        }

        if (!selectedNumbers || selectedNumbers.length === 0) {
            throw new Error('No numbers selected');
        }

        if (selectedNumbers.length > 10) {
            throw new Error('Maximum 10 numbers can be selected');
        }

        // Draw 20 winning numbers
        const shuffled = rng.shuffle([...this.numbers]);
        const drawnNumbers = shuffled.slice(0, 20);

        // Count hits
        const hits = selectedNumbers.filter(num => drawnNumbers.includes(num));
        const hitCount = hits.length;
        const numbersSelected = selectedNumbers.length;

        // Calculate payout
        const payTable = this.payTable[numbersSelected] || {};
        const multiplier = payTable[hitCount] || 0;
        const winAmount = betAmount * multiplier;

        return {
            selectedNumbers,
            drawnNumbers,
            hits,
            hitCount,
            numbersSelected,
            multiplier,
            winAmount,
            isWin: winAmount > 0,
            netResult: winAmount - betAmount
        };
    }
}

// Create global instance
window.casinoGames = new CasinoGames();

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { 
        CasinoGames, 
        SlotMachine, 
        BlackjackGame, 
        RouletteGame,
        VideoPoker,
        DiceGame,
        CrashGame,
        BaccaratGame,
        KenoGame,
        SecureRNG 
    };
}