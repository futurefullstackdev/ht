# 🎰 Torn City Casino - Premium Gaming Experience

A sophisticated, secure casino application designed for Torn City players. Features advanced anti-cheat protection, payment verification, and multiple casino games.

## ✨ Features

### 🔐 Security & Anti-Cheat
- **Multi-layer anti-cheat system** with real-time monitoring
- **Payment verification** system requiring payment to Malaki4366
- **API key validation** and secure storage
- **Developer tools detection** and prevention
- **Memory protection** against tampering
- **Network request monitoring** for suspicious activity
- **Behavior analysis** to detect bot-like patterns

### 🎮 Games Available
- **Slot Machine** - 3-reel slots with 8 symbols and multipliers up to 1000x
- **Blackjack** - Full blackjack implementation with hit, stand, and double down
- **Roulette** - Coming soon
- **Video Poker** - Coming soon

### 🌟 User Experience
- **Modern, responsive design** with neon gaming aesthetics
- **Real-time balance tracking** integrated with Torn City API
- **Smooth animations** and visual effects
- **Mobile-friendly interface**
- **Session persistence** with secure local storage

## 🚀 Quick Start

### Prerequisites
- Valid Torn City account
- Torn City API key (get from Settings → API)
- Must send minimum $100,000 to user **Malaki4366** for access

### Installation
1. Download all files to your web server
2. Ensure all files are in the same directory:
   ```
   index.html
   styles.css
   torn-api.js
   anti-cheat.js
   casino-games.js
   main.js
   ```
3. Open `index.html` in a web browser or serve via HTTP server

### Getting Started
1. **Get API Key**: Go to Torn City → Settings → API and create a new key
2. **Make Payment**: Send at least $100,000 to **Malaki4366** in Torn City
3. **Login**: Enter your API key in the casino login form
4. **Play**: Choose from available games and start playing!

## 🛡️ Security Features

### Anti-Cheat Protection
The casino implements multiple layers of security:

- **Developer Tools Detection**: Monitors for opened dev tools
- **Console Protection**: Detects and logs suspicious console activity
- **Debugger Detection**: Prevents debugging attempts
- **Time Integrity**: Checks for time manipulation
- **Memory Protection**: Prevents modification of critical objects
- **Action Validation**: All game actions are validated and tracked
- **Behavior Analysis**: Monitors for suspicious patterns

### Payment Verification
- Automatically checks Torn City money logs for payments to Malaki4366
- Requires minimum $100,000 payment for access
- Verification cached for 1 hour to reduce API calls
- Re-verification required if payment not found

### Data Security
- API keys stored securely in browser localStorage
- All sensitive operations use HTTPS
- Rate limiting on API calls
- Session tracking and integrity checks

## 🎯 Game Details

### Slot Machine
- **Symbols**: 8 different symbols (🍒, 🍋, 🍊, 🍇, 🔔, ⭐, 💎, 7️⃣)
- **Payouts**: Up to 1000x multiplier for triple 7s
- **RTP**: 96.5% (industry standard)
- **Betting**: $10 - $10,000 per spin

### Blackjack
- **Standard Rules**: Hit, Stand, Double Down
- **Dealer**: Stands on 17, hits on 16
- **Blackjack Payout**: 3:2 (2.5x your bet)
- **Insurance**: Not implemented
- **Splitting**: Not implemented (coming soon)

## 📱 Browser Compatibility

### Supported Browsers
- ✅ Chrome 80+
- ✅ Firefox 75+
- ✅ Safari 13+
- ✅ Edge 80+

### Required Features
- ES6+ JavaScript support
- CSS Grid and Flexbox
- Web Crypto API
- Local Storage
- Fetch API

## 🔧 Configuration

### API Settings
The application connects to:
- **Torn City API**: `https://api.torn.com`
- **Rate Limit**: 1 request per second
- **Timeout**: 10 seconds per request

### Payment Settings
- **Target User**: Malaki4366
- **Minimum Amount**: $100,000
- **Verification Window**: Last 7 days
- **Cache Duration**: 1 hour

## 🚨 Security Warnings

### For Players
- **Never share your API key** with anyone
- **Only use official casino links**
- **Report suspicious behavior** immediately
- **Keep your browser updated**

### For Developers
- **All game logic is client-side** for transparency
- **RNG uses Web Crypto API** for fairness
- **Anti-cheat violations are logged** and monitored
- **Session locks** trigger on critical violations

## 📊 Technical Architecture

### Core Components
1. **TornAPI** (`torn-api.js`) - Handles all Torn City API interactions
2. **AntiCheatSystem** (`anti-cheat.js`) - Multi-layer security protection
3. **CasinoGames** (`casino-games.js`) - Game logic and RNG
4. **CasinoApp** (`main.js`) - Application controller and UI management

### Data Flow
```
User Input → Anti-Cheat Validation → Game Logic → Result Verification → UI Update
```

### Security Layers
```
Browser Security → Anti-Cheat System → API Validation → Payment Verification → Game Access
```

## 🎨 Customization

### Styling
- Modify `styles.css` for visual changes
- CSS custom properties for easy theming
- Responsive breakpoints at 768px

### Games
- Add new games by extending the game classes
- Implement the required `play()` method
- Register in `CasinoGames` constructor

### Security
- Adjust violation thresholds in `anti-cheat.js`
- Modify payment requirements in `torn-api.js`
- Add custom security checks as needed

## 🐛 Troubleshooting

### Common Issues

**"Invalid API key format"**
- Ensure API key is exactly 16 alphanumeric characters
- Get a fresh key from Torn City settings

**"Payment verification required"**
- Send at least $100,000 to Malaki4366
- Wait a few minutes for the transaction to appear in logs
- Clear browser cache and try again

**"Session terminated due to security violation"**
- Close developer tools if open
- Refresh the page and login again
- Ensure you're not using any browser extensions that modify pages

**Games not loading**
- Check browser console for JavaScript errors
- Ensure all files are properly uploaded
- Verify internet connection

### Performance Issues
- Clear browser cache
- Disable unnecessary browser extensions
- Use latest browser version
- Check internet connection speed

## 📞 Support

For technical issues or security concerns:
1. Check the troubleshooting section above
2. Verify all files are correctly uploaded
3. Test in a different browser
4. Contact Malaki4366 in Torn City for payment issues

## ⚖️ Legal & Disclaimer

- This casino is for entertainment purposes
- All games use fair RNG algorithms
- Players are responsible for their own gambling
- No real money transactions outside of Torn City
- Comply with your local gambling laws

## 🔄 Version History

### v1.0.0 (Current)
- Initial release
- Slot machine and blackjack games
- Full anti-cheat system
- Payment verification
- Mobile-responsive design

---

**Enjoy gaming responsibly! 🎰**