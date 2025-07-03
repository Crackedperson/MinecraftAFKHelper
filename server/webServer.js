const express = require('express');
const { createServer } = require('http');
const { Server } = require('socket.io');
const path = require('path');
const { storage } = require('./storage.js');

class WebServer {
  constructor(port = 5000) {
    this.port = port;
    this.app = express();
    this.server = createServer(this.app);
    this.io = new Server(this.server, {
      cors: {
        origin: "*",
        methods: ["GET", "POST"]
      }
    });

    this.setupMiddleware();
    this.setupRoutes();
    this.setupSocketIO();
  }

  setupMiddleware() {
    this.app.use(express.json());
    this.app.use(express.static('public'));
  }

  setupRoutes() {
    // Serve the main HTML page
    this.app.get('/', (req, res) => {
      res.sendFile(path.join(process.cwd(), 'public', 'index.html'));
    });

    // API Routes for bot configurations
    this.app.get('/api/configs', async (req, res) => {
      try {
        const configs = await storage.getAllBotConfigs();
        res.json(configs);
      } catch (error) {
        res.status(500).json({ error: 'Failed to fetch configurations' });
      }
    });

    this.app.get('/api/configs/:id', async (req, res) => {
      try {
        const id = parseInt(req.params.id);
        const config = await storage.getBotConfig(id);
        if (!config) {
          return res.status(404).json({ error: 'Configuration not found' });
        }
        res.json(config);
      } catch (error) {
        res.status(500).json({ error: 'Failed to fetch configuration' });
      }
    });

    this.app.post('/api/configs', async (req, res) => {
      try {
        const configData = req.body;
        const newConfig = await storage.createBotConfig(configData);
        res.status(201).json(newConfig);
      } catch (error) {
        res.status(500).json({ error: 'Failed to create configuration' });
      }
    });

    this.app.put('/api/configs/:id', async (req, res) => {
      try {
        const id = parseInt(req.params.id);
        const configData = req.body;
        const updatedConfig = await storage.updateBotConfig(id, configData);
        if (!updatedConfig) {
          return res.status(404).json({ error: 'Configuration not found' });
        }
        res.json(updatedConfig);
      } catch (error) {
        res.status(500).json({ error: 'Failed to update configuration' });
      }
    });

    this.app.delete('/api/configs/:id', async (req, res) => {
      try {
        const id = parseInt(req.params.id);
        const deleted = await storage.deleteBotConfig(id);
        if (!deleted) {
          return res.status(404).json({ error: 'Configuration not found' });
        }
        res.json({ success: true });
      } catch (error) {
        res.status(500).json({ error: 'Failed to delete configuration' });
      }
    });

    // API Routes for chat logs
    this.app.get('/api/chat-logs', async (req, res) => {
      try {
        const limit = parseInt(req.query.limit) || 50;
        const logs = await storage.getRecentChatLogs(limit);
        res.json(logs);
      } catch (error) {
        res.status(500).json({ error: 'Failed to fetch chat logs' });
      }
    });

    this.app.get('/api/sessions', async (req, res) => {
      try {
        const sessions = await storage.getActiveSessions();
        res.json(sessions);
      } catch (error) {
        res.status(500).json({ error: 'Failed to fetch sessions' });
      }
    });
  }

  setupSocketIO() {
    this.io.on('connection', (socket) => {
      console.log('Client connected:', socket.id);

      // Handle bot control events
      socket.on('start-bot', (configId) => {
        socket.emit('bot-status', { configId, status: 'starting' });
      });

      socket.on('stop-bot', (configId) => {
        socket.emit('bot-status', { configId, status: 'stopping' });
      });

      socket.on('send-message', (data) => {
        socket.emit('message-sent', data);
      });

      socket.on('disconnect', () => {
        console.log('Client disconnected:', socket.id);
      });
    });
  }

  broadcastBotStatus(configId, status, data = {}) {
    this.io.emit('bot-status', { configId, status, ...data });
  }

  broadcastChatMessage(sessionId, username, message, messageType = 'chat') {
    this.io.emit('chat-message', { sessionId, username, message, messageType, timestamp: new Date() });
  }

  start() {
    return new Promise((resolve) => {
      this.server.listen(this.port, '0.0.0.0', () => {
        console.log(`Web server running on port ${this.port}`);
        resolve();
      });
    });
  }

  stop() {
    this.server.close();
  }

  getIO() {
    return this.io;
  }
}

module.exports = { WebServer };