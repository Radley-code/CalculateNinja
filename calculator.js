// calculator.js

class Calculator {
    constructor() {
        this.displayPrimary = document.getElementById('displayPrimary');
        this.displaySecondary = document.getElementById('displaySecondary');
        this.themeToggle = document.getElementById('themeToggle');
        this.historyPanel = document.getElementById('historyPanel');
        this.historyList = document.getElementById('historyList');
        this.clearHistoryBtn = document.getElementById('clearHistory');
        
        this.currentInput = '0';
        this.previousInput = '';
        this.operator = null;
        this.waitingForOperand = false;
        this.history = JSON.parse(localStorage.getItem('calculatorHistory')) || [];
        
        this.init();
    }
    
    init() {
        this.setupEventListeners();
        this.loadTheme();
        this.renderHistory();
        this.updateDisplay();
    }
    
    setupEventListeners() {
        // Button clicks
        document.addEventListener('click', (e) => {
            if (e.target.matches('.btn')) {
                this.handleButtonClick(e.target);
            }
        });
        
        // Keyboard support
        document.addEventListener('keydown', (e) => {
            this.handleKeyPress(e);
        });
        
        // Theme toggle
        this.themeToggle.addEventListener('click', () => {
            this.toggleTheme();
        });
        
        // History
        this.clearHistoryBtn.addEventListener('click', () => {
            this.clearHistory();
        });
        
        // Display click to show/hide history
        this.displayPrimary.addEventListener('click', () => {
            this.toggleHistory();
        });
        
        // Copy result on long press
        let longPressTimer;
        this.displayPrimary.addEventListener('mousedown', () => {
            longPressTimer = setTimeout(() => {
                this.copyToClipboard(this.currentInput);
                this.showToast('Copied to clipboard!');
            }, 500);
        });
        
        this.displayPrimary.addEventListener('mouseup', () => {
            clearTimeout(longPressTimer);
        });
        
        this.displayPrimary.addEventListener('mouseleave', () => {
            clearTimeout(longPressTimer);
        });
    }
    
    handleButtonClick(button) {
        // Add ripple effect
        this.addRippleEffect(button);
        
        // Add haptic feedback (if supported)
        if (navigator.vibrate) {
            navigator.vibrate(10);
        }
        
        const { action, number, operator } = button.dataset;
        
        if (number !== undefined) {
            this.inputNumber(number);
        } else if (operator) {
            this.inputOperator(operator);
        } else if (action) {
            this.performAction(action);
        }
        
        this.updateDisplay();
    }
    
    handleKeyPress(e) {
        e.preventDefault();
        
        const key = e.key;
        
        if (/[0-9]/.test(key)) {
            this.inputNumber(key);
        } else if (['+', '-', '*', '/', '×', '÷', '−'].includes(key)) {
            const operatorMap = {
                '+': '+',
                '-': '−',
                '*': '×',
                '/': '÷'
            };
            this.inputOperator(operatorMap[key] || key);
        } else if (key === 'Enter' || key === '=') {
            this.performAction('equals');
        } else if (key === 'Escape' || key === 'c' || key === 'C') {
            this.performAction('clear');
        } else if (key === '.') {
            this.performAction('decimal');
        } else if (key === '%') {
            this.performAction('percentage');
        } else if (key === 'Backspace') {
            this.performAction('backspace');
        }
        
        this.updateDisplay();
    }
    
    inputNumber(num) {
        if (this.waitingForOperand) {
            this.currentInput = num;
            this.waitingForOperand = false;
        } else {
            this.currentInput = this.currentInput === '0' ? num : this.currentInput + num;
        }
        
        // Add slide-in animation
        this.displayPrimary.classList.add('slide-in');
        setTimeout(() => {
            this.displayPrimary.classList.remove('slide-in');
        }, 200);
    }
    
    inputOperator(nextOperator) {
        const inputValue = parseFloat(this.currentInput);
        
        if (this.previousInput === '') {
            this.previousInput = inputValue;
        } else if (this.operator) {
            const currentValue = this.previousInput || 0;
            const newValue = this.calculate(currentValue, inputValue, this.operator);
            
            this.currentInput = String(newValue);
            this.previousInput = newValue;
        }
        
        this.waitingForOperand = true;
        this.operator = nextOperator;
        
        // Update operator button states
        this.updateOperatorButtons(nextOperator);
    }
    
