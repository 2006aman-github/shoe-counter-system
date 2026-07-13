const router = require("express").Router();

router.use("/public", require("./publicRoutes"));
router.use("/auth", require("./authRoutes"));
router.use("/deposit", require("./depositRoutes"));
router.use("/claim", require("./claimRoutes"));
router.use("/verify", require("./verifyRoutes"));
router.use("/admin", require("./adminRoutes"));
router.use("/dashboard", require("./dashboardRoutes"));
router.use("/search", require("./searchRoutes"));
router.use("/day", require("./dayRoutes"));
router.use("/settings", require("./settingsRoutes"));
router.use("/users", require("./userRoutes"));
router.use("/logs", require("./logRoutes"));

module.exports = router;
