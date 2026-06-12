/* 인터뷰유 클라이언트 — 대화·기록은 모두 이 브라우저에만 저장되고, 서버는 무상태로 중계한다 */

const chatEl = document.getElementById("chat");
const reportViewEl = document.getElementById("reportView");
const archiveViewEl = document.getElementById("archiveView");
const composer = document.getElementById("composer");
const input = document.getElementById("input");
const sendBtn = document.getElementById("sendBtn");
const reportBtn = document.getElementById("reportBtn");
const archiveBtn = document.getElementById("archiveBtn");
const resetBtn = document.getElementById("resetBtn");
const memoryToggle = document.getElementById("memoryToggle");

const KEY = {
  session: "interviewyou.session",
  sessionId: "interviewyou.sessionId",
  archive: "interviewyou.archive",
  memory: "interviewyou.memoryEnabled"
};

let messages = loadJson(KEY.session, []);
let sessionId = localStorage.getItem(KEY.sessionId) || newSessionId();
let busy = false;

memoryToggle.checked = localStorage.getItem(KEY.memory) !== "0";
memoryToggle.addEventListener("change", () => {
  localStorage.setItem(KEY.memory, memoryToggle.checked ? "1" : "0");
});

renderHistory();
maybeOfferRetrospective();

/* ── 저장소 ─────────────────────────────── */
function loadJson(key, fallback) {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    return v ?? fallback;
  } catch { return fallback; }
}
function saveSession() { localStorage.setItem(KEY.session, JSON.stringify(messages)); }
function loadArchive() { return loadJson(KEY.archive, []); }
function saveArchive(archive) { localStorage.setItem(KEY.archive, JSON.stringify(archive)); }
function newSessionId() {
  const id = "s" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  localStorage.setItem(KEY.sessionId, id);
  return id;
}

/* ── 이전 세션 기억 다이제스트 ──────────── */
function buildMemoryDigest() {
  if (!memoryToggle.checked) return null;
  const past = loadArchive().filter(a => a.id !== sessionId).slice(-3);
  if (past.length === 0) return null;

  const lines = past.map(a => {
    const r = a.report;
    const date = new Date(a.date).toLocaleDateString("ko-KR");
    const parts = [
      `[${date}] ${r.title}`,
      `  심층 욕구 가설: ${r.deeperWant.hypothesis} (당시 확신도 ${Math.round(r.deeperWant.confidence * 100)}%)`,
      `  변화 단계: ${r.changeStage}`,
      `  다음 행동: ${r.nextStep.action} (기한: ${r.nextStep.timeframe})`
    ];
    if (a.prediction != null) parts.push(`  실행 확신도(사용자 자기예측): ${a.prediction}%`);
    if (a.outcome) parts.push(`  실행 결과: ${a.outcome === "done" ? "했음" : "못 했음"}`);
    if (r.observedBiases.length > 0) {
      parts.push(`  관찰된 경향: ${r.observedBiases.map(b => b.bias).join(", ")}`);
    }
    parts.push(`  하나의 질문: ${r.oneQuestion}`);
    return parts.join("\n");
  });
  return lines.join("\n\n").slice(0, 7500);
}

/* ── 뷰 전환 ────────────────────────────── */
function showView(name) {
  chatEl.hidden = name !== "chat";
  composer.hidden = name !== "chat";
  reportViewEl.hidden = name !== "report";
  archiveViewEl.hidden = name !== "archive";
}

/* ── UI 헬퍼 ────────────────────────────── */
function renderHistory() {
  for (const m of messages) addBubble(m.role, m.content);
  updateReportBtn();
}

function addBubble(role, text, extraClass = "") {
  const div = document.createElement("div");
  div.className = `msg ${role} ${extraClass}`.trim();
  div.textContent = text;
  chatEl.appendChild(div);
  chatEl.scrollTop = chatEl.scrollHeight;
  return div;
}

function setBusy(state) {
  busy = state;
  sendBtn.disabled = state;
  input.disabled = state;
  updateReportBtn();
}

function updateReportBtn() {
  // 의미 있는 리포트에는 최소 두 번의 사용자 발화가 필요
  const userTurns = messages.filter(m => m.role === "user").length;
  reportBtn.disabled = busy || userTurns < 2;
}

/** 새 세션이고 과거 기록이 있으면 회고 시작 칩을 보여준다 */
function maybeOfferRetrospective() {
  if (messages.length > 0) return;
  const past = loadArchive().filter(a => a.id !== sessionId);
  if (past.length === 0) return;
  const chip = document.createElement("button");
  chip.className = "retro-chip";
  chip.textContent = "↺ 지난 세션 돌아보기";
  chip.addEventListener("click", () => {
    chip.remove();
    sendMessage("지난 세션 회고를 하고 싶어요. 그때 정한 다음 행동과 하나의 질문부터 같이 돌아봐 주세요.");
  });
  chatEl.appendChild(chip);
}

