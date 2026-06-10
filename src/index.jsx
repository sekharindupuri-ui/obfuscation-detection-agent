import React, { useState, useRef, useEffect } from "react";
import { createRoot } from "react-dom/client";

// ── Styles ──────────────────────────────────────────────────────────────────
const styles = {
  header: { textAlign: "center", marginBottom: 32 },
  title: { fontSize: 28, fontWeight: 700, color: "#58a6ff", marginBottom: 4 },
  subtitle: { fontSize: 14, color: "#8b949e" },
  inputRow: { display: "flex", gap: 12, marginBottom: 16 },
  input: {
    flex: 1, padding: "12px 16px", borderRadius: 8, border: "1px solid #30363d",
    background: "#161b22", color: "#e1e4e8", fontSize: 15, outline: "none",
  },
  btn: {
    padding: "12px 24px", borderRadius: 8, border: "none", background: "#238636",
    color: "#fff", fontSize: 15, fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap",
  },
  btnDisabled: { opacity: 0.5, cursor: "not-allowed" },
  fileList: { display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 20 },
  fileTag: {
    background: "#1c2333", padding: "4px 10px", borderRadius: 6, fontSize: 12,
    color: "#79c0ff", border: "1px solid #1f3a5f",
  },
  cards: { display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 24 },
  card: {
    background: "#161b22", borderRadius: 12, padding: "20px 16px", textAlign: "center",
    border: "1px solid #30363d",
  },
  cardLabel: { fontSize: 12, color: "#8b949e", textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 },
  cardValue: { fontSize: 28, fontWeight: 700 },
  progressBarOuter: {
    width: "100%", height: 8, background: "#21262d", borderRadius: 4, marginTop: 8, overflow: "hidden",
  },
  progressBarInner: { height: "100%", borderRadius: 4, transition: "width 0.5s ease" },
  tabs: { display: "flex", gap: 0, borderBottom: "1px solid #30363d", marginBottom: 24 },
  tab: {
    padding: "10px 20px", cursor: "pointer", fontSize: 14, fontWeight: 500,
    color: "#8b949e", borderBottom: "2px solid transparent", transition: "all 0.2s",
  },
  tabActive: { color: "#58a6ff", borderBottomColor: "#58a6ff" },
  panel: { background: "#161b22", borderRadius: 12, padding: 24, border: "1px solid #30363d" },
  pre: {
    background: "#0d1117", padding: 16, borderRadius: 8, overflow: "auto",
    fontSize: 13, lineHeight: 1.6, whiteSpace: "pre-wrap", maxHeight: 500,
  },
  finding: {
    background: "#1c1e26", borderRadius: 8, padding: "12px 16px", marginBottom: 8,
    borderLeft: "3px solid #f0883e",
  },
  pattern: {
    background: "#1c1e26", borderRadius: 8, padding: "12px 16px", marginBottom: 8,
    borderLeft: "3px solid #f85149",
  },
  badge: {
    display: "inline-block", padding: "2px 8px", borderRadius: 12, fontSize: 11,
    fontWeight: 600, marginLeft: 8,
  },
  diffGrid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 },
  diffCol: { minWidth: 0 },
  diffTitle: { fontSize: 14, fontWeight: 600, marginBottom: 8, color: "#58a6ff" },
  table: { width: "100%", borderCollapse: "collapse", marginTop: 16 },
  th: {
    textAlign: "left", padding: "10px 12px", borderBottom: "1px solid #30363d",
    fontSize: 12, color: "#8b949e", textTransform: "uppercase",
  },
  td: { padding: "10px 12px", borderBottom: "1px solid #21262d", fontSize: 14 },
  spinner: {
    display: "inline-block", width: 18, height: 18, border: "2px solid #30363d",
    borderTopColor: "#58a6ff", borderRadius: "50%", animation: "spin 0.8s linear infinite",
  },
  error: { color: "#f85149", background: "#1c1017", padding: 16, borderRadius: 8, marginBottom: 16 },
};

const verdictColors = {
  clean: "#3fb950", low_risk: "#9be54a", medium_risk: "#f0883e", high_risk: "#f85149",
};

