const state = {
  manifest: null,
  chapters: [],
  current: null,
  cache: new Map(),
  done: new Set(JSON.parse(localStorage.getItem("mba-learning-done") || "[]"))
};

const nav = document.querySelector("#chapterNav");
const search = document.querySelector("#search");
const content = document.querySelector("#content");
const pageTitle = document.querySelector("#pageTitle");
const pageSubtitle = document.querySelector("#pageSubtitle");
const markDone = document.querySelector("#markDone");
const copyLink = document.querySelector("#copyLink");
const progressText = document.querySelector("#progressText");
const progressBar = document.querySelector("#progressBar");
const chapterInsight = document.querySelector("#chapterInsight");

const insights = {
  overview: "先把 MBA 理解为经营判断系统，而不是课程名称合集。",
  curriculum: "课程给共同语言，人脉放大机会，真实场景校准判断。",
  "accounting-finance": "财务不是限制想象力，而是让风险和资源配置变清楚。",
  "market-growth": "增长从客户改变行为开始，不从曝光和流量开始。",
  "operations-analytics": "运营让公司可复制，数据让学习速度可管理。",
  "strategy-economics": "没有取舍就没有战略，只有更忙的执行。",
  "leadership-org": "创业者的上限，常常是组织学习和协作的上限。",
  entrepreneurship: "创业课把所有 MBA 模块压缩到不确定性里训练。",
  "cases-network": "人脉有价值，但它放大的是可信行动，不是空泛身份。",
  "learning-plan": "少读概念，多做输出物，才像 MBA 式训练。",
  sources: "来源用于校准课程事实，章节用于提炼稳定能力结构。"
};

init();

async function init() {
  try {
    const response = await fetch("content/manifest.json");
    state.manifest = await response.json();
    state.chapters = state.manifest.chapters;
    renderNav();
    updateProgress();
    bindEvents();
    await route();
    preloadChapters();
  } catch (error) {
    content.innerHTML = `<p>内容加载失败：${escapeHtml(error.message)}</p>`;
  }
}

function bindEvents() {
  window.addEventListener("hashchange", route);
  search.addEventListener("input", renderNav);
  markDone.addEventListener("click", toggleDone);
  copyLink.addEventListener("click", copyCurrentLink);
}

async function route() {
  const id = location.hash.replace(/^#\/?/, "") || state.chapters[0].id;
  const chapter = state.chapters.find((item) => item.id === id) || state.chapters[0];
  state.current = chapter;
  await loadChapter(chapter);
  renderNav();
}

async function loadChapter(chapter) {
  pageTitle.textContent = chapter.title;
  pageSubtitle.textContent = chapter.subtitle;
  chapterInsight.textContent = insights[chapter.id] || "把课程翻译成经营动作。";
  markDone.textContent = state.done.has(chapter.id) ? "取消完成" : "标记完成";

  const markdown = await getMarkdown(chapter);
  content.innerHTML = renderMarkdown(stripFrontmatter(markdown));
  document.title = `${chapter.title} | MBA for Founders`;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function getMarkdown(chapter) {
  if (state.cache.has(chapter.id)) return state.cache.get(chapter.id);
  const response = await fetch(`content/${chapter.file}`);
  if (!response.ok) throw new Error(`无法读取 ${chapter.file}`);
  const markdown = await response.text();
  state.cache.set(chapter.id, markdown);
  return markdown;
}

function renderNav() {
  const term = search.value.trim().toLowerCase();
  const list = state.chapters.filter((chapter) => {
    const haystack = `${chapter.title} ${chapter.subtitle} ${chapter.tags.join(" ")}`.toLowerCase();
    return haystack.includes(term);
  });

  nav.innerHTML = list
    .map((chapter) => {
      const active = state.current?.id === chapter.id ? " active" : "";
      const done = state.done.has(chapter.id) ? " done" : "";
      return `
        <button class="chapter-link${active}${done}" type="button" data-id="${chapter.id}">
          <span class="meta"><span>${chapter.duration}</span><span class="done-dot" aria-hidden="true"></span></span>
          <span class="title">${escapeHtml(chapter.title)}</span>
          <span class="meta">${escapeHtml(chapter.subtitle)}</span>
        </button>
      `;
    })
    .join("");

  nav.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => {
      location.hash = button.dataset.id;
    });
  });
}

function updateProgress() {
  const total = state.chapters.length;
  const complete = state.chapters.filter((chapter) => state.done.has(chapter.id)).length;
  progressText.textContent = `${complete}/${total}`;
  progressBar.style.width = total ? `${Math.round((complete / total) * 100)}%` : "0";
}

