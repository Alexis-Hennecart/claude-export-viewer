import { words } from './i18n.mjs';

const dateFormats = new Map();

export function fold(value) {
  return value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
}

function isoDate(value) {
  if (typeof value !== 'string' || !value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString();
}

export function formatDate(value, language = 'en', withTime = false) {
  if (!value) return '';
  const key = language + ':' + withTime;
  if (!dateFormats.has(key)) {
    const options = withTime ? { dateStyle: 'medium', timeStyle: 'short' } : { dateStyle: 'medium' };
    dateFormats.set(key, new Intl.DateTimeFormat(language, options));
  }
  return dateFormats.get(key).format(new Date(value));
}

export function chatName(chat, language) {
  return chat.name || words(language).untitled + ' ' + chat.number;
}

export function authorName(message, language) {
  const copy = words(language);
  return message.isUser ? copy.you : message.assistant ? 'Claude' :
    copy.message[0].toUpperCase() + copy.message.slice(1);
}

function messageText({ content, text }) {
  // Current exports store the displayed reply in typed content blocks.
  const blocks = Array.isArray(content)
    ? content.filter(block => block?.type === 'text' && typeof block.text === 'string' && block.text.trim())
        .map(block => block.text).join('\n\n')
    : typeof content === 'string' ? content : '';
  return blocks.trim() ? blocks : typeof text === 'string' ? text : '';
}

export function parseArchive(source) {
  const data = JSON.parse(source.replace(/^\uFEFF/, ''));
  const conversations = Array.isArray(data) ? data : (data?.conversations ?? [data]);
  if (!Array.isArray(conversations)) return [];

  return conversations
    .filter(record => Array.isArray(record?.chat_messages) || Array.isArray(record?.messages))
    .map((record, index) => {
      const rawName = record.name ?? record.title;
      const name = (typeof rawName === 'string' && rawName.trim()) || '';
      const rawMessages = Array.isArray(record.chat_messages) ? record.chat_messages : record.messages;
      const messages = rawMessages
        .filter(message => message && typeof message === 'object')
        .map(message => {
          const role = message.sender ?? message.role;
          const isUser = role === 'human' || role === 'user';
          return {
            isUser,
            assistant: role === 'assistant',
            text: messageText(message),
            date: isoDate(message.created_at)
          };
        });
      return {
        name, messages, number: index + 1,
        date: isoDate(record.updated_at) || isoDate(record.created_at),
        searchable: fold(name + '\n' + messages.map(message => message.text).join('\n'))
      };
    });
}

export function transcript(chat, format, language = 'en') {
  const markdown = format === 'md';
  const heading = markdown ? '# ' : '';
  const subheading = markdown ? '## ' : '';
  const separator = markdown ? '\n\n' : '\n';
  const oneLine = text => text.replace(/\s*\r?\n\s*/g, ' ');
  const title = heading + oneLine(chatName(chat, language));
  const messages = chat.messages.map(message => {
    const date = formatDate(message.date, language, true);
    const author = authorName(message, language) + (date ? ' · ' + date : '');
    return subheading + author + separator + (message.text || words(language).emptyMessage);
  });
  return [title, ...messages].join('\n\n') + '\n';
}

export function exportName(name, format) {
  let base = name.replace(/[<>:"/\\|?*\p{Cc}]/gu, '_').trim();
  base = Array.from(base).slice(0, 60).join('').replace(/[ .]+$/u, '');
  if (/^(con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:\.|$)/iu.test(base)) base = '_' + base;
  return (base || 'conversation') + '.' + format;
}
