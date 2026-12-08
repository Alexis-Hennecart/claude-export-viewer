import DOMPurify from 'dompurify';
import { marked } from 'marked';
import { emptyMessage, exportName, fold, formatDate, parseArchive, transcript } from './archive.mjs';

const byId = id => document.getElementById(id);
const fileInput = byId('file');
const search = byId('search');
const list = byId('list');
const status = byId('status');
const title = byId('title');
const messagesPanel = byId('messages');
const activeThread = byId('thread-scroll');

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

function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

function plural(count, noun) {
  return count + ' ' + noun + (count === 1 ? '' : 's');
}

function setStatus(message = '', kind = 'notice') {
  status.hidden = !message;
  status.textContent = message;
  status.dataset.kind = kind;
}

function renderBody(text) {
  const body = element('div', '', 'message-body');
  if (!text.trim()) {
    body.textContent = emptyMessage;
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

  title.textContent = chat.name;
  const date = formatDate(chat.date);
  byId('details').textContent = [plural(chat.messages.length, 'message'), date].filter(Boolean).join(' · ');
  if (!chat.messages.length) messagesPanel.textContent = 'Cette conversation est vide.';

  const messages = document.createDocumentFragment();
  for (const message of chat.messages) {
    const article = element('article', '', message.isUser ? 'user' : 'assistant');
    const meta = element('div', '', 'message-meta');
    meta.append(element('strong', message.author));
    if (message.date) {
      const time = element('time', formatDate(message.date, true));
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
  const matches = chats.filter(chat => chat.searchable.includes(query));
  byId('count').textContent = plural(matches.length, 'conversation');
  if (!matches.includes(selected)) showChat(matches[0] ?? null);

  const items = document.createDocumentFragment();
  for (const chat of matches) {
    const button = element('button', chat.name);
    button.type = 'button';
    button.setAttribute('aria-current', String(chat === selected));
    if (chat.date) button.append(element('small', formatDate(chat.date)));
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
    setStatus('Choisissez le fichier conversations.json. Extrayez le ZIP d’abord si nécessaire.', 'error');
    return;
  }
  setStatus('Lecture du fichier…');
  try {
    const raw = await file.text();
    if (thisLoad !== loadId) return;
    const parsed = parseArchive(raw);
    if (!parsed.length) {
      setStatus('Aucune conversation trouvée. Vérifiez que vous avez ouvert le JSON des conversations.', 'error');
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
    if (thisLoad === loadId) setStatus('Impossible de lire ce JSON. Vérifiez que le fichier est complet.', 'error');
  }
}

function download(format) {
  if (!selected) return;
  const mime = format === 'md' ? 'text/markdown' : 'text/plain';
  const blob = new Blob([transcript(selected, format)], { type: mime + ';charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = exportName(selected.name, format);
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
  if (!event.dataTransfer.types.includes('Files')) return;
  event.preventDefault();
  dragDepth += 1;
  document.body.classList.add('dragging');
});
document.addEventListener('dragover', event => {
  if (!event.dataTransfer.types.includes('Files')) return;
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
  if (event.dataTransfer.files[0]) void openFile(event.dataTransfer.files[0]);
});
