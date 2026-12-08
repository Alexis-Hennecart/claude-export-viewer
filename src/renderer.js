import DOMPurify from 'dompurify';
import { marked } from 'marked';
import { authorName, chatName, exportName, fold, formatDate, parseArchive, transcript } from './archive.mjs';
import { countLabel, words } from './i18n.mjs';
import { loadPreferences, savePreferences } from './preferences.mjs';
import { version } from '../package.json';

const byId = id => document.getElementById(id);
const fileInput = byId('file');
const search = byId('search');
const list = byId('list');
const status = byId('status');
const title = byId('title');
const messagesPanel = byId('messages');
const activeThread = byId('thread-scroll');
const dialog = byId('preferences');
const languageSelect = byId('language');
const themeSelect = byId('theme');
const themeToggle = byId('theme-toggle');
const systemDark = matchMedia('(prefers-color-scheme: dark)');
const preferences = loadPreferences(localStorage);

const markdownTags = [
  'p', 'br', 'em', 'strong', 'del', 's', 'code', 'pre', 'ul', 'ol', 'li',
  'blockquote', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'hr',
  'table', 'thead', 'tbody', 'tr', 'th', 'td'
];

const markdownRenderer = new marked.Renderer();
markdownRenderer.html = ({ text }) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

let chats = [];
let selected = null;
let loadId = 0;
let dragDepth = 0;
let statusKey = '';

function t(key) {
  return words(preferences.language)[key];
}

function chatTitle(chat) {
  return chatName(chat, preferences.language);
}

function displayDate(date, withTime = false) {
  return formatDate(date, preferences.language, withTime);
}

function applyTheme() {
  const dark = preferences.theme === 'dark' || (preferences.theme === 'system' && systemDark.matches);
  document.documentElement.dataset.theme = preferences.theme;
  themeSelect.value = preferences.theme;
  const label = t(dark ? 'useLight' : 'useDark');
  themeToggle.setAttribute('aria-label', label);
  themeToggle.title = label;
  themeToggle.firstElementChild.textContent = dark ? '☀' : '☾';
}

function updateLanguage() {
  document.documentElement.lang = preferences.language;
  languageSelect.value = preferences.language;
  for (const node of document.querySelectorAll('[data-text]')) node.textContent = t(node.dataset.text);
  for (const node of document.querySelectorAll('[data-label]')) node.setAttribute('aria-label', t(node.dataset.label));
  search.placeholder = t(search.dataset.placeholder);
  byId('settings').title = t('settings');
  byId('preferences-title').textContent = t(preferences.completed ? 'settings' : 'setup');
  status.textContent = statusKey ? t(statusKey) : '';
  applyTheme();

  if (chats.length) {
    const threadTop = activeThread.scrollTop;
    const listTop = list.scrollTop;
    showChat(selected);
    updateList();
    activeThread.scrollTop = threadTop;
    list.scrollTop = listTop;
  }
  window.viewer?.setMenuLanguage(preferences.language);
}

function changeTheme(theme) {
  preferences.theme = theme;
  applyTheme();
  savePreferences(localStorage, preferences);
}

