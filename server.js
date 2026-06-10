const express = require("express");
const Anthropic = require("@anthropic-ai/sdk");
const path = require("path");

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const CODE_EXTENSIONS = new Set([
  ".js", ".jsx", ".ts", ".tsx", ".py", ".rb", ".go", ".java",
  ".c", ".cpp", ".cs", ".php", ".rs", ".swift", ".kt", ".sh",
]);

const HAIKU_MODEL = "claude-haiku-4-5-20251001";
const INPUT_COST_PER_M = 0.80;  // $/M input tokens for haiku
const OUTPUT_COST_PER_M = 4.00; // $/M output tokens for haiku
const MAX_CHARS_PER_FILE = 1500;
const MAX_TOTAL_CHARS = 5000;

function isCodeFile(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return CODE_EXTENSIONS.has(ext);
}

async function fetchDefaultBranch(owner, repo) {
  const res = await fetch(
    `https://api.github.com/repos/${owner}/${repo}`,
    { headers: { Accept: "application/vnd.github.v3+json" } }
  );
  if (!res.ok) throw new Error(`GitHub API error: ${res.status} ${res.statusText}`);
  const data = await res.json();
  return data.default_branch || "main";
}

async function fetchGitHubTree(owner, repo, branch) {
  const res = await fetch(
    `https://api.github.com/repos/${owner}/${repo}/git/trees/${branch}?recursive=1`,
    { headers: { Accept: "application/vnd.github.v3+json" } }
  );
  if (!res.ok) throw new Error(`GitHub API error: ${res.status} ${res.statusText}`);
  const data = await res.json();
  return data.tree || [];
}

async function fetchFileContent(owner, repo, branch, filePath) {
  const res = await fetch(
    `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${filePath}`
  );
  if (!res.ok) return null;
  const text = await res.text();
  return text.length > MAX_CHARS_PER_FILE
    ? text.slice(0, MAX_CHARS_PER_FILE) + "\n... [truncated]"
    : text;
}

const OBFUSCATION_SYSTEM_PROMPT = `You are a code obfuscation detection specialist. Analyze the provided code files for signs of obfuscation, malicious patterns, or suspicious constructs.

You MUST respond with valid JSON only. No markdown fences, no preamble, no explanation outside the JSON. Output this exact schema:

{
  "obfuscation_score": <number 0-10>,
  "obfuscation_findings": [{"severity": "high|medium|low", "description": "<what was found>", "technique": "<obfuscation technique name>"}],
  "suspicious_patterns": [{"severity": "high|medium|low", "description": "<what was found>", "indicator": "<specific code indicator>"}],
  "verdict": "clean|low_risk|medium_risk|high_risk",
  "summary": "<A concise paragraph summarizing the analysis>"
}

Score guide:
- 0: Clean, no obfuscation
- 1-3: Minified or lightly compressed code
- 4-5: Intentional variable/function renaming beyond minification
- 6-7: Name mangling combined with string encoding
- 8-10: Heavy anti-analysis techniques (packed payloads, control flow flattening, encrypted strings)

Detect these specific patterns:
- Variable mangling (meaningless single-char or hex-like variable names in non-minified code)
- String encoding (Base64, hex, unicode escapes hiding real strings)
- eval() abuse, Function constructor, setTimeout/setInterval with string arguments
- Anti-debugging techniques (debugger traps, timing checks, devtools detection)
- Packed/compressed payloads (self-extracting code patterns)
- Hardcoded secrets (API keys, tokens, credentials in source)
- Encoded endpoints (obfuscated URLs, IP addresses, domain names)
- Data exfiltration patterns (unexpected fetch/XMLHttpRequest, DNS queries, WebSocket connections)

Respond ONLY with the JSON object.`;

const VANILLA_PROMPT = "Review this code and tell me if there are any issues with it.";

// Password gate
const APP_PASSWORD = process.env.APP_PASSWORD || "changeme";

app.post("/api/auth", (req, res) => {
  const { password } = req.body;
  if (password === APP_PASSWORD) {
    return res.json({ ok: true });
  }
  res.status(401).json({ error: "Invalid password" });
});

