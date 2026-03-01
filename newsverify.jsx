import { useState, useRef, useCallback } from "react";

const VERDICT_CONFIG = {
  REAL: {
    label: "VERIFIED REAL",
    color: "#16a34a",
    bg: "#f0fdf4",
    border: "#16a34a",
    icon: "✓",
    tagline: "Sources confirm this news is credible",
  },
  FAKE: {
    label: "LIKELY FAKE",
    color: "#dc2626",
    bg: "#fef2f2",
    border: "#dc2626",
    icon: "✗",
    tagline: "Multiple red flags detected — likely misinformation",
  },
  AI_GENERATED: {
    label: "AI GENERATED",
    color: "#7c3aed",
    bg: "#faf5ff",
    border: "#7c3aed",
    icon: "⚡",
    tagline: "Strong indicators of AI-generated content detected",
  },
  UNVERIFIED: {
    label: "UNVERIFIED",
    color: "#d97706",
    bg: "#fffbeb",
    border: "#d97706",
    icon: "?",
    tagline: "Insufficient evidence to confirm or deny",
  },
  MIXED: {
    label: "MIXED / MISLEADING",
    color: "#ea580c",
    bg: "#fff7ed",
    border: "#ea580c",
    icon: "≈",
    tagline: "Contains both true and false elements — context matters",
  },
};

const SYSTEM_PROMPT = `You are VeritasAI, an elite news verification and fact-checking system used by professional journalists. Your job is to analyze news content — whether text or images — and determine its credibility with extreme precision.

For every claim, you:
1. Search for corroborating or contradicting sources
2. Look for known misinformation patterns
3. Detect AI-generated writing patterns (repetitive phrasing, unnatural specificity, lack of named sources, etc.)
4. Check for manipulated images or suspicious metadata claims
5. Cross-reference dates, names, quotes, and statistics

Always respond in this EXACT JSON format (no markdown, no code blocks, raw JSON only):
{
  "verdict": "REAL" | "FAKE" | "AI_GENERATED" | "UNVERIFIED" | "MIXED",
  "confidence": 0-100,
  "headline_summary": "One sentence summary of what was analyzed",
  "key_findings": ["finding 1", "finding 2", "finding 3"],
  "red_flags": ["flag 1", "flag 2"] (empty array if none),
  "verified_facts": ["fact 1"] (facts confirmed by sources),
  "sources_checked": ["source name / URL snippet"],
  "ai_indicators": ["indicator 1"] (empty if none),
  "recommendation": "Brief advice for the reader",
  "detailed_analysis": "2-3 paragraph detailed breakdown"
}

Be thorough, accurate, and cite real sources. Use web search to verify claims in real time.`;

