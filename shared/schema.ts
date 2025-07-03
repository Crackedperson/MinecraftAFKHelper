import { pgTable, text, integer, boolean, timestamp, jsonb } from 'drizzle-orm/pg-core';

// Bot configurations table
export const botConfigs = pgTable('bot_configs', {
  id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
  name: text('name').notNull(),
  serverHost: text('server_host').notNull(),
  serverPort: integer('server_port').notNull().default(25565),
  username: text('username').notNull(),
  password: text('password'),
  version: text('version').default('1.20.1'),
  auth: text('auth').default('offline'),
  antiAfkEnabled: boolean('anti_afk_enabled').default(true),
  movementInterval: integer('movement_interval').default(30000),
  actionInterval: integer('action_interval').default(45000),
  chatInterval: integer('chat_interval').default(120000),
  randomMovement: boolean('random_movement').default(true),
  customMessages: jsonb('custom_messages').default([]),
  responseEnabled: boolean('response_enabled').default(true),
  responseKeywords: jsonb('response_keywords').default([]),
  responseMessage: text('response_message'),
  logLevel: text('log_level').default('info'),
  showChat: boolean('show_chat').default(true),
  showMovement: boolean('show_movement').default(false),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow()
});

// Bot sessions table for tracking bot activity
export const botSessions = pgTable('bot_sessions', {
  id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
  configId: integer('config_id').references(() => botConfigs.id),
  status: text('status').notNull(), // 'running', 'stopped', 'disconnected', 'error'
  startedAt: timestamp('started_at').defaultNow(),
  endedAt: timestamp('ended_at'),
  reconnectAttempts: integer('reconnect_attempts').default(0),
  lastError: text('last_error'),
  totalUptime: integer('total_uptime').default(0) // in seconds
});

// Chat logs table
export const chatLogs = pgTable('chat_logs', {
  id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
  sessionId: integer('session_id').references(() => botSessions.id),
  username: text('username').notNull(),
  message: text('message').notNull(),
  timestamp: timestamp('timestamp').defaultNow(),
  messageType: text('message_type').default('chat') // 'chat', 'system', 'bot_response'
});

// Export types
export type BotConfig = typeof botConfigs.$inferSelect;
export type InsertBotConfig = typeof botConfigs.$inferInsert;
export type BotSession = typeof botSessions.$inferSelect;
export type InsertBotSession = typeof botSessions.$inferInsert;
export type ChatLog = typeof chatLogs.$inferSelect;
export type InsertChatLog = typeof chatLogs.$inferInsert;