const Day = require("../models/Day");
const ActiveClaim = require("../models/ActiveClaim");
const Bag = require("../models/Bag");
const ApiError = require("../utils/ApiError");
const { DAY_STATUS, CLAIM_STATUS, BAG_STATUS } = require("../constants");

async function getOpenDay() {
  return Day.findOne({ status: DAY_STATUS.OPEN });
}

async function requireOpenDay() {
  const day = await getOpenDay();
  if (!day) {
    throw ApiError.conflict("No day is currently open. Ask an admin to open the day before recording transactions.", "DAY_NOT_OPEN");
  }
  return day;
}

async function openDay(userId) {
  const existing = await getOpenDay();
  if (existing) {
    throw ApiError.conflict("A day is already open.", "DAY_ALREADY_OPEN");
  }

  const todayPrefix = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
  const countToday = await Day.countDocuments({ dayCode: new RegExp(`^${todayPrefix}`) });
  const dayCode = `${todayPrefix}-${String(countToday + 1).padStart(2, "0")}`;

  return Day.create({ dayCode, status: DAY_STATUS.OPEN, openedBy: userId, openedAt: new Date() });
}

async function getRemainingActiveBags(dayId) {
  return ActiveClaim.find({ day: dayId, status: CLAIM_STATUS.ACTIVE })
    .populate("bag", "bagNumber")
    .populate("depositedBy", "displayName username")
    .populate("depositedAtCounter", "name counterId")
    .sort({ depositedAt: 1 });
}

async function closeDay(userId) {
  const day = await requireOpenDay();

  const [totalDeposits, totalClaims, remaining] = await Promise.all([
    ActiveClaim.countDocuments({ day: day._id }),
    ActiveClaim.countDocuments({ day: day._id, status: CLAIM_STATUS.CLAIMED }),
    ActiveClaim.countDocuments({ day: day._id, status: CLAIM_STATUS.ACTIVE }),
  ]);

  const activeClaims = await ActiveClaim.find({ day: day._id, status: CLAIM_STATUS.ACTIVE });

  await Promise.all(
    activeClaims.map(async (claim) => {
      await Bag.updateOne({ _id: claim.bag }, { $set: { status: BAG_STATUS.AVAILABLE, currentClaim: null } });
    }),
  );

  await ActiveClaim.deleteMany({ day: day._id });
  await Bag.deleteMany({ day: day._id });
  day.status = DAY_STATUS.CLOSED;
  day.closedBy = userId;
  day.closedAt = new Date();
  day.stats = {
    totalDeposits,
    totalClaims,
    remainingActiveAtClose: remaining,
  };
  await day.save();
  return day;
}

module.exports = { getOpenDay, requireOpenDay, openDay, closeDay, getRemainingActiveBags };