input.addEventListener("input", () => {
  input.style.height = "auto";
  input.style.height = Math.min(input.scrollHeight, 160) + "px";
});
input.addEventListener("keydown", e => {
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    composer.requestSubmit();
  }
});

/* ── 대화 ───────────────────────────────── */
composer.addEventListener("submit", e => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text || busy) return;
  input.value = "";
  input.style.height = "auto";
  sendMessage(text);
});

async function sendMessage(text) {
  document.querySelector(".retro-chip")?.remove();
  messages.push({ role: "user", content: text });
  saveSession();
  addBubble("user", text);
  setBusy(true);

  const bubble = addBubble("assistant", "", "thinking");
  let acc = "";

  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages, memory: buildMemoryDigest() })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `서버 오류 (${res.status})`);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split("\n\n");
      buffer = lines.pop(); // 마지막 불완전 조각은 보관
      for (const line of lines) {
        if (!line.startsWith("data: ")) continue;
        const payload = JSON.parse(line.slice(6));
        if (payload.text) {
          acc += payload.text;
          bubble.classList.remove("thinking");
          bubble.textContent = acc;
          chatEl.scrollTop = chatEl.scrollHeight;
        }
        if (payload.error) throw new Error(payload.error);
      }
    }

    bubble.classList.remove("thinking");
    if (acc) {
      messages.push({ role: "assistant", content: acc });
      saveSession();
    } else {
      bubble.remove();
    }
  } catch (err) {
    bubble.remove();
    // 응답을 받지 못했으므로 사용자 메시지를 되돌려 재시도할 수 있게 한다
    if (!acc) {
      messages.pop();
      saveSession();
      input.value = text;
    } else {
      messages.push({ role: "assistant", content: acc });
      saveSession();
    }
    addBubble("error", err.message);
  } finally {
    setBusy(false);
    input.focus();
  }
}

/* ── 세션 리포트 ────────────────────────── */
reportBtn.addEventListener("click", async () => {
  if (busy) return;
  setBusy(true);
  reportBtn.textContent = "리포트 작성 중…";

  try {
    const res = await fetch("/api/report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages })
    });
    const data = await res.json();
    if (data.error) throw new Error(data.error);
    archiveReport(data.report);
    showReport(data.report);
  } catch (err) {
    addBubble("error", err.message);
  } finally {
    reportBtn.textContent = "세션 리포트 만들기";
    setBusy(false);
  }
});

/** 리포트를 기록에 저장 (같은 세션에서 재생성하면 덮어쓴다) */
function archiveReport(report) {
  const archive = loadArchive();
  const existing = archive.find(a => a.id === sessionId);
  if (existing) {
    existing.report = report;
    existing.date = new Date().toISOString();
  } else {
    archive.push({
      id: sessionId,
      date: new Date().toISOString(),
      report,
      prediction: null,
      outcome: null,
      resolvedAt: null
    });
  }
  saveArchive(archive);
}

resetBtn.addEventListener("click", () => {
  if (messages.length > 0 && !confirm("대화를 지우고 새 인터뷰를 시작할까요? (리포트 기록은 유지됩니다)")) return;
  messages = [];
  saveSession();
  newSessionId();
  location.reload();
});

/* ── 리포트 렌더링 ──────────────────────── */
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}
function pct(x) { return Math.round(x * 100) + "%"; }