    performAction(action) {
        switch (action) {
            case 'clear':
                this.clear();
                break;
            case 'equals':
                this.equals();
                break;
            case 'decimal':
                this.inputDecimal();
                break;
            case 'percentage':
                this.percentage();
                break;
            case 'toggle-sign':
                this.toggleSign();
                break;
            case 'backspace':
                this.backspace();
                break;
        }
    }
    
    calculate(firstOperand, secondOperand, operator) {
        switch (operator) {
            case '+':
                return firstOperand + secondOperand;
            case '−':
                return firstOperand - secondOperand;
            case '×':
                return firstOperand * secondOperand;
            case '÷':
                return secondOperand !== 0 ? firstOperand / secondOperand : 0;
            default:
                return secondOperand;
        }
    }
    
    equals() {
        const inputValue = parseFloat(this.currentInput);
        
        if (this.previousInput !== '' && this.operator) {
            const newValue = this.calculate(this.previousInput, inputValue, this.operator);
            
            // Add to history
            this.addToHistory(
                `${this.formatNumber(this.previousInput)} ${this.operator} ${this.formatNumber(inputValue)}`,
                newValue
            );
            
            this.currentInput = String(newValue);
            this.previousInput = '';
            this.operator = null;
            this.waitingForOperand = true;
            
            // Clear operator button states
            this.updateOperatorButtons();
        }
    }
    
    clear() {
        this.currentInput = '0';
        this.previousInput = '';
        this.operator = null;
        this.waitingForOperand = false;
        this.updateOperatorButtons();
    }
    
    inputDecimal() {
        if (this.waitingForOperand) {
            this.currentInput = '0.';
            this.waitingForOperand = false;
        } else if (this.currentInput.indexOf('.') === -1) {
            this.currentInput += '.';
        }
    }
    
    percentage() {
        const value = parseFloat(this.currentInput);
        this.currentInput = String(value / 100);
    }
    
    toggleSign() {
        if (this.currentInput !== '0') {
            this.currentInput = this.currentInput.startsWith('-') 
                ? this.currentInput.slice(1) 
                : '-' + this.currentInput;
        }
    }
    
    backspace() {
        if (this.currentInput.length > 1) {
            this.currentInput = this.currentInput.slice(0, -1);
        } else {
            this.currentInput = '0';
        }
    }
    
    updateDisplay() {
        // Format the primary display
        const formattedInput = this.formatNumber(this.currentInput);
        this.displayPrimary.textContent = formattedInput;
        
        // Update secondary display
        if (this.operator && this.previousInput !== '') {
            this.displaySecondary.textContent = 
                `${this.formatNumber(this.previousInput)} ${this.operator}`;
        } else {
            this.displaySecondary.textContent = '';
        }
        
        // Handle overflow
        this.handleDisplayOverflow();
    }
    
    formatNumber(num) {
        const number = parseFloat(num);
        
        if (isNaN(number)) return '0';
        
        // Handle very large or very small numbers
        if (Math.abs(number) > 999999999 || (Math.abs(number) < 0.000001 && number !== 0)) {
            return number.toExponential(6);
        }
        
        // Format with commas for thousands
        return new Intl.NumberFormat('en-US', {
            maximumFractionDigits: 8,
            useGrouping: true
        }).format(number);
    }
    
    handleDisplayOverflow() {
        const maxLength = 12;
        const currentLength = this.displayPrimary.textContent.replace(/,/g, '').length;
        
        if (currentLength > maxLength) {
            this.displayPrimary.style.fontSize = '24px';
        } else if (currentLength > 8) {
            this.displayPrimary.style.fontSize = '30px';
        } else {
            this.displayPrimary.style.fontSize = '36px';
        }
    }
    
