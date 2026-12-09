import { createHash } from "crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { DrizzleDB } from "~/server/db";

const {
  mockIssue,
  mockFindByTokenHash,
  mockAccept,
  mockRevoke,
  mockRevokeAllPendingForUser,
  mockEnqueue,
  mockEnqueueTyped,
  mockHashPassword,
} = vi.hoisted(() => ({
  mockIssue: vi.fn(),
  mockFindByTokenHash: vi.fn(),
  mockAccept: vi.fn(),
  mockRevoke: vi.fn(),
  mockRevokeAllPendingForUser: vi.fn(),
  mockEnqueue: vi.fn(),
  mockEnqueueTyped: vi.fn(),
  mockHashPassword: vi.fn(async () => "hashed-pw"),
}));

vi.mock("~/env", () => ({
  env: {
    APP_URL: "https://aqwavalley.test",
    INVITATION_TOKEN_TTL_HOURS: 48,
    RESET_TOKEN_TTL_HOURS: 2,
  },
}));

vi.mock("~/server/db", () => ({
  db: {},
}));

vi.mock("~/server/services/user/InvitationIssuer", () => ({
  InvitationIssuer: class {
    issue = mockIssue;
    findByTokenHash = mockFindByTokenHash;
    accept = mockAccept;
    revoke = mockRevoke;
    revokeAllPendingForUser = mockRevokeAllPendingForUser;
  },
}));

vi.mock("~/server/services/user/OutboxEnqueuer", () => ({
  OutboxEnqueuer: class {
    enqueue = mockEnqueue;
    enqueueTyped = vi.fn(async (payload: { eventType: string }) => {
      mockEnqueueTyped(payload);
      await mockEnqueue({ eventType: payload.eventType, payload });
      return { eventId: "evt-1" };
    });
  },
}));

vi.mock("better-auth/crypto", () => ({
  hashPassword: mockHashPassword,
  verifyPassword: vi.fn(),
}));

import { createCallerFactory } from "~/server/api/trpc";
import { usersRouter } from "~/server/api/routers/users";

type Row = Record<string, unknown>;

class SelectChain<T = Row[]> {
  constructor(private readonly result: T) {}
  from() {
    return this;
  }
  innerJoin() {
    return this;
  }
  leftJoin() {
    return this;
  }
  where() {
    return this;
  }
  limit() {
    return this;
  }
  offset() {
    return this;
  }
  orderBy() {
    return this;
  }
  then<TResult1 = T, TResult2 = never>(
    onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ) {
    return Promise.resolve(this.result).then(onfulfilled, onrejected);
  }
}

function createMockUsersDb(config: {
  userFindFirst?: Row | undefined;
  selectResults?: Row[][];
  updateAccountReturning?: Row[];
} = {}) {
  const selectQueue = [...(config.selectResults ?? [])];
  const txInserts: Row[] = [];
  const txDeletes: string[] = [];

  const baseDb = {
    query: {
      user: {
        findFirst: vi.fn(async () => config.userFindFirst),
      },
      userProfile: {
        findFirst: vi.fn(async () => ({ userId: "u-1", fullName: "Test" })),
      },
      userInvitation: {
        findMany: vi.fn(async () => []),
      },
      auditLog: {
        findMany: vi.fn(async () => []),
      },
    },
    select: vi.fn(() => new SelectChain(selectQueue.shift() ?? [{ count: 0 }])),
    insert: vi.fn(() => ({
      values: vi.fn(async (val: Row) => {
        txInserts.push(val);
        return undefined;
      }),
    })),
    update: vi.fn(() => ({
      set: vi.fn(() => ({
        where: vi.fn(() => ({
          returning: vi.fn(async () => config.updateAccountReturning ?? [{ id: "acc-1" }]),
        })),
      })),
    })),
    delete: vi.fn(() => ({
      where: vi.fn(async () => {
        txDeletes.push("deleted");
        return undefined;
      }),
    })),
    transaction: vi.fn(async (cb: (tx: typeof baseDb) => Promise<void>) => {
      await cb(baseDb);
    }),
  };

  return {
    db: baseDb as unknown as DrizzleDB,
    txInserts,
    txDeletes,
  };
}

const createCaller = createCallerFactory(usersRouter);

function makeCtx(
  db: DrizzleDB,
  opts: {
    authenticated?: boolean;
    roles?: string[];
    ip?: string | null;
  } = {},
) {
  const authenticated = opts.authenticated ?? true;
  const roles = opts.roles ?? ["admin"];
  return {
    db,
    headers: new Headers(opts.ip ? { "x-forwarded-for": opts.ip } : undefined),
    session: authenticated
      ? {
          user: { id: "actor-1", name: "Admin User", email: "admin@test.eg" },
          session: { id: "sess-1" },
        }
      : null,
    userRoles: roles,
  } as unknown as Parameters<typeof createCaller>[0];
}

