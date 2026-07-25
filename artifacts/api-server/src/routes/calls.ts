import { Router, type IRouter } from "express";
import { getAuth } from "@clerk/express";
import { eq, and, desc, count, avg, gte, sql } from "drizzle-orm";
import { db, callLogsTable, businessesTable } from "@workspace/db";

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

// GET /businesses/:businessId/calls
router.get("/businesses/:businessId/calls", requireAuth, async (req: any, res): Promise<void> => {
  const raw = Array.isArray(req.params.businessId) ? req.params.businessId[0] : req.params.businessId;
  const businessId = parseInt(raw, 10);
  if (!(await ownsBusiness(req.userId, businessId))) {
    res.status(404).json({ error: "Business not found" });
    return;
  }
  const calls = await db
    .select()
    .from(callLogsTable)
    .where(eq(callLogsTable.businessId, businessId))
    .orderBy(desc(callLogsTable.createdAt))
    .limit(100);
  res.json(calls);
});

// GET /businesses/:businessId/calls/stats
router.get("/businesses/:businessId/calls/stats", requireAuth, async (req: any, res): Promise<void> => {
  const raw = Array.isArray(req.params.businessId) ? req.params.businessId[0] : req.params.businessId;
  const businessId = parseInt(raw, 10);
  if (!(await ownsBusiness(req.userId, businessId))) {
    res.status(404).json({ error: "Business not found" });
    return;
  }

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - 7);

  const [totalResult, completedResult, missedResult, avgResult, resolvedResult, todayResult, weekResult] = await Promise.all([
    db.select({ total: count() }).from(callLogsTable).where(eq(callLogsTable.businessId, businessId)),
    db.select({ total: count() }).from(callLogsTable).where(and(eq(callLogsTable.businessId, businessId), eq(callLogsTable.status, "completed"))),
    db.select({ total: count() }).from(callLogsTable).where(and(eq(callLogsTable.businessId, businessId), eq(callLogsTable.status, "missed"))),
    db.select({ avg: avg(callLogsTable.durationSeconds) }).from(callLogsTable).where(eq(callLogsTable.businessId, businessId)),
    db.select({ total: count() }).from(callLogsTable).where(and(eq(callLogsTable.businessId, businessId), eq(callLogsTable.resolved, true))),
    db.select({ total: count() }).from(callLogsTable).where(and(eq(callLogsTable.businessId, businessId), gte(callLogsTable.createdAt, todayStart))),
    db.select({ total: count() }).from(callLogsTable).where(and(eq(callLogsTable.businessId, businessId), gte(callLogsTable.createdAt, weekStart))),
  ]);

  const totalCalls = Number(totalResult[0]?.total ?? 0);
  const completedCalls = Number(completedResult[0]?.total ?? 0);
  const missedCalls = Number(missedResult[0]?.total ?? 0);
  const avgDurationSeconds = parseFloat(String(avgResult[0]?.avg ?? 0)) || 0;
  const resolvedCount = Number(resolvedResult[0]?.total ?? 0);
  const resolvedRate = totalCalls > 0 ? (resolvedCount / totalCalls) * 100 : 0;
  const callsToday = Number(todayResult[0]?.total ?? 0);
  const callsThisWeek = Number(weekResult[0]?.total ?? 0);

  res.json({ totalCalls, completedCalls, missedCalls, avgDurationSeconds, resolvedRate, callsToday, callsThisWeek });
});

// GET /calls/:id
router.get("/calls/:id", requireAuth, async (req: any, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const [call] = await db.select().from(callLogsTable).where(eq(callLogsTable.id, id));
  if (!call) {
    res.status(404).json({ error: "Call not found" });
    return;
  }
  if (!(await ownsBusiness(req.userId, call.businessId))) {
    res.status(404).json({ error: "Call not found" });
    return;
  }
  res.json(call);
});

export default router;
