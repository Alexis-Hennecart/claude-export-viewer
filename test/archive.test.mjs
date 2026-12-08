import test from 'node:test';
import assert from 'node:assert/strict';
import { authorName, exportName, fold, parseArchive, transcript } from '../src/archive.mjs';

const archive = [
  {
    name: 'Échange sur les étoiles',
    created_at: '2026-01-02T10:00:00Z',
    chat_messages: [
      { sender: 'human', text: 'Bonjour !' },
      {
        sender: 'assistant',
        content: [
          { type: 'text', text: 'Voici un **exemple**.' },
          { type: 'tool_use', input: { value: 'internal tool data' } },
          { type: 'text', text: '```js\n42\n```' }
        ]
      },
      { sender: 'assistant', text: 'Legacy message', content: [] }
    ]
  },
  { name: '', chat_messages: [] }
];

test('reads text blocks and legacy text in source order', () => {
  const [chat, empty] = parseArchive('\uFEFF' + JSON.stringify(archive));
  assert.equal(chat.name, 'Échange sur les étoiles');
  assert.equal(chat.date, '2026-01-02T10:00:00.000Z');
  assert.deepEqual(chat.messages.map(message => [authorName(message, 'fr'), message.text]), [
    ['Vous', 'Bonjour !'],
    ['Claude', 'Voici un **exemple**.\n\n```js\n42\n```'],
    ['Claude', 'Legacy message']
  ]);
  assert.ok(chat.searchable.includes(fold('ÉTOILES')));
  assert.ok(chat.searchable.includes(fold('exemple')));
  assert.equal(empty.messages.length, 0);
});

test('accepts a wrapped or standalone conversation and rejects unrelated data', () => {
  const wrapped = parseArchive(JSON.stringify({ conversations: archive }));
  assert.equal(wrapped.length, 2);
  assert.deepEqual(parseArchive(JSON.stringify(archive[0])), wrapped.slice(0, 1));
  assert.equal(parseArchive('{"memories":[]}').length, 0);
  assert.throws(() => parseArchive('{"cut'), SyntaxError);

  const [fallback] = parseArchive('{"chat_messages":"invalid","messages":[{"role":"user","content":"Hi"}]}');
  assert.equal(fallback.messages[0].text, 'Hi');
});

test('exports a complete transcript and a portable filename', () => {
  const [chat] = parseArchive(JSON.stringify(archive));
  assert.match(transcript(chat, 'md', 'fr'), /^# Échange sur les étoiles\n\n## Vous\n\nBonjour !/u);
  assert.match(transcript(chat, 'md', 'fr'), /```js\n42\n```/u);
  assert.match(transcript(chat, 'txt', 'fr'), /Vous\nBonjour !\n\nClaude/u);
  assert.equal(exportName('Projet: capteur/a', 'txt'), 'Projet_ capteur_a.txt');
  assert.equal(exportName('NUL', 'md'), '_NUL.md');
  assert.equal(exportName('...', 'txt'), 'conversation.txt');
});
