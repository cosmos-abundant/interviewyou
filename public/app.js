/* 인터뷰유 클라이언트 — 대화 상태는 브라우저가 보관하고, 서버는 무상태로 중계한다 */

const chatEl = document.getElementById("chat");
const reportViewEl = document.getElementById("reportView");
const composer = document.getElementById("composer");
const input = document.getElementById("input");
const sendBtn = document.getElementById("sendBtn");
const reportBtn = document.getElementById("reportBtn");
const resetBtn = document.getElementById("resetBtn");

const STORAGE_KEY = "interviewyou.session";
let messages = loadSession();
let busy = false;

renderHistory();

/* ── 세션 저장/복원 ─────────────────────── */
function loadSession() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch { return []; }
}
function saveSession() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
}

function renderHistory() {
  for (const m of messages) addBubble(m.role, m.content);
  updateReportBtn();
}

/* ── UI 헬퍼 ────────────────────────────── */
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
composer.addEventListener("submit", async e => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text || busy) return;

  input.value = "";
  input.style.height = "auto";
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
      body: JSON.stringify({ messages })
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
});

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
    showReport(data.report);
  } catch (err) {
    addBubble("error", err.message);
  } finally {
    reportBtn.textContent = "세션 리포트 만들기";
    setBusy(false);
  }
});

resetBtn.addEventListener("click", () => {
  if (messages.length > 0 && !confirm("대화를 모두 지우고 새 인터뷰를 시작할까요?")) return;
  messages = [];
  saveSession();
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
  back.addEventListener("click", () => {
    reportViewEl.hidden = true;
    chatEl.hidden = false;
    composer.hidden = false;
  });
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
    const table = el("table");
    const thead = el("thead");
    const hr = el("tr");
    ["누가", "무엇을 얻으려 하나", "나에게 작용하는 힘"].forEach(h => hr.appendChild(el("th", null, h)));
    thead.appendChild(hr); table.appendChild(thead);
    const tbody = el("tbody");
    for (const p of r.situationMap.keyPlayers) {
      const tr = el("tr");
      tr.appendChild(el("td", null, p.who));
      tr.appendChild(el("td", null, p.incentive));
      tr.appendChild(el("td", null, p.influenceOnUser));
      tbody.appendChild(tr);
    }
    table.appendChild(tbody);
    situ.appendChild(table);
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
    const table = el("table");
    const thead = el("thead");
    const hr = el("tr");
    ["선택지", "기대되는 것", "감수하는 것", "기저율 관점"].forEach(h => hr.appendChild(el("th", null, h)));
    thead.appendChild(hr); table.appendChild(thead);
    const tbody = el("tbody");
    for (const o of d.options) {
      const tr = el("tr");
      [o.option, o.upside, o.downside, o.baseRateNote].forEach(v => tr.appendChild(el("td", null, v)));
      tbody.appendChild(tr);
    }
    table.appendChild(tbody);
    dec.appendChild(table);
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

  // 하나의 질문
  const oq = el("section");
  oq.appendChild(el("div", "one-question", "“" + r.oneQuestion + "”"));
  root.appendChild(oq);

  reportViewEl.appendChild(root);
  chatEl.hidden = true;
  composer.hidden = true;
  reportViewEl.hidden = false;
  reportViewEl.scrollTop = 0;
}
