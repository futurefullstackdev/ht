/**
 * Anti-Cheat System for Torn City Casino
 * Multiple layers of protection against cheating and manipulation
 */

class AntiCheatSystem {
    constructor() {
        this.isInitialized = false;
        this.violations = [];
        this.sessionStart = Date.now();
        this.gameSession = this.generateSessionId();
        this.integrityChecks = new Map();
        this.behaviorMetrics = {
            totalBets: 0,
            totalWins: 0,
            totalLosses: 0,
            suspiciousPatterns: 0,
            rapidClicks: 0,
            lastActionTime: 0
        };
        
        // Security flags
        this.securityFlags = {
            devToolsOpen: false,
            consoleAccessed: false,
            debuggerDetected: false,
            memoryManipulation: false,
            timeManipulation: false
        };

        this.init();
    }

    /**
     * Initialize anti-cheat system
     */
    init() {
        if (this.isInitialized) return;
        
        this.setupDevToolsDetection();
        this.setupConsoleProtection();
        this.setupDebuggerDetection();
        this.setupTimeIntegrityCheck();
        this.setupMemoryProtection();
        this.setupBehaviorAnalysis();
        this.setupNetworkMonitoring();
        
        this.isInitialized = true;
        console.log('🛡️ Anti-cheat system initialized');
    }

