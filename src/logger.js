class Logger {
    constructor() {
        this.logLevel = 'info';
        this.levels = {
            error: 0,
            warn: 1,
            info: 2,
            debug: 3
        };
    }

    setLevel(level) {
        if (this.levels.hasOwnProperty(level)) {
            this.logLevel = level;
        }
    }

    shouldLog(level) {
        return this.levels[level] <= this.levels[this.logLevel];
    }

    formatMessage(level, message, ...args) {
        const timestamp = new Date().toISOString();
        const levelUpper = level.toUpperCase().padEnd(5);
        const formattedMessage = typeof message === 'string' ? message : JSON.stringify(message);
        
        let fullMessage = `[${timestamp}] [${levelUpper}] ${formattedMessage}`;
        
        if (args.length > 0) {
            const argsStr = args.map(arg => 
                typeof arg === 'string' ? arg : JSON.stringify(arg)
            ).join(' ');
            fullMessage += ` ${argsStr}`;
        }
        
        return fullMessage;
    }

    error(message, ...args) {
        if (this.shouldLog('error')) {
            console.error(this.formatMessage('error', message, ...args));
        }
    }

    warn(message, ...args) {
        if (this.shouldLog('warn')) {
            console.warn(this.formatMessage('warn', message, ...args));
        }
    }

    info(message, ...args) {
        if (this.shouldLog('info')) {
            console.log(this.formatMessage('info', message, ...args));
        }
    }

    debug(message, ...args) {
        if (this.shouldLog('debug')) {
            console.log(this.formatMessage('debug', message, ...args));
        }
    }

    // Special method for chat messages
    chat(username, message) {
        if (this.shouldLog('info')) {
            const timestamp = new Date().toISOString();
            console.log(`[${timestamp}] [CHAT ] ${username}: ${message}`);
        }
    }

    // Special method for bot status
    status(message) {
        if (this.shouldLog('info')) {
            const timestamp = new Date().toISOString();
            console.log(`[${timestamp}] [STATUS] ${message}`);
        }
    }
}

// Export a singleton instance
module.exports = new Logger();
