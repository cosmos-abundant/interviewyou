import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Anthropic from "@anthropic-ai/sdk";
import { INTERVIEWER_SYSTEM, REPORT_SYSTEM, REPORT_SCHEMA } from "./src/prompts.js";
import { reportToMarkdown, reportFileName } from "./src/reportMarkdown.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, "public");
const PORT = Number(process.env.PORT || 3000);
const MODEL = process.env.INTERVIEWYOU_MODEL || "claude-opus-4-8";

const client = new Anthropic(); // ANTHROPIC_API_KEY 환경변수 사용

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon"
};

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", chunk => {
      data += chunk;
      if (data.length > 2_000_000) {
        reject(new Error("payload too large"));
        req.destroy();
      }
    });
    req.on("end", () => resolve(data));
    req.on("error", reject);
  });
}

function sendJson(res, status, obj) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(obj));
}

/** 클라이언트가 보낸 메시지 배열을 API 형식으로 검증·정제 */
function sanitizeMessages(raw) {
  if (!Array.isArray(raw) || raw.length === 0) throw new Error("messages가 비어 있습니다");
  const messages = raw
    .filter(m => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .map(m => ({ role: m.role, content: m.content.slice(0, 50_000) }));
  if (messages.length === 0 || messages[0].role !== "user") {
    throw new Error("첫 메시지는 user여야 합니다");
  }
  return messages;
}

/** POST /api/chat — 인터뷰 대화 한 턴을 SSE로 스트리밍 */
async function handleChat(req, res) {
  let messages, memory;
  try {
    const body = JSON.parse(await readBody(req));
    messages = sanitizeMessages(body.messages);
    // 사용자가 동의해 브라우저에서 보낸 과거 세션 요약 (선택)
    memory = typeof body.memory === "string" ? body.memory.slice(0, 8000) : null;
  } catch (err) {
    return sendJson(res, 400, { error: err.message });
  }

  res.writeHead(200, {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache",
    Connection: "keep-alive"
  });

  try {
    const stream = client.messages.stream({
      model: MODEL,
      max_tokens: 8192,
      thinking: { type: "adaptive" },
      // 고정 시스템 프롬프트 — cache_control로 요청 간 프롬프트 캐시 적중.
      // 사용자별 기억은 캐시 브레이크포인트 '뒤'에 붙여 캐시를 깨지 않는다.
      system: [
        { type: "text", text: INTERVIEWER_SYSTEM, cache_control: { type: "ephemeral" } },
        ...(memory
          ? [{ type: "text", text: `<이전 세션 기억>\n${memory}\n</이전 세션 기억>` }]
          : [])
      ],
      messages
    });

    for await (const event of stream) {
      if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
        res.write(`data: ${JSON.stringify({ text: event.delta.text })}\n\n`);
      }
    }

    const final = await stream.finalMessage();
    if (final.stop_reason === "refusal") {
      res.write(`data: ${JSON.stringify({ error: "이 요청에는 응답할 수 없습니다. 다른 주제로 대화를 이어가 주세요." })}\n\n`);
    }
    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
  } catch (err) {
    res.write(`data: ${JSON.stringify({ error: describeApiError(err) })}\n\n`);
  }
  res.end();
}

/** POST /api/report — 대화 전사를 분석해 구조화된 세션 리포트 생성 */
async function handleReport(req, res) {
  let messages;
  try {
    messages = sanitizeMessages(JSON.parse(await readBody(req)).messages);
  } catch (err) {
    return sendJson(res, 400, { error: err.message });
  }

  const transcript = messages
    .map(m => `${m.role === "user" ? "사용자" : "인터뷰어"}: ${m.content}`)
    .join("\n\n");

  try {
    const stream = client.messages.stream({
      model: MODEL,
      max_tokens: 16000,
      thinking: { type: "adaptive" },
      system: [
        { type: "text", text: REPORT_SYSTEM, cache_control: { type: "ephemeral" } }
      ],
      output_config: { format: { type: "json_schema", schema: REPORT_SCHEMA } },
      messages: [
        {
          role: "user",
          content: `다음 인터뷰 전사를 분석해 세션 리포트를 작성해 주세요.\n\n<transcript>\n${transcript}\n</transcript>`
        }
      ]
    });

    const final = await stream.finalMessage();
    if (final.stop_reason === "refusal") {
      return sendJson(res, 200, { error: "이 대화에 대한 리포트를 생성할 수 없습니다." });
    }
    const text = final.content.find(b => b.type === "text")?.text ?? "";
    sendJson(res, 200, { report: JSON.parse(text) });
  } catch (err) {
    sendJson(res, 502, { error: describeApiError(err) });
  }
}

