/**
 * Torn City API Integration Module
 * Handles API calls, user authentication, and payment verification
 */

class TornAPI {
    constructor() {
        this.baseURL = 'https://api.torn.com';
        this.apiKey = null;
        this.userData = null;
        this.paymentTarget = 'Malaki4366'; // Target user for payment verification
        this.minPaymentAmount = 100000; // Minimum payment amount
        this.rateLimitDelay = 1000; // 1 second between API calls
        this.lastAPICall = 0;
    }

    /**
     * Set API key and store in localStorage
     */
    setAPIKey(key) {
        this.apiKey = key;
        localStorage.setItem('torn_casino_api_key', key);
    }

    /**
     * Get API key from localStorage or memory
     */
    getAPIKey() {
        if (!this.apiKey) {
            this.apiKey = localStorage.getItem('torn_casino_api_key');
        }
        return this.apiKey;
    }

    /**
     * Clear stored API key
     */
    clearAPIKey() {
        this.apiKey = null;
        localStorage.removeItem('torn_casino_api_key');
        localStorage.removeItem('torn_casino_user_data');
        localStorage.removeItem('torn_casino_payment_verified');
    }

    /**
     * Rate limiting for API calls
     */
    async enforceRateLimit() {
        const now = Date.now();
        const timeSinceLastCall = now - this.lastAPICall;
        
        if (timeSinceLastCall < this.rateLimitDelay) {
            await new Promise(resolve => 
                setTimeout(resolve, this.rateLimitDelay - timeSinceLastCall)
            );
        }
        
        this.lastAPICall = Date.now();
    }

    /**
     * Make API request with error handling and rate limiting
     */
    async makeAPIRequest(endpoint, params = {}) {
        await this.enforceRateLimit();
        
        const apiKey = this.getAPIKey();
        if (!apiKey) {
            throw new Error('No API key provided');
        }

        const url = new URL(`${this.baseURL}/${endpoint}`);
        url.searchParams.append('key', apiKey);
        
        // Add additional parameters
        Object.keys(params).forEach(key => {
            url.searchParams.append(key, params[key]);
        });

        try {
            const response = await fetch(url.toString());
            const data = await response.json();

            if (data.error) {
                throw new Error(data.error.error || 'API Error');
            }

            return data;
        } catch (error) {
            console.error('API Request failed:', error);
            throw error;
        }
    }

    /**
     * Get user basic information
     */
    async getUserInfo() {
        try {
            const data = await this.makeAPIRequest('user', {
                selections: 'basic,money,level'
            });

            this.userData = {
                id: data.player_id,
                name: data.name,
                money: data.money,
                level: data.level,
                lastUpdate: Date.now()
            };

            // Store user data in localStorage
            localStorage.setItem('torn_casino_user_data', JSON.stringify(this.userData));
            
            return this.userData;
        } catch (error) {
            throw new Error(`Failed to get user info: ${error.message}`);
        }
    }

    /**
     * Get cached user data from localStorage
     */
    getCachedUserData() {
        const cached = localStorage.getItem('torn_casino_user_data');
        if (cached) {
            const data = JSON.parse(cached);
            // Check if data is less than 5 minutes old
            if (Date.now() - data.lastUpdate < 300000) {
                return data;
            }
        }
        return null;
    }

    /**
     * Verify payment to Malaki4366
     * This checks the user's money log for recent payments
     */
    async verifyPayment() {
        try {
            // First, get the target user's ID
            const targetUser = await this.makeAPIRequest('user', {
                selections: 'basic',
                id: this.paymentTarget
            });

            if (!targetUser || targetUser.error) {
                throw new Error('Target user not found');
            }

            // Get user's money log (last 100 entries)
            const moneyLog = await this.makeAPIRequest('user', {
                selections: 'log',
                log: 4418, // Money log category
                from: Math.floor(Date.now() / 1000) - (7 * 24 * 60 * 60) // Last 7 days
            });

            if (!moneyLog || !moneyLog.log) {
                throw new Error('Unable to access money log');
            }

            // Look for payments to the target user
            const payments = Object.values(moneyLog.log).filter(entry => {
                const logText = entry.log.toLowerCase();
                const targetName = this.paymentTarget.toLowerCase();
                
                // Check if it's a payment to the target user
                const isPayment = logText.includes('sent') && 
                                logText.includes('$') && 
                                logText.includes(targetName);
                
                if (isPayment) {
                    // Extract amount from log entry
                    const amountMatch = logText.match(/\$([0-9,]+)/);
                    if (amountMatch) {
                        const amount = parseInt(amountMatch[1].replace(/,/g, ''));
                        return amount >= this.minPaymentAmount;
                    }
                }
                
                return false;
            });

            const paymentVerified = payments.length > 0;
            
            // Store verification result
            localStorage.setItem('torn_casino_payment_verified', paymentVerified.toString());
            localStorage.setItem('torn_casino_payment_check_time', Date.now().toString());
            
            return {
                verified: paymentVerified,
                payments: payments,
                targetUser: targetUser.name,
                minAmount: this.minPaymentAmount
            };

        } catch (error) {
            console.error('Payment verification failed:', error);
            throw new Error(`Payment verification failed: ${error.message}`);
        }
    }

    /**
     * Check cached payment verification
     */
    getCachedPaymentVerification() {
        const verified = localStorage.getItem('torn_casino_payment_verified');
        const checkTime = localStorage.getItem('torn_casino_payment_check_time');
        
        if (verified && checkTime) {
            // Check if verification is less than 1 hour old
            if (Date.now() - parseInt(checkTime) < 3600000) {
                return verified === 'true';
            }
        }
        
        return null;
    }

    /**
     * Validate API key format
     */
    isValidAPIKeyFormat(key) {
        // Torn API keys are typically 16 characters long and alphanumeric
        return /^[a-zA-Z0-9]{16}$/.test(key);
    }

    /**
     * Test API key validity
     */
    async testAPIKey(key) {
        const originalKey = this.apiKey;
        this.apiKey = key;
        
        try {
            await this.makeAPIRequest('user', { selections: 'basic' });
            return true;
        } catch (error) {
            this.apiKey = originalKey;
            throw error;
        }
    }

    /**
     * Get user's current money (with caching)
     */
    async getCurrentMoney() {
        try {
            // Try to get cached data first
            const cached = this.getCachedUserData();
            if (cached) {
                return cached.money;
            }

            // If no cache, fetch fresh data
            const userData = await this.getUserInfo();
            return userData.money;
        } catch (error) {
            throw new Error(`Failed to get current money: ${error.message}`);
        }
    }

    /**
     * Update user's money in cache (for game balance tracking)
     */
    updateCachedMoney(newAmount) {
        const cached = this.getCachedUserData();
        if (cached) {
            cached.money = newAmount;
            cached.lastUpdate = Date.now();
            localStorage.setItem('torn_casino_user_data', JSON.stringify(cached));
        }
    }

    /**
     * Get comprehensive user status for casino access
     */
    async getAccessStatus() {
        try {
            // Check API key
            const apiKey = this.getAPIKey();
            if (!apiKey) {
                return {
                    hasAccess: false,
                    reason: 'No API key provided',
                    userData: null,
                    paymentVerified: false
                };
            }

            // Get user info
            const userData = await this.getUserInfo();
            
            // Check payment verification
            let paymentVerified = this.getCachedPaymentVerification();
            if (paymentVerified === null) {
                const verification = await this.verifyPayment();
                paymentVerified = verification.verified;
            }

            return {
                hasAccess: paymentVerified,
                reason: paymentVerified ? 'Access granted' : 'Payment verification required',
                userData: userData,
                paymentVerified: paymentVerified
            };

        } catch (error) {
            return {
                hasAccess: false,
                reason: error.message,
                userData: null,
                paymentVerified: false
            };
        }
    }
}

// Create global instance
window.tornAPI = new TornAPI();

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
    module.exports = TornAPI;
}