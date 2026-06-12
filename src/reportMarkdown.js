/**
 * 세션 리포트(JSON) → 옵시디언 친화 Markdown 변환.
 * - YAML 프런트매터: Dataview/검색용 필드와 태그
 * - 다음 행동은 체크박스 태스크로 (옵시디언 Tasks 플러그인 호환)
 * - 하나의 질문은 callout으로
 */

function pct(x) {
  return Math.round(x * 100) + "%";
}

/** 파일명으로 쓸 수 없는 문자 제거 */
export function safeFileName(title) {
  return title.replace(/[\\/:*?"<>|#^[\]]/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
}

export function reportFileName(report, date = new Date()) {
  const day = date.toISOString().slice(0, 10);
  return `${day} 인터뷰유 - ${safeFileName(report.title)}.md`;
}

export function reportToMarkdown(report, date = new Date()) {
  const r = report;
  const lines = [];

  // ── 프런트매터 ──
  const biasTags = r.observedBiases.map(b => safeFileName(b.bias).replace(/\s/g, "-"));
  lines.push("---");
  lines.push(`created: ${date.toISOString()}`);
  lines.push(`앱: 인터뷰유`);
  lines.push(`변화단계: ${r.changeStage}`);
  lines.push(`심층욕구확신도: ${r.deeperWant.confidence}`);
  lines.push(`tags:`);
  lines.push(`  - 인터뷰유`);
  lines.push(`  - 세션리포트`);
  for (const t of biasTags) lines.push(`  - ${t}`);
  lines.push("---");
  lines.push("");

  lines.push(`# ${r.title}`);
  lines.push("");

  // ── 말한 것과 원하는 것 ──
  lines.push("## 말한 것과 원하는 것");
  lines.push(`- **표면 요구**: ${r.statedWant}`);
  lines.push(`- **심층 욕구 가설**: ${r.deeperWant.hypothesis} *(확신도 ${pct(r.deeperWant.confidence)})*`);
  lines.push(`> 근거: ${r.deeperWant.evidence}`);
  lines.push("");

  // ── 상황 지도 ──
  lines.push("## 상황 지도 — 사람과 인센티브");
  if (r.situationMap.keyPlayers.length > 0) {
    lines.push("| 누가 | 무엇을 얻으려 하나 | 나에게 작용하는 힘 |");
    lines.push("| --- | --- | --- |");
    for (const p of r.situationMap.keyPlayers) {
      lines.push(`| ${p.who} | ${p.incentive} | ${p.influenceOnUser} |`);
    }
    lines.push("");
  }
  lines.push(r.situationMap.dynamics);
  lines.push("");

  // ── 관찰된 편향 ──
  if (r.observedBiases.length > 0) {
    lines.push("## 거울 — 대화에서 비친 사고의 경향");
    for (const b of r.observedBiases) {
      lines.push(`- **${b.bias}** *(확신도 ${pct(b.confidence)})*`);
      lines.push(`  > “${b.quote}”`);
      lines.push(`  - 거울 질문: *${b.mirror}*`);
    }
    lines.push("");
  }

  // ── 다중 렌즈 ──
  lines.push("## 다른 렌즈로 다시 보기");
  for (const l of r.lenses) {
    lines.push(`- **${l.discipline} · ${l.model}** — ${l.reframe}`);
  }
  lines.push("");

  // ── 결정 분석 ──
  if (r.decisionAnalysis.options.length > 0) {
    const d = r.decisionAnalysis;
    lines.push(`## 결정 분석 — ${d.question}`);
    lines.push(`- 되돌릴 수 있는가: **${d.reversibility}**`);
    lines.push("");
    lines.push("| 선택지 | 기대되는 것 | 감수하는 것 | 기저율 관점 |");
    lines.push("| --- | --- | --- | --- |");
    for (const o of d.options) {
      lines.push(`| ${o.option} | ${o.upside} | ${o.downside} | ${o.baseRateNote} |`);
    }
    lines.push("");
    lines.push(`- **프리모템**: ${d.premortem}`);
    lines.push(`- **역산(피해야 할 길)**: ${d.inversion}`);
    lines.push("");
  }

  // ── 강점과 다음 행동 ──
  lines.push("## 강점");
  for (const s of r.strengths) lines.push(`- ${s}`);
  lines.push("");
  lines.push("## 다음 한 걸음");
  lines.push(`- [ ] ${r.nextStep.action} (기한: ${r.nextStep.timeframe})`);
  lines.push(`- 확인 신호: ${r.nextStep.successSignal}`);
  lines.push(`- 현재 변화 단계: ${r.changeStage}`);
  lines.push("");

  // ── 하나의 질문 ──
  lines.push("## 하나의 질문");
  lines.push("> [!question] 일주일 동안 품고 다닐 질문");
  lines.push(`> ${r.oneQuestion}`);
  lines.push("");

  return lines.join("\n");
}
