import * as pdfjs from "./vendor/pdf.mjs";

pdfjs.GlobalWorkerOptions.workerSrc = "/vendor/pdf.worker.mjs";

const fileInput = document.querySelector("#document");
const status = document.querySelector("#status");
const chat = document.querySelector("#chat");
const remaining = document.querySelector("#remaining");
const form = document.querySelector("#question-form");
const questionInput = document.querySelector("#question");
const submit = document.querySelector("#submit");
const history = document.querySelector("#history");
let chunks = [];
let questionCount = 0;

function showStatus(message, isError = false) {
  status.textContent = message;
  status.style.color = isError ? "#fda4af" : "";
}

async function api(path, body) {
  let response;
  try {
    response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("Network error. Please check your connection and try again.");
  }
  const result = await response.json();
  if (response.status === 429 && path === "/api/embed") {
    showStatus("Rate limit reached. Waiting one minute before continuing...");
    await new Promise((resolve) => setTimeout(resolve, 60000));
    return api(path, body);
  }
  if (!response.ok) throw new Error(result.error || "Request failed.");
  return result;
}

function splitPage(text, page) {
  const result = [];
  for (let start = 0; start < text.length; start += 320) {
    const chunk = text.slice(start, start + 400).trim();
    if (chunk) result.push({ text: chunk, page });
    if (start + 400 >= text.length) break;
  }
  return result;
}

function similarity(a, b) {
  let dot = 0;
  let aa = 0;
  let bb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    aa += a[i] * a[i];
    bb += b[i] * b[i];
  }
  return aa && bb ? dot / Math.sqrt(aa * bb) : 0;
}

function updateRemaining() {
  const count = 10 - questionCount;
  remaining.textContent = `${count} of 10 questions remaining for this document.`;
  submit.disabled = count === 0;
  questionInput.disabled = count === 0;
}

fileInput.addEventListener("change", async () => {
  const file = fileInput.files[0];
  chunks = [];
  questionCount = 0;
  history.replaceChildren();
  chat.hidden = true;
  if (!file) return;
  if (file.size > 10_000_000) {
    showStatus("The PDF must be 10 MB or smaller.", true);
    fileInput.value = "";
    return;
  }

  fileInput.disabled = true;
  let pdf;
  let loadingTask;
  try {
    showStatus("Reading your PDF in the browser...");
    loadingTask = pdfjs.getDocument({
      data: await file.arrayBuffer(),
      cMapUrl: "/vendor/cmaps/",
      cMapPacked: true,
      standardFontDataUrl: "/vendor/standard_fonts/",
      wasmUrl: "/vendor/wasm/",
    });
    pdf = await loadingTask.promise;
    const extracted = [];
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      const text = content.items.map((item) => item.str || "").join(" ").replace(/\s+/g, " ").trim();
      extracted.push(...splitPage(text, pageNumber));
      page.cleanup();
    }
    if (!extracted.length) throw new Error("No readable text found. Try a text-based PDF.");

    for (let i = 0; i < extracted.length; i += 16) {
      showStatus(`Indexing document: ${Math.min(i + 16, extracted.length)} of ${extracted.length} sections...`);
      const batch = extracted.slice(i, i + 16);
      const { vectors } = await api("/api/embed", { texts: batch.map((item) => item.text) });
      batch.forEach((item, index) => { item.vector = vectors[index]; });
    }
    chunks = extracted;
    chat.hidden = false;
    updateRemaining();
    showStatus(`Ready: ${file.name} (${pdf.numPages} pages).`);
  } catch (error) {
    showStatus(error.message || "Could not read the PDF.", true);
    fileInput.value = "";
  } finally {
    try {
      if (loadingTask) await loadingTask.destroy();
    } finally {
      fileInput.disabled = false;
    }
  }
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const question = questionInput.value.trim();
  if (!question || questionCount >= 10 || !chunks.length) return;
  submit.disabled = true;
  fileInput.disabled = true;
  questionInput.disabled = true;
  questionCount++;
  try {
    showStatus("Finding relevant sections...");
    const { vectors } = await api("/api/embed", { texts: [question] });
    const selected = chunks
      .map((chunk) => ({ chunk, score: similarity(chunk.vector, vectors[0]) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((item) => item.chunk);
    showStatus("Preparing your answer...");
    const { answer } = await api("/api/answer", { question, context: selected.map((item) => item.text) });
    const entry = document.createElement("article");
    entry.className = "exchange";
    const title = document.createElement("strong");
    title.textContent = question;
    const response = document.createElement("p");
    response.textContent = answer;
    const pages = document.createElement("p");
    pages.className = "privacy";
    pages.textContent = `Retrieved sections: page ${[...new Set(selected.map((item) => item.page))].join(", ")}. Verify the answer in the original document.`;
    entry.append(title, response, pages);
    history.prepend(entry);
    questionInput.value = "";
    showStatus("");
  } catch (error) {
    showStatus(error.message || "Could not answer the question.", true);
  } finally {
    fileInput.disabled = false;
    updateRemaining();
  }
});
