const mineflayer = require('mineflayer');
const AntiAfk = require('./antiAfk');
const ChatManager = require('./chatManager');
const logger = require('./logger');

class MinecraftAFKBot {
    constructor(config) {
        this.config = config;
        this.bot = null;
        this.antiAfk = null;
        this.chatManager = null;
        this.reconnectAttempts = 0;
        this.isRunning = false;
    }

    async start() {
        logger.info('Initializing Minecraft AFK Bot...');
        await this.connect();
    }

    async connect() {
        try {
            // Create bot instance
            this.bot = mineflayer.createBot({
                host: this.config.server.host,
                port: this.config.server.port,
                username: this.config.server.username,
                password: this.config.server.password || undefined,
                version: this.config.server.version,
                auth: this.config.server.auth
            });

            // Setup event handlers
            this.setupEventHandlers();

            // Initialize modules
            this.antiAfk = new AntiAfk(this.bot, this.config.antiAfk);
            this.chatManager = new ChatManager(this.bot, this.config.chatMessages);

            logger.info(`Connecting to ${this.config.server.host}:${this.config.server.port} as ${this.config.server.username}`);

        } catch (error) {
            logger.error('Failed to create bot:', error.message);
            await this.handleReconnection();
        }
    }

    setupEventHandlers() {
        // Bot login event
        this.bot.on('login', () => {
            logger.info(`Bot logged in as ${this.bot.username}`);
            this.isRunning = true;
            this.reconnectAttempts = 0;
        });

        // Bot spawn event
        this.bot.on('spawn', () => {
            logger.info('Bot spawned in the world');
            logger.info(`Position: ${this.bot.entity.position.x.toFixed(2)}, ${this.bot.entity.position.y.toFixed(2)}, ${this.bot.entity.position.z.toFixed(2)}`);
            
            // Start anti-AFK features
            if (this.config.antiAfk.enabled) {
                this.antiAfk.start();
            }
            
            // Start chat manager
            if (this.config.chatMessages.enabled) {
                this.chatManager.start();
            }
        });

        // Chat message event
        this.bot.on('chat', (username, message) => {
            if (this.config.logging.showChat && username !== this.bot.username) {
                logger.info(`[CHAT] ${username}: ${message}`);
            }
        });

        // Health monitoring
        this.bot.on('health', () => {
            if (this.bot.health < 20) {
                logger.warn(`Health low: ${this.bot.health}/20`);
            }
        });

        // Error handling
        this.bot.on('error', (error) => {
            logger.error('Bot error:', error.message);
        });

        // Disconnect handling
        this.bot.on('end', (reason) => {
            logger.warn('Bot disconnected:', reason);
            this.isRunning = false;
            
            // Stop modules
            if (this.antiAfk) {
                this.antiAfk.stop();
            }
            if (this.chatManager) {
                this.chatManager.stop();
            }
            
            // Attempt reconnection
            if (this.config.reconnection.enabled) {
                this.handleReconnection();
            }
        });

        // Kick handling
        this.bot.on('kicked', (reason) => {
            logger.warn('Bot was kicked:', reason);
            this.isRunning = false;
            
            if (this.config.reconnection.enabled) {
                this.handleReconnection();
            }
        });
    }

    async handleReconnection() {
        if (this.reconnectAttempts >= this.config.reconnection.maxAttempts) {
            logger.error('Max reconnection attempts reached. Stopping bot.');
            return;
        }

        this.reconnectAttempts++;
        const delay = this.config.reconnection.delay * Math.pow(this.config.reconnection.backoffMultiplier, this.reconnectAttempts - 1);
        
        logger.info(`Reconnection attempt ${this.reconnectAttempts}/${this.config.reconnection.maxAttempts} in ${delay / 1000} seconds...`);
        
        setTimeout(() => {
            this.connect();
        }, delay);
    }

    async stop() {
        logger.info('Stopping Minecraft AFK Bot...');
        this.isRunning = false;
        
        // Stop modules
        if (this.antiAfk) {
            this.antiAfk.stop();
        }
        if (this.chatManager) {
            this.chatManager.stop();
        }
        
        // Disconnect bot
        if (this.bot) {
            this.bot.quit('AFK Bot shutting down');
        }
        
        logger.info('Bot stopped successfully');
    }

    getStatus() {
        return {
            isRunning: this.isRunning,
            connected: this.bot && this.bot.player,
            health: this.bot ? this.bot.health : 0,
            food: this.bot ? this.bot.food : 0,
            position: this.bot && this.bot.entity ? this.bot.entity.position : null,
            reconnectAttempts: this.reconnectAttempts
        };
    }
}

module.exports = MinecraftAFKBot;