const severityColors = { high: "#f85149", medium: "#f0883e", low: "#3fb950" };

function scoreColor(score) {
  if (score <= 2) return "#3fb950";
  if (score <= 5) return "#f0883e";
  return "#f85149";
}

function countLines(text) {
  if (!text) return 0;
  return text.split("\n").length;
}

// ── Components ──────────────────────────────────────────────────────────────

function MetricCards({ data }) {
  const score = data?.obfuscation?.obfuscation_score ?? "-";
  const patterns = data?.obfuscation?.suspicious_patterns?.length ?? "-";
  const tokens = data?.cost?.total_tokens ?? "-";
  const cost = data?.cost?.total_cost;
  const color = typeof score === "number" ? scoreColor(score) : "#8b949e";

  return (
    <div style={styles.cards}>
      <div style={styles.card}>
        <div style={styles.cardLabel}>Obfuscation Score</div>
        <div style={{ ...styles.cardValue, color }}>
          {typeof score === "number" ? `${score}/10` : score}
        </div>
        {typeof score === "number" && (
          <div style={styles.progressBarOuter}>
            <div style={{ ...styles.progressBarInner, width: `${score * 10}%`, background: color }} />
          </div>
        )}
      </div>
      <div style={styles.card}>
        <div style={styles.cardLabel}>Suspicious Patterns</div>
        <div style={{ ...styles.cardValue, color: "#f0883e" }}>{patterns}</div>
      </div>
      <div style={styles.card}>
        <div style={styles.cardLabel}>Total Tokens</div>
        <div style={{ ...styles.cardValue, color: "#58a6ff" }}>
          {typeof tokens === "number" ? tokens.toLocaleString() : tokens}
        </div>
      </div>
      <div style={styles.card}>
        <div style={styles.cardLabel}>Total Cost</div>
        <div style={{ ...styles.cardValue, color: "#d2a8ff" }}>
          {cost != null ? `$${cost.toFixed(4)}` : "-"}
        </div>
      </div>
    </div>
  );
}

function DetectionsTab({ obf }) {
  if (!obf) return <p style={{ color: "#8b949e" }}>No data yet.</p>;
  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", marginBottom: 16 }}>
        <span style={{ fontSize: 18, fontWeight: 700 }}>Verdict:</span>
        <span style={{
          ...styles.badge, background: verdictColors[obf.verdict] || "#8b949e",
          color: "#fff", fontSize: 14, padding: "4px 14px", marginLeft: 12,
        }}>{obf.verdict}</span>
      </div>
      <p style={{ marginBottom: 20, lineHeight: 1.6 }}>{obf.summary}</p>

      {obf.obfuscation_findings?.length > 0 && (
        <>
          <h3 style={{ fontSize: 15, marginBottom: 10, color: "#f0883e" }}>Obfuscation Findings</h3>
          {obf.obfuscation_findings.map((f, i) => (
            <div key={i} style={styles.finding}>
              <div style={{ display: "flex", alignItems: "center", marginBottom: 4 }}>
                <strong>{typeof f === "string" ? f : f.technique || "Finding"}</strong>
                {f.severity && (
                  <span style={{
                    ...styles.badge, background: severityColors[f.severity] || "#8b949e", color: "#fff",
                  }}>{f.severity}</span>
                )}
              </div>
              {f.description && <div style={{ fontSize: 13, color: "#c9d1d9" }}>{f.description}</div>}
            </div>
          ))}
        </>
      )}

      {obf.suspicious_patterns?.length > 0 && (
        <>
          <h3 style={{ fontSize: 15, marginTop: 20, marginBottom: 10, color: "#f85149" }}>Suspicious Patterns</h3>
          {obf.suspicious_patterns.map((p, i) => (
            <div key={i} style={styles.pattern}>
              <div style={{ display: "flex", alignItems: "center", marginBottom: 4 }}>
                <strong>{p.indicator || p.pattern || "Pattern"}</strong>
                {p.severity && (
                  <span style={{
                    ...styles.badge, background: severityColors[p.severity] || "#8b949e", color: "#fff",
                  }}>{p.severity}</span>
                )}
              </div>
              {p.description && <div style={{ fontSize: 13, color: "#c9d1d9" }}>{p.description}</div>}
            </div>
          ))}
        </>
      )}

      {(!obf.obfuscation_findings?.length && !obf.suspicious_patterns?.length) && (
        <p style={{ color: "#3fb950", marginTop: 12 }}>No obfuscation patterns detected.</p>
      )}
    </div>
  );
}

