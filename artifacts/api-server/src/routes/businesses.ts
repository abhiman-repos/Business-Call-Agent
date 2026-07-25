import { Router, type IRouter } from "express";
import { getAuth } from "@clerk/express";
import { eq, and, desc, count, avg, sql } from "drizzle-orm";
import { db, businessesTable, agentsTable, callLogsTable } from "@workspace/db";
import {
  CreateBusinessBody,
  UpdateBusinessBody,
} from "@workspace/api-zod";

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

// GET /businesses
router.get("/businesses", requireAuth, async (req: any, res): Promise<void> => {
  const businesses = await db
    .select()
    .from(businessesTable)
    .where(eq(businessesTable.userId, req.userId))
    .orderBy(desc(businessesTable.createdAt));
  res.json(businesses);
});

// POST /businesses
router.post("/businesses", requireAuth, async (req: any, res): Promise<void> => {
  const parsed = CreateBusinessBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [business] = await db
    .insert(businessesTable)
    .values({ ...parsed.data, userId: req.userId })
    .returning();
  res.status(201).json(business);
});

// GET /businesses/:id
router.get("/businesses/:id", requireAuth, async (req: any, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const [business] = await db
    .select()
    .from(businessesTable)
    .where(and(eq(businessesTable.id, id), eq(businessesTable.userId, req.userId)));
  if (!business) {
    res.status(404).json({ error: "Business not found" });
    return;
  }
  res.json(business);
});

// PATCH /businesses/:id
router.patch("/businesses/:id", requireAuth, async (req: any, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const parsed = UpdateBusinessBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [business] = await db
    .update(businessesTable)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(and(eq(businessesTable.id, id), eq(businessesTable.userId, req.userId)))
    .returning();
  if (!business) {
    res.status(404).json({ error: "Business not found" });
    return;
  }
  res.json(business);
});

// GET /businesses/:id/dashboard
router.get("/businesses/:id/dashboard", requireAuth, async (req: any, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);

  const [business] = await db
    .select()
    .from(businessesTable)
    .where(and(eq(businessesTable.id, id), eq(businessesTable.userId, req.userId)));
  if (!business) {
    res.status(404).json({ error: "Business not found" });
    return;
  }

  const [agents, recentCalls, callCountResult, avgDurResult] = await Promise.all([
    db.select().from(agentsTable).where(eq(agentsTable.businessId, id)).orderBy(desc(agentsTable.totalCalls)).limit(5),
    db.select().from(callLogsTable).where(eq(callLogsTable.businessId, id)).orderBy(desc(callLogsTable.createdAt)).limit(10),
    db.select({ total: count() }).from(callLogsTable).where(eq(callLogsTable.businessId, id)),
    db.select({ avg: avg(callLogsTable.durationSeconds) }).from(callLogsTable).where(eq(callLogsTable.businessId, id)),
  ]);

  const totalCalls = callCountResult[0]?.total ?? 0;
  const avgDurationSeconds = parseFloat(String(avgDurResult[0]?.avg ?? 0)) || 0;
  const totalAgents = agents.length;
  const activeAgents = agents.filter((a) => a.status === "active").length;

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - 7);

  const callsToday = recentCalls.filter((c) => new Date(c.createdAt) >= todayStart).length;
  const callsThisWeek = recentCalls.filter((c) => new Date(c.createdAt) >= weekStart).length;

  const resolved = recentCalls.filter((c) => c.resolved).length;
  const resolvedRate = recentCalls.length > 0 ? (resolved / recentCalls.length) * 100 : 0;

  res.json({
    totalCalls,
    totalAgents,
    activeAgents,
    resolvedRate,
    callsToday,
    callsThisWeek,
    avgDurationSeconds,
    recentCalls,
    topAgents: agents,
  });
});

export default router;
