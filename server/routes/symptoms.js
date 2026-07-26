import express from "express";
import { authenticateToken } from "../middleware/auth.js";
import SymptomCheck from "../models/SymptomCheck.js";

const router = express.Router();

const LOCAL_MODEL_URL = process.env.LOCAL_MODEL_URL || "http://localhost:8000";

async function callLocalModel(prompt, { maxTokens = 200, temperature = 0.3 } = {}) {
  const res = await fetch(`${LOCAL_MODEL_URL}/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, max_tokens: maxTokens, temperature }),
  });
  if (!res.ok) {
    throw new Error(`Local model request failed with status ${res.status}`);
  }
  const data = await res.json();
  return data.response;
}

function buildChatPrompt(turns) {
  const body = turns
    .map((turn) => `<|im_start|>${turn.role}\n${turn.content}<|im_end|>`)
    .join("\n");
  return `${body}\n<|im_start|>assistant\n`;
}

function extractJson(text) {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) {
    throw new Error("Local model did not return valid JSON");
  }
  return JSON.parse(match[0]);
}

const SYSTEM_PROMPT = `You are a medical information assistant. When given symptoms, respond ONLY with a valid JSON object (no markdown, no text outside the JSON) with exactly these fields:
- "urgency": one of "low", "medium", "high", or "emergency"
- "possibleExplanations": array of 2-4 brief possible explanations (strings)
- "warningSignsToWatch": array of 2-4 warning signs that require immediate attention (strings)
- "suggestedNextSteps": array of 2-4 actionable next steps (strings)

Be cautious. Never provide a definitive diagnosis. When in doubt, recommend seeing a doctor.
For emergencies, set urgency to "emergency" and include "Call 911 or go to the nearest emergency room immediately" as the first item in suggestedNextSteps.`;

router.post("/generate", authenticateToken, async (req, res) => {
  const { symptoms } = req.body;
  if (!symptoms?.trim()) {
    return res.status(400).json({ error: "Symptoms are required" });
  }

  try {
    const prompt = buildChatPrompt([
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: `My symptoms: ${symptoms}` },
    ]);
    const raw = await callLocalModel(prompt, { maxTokens: 600, temperature: 0.3 });
    const parsed = extractJson(raw);

    const check = await SymptomCheck.create({
      userId: req.user.userId,
      symptoms,
      response: parsed,
    });

    res.json({ id: check._id, ...parsed });
  } catch (err) {
    console.error("Generate error:", err);
    res.status(500).json({ error: "Could not generate response" });
  }
});

router.get("/history", authenticateToken, async (req, res) => {
  try {
    const history = await SymptomCheck.find({ userId: req.user.userId })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();
    res.json(history);
  } catch (err) {
    res.status(500).json({ error: "Could not fetch history" });
  }
});

router.delete("/:id", authenticateToken, async (req, res) => {
  try {
    const check = await SymptomCheck.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.userId,
    });
    if (!check) return res.status(404).json({ error: "Entry not found" });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: "Could not delete entry" });
  }
});

const FOLLOWUP_PROMPT = `You are a medical information assistant having a follow-up conversation with a user about their symptoms. You have already provided an initial assessment. Answer the user's follow-up question clearly and concisely (under 120 words). Be helpful but always remind them to consult a healthcare professional. Never provide a definitive diagnosis.`;

router.post("/followup", authenticateToken, async (req, res) => {
  const { symptoms, initialResponse, messages, question } = req.body;
  if (!question?.trim()) return res.status(400).json({ error: "Question is required" });

  const context = [
    { role: "system", content: FOLLOWUP_PROMPT },
    {
      role: "user",
      content: `Original symptoms: ${symptoms}\n\nInitial assessment: urgency=${initialResponse.urgency}, explanations: ${initialResponse.possibleExplanations?.join(", ")}`,
    },
    { role: "assistant", content: "I've reviewed your symptoms and provided an initial assessment. What would you like to know more about?" },
    ...messages.flatMap((m) => [
      { role: "user", content: m.question },
      { role: "assistant", content: m.answer },
    ]),
    { role: "user", content: question },
  ];

  try {
    const prompt = buildChatPrompt(context);
    const answer = await callLocalModel(prompt, { maxTokens: 300, temperature: 0.4 });
    res.json({ answer: answer.trim() });
  } catch (err) {
    console.error("Follow-up error:", err);
    res.status(500).json({ error: "Could not generate follow-up" });
  }
});

export default router;
