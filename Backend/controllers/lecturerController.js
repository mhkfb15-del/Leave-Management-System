const userModel = null;
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const cloudinary = require('cloudinary').v2
const leaveModel = null;

const authLecturer = require("../middleware/authLecturer");

// Lecturer login
const lecturerLogin = async (req, res) => {
  try {
    const { email, password } = req.body;
    // Check if user exists
    const user = await userModel.findOne({ email });
    if (!user) {
      return res.json({ success: false, message: "User not found" });
    }
    // Check if password is correct
    const isPasswordCorrect = await bcrypt.compare(password, user.password);
    if (!isPasswordCorrect) {
      return res.json({ success: false, message: "Invalid credentials" });
    }

    // Generate token
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "10h" });
    res.json({ success: true, token });
  } catch (error) {
    res.json({ success: false, message: "Internal server error" });
  }
};

const getLecturerProfile = async (req, res) => {
  try {
    const userId = req.userId;
    const user = await userModel.findById(userId);
    if (!user) {
      return res.json({ success: false, message: "User not found" });
    }
    res.json({ success: true, user });
  } catch (error) {
    res.json({ success: false, message: "Internal server error" });
  }
};

const updateLecturerPassword = async (req, res) => {
    try {
        const userId = req.userId;
        const { name, email, password } = req.body;
        const user = await userModel.findById(userId);
        if (!user) {
            return res.json({ success: false, message: "User not found" });
        }
        // Update user profile
         if (password) {
            user.password = await bcrypt.hash(password, 12);
        }
        await user.save();
        res.json({ success: true, message: "Profile updated successfully" });
    } catch (error) {
        res.json({ success: false, message: "Internal server error" });
    }
};

const getTotalLeaves = async (req, res) => {
    try {
        const userId = req.userId;
        const leave = await leaveModel.findOne({ userId });
        if (!leave) {
            return res.json({ success: false, message: "Leave record not found" });
        }
        res.json({ success: true, totalLeaves: leave.totalLeaves });
    }catch (error) {
        res.json({ success: false, message: "Internal server error" });
    }
}

const requestCasualLeave = async (req, res) => {
    try {
        const userId = req.userId;
        const user = await userModel.findById(userId);
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        if (user.totalLeaves > 8) {
            return res.status(400).json({ success: false, message: "You have already taken 8 leaves" });
        }

        const {
            startDate,
            endDate,
            reason,
            hasClassDuringLeave,
            classCoveragePlan,
            rescheduleDetails,
            coveringLecturerId,
            coveringLecturerAvailable
        } = req.body;
        const imageFile = req.file;
        const parsedStartDate = new Date(startDate);
        const parsedEndDate = new Date(endDate);

        if (!startDate || !endDate || Number.isNaN(parsedStartDate.getTime()) || Number.isNaN(parsedEndDate.getTime())) {
            return res.status(400).json({ success: false, message: "Valid startDate and endDate are required" });
        }
        if (parsedEndDate < parsedStartDate) {
            return res.status(400).json({ success: false, message: "endDate must be on or after startDate" });
        }

        const leaveDays = Math.floor((parsedEndDate - parsedStartDate) / (24 * 60 * 60 * 1000)) + 1;
        if (leaveDays >= 3 && !imageFile) {
            return res.status(400).json({ success: false, message: "A supporting document is required for leave lasting 3 days or more" });
        }
        if (typeof hasClassDuringLeave !== "boolean" && !["true", "false"].includes(hasClassDuringLeave)) {
            return res.status(400).json({ success: false, message: "hasClassDuringLeave must be provided as true or false" });
        }

        const hasClass = hasClassDuringLeave === true || hasClassDuringLeave === "true";
        let classCoverage = { hasClassDuringLeave: hasClass, plan: "none" };
        if (hasClass) {
            if (!["reschedule", "coveringLecturer"].includes(classCoveragePlan)) {
                return res.status(400).json({ success: false, message: "Choose reschedule or coveringLecturer for classCoveragePlan" });
            }
            if (classCoveragePlan === "reschedule") {
                if (!rescheduleDetails || !String(rescheduleDetails).trim()) {
                    return res.status(400).json({ success: false, message: "rescheduleDetails are required when rescheduling a class" });
                }
                classCoverage = {
                    hasClassDuringLeave: true,
                    plan: "reschedule",
                    rescheduleDetails: String(rescheduleDetails).trim()
                };
            } else {
                if (!coveringLecturerId) {
                    return res.status(400).json({ success: false, message: "coveringLecturerId is required when requesting another lecturer to cover" });
                }
                if (coveringLecturerAvailable !== true && coveringLecturerAvailable !== "true") {
                    return res.status(400).json({ success: false, message: "The covering lecturer must be confirmed available in the same department and time slot" });
                }
                classCoverage = {
                    hasClassDuringLeave: true,
                    plan: "coveringLecturer",
                    coveringLecturer: coveringLecturerId,
                    coveringLecturerAvailable: true
                };
            }
        }

        let supportingDocument;
        if (imageFile) {
            const upload = await cloudinary.uploader.upload(imageFile.path, { resource_type: "auto" });
            supportingDocument = upload.secure_url;
        }

        const leaveRequest = await leaveModel.create({
            lecturer: userId,
            leaveType: "casual",
            startDate: parsedStartDate,
            endDate: parsedEndDate,
            reason: reason ? String(reason).trim() : "",
            classCoverage,
            ...(supportingDocument && { supportingDocument })
        });

        return res.status(201).json({ success: true, message: "Casual leave request submitted", leaveRequest });
    } catch (error) {
        console.error("Casual leave request failed:", error);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};

module.exports = {
    lecturerLogin,
    getLecturerProfile,
    getTotalLeaves,
    updateLecturerPassword,
    requestCasualLeave
};