function toggleDone() {
  if (!state.current) return;
  if (state.done.has(state.current.id)) {
    state.done.delete(state.current.id);
  } else {
    state.done.add(state.current.id);
  }
  localStorage.setItem("mba-learning-done", JSON.stringify([...state.done]));
  markDone.textContent = state.done.has(state.current.id) ? "取消完成" : "标记完成";
  updateProgress();
  renderNav();
}

async function copyCurrentLink() {
  const url = `${location.origin}${location.pathname}#${state.current?.id || ""}`;
  try {
    await navigator.clipboard.writeText(url);
    copyLink.textContent = "已复制";
    setTimeout(() => {
      copyLink.textContent = "复制链接";
    }, 1200);
  } catch {
    copyLink.textContent = "复制失败";
    setTimeout(() => {
      copyLink.textContent = "复制链接";
    }, 1200);
  }
}

function preloadChapters() {
  state.chapters.forEach((chapter) => {
    getMarkdown(chapter).catch(() => undefined);
  });
}

function stripFrontmatter(markdown) {
  return markdown.replace(/^---[\s\S]*?---\s*/, "");
}

function renderMarkdown(markdown) {
  const lines = markdown.split(/\r?\n/);
  const html = [];
  let listType = null;
  let paragraph = [];
  let quote = [];
  let table = [];

  const flushParagraph = () => {
    if (!paragraph.length) return;
    html.push(`<p>${inline(paragraph.join(" "))}</p>`);
    paragraph = [];
  };

  const flushList = () => {
    if (!listType) return;
    html.push(`</${listType}>`);
    listType = null;
  };

  const flushQuote = () => {
    if (!quote.length) return;
    html.push(`<blockquote>${quote.map((item) => `<p>${inline(item)}</p>`).join("")}</blockquote>`);
    quote = [];
  };

  const flushTable = () => {
    if (table.length < 2) {
      table = [];
      return;
    }
    const rows = table.filter((row) => !/^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(row));
    const cells = rows.map((row) => row.replace(/^\||\|$/g, "").split("|").map((cell) => cell.trim()));
    const [head, ...body] = cells;
    html.push("<table>");
    html.push(`<thead><tr>${head.map((cell) => `<th>${inline(cell)}</th>`).join("")}</tr></thead>`);
    html.push(`<tbody>${body.map((row) => `<tr>${row.map((cell) => `<td>${inline(cell)}</td>`).join("")}</tr>`).join("")}</tbody>`);
    html.push("</table>");
    table = [];
  };

  const flushAll = () => {
    flushParagraph();
    flushList();
    flushQuote();
    flushTable();
  };

  for (const line of lines) {
    if (line.includes("|") && /^\s*\|?.+\|.+/.test(line)) {
      flushParagraph();
      flushList();
      flushQuote();
      table.push(line);
      continue;
    }

    flushTable();

    if (!line.trim()) {
      flushAll();
      continue;
    }

    if (line.startsWith(">")) {
      flushParagraph();
      flushList();
      quote.push(line.replace(/^>\s?/, ""));
      continue;
    }

    const heading = line.match(/^(#{1,3})\s+(.*)$/);
    if (heading) {
      flushAll();
      const level = heading[1].length;
      html.push(`<h${level}>${inline(heading[2])}</h${level}>`);
      continue;
    }

    if (/^---+$/.test(line.trim())) {
      flushAll();
      html.push("<hr>");
      continue;
    }

    const unordered = line.match(/^\s*-\s+(.*)$/);
    if (unordered) {
      flushParagraph();
      flushQuote();
      if (listType !== "ul") {
        flushList();
        html.push("<ul>");
        listType = "ul";
      }
      html.push(`<li>${inline(unordered[1])}</li>`);
      continue;
    }

    const ordered = line.match(/^\s*\d+\.\s+(.*)$/);
    if (ordered) {
      flushParagraph();
      flushQuote();
      if (listType !== "ol") {
        flushList();
        html.push("<ol>");
        listType = "ol";
      }
      html.push(`<li>${inline(ordered[1])}</li>`);
      continue;
    }

    flushList();
    flushQuote();
    paragraph.push(line.trim());
  }

  flushAll();
  return html.join("\n");
}

function inline(value) {
  return escapeHtml(value)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noreferrer">$1</a>')
    .replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noreferrer">$1</a>');
}

function escapeHtml(value) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