function showReport(r) {
  reportViewEl.innerHTML = "";
  const back = el("button", "back", "← 대화로 돌아가기");
  back.addEventListener("click", () => showView("chat"));
  reportViewEl.appendChild(back);

  const root = el("div", "report");
  root.appendChild(el("h2", null, r.title));

  // 표면 요구 vs 심층 욕구
  const want = el("section");
  want.appendChild(el("h3", null, "말한 것과 원하는 것"));
  const w1 = el("p"); w1.append("표면 요구 — ", r.statedWant); want.appendChild(w1);
  const w2 = el("p");
  w2.append("심층 욕구 가설 — ", r.deeperWant.hypothesis);
  w2.appendChild(el("span", "conf", "확신도 " + pct(r.deeperWant.confidence)));
  want.appendChild(w2);
  want.appendChild(el("blockquote", null, r.deeperWant.evidence));
  root.appendChild(want);

  // 상황 지도
  const situ = el("section");
  situ.appendChild(el("h3", null, "상황 지도 — 사람과 인센티브"));
  if (r.situationMap.keyPlayers.length > 0) {
    situ.appendChild(makeTable(
      ["누가", "무엇을 얻으려 하나", "나에게 작용하는 힘"],
      r.situationMap.keyPlayers.map(p => [p.who, p.incentive, p.influenceOnUser])
    ));
  }
  situ.appendChild(el("p", null, r.situationMap.dynamics));
  root.appendChild(situ);

  // 관찰된 편향
  if (r.observedBiases.length > 0) {
    const bias = el("section");
    bias.appendChild(el("h3", null, "거울 — 대화에서 비친 사고의 경향"));
    const ul = el("ul");
    for (const b of r.observedBiases) {
      const li = el("li");
      const head = el("div");
      head.append(b.bias);
      head.appendChild(el("span", "conf", pct(b.confidence)));
      li.appendChild(head);
      li.appendChild(el("blockquote", null, "“" + b.quote + "”"));
      li.appendChild(el("div", "mirror", "거울 질문: " + b.mirror));
      ul.appendChild(li);
    }
    bias.appendChild(ul);
    root.appendChild(bias);
  }

  // 다중 렌즈
  const lens = el("section");
  lens.appendChild(el("h3", null, "다른 렌즈로 다시 보기"));
  const lul = el("ul");
  for (const l of r.lenses) {
    const li = el("li");
    const head = el("b"); head.textContent = `${l.discipline} · ${l.model}`;
    li.appendChild(head);
    li.appendChild(el("p", null, l.reframe));
    lul.appendChild(li);
  }
  lens.appendChild(lul);
  root.appendChild(lens);

  // 결정 분석
  if (r.decisionAnalysis.options.length > 0) {
    const d = r.decisionAnalysis;
    const dec = el("section");
    dec.appendChild(el("h3", null, "결정 분석 — " + d.question));
    dec.appendChild(el("p", null, "되돌릴 수 있는가: " + d.reversibility));
    dec.appendChild(makeTable(
      ["선택지", "기대되는 것", "감수하는 것", "기저율 관점"],
      d.options.map(o => [o.option, o.upside, o.downside, o.baseRateNote])
    ));
    const pm = el("p"); pm.append("프리모템 — ", d.premortem); dec.appendChild(pm);
    const inv = el("p"); inv.append("역산(피해야 할 길) — ", d.inversion); dec.appendChild(inv);
    root.appendChild(dec);
  }

  // 강점과 다음 행동
  const next = el("section");
  next.appendChild(el("h3", null, "강점과 다음 한 걸음"));
  if (r.strengths.length > 0) {
    const sul = el("ul");
    r.strengths.forEach(s => sul.appendChild(el("li", null, s)));
    next.appendChild(sul);
  }
  next.appendChild(el("p", null, `다음 행동: ${r.nextStep.action} (${r.nextStep.timeframe})`));
  next.appendChild(el("p", null, "확인 신호: " + r.nextStep.successSignal));
  next.appendChild(el("p", null, "현재 변화 단계: " + r.changeStage));
  root.appendChild(next);

  // 자기예측 — 신뢰도 보정의 출발점
  root.appendChild(predictionSection());

  // 하나의 질문
  const oq = el("section");
  oq.appendChild(el("div", "one-question", "“" + r.oneQuestion + "”"));
  root.appendChild(oq);

  reportViewEl.appendChild(root);
  showView("report");
  reportViewEl.scrollTop = 0;
}

/** "이 행동을 기한 내 실행할 확률" 슬라이더 — 나중에 실제 결과와 비교해 보정한다 */
function predictionSection() {
  const archive = loadArchive();
  const entry = archive.find(a => a.id === sessionId);
  const sec = el("section");
  sec.appendChild(el("h3", null, "자기예측 — 보정 연습"));
  sec.appendChild(el("p", null, "위의 '다음 행동'을 기한 내에 실제로 할 확률을 스스로 매겨 보세요. 나중에 결과와 비교하면 내 확신이 얼마나 정확한지(보정) 알 수 있습니다."));

  const row = el("div", "predict-row");
  const slider = document.createElement("input");
  slider.type = "range";
  slider.min = "5"; slider.max = "95"; slider.step = "5";
  slider.value = entry?.prediction ?? 70;
  const label = el("span", "predict-value", slider.value + "%");
  slider.addEventListener("input", () => { label.textContent = slider.value + "%"; });
  const save = el("button", "predict-save", entry?.prediction != null ? "수정" : "저장");
  save.addEventListener("click", () => {
    const a = loadArchive();
    const e = a.find(x => x.id === sessionId);
    if (e) {
      e.prediction = Number(slider.value);
      saveArchive(a);
      save.textContent = "저장됨 ✓";
      setTimeout(() => { save.textContent = "수정"; }, 1500);
    }
  });
  row.append(slider, label, save);
  sec.appendChild(row);
  return sec;
}

/* ── 기록(아카이브) 뷰 ──────────────────── */
archiveBtn.addEventListener("click", showArchive);

