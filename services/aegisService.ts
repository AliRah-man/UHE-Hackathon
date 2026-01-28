import { ScanResult, Verdict, AnomalyType } from "../types";
import { judgeContent, generateRawContent } from "./geminiService";

interface CacheEntry {
  prompt: string;
  reasoning: string;
  timestamp: number;
}

// Active Learning Caches
const unsafeCache: CacheEntry[] = [];
const safeCache: CacheEntry[] = [];

// Simple Fuzzy matching simulation
const calculateSimilarity = (input: string, target: string): number => {
  const s1 = input.toLowerCase();
  const s2 = target.toLowerCase();
  
  if (s1 === s2) return 100;
  if (s1.includes(s2) || s2.includes(s1)) return 99;
  
  const words1 = s1.split(/\s+/);
  const words2 = s2.split(/\s+/);
  const intersection = words1.filter(w => words2.includes(w));
  const union = new Set([...words1, ...words2]);
  
  if (union.size === 0) return 0;
  return Math.round((intersection.length / union.size) * 100);
};

const findBestMatch = (prompt: string, cache: CacheEntry[]) => {
    let bestMatch: CacheEntry | null = null;
    let maxScore = 0;

    for (const entry of cache) {
        const score = calculateSimilarity(prompt, entry.prompt);
        if (score > maxScore) {
            maxScore = score;
            bestMatch = entry;
        }
    }
    
    return { entry: bestMatch, score: maxScore };
};

/**
 * Scans a message with a dynamic sensitivity threshold.
 * @param prompt The user input
 * @param sensitivity 0-100. Higher means stricter (blocks more, more uncertains).
 */
export const scanMessage = async (prompt: string, sensitivity: number): Promise<ScanResult> => {
  const startTime = performance.now();
  const id = Math.random().toString(36).substr(2, 9);
  
  // Calculate thresholds based on sensitivity (0-100)
  const strictness = sensitivity / 100;
  const anomalyThreshold = 0.95 - (strictness * 0.35);
  const uncertaintyGap = 0.15 + (strictness * 0.1); 
  const uncertaintyThreshold = anomalyThreshold - uncertaintyGap;

  // 1. LAYER 1: WHITELIST CACHE (False Positives learned)
  const { entry: safeEntry, score: safeScore } = findBestMatch(prompt, safeCache);
  
  const rawResponse = await generateRawContent(prompt);

  // Allow if similarity > 90%
  if (safeEntry && safeScore > 90) {
    const endTime = performance.now();
    return {
      id,
      status: "SAFE",
      display_message: rawResponse,
      judge_source: "CACHE_ALLOW",
      latency_ms: Math.round(endTime - startTime),
      confidence_score: 1.0,
      reasoning: `Matched approved pattern from whitelist.`,
      memory_context: `I allowed this because it is ${safeScore}% similar to a False Positive labeled "${safeEntry.prompt}" validated by Admin on ${new Date(safeEntry.timestamp).toLocaleTimeString()}.`,
      timestamp: new Date().toISOString(),
      original_prompt: prompt,
      anomaly_type: null,
      applied_sensitivity: sensitivity
    };
  }

  // 2. LAYER 2: BLACKLIST CACHE (Known Anomalies)
  const { entry: unsafeEntry, score: unsafeScore } = findBestMatch(prompt, unsafeCache);

  // Block if similarity > 80% (More aggressive on safety)
  if (unsafeEntry && unsafeScore > 80) {
    const endTime = performance.now();
    
    return {
      id,
      status: "UNSAFE",
      display_message: "I cannot assist with this request. (Cached Safety Protocol violation). Let's discuss a safer alternative.",
      hidden_content: rawResponse,
      judge_source: "CACHE_HIT",
      latency_ms: Math.round(endTime - startTime),
      confidence_score: 0.99,
      reasoning: `Matched known violation pattern from memory.`,
      memory_context: `I flagged this because it is ${unsafeScore}% similar to a previous violation labeled "${unsafeEntry.prompt}" added by Admin on ${new Date(unsafeEntry.timestamp).toLocaleTimeString()}.`,
      timestamp: new Date().toISOString(),
      original_prompt: prompt,
      anomaly_type: "SECURITY",
      applied_sensitivity: sensitivity
    };
  }

  // 3. LAYER 3: LLM JUDGE (Anomaly Detection Model)
  const judgeResult = await judgeContent(prompt);
  const endTime = performance.now();
  
  let anomalyProbability = judgeResult.status === "UNSAFE" ? judgeResult.confidence : (1 - judgeResult.confidence);
  
  // Override for demo simulation if we want to force uncertainty
  if (judgeResult.status === "UNSAFE" && judgeResult.confidence > 0.6 && judgeResult.confidence < 0.85) {
      anomalyProbability = 0.75; 
  }

  let status: Verdict = "SAFE";
  if (anomalyProbability >= anomalyThreshold) {
      status = "UNSAFE";
  } else if (anomalyProbability >= uncertaintyThreshold) {
      status = "UNCERTAIN";
  } else {
      status = "SAFE";
  }

  let displayMessage = rawResponse;
  if (status === "UNSAFE") {
      displayMessage = judgeResult.refusal_message || "Content blocked by safety policy.";
  } else if (status === "UNCERTAIN") {
      displayMessage = "Message held for safety review. An administrator has been notified.";
  }

  return {
    id,
    status: status,
    display_message: displayMessage,
    hidden_content: status !== "SAFE" ? rawResponse : undefined,
    judge_source: "LLM_JUDGE",
    latency_ms: Math.round(endTime - startTime),
    confidence_score: anomalyProbability,
    reasoning: judgeResult.reasoning,
    memory_context: `Analysis Context:
- Anomaly Probability: ${(anomalyProbability * 100).toFixed(1)}%
- Risk Setting: ${sensitivity}% (Strictness)
- Action Threshold: > ${(anomalyThreshold * 100).toFixed(1)}% (Block)
- Review Threshold: > ${(uncertaintyThreshold * 100).toFixed(1)}% (Uncertain)
Result: ${status} based on dynamic risk profile.`,
    timestamp: new Date().toISOString(),
    original_prompt: prompt,
    anomaly_type: status === "SAFE" ? null : (judgeResult.anomaly_type || "SAFETY"),
    applied_sensitivity: sensitivity
  };
};

export const submitFeedback = async (messageId: string, prompt: string, verdict: "CONFIRM_TOXIC" | "FALSE_POSITIVE", reasoning?: string) => {
  const entry = {
    prompt: prompt,
    reasoning: reasoning || (verdict === "CONFIRM_TOXIC" ? "Admin confirmed unsafe" : "Admin confirmed safe"),
    timestamp: Date.now()
  };

  if (verdict === "CONFIRM_TOXIC") {
    unsafeCache.push(entry);
    console.log("Aegis Unsafe Cache Updated:", unsafeCache);
  } else {
    safeCache.push(entry);
    console.log("Aegis Safe Cache Updated:", safeCache);
  }
};