function BenchmarkTab({ data }) {
  if (!data) return <p style={{ color: "#8b949e" }}>No data yet.</p>;
  const { obfuscation, vanilla, cost, raw } = data;
  const obfText = raw.obfuscation.content[0].text;
  const vanText = raw.vanilla.content[0].text;
  const obfCost = cost.obfuscation.input_cost + cost.obfuscation.output_cost;
  const vanCost = cost.vanilla.input_cost + cost.vanilla.output_cost;

  return (
    <div>
      <div style={styles.diffGrid}>
        <div style={styles.diffCol}>
          <div style={styles.diffTitle}>Haiku Agent Prompt</div>
          <pre style={styles.pre}>{obfText}</pre>
        </div>
        <div style={styles.diffCol}>
          <div style={styles.diffTitle}>Vanilla Prompt</div>
          <pre style={styles.pre}>{vanText}</pre>
        </div>
      </div>
      <table style={styles.table}>
        <thead>
          <tr>
            <th style={styles.th}>Metric</th>
            <th style={styles.th}>Haiku Agent</th>
            <th style={styles.th}>Vanilla Prompt</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style={styles.td}>Input Tokens</td>
            <td style={styles.td}>{cost.obfuscation.input_tokens.toLocaleString()}</td>
            <td style={styles.td}>{cost.vanilla.input_tokens.toLocaleString()}</td>
          </tr>
          <tr>
            <td style={styles.td}>Output Tokens</td>
            <td style={styles.td}>{cost.obfuscation.output_tokens.toLocaleString()}</td>
            <td style={styles.td}>{cost.vanilla.output_tokens.toLocaleString()}</td>
          </tr>
          <tr>
            <td style={styles.td}>Response Lines</td>
            <td style={styles.td}>{countLines(obfText)}</td>
            <td style={styles.td}>{countLines(vanText)}</td>
          </tr>
          <tr>
            <td style={styles.td}>Structured Output</td>
            <td style={styles.td}><span style={{ color: "#3fb950" }}>Yes (JSON)</span></td>
            <td style={styles.td}><span style={{ color: "#f85149" }}>No (free text)</span></td>
          </tr>
          <tr>
            <td style={styles.td}>Obfuscation Score</td>
            <td style={styles.td}>{obfuscation.obfuscation_score}/10</td>
            <td style={styles.td}>N/A</td>
          </tr>
          <tr>
            <td style={styles.td}>Cost</td>
            <td style={styles.td}>${obfCost.toFixed(4)}</td>
            <td style={styles.td}>${vanCost.toFixed(4)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function CostTab({ cost }) {
  const chartRef = useRef(null);
  const chartInstance = useRef(null);

  useEffect(() => {
    if (!cost || !chartRef.current) return;
    if (chartInstance.current) chartInstance.current.destroy();

    // Convert to micro-dollars for chart display
    const obfInputMicro = cost.obfuscation.input_cost * 1_000_000;
    const obfOutputMicro = cost.obfuscation.output_cost * 1_000_000;
    const vanInputMicro = cost.vanilla.input_cost * 1_000_000;
    const vanOutputMicro = cost.vanilla.output_cost * 1_000_000;

    const ctx = chartRef.current.getContext("2d");
    chartInstance.current = new window.Chart(ctx, {
      type: "bar",
      data: {
        labels: ["Haiku Agent", "Vanilla Prompt"],
        datasets: [
          {
            label: "Input Tokens",
            data: [cost.obfuscation.input_tokens, cost.vanilla.input_tokens],
            backgroundColor: "#58a6ff",
            yAxisID: "y",
          },
          {
            label: "Output Tokens",
            data: [cost.obfuscation.output_tokens, cost.vanilla.output_tokens],
            backgroundColor: "#3fb950",
            yAxisID: "y",
          },
          {
            label: "Cost (micro-dollars)",
            data: [obfInputMicro + obfOutputMicro, vanInputMicro + vanOutputMicro],
            backgroundColor: "#d2a8ff",
            yAxisID: "y1",
          },
        ],
      },
      options: {
        responsive: true,
        plugins: {
          legend: { labels: { color: "#e1e4e8" } },
          title: { display: true, text: "Cost Breakdown: Haiku Agent vs Vanilla Prompt", color: "#e1e4e8" },
        },
        scales: {
          x: { ticks: { color: "#8b949e" }, grid: { color: "#21262d" } },
          y: {
            position: "left",
            title: { display: true, text: "Tokens", color: "#8b949e" },
            ticks: { color: "#8b949e" },
            grid: { color: "#21262d" },
          },
          y1: {
            position: "right",
            title: { display: true, text: "Cost (micro-dollars)", color: "#8b949e" },
            ticks: { color: "#8b949e", callback: (v) => v.toFixed(1) + " \u00b5$" },
            grid: { drawOnChartArea: false },
          },
        },
      },
    });
    return () => { if (chartInstance.current) chartInstance.current.destroy(); };
  }, [cost]);

  if (!cost) return <p style={{ color: "#8b949e" }}>No data yet.</p>;
  return (
    <div>
      <canvas ref={chartRef} height="120"></canvas>
      <table style={styles.table}>
        <thead>
          <tr>
            <th style={styles.th}>Metric</th>
            <th style={styles.th}>Haiku Agent</th>
            <th style={styles.th}>Vanilla Prompt</th>
            <th style={styles.th}>Total</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style={styles.td}>Input Tokens</td>
            <td style={styles.td}>{cost.obfuscation.input_tokens.toLocaleString()}</td>
            <td style={styles.td}>{cost.vanilla.input_tokens.toLocaleString()}</td>
            <td style={styles.td}>{cost.total_input_tokens.toLocaleString()}</td>
          </tr>
          <tr>
            <td style={styles.td}>Output Tokens</td>
            <td style={styles.td}>{cost.obfuscation.output_tokens.toLocaleString()}</td>
            <td style={styles.td}>{cost.vanilla.output_tokens.toLocaleString()}</td>
            <td style={styles.td}>{cost.total_output_tokens.toLocaleString()}</td>
          </tr>
          <tr>
            <td style={styles.td}>Input Cost</td>
            <td style={styles.td}>${cost.obfuscation.input_cost.toFixed(4)}</td>
            <td style={styles.td}>${cost.vanilla.input_cost.toFixed(4)}</td>
            <td style={styles.td}>${(cost.obfuscation.input_cost + cost.vanilla.input_cost).toFixed(4)}</td>
          </tr>
          <tr>
            <td style={styles.td}>Output Cost</td>
            <td style={styles.td}>${cost.obfuscation.output_cost.toFixed(4)}</td>
            <td style={styles.td}>${cost.vanilla.output_cost.toFixed(4)}</td>
            <td style={styles.td}>${(cost.obfuscation.output_cost + cost.vanilla.output_cost).toFixed(4)}</td>
          </tr>
          <tr>
            <td style={{ ...styles.td, fontWeight: 700 }}>Total Cost</td>
            <td style={{ ...styles.td, fontWeight: 700 }}>
              ${(cost.obfuscation.input_cost + cost.obfuscation.output_cost).toFixed(4)}
            </td>
            <td style={{ ...styles.td, fontWeight: 700 }}>
              ${(cost.vanilla.input_cost + cost.vanilla.output_cost).toFixed(4)}
            </td>
            <td style={{ ...styles.td, fontWeight: 700, color: "#d2a8ff" }}>
              ${cost.total_cost.toFixed(4)}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function RawTab({ raw }) {
  if (!raw) return <p style={{ color: "#8b949e" }}>No data yet.</p>;
  return (
    <div style={styles.diffGrid}>
      <div style={styles.diffCol}>
        <div style={styles.diffTitle}>Haiku Agent - Full API Response</div>
        <pre style={styles.pre}>{JSON.stringify(raw.obfuscation, null, 2)}</pre>
      </div>
      <div style={styles.diffCol}>
        <div style={styles.diffTitle}>Vanilla Prompt - Full API Response</div>
        <pre style={styles.pre}>{JSON.stringify(raw.vanilla, null, 2)}</pre>
      </div>
    </div>
  );
}

function generatePDF(data, repoUrl) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const W = 210;
  const M = 18; // margin
  const CW = W - M * 2; // content width
  let y = 0;

  const font = "helvetica"; // clean, readable sans-serif
  const bodySize = 10;
  const smallSize = 9;
  const lineH = 5.5;
  const paraH = 4.8;

  const newPage = () => { doc.addPage(); y = 22; drawPageBorder(); };
  const check = (need) => { if (y + need > 272) newPage(); };

  const drawPageBorder = () => {
    doc.setDrawColor(200, 210, 225);
    doc.setLineWidth(0.3);
    doc.rect(10, 10, 190, 277);
  };

  // Body text — wraps automatically, returns new y
  const writeBody = (text, opts = {}) => {
    const { size = bodySize, bold = false, color = [50, 50, 50], indent = 0, mono = false } = opts;
    doc.setFontSize(size);
    doc.setFont(mono ? "courier" : font, bold ? "bold" : "normal");
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(String(text), CW - indent);
    for (const line of lines) {
      check(lineH);
      doc.text(line, M + indent, y);
      y += mono ? paraH : lineH;
    }
  };

  // Section header with accent bar
  const section = (title) => {
    check(18);
    y += 6;
    doc.setFillColor(37, 99, 195);
    doc.roundedRect(M, y - 5, CW, 10, 1.5, 1.5, "F");
    doc.setFontSize(13);
    doc.setFont(font, "bold");
    doc.setTextColor(255, 255, 255);
    doc.text(title, M + 5, y + 1.5);
    y += 12;
  };

  // Sub-header
  const subheader = (title, color = [50, 50, 50]) => {
    check(10);
    y += 3;
    doc.setFontSize(11);
    doc.setFont(font, "bold");
    doc.setTextColor(...color);
    doc.text(title, M, y);
    y += 7;
  };

  // Label: Value row
  const kvRow = (label, value) => {
    check(7);
    doc.setFontSize(bodySize);
    doc.setFont(font, "bold");
    doc.setTextColor(90, 90, 90);
    doc.text(label, M + 2, y);
    doc.setFont(font, "normal");
    doc.setTextColor(30, 30, 30);
    doc.text(String(value), M + 52, y);
    y += 7;
  };

  // Table helper
  const drawTable = (headers, rows, colWidths) => {
    const rowH = 8;
    const totalW = colWidths.reduce((a, b) => a + b, 0);

    // Header row
    check(rowH + 2);
    doc.setFillColor(37, 99, 195);
    doc.roundedRect(M, y - 5, totalW, rowH, 1, 1, "F");
    doc.setFontSize(smallSize);
    doc.setFont(font, "bold");
    doc.setTextColor(255, 255, 255);
    let cx = M + 4;
    headers.forEach((h, i) => { doc.text(h, cx, y); cx += colWidths[i]; });
    y += rowH;

    // Data rows
    rows.forEach((row, ri) => {
      check(rowH);
      if (ri % 2 === 0) {
        doc.setFillColor(240, 244, 250);
        doc.rect(M, y - 5, totalW, rowH, "F");
      }
      doc.setFontSize(smallSize);
      doc.setFont(font, "normal");
      doc.setTextColor(40, 40, 40);
      cx = M + 4;
      row.forEach((cell, i) => {
        if (i === row.length - 1 && ri === rows.length - 1) {
          doc.setFont(font, "bold");
          doc.setTextColor(37, 99, 195);
        }
        doc.text(String(cell), cx, y);
        cx += colWidths[i];
      });
      y += rowH;
    });
    y += 3;
  };

  // Divider line
  const divider = () => {
    y += 2;
    doc.setDrawColor(210, 215, 225);
    doc.setLineWidth(0.2);
    doc.line(M, y, M + CW, y);
    y += 4;
  };

  // ═══════════════════════════════════════════════════════════════
  // PAGE 1 — COVER HEADER
  // ═══════════════════════════════════════════════════════════════
  drawPageBorder();
  doc.setFillColor(20, 30, 48);
  doc.rect(10, 10, 190, 42, "F");

  doc.setFontSize(24);
  doc.setFont(font, "bold");
  doc.setTextColor(255, 255, 255);
  doc.text("Obfuscation Detection Report", W / 2, 28, { align: "center" });

  doc.setFontSize(11);
  doc.setFont(font, "normal");
  doc.setTextColor(170, 185, 210);
  doc.text(repoUrl || "N/A", W / 2, 37, { align: "center" });

  doc.setFontSize(9);
  doc.setTextColor(130, 145, 170);
  doc.text("Generated: " + new Date().toLocaleString(), W / 2, 45, { align: "center" });

  y = 62;

  // ═══════════════════════════════════════════════════════════════
  // METRICS SUMMARY
  // ═══════════════════════════════════════════════════════════════
  const obf = data.obfuscation;
  const cost = data.cost;

  section("METRICS SUMMARY");
  kvRow("Obfuscation Score", (obf.obfuscation_score ?? "N/A") + " / 10");
  kvRow("Verdict", (obf.verdict || "N/A").toUpperCase());
  kvRow("Suspicious Patterns", obf.suspicious_patterns?.length ?? 0);
  kvRow("Total Tokens", (cost.total_tokens ?? 0).toLocaleString());
  kvRow("Total Cost", "$" + (cost.total_cost ?? 0).toFixed(4));
  kvRow("Files Analyzed", (data.files || []).join(", "));

  // ═══════════════════════════════════════════════════════════════
  // DETECTIONS
  // ═══════════════════════════════════════════════════════════════
  section("DETECTIONS");

  subheader("Summary");
  writeBody(obf.summary || "No summary available.");
  y += 3;

  if (obf.obfuscation_findings?.length > 0) {
    subheader("Obfuscation Findings", [210, 120, 30]);
    obf.obfuscation_findings.forEach((f, i) => {
      if (typeof f === "string") {
        writeBody(`${i + 1}.  ${f}`, { indent: 3 });
      } else {
        const sev = (f.severity || "unknown").toUpperCase();
        writeBody(`${i + 1}.  [${sev}]  ${f.technique || "Finding"}`, { bold: true, indent: 3 });
        if (f.description) writeBody(f.description, { size: smallSize, color: [80, 80, 80], indent: 10 });
      }
      y += 2;
    });
  }

  if (obf.suspicious_patterns?.length > 0) {
    subheader("Suspicious Patterns", [200, 60, 50]);
    obf.suspicious_patterns.forEach((p, i) => {
      const sev = (p.severity || "unknown").toUpperCase();
      writeBody(`${i + 1}.  [${sev}]  ${p.indicator || p.pattern || "Pattern"}`, { bold: true, indent: 3 });
      if (p.description) writeBody(p.description, { size: smallSize, color: [80, 80, 80], indent: 10 });
      y += 2;
    });
  }

  if (!obf.obfuscation_findings?.length && !obf.suspicious_patterns?.length) {
    writeBody("No obfuscation patterns detected.", { color: [40, 160, 70] });
  }

  // ═══════════════════════════════════════════════════════════════
  // BENCHMARK COMPARISON
  // ═══════════════════════════════════════════════════════════════
  const obfText = data.raw.obfuscation.content[0].text;
  const vanText = data.raw.vanilla.content[0].text;

  section("BENCHMARK COMPARISON");
  drawTable(
    ["Metric", "Haiku Agent", "Vanilla Prompt"],
    [
      ["Input Tokens", cost.obfuscation.input_tokens.toLocaleString(), cost.vanilla.input_tokens.toLocaleString()],
      ["Output Tokens", cost.obfuscation.output_tokens.toLocaleString(), cost.vanilla.output_tokens.toLocaleString()],
      ["Response Lines", String(obfText.split("\n").length), String(vanText.split("\n").length)],
      ["Structured Output", "Yes (JSON)", "No (free text)"],
      ["Obfuscation Score", (obf.obfuscation_score ?? "N/A") + "/10", "N/A"],
      ["Cost", "$" + (cost.obfuscation.input_cost + cost.obfuscation.output_cost).toFixed(4),
               "$" + (cost.vanilla.input_cost + cost.vanilla.output_cost).toFixed(4)],
    ],
    [62, 56, 56]
  );

  // ═══════════════════════════════════════════════════════════════
  // COST BREAKDOWN
  // ═══════════════════════════════════════════════════════════════
  section("COST BREAKDOWN");
  drawTable(
    ["Metric", "Haiku Agent", "Vanilla Prompt", "Total"],
    [
      ["Input Tokens", cost.obfuscation.input_tokens.toLocaleString(), cost.vanilla.input_tokens.toLocaleString(), cost.total_input_tokens.toLocaleString()],
      ["Output Tokens", cost.obfuscation.output_tokens.toLocaleString(), cost.vanilla.output_tokens.toLocaleString(), cost.total_output_tokens.toLocaleString()],
      ["Input Cost", "$" + cost.obfuscation.input_cost.toFixed(4), "$" + cost.vanilla.input_cost.toFixed(4), "$" + (cost.obfuscation.input_cost + cost.vanilla.input_cost).toFixed(4)],
      ["Output Cost", "$" + cost.obfuscation.output_cost.toFixed(4), "$" + cost.vanilla.output_cost.toFixed(4), "$" + (cost.obfuscation.output_cost + cost.vanilla.output_cost).toFixed(4)],
      ["Total Cost", "$" + (cost.obfuscation.input_cost + cost.obfuscation.output_cost).toFixed(4),
                     "$" + (cost.vanilla.input_cost + cost.vanilla.output_cost).toFixed(4),
                     "$" + cost.total_cost.toFixed(4)],
    ],
    [42, 40, 42, 42]
  );

  // ═══════════════════════════════════════════════════════════════
  // SYSTEM PROMPTS
  // ═══════════════════════════════════════════════════════════════
  section("SYSTEM PROMPTS USED");

  subheader("Haiku Agent System Prompt", [37, 99, 195]);
  doc.setFillColor(245, 247, 252);
  check(10);
  const haikuLines = doc.splitTextToSize(data.prompts.obfuscation, CW - 10);
  const haikuBlockH = haikuLines.length * paraH + 6;
  check(haikuBlockH);
  doc.roundedRect(M, y - 4, CW, haikuBlockH, 1.5, 1.5, "F");
  doc.setDrawColor(37, 99, 195);
  doc.setLineWidth(0.5);
  doc.line(M, y - 4, M, y - 4 + haikuBlockH);
  writeBody(data.prompts.obfuscation, { size: 8.5, mono: true, indent: 4, color: [40, 40, 50] });
  y += 5;

  subheader("Vanilla Prompt", [37, 99, 195]);
  doc.setFillColor(245, 247, 252);
  check(14);
  doc.roundedRect(M, y - 4, CW, 12, 1.5, 1.5, "F");
  doc.setDrawColor(37, 99, 195);
  doc.setLineWidth(0.5);
  doc.line(M, y - 4, M, y - 4 + 12);
  writeBody(data.prompts.vanilla, { size: 8.5, mono: true, indent: 4, color: [40, 40, 50] });
  y += 5;

  // ═══════════════════════════════════════════════════════════════
  // RAW RESPONSES
  // ═══════════════════════════════════════════════════════════════
  section("RAW API RESPONSES");

  subheader("Haiku Agent Response", [37, 99, 195]);
  writeBody(obfText, { size: 8.5, mono: true, indent: 2, color: [50, 50, 60] });
  y += 4;

  divider();

  subheader("Vanilla Prompt Response", [37, 99, 195]);
  writeBody(vanText, { size: 8.5, mono: true, indent: 2, color: [50, 50, 60] });

  // ═══════════════════════════════════════════════════════════════
  // FOOTERS
  // ═══════════════════════════════════════════════════════════════
  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    if (i > 1) drawPageBorder();
    // Footer bar
    doc.setFillColor(20, 30, 48);
    doc.rect(10, 282, 190, 5, "F");
    doc.setFontSize(7.5);
    doc.setFont(font, "normal");
    doc.setTextColor(170, 185, 210);
    doc.text("Obfuscation Detection Agent Report", M, 286);
    doc.text(`Page ${i} of ${pageCount}`, W - M, 286, { align: "right" });
    doc.text(new Date().toLocaleString(), W / 2, 286, { align: "center" });
  }

  doc.save("obfuscation-report.pdf");
}

function LoginScreen({ onLogin }) {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState(null);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!pw.trim() || loading) return;
    setLoading(true);
    setErr(null);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: pw }),
      });
      if (!res.ok) throw new Error("Invalid password");
      onLogin(pw);
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "80vh" }}>
      <div style={{ background: "#161b22", borderRadius: 16, padding: 40, border: "1px solid #30363d", width: 400, textAlign: "center" }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, color: "#58a6ff", marginBottom: 8 }}>Obfuscation Detection Agent</h1>
        <p style={{ fontSize: 13, color: "#8b949e", marginBottom: 28 }}>Enter password to access</p>
        {err && <div style={{ ...styles.error, marginBottom: 16 }}>{err}</div>}
        <input
          type="password"
          style={{ ...styles.input, width: "100%", marginBottom: 16, textAlign: "center", fontSize: 16 }}
          placeholder="Password"
          value={pw}
          onChange={(e) => setPw(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          autoFocus
        />
        <button
          style={{ ...styles.btn, width: "100%", ...(loading ? styles.btnDisabled : {}) }}
          onClick={submit}
          disabled={loading}
        >
          {loading ? "Verifying..." : "Enter"}
        </button>
      </div>
    </div>
  );
}

