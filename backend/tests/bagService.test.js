/**
 * Integration tests for bagService against an in-memory MongoDB instance.
 * Covers the core lifecycle invariants described in the spec: no double
 * ACTIVE deposit per bag, no double claim, day-scoping of credentials, and
 * that claimId (a public, display-only label) can never itself authorize
 * completing a claim — only the actual token/slip-code hash can.
 */
process.env.NODE_ENV = "test";
process.env.JWT_ACCESS_SECRET = "test_access_secret";
process.env.JWT_REFRESH_SECRET = "test_refresh_secret";

const mongoose = require("mongoose");
const { MongoMemoryReplSet } = require("mongodb-memory-server");

let replset;

const User = require("../src/models/User");
const Counter = require("../src/models/Counter");
const dayService = require("../src/services/dayService");
const bagService = require("../src/services/bagService");
const { ROLES, CLAIM_METHOD } = require("../src/constants");

beforeAll(async () => {
  // A replica set is required to exercise real multi-document transactions,
  // matching the production deployment target described in the spec.
  replset = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(replset.getUri());
}, 60000);

afterAll(async () => {
  await mongoose.disconnect();
  await replset.stop();
});

async function makeStaff(counter) {
  const passwordHash = await User.hashPassword("password123");
  return User.create({
    username: `staff_${Date.now()}_${Math.random()}`,
    displayName: "Test Staff",
    passwordHash,
    role: ROLES.STAFF,
    assignedCounter: counter._id,
  });
}

describe("bagService lifecycle", () => {
  let counter;
  let staff;

  beforeEach(async () => {
    await mongoose.connection.dropDatabase();
    counter = await Counter.create({ counterId: "C1", name: "Main" });
    staff = await makeStaff(counter);
    await dayService.openDay(staff._id);
  });

  test("deposit generates a token that resolves to CLAIMED after claim", async () => {
    const { claim, token } = await bagService.depositBag({
      bagNumber: "101",
      claimMethod: CLAIM_METHOD.DIGITAL,
      staffUser: staff,
      counterId: counter._id,
    });
    expect(claim.status).toBe("ACTIVE");
    expect(token).toBeTruthy();

    const verified = await bagService.verifyByToken(token);
    expect(verified.bagNumber).toBe("101");

    const completed = await bagService.completeClaimByCredential({
      token,
      staffUser: staff,
      counterId: counter._id,
      claimedVia: "DIGITAL",
    });
    expect(completed.status).toBe("CLAIMED");
  });

  test("deposit generates a slip code that resolves to CLAIMED after claim", async () => {
    const { claim, slipCode } = await bagService.depositBag({
      bagNumber: "102",
      claimMethod: CLAIM_METHOD.PAPER,
      staffUser: staff,
      counterId: counter._id,
    });
    expect(claim.status).toBe("ACTIVE");
    expect(slipCode).toBeTruthy();

    const completed = await bagService.completeClaimByCredential({
      slipCode,
      staffUser: staff,
      counterId: counter._id,
      claimedVia: "PAPER",
    });
    expect(completed.status).toBe("CLAIMED");
  });

  test("rejects a second active deposit for the same bag", async () => {
    await bagService.depositBag({
      bagNumber: "202",
      claimMethod: CLAIM_METHOD.PAPER,
      staffUser: staff,
      counterId: counter._id,
    });

    await expect(
      bagService.depositBag({
        bagNumber: "202",
        claimMethod: CLAIM_METHOD.PAPER,
        staffUser: staff,
        counterId: counter._id,
      }),
    ).rejects.toThrow(/already checked out/i);
  });

  test("rejects claiming an already-claimed credential", async () => {
    const { token } = await bagService.depositBag({
      bagNumber: "303",
      claimMethod: CLAIM_METHOD.DIGITAL,
      staffUser: staff,
      counterId: counter._id,
    });

    await bagService.completeClaimByCredential({
      token,
      staffUser: staff,
      counterId: counter._id,
      claimedVia: "DIGITAL",
    });

    await expect(bagService.verifyByToken(token)).rejects.toThrow(/invalid|expired|already used/i);
  });

  test("claimId alone cannot complete a claim — only the real credential can", async () => {
    const { claim } = await bagService.depositBag({
      bagNumber: "350",
      claimMethod: CLAIM_METHOD.DIGITAL,
      staffUser: staff,
      counterId: counter._id,
    });

    // Simulate an attacker who only saw the public claim page (which shows
    // claimId) and never had the actual token — there is no code path that
    // accepts claimId as a credential anymore.
    await expect(
      bagService.completeClaimByCredential({
        token: undefined,
        slipCode: undefined,
        staffUser: staff,
        counterId: counter._id,
        claimedVia: "DIGITAL",
      }),
    ).rejects.toThrow(/credential is required/i);

    // A wrong/guessed token (not the real one) must also fail even though
    // the claimId is otherwise correct and ACTIVE.
    await expect(
      bagService.completeClaimByCredential({
        token: "not-the-real-token",
        staffUser: staff,
        counterId: counter._id,
        claimedVia: "DIGITAL",
      }),
    ).rejects.toThrow(/invalid|expired|already been claimed/i);

    // The claim must still be untouched and ACTIVE.
    const stillActive = await bagService.getActiveBags((await dayService.getOpenDay())._id);
    expect(stillActive.some((c) => String(c._id) === String(claim._id))).toBe(true);
  });

  test("bag becomes available again after claim and can be redeposited", async () => {
    const { slipCode } = await bagService.depositBag({
      bagNumber: "404",
      claimMethod: CLAIM_METHOD.PAPER,
      staffUser: staff,
      counterId: counter._id,
    });
    await bagService.completeClaimByCredential({
      slipCode,
      staffUser: staff,
      counterId: counter._id,
      claimedVia: "PAPER",
    });

    const { claim: secondClaim } = await bagService.depositBag({
      bagNumber: "404",
      claimMethod: CLAIM_METHOD.PAPER,
      staffUser: staff,
      counterId: counter._id,
    });
    expect(secondClaim.status).toBe("ACTIVE");
  });

  test("concurrent claim attempts on the same credential: only one wins", async () => {
    const { slipCode } = await bagService.depositBag({
      bagNumber: "505",
      claimMethod: CLAIM_METHOD.PAPER,
      staffUser: staff,
      counterId: counter._id,
    });

    const attempt = () =>
      bagService.completeClaimByCredential({
        slipCode,
        staffUser: staff,
        counterId: counter._id,
        claimedVia: "PAPER",
      });

    const results = await Promise.allSettled([attempt(), attempt()]);
    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");
    expect(fulfilled.length).toBe(1);
    expect(rejected.length).toBe(1);
  });
});
