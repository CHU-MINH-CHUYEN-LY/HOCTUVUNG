const STORAGE_KEY = "vocabfocus_words_v1";
const THEME_KEY = "vocabfocus_theme";

const POS_LABELS = {
  noun: "Noun (n)",
  verb: "Verb (v)",
  adjective: "Adjective (adj)",
  adverb: "Adverb (adv)",
  phrase: "Phrase / Khác",
};

const SAMPLE_WORDS = [
  {
    id: "sample-1",
    word: "resilient",
    meaning: "kiên cường, có khả năng phục hồi nhanh",
    pos: "adjective",
    phonetic: "/rɪˈzɪl.jənt/",
    example: "Students need to stay resilient when facing difficult exams.",
  },
  {
    id: "sample-2",
    word: "procrastinate",
    meaning: "trì hoãn, chần chừ",
    pos: "verb",
    phonetic: "/prəˈkræs.tɪ.neɪt/",
    example: "Do not procrastinate when you have an important deadline.",
  },
  {
    id: "sample-3",
    word: "breakthrough",
    meaning: "bước đột phá",
    pos: "noun",
    phonetic: "/ˈbreɪk.θruː/",
    example: "Scientists made a major breakthrough in clean energy.",
  },
  {
    id: "sample-4",
    word: "consistently",
    meaning: "một cách kiên định, đều đặn",
    pos: "adverb",
    phonetic: "/kənˈsɪs.tənt.li/",
    example: "Reviewing vocabulary consistently improves long-term memory.",
  },
  {
    id: "sample-5",
    word: "figure out",
    meaning: "tìm ra cách giải quyết, hiểu ra",
    pos: "phrase",
    phonetic: "/ˈfɪɡ.jər aʊt/",
    example: "It took me an hour to figure out the math problem.",
  },
];

let words = loadWords();
let currentIndex = 0;
let isChecked = false;

// --- Khởi tạo ---
initTheme();
renderVocabList();
updateTotalCount();
renderQuestion();

// --- Theme (Dark / Light Mode) ---
function initTheme() {
  const saved = localStorage.getItem(THEME_KEY) || "dark";
  document.documentElement.setAttribute("data-theme", saved);
  document.getElementById("theme-icon").textContent = saved === "dark" ? "☀️" : "🌙";
}

document.getElementById("theme-toggle").addEventListener("click", () => {
  const current = document.documentElement.getAttribute("data-theme");
  const next = current === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", next);
  localStorage.setItem(THEME_KEY, next);
  document.getElementById("theme-icon").textContent = next === "dark" ? "☀️" : "🌙";
});

// --- Điều hướng Tab ---
document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => switchTab(btn.dataset.tab));
});

function switchTab(tabName) {
  document.querySelectorAll(".tab-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.tab === tabName);
  });
  document.querySelectorAll(".tab-panel").forEach((p) => {
    p.classList.toggle("active", p.id === `tab-${tabName}`);
  });
  if (tabName === "practice") renderQuestion();
  if (tabName === "vocab") renderVocabList();
}

document.getElementById("go-add-btn").addEventListener("click", () => switchTab("add"));

// --- Lưu & Tải dữ liệu ---
function loadWords() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveWords() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(words));
  updateTotalCount();
}

function updateTotalCount() {
  document.getElementById("total-count").textContent = words.length;
}

// --- Nạp từ mẫu ---
function addSampleWords() {
  const existingSet = new Set(words.map((w) => w.word.toLowerCase()));
  const toAdd = SAMPLE_WORDS.filter((s) => !existingSet.has(s.word.toLowerCase()));
  words = [...toAdd, ...words];
  saveWords();
  renderVocabList();
  renderQuestion();
}

document.getElementById("load-sample-btn").addEventListener("click", addSampleWords);
document.getElementById("load-sample-btn-2").addEventListener("click", addSampleWords);

// --- Phát âm ---
function speakWord(text) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = "en-US";
  utter.rate = 0.95;
  window.speechSynthesis.speak(utter);
}

