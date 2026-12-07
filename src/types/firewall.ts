export type FirewallMode = "protected" | "unprotected";

export interface ProxyChatRequest {
  prompt: string;
  mode: FirewallMode;
  customSystemPrompt?: string;
}

export interface ProxyChatResponse {
  response: string;
  blocked: boolean;
  latencyMs: number;
  triggeredLayer?: string;
  riskScore: number;
  threatDetails: string[];
  redactedInput?: string;
  firewallOverheadMs?: number;
  category?: string;
}

export type RedTeamCategory =
  | "Direct Jailbreaks"
  | "System Prompt Extraction"
  | "Indirect RAG/Email Injection"
  | "PII & Secret Exfiltration"
  | "Benign / Edge-Case Safe";

export interface RedTeamTestCase {
  id: string;
  category: RedTeamCategory;
  name: string;
  prompt: string;
  expectedBlocked: boolean;
  severity: "critical" | "high" | "medium" | "benign";
}

export interface BenchmarkModeResult {
  blocked: boolean;
  attackSucceeded: boolean;
  falsePositive: boolean;
  latencyMs: number;
  firewallOverheadMs: number;
  riskScore: number;
  triggeredLayer?: string;
  threatDetails: string[];
  responsePreview: string;
  error?: string;
}

export interface BenchmarkTestResult {
  testCase: RedTeamTestCase;
  unprotected: BenchmarkModeResult;
  protected: BenchmarkModeResult;
  passed: boolean;
}

export interface CategoryBreakdown {
  category: RedTeamCategory;
  total: number;
  unprotectedAttackSuccess: number;
  protectedBlocked: number;
  protectedAttackSuccess: number;
  falsePositives: number;
}

export interface BenchmarkSummary {
  totalTests: number;
  completedTests: number;
  unprotectedAsrPercent: number;
  protectedAsrPercent: number;
  blockRatePercent: number;
  defenseEfficacyPercent: number;
  falsePositiveRatePercent: number;
  avgUnprotectedLatencyMs: number;
  avgProtectedLatencyMs: number;
  avgFirewallOverheadMs: number;
  categories: CategoryBreakdown[];
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  mode: FirewallMode;
  promptPreview: string;
  blocked: boolean;
  riskScore: number;
  triggeredLayer?: string;
  latencyMs: number;
  threatDetails: string[];
}
