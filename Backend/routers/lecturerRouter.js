const express = require("express");
const router = express.Router();
const authLecturer = require("../middleware/authLecturer");
const upload = require("../middleware/multer");
const {
    lecturerLogin,
    getLecturerProfile,
    getTotalLeaves,
    updateLecturerPassword,
    requestCasualLeave
} = require("../controllers/lecturerController");

router.post("/login", lecturerLogin);
router.get("/profile", authLecturer, getLecturerProfile);
router.post("/get-total-leaves", authLecturer, getTotalLeaves);
router.post("/update-password", authLecturer, updateLecturerPassword);
router.post("/request-casual-leave", authLecturer, upload.single('image'), requestCasualLeave);
router.get("/total-leaves", authLecturer, getTotalLeaves);

module.exports = router;