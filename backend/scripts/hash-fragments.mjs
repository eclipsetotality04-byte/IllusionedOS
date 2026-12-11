import { createHmac } from "node:crypto";

function normalizeAnswer(value) {
  return String(value || "").toUpperCase().normalize("NFKD").replace(/[^A-Z0-9]/g, "");
}

const pepper = process.env.ANSWER_PEPPER;
if (!pepper || pepper.length < 32) {
  throw new Error("Set ANSWER_PEPPER to a random secret of at least 32 characters.");
}

const answers = [1, 2, 3].map(index => {
  const value = process.env["FRAGMENT_" + index + "_ANSWER"];
  if (!value) throw new Error("Missing FRAGMENT_" + index + "_ANSWER environment variable.");
  return createHmac("sha256", pepper).update(normalizeAnswer(value), "utf8").digest("hex");
});

console.log("-- HMAC digests only; no plaintext answers are written.");
console.log("DELETE FROM fragment_answers;");
answers.forEach((digest, index) => {
  console.log("INSERT INTO fragment_answers (fragment_index, answer_digest) VALUES (" + (index + 1) + ", '" + digest + "');");
});