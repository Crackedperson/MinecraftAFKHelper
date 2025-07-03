const logger = require('./logger');

class AntiAfk {
    constructor(bot, config) {
        this.bot = bot;
        this.config = config;
        this.intervals = [];
        this.isActive = false;
        this.lastPosition = null;
    }

    start() {
        if (this.isActive) {
            logger.warn('Anti-AFK is already active');
            return;
        }

        this.isActive = true;
        logger.info('Starting Anti-AFK system...');

        // Movement interval
        if (this.config.movementInterval > 0) {
            const movementInterval = setInterval(() => {
                this.performMovement();
            }, this.config.movementInterval);
            this.intervals.push(movementInterval);
        }

        // Random actions interval
        if (this.config.actionInterval > 0) {
            const actionInterval = setInterval(() => {
                this.performRandomAction();
            }, this.config.actionInterval);
            this.intervals.push(actionInterval);
        }

        // Chat interval for anti-AFK messages
        if (this.config.chatInterval > 0) {
            const chatInterval = setInterval(() => {
                this.sendAntiAfkMessage();
            }, this.config.chatInterval);
            this.intervals.push(chatInterval);
        }

        logger.info('Anti-AFK system started successfully');
    }

    stop() {
        if (!this.isActive) {
            return;
        }

        this.isActive = false;
        logger.info('Stopping Anti-AFK system...');

        // Clear all intervals
        this.intervals.forEach(interval => clearInterval(interval));
        this.intervals = [];

        logger.info('Anti-AFK system stopped');
    }

    performMovement() {
        if (!this.bot || !this.bot.entity) {
            return;
        }

        try {
            if (this.config.randomMovement) {
                // Random small movements
                const movements = [
                    () => this.bot.setControlState('forward', true),
                    () => this.bot.setControlState('back', true),
                    () => this.bot.setControlState('left', true),
                    () => this.bot.setControlState('right', true)
                ];

                const randomMovement = movements[Math.floor(Math.random() * movements.length)];
                randomMovement();

                // Stop movement after a short time
                setTimeout(() => {
                    this.bot.clearControlStates();
                }, 100 + Math.random() * 400); // 100-500ms

                if (this.config.logging && this.config.logging.showMovement) {
                    logger.info('Performed random movement');
                }
            } else {
                // Simple forward-back movement
                this.bot.setControlState('forward', true);
                setTimeout(() => {
                    this.bot.setControlState('forward', false);
                    this.bot.setControlState('back', true);
                    setTimeout(() => {
                        this.bot.setControlState('back', false);
                    }, 200);
                }, 200);
            }
        } catch (error) {
            logger.error('Error performing movement:', error.message);
        }
    }

    performRandomAction() {
        if (!this.bot || !this.bot.entity) {
            return;
        }

        try {
            const actions = this.config.randomActions || ['jump', 'sneak', 'look'];
            const randomAction = actions[Math.floor(Math.random() * actions.length)];

            switch (randomAction) {
                case 'jump':
                    this.bot.setControlState('jump', true);
                    setTimeout(() => {
                        this.bot.setControlState('jump', false);
                    }, 100);
                    break;

                case 'sneak':
                    this.bot.setControlState('sneak', true);
                    setTimeout(() => {
                        this.bot.setControlState('sneak', false);
                    }, 1000 + Math.random() * 2000);
                    break;

                case 'look':
                    const yaw = this.bot.entity.yaw + (Math.random() - 0.5) * Math.PI;
                    const pitch = (Math.random() - 0.5) * 0.5;
                    this.bot.look(yaw, pitch);
                    break;

                case 'swing':
                    this.bot.swingArm();
                    break;

                default:
                    this.bot.swingArm();
                    break;
            }

            if (this.config.logging && this.config.logging.showMovement) {
                logger.info(`Performed random action: ${randomAction}`);
            }
        } catch (error) {
            logger.error('Error performing random action:', error.message);
        }
    }

    sendAntiAfkMessage() {
        if (!this.bot) {
            return;
        }

        try {
            const messages = [
                '/afk off',
                'Still here!',
                'Anti-AFK active'
            ];

            const randomMessage = messages[Math.floor(Math.random() * messages.length)];
            
            // Send message quietly (in case server has anti-spam)
            setTimeout(() => {
                this.bot.chat(randomMessage);
            }, Math.random() * 1000);

            logger.info('Sent anti-AFK message');
        } catch (error) {
            logger.error('Error sending anti-AFK message:', error.message);
        }
    }

    // Check if bot has moved recently
    checkMovement() {
        if (!this.bot || !this.bot.entity) {
            return false;
        }

        const currentPosition = this.bot.entity.position;
        
        if (this.lastPosition) {
            const distance = this.lastPosition.distanceTo(currentPosition);
            if (distance > 0.1) {
                this.lastPosition = currentPosition.clone();
                return true;
            }
        } else {
            this.lastPosition = currentPosition.clone();
        }

        return false;
    }
}

module.exports = AntiAfk;
