const jwt = require("jsonwebtoken");

// HOD authentication middleware
const authHOD = async (req, res, next) => {
  try {
    const { htoken } = req.headers;
    if (!htoken) {
      return res.json({
        success: false,
        message: "Not Authorized Login Again",
      });
    }
    const token_decode = jwt.verify(htoken, process.env.JWT_SECRET);
    req.hodId = token_decode.id;
    next();
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

module.exports = authHOD;