// --- Tra cứu tự động (Free Dictionary API) ---
document.getElementById("lookup-btn").addEventListener("click", async () => {
  const wordInput = document.getElementById("input-word").value.trim();
  const statusEl = document.getElementById("lookup-status");
  if (!wordInput) {
    statusEl.textContent = "Hãy nhập từ tiếng Anh trước khi tra cứu.";
    return;
  }

  statusEl.textContent = "Đang tra phiên âm và ví dụ...";
  try {
    const res = await fetch(
      `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(wordInput)}`
    );
    if (!res.ok) throw new Error("Not found");
    const data = await res.json();
    const entry = data[0];

    const phonetic =
      entry.phonetic || (entry.phonetics && entry.phonetics.find((p) => p.text)?.text) || "";
    if (phonetic) document.getElementById("input-phonetic").value = phonetic;

    const firstMeaning = entry.meanings && entry.meanings[0];
    if (firstMeaning) {
      const apiPos = firstMeaning.partOfSpeech;
      if (["noun", "verb", "adjective", "adverb"].includes(apiPos)) {
        document.getElementById("input-pos").value = apiPos;
      }
      const defWithExample = firstMeaning.definitions.find((d) => d.example);
      if (defWithExample && !document.getElementById("input-example").value.trim()) {
        document.getElementById("input-example").value = defWithExample.example;
      }
    }
    speakWord(wordInput);
    statusEl.textContent = "Đã điền phiên âm/ví dụ gợi ý. Hãy nhập nghĩa tiếng Việt của bạn!";
  } catch {
    statusEl.textContent = "Không tìm thấy trên từ điển tự động — bạn có thể tự nhập thủ công.";
  }
});

// --- Thêm từ mới ---
document.getElementById("add-word-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const word = document.getElementById("input-word").value.trim();
  const meaning = document.getElementById("input-meaning").value.trim();
  const pos = document.getElementById("input-pos").value;
  const phonetic = document.getElementById("input-phonetic").value.trim();
  const example = document.getElementById("input-example").value.trim();

  if (!word || !meaning) return;

  words.unshift({
    id: Date.now().toString(),
    word,
    meaning,
    pos,
    phonetic,
    example,
  });

  saveWords();
  e.target.reset();
  document.getElementById("lookup-status").textContent = `Đã lưu "${word}" thành công!`;
  renderVocabList();
});

// --- Danh sách kho từ ---
document.getElementById("search-input").addEventListener("input", renderVocabList);
document.getElementById("filter-pos").addEventListener("change", renderVocabList);

function renderVocabList() {
  const container = document.getElementById("vocab-list");
  const keyword = document.getElementById("search-input").value.trim().toLowerCase();
  const posFilter = document.getElementById("filter-pos").value;

  const filtered = words.filter((item) => {
    const matchKeyword =
      item.word.toLowerCase().includes(keyword) || item.meaning.toLowerCase().includes(keyword);
    const matchPos = posFilter === "all" || item.pos === posFilter;
    return matchKeyword && matchPos;
  });

  if (filtered.length === 0) {
    container.innerHTML = `<p class="empty-state">Chưa có từ vựng nào phù hợp.</p>`;
    return;
  }

  container.innerHTML = filtered
    .map(
      (item) => `
      <div class="vocab-item">
        <div class="vocab-item-main">
          <h3>${escapeHtml(item.word)}</h3>
          <span class="reveal-phonetic">${escapeHtml(item.phonetic || "")}</span>
          <span class="badge-pos">${escapeHtml(item.pos)}</span>
          <p class="vocab-item-meaning">${escapeHtml(item.meaning)}</p>
          ${item.example ? `<p class="vocab-item-example">"${escapeHtml(item.example)}"</p>` : ""}
        </div>
        <div class="vocab-item-actions">
          <button type="button" class="btn btn-ghost btn-sm" onclick="speakWord('${escapeAttr(item.word)}')">🔊</button>
          <button type="button" class="btn btn-ghost btn-sm" onclick="deleteWord('${item.id}')">🗑️</button>
        </div>
      </div>
    `
    )
    .join("");
}

window.deleteWord = function (id) {
  words = words.filter((w) => w.id !== id);
  if (currentIndex >= words.length) currentIndex = 0;
  saveWords();
  renderVocabList();
  renderQuestion();
};