    updateOperatorButtons(activeOperator = null) {
        document.querySelectorAll('.btn-operator').forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.operator === activeOperator) {
                btn.classList.add('active');
            }
        });
    }
    
    addRippleEffect(button) {
        const ripple = document.createElement('span');
        const rect = button.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height);
        
        ripple.style.width = ripple.style.height = size + 'px';
        ripple.style.left = (rect.width / 2 - size / 2) + 'px';
        ripple.style.top = (rect.height / 2 - size / 2) + 'px';
        ripple.classList.add('ripple');
        
        button.appendChild(ripple);
        
        setTimeout(() => {
            ripple.remove();
        }, 300);
    }
    
    // Theme Management
    toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('calculatorTheme', newTheme);
        
        // Update theme icon
        const icon = this.themeToggle.querySelector('.theme-icon');
        icon.textContent = newTheme === 'dark' ? '☀️' : '🌙';
    }
    
    loadTheme() {
        const savedTheme = localStorage.getItem('calculatorTheme') || 'light';
        document.documentElement.setAttribute('data-theme', savedTheme);
        
        const icon = this.themeToggle.querySelector('.theme-icon');
        icon.textContent = savedTheme === 'dark' ? '☀️' : '🌙';
    }
    
    // History Management
    addToHistory(calculation, result) {
        const historyItem = {
            id: Date.now(),
            calculation,
            result: this.formatNumber(result),
            timestamp: new Date().toLocaleTimeString()
        };
        
        this.history.unshift(historyItem);
        
        // Keep only last 50 calculations
        if (this.history.length > 50) {
            this.history = this.history.slice(0, 50);
        }
        
        localStorage.setItem('calculatorHistory', JSON.stringify(this.history));
        this.renderHistory();
    }
    
    renderHistory() {
        if (this.history.length === 0) {
            this.historyList.innerHTML = '<div class="history-empty">No calculations yet</div>';
            return;
        }
        
        this.historyList.innerHTML = this.history.map(item => `
            <div class="history-item" data-result="${item.result.replace(/,/g, '')}">
                <div class="history-calculation">${item.calculation}</div>
                <div class="history-result">${item.result}</div>
            </div>
        `).join('');
        
        // Add click listeners to history items
        this.historyList.querySelectorAll('.history-item').forEach(item => {
            item.addEventListener('click', () => {
                this.currentInput = item.dataset.result;
                this.updateDisplay();
                this.toggleHistory();
            });
        });
    }
    
    clearHistory() {
        this.history = [];
        localStorage.removeItem('calculatorHistory');
        this.renderHistory();
    }
    
    toggleHistory() {
        this.historyPanel.classList.toggle('show');
    }
   // Continuing from where it was cut off...

    copyToClipboard(text) {
        if (navigator.clipboard) {
            navigator.clipboard.writeText(text);
        } else {
            // Fallback for older browsers
            const textArea = document.createElement('textarea');
            textArea.value = text;
            document.body.appendChild(textArea);
            textArea.select();
            document.execCommand('copy');
            document.body.removeChild(textArea);
        }
    }
    
    showToast(message) {
        // Create toast notification
        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.textContent = message;
        toast.style.cssText = `
            position: fixed;
            top: 20px;
            left: 50%;
            transform: translateX(-50%);
            background: var(--btn-operator);
            color: white;
            padding: 12px 24px;
            border-radius: 25px;
            font-size: 14px;
            font-weight: 500;
            z-index: 1000;
            opacity: 0;
            transition: opacity 0.3s ease;
        `;
        
        document.body.appendChild(toast);
        
        // Animate in
        setTimeout(() => {
            toast.style.opacity = '1';
        }, 100);
        
        // Remove after 2 seconds
        setTimeout(() => {
            toast.style.opacity = '0';
            setTimeout(() => {
                document.body.removeChild(toast);
            }, 300);
        }, 2000);
    }
    
    // Error handling
    handleError(message) {
        this.currentInput = 'Error';
        this.displayPrimary.classList.add('shake');
        
        setTimeout(() => {
            this.displayPrimary.classList.remove('shake');
            this.clear();
            this.updateDisplay();
        }, 1000);
        
        console.error('Calculator Error:', message);
    }
    
    // Advanced calculations
    calculateAdvanced(operation, value) {
        try {
            switch (operation) {
                case 'sqrt':
                    return Math.sqrt(value);
                case 'square':
                    return value * value;
                case 'reciprocal':
                    return value !== 0 ? 1 / value : 0;
                default:
                    return value;
            }
        } catch (error) {
            this.handleError('Calculation error');
            return 0;
        }
    }
}

// Enhanced Calculator with Scientific Functions
class ScientificCalculator extends Calculator {
    constructor() {
        super();
        this.isScientificMode = false;
        this.memory = 0;
        this.setupScientificFeatures();
    }
    
    setupScientificFeatures() {
        // Add landscape orientation listener
        window.addEventListener('orientationchange', () => {
            setTimeout(() => {
                this.handleOrientationChange();
            }, 100);
        });
        
        // Add swipe gestures
        this.setupSwipeGestures();
    }
    
