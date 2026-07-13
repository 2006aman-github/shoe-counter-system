const router = require("express").Router();
const { getClaimByToken } = require("../controllers/publicController");

// No auth required — this is the page a visitor lands on after scanning
// their own QR code. Protected only by the unguessable token itself.
router.get("/claim/:token", getClaimByToken);

module.exports = router;