function showArchive() {
  archiveViewEl.innerHTML = "";
  const back = el("button", "back", "← 대화로 돌아가기");
  back.addEventListener("click", () => showView("chat"));
  archiveViewEl.appendChild(back);

  const root = el("div", "report");
  root.appendChild(el("h2", null, "기록 — 나의 인터뷰 여정"));

  const archive = loadArchive();
  if (archive.length === 0) {
    root.appendChild(el("p", null, "아직 저장된 세션 리포트가 없습니다. 인터뷰를 마치고 '세션 리포트 만들기'를 누르면 여기에 쌓입니다."));
    archiveViewEl.appendChild(root);
    showView("archive");
    return;
  }

  // 보정 요약
  const calib = calibrationSummary(archive);
  if (calib) root.appendChild(calib);

  // 세션 목록 (최신 먼저)
  for (const a of [...archive].reverse()) {
    root.appendChild(archiveEntry(a));
  }

  archiveViewEl.appendChild(root);
  showView("archive");
  archiveViewEl.scrollTop = 0;
}

function archiveEntry(a) {
  const r = a.report;
  const sec = el("section", "archive-entry");
  const date = new Date(a.date).toLocaleDateString("ko-KR", { year: "numeric", month: "long", day: "numeric" });
  sec.appendChild(el("h3", null, date));
  sec.appendChild(el("b", null, r.title));
  sec.appendChild(el("p", null, `다음 행동: ${r.nextStep.action} (${r.nextStep.timeframe})`));
  sec.appendChild(el("p", "mirror", "하나의 질문: " + r.oneQuestion));
  if (a.prediction != null) sec.appendChild(el("p", null, `자기예측: ${a.prediction}%`));

  // 결과 입력 — 보정 데이터의 재료
  const row = el("div", "outcome-row");
  if (a.outcome == null) {
    row.appendChild(el("span", null, "이 행동, 하셨나요?"));
    const done = el("button", "outcome-btn done", "했어요");
    const missed = el("button", "outcome-btn missed", "못 했어요");
    done.addEventListener("click", () => setOutcome(a.id, "done"));
    missed.addEventListener("click", () => setOutcome(a.id, "missed"));
    row.append(done, missed);
  } else {
    row.appendChild(el("span", a.outcome === "done" ? "outcome-done" : "outcome-missed",
      a.outcome === "done" ? "✓ 했어요" : "✗ 못 했어요"));
    const undo = el("button", "outcome-btn", "되돌리기");
    undo.addEventListener("click", () => setOutcome(a.id, null));
    row.appendChild(undo);
  }
  sec.appendChild(row);
  return sec;
}

function setOutcome(id, outcome) {
  const archive = loadArchive();
  const e = archive.find(x => x.id === id);
  if (e) {
    e.outcome = outcome;
    e.resolvedAt = outcome ? new Date().toISOString() : null;
    saveArchive(archive);
  }
  showArchive();
}

/** 자기예측 vs 실제 실행률 비교 — 과신/과소신 패턴을 보여준다 */
function calibrationSummary(archive) {
  const resolved = archive.filter(a => a.prediction != null && a.outcome != null);
  if (resolved.length < 2) return null;

  const avgPredicted = resolved.reduce((s, a) => s + a.prediction, 0) / resolved.length;
  const actualRate = (resolved.filter(a => a.outcome === "done").length / resolved.length) * 100;
  const gap = avgPredicted - actualRate;

  const sec = el("section", "calibration");
  sec.appendChild(el("h3", null, "보정 — 내 확신은 얼마나 정확한가"));
  sec.appendChild(makeTable(
    ["기록 수", "평균 자기예측", "실제 실행률", "차이"],
    [[String(resolved.length), Math.round(avgPredicted) + "%", Math.round(actualRate) + "%",
      (gap > 0 ? "+" : "") + Math.round(gap) + "%p"]]
  ));
  let note;
  if (Math.abs(gap) < 10) note = "예측과 실행이 잘 맞고 있습니다. 보정이 잘 된 상태예요.";
  else if (gap > 0) note = "확신이 실행보다 앞서는 경향(과신)이 보입니다. 다음 예측은 조금 낮춰 잡고, 행동을 더 작게 쪼개 보세요.";
  else note = "스스로를 실제보다 낮게 평가하는 경향(과소신)이 보입니다. 다음 예측은 조금 올려 잡아도 좋겠어요.";
  sec.appendChild(el("p", null, note));
  return sec;
}

function makeTable(headers, rows) {
  const table = el("table");
  const thead = el("thead");
  const hr = el("tr");
  headers.forEach(h => hr.appendChild(el("th", null, h)));
  thead.appendChild(hr);
  table.appendChild(thead);
  const tbody = el("tbody");
  for (const cells of rows) {
    const tr = el("tr");
    cells.forEach(v => tr.appendChild(el("td", null, v)));
    tbody.appendChild(tr);
  }
  table.appendChild(tbody);
  return table;
}