function showPreferences() {
  byId('onboarding').hidden = preferences.completed;
  byId('about').hidden = !preferences.completed;
  byId('finish').hidden = preferences.completed;
  byId('close-settings').hidden = !preferences.completed;
  byId('preferences-title').textContent = t(preferences.completed ? 'settings' : 'setup');
  dialog.showModal();
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

function setStatus(key = '', kind = 'notice') {
  statusKey = key;
  status.hidden = !key;
  status.textContent = key ? t(key) : '';
  status.dataset.kind = kind;
}

function renderBody(text) {
  const body = element('div', '', 'message-body');
  if (!text.trim()) {
    body.textContent = t('emptyMessage');
    return body;
  }
  // Imported markup can format messages, while the allowlist strips links, remote media and active HTML.
  const fragment = DOMPurify.sanitize(marked.parse(text, { breaks: true, renderer: markdownRenderer }), {
    ALLOWED_TAGS: markdownTags,
    ALLOWED_ATTR: ['start'],
    ALLOW_DATA_ATTR: false,
    ALLOW_ARIA_ATTR: false,
    RETURN_DOM_FRAGMENT: true
  });
  const tables = fragment.querySelectorAll('table');
  for (const table of tables) {
    const wrapper = element('div', '', 'table-scroll');
    table.replaceWith(wrapper);
    wrapper.append(table);
  }
  body.append(fragment);
  if (!body.textContent.trim()) body.textContent = text;
  return body;
}

function showChat(chat, focusTitle = false) {
  selected = chat;
  byId('chat').hidden = !chat;
  byId('no-results').hidden = Boolean(chat) || !chats.length;
  messagesPanel.replaceChildren();
  if (!chat) return;

  title.textContent = chatTitle(chat);
  const date = displayDate(chat.date);
  byId('details').textContent = [countLabel(chat.messages.length, 'message', preferences.language), date].filter(Boolean).join(' · ');
  if (!chat.messages.length) messagesPanel.textContent = t('emptyChat');

  const messages = document.createDocumentFragment();
  for (const message of chat.messages) {
    const article = element('article', '', message.isUser ? 'user' : 'assistant');
    const meta = element('div', '', 'message-meta');
    meta.append(element('strong', authorName(message, preferences.language)));
    if (message.date) {
      const time = element('time', displayDate(message.date, true));
      time.dateTime = message.date;
      meta.append(time);
    }
    article.append(meta, renderBody(message.text));
    messages.append(article);
  }
  messagesPanel.append(messages);
  activeThread.scrollTop = 0;
  if (focusTitle) title.focus();
}

function updateList() {
  const query = fold(search.value.trim());
  const matches = chats.filter(chat => chat.searchable.includes(query) || (!chat.name && fold(chatTitle(chat)).includes(query)));
  byId('count').textContent = countLabel(matches.length, 'conversation', preferences.language);
  if (!matches.includes(selected)) showChat(matches[0] ?? null);

  const items = document.createDocumentFragment();
  for (const chat of matches) {
    const button = element('button', chatTitle(chat));
    button.type = 'button';
    button.setAttribute('aria-current', String(chat === selected));
    if (chat.date) button.append(element('small', displayDate(chat.date)));
    button.addEventListener('click', () => {
      list.querySelector('[aria-current=true]')?.setAttribute('aria-current', 'false');
      button.setAttribute('aria-current', 'true');
      showChat(chat, true);
    });
    items.append(button);
  }
  list.replaceChildren(items);
  list.scrollTop = 0;
}

async function openFile(file) {
  const thisLoad = ++loadId;
  if (!/\.json$/i.test(file.name)) {
    setStatus('fileType', 'error');
    return;
  }
  setStatus('reading');
  try {
    const raw = await file.text();
    if (thisLoad !== loadId) return;
    const parsed = parseArchive(raw);
    if (!parsed.length) {
      setStatus('notFound', 'error');
      return;
    }
    chats = parsed;
    search.value = '';
    selected = null;
    byId('file-name').textContent = file.name;
    byId('file-name').title = file.name;
    byId('welcome').hidden = true;
    byId('reader').hidden = false;
    updateList();
    setStatus();
  } catch {
    if (thisLoad === loadId) setStatus('invalid', 'error');
  }
}

function download(format) {
  if (!selected) return;
  const mime = format === 'md' ? 'text/markdown' : 'text/plain';
  const blob = new Blob([transcript(selected, format, preferences.language)], { type: mime + ';charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = exportName(chatTitle(selected), format);
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

for (const id of ['open', 'choose']) byId(id).addEventListener('click', () => fileInput.click());
for (const button of document.querySelectorAll('[data-export]')) {
  button.addEventListener('click', () => download(button.dataset.export));
}

fileInput.addEventListener('change', () => {
  const file = fileInput.files[0];
  fileInput.value = '';
  if (file) void openFile(file);
});
search.addEventListener('input', updateList);

document.addEventListener('keydown', event => {
  if (dialog.open) return;
  if (!(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey) return;
  if (event.key.toLowerCase() === 'o') {
    event.preventDefault();
    fileInput.click();
  }
  if (event.key.toLowerCase() === 'f' && chats.length) {
    event.preventDefault();
    search.focus();
    search.select();
  }
});

document.addEventListener('dragenter', event => {
  if (dialog.open || !event.dataTransfer.types.includes('Files')) return;
  event.preventDefault();
  dragDepth += 1;
  document.body.classList.add('dragging');
});
document.addEventListener('dragover', event => {
  if (dialog.open || !event.dataTransfer.types.includes('Files')) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = 'copy';
});
document.addEventListener('dragleave', () => {
  dragDepth = Math.max(0, dragDepth - 1);
  if (!dragDepth) document.body.classList.remove('dragging');
});
document.addEventListener('drop', event => {
  event.preventDefault();
  dragDepth = 0;
  document.body.classList.remove('dragging');
  if (!dialog.open && event.dataTransfer.files[0]) void openFile(event.dataTransfer.files[0]);
});


languageSelect.addEventListener('change', () => {
  preferences.language = languageSelect.value;
  updateLanguage();
  savePreferences(localStorage, preferences);
});
themeSelect.addEventListener('change', () => changeTheme(themeSelect.value));
systemDark.addEventListener('change', applyTheme);
themeToggle.addEventListener('click', () => {
  const dark = preferences.theme === 'dark' || (preferences.theme === 'system' && systemDark.matches);
  changeTheme(dark ? 'light' : 'dark');
});
byId('settings').addEventListener('click', showPreferences);
byId('close-settings').addEventListener('click', () => dialog.close());
byId('acknowledge').addEventListener('change', event => {
  byId('finish').disabled = !event.target.checked;
});
dialog.addEventListener('cancel', event => {
  if (!preferences.completed) event.preventDefault();
});
byId('preferences-form').addEventListener('submit', event => {
  event.preventDefault();
  if (preferences.completed || !byId('acknowledge').checked) return;
  preferences.completed = true;
  savePreferences(localStorage, preferences);
  dialog.close();
  byId('choose').focus();
});

byId('version').textContent = version;
updateLanguage();
if (!preferences.completed) showPreferences();