/**
 * POST /api/obsidian — 리포트를 옵시디언 Markdown으로 변환.
 * OBSIDIAN_VAULT 환경변수가 설정되어 있으면 볼트에 직접 저장하고,
 * 아니면 markdown만 돌려줘서 브라우저가 .md 파일로 다운로드하게 한다.
 */
async function handleObsidian(req, res) {
  let report;
  try {
    report = JSON.parse(await readBody(req)).report;
    if (!report || typeof report.title !== "string") throw new Error("report가 올바르지 않습니다");
  } catch (err) {
    return sendJson(res, 400, { error: err.message });
  }

  const now = new Date();
  const markdown = reportToMarkdown(report, now);
  let filename = reportFileName(report, now);

  const vault = process.env.OBSIDIAN_VAULT;
  if (!vault) {
    return sendJson(res, 200, { markdown, filename, saved: null });
  }

  try {
    const folder = path.join(vault, process.env.OBSIDIAN_FOLDER || "인터뷰유");
    fs.mkdirSync(folder, { recursive: true });
    let target = path.join(folder, filename);
    if (fs.existsSync(target)) {
      // 같은 날 같은 제목이면 시각을 붙여 덮어쓰기를 피한다
      const t = now.toTimeString().slice(0, 8).replaceAll(":", "");
      filename = filename.replace(/\.md$/, ` ${t}.md`);
      target = path.join(folder, filename);
    }
    fs.writeFileSync(target, markdown, "utf-8");
    sendJson(res, 200, { markdown, filename, saved: target });
  } catch (err) {
    sendJson(res, 500, { error: `볼트 저장 실패: ${err.message}`, markdown, filename, saved: null });
  }
}

function describeApiError(err) {
  if (/Could not resolve authentication/i.test(err.message || "")) {
    return "API 키가 설정되지 않았습니다. ANTHROPIC_API_KEY 환경변수를 설정한 뒤 서버를 다시 시작해 주세요.";
  }
  if (err instanceof Anthropic.AuthenticationError) {
    return "API 키가 설정되지 않았거나 유효하지 않습니다. ANTHROPIC_API_KEY 환경변수를 확인해 주세요.";
  }
  if (err instanceof Anthropic.RateLimitError) {
    return "요청이 많아 잠시 제한되었습니다. 잠시 후 다시 시도해 주세요.";
  }
  if (err instanceof Anthropic.APIError) {
    return `API 오류 (${err.status}): ${err.message}`;
  }
  return `오류: ${err.message}`;
}

function serveStatic(req, res) {
  const urlPath = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  let filePath = path.normalize(path.join(PUBLIC_DIR, urlPath === "/" ? "index.html" : urlPath));
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end("Forbidden");
  }
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      return res.end("Not Found");
    }
    res.writeHead(200, { "Content-Type": MIME[path.extname(filePath)] || "application/octet-stream" });
    res.end(data);
  });
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.method === "POST" && req.url === "/api/chat") return await handleChat(req, res);
    if (req.method === "POST" && req.url === "/api/report") return await handleReport(req, res);
    if (req.method === "POST" && req.url === "/api/obsidian") return await handleObsidian(req, res);
    if (req.method === "GET") return serveStatic(req, res);
    res.writeHead(405);
    res.end();
  } catch (err) {
    if (!res.headersSent) sendJson(res, 500, { error: err.message });
    else res.end();
  }
});

server.listen(PORT, () => {
  console.log(`InterviewYou — http://localhost:${PORT}`);
  if (!process.env.ANTHROPIC_API_KEY) {
    console.warn("⚠️  ANTHROPIC_API_KEY가 설정되지 않았습니다. 대화 기능이 동작하지 않습니다.");
  }
});