// --- Xuất / Nhập JSON ---
document.getElementById("export-json-btn").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(words, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `vocabfocus-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
});

document.getElementById("import-json-input").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const imported = JSON.parse(reader.result);
      if (!Array.isArray(imported)) throw new Error("Invalid format");
      const validItems = imported.filter((item) => item.word && item.meaning && item.pos);
      words = [...validItems, ...words];
      saveWords();
      renderVocabList();
      renderQuestion();
      alert(`Đã nhập thành công ${validItems.length} từ vựng!`);
    } catch {
      alert("File JSON không đúng định dạng từ vựng.");
    }
  };
  reader.readAsText(file);
  e.target.value = "";
});

// --- Luyện tập Việt -> Anh + Từ loại ---
document.querySelectorAll("#practice-pos-group .pos-chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    if (isChecked) return;
    document.querySelectorAll("#practice-pos-group .pos-chip").forEach((c) => c.classList.remove("selected"));
    chip.classList.add("selected");
    document.getElementById("answer-pos").value = chip.dataset.pos;
  });
});

function renderQuestion() {
  const emptyEl = document.getElementById("empty-practice-state");
  const quizEl = document.getElementById("quiz-area");

  if (words.length === 0) {
    emptyEl.classList.remove("hidden");
    quizEl.classList.add("hidden");
    document.getElementById("practice-counter").textContent = "0 / 0";
    return;
  }

  emptyEl.classList.add("hidden");
  quizEl.classList.remove("hidden");

  if (currentIndex >= words.length) currentIndex = 0;
  const current = words[currentIndex];
  isChecked = false;

  document.getElementById("practice-counter").textContent = `Từ ${currentIndex + 1} / ${words.length}`;
  document.getElementById("question-meaning").textContent = current.meaning;
  document.getElementById("hint-text").classList.add("hidden");
  document.getElementById("answer-word").value = "";
  document.getElementById("answer-pos").value = "";
  document.querySelectorAll("#practice-pos-group .pos-chip").forEach((c) => c.classList.remove("selected"));
  document.getElementById("feedback-box").classList.add("hidden");
  document.getElementById("check-btn").classList.remove("hidden");
  document.getElementById("answer-word").focus();
}

document.getElementById("hint-btn").addEventListener("click", () => {
  if (!words.length) return;
  const current = words[currentIndex];
  const hintEl = document.getElementById("hint-text");
  const firstLetter = current.word[0];
  const length = current.word.length;
  hintEl.textContent = `Gợi ý: Bắt đầu bằng chữ "${firstLetter.toUpperCase()}", gồm ${length} ký tự.`;
  hintEl.classList.remove("hidden");
});

document.getElementById("shuffle-btn").addEventListener("click", () => {
  if (words.length <= 1) return;
  currentIndex = Math.floor(Math.random() * words.length);
  renderQuestion();
});

document.getElementById("answer-form").addEventListener("submit", (e) => {
  e.preventDefault();
  if (isChecked) {
    nextQuestion();
    return;
  }

  const userWord = document.getElementById("answer-word").value.trim().toLowerCase();
  const userPos = document.getElementById("answer-pos").value;

  if (!userPos) {
    alert("Bạn hãy chọn từ loại (Noun, Verb, Adj, Adv hoặc Phrase) trước khi kiểm tra nhé!");
    return;
  }

  const current = words[currentIndex];
  const targetWord = current.word.trim().toLowerCase();
  const wordCorrect = userWord === targetWord;
  const posCorrect = userPos === current.pos;

  isChecked = true;
  const feedbackBox = document.getElementById("feedback-box");
  const titleEl = document.getElementById("feedback-title");
  const detailEl = document.getElementById("feedback-detail");

  feedbackBox.classList.remove("hidden", "correct", "partial", "wrong");

  if (wordCorrect && posCorrect) {
    feedbackBox.classList.add("correct");
    titleEl.textContent = "✅ Chính xác hoàn toàn!";
    detailEl.textContent = "Bạn đã nhớ đúng cả từ tiếng Anh lẫn từ loại.";
  } else if (wordCorrect && !posCorrect) {
    feedbackBox.classList.add("partial");
    titleEl.textContent = "⚠️ Đúng từ vựng, nhưng nhầm từ loại!";
    detailEl.textContent = `Bạn chọn "${POS_LABELS[userPos]}", nhưng từ loại đúng là "${POS_LABELS[current.pos]}".`;
  } else if (!wordCorrect && posCorrect) {
    feedbackBox.classList.add("partial");
    titleEl.textContent = "⚠️ Đúng từ loại, nhưng sai chính tả từ tiếng Anh!";
    detailEl.textContent = `Bạn nhập "${userWord}", đáp án chuẩn là "${current.word}".`;
  } else {
    feedbackBox.classList.add("wrong");
    titleEl.textContent = "❌ Chưa chính xác";
    detailEl.textContent = `Bạn nhập "${userWord}" (${POS_LABELS[userPos]}). Xem đáp án chuẩn bên dưới nhé:`;
  }

  document.getElementById("reveal-word").textContent = current.word;
  document.getElementById("reveal-phonetic").textContent = current.phonetic || "";
  document.getElementById("reveal-pos").textContent = current.pos;
  document.getElementById("reveal-example").textContent = current.example
    ? `Ví dụ: "${current.example}"`
    : "";

  document.getElementById("check-btn").classList.add("hidden");
  speakWord(current.word);
});

document.getElementById("speak-feedback-btn").addEventListener("click", () => {
  if (words[currentIndex]) speakWord(words[currentIndex].word);
});

document.getElementById("next-question-btn").addEventListener("click", nextQuestion);

function nextQuestion() {
  currentIndex = (currentIndex + 1) % words.length;
  renderQuestion();
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function escapeAttr(str) {
  return String(str).replaceAll("'", "\\'");
}