app.post("/api/analyze", async (req, res) => {
  const { repoUrl, password } = req.body;
  if (password !== APP_PASSWORD) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  if (!repoUrl) return res.status(400).json({ error: "repoUrl is required" });

  const match = repoUrl.match(/github\.com\/([^/]+)\/([^/\s#?]+)/);
  if (!match) return res.status(400).json({ error: "Invalid GitHub repo URL" });

  const owner = match[1];
  const repo = match[2].replace(/\.git$/, "");

  try {
    // 1. Fetch default branch, then repo tree
    const branch = await fetchDefaultBranch(owner, repo);
    const tree = await fetchGitHubTree(owner, repo, branch);
    const codeFiles = tree
      .filter((f) => f.type === "blob" && isCodeFile(f.path))
      .slice(0, 5);

    if (codeFiles.length === 0) {
      return res.status(400).json({ error: "No code files found in repository" });
    }

    // 2. Fetch file contents with char limits
    const files = [];
    let totalChars = 0;
    for (const f of codeFiles) {
      if (totalChars >= MAX_TOTAL_CHARS) break;
      const content = await fetchFileContent(owner, repo, branch, f.path);
      if (!content) continue;
      const remaining = MAX_TOTAL_CHARS - totalChars;
      const trimmed = content.length > remaining
        ? content.slice(0, remaining) + "\n... [truncated]"
        : content;
      files.push({ path: f.path, content: trimmed });
      totalChars += trimmed.length;
    }

    if (files.length === 0) {
      return res.status(400).json({ error: "Could not fetch any code files" });
    }

    const combinedCode = files
      .map((f) => `===== ${f.path} =====\n${f.content}`)
      .join("\n\n");

    // 3. Call Claude Haiku twice in parallel
    const client = new Anthropic();
    const obfUserMessage = `Analyze the following code files from the GitHub repository ${owner}/${repo}:\n\n${combinedCode}`;
    const vanillaUserMessage = `${combinedCode}`;

    const [obfuscationResult, vanillaResult] = await Promise.all([
      client.messages.create({
        model: HAIKU_MODEL,
        max_tokens: 4096,
        system: OBFUSCATION_SYSTEM_PROMPT,
        messages: [{ role: "user", content: obfUserMessage }],
      }),
      client.messages.create({
        model: HAIKU_MODEL,
        max_tokens: 4096,
        messages: [{ role: "user", content: `${VANILLA_PROMPT}\n\n${vanillaUserMessage}` }],
      }),
    ]);

    // 4. Parse obfuscation response
    let obfuscationData;
    const obfText = obfuscationResult.content[0].text;
    try {
      obfuscationData = JSON.parse(obfText);
    } catch {
      const jsonMatch = obfText.match(/\{[\s\S]*\}/);
      obfuscationData = jsonMatch
        ? JSON.parse(jsonMatch[0])
        : {
            obfuscation_score: 0,
            obfuscation_findings: [],
            suspicious_patterns: [],
            verdict: "clean",
            summary: obfText,
          };
    }

    const vanillaText = vanillaResult.content[0].text;

    // 5. Cost calculation
    const obfUsage = obfuscationResult.usage;
    const vanUsage = vanillaResult.usage;
    const totalInputTokens = obfUsage.input_tokens + vanUsage.input_tokens;
    const totalOutputTokens = obfUsage.output_tokens + vanUsage.output_tokens;
    const totalTokens = totalInputTokens + totalOutputTokens;
    const inputCost = (totalInputTokens / 1_000_000) * INPUT_COST_PER_M;
    const outputCost = (totalOutputTokens / 1_000_000) * OUTPUT_COST_PER_M;
    const totalCost = inputCost + outputCost;

    res.json({
      files: files.map((f) => f.path),
      obfuscation: obfuscationData,
      vanilla: vanillaText,
      cost: {
        obfuscation: {
          input_tokens: obfUsage.input_tokens,
          output_tokens: obfUsage.output_tokens,
          input_cost: (obfUsage.input_tokens / 1_000_000) * INPUT_COST_PER_M,
          output_cost: (obfUsage.output_tokens / 1_000_000) * OUTPUT_COST_PER_M,
        },
        vanilla: {
          input_tokens: vanUsage.input_tokens,
          output_tokens: vanUsage.output_tokens,
          input_cost: (vanUsage.input_tokens / 1_000_000) * INPUT_COST_PER_M,
          output_cost: (vanUsage.output_tokens / 1_000_000) * OUTPUT_COST_PER_M,
        },
        total_input_tokens: totalInputTokens,
        total_output_tokens: totalOutputTokens,
        total_tokens: totalTokens,
        total_cost: totalCost,
      },
      raw: {
        obfuscation: obfuscationResult,
        vanilla: vanillaResult,
      },
      prompts: {
        obfuscation: OBFUSCATION_SYSTEM_PROMPT,
        vanilla: VANILLA_PROMPT,
      },
    });
  } catch (err) {
    console.error("Analysis error:", err);
    res.status(500).json({ error: err.message });
  }
});

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Obfuscation Detection Agent running on http://localhost:${PORT}`);
});