export default function NewsVerifier() {
  const [inputText, setInputText] = useState("");
  const [imageData, setImageData] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState("text");
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef(null);

  const handleImageUpload = useCallback((file) => {
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const base64 = e.target.result.split(",")[1];
      setImageData({ base64, mediaType: file.type });
      setImagePreview(e.target.result);
    };
    reader.readAsDataURL(file);
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    handleImageUpload(file);
  }, [handleImageUpload]);

  const verify = async () => {
    if (!inputText.trim() && !imageData) return;
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const userContent = [];

      if (imageData) {
        userContent.push({
          type: "image",
          source: { type: "base64", media_type: imageData.mediaType, data: imageData.base64 },
        });
        userContent.push({
          type: "text",
          text: inputText.trim()
            ? `Analyze this news screenshot/image AND the following text together: "${inputText}"\n\nVerify all claims using web search. Return JSON only.`
            : "Analyze this news screenshot/image. Extract all text, headlines, claims and dates visible. Verify each claim using web search. Return JSON only.",
        });
      } else {
        userContent.push({
          type: "text",
          text: `Verify this news content using web search and real-time sources:\n\n"${inputText}"\n\nReturn JSON only.`,
        });
      }

      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: SYSTEM_PROMPT,
          tools: [{ type: "web_search_20250305", name: "web_search" }],
          messages: [{ role: "user", content: userContent }],
        }),
      });

      const data = await response.json();
      const fullText = data.content
        .filter((b) => b.type === "text")
        .map((b) => b.text)
        .join("");

      const jsonMatch = fullText.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error("Could not parse verification result");
      const parsed = JSON.parse(jsonMatch[0]);
      setResult(parsed);
    } catch (err) {
      setError("Verification failed: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const verdict = result ? VERDICT_CONFIG[result.verdict] || VERDICT_CONFIG.UNVERIFIED : null;

  return (
    <div style={{ fontFamily: "'Georgia', 'Times New Roman', serif", background: "#f5f0e8", minHeight: "100vh" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,700;0,900;1,400;1,700&family=Source+Serif+4:ital,wght@0,300;0,400;0,600;1,300;1,400&family=IBM+Plex+Mono:wght@400;500&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #f5f0e8; }
        .masthead { background: #0f0f0f; color: #f5f0e8; padding: 0; }
        .masthead-top { border-bottom: 1px solid #333; padding: 8px 40px; display: flex; justify-content: space-between; align-items: center; font-family: 'IBM Plex Mono', monospace; font-size: 11px; color: #888; }
        .masthead-main { padding: 24px 40px 20px; text-align: center; border-bottom: 3px double #c41e1e; }
        .masthead-title { font-family: 'Playfair Display', serif; font-size: clamp(36px, 6vw, 72px); font-weight: 900; letter-spacing: -1px; color: #f5f0e8; line-height: 1; }
        .masthead-title span { color: #c41e1e; }
        .masthead-subtitle { font-family: 'IBM Plex Mono', monospace; font-size: 11px; letter-spacing: 4px; text-transform: uppercase; color: #888; margin-top: 8px; }
        .masthead-tagline { font-family: 'Source Serif 4', serif; font-style: italic; font-size: 15px; color: #aaa; margin-top: 6px; }
        .nav-strip { background: #c41e1e; padding: 0 40px; display: flex; gap: 0; }
        .nav-item { font-family: 'IBM Plex Mono', monospace; font-size: 11px; text-transform: uppercase; letter-spacing: 2px; color: #fff; padding: 10px 16px; cursor: pointer; border-right: 1px solid #a01818; transition: background 0.2s; }
        .nav-item:hover, .nav-item.active { background: #0f0f0f; }
        .container { max-width: 900px; margin: 0 auto; padding: 40px 20px; }
        .section-rule { display: flex; align-items: center; gap: 12px; margin-bottom: 24px; }
        .section-rule-line { flex: 1; height: 1px; background: #0f0f0f; }
        .section-rule-text { font-family: 'IBM Plex Mono', monospace; font-size: 10px; text-transform: uppercase; letter-spacing: 3px; color: #0f0f0f; white-space: nowrap; }
        .verification-box { background: #fff; border: 1px solid #c8c0b0; padding: 32px; margin-bottom: 24px; }
        .tab-row { display: flex; gap: 0; margin-bottom: 24px; border-bottom: 2px solid #0f0f0f; }
        .tab { font-family: 'IBM Plex Mono', monospace; font-size: 11px; letter-spacing: 2px; text-transform: uppercase; padding: 10px 20px; cursor: pointer; background: transparent; border: none; color: #666; border-bottom: 3px solid transparent; margin-bottom: -2px; transition: all 0.2s; }
        .tab.active { color: #0f0f0f; border-bottom-color: #c41e1e; background: #f5f0e8; }
        .tab:hover { color: #0f0f0f; }
        textarea { width: 100%; border: 1px solid #c8c0b0; background: #faf8f4; padding: 16px; font-family: 'Source Serif 4', serif; font-size: 15px; line-height: 1.7; color: #0f0f0f; resize: vertical; min-height: 140px; outline: none; transition: border-color 0.2s; }
        textarea:focus { border-color: #0f0f0f; }
        textarea::placeholder { color: #aaa; font-style: italic; }
        .drop-zone { border: 2px dashed #c8c0b0; background: #faf8f4; padding: 40px; text-align: center; cursor: pointer; transition: all 0.2s; min-height: 160px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; }
        .drop-zone.active { border-color: #c41e1e; background: #fff8f8; }
        .drop-zone:hover { border-color: #888; }
        .drop-zone-icon { font-size: 36px; opacity: 0.5; }
        .drop-zone-text { font-family: 'Source Serif 4', serif; font-style: italic; color: #888; font-size: 15px; }
        .drop-zone-sub { font-family: 'IBM Plex Mono', monospace; font-size: 10px; letter-spacing: 2px; text-transform: uppercase; color: #aaa; }
        .image-preview { max-width: 100%; max-height: 280px; border: 1px solid #c8c0b0; display: block; margin: 0 auto 12px; }
        .verify-btn { background: #0f0f0f; color: #f5f0e8; border: none; padding: 14px 40px; font-family: 'IBM Plex Mono', monospace; font-size: 12px; letter-spacing: 3px; text-transform: uppercase; cursor: pointer; transition: all 0.2s; width: 100%; margin-top: 16px; }
        .verify-btn:hover:not(:disabled) { background: #c41e1e; }
        .verify-btn:disabled { opacity: 0.5; cursor: not-allowed; }
        .loading-state { text-align: center; padding: 48px; }
        .loading-spinner { width: 40px; height: 40px; border: 3px solid #e0d8cc; border-top-color: #c41e1e; border-radius: 50%; animation: spin 0.8s linear infinite; margin: 0 auto 20px; }
        @keyframes spin { to { transform: rotate(360deg); } }
        .loading-text { font-family: 'Source Serif 4', serif; font-style: italic; color: #888; font-size: 15px; }
        .loading-sub { font-family: 'IBM Plex Mono', monospace; font-size: 10px; letter-spacing: 2px; text-transform: uppercase; color: #bbb; margin-top: 8px; }
        .result-card { border: 2px solid; padding: 32px; margin-bottom: 24px; animation: fadeIn 0.5s ease; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: translateY(0); } }
        .verdict-header { display: flex; align-items: flex-start; gap: 20px; margin-bottom: 20px; }
        .verdict-icon { width: 56px; height: 56px; border: 3px solid currentColor; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 22px; font-weight: 900; flex-shrink: 0; font-family: 'IBM Plex Mono', monospace; }
        .verdict-label { font-family: 'IBM Plex Mono', monospace; font-size: 11px; letter-spacing: 4px; text-transform: uppercase; margin-bottom: 4px; }
        .verdict-headline { font-family: 'Playfair Display', serif; font-size: 22px; font-weight: 700; color: #0f0f0f; line-height: 1.3; }
        .verdict-tagline { font-family: 'Source Serif 4', serif; font-style: italic; color: #666; margin-top: 4px; font-size: 14px; }
        .confidence-bar { margin: 20px 0; }
        .confidence-label { font-family: 'IBM Plex Mono', monospace; font-size: 10px; letter-spacing: 2px; text-transform: uppercase; color: #888; margin-bottom: 6px; display: flex; justify-content: space-between; }
        .confidence-track { height: 6px; background: #e0d8cc; width: 100%; }
        .confidence-fill { height: 100%; transition: width 1s ease; }
        .divider { border: none; border-top: 1px solid #e0d8cc; margin: 24px 0; }
        .findings-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
        @media (max-width: 600px) { .findings-grid { grid-template-columns: 1fr; } }
        .findings-section h3 { font-family: 'IBM Plex Mono', monospace; font-size: 10px; letter-spacing: 3px; text-transform: uppercase; color: #888; margin-bottom: 12px; padding-bottom: 6px; border-bottom: 1px solid #e0d8cc; }
        .finding-item { font-family: 'Source Serif 4', serif; font-size: 14px; color: #333; line-height: 1.6; padding: 6px 0 6px 16px; border-left: 2px solid #e0d8cc; margin-bottom: 8px; }
        .finding-item.red { border-left-color: #dc2626; color: #991b1b; }
        .finding-item.green { border-left-color: #16a34a; color: #166534; }
        .finding-item.purple { border-left-color: #7c3aed; color: #5b21b6; }
        .sources-list { display: flex; flex-wrap: wrap; gap: 8px; }
        .source-chip { font-family: 'IBM Plex Mono', monospace; font-size: 10px; letter-spacing: 1px; background: #f5f0e8; border: 1px solid #c8c0b0; padding: 4px 10px; color: #444; }
        .analysis-text { font-family: 'Source Serif 4', serif; font-size: 15px; line-height: 1.8; color: #333; }
        .recommendation-box { background: #0f0f0f; color: #f5f0e8; padding: 16px 20px; margin-top: 20px; display: flex; gap: 12px; align-items: flex-start; }
        .rec-label { font-family: 'IBM Plex Mono', monospace; font-size: 10px; letter-spacing: 2px; text-transform: uppercase; color: #888; flex-shrink: 0; padding-top: 2px; }
        .rec-text { font-family: 'Source Serif 4', serif; font-size: 14px; color: #e0d8cc; line-height: 1.6; }
        .error-box { background: #fef2f2; border: 1px solid #fca5a5; padding: 20px; color: #991b1b; font-family: 'Source Serif 4', serif; font-size: 14px; }
        .how-it-works { background: #0f0f0f; color: #f5f0e8; padding: 32px; margin-top: 40px; }
        .hiw-title { font-family: 'Playfair Display', serif; font-size: 20px; font-weight: 700; margin-bottom: 20px; color: #f5f0e8; }
        .hiw-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 20px; }
        .hiw-item { border-top: 2px solid #c41e1e; padding-top: 12px; }
        .hiw-num { font-family: 'IBM Plex Mono', monospace; font-size: 28px; font-weight: 500; color: #c41e1e; }
        .hiw-label { font-family: 'Playfair Display', serif; font-size: 14px; font-weight: 700; color: #f5f0e8; margin: 6px 0 4px; }
        .hiw-desc { font-family: 'Source Serif 4', serif; font-size: 13px; color: #888; line-height: 1.6; }
        .footer { background: #0f0f0f; border-top: 3px double #c41e1e; padding: 20px 40px; text-align: center; margin-top: 60px; }
        .footer-text { font-family: 'IBM Plex Mono', monospace; font-size: 10px; letter-spacing: 2px; text-transform: uppercase; color: #555; }
        .clear-btn { background: transparent; border: 1px solid #c8c0b0; padding: 8px 16px; font-family: 'IBM Plex Mono', monospace; font-size: 10px; letter-spacing: 2px; text-transform: uppercase; cursor: pointer; color: #888; margin-left: auto; display: block; margin-top: 8px; transition: all 0.2s; }
        .clear-btn:hover { border-color: #c41e1e; color: #c41e1e; }
      `}</style>

      {/* Masthead */}
      <header className="masthead">
        <div className="masthead-top">
          <span>EST. 2025 — THE DIGITAL FACT DESK</span>
          <span>{new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</span>
          <span>REAL-TIME VERIFICATION ENGINE</span>
        </div>
        <div className="masthead-main">
          <h1 className="masthead-title">VERITAS<span>AI</span></h1>
          <div className="masthead-subtitle">◆ The Independent News Verification Tribune ◆</div>
          <div className="masthead-tagline">"Truth is not what you wish it were — it is what the evidence reveals."</div>
        </div>
        <nav className="nav-strip">
          {["Fact Check", "AI Detection", "Image Analysis", "Breaking Fakes", "About"].map((item) => (
            <div key={item} className={`nav-item ${item === "Fact Check" ? "active" : ""}`}>{item}</div>
          ))}
        </nav>
      </header>

      <div className="container">
        {/* Input Section */}
        <div className="section-rule">
          <div className="section-rule-line" />
          <div className="section-rule-text">Submit for Verification</div>
          <div className="section-rule-line" />
        </div>

        <div className="verification-box">
          <div className="tab-row">
            <button className={`tab ${activeTab === "text" ? "active" : ""}`} onClick={() => setActiveTab("text")}>
              📰 Text / Headline
            </button>
            <button className={`tab ${activeTab === "image" ? "active" : ""}`} onClick={() => setActiveTab("image")}>
              🖼 Screenshot / Image
            </button>
            <button className={`tab ${activeTab === "both" ? "active" : ""}`} onClick={() => setActiveTab("both")}>
              ⚡ Both
            </button>
          </div>

          {(activeTab === "text" || activeTab === "both") && (
            <div style={{ marginBottom: activeTab === "both" ? 16 : 0 }}>
              <textarea
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Paste a news headline, article excerpt, social media post, or any claim you want to verify… e.g. 'Scientists discover cure for cancer using AI' or 'Breaking: President signs new tech bill'"
              />
            </div>
          )}

          {(activeTab === "image" || activeTab === "both") && (
            <div>
              {imagePreview ? (
                <div style={{ position: "relative" }}>
                  <img src={imagePreview} alt="Uploaded news" className="image-preview" />
                  <button className="clear-btn" onClick={() => { setImageData(null); setImagePreview(null); }}>
                    Remove Image
                  </button>
                </div>
              ) : (
                <div
                  className={`drop-zone ${dragOver ? "active" : ""}`}
                  onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <div className="drop-zone-icon">📎</div>
                  <div className="drop-zone-text">Drop a news screenshot here, or click to upload</div>
                  <div className="drop-zone-sub">PNG, JPG, GIF, WEBP — Screenshots of articles, tweets, headlines</div>
                  <input ref={fileInputRef} type="file" accept="image/*" style={{ display: "none" }} onChange={(e) => handleImageUpload(e.target.files[0])} />
                </div>
              )}
            </div>
          )}

          <button
            className="verify-btn"
            onClick={verify}
            disabled={loading || (!inputText.trim() && !imageData)}
          >
            {loading ? "⟳  Verifying in Real Time…" : "▶  Run Verification Now"}
          </button>
        </div>

        {/* Loading */}
        {loading && (
          <div className="verification-box">
            <div className="loading-state">
              <div className="loading-spinner" />
              <div className="loading-text">Consulting live sources across the web…</div>
              <div className="loading-sub">Checking Reuters · AP · BBC · fact-checkers · academic sources</div>
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="error-box">
            <strong>Verification Error:</strong> {error}
          </div>
        )}

        {/* Result */}
        {result && verdict && (
          <>
            <div className="section-rule">
              <div className="section-rule-line" />
              <div className="section-rule-text">Verification Report</div>
              <div className="section-rule-line" />
            </div>

            <div className="result-card" style={{ borderColor: verdict.border, background: verdict.bg }}>
              {/* Verdict header */}
              <div className="verdict-header">
                <div className="verdict-icon" style={{ color: verdict.color, borderColor: verdict.color }}>
                  {verdict.icon}
                </div>
                <div>
                  <div className="verdict-label" style={{ color: verdict.color }}>{verdict.label}</div>
                  <div className="verdict-headline">{result.headline_summary}</div>
                  <div className="verdict-tagline">{verdict.tagline}</div>
                </div>
              </div>

              {/* Confidence */}
              <div className="confidence-bar">
                <div className="confidence-label">
                  <span>Confidence Level</span>
                  <span style={{ color: verdict.color }}>{result.confidence}%</span>
                </div>
                <div className="confidence-track">
                  <div className="confidence-fill" style={{ width: `${result.confidence}%`, background: verdict.color }} />
                </div>
              </div>

              <hr className="divider" />

              {/* Findings grid */}
              <div className="findings-grid">
                {result.key_findings?.length > 0 && (
                  <div className="findings-section">
                    <h3>Key Findings</h3>
                    {result.key_findings.map((f, i) => (
                      <div key={i} className="finding-item">{f}</div>
                    ))}
                  </div>
                )}
                <div className="findings-section">
                  {result.red_flags?.length > 0 && (
                    <>
                      <h3>⚠ Red Flags</h3>
                      {result.red_flags.map((f, i) => (
                        <div key={i} className="finding-item red">{f}</div>
                      ))}
                    </>
                  )}
                  {result.verified_facts?.length > 0 && (
                    <>
                      <h3 style={{ marginTop: result.red_flags?.length > 0 ? 16 : 0 }}>✓ Verified Facts</h3>
                      {result.verified_facts.map((f, i) => (
                        <div key={i} className="finding-item green">{f}</div>
                      ))}
                    </>
                  )}
                </div>
              </div>

              {result.ai_indicators?.length > 0 && (
                <>
                  <hr className="divider" />
                  <div className="findings-section">
                    <h3>⚡ AI Generation Indicators</h3>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                      {result.ai_indicators.map((ind, i) => (
                        <div key={i} className="finding-item purple" style={{ flex: "1 1 200px" }}>{ind}</div>
                      ))}
                    </div>
                  </div>
                </>
              )}

              <hr className="divider" />

              {/* Detailed analysis */}
              <div className="findings-section" style={{ marginBottom: 16 }}>
                <h3>Editorial Analysis</h3>
                <p className="analysis-text">{result.detailed_analysis}</p>
              </div>

              {/* Sources */}
              {result.sources_checked?.length > 0 && (
                <>
                  <hr className="divider" />
                  <div className="findings-section">
                    <h3>Sources Consulted</h3>
                    <div className="sources-list">
                      {result.sources_checked.map((src, i) => (
                        <span key={i} className="source-chip">{src}</span>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {/* Recommendation */}
              {result.recommendation && (
                <div className="recommendation-box">
                  <span className="rec-label">Advice</span>
                  <span className="rec-text">{result.recommendation}</span>
                </div>
              )}
            </div>
          </>
        )}

        {/* How it works */}
        <div className="how-it-works">
          <div className="hiw-title">How VeritasAI Works</div>
          <div className="hiw-grid">
            {[
              { num: "01", label: "Real-Time Search", desc: "Scours live news sources, wire services, and databases at the moment of analysis." },
              { num: "02", label: "Cross-Reference", desc: "Compares claims against Reuters, AP, BBC, Snopes, PolitiFact and academic sources." },
              { num: "03", label: "AI Detection", desc: "Identifies linguistic patterns, unnatural specificity, and generative AI writing signatures." },
              { num: "04", label: "Image Analysis", desc: "Reads text from screenshots and news images, then verifies every visible claim." },
              { num: "05", label: "Confidence Scoring", desc: "Assigns a 0–100% confidence score based on source quality and corroboration depth." },
            ].map((item) => (
              <div key={item.num} className="hiw-item">
                <div className="hiw-num">{item.num}</div>
                <div className="hiw-label">{item.label}</div>
                <div className="hiw-desc">{item.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <footer className="footer">
        <div className="footer-text">VeritasAI © 2025 — Independent Fact Verification — Powered by Real-Time Intelligence</div>
        <div style={{ marginTop: 6 }} className="footer-text" style={{ opacity: 0.5 }}>
          All verification results are AI-assisted. Always consult primary sources for critical decisions.
        </div>
      </footer>
    </div>
  );
}