    handleOrientationChange() {
        const isLandscape = window.innerHeight < window.innerWidth;
        
        if (isLandscape && window.innerWidth > 600) {
            this.enableScientificMode();
        } else {
            this.disableScientificMode();
        }
    }
    
    enableScientificMode() {
        if (this.isScientificMode) return;
        
        this.isScientificMode = true;
        const calculator = document.getElementById('calculator');
        calculator.classList.add('scientific-mode');
        
        // Add scientific buttons
        this.addScientificButtons();
    }
    
    disableScientificMode() {
        if (!this.isScientificMode) return;
        
        this.isScientificMode = false;
        const calculator = document.getElementById('calculator');
        calculator.classList.remove('scientific-mode');
        
        // Remove scientific buttons
        this.removeScientificButtons();
    }
    
    addScientificButtons() {
        const buttonGrid = document.querySelector('.button-grid');
        const scientificButtons = `
            <div class="scientific-panel">
                <button class="btn btn-function" data-action="sin">sin</button>
                <button class="btn btn-function" data-action="cos">cos</button>
                <button class="btn btn-function" data-action="tan">tan</button>
                <button class="btn btn-function" data-action="log">log</button>
                <button class="btn btn-function" data-action="ln">ln</button>
                <button class="btn btn-function" data-action="pi">π</button>
                <button class="btn btn-function" data-action="e">e</button>
                <button class="btn btn-function" data-action="power">x^y</button>
                <button class="btn btn-function" data-action="sqrt">√</button>
                <button class="btn btn-function" data-action="factorial">x!</button>
            </div>
        `;
        
        buttonGrid.insertAdjacentHTML('beforebegin', scientificButtons);
    }
    
    removeScientificButtons() {
        const scientificPanel = document.querySelector('.scientific-panel');
        if (scientificPanel) {
            scientificPanel.remove();
        }
    }
    
    performAction(action) {
        const value = parseFloat(this.currentInput);
        
        switch (action) {
            case 'sin':
                this.currentInput = String(Math.sin(this.toRadians(value)));
                break;
            case 'cos':
                this.currentInput = String(Math.cos(this.toRadians(value)));
                break;
            case 'tan':
                this.currentInput = String(Math.tan(this.toRadians(value)));
                break;
            case 'log':
                this.currentInput = String(Math.log10(value));
                break;
            case 'ln':
                this.currentInput = String(Math.log(value));
                break;
            case 'pi':
                this.currentInput = String(Math.PI);
                break;
            case 'e':
                this.currentInput = String(Math.E);
                break;
            case 'sqrt':
                this.currentInput = String(Math.sqrt(value));
                break;
            case 'factorial':
                this.currentInput = String(this.factorial(value));
                break;
            default:
                super.performAction(action);
        }
    }
    
    toRadians(degrees) {
        return degrees * (Math.PI / 180);
    }
    
    factorial(n) {
        if (n < 0 || n !== Math.floor(n)) return NaN;
        if (n === 0 || n === 1) return 1;
        
        let result = 1;
        for (let i = 2; i <= n; i++) {
            result *= i;
        }
        return result;
    }
    
    setupSwipeGestures() {
        let startX, startY;
        
        this.displayPrimary.addEventListener('touchstart', (e) => {
            startX = e.touches[0].clientX;
            startY = e.touches[0].clientY;
        });
        
        this.displayPrimary.addEventListener('touchend', (e) => {
            if (!startX || !startY) return;
            
            const endX = e.changedTouches[0].clientX;
            const endY = e.changedTouches[0].clientY;
            
            const diffX = startX - endX;
            const diffY = startY - endY;
            
            // Horizontal swipe (left = delete)
            if (Math.abs(diffX) > Math.abs(diffY) && Math.abs(diffX) > 50) {
                if (diffX > 0) {
                    // Swipe left - delete last digit
                    this.backspace();
                    this.updateDisplay();
                }
            }
            
            // Vertical swipe (up = history)
            if (Math.abs(diffY) > Math.abs(diffX) && Math.abs(diffY) > 50) {
                if (diffY > 0) {
                    // Swipe up - show history
                    this.toggleHistory();
                }
            }
            
            startX = startY = null;
        });
    }
}

