# Minecraft AFK Bot

## Overview

This is a Node.js application that creates a Minecraft AFK (Away From Keyboard) bot using the Mineflayer library. The bot connects to a Minecraft server and performs automated actions to prevent being kicked for inactivity, while also providing chat functionality and monitoring capabilities.

## System Architecture

### Core Architecture
- **Runtime**: Node.js application with modular class-based architecture
- **Main Framework**: Mineflayer (Minecraft bot framework)
- **Configuration**: JSON-based configuration system
- **Logging**: Custom logger with configurable levels
- **Process Management**: Graceful shutdown handling with SIGINT/SIGTERM

### Module Structure
The application follows a modular design with separation of concerns:
- **Bot Core**: Main bot management and connection handling
- **Anti-AFK System**: Automated movement and action system
- **Chat Manager**: Message handling and automated responses
- **Logger**: Centralized logging system

## Key Components

### 1. Bot Manager (`src/bot.js`)
**Purpose**: Core bot lifecycle management and server connection
- Handles Minecraft server connection using Mineflayer
- Manages bot state and reconnection logic
- Coordinates between different modules (AntiAfk, ChatManager)
- Implements exponential backoff for failed connections

### 2. Anti-AFK System (`src/antiAfk.js`)
**Purpose**: Prevents AFK kicks through automated actions
- **Movement System**: Periodic random movement to simulate player activity
- **Action System**: Performs random actions (jump, sneak, look) at intervals
- **Chat Integration**: Sends periodic messages to maintain activity
- **Configurable Intervals**: Separate timers for movement, actions, and chat

### 3. Chat Manager (`src/chatManager.js`)
**Purpose**: Handles incoming and outgoing chat messages
- **Custom Messages**: Sends predefined AFK status messages
- **Response System**: Automatically responds to specific keywords
- **Message Queue**: Manages outgoing message timing and order
- **Chat Monitoring**: Logs and processes incoming chat messages

### 4. Logger (`src/logger.js`)
**Purpose**: Centralized logging system
- **Log Levels**: Configurable logging levels (error, warn, info, debug)
- **Timestamp Formatting**: ISO timestamp format for all log entries
- **Structured Output**: Consistent log message formatting
- **Conditional Logging**: Only logs messages at or above configured level

## Data Flow

### 1. Bot Initialization
```
index.js → Bot.start() → Bot.connect() → Mineflayer.createBot()
```

### 2. Module Activation
```
Bot login event → AntiAfk.start() + ChatManager.start()
```

### 3. Anti-AFK Operations
```
Timer intervals → performMovement() / performRandomAction() / sendAntiAfkMessage()
```

### 4. Chat Processing
```
Incoming chat → ChatManager.handleIncomingMessage() → Response logic
```

## External Dependencies

### Primary Dependencies
- **mineflayer**: Core Minecraft bot framework for server communication
- **@azure/msal-node**: Microsoft Authentication Library (pulled by mineflayer)
- **@types/node**: TypeScript definitions for Node.js

### Configuration Dependencies
- **config.json**: Main configuration file containing:
  - Server connection details (host, port, username, auth)
  - Anti-AFK settings (intervals, actions, movement patterns)
  - Chat message configuration (custom messages, response keywords)
  - Reconnection parameters (max attempts, delays, backoff)
  - Logging preferences

## Deployment Strategy

### Environment Setup
- **Platform**: Node.js runtime environment
- **Entry Point**: `index.js` serves as the main application entry
- **Configuration**: External JSON configuration for easy customization
- **Process Management**: Built-in graceful shutdown handling

### Operational Features
- **Auto-Reconnection**: Automatic reconnection with exponential backoff
- **Error Handling**: Comprehensive error catching and logging
- **Signal Handling**: Graceful shutdown on SIGINT/SIGTERM
- **Configurable Logging**: Adjustable log levels for different environments

### Security Considerations
- **Authentication**: Supports both online and offline authentication modes
- **Password Handling**: Optional password field for premium accounts
- **Connection Security**: Uses standard Minecraft protocol security

## Changelog
- July 03, 2025. Initial setup

## User Preferences

Preferred communication style: Simple, everyday language.