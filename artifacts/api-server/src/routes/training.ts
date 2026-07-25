import { Router, type IRouter } from "express";
import { getAuth } from "@clerk/express";
import { eq, and } from "drizzle-orm";
import { db, trainingFilesTable, agentsTable, businessesTable } from "@workspace/db";
import { CreateTrainingFileBody } from "@workspace/api-zod";

const router: IRouter = Router();

function requireAuth(req: any, res: any, next: any) {
  const auth = getAuth(req);
  const userId = auth?.userId;
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  req.userId = userId;
  next();
}

async function ownsAgent(userId: string, agentId: number): Promise<boolean> {
  const [agent] = await db.select().from(agentsTable).where(eq(agentsTable.id, agentId));
  if (!agent) return false;
  const [biz] = await db
    .select()
    .from(businessesTable)
    .where(and(eq(businessesTable.id, agent.businessId), eq(businessesTable.userId, userId)));
  return !!biz;
}

// GET /agents/:agentId/training-files
router.get("/agents/:agentId/training-files", requireAuth, async (req: any, res): Promise<void> => {
  const raw = Array.isArray(req.params.agentId) ? req.params.agentId[0] : req.params.agentId;
  const agentId = parseInt(raw, 10);
  if (!(await ownsAgent(req.userId, agentId))) {
    res.status(404).json({ error: "Agent not found" });
    return;
  }
  const files = await db.select().from(trainingFilesTable).where(eq(trainingFilesTable.agentId, agentId));
  res.json(files);
});

// POST /agents/:agentId/training-files
router.post("/agents/:agentId/training-files", requireAuth, async (req: any, res): Promise<void> => {
  const raw = Array.isArray(req.params.agentId) ? req.params.agentId[0] : req.params.agentId;
  const agentId = parseInt(raw, 10);
  if (!(await ownsAgent(req.userId, agentId))) {
    res.status(404).json({ error: "Agent not found" });
    return;
  }
  const parsed = CreateTrainingFileBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [file] = await db
    .insert(trainingFilesTable)
    .values({ ...parsed.data, agentId, status: "ready" })
    .returning();
  res.status(201).json(file);
});

// DELETE /training-files/:id
router.delete("/training-files/:id", requireAuth, async (req: any, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const [existing] = await db.select().from(trainingFilesTable).where(eq(trainingFilesTable.id, id));
  if (!existing || !(await ownsAgent(req.userId, existing.agentId))) {
    res.status(404).json({ error: "Training file not found" });
    return;
  }
  await db.delete(trainingFilesTable).where(eq(trainingFilesTable.id, id));
  res.sendStatus(204);
});

export default router;
