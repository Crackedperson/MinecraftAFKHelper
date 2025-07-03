const Bot = require('./src/bot');
const { WebServer } = require('./server/webServer.js');
const logger = require('./src/logger');

// Enhanced bot manager that integrates with web interface
class EnhancedBotManager {
    constructor() {
        this.bots = new Map(); // configId -> bot instance
        this.webServer = new WebServer(5000);
        this.sessions = new Map(); // configId -> session data
    }

    async start() {
        logger.info('Starting Enhanced Minecraft AFK Bot with Web Interface...');
        
        // Start web server
        await this.webServer.start();
        logger.info('Web interface available at http://localhost:5000');

        // Setup bot control handlers
        this.setupBotControls();

        // Handle graceful shutdown
        process.on('SIGINT', async () => {
            logger.info('Received SIGINT, shutting down gracefully...');
            await this.stopAllBots();
            this.webServer.stop();
            process.exit(0);
        });

        process.on('SIGTERM', async () => {
            logger.info('Received SIGTERM, shutting down gracefully...');
            await this.stopAllBots();
            this.webServer.stop();
            process.exit(0);
        });
    }

    setupBotControls() {
        const io = this.webServer.getIO();

        io.on('connection', (socket) => {
            logger.info(`Client connected to web interface: ${socket.id}`);

            socket.on('start-bot', async (configId) => {
                try {
                    await this.startBot(configId);
                } catch (error) {
                    logger.error(`Failed to start bot ${configId}:`, error.message);
                    socket.emit('bot-status', { configId, status: 'error', error: error.message });
                }
            });

            socket.on('stop-bot', (configId) => {
                this.stopBot(configId);
            });

            socket.on('send-message', (data) => {
                this.sendMessage(data.configId, data.message);
            });

            socket.on('disconnect', () => {
                logger.info(`Client disconnected: ${socket.id}`);
            });
        });
    }

    async startBot(configId) {
        if (this.bots.has(configId)) {
            logger.warn(`Bot ${configId} is already running`);
            return;
        }

        // Get configuration from database
        const { storage } = require('./server/storage.js');
        const config = await storage.getBotConfig(configId);
        
        if (!config) {
            throw new Error(`Configuration ${configId} not found`);
        }

        // Convert database config to bot config format
        const botConfig = {
            server: {
                host: config.serverHost,
                port: config.serverPort,
                username: config.username,
                password: config.password,
                version: config.version,
                auth: config.auth
            },
            antiAfk: {
                enabled: config.antiAfkEnabled,
                movementInterval: config.movementInterval,
                actionInterval: config.actionInterval,
                chatInterval: config.chatInterval,
                randomMovement: config.randomMovement,
                randomActions: ["jump", "sneak", "look", "swing"]
            },
            chatMessages: {
                enabled: true,
                customMessages: config.customMessages || [],
                responseEnabled: config.responseEnabled,
                responseKeywords: config.responseKeywords || [],
                responseMessage: config.responseMessage
            },
            reconnection: {
                enabled: true,
                maxAttempts: 5,
                delay: 10000,
                backoffMultiplier: 1.5
            },
            logging: {
                level: config.logLevel || 'info',
                showChat: config.showChat,
                showMovement: config.showMovement
            }
        };

        // Create bot instance
        const bot = new Bot(botConfig);
        
        // Create session record
        const session = await storage.createBotSession({
            configId: configId,
            status: 'starting'
        });

        // Setup bot event handlers for web interface
        this.setupBotEventHandlers(bot, configId, session.id);

        // Store bot instance
        this.bots.set(configId, bot);
        this.sessions.set(configId, session);

        // Start the bot
        await bot.start();

        // Broadcast status
        this.webServer.broadcastBotStatus(configId, 'starting');
        logger.info(`Started bot ${configId} (${config.name})`);
    }

    setupBotEventHandlers(bot, configId, sessionId) {
        const { storage } = require('./server/storage.js');

        // Handle bot login
        bot.bot?.on('login', async () => {
            await storage.updateBotSession(sessionId, { status: 'running' });
            this.webServer.broadcastBotStatus(configId, 'running');
        });

        // Handle bot disconnect
        bot.bot?.on('end', async (reason) => {
            await storage.updateBotSession(sessionId, { 
                status: 'disconnected',
                lastError: reason 
            });
            this.webServer.broadcastBotStatus(configId, 'disconnected', { reason });
        });

        // Handle bot errors
        bot.bot?.on('error', async (error) => {
            await storage.updateBotSession(sessionId, { 
                status: 'error',
                lastError: error.message 
            });
            this.webServer.broadcastBotStatus(configId, 'error', { error: error.message });
        });

        // Handle chat messages
        bot.bot?.on('chat', async (username, message) => {
            if (username !== bot.bot.username) {
                // Save to database
                await storage.addChatLog({
                    sessionId: sessionId,
                    username: username,
                    message: message,
                    messageType: 'chat'
                });

                // Broadcast to web interface
                this.webServer.broadcastChatMessage(sessionId, username, message, 'chat');
            }
        });

        // Handle bot spawn
        bot.bot?.on('spawn', async () => {
            await storage.updateBotSession(sessionId, { status: 'active' });
            this.webServer.broadcastBotStatus(configId, 'active');
        });
    }

    stopBot(configId) {
        const bot = this.bots.get(configId);
        if (bot) {
            bot.stop();
            this.bots.delete(configId);
            this.sessions.delete(configId);
            this.webServer.broadcastBotStatus(configId, 'stopped');
            logger.info(`Stopped bot ${configId}`);
        }
    }

    sendMessage(configId, message) {
        const bot = this.bots.get(configId);
        if (bot && bot.bot) {
            bot.bot.chat(message);
            logger.info(`Sent message via bot ${configId}: ${message}`);
        }
    }

    async stopAllBots() {
        logger.info('Stopping all bots...');
        for (const [configId, bot] of this.bots) {
            await bot.stop();
        }
        this.bots.clear();
        this.sessions.clear();
    }
}

// Start the enhanced bot manager
async function main() {
    try {
        const manager = new EnhancedBotManager();
        await manager.start();
    } catch (error) {
        logger.error('Failed to start enhanced bot manager:', error.message);
        process.exit(1);
    }
}

// Start the application
main().catch(error => {
    logger.error('Unhandled error:', error);
    process.exit(1);
});