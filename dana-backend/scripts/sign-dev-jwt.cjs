#!/usr/bin/env node
/**
 * Usage (from dana-backend directory):
 *   JWT_DEV_SECRET=your-secret node scripts/sign-dev-jwt.cjs <sub> <email>
 */
const jwt = require("jsonwebtoken");

const secret = process.env.JWT_DEV_SECRET;
const sub = process.argv[2];
const email = process.argv[3];

if (!secret || !sub || !email) {
  console.error(
    "Usage: JWT_DEV_SECRET=... node scripts/sign-dev-jwt.cjs <sub> <email>",
  );
  process.exit(1);
}

const token = jwt.sign({ sub, email }, secret, { algorithm: "HS256" });
console.log(token);
