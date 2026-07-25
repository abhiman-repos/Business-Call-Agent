import { pgTable, serial, integer, text, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { businessesTable } from "./businesses";
import { agentsTable } from "./agents";

export const callLogsTable = pgTable("call_logs", {
  id: serial("id").primaryKey(),
  businessId: integer("business_id").notNull().references(() => businessesTable.id, { onDelete: "cascade" }),
  agentId: integer("agent_id").references(() => agentsTable.id, { onDelete: "set null" }),
  callerId: text("caller_id").notNull(),
  callerName: text("caller_name"),
  direction: text("direction").notNull().default("inbound"),
  status: text("status").notNull().default("completed"),
  durationSeconds: integer("duration_seconds"),
  transcript: text("transcript"),
  resolved: boolean("resolved").notNull().default(false),
  topic: text("topic"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertCallLogSchema = createInsertSchema(callLogsTable).omit({ id: true, createdAt: true });
export type InsertCallLog = z.infer<typeof insertCallLogSchema>;
export type CallLog = typeof callLogsTable.$inferSelect;
