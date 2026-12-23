import { api } from "./api.js";
import { escapeHtml, toast } from "./ui.js";
import { isStorageFull, loadLimits } from "./limits.js";

const richEditors = new Map();

export function createRichEditor(containerId, options = {}) {
  const container = document.getElementById(containerId);
  if (!container) return null;

  const toolbar = document.createElement("div");
  toolbar.className = "rich-toolbar";
  const area = document.createElement("div");
  area.className = "rich-area";
  area.contentEditable = "true";
  area.setAttribute("role", "textbox");
  area.setAttribute("aria-multiline", "true");
  area.dataset.placeholder = options.placeholder || "Write here...";
  const fileInput = document.createElement("input");
  fileInput.type = "file";
  fileInput.className = "hidden";
  fileInput.accept = "image/webp,image/jpeg,image/png,image/gif,image/avif";

  container.appendChild(toolbar);
  container.appendChild(area);
  container.appendChild(fileInput);

  let savedRange = null;

  const saveSelection = () => {
    const selection = window.getSelection();
    if (selection && selection.rangeCount && area.contains(selection.anchorNode)) {
      savedRange = selection.getRangeAt(0).cloneRange();
    }
  };

  const restoreSelection = () => {
    area.focus();
    if (savedRange) {
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(savedRange);
    }
  };

  const notifyInput = () => {
    if (typeof options.onInput === "function") options.onInput(editor);
  };

  const exec = (command, value = null) => {
    restoreSelection();
    document.execCommand(command, false, value);
    saveSelection();
    notifyInput();
  };

  const insertHtml = (html) => {
    restoreSelection();
    document.execCommand("insertHTML", false, html);
    saveSelection();
    notifyInput();
  };

  const addButton = (label, title, handler) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "rich-btn";
    button.title = title;
    button.innerHTML = label;
    button.addEventListener("mousedown", (event) => event.preventDefault());
    button.addEventListener("click", handler);
    toolbar.appendChild(button);
    return button;
  };

  const addSeparator = () => {
    const separator = document.createElement("span");
    separator.className = "rich-btn-sep";
    toolbar.appendChild(separator);
  };

  addButton("<b>B</b>", "Bold", () => exec("bold"));
  addButton("<i>I</i>", "Italic", () => exec("italic"));
  addButton("<u>U</u>", "Underline", () => exec("underline"));
  addSeparator();
  addButton("H2", "Heading 2", () => exec("formatBlock", "h2"));
  addButton("H3", "Heading 3", () => exec("formatBlock", "h3"));
  addButton("P", "Paragraph", () => exec("formatBlock", "p"));
  addSeparator();
  addButton("• List", "Bullet list", () => exec("insertUnorderedList"));
  addButton("1. List", "Numbered list", () => exec("insertOrderedList"));
  addSeparator();
  addButton("Link", "Insert link", () => {
    saveSelection();
    const url = prompt("Link URL (https://...):", "https://");
    if (!url) return;
    let href = url.trim();
    if (!/^[a-z][a-z0-9+.-]*:/i.test(href)) href = `https://${href}`;
    const selection = window.getSelection();
    restoreSelection();
    if (selection && !selection.isCollapsed) {
      document.execCommand("createLink", false, href);
    } else {
      insertHtml(`<a href="${escapeHtml(href)}" target="_blank" rel="noopener">${escapeHtml(href)}</a>`);
    }
    saveSelection();
    notifyInput();
  });
  addButton("Image", "Upload and insert image", () => {
    saveSelection();
    if (isStorageFull()) {
      toast("Storage limit reached (max 1 GB). Delete some images before uploading more.", true);
      return;
    }
    fileInput.value = "";
    fileInput.click();
  });
  addButton("Clear", "Clear formatting", () => exec("removeFormat"));

  for (const extra of options.buttons || []) {
    addSeparator();
    addButton(extra.label, extra.title || extra.label, () => {
      saveSelection();
      if (extra.text) {
        restoreSelection();
        document.execCommand("insertText", false, extra.text);
      } else if (extra.html) {
        insertHtml(extra.html);
      } else if (typeof extra.action === "function") {
        extra.action(editor);
      }
      saveSelection();
      notifyInput();
    });
  }

  fileInput.addEventListener("change", async () => {
    const file = fileInput.files[0];
    if (!file) return;
    if (isStorageFull()) {
      toast("Storage limit reached (max 1 GB). Delete some images before uploading more.", true);
      fileInput.value = "";
      return;
    }
    try {
      const formData = new FormData();
      formData.append("file", file);
      const result = await api("/api/admin/content-images", { method: "POST", body: formData });
      restoreSelection();
      insertHtml(`<img src="${escapeHtml(result.url)}" alt="">`);
      saveSelection();
      notifyInput();
      toast("Image inserted");
    } catch (error) {
      toast(error.message, true);
      loadLimits();
    } finally {
      fileInput.value = "";
    }
  });

  area.addEventListener("keyup", saveSelection);
  area.addEventListener("mouseup", saveSelection);
  area.addEventListener("input", () => {
    saveSelection();
    notifyInput();
  });

  const editor = {
    area,
    getHtml: () => area.innerHTML.trim(),
    setHtml: (html) => {
      area.innerHTML = html || "";
      savedRange = null;
    },
    insertText: (text) => {
      restoreSelection();
      document.execCommand("insertText", false, text);
      saveSelection();
      notifyInput();
    },
  };

  richEditors.set(containerId, editor);
  return editor;
}

export function getEditorHtml(id) {
  return richEditors.get(id)?.getHtml() || "";
}

export function setEditorHtml(id, html) {
  richEditors.get(id)?.setHtml(html || "");
}

export function initializeRichEditors() {
  createRichEditor("event-content-editor", {
    placeholder: "Write the event description...",
  });
  createRichEditor("popup-content-editor", {
    placeholder: "Write the popup message...",
  });
  createRichEditor("newsletter-template-editor", {
    placeholder: "Write the newsletter content...",
    buttons: [
      { label: "{{title}}", title: "Insert event title", text: "{{title}}" },
      { label: "{{date}}", title: "Insert event date", text: "{{date}}" },
      { label: "{{slug}}", title: "Insert event slug", text: "{{slug}}" },
    ],
  });
}
