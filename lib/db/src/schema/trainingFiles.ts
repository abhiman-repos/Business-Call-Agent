import { pgTable, serial, integer, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { agentsTable } from "./agents";

export const trainingFilesTable = pgTable("training_files", {
  id: serial("id").primaryKey(),
  agentId: integer("agent_id").notNull().references(() => agentsTable.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  fileType: text("file_type").notNull(), // pdf | csv | txt | docx
  fileSize: integer("file_size").notNull(),
  status: text("status").notNull().default("processing"),
  extractedText: text("extracted_text"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertTrainingFileSchema = createInsertSchema(trainingFilesTable).omit({ id: true, createdAt: true });
export type InsertTrainingFile = z.infer<typeof insertTrainingFileSchema>;
export type TrainingFile = typeof trainingFilesTable.$inferSelect;
