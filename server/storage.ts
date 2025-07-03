const { botConfigs, botSessions, chatLogs } = require("../shared/schema");
const { db } = require("./db");
const { eq, desc } = require("drizzle-orm");

export interface IStorage {
  // Bot configuration methods
  getBotConfig(id: number): Promise<BotConfig | undefined>;
  getBotConfigByName(name: string): Promise<BotConfig | undefined>;
  getAllBotConfigs(): Promise<BotConfig[]>;
  createBotConfig(config: InsertBotConfig): Promise<BotConfig>;
  updateBotConfig(id: number, config: Partial<InsertBotConfig>): Promise<BotConfig | undefined>;
  deleteBotConfig(id: number): Promise<boolean>;

  // Bot session methods
  createBotSession(session: InsertBotSession): Promise<BotSession>;
  updateBotSession(id: number, session: Partial<InsertBotSession>): Promise<BotSession | undefined>;
  getBotSession(id: number): Promise<BotSession | undefined>;
  getActiveSessions(): Promise<BotSession[]>;

  // Chat log methods
  addChatLog(chatLog: InsertChatLog): Promise<ChatLog>;
  getChatLogs(sessionId: number, limit?: number): Promise<ChatLog[]>;
  getRecentChatLogs(limit?: number): Promise<ChatLog[]>;
}

export class DatabaseStorage implements IStorage {
  async getBotConfig(id: number): Promise<BotConfig | undefined> {
    const [config] = await db.select().from(botConfigs).where(eq(botConfigs.id, id));
    return config || undefined;
  }

  async getBotConfigByName(name: string): Promise<BotConfig | undefined> {
    const [config] = await db.select().from(botConfigs).where(eq(botConfigs.name, name));
    return config || undefined;
  }

  async getAllBotConfigs(): Promise<BotConfig[]> {
    return await db.select().from(botConfigs).orderBy(desc(botConfigs.updatedAt));
  }

  async createBotConfig(config: InsertBotConfig): Promise<BotConfig> {
    const [newConfig] = await db
      .insert(botConfigs)
      .values(config)
      .returning();
    return newConfig;
  }

  async updateBotConfig(id: number, config: Partial<InsertBotConfig>): Promise<BotConfig | undefined> {
    const [updatedConfig] = await db
      .update(botConfigs)
      .set({ ...config, updatedAt: new Date() })
      .where(eq(botConfigs.id, id))
      .returning();
    return updatedConfig || undefined;
  }

  async deleteBotConfig(id: number): Promise<boolean> {
    const result = await db.delete(botConfigs).where(eq(botConfigs.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async createBotSession(session: InsertBotSession): Promise<BotSession> {
    const [newSession] = await db
      .insert(botSessions)
      .values(session)
      .returning();
    return newSession;
  }

  async updateBotSession(id: number, session: Partial<InsertBotSession>): Promise<BotSession | undefined> {
    const [updatedSession] = await db
      .update(botSessions)
      .set(session)
      .where(eq(botSessions.id, id))
      .returning();
    return updatedSession || undefined;
  }

  async getBotSession(id: number): Promise<BotSession | undefined> {
    const [session] = await db.select().from(botSessions).where(eq(botSessions.id, id));
    return session || undefined;
  }

  async getActiveSessions(): Promise<BotSession[]> {
    return await db.select().from(botSessions).where(eq(botSessions.status, 'running'));
  }

  async addChatLog(chatLog: InsertChatLog): Promise<ChatLog> {
    const [newChatLog] = await db
      .insert(chatLogs)
      .values(chatLog)
      .returning();
    return newChatLog;
  }

  async getChatLogs(sessionId: number, limit: number = 100): Promise<ChatLog[]> {
    return await db
      .select()
      .from(chatLogs)
      .where(eq(chatLogs.sessionId, sessionId))
      .orderBy(desc(chatLogs.timestamp))
      .limit(limit);
  }

  async getRecentChatLogs(limit: number = 50): Promise<ChatLog[]> {
    return await db
      .select()
      .from(chatLogs)
      .orderBy(desc(chatLogs.timestamp))
      .limit(limit);
  }
}

export const storage = new DatabaseStorage();