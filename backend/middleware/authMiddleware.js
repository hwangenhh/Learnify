const jwt = require("jsonwebtoken");
require("dotenv").config();

function authRequired(req, res, next) {
  try {
    const token =
      req.cookies?.token || req.headers.authorization?.replace("Bearer ", "");
    if (!token) return res.status(401).json({ message: "Unauthorized: Token missing" });

    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = payload; // {sub,email,role}
    next();
  } catch (err) {
    console.error("JWT Verify Error:", err.message);
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    try {
      const token =
        req.cookies?.token || req.headers.authorization?.replace("Bearer ", "");
      if (!token) return res.status(401).json({ message: "Unauthorized: Token missing" });

      const payload = jwt.verify(token, process.env.JWT_SECRET);
      if (!roles.includes(payload.role)) {
        return res.status(403).json({ message: "Forbidden: Insufficient rights" });
      }
      req.user = payload;
      next();
    } catch (err) {
      console.error("Role Check Error:", err.message);
      return res.status(401).json({ message: "Invalid or expired token" });
    }
  };
}
// Middleware xác thực tùy chọn (có thì tốt, không có cũng không sao)
function optionalAuth(req, res, next) {
  try {
    const token = req.cookies?.token || req.headers.authorization?.replace("Bearer ", "");
    if (token) {
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      req.user = payload;
    }
  } catch (err) {
    // Nếu token lỗi, coi như khách vãng lai
  }
  next();
}

module.exports = { authRequired, requireRole, optionalAuth };
