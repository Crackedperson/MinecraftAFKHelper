const { botConfigs, botSessions, chatLogs } = require("../shared/schema.js");
const { db } = require("./db.js");
const { eq, desc } = require("drizzle-orm");

class DatabaseStorage {
  async getBotConfig(id) {
    const [config] = await db.select().from(botConfigs).where(eq(botConfigs.id, id));
    return config || undefined;
  }

  async getBotConfigByName(name) {
    const [config] = await db.select().from(botConfigs).where(eq(botConfigs.name, name));
    return config || undefined;
  }

  async getAllBotConfigs() {
    return await db.select().from(botConfigs).orderBy(desc(botConfigs.updatedAt));
  }

  async createBotConfig(config) {
    const [newConfig] = await db
      .insert(botConfigs)
      .values(config)
      .returning();
    return newConfig;
  }

  async updateBotConfig(id, config) {
    const [updatedConfig] = await db
      .update(botConfigs)
      .set({ ...config, updatedAt: new Date() })
      .where(eq(botConfigs.id, id))
      .returning();
    return updatedConfig || undefined;
  }

  async deleteBotConfig(id) {
    const result = await db.delete(botConfigs).where(eq(botConfigs.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async createBotSession(session) {
    const [newSession] = await db
      .insert(botSessions)
      .values(session)
      .returning();
    return newSession;
  }

  async updateBotSession(id, session) {
    const [updatedSession] = await db
      .update(botSessions)
      .set(session)
      .where(eq(botSessions.id, id))
      .returning();
    return updatedSession || undefined;
  }

  async getBotSession(id) {
    const [session] = await db.select().from(botSessions).where(eq(botSessions.id, id));
    return session || undefined;
  }

  async getActiveSessions() {
    return await db.select().from(botSessions).where(eq(botSessions.status, 'running'));
  }

  async addChatLog(chatLog) {
    const [newChatLog] = await db
      .insert(chatLogs)
      .values(chatLog)
      .returning();
    return newChatLog;
  }

  async getChatLogs(sessionId, limit = 100) {
    return await db
      .select()
      .from(chatLogs)
      .where(eq(chatLogs.sessionId, sessionId))
      .orderBy(desc(chatLogs.timestamp))
      .limit(limit);
  }

  async getRecentChatLogs(limit = 50) {
    return await db
      .select()
      .from(chatLogs)
      .orderBy(desc(chatLogs.timestamp))
      .limit(limit);
  }
}

const storage = new DatabaseStorage();
module.exports = { storage };