function App() {
  const [password, setPassword] = useState(null);
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [data, setData] = useState(null);
  const [tab, setTab] = useState("detections");

  if (!password) {
    return (
      <div>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        <LoginScreen onLogin={(pw) => setPassword(pw)} />
      </div>
    );
  }

  const analyze = async () => {
    if (!url.trim() || loading) return;
    setLoading(true);
    setError(null);
    setData(null);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ repoUrl: url.trim(), password }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Analysis failed");
      setData(json);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const tabNames = [
    ["detections", "Detections"],
    ["benchmark", "Benchmark"],
    ["cost", "Cost Breakdown"],
    ["raw", "Raw Responses"],
  ];

  return (
    <div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      <div style={styles.header}>
        <h1 style={styles.title}>Obfuscation Detection Agent</h1>
        <p style={styles.subtitle}>
          Analyze GitHub repos for obfuscated or suspicious code using dual-prompt AI analysis
        </p>
      </div>

      <div style={styles.inputRow}>
        <input
          style={styles.input}
          placeholder="Enter a public GitHub repo URL (e.g. https://github.com/user/repo)"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && analyze()}
        />
        <button
          style={{ ...styles.btn, ...(loading ? styles.btnDisabled : {}) }}
          onClick={analyze}
          disabled={loading}
        >
          {loading ? <><span style={styles.spinner}></span> Analyzing...</> : "Analyze"}
        </button>
        {data && (
          <button
            style={{ ...styles.btn, background: "#6e40c9" }}
            onClick={() => generatePDF(data, url)}
          >
            Download PDF
          </button>
        )}
      </div>

      {error && <div style={styles.error}>{error}</div>}

      {data?.files && (
        <div style={styles.fileList}>
          {data.files.map((f) => <span key={f} style={styles.fileTag}>{f}</span>)}
        </div>
      )}

      <MetricCards data={data} />

      <div style={styles.tabs}>
        {tabNames.map(([key, label]) => (
          <div
            key={key}
            style={{ ...styles.tab, ...(tab === key ? styles.tabActive : {}) }}
            onClick={() => setTab(key)}
          >
            {label}
          </div>
        ))}
      </div>

      <div style={styles.panel}>
        {tab === "detections" && <DetectionsTab obf={data?.obfuscation} />}
        {tab === "benchmark" && <BenchmarkTab data={data} />}
        {tab === "cost" && <CostTab cost={data?.cost} />}
        {tab === "raw" && <RawTab raw={data?.raw} />}
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
