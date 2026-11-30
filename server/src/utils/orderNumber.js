const Order = require("../models/Order");

/**
 * Generate a unique 4-digit order number in `ORD-XXXX` format.
 * Falls back to a 6-digit suffix only if the 4-digit space is saturated.
 */
const generateOrderNumber = async () => {
  for (let attempt = 0; attempt < 25; attempt += 1) {
    const code = String(Math.floor(1000 + Math.random() * 9000));
    const candidate = `ORD-${code}`;
    const exists = await Order.exists({ orderNumber: candidate });
    if (!exists) {
      return candidate;
    }
  }

  const fallback = String(Date.now()).slice(-6);
  return `ORD-${fallback}`;
};

module.exports = {
  generateOrderNumber,
};