// Additional CSS for Scientific Mode
const scientificCSS = `
.calculator.scientific-mode {
    max-width: 600px;
}

.scientific-panel {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 8px;
    margin-bottom: 16px;
    padding: 16px;
    background: var(--bg-secondary);
    border-radius: var(--btn-radius);
}

.scientific-panel .btn {
    height: 48px;
    font-size: 14px;
}

@media (orientation: landscape) and (max-height: 500px) {
    .scientific-panel {
        padding: 8px;
        margin-bottom: 8px;
    }
    
    .scientific-panel .btn {
        height: 40px;
        font-size: 12px;
    }
}
`;

// Inject scientific CSS
const styleSheet = document.createElement('style');
styleSheet.textContent = scientificCSS;
document.head.appendChild(styleSheet);

// Voice Recognition Feature
class VoiceCalculator extends ScientificCalculator {
    constructor() {
        super();
        this.recognition = null;
        this.setupVoiceRecognition();
    }
    
    setupVoiceRecognition() {
        if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            this.recognition = new SpeechRecognition();
            
            this.recognition.continuous = false;
            this.recognition.interimResults = false;
            this.recognition.lang = 'en-US';
            
            this.recognition.onresult = (event) => {
                const command = event.results[0][0].transcript.toLowerCase();
                this.processVoiceCommand(command);
            };
            
            this.recognition.onerror = (event) => {
                console.error('Speech recognition error:', event.error);
            };
            
            this.addVoiceButton();
        }
    }
    
    addVoiceButton() {
        const voiceButton = document.createElement('button');
        voiceButton.className = 'voice-button';
        voiceButton.innerHTML = '🎤';
        voiceButton.style.cssText = `
            position: absolute;
            top: -50px;
            left: 0;
            background: var(--btn-function);
            border: none;
            border-radius: 50%;
            width: 40px;
            height: 40px;
            font-size: 18px;
            cursor: pointer;
            transition: var(--transition);
            box-shadow: var(--shadow-light);
        `;
        
        voiceButton.addEventListener('click', () => {
            this.startVoiceRecognition();
        });
        
        document.querySelector('.calculator-container').appendChild(voiceButton);
    }
    
    startVoiceRecognition() {
        if (this.recognition) {
            this.recognition.start();
            this.showToast('Listening...');
        }
    }
    
    processVoiceCommand(command) {
        // Parse voice commands like "what is 15 plus 25"
        const numbers = command.match(/\d+(\.\d+)?/g);
        const operations = command.match(/(plus|minus|times|divided by|multiply|add|subtract)/g);
        
        if (numbers && operations) {
            this.clear();
            this.currentInput = numbers[0];
            
            const operatorMap = {
                'plus': '+',
                'add': '+',
                'minus': '−',
                'subtract': '−',
                'times': '×',
                'multiply': '×',
                'divided by': '÷'
            };
            
            const operator = operatorMap[operations[0]];
            if (operator) {
                this.inputOperator(operator);
                this.currentInput = numbers[1];
                this.equals();
            }
        }
        
        this.updateDisplay();
    }
}

// Initialize the calculator
document.addEventListener('DOMContentLoaded', () => {
    const calculator = new VoiceCalculator();
    
    // Add keyboard shortcut info
    const helpButton = document.createElement('button');
    helpButton.textContent = '?';
    helpButton.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        background: var(--btn-function);
        border: none;
        border-radius: 50%;
        width: 40px;
        height: 40px;
        font-size: 18px;
        cursor: pointer;
        transition: var(--transition);
        box-shadow: var(--shadow-light);
        z-index: 1000;
    `;
    
    helpButton.addEventListener('click', () => {
        const helpText = `
Keyboard Shortcuts:
• Numbers: 0-9
• Operations: +, -, *, /
• Equals: Enter or =
• Clear: Escape or C
• Decimal: .
• Percentage: %
• Backspace: Delete last digit

Touch Gestures:
• Swipe left on display: Delete
• Swipe up on display: History
• Long press display: Copy result
• Click display: Toggle history

Voice Commands:
• "What is 15 plus 25?"
• "Calculate 100 divided by 4"
        `;
        
        alert(helpText);
    });
    
    document.body.appendChild(helpButton);
    
    // Service Worker for offline functionality
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('/sw.js').catch(console.error);
    }
});

// Export for testing
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { Calculator, ScientificCalculator, VoiceCalculator };
}

