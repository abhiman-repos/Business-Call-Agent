import { Router, type IRouter } from "express";
import { getAuth } from "@clerk/express";
import { eq, and } from "drizzle-orm";
import { db, phoneNumbersTable, businessesTable } from "@workspace/db";
import { CreatePhoneNumberBody } from "@workspace/api-zod";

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

// GET /businesses/:businessId/phone-numbers
router.get("/businesses/:businessId/phone-numbers", requireAuth, async (req: any, res): Promise<void> => {
  const raw = Array.isArray(req.params.businessId) ? req.params.businessId[0] : req.params.businessId;
  const businessId = parseInt(raw, 10);
  if (!(await ownsBusiness(req.userId, businessId))) {
    res.status(404).json({ error: "Business not found" });
    return;
  }
  const numbers = await db.select().from(phoneNumbersTable).where(eq(phoneNumbersTable.businessId, businessId));
  res.json(numbers);
});

// POST /businesses/:businessId/phone-numbers
router.post("/businesses/:businessId/phone-numbers", requireAuth, async (req: any, res): Promise<void> => {
  const raw = Array.isArray(req.params.businessId) ? req.params.businessId[0] : req.params.businessId;
  const businessId = parseInt(raw, 10);
  if (!(await ownsBusiness(req.userId, businessId))) {
    res.status(404).json({ error: "Business not found" });
    return;
  }
  const parsed = CreatePhoneNumberBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [num] = await db.insert(phoneNumbersTable).values({ ...parsed.data, businessId }).returning();
  res.status(201).json(num);
});

// DELETE /phone-numbers/:id
router.delete("/phone-numbers/:id", requireAuth, async (req: any, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const [existing] = await db.select().from(phoneNumbersTable).where(eq(phoneNumbersTable.id, id));
  if (!existing || !(await ownsBusiness(req.userId, existing.businessId))) {
    res.status(404).json({ error: "Phone number not found" });
    return;
  }
  await db.delete(phoneNumbersTable).where(eq(phoneNumbersTable.id, id));
  res.sendStatus(204);
});

export default router;