describe("usersRouter characterization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockIssue.mockResolvedValue({
      invitationId: "inv-1",
      token: {
        toEmailUrl: (u: string) => `${u}/invite?t=1`,
        toResetUrl: (u: string) => `${u}/reset?t=1`,
      },
    });
  });

  it("enforces adminProcedure FORBIDDEN and protectedProcedure UNAUTHORIZED", async () => {
    const { db } = createMockUsersDb();
    const farmerCaller = createCaller(makeCtx(db, { roles: ["farmer"] }));
    const anonCaller = createCaller(makeCtx(db, { authenticated: false, roles: [] }));

    await expect(
      farmerCaller.listAll({ page: 1, pageSize: 50 }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });

    await expect(anonCaller.getProfile()).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    });
  });

  it("validates nationalIdSchema min(10) and digits only", async () => {
    const { db } = createMockUsersDb();
    const caller = createCaller(makeCtx(db));

    await expect(
      caller.selfRequestPasswordReset({
        nationalId: "123456789",
        email: "a@b.com",
      }),
    ).rejects.toThrow("National ID must be at least 10 digits");
  });

  it("validateToken hashes token with sha256 and returns INVALID_TOKEN when missing", async () => {
    const { db } = createMockUsersDb();
    mockFindByTokenHash.mockResolvedValueOnce(null);
    const caller = createCaller(makeCtx(db, { authenticated: false, roles: [] }));

    const res = await caller.validateToken({ token: "raw-token" });
    expect(mockFindByTokenHash).toHaveBeenCalledWith(
      createHash("sha256").update("raw-token").digest("hex"),
    );
    expect(res).toEqual({ valid: false, reason: "INVALID_TOKEN" });
  });

  it("acceptInvitation vs consumeResetToken preserve distinct messages and password.changed outbox", async () => {
    const validInvite = {
      id: "inv-1",
      userId: "u-1",
      tokenType: "invitation",
      status: "pending",
      expiresAt: new Date(Date.now() + 60_000),
      usedAt: null,
    };

    const { db } = createMockUsersDb({
      userFindFirst: { email: "user@test.eg", name: "User" },
      updateAccountReturning: [{ id: "acc-1" }],
    });
    const caller = createCaller(makeCtx(db, { authenticated: false, roles: [] }));

    mockFindByTokenHash.mockResolvedValueOnce(validInvite);
    mockAccept.mockResolvedValueOnce(true);
    const invRes = await caller.acceptInvitation({
      token: "a".repeat(64),
      newPassword: "password123",
    });
    expect(invRes).toEqual({
      success: true,
      message: "Account activated. Please sign in.",
      email: "user@test.eg",
    });
    expect(mockEnqueue).not.toHaveBeenCalled();

    mockFindByTokenHash.mockResolvedValueOnce({
      ...validInvite,
      tokenType: "password_reset",
    });
    mockAccept.mockResolvedValueOnce(true);
    const resetRes = await caller.consumeResetToken({
      token: "b".repeat(64),
      newPassword: "password123",
    });
    expect(resetRes).toEqual({
      success: true,
      message: "Password updated. Please sign in.",
      email: "user@test.eg",
    });
    expect(mockEnqueue).toHaveBeenCalledTimes(1);

    // Zero updated account rows triggers INTERNAL_SERVER_ERROR
    const emptyUpdateDb = createMockUsersDb({ updateAccountReturning: [] });
    const caller2 = createCaller(
      makeCtx(emptyUpdateDb.db, { authenticated: false, roles: [] }),
    );
    mockFindByTokenHash.mockResolvedValueOnce(validInvite);
    mockAccept.mockResolvedValueOnce(true);
    await expect(
      caller2.acceptInvitation({
        token: "c".repeat(64),
        newPassword: "password123",
      }),
    ).rejects.toMatchObject({ code: "INTERNAL_SERVER_ERROR" });
  });

  it("selfRequestPasswordReset returns constant enumeration-safe Arabic response", async () => {
    const { db } = createMockUsersDb({ userFindFirst: undefined });
    const caller = createCaller(
      makeCtx(db, { authenticated: false, roles: [], ip: "10.0.0.1" }),
    );

    const res = await caller.selfRequestPasswordReset({
      nationalId: "1234567890",
      email: "missing@test.eg",
    });
    expect(res).toEqual({
      success: true,
      message:
        "إذا كان الحساب موجوداً، سيتم إرسال رابط إعادة التعيين إلى بريدك الإلكتروني.",
    });
    expect(mockIssue).not.toHaveBeenCalled();
  });

  it("deactivate writes auditLog, revokes pending invites, and deletes sessions atomically", async () => {
    const { db, txInserts, txDeletes } = createMockUsersDb();
    const caller = createCaller(makeCtx(db, { ip: "1.2.3.4" }));

    const res = await caller.deactivate({ userId: "u-target" });
    expect(res).toEqual({ success: true });
    expect(txInserts).toContainEqual(
      expect.objectContaining({
        entityType: "user_deactivation",
        entityId: "u-target",
        actorId: "actor-1",
        ipAddress: "1.2.3.4",
      }),
    );
    expect(mockRevokeAllPendingForUser).toHaveBeenCalledWith(
      "u-target",
      expect.anything(),
    );
    expect(txDeletes).toHaveLength(1);
  });
});
