import { Router, type IRouter } from "express";
import { getAuth } from "@clerk/express";
import { eq, and } from "drizzle-orm";
import { db, agentsTable, businessesTable } from "@workspace/db";
import { CreateAgentBody, UpdateAgentBody } from "@workspace/api-zod";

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

async function ownsBusiness(userId: string, businessId: number): Promise<boolean> {
  const [biz] = await db
    .select()
    .from(businessesTable)
    .where(and(eq(businessesTable.id, businessId), eq(businessesTable.userId, userId)));
  return !!biz;
}

// GET /businesses/:businessId/agents
router.get("/businesses/:businessId/agents", requireAuth, async (req: any, res): Promise<void> => {
  const raw = Array.isArray(req.params.businessId) ? req.params.businessId[0] : req.params.businessId;
  const businessId = parseInt(raw, 10);
  if (!(await ownsBusiness(req.userId, businessId))) {
    res.status(404).json({ error: "Business not found" });
    return;
  }
  const agents = await db.select().from(agentsTable).where(eq(agentsTable.businessId, businessId));
  res.json(agents);
});

// POST /businesses/:businessId/agents
router.post("/businesses/:businessId/agents", requireAuth, async (req: any, res): Promise<void> => {
  const raw = Array.isArray(req.params.businessId) ? req.params.businessId[0] : req.params.businessId;
  const businessId = parseInt(raw, 10);
  if (!(await ownsBusiness(req.userId, businessId))) {
    res.status(404).json({ error: "Business not found" });
    return;
  }
  const parsed = CreateAgentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [agent] = await db.insert(agentsTable).values({ ...parsed.data, businessId }).returning();
  res.status(201).json(agent);
});

// GET /agents/:id
router.get("/agents/:id", requireAuth, async (req: any, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const [agent] = await db.select().from(agentsTable).where(eq(agentsTable.id, id));
  if (!agent) {
    res.status(404).json({ error: "Agent not found" });
    return;
  }
  if (!(await ownsBusiness(req.userId, agent.businessId))) {
    res.status(404).json({ error: "Agent not found" });
    return;
  }
  res.json(agent);
});

// PATCH /agents/:id
router.patch("/agents/:id", requireAuth, async (req: any, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const parsed = UpdateAgentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [existing] = await db.select().from(agentsTable).where(eq(agentsTable.id, id));
  if (!existing || !(await ownsBusiness(req.userId, existing.businessId))) {
    res.status(404).json({ error: "Agent not found" });
    return;
  }
  const [agent] = await db
    .update(agentsTable)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(agentsTable.id, id))
    .returning();
  res.json(agent);
});

// DELETE /agents/:id
router.delete("/agents/:id", requireAuth, async (req: any, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const [existing] = await db.select().from(agentsTable).where(eq(agentsTable.id, id));
  if (!existing || !(await ownsBusiness(req.userId, existing.businessId))) {
    res.status(404).json({ error: "Agent not found" });
    return;
  }
  await db.delete(agentsTable).where(eq(agentsTable.id, id));
  res.sendStatus(204);
});

export default router;
