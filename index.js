const Bot = require('./src/bot');
const config = require('./config.json');
const logger = require('./src/logger');

// Main entry point for the Minecraft AFK Bot
async function main() {
    logger.info('Starting Minecraft AFK Bot...');
    
    try {
        // Validate configuration
        if (!config.server.host || !config.server.username) {
            throw new Error('Missing required configuration: server host and username');
        }
        
        // Create and start the bot
        const bot = new Bot(config);
        await bot.start();
        
        // Handle graceful shutdown
        process.on('SIGINT', async () => {
            logger.info('Received SIGINT, shutting down gracefully...');
            await bot.stop();
            process.exit(0);
        });
        
        process.on('SIGTERM', async () => {
            logger.info('Received SIGTERM, shutting down gracefully...');
            await bot.stop();
            process.exit(0);
        });
        
    } catch (error) {
        logger.error('Failed to start bot:', error.message);
        process.exit(1);
    }
}

// Start the application
main().catch(error => {
    logger.error('Unhandled error:', error);
    process.exit(1);
});