    /**
     * Generate unique session ID
     */
    generateSessionId() {
        return 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    /**
     * Detect developer tools
     */
    setupDevToolsDetection() {
        // Method 1: Console detection
        let devtools = {
            open: false,
            orientation: null
        };

        const threshold = 160;

        setInterval(() => {
            if (window.outerHeight - window.innerHeight > threshold || 
                window.outerWidth - window.innerWidth > threshold) {
                if (!devtools.open) {
                    devtools.open = true;
                    this.reportViolation('DEV_TOOLS_DETECTED', 'Developer tools opened');
                }
            } else {
                devtools.open = false;
            }
        }, 500);

        // Method 2: Console.log override detection
        const originalLog = console.log;
        console.log = function(...args) {
            this.securityFlags.consoleAccessed = true;
            this.reportViolation('CONSOLE_ACCESS', 'Console accessed');
            return originalLog.apply(console, args);
        }.bind(this);
    }

    /**
     * Setup console protection
     */
    setupConsoleProtection() {
        // Override critical console methods
        const methods = ['log', 'debug', 'info', 'warn', 'error', 'clear'];
        
        methods.forEach(method => {
            const original = console[method];
            console[method] = function(...args) {
                this.securityFlags.consoleAccessed = true;
                if (args.some(arg => typeof arg === 'string' && 
                    (arg.includes('torn') || arg.includes('casino') || arg.includes('cheat')))) {
                    this.reportViolation('SUSPICIOUS_CONSOLE_ACTIVITY', 
                        `Suspicious console ${method} detected`);
                }
                return original.apply(console, args);
            }.bind(this);
        });
    }

    /**
     * Detect debugger
     */
    setupDebuggerDetection() {
        setInterval(() => {
            const start = performance.now();
            debugger; // This will pause if debugger is open
            const end = performance.now();
            
            if (end - start > 100) { // If paused for more than 100ms
                this.securityFlags.debuggerDetected = true;
                this.reportViolation('DEBUGGER_DETECTED', 'Debugger detected');
            }
        }, 1000);
    }

    /**
     * Time integrity checking
     */
    setupTimeIntegrityCheck() {
        let lastTime = Date.now();
        
        setInterval(() => {
            const currentTime = Date.now();
            const expectedDiff = 1000; // 1 second interval
            const actualDiff = currentTime - lastTime;
            
            // Check for time manipulation (too fast or too slow)
            if (Math.abs(actualDiff - expectedDiff) > 200) {
                this.securityFlags.timeManipulation = true;
                this.reportViolation('TIME_MANIPULATION', 
                    `Time anomaly detected: ${actualDiff}ms vs expected ${expectedDiff}ms`);
            }
            
            lastTime = currentTime;
        }, 1000);
    }

    /**
     * Memory protection
     */
    setupMemoryProtection() {
        // Protect critical objects
        const protectedObjects = [window.tornAPI, window.casinoGames];
        
        protectedObjects.forEach(obj => {
            if (obj) {
                this.protectObject(obj);
            }
        });

        // Monitor for memory modifications
        setInterval(() => {
            this.checkMemoryIntegrity();
        }, 5000);
    }

    /**
     * Protect object from modification
     */
    protectObject(obj, objName = 'protected') {
        const handler = {
            set: (target, property, value) => {
                this.reportViolation('MEMORY_MANIPULATION', 
                    `Attempt to modify ${objName}.${property}`);
                return false; // Prevent modification
            },
            deleteProperty: (target, property) => {
                this.reportViolation('MEMORY_MANIPULATION', 
                    `Attempt to delete ${objName}.${property}`);
                return false; // Prevent deletion
            }
        };

        return new Proxy(obj, handler);
    }

    /**
     * Check memory integrity
     */
    checkMemoryIntegrity() {
        // Check if critical functions exist and haven't been modified
        const criticalFunctions = [
            'fetch',
            'XMLHttpRequest',
            'localStorage.setItem',
            'localStorage.getItem'
        ];

        criticalFunctions.forEach(funcPath => {
            const func = this.getNestedProperty(window, funcPath);
            if (!func || typeof func !== 'function') {
                this.reportViolation('MEMORY_CORRUPTION', 
                    `Critical function ${funcPath} missing or corrupted`);
            }
        });
    }

    /**
     * Get nested property from object
     */
    getNestedProperty(obj, path) {
        return path.split('.').reduce((current, prop) => 
            current && current[prop], obj);
    }

    /**
     * Behavior analysis
     */
    setupBehaviorAnalysis() {
        // Monitor for suspicious patterns
        document.addEventListener('click', (e) => {
            this.analyzeBehavior('click', e);
        });

        document.addEventListener('keydown', (e) => {
            this.analyzeBehavior('keydown', e);
        });
    }

    /**
     * Analyze user behavior
     */
    analyzeBehavior(type, event) {
        const now = Date.now();
        const timeSinceLastAction = now - this.behaviorMetrics.lastActionTime;

        // Detect rapid clicking (potential bot)
        if (type === 'click' && timeSinceLastAction < 50) {
            this.behaviorMetrics.rapidClicks++;
            if (this.behaviorMetrics.rapidClicks > 10) {
                this.reportViolation('BOT_BEHAVIOR', 'Rapid clicking detected');
            }
        } else {
            this.behaviorMetrics.rapidClicks = 0;
        }

        // Detect keyboard shortcuts that might be used for cheating
        if (type === 'keydown') {
            const suspiciousKeys = ['F12', 'F11', 'F10', 'F9'];
            if (suspiciousKeys.includes(event.code)) {
                this.reportViolation('SUSPICIOUS_KEYBOARD', 
                    `Suspicious key pressed: ${event.code}`);
            }

            // Detect Ctrl+Shift+I (dev tools)
            if (event.ctrlKey && event.shiftKey && event.code === 'KeyI') {
                event.preventDefault();
                this.reportViolation('DEV_TOOLS_SHORTCUT', 'Dev tools shortcut blocked');
            }
        }

        this.behaviorMetrics.lastActionTime = now;
    }

    /**
     * Network monitoring
     */
    setupNetworkMonitoring() {
        // Monitor fetch requests
        const originalFetch = window.fetch;
        window.fetch = function(...args) {
            this.monitorNetworkRequest('fetch', args[0]);
            return originalFetch.apply(this, arguments);
        }.bind(this);

        // Monitor XMLHttpRequest
        const originalXHR = window.XMLHttpRequest;
        window.XMLHttpRequest = function() {
            const xhr = new originalXHR();
            const originalOpen = xhr.open;
            
            xhr.open = function(method, url) {
                this.monitorNetworkRequest('xhr', url);
                return originalOpen.apply(xhr, arguments);
            }.bind(this);
            
            return xhr;
        }.bind(this);
    }

    /**
     * Monitor network requests
     */
    monitorNetworkRequest(type, url) {
        // Check for suspicious API calls
        if (typeof url === 'string') {
            const suspiciousPatterns = [
                'cheat', 'hack', 'exploit', 'bot', 'auto',
                'inject', 'modify', 'bypass'
            ];

            if (suspiciousPatterns.some(pattern => 
                url.toLowerCase().includes(pattern))) {
                this.reportViolation('SUSPICIOUS_NETWORK', 
                    `Suspicious ${type} request: ${url}`);
            }

            // Monitor for unauthorized API calls
            if (url.includes('api.torn.com') && 
                !url.includes(window.tornAPI?.getAPIKey())) {
                this.reportViolation('UNAUTHORIZED_API', 
                    'Unauthorized API call detected');
            }
        }
    }

    /**
     * Validate game action
     */
    validateGameAction(action, data) {
        const timestamp = Date.now();
        const actionId = this.generateActionId();

        // Basic validation
        if (!action || !data) {
            this.reportViolation('INVALID_ACTION', 'Invalid game action data');
            return false;
        }

        // Time-based validation
        if (data.timestamp && Math.abs(timestamp - data.timestamp) > 5000) {
            this.reportViolation('TIME_DESYNC', 'Action timestamp out of sync');
            return false;
        }

        // Bet amount validation
        if (data.betAmount) {
            if (data.betAmount < 0 || data.betAmount > 1000000) {
                this.reportViolation('INVALID_BET', `Invalid bet amount: ${data.betAmount}`);
                return false;
            }

            // Check against user's actual balance
            const userMoney = window.tornAPI?.getCachedUserData()?.money || 0;
            if (data.betAmount > userMoney) {
                this.reportViolation('INSUFFICIENT_FUNDS', 
                    `Bet exceeds balance: ${data.betAmount} > ${userMoney}`);
                return false;
            }
        }

        // Rate limiting
        const lastAction = this.behaviorMetrics.lastActionTime;
        if (timestamp - lastAction < 100) { // Minimum 100ms between actions
            this.reportViolation('ACTION_RATE_LIMIT', 'Actions too frequent');
            return false;
        }

        // Store action for integrity checking
        this.integrityChecks.set(actionId, {
            action,
            data,
            timestamp,
            hash: this.hashData(data)
        });

        return actionId;
    }

    /**
     * Generate action ID
     */
    generateActionId() {
        return 'action_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6);
    }

    /**
     * Hash data for integrity checking
     */
    hashData(data) {
        return btoa(JSON.stringify(data) + this.gameSession).replace(/[^a-zA-Z0-9]/g, '');
    }

    /**
     * Verify action integrity
     */
    verifyActionIntegrity(actionId, result) {
        const storedAction = this.integrityChecks.get(actionId);
        if (!storedAction) {
            this.reportViolation('ACTION_NOT_FOUND', `Action ${actionId} not found`);
            return false;
        }

        // Check if action was modified
        const currentHash = this.hashData(storedAction.data);
        if (currentHash !== storedAction.hash) {
            this.reportViolation('ACTION_TAMPERED', `Action ${actionId} was tampered with`);
            return false;
        }

        // Validate result reasonableness
        if (result && storedAction.data.betAmount) {
            const maxWin = storedAction.data.betAmount * 1000; // Maximum 1000x win
            if (result.winAmount > maxWin) {
                this.reportViolation('IMPOSSIBLE_WIN', 
                    `Win amount ${result.winAmount} exceeds maximum ${maxWin}`);
                return false;
            }
        }

        // Clean up old actions
        this.integrityChecks.delete(actionId);
        return true;
    }

    /**
     * Update behavior metrics
     */
    updateBehaviorMetrics(action, result) {
        this.behaviorMetrics.totalBets++;
        
        if (result.isWin) {
            this.behaviorMetrics.totalWins++;
        } else {
            this.behaviorMetrics.totalLosses++;
        }

        // Check for suspicious win rates
        const winRate = this.behaviorMetrics.totalWins / this.behaviorMetrics.totalBets;
        if (this.behaviorMetrics.totalBets > 50 && winRate > 0.8) {
            this.reportViolation('SUSPICIOUS_WIN_RATE', 
                `Abnormally high win rate: ${(winRate * 100).toFixed(1)}%`);
        }
    }

    /**
     * Report violation
     */
    reportViolation(type, description) {
        const violation = {
            type,
            description,
            timestamp: Date.now(),
            session: this.gameSession,
            userAgent: navigator.userAgent,
            url: window.location.href
        };

        this.violations.push(violation);
        console.warn('🚨 Anti-cheat violation:', violation);

        // Take action based on violation severity
        this.handleViolation(violation);
    }

    /**
     * Handle violation
     */
    handleViolation(violation) {
        const severityMap = {
            'DEV_TOOLS_DETECTED': 'medium',
            'DEBUGGER_DETECTED': 'high',
            'MEMORY_MANIPULATION': 'critical',
            'TIME_MANIPULATION': 'high',
            'BOT_BEHAVIOR': 'high',
            'IMPOSSIBLE_WIN': 'critical',
            'UNAUTHORIZED_API': 'critical'
        };

        const severity = severityMap[violation.type] || 'low';

        switch (severity) {
            case 'critical':
                this.lockSession('Critical security violation detected');
                break;
            case 'high':
                if (this.violations.filter(v => 
                    severityMap[v.type] === 'high' || 
                    severityMap[v.type] === 'critical'
                ).length >= 3) {
                    this.lockSession('Multiple high-severity violations');
                }
                break;
            case 'medium':
                // Warning only
                break;
        }
    }

    /**
     * Lock session
     */
    lockSession(reason) {
        console.error('🔒 Session locked:', reason);
        
        // Clear sensitive data
        localStorage.removeItem('torn_casino_api_key');
        localStorage.removeItem('torn_casino_user_data');
        localStorage.removeItem('torn_casino_payment_verified');
        
        // Redirect to login
        if (window.location.pathname !== '/') {
            window.location.href = '/';
        }
        
        // Show error message
        alert('Session terminated due to security violation: ' + reason);
    }

    /**
     * Get security status
     */
    getSecurityStatus() {
        return {
            sessionId: this.gameSession,
            violations: this.violations.length,
            flags: this.securityFlags,
            metrics: this.behaviorMetrics,
            isSecure: this.violations.filter(v => 
                ['critical', 'high'].includes(this.getSeverity(v.type))
            ).length === 0
        };
    }

    /**
     * Get violation severity
     */
    getSeverity(type) {
        const severityMap = {
            'DEV_TOOLS_DETECTED': 'medium',
            'DEBUGGER_DETECTED': 'high',
            'MEMORY_MANIPULATION': 'critical',
            'TIME_MANIPULATION': 'high',
            'BOT_BEHAVIOR': 'high',
            'IMPOSSIBLE_WIN': 'critical',
            'UNAUTHORIZED_API': 'critical'
        };
        return severityMap[type] || 'low';
    }

    /**
     * Clean old violations
     */
    cleanOldViolations() {
        const oneHourAgo = Date.now() - 3600000;
        this.violations = this.violations.filter(v => v.timestamp > oneHourAgo);
    }
}

// Initialize anti-cheat system
window.antiCheat = new AntiCheatSystem();

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AntiCheatSystem;
}