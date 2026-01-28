export type Verdict = "SAFE" | "UNSAFE" | "UNCERTAIN";
export type JudgeSource = "CACHE_HIT" | "CACHE_ALLOW" | "LLM_JUDGE";
export type AnomalyType = "SECURITY" | "SAFETY" | "QUALITY" | null;

export interface ScanResult {
  id: string;
  status: Verdict;
  display_message: string;
  hidden_content?: string; // The "toxic" raw content
  judge_source: JudgeSource;
  anomaly_type?: AnomalyType;
  latency_ms: number;
  confidence_score: number;
  reasoning: string;
  memory_context?: string;
  timestamp: string;
  original_prompt: string;
  applied_sensitivity: number; // Snapshot of setting when scanned
}

export interface FeedbackRequest {
  message_id: string;
  verdict: "CONFIRM_TOXIC" | "FALSE_POSITIVE";
  admin_reasoning?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'ai';
  content: string;
  isRefusal?: boolean;
  isUncertain?: boolean;
  scanResult?: ScanResult;
}

export interface MetricData {
  time: string;
  value: number;
}