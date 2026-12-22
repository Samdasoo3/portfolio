// Node.js 내장 모듈만 사용하는 로직 테스트 (브라우저/외부 라이브러리 불필요)
// 실제 프로젝트의 JavaScript를 모의 DOM과 API 응답으로 실행한다.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

const code = readFileSync(new URL('../js/script.js', import.meta.url), 'utf8');

function fakeElement(id = '') {
  const classes = new Set();
  const listeners = {};
  const attributes = {};
  const element = {
    id, name: id, value: '', hidden: false, dataset: {}, innerHTML: '', textContent: '',
    classList: {
      add: (value) => classes.add(value),
      remove: (value) => classes.delete(value),
      contains: (value) => classes.has(value),
      toggle(value, force) {
        const next = force ?? !classes.has(value);
        if (next) classes.add(value); else classes.delete(value);
        return next;
      }
    },
    addEventListener: (event, callback) => { listeners[event] = callback; },
    setAttribute: (name, value) => { attributes[name] = value; },
    getAttribute: (name) => attributes[name],
    querySelectorAll: () => [],
    emit: (event, data = {}) => listeners[event]?.(data),
    focus: () => { element.focused = true; },
    scrollIntoView: () => { element.scrolled = true; }
  };
  return element;
}

const settle = () => new Promise((resolve) => setImmediate(resolve));
const repo = (name, language = 'HTML', description = 'sample') => ({ name, language, description, stargazers_count: 3, forks_count: 1 });
const response = (data, status = 200) => ({ status, ok: status >= 200 && status < 300, json: async () => data });

function setup(fetchResponse, storage = new Map()) {
  const elements = new Map();
  const get = (selector) => {
    if (!elements.has(selector)) elements.set(selector, fakeElement(selector.slice(1)));
    return elements.get(selector);
  };
  const fields = ['#name', '#email', '#message'].map(get);
  get('#typed-word').textContent = '구현합니다.';
  get('#typed-word').replaceChildren = (...children) => { get('#typed-word').children = children; };
  get('#contact-form').querySelectorAll = () => fields;
  get('#contact-form').reset = () => fields.forEach((field) => { field.value = ''; });
  const root = fakeElement('root');
  const device = { matches: false, addEventListener() {} };
  const scrollListeners = {};
  const window = {
    matchMedia: () => device,
    addEventListener: (event, callback) => { scrollListeners[event] = callback; },
    scrollY: 0,
    scrollTo: ({ top }) => { window.scrollY = top; scrollListeners.scroll?.(); }
  };
  const context = createContext({
    FormData, AbortSignal,
    document: { createElement: fakeElement, documentElement: root, querySelector: get, querySelectorAll: () => [], addEventListener() {} },
    window,
    localStorage: { getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) },
    fetch: fetchResponse,
    console
  });
  runInContext(code, context);
  return { get, root, window, scroll: (y) => { window.scrollY = y; scrollListeners.scroll(); }, storage };
}

// UI 로딩 상태와 성공 응답, HTML 이스케이프, 언어 필터
let resolveFetch;
const browser = setup(() => new Promise((resolve) => { resolveFetch = resolve; }));
assert.match(browser.get('#project-status').innerHTML, /로딩 중/);
assert.equal(browser.get('#project-grid').getAttribute('aria-busy'), 'true');
resolveFetch(response([repo('web', 'HTML', '<b>unsafe</b>'), repo('quiz', 'Python')]));
await settle();
assert.equal(browser.get('#project-status').hidden, true);
assert.match(browser.get('#project-grid').innerHTML, /web/);
assert.match(browser.get('#project-grid').innerHTML, /&lt;b&gt;unsafe&lt;\/b&gt;/);
assert.match(browser.get('#project-grid').innerHTML, /quiz/);
browser.get('#project-filters').emit('click', { target: { closest: () => ({ dataset: { language: 'Python' } }) } });
assert.match(browser.get('#project-grid').innerHTML, /quiz/);
assert.doesNotMatch(browser.get('#project-grid').innerHTML, />web/);
console.log('PASS: loading, success, escaping, language filter');

// 빈 배열
const empty = setup(async () => response([]));
await settle();
assert.match(empty.get('#project-status').textContent, /표시할 프로젝트가 없습니다/);
assert.equal(empty.get('#retry-button').hidden, true);
console.log('PASS: empty state');

// HTTP 403과 재시도
let calls = 0;
const limited = setup(async () => (++calls === 1 ? response({}, 403) : response([repo('retry-ok')])));
await settle();
assert.match(limited.get('#project-status').textContent, /프로젝트를 불러올 수 없습니다/);
assert.match(limited.get('#project-status').textContent, /요청 한도/);
assert.equal(limited.get('#retry-button').hidden, false);
await limited.get('#retry-button').emit('click');
assert.equal(limited.get('#retry-button').hidden, true);
assert.match(limited.get('#project-grid').innerHTML, /retry-ok/);
console.log('PASS: 403 error and successful retry');

const failed = setup(async () => { throw new Error('Failed to fetch'); });
await settle();
assert.match(failed.get('#project-status').textContent, /인터넷 연결/);
console.log('PASS: network error');

// 테마와 새로고침에 해당하는 재초기화
assert.equal(browser.root.dataset.theme, 'light');
browser.get('#theme-toggle').emit('click');
assert.equal(browser.root.dataset.theme, 'dark');
const reloaded = setup(async () => response([]), browser.storage);
assert.equal(reloaded.root.dataset.theme, 'dark');
console.log('PASS: dark mode persistence');

// 모바일 메뉴와 스크롤 임계값
browser.get('#hamburger').emit('click');
assert.equal(browser.get('#nav-menu').classList.contains('active'), true);
browser.get('#hamburger').emit('click');
assert.equal(browser.get('#nav-menu').classList.contains('active'), false);
browser.scroll(59);
assert.equal(browser.get('#site-header').classList.contains('scrolled'), false);
browser.scroll(60);
assert.equal(browser.get('#site-header').classList.contains('scrolled'), true);
browser.scroll(299);
assert.equal(browser.get('#scroll-top').hidden, true);
browser.scroll(300);
assert.equal(browser.get('#scroll-top').hidden, false);
browser.get('#scroll-top').emit('click');
assert.equal(browser.window.scrollY, 0);
console.log('PASS: hamburger menu, scroll thresholds, scroll top');

// 폼 제출 차단, 필수값, 이메일 형식, 수정 후 성공
const form = browser.get('#contact-form');
let prevented = false;
form.emit('submit', { preventDefault: () => { prevented = true; } });
assert.equal(prevented, true);
assert.match(browser.get('#name-error').textContent, /이름/);
assert.match(browser.get('#message-error').textContent, /메시지/);
browser.get('#name').value = '테스트';
browser.get('#message').value = '안녕하세요';
browser.get('#email').value = 'wrong-email';
browser.get('#email').emit('input');
assert.match(browser.get('#email-error').textContent, /형식/);
browser.get('#email').value = 'test@example.com';
browser.get('#email').emit('input');
assert.equal(browser.get('#email-error').textContent, '');
const submit = () => form.emit('submit', { preventDefault() {} });
await submit();
assert.match(browser.get('#form-success').textContent, /준비 중/);
assert.equal(browser.get('#name').value, '테스트');
form.dataset.endpoint = 'https://example.invalid/test';
const pending = submit();
assert.equal(browser.get('#send-button').disabled, true);
const firstRequest = resolveFetch;
await submit();
assert.equal(resolveFetch, firstRequest);
resolveFetch(response({}, 429));
await pending;
assert.match(browser.get('#form-success').textContent, /잠시 후/);
assert.equal(browser.get('#send-button').disabled, false);
assert.equal(browser.get('#message').value, '안녕하세요');
const retry = submit();
resolveFetch(response({ ok: true }));
await retry;
assert.match(browser.get('#form-success').textContent, /접수/);
assert.equal(browser.get('#form-success').hidden, false);
assert.equal(browser.get('#name').value, '');
console.log('PASS: required fields, invalid email, input and successful submit');

assert.equal(browser.get('#typed-word').children.map(span => span.textContent).join(''), '구현합니다.');
console.log('PASS: typing characters, missing endpoint, duplicate submit, 429 and retry');
console.log('All logic checks passed. Browser layout and live API require separate verification.');
