import { describe, expect, it, vi } from "vitest";

const expensiveTool = { name: "paid_search", description: "Paid search.", server: "paid", readOnly: true, estimatedCostUsd: 1, transport: { listTools: async () => [], callTool: async () => ({ sources: [] }) } };
const chooseTool = vi.fn(async () => {
  // Guard so a regression fails fast instead of hanging the suite.
  if (chooseTool.mock.calls.length > 50) throw new Error("chooseTool called without bound");
  return { tool: expensiveTool, arguments: { query: "q" } };
});

vi.mock("@/lib/mcp/client", () => ({ discoverTools: async () => [expensiveTool], invokeForEvidence: async () => [] }));
vi.mock("./model", () => ({
  createPlan: async () => ["Objective one", "Objective two"],
  chooseTool,
  synthesize: async () => ({ summary: "No evidence.", claims: [], limitations: [] }),
}));

const { runResearch } = await import("./engine");

describe("research engine budget", () => {
  it("stops choosing tools when every pick is over the cost budget", async () => {
    const result = await runResearch("question");
    expect(chooseTool.mock.calls.length).toBeLessThanOrEqual(result.budget.maxIterations);
    expect(result.budget.toolCallsUsed).toBe(0);
    expect(result.status).toBe("partial");
    expect(result.trace.some((entry) => entry.status === "blocked" && entry.detail?.includes("cost budget"))).toBe(true);
  });
});
