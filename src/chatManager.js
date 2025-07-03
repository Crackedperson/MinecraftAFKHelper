const logger = require('./logger');

class ChatManager {
    constructor(bot, config) {
        this.bot = bot;
        this.config = config;
        this.messageInterval = null;
        this.isActive = false;
        this.messageIndex = 0;
        this.lastMessageTime = 0;
        this.messageQueue = [];
    }

    start() {
        if (this.isActive) {
            logger.warn('Chat manager is already active');
            return;
        }

        this.isActive = true;
        logger.info('Starting chat manager...');

        // Setup chat event listener for responses
        if (this.config.responseEnabled) {
            this.bot.on('chat', (username, message) => {
                this.handleIncomingMessage(username, message);
            });
        }

        // Setup custom message interval
        if (this.config.customMessages && this.config.customMessages.length > 0) {
            this.startCustomMessageInterval();
        }

        logger.info('Chat manager started successfully');
    }

    stop() {
        if (!this.isActive) {
            return;
        }

        this.isActive = false;
        logger.info('Stopping chat manager...');

        // Clear message interval
        if (this.messageInterval) {
            clearInterval(this.messageInterval);
            this.messageInterval = null;
        }

        // Clear message queue
        this.messageQueue = [];

        logger.info('Chat manager stopped');
    }

    startCustomMessageInterval() {
        // Send a custom message every 5-10 minutes
        const interval = 300000 + Math.random() * 300000; // 5-10 minutes
        
        this.messageInterval = setInterval(() => {
            this.sendCustomMessage();
        }, interval);
    }

    sendCustomMessage() {
        if (!this.bot || !this.config.customMessages || this.config.customMessages.length === 0) {
            return;
        }

        try {
            // Get next message in rotation
            const message = this.config.customMessages[this.messageIndex];
            this.messageIndex = (this.messageIndex + 1) % this.config.customMessages.length;

            // Anti-spam check
            const now = Date.now();
            if (now - this.lastMessageTime < 5000) { // 5 second cooldown
                return;
            }

            this.bot.chat(message);
            this.lastMessageTime = now;
            
            logger.info(`Sent custom message: ${message}`);
        } catch (error) {
            logger.error('Error sending custom message:', error.message);
        }
    }

    handleIncomingMessage(username, message) {
        if (!this.isActive || !this.config.responseEnabled || username === this.bot.username) {
            return;
        }

        try {
            // Check if message contains response keywords
            const keywords = this.config.responseKeywords || [];
            const messageLower = message.toLowerCase();
            
            const containsKeyword = keywords.some(keyword => 
                messageLower.includes(keyword.toLowerCase())
            );

            if (containsKeyword) {
                // Anti-spam check
                const now = Date.now();
                if (now - this.lastMessageTime < 10000) { // 10 second cooldown for responses
                    return;
                }

                // Send response after a short delay
                setTimeout(() => {
                    if (this.config.responseMessage) {
                        this.bot.chat(this.config.responseMessage);
                        this.lastMessageTime = Date.now();
                        logger.info(`Responded to ${username}: ${this.config.responseMessage}`);
                    }
                }, 1000 + Math.random() * 2000); // 1-3 second delay
            }
        } catch (error) {
            logger.error('Error handling incoming message:', error.message);
        }
    }

    // Send a message immediately
    sendMessage(message) {
        if (!this.bot || !message) {
            return false;
        }

        try {
            // Anti-spam check
            const now = Date.now();
            if (now - this.lastMessageTime < 2000) { // 2 second cooldown
                logger.warn('Message sending too fast, queuing message');
                this.messageQueue.push(message);
                return false;
            }

            this.bot.chat(message);
            this.lastMessageTime = now;
            logger.info(`Sent message: ${message}`);
            
            // Process any queued messages
            this.processMessageQueue();
            
            return true;
        } catch (error) {
            logger.error('Error sending message:', error.message);
            return false;
        }
    }

    processMessageQueue() {
        if (this.messageQueue.length === 0) {
            return;
        }

        // Process one message from queue after delay
        setTimeout(() => {
            if (this.messageQueue.length > 0) {
                const message = this.messageQueue.shift();
                this.sendMessage(message);
            }
        }, 3000); // 3 second delay between queued messages
    }

    // Add custom message to rotation
    addCustomMessage(message) {
        if (!message || !this.config.customMessages) {
            return false;
        }

        this.config.customMessages.push(message);
        logger.info(`Added custom message: ${message}`);
        return true;
    }

    // Remove custom message from rotation
    removeCustomMessage(index) {
        if (!this.config.customMessages || index < 0 || index >= this.config.customMessages.length) {
            return false;
        }

        const removedMessage = this.config.customMessages.splice(index, 1)[0];
        logger.info(`Removed custom message: ${removedMessage}`);
        
        // Adjust message index if necessary
        if (this.messageIndex >= this.config.customMessages.length) {
            this.messageIndex = 0;
        }
        
        return true;
    }

    // Get current custom messages
    getCustomMessages() {
        return this.config.customMessages || [];
    }
}

module.exports = ChatManager;
