/* 변경 가능한 설정값 */
const GITHUB_USERNAME = 'Samdasoo3';
const THEME_KEY = 'samdasoo-portfolio-theme';
const NAV_SCROLL_THRESHOLD = 60;
const TOP_SCROLL_THRESHOLD = 300;
const REVEAL_THRESHOLD = 0.2;

/* DOM 요소 선택: HTML의 id와 CSS 선택자로 요소를 가져온다. */
const root = document.documentElement;
const header = document.querySelector('#site-header');
const menu = document.querySelector('#nav-menu');
const hamburger = document.querySelector('#hamburger');
const themeToggle = document.querySelector('#theme-toggle');
const themeIcon = document.querySelector('#theme-icon');
const scrollTop = document.querySelector('#scroll-top');
const projectGrid = document.querySelector('#project-grid');
const projectStatus = document.querySelector('#project-status');
const projectFilters = document.querySelector('#project-filters');
const retryButton = document.querySelector('#retry-button');
const contactForm = document.querySelector('#contact-form');
const formSuccess = document.querySelector('#form-success');
const fields = Array.from(contactForm.querySelectorAll('input, textarea'));

// 한글 다섯 글자를 차례로 드러내고 마침표를 붙인다.
const typedWord = document.querySelector('#typed-word');
if (typedWord && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const letters = Array.from(typedWord.textContent, (character) => {
    const span = document.createElement('span');
    span.textContent = character;
    return span;
  });
  typedWord.replaceChildren(...letters);
}

/* 상태 1: 테마. 이벤트 → theme 변경 → renderTheme() */
const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
let savedTheme = null;
try {
  savedTheme = localStorage.getItem(THEME_KEY);
} catch (error) {
  // 저장소 접근이 제한된 브라우저에서도 사이트는 계속 동작한다.
  console.warn('테마 설정을 읽을 수 없습니다.', error);
}
let theme = ['light', 'dark'].includes(savedTheme) ? savedTheme : (systemTheme.matches ? 'dark' : 'light');

const renderTheme = () => {
  root.dataset.theme = theme;
  const isDark = theme === 'dark';
  themeIcon.textContent = isDark ? '☀' : '☾';
  themeToggle.setAttribute('aria-pressed', String(isDark));
  themeToggle.setAttribute('aria-label', isDark ? '라이트 모드 켜기' : '다크 모드 켜기');
};

themeToggle.addEventListener('click', () => {
  theme = theme === 'light' ? 'dark' : 'light';
  savedTheme = theme;
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch (error) {
    console.warn('테마 설정을 저장할 수 없습니다.', error);
  }
  renderTheme();
});

// 수동 선택 기록이 없다면 시스템 테마의 변경을 반영한다. (보너스)
systemTheme.addEventListener('change', (event) => {
  if (!['light', 'dark'].includes(savedTheme)) {
    theme = event.matches ? 'dark' : 'light';
    renderTheme();
  }
});
renderTheme();

/* 모바일 메뉴와 앵커 스크롤 */
const renderMenu = (isOpen) => {
  hamburger.setAttribute('aria-expanded', String(isOpen));
  hamburger.setAttribute('aria-label', isOpen ? '메뉴 닫기' : '메뉴 열기');
};

const closeMenu = () => {
  menu.classList.remove('active');
  renderMenu(false);
};

hamburger.addEventListener('click', () => {
  const isOpen = menu.classList.toggle('active');
  renderMenu(isOpen);
});

document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener('click', (event) => {
    const target = document.querySelector(link.getAttribute('href'));
    if (!target) return;
    event.preventDefault();
    closeMenu();
    // CSS의 scroll-behavior 및 reduced-motion 설정을 따른다.
    target.scrollIntoView({ behavior: 'auto', block: 'start' });
  });
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menu.classList.contains('active')) {
    closeMenu();
    hamburger.focus();
  }
});
window.matchMedia('(min-width: 768px)').addEventListener('change', closeMenu);

/* 스크롤 이벤트 → 현재 위치 → 클래스와 버튼 업데이트 */
const updateScrollUI = () => {
  const y = window.scrollY;
  if (y >= NAV_SCROLL_THRESHOLD) {
    header.classList.add('scrolled');
  } else {
    header.classList.remove('scrolled');
  }
  scrollTop.hidden = y < TOP_SCROLL_THRESHOLD;
};
window.addEventListener('scroll', updateScrollUI, { passive: true });
updateScrollUI();
scrollTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'auto' }));

/* 화면에 20% 이상 들어오면 요소를 보여 준다. */
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(({ isIntersecting, target }) => {
      if (isIntersecting) {
        target.classList.remove('pending');
        target.classList.add('visible');
        observer.unobserve(target);
      }
    });
  }, { threshold: REVEAL_THRESHOLD });

  document.querySelectorAll('.reveal').forEach((element) => {
    element.classList.add('pending');
    observer.observe(element);
  });
}

/* 상태 2: GitHub 프로젝트. 상태는 객체 하나로 관리한다. */
const projectState = {
  status: 'loading', // loading | success | error | empty
  repos: [],
  filter: 'all',
  errorMessage: ''
};

// 외부 데이터가 HTML 태그로 해석되지 않도록 특수문자를 안전하게 변환한다.
const escapeHTML = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));

// 구조분해 할당으로 저장소에서 카드에 필요한 속성만 추출한다.
const createProjectCard = ({ name, description, language, stargazers_count, forks_count }) => {
  const repositoryURL = `https://github.com/${encodeURIComponent(GITHUB_USERNAME)}/${encodeURIComponent(name)}`;
  return `
    <article class="project-card">
      <h3><a href="${escapeHTML(repositoryURL)}" target="_blank" rel="noopener noreferrer">${escapeHTML(name)} ↗</a></h3>
      <p>${escapeHTML(description || '등록된 설명이 없습니다.')}</p>
      <div class="project-meta">
        <span><i class="language-dot" aria-hidden="true"></i>${escapeHTML(language || '언어 미지정')}</span>
        <span>★ ${escapeHTML(stargazers_count ?? 0)}</span>
        <span>Fork ${escapeHTML(forks_count ?? 0)}</span>
      </div>
    </article>`;
};

const renderProjects = () => {
  const { status, repos, filter, errorMessage } = projectState;
  projectGrid.innerHTML = '';
  projectGrid.setAttribute('aria-busy', String(status === 'loading'));
  projectStatus.hidden = false;
  projectStatus.classList.remove('error');
  retryButton.hidden = status !== 'error';
  projectFilters.hidden = status !== 'success';

  if (status === 'loading') {
    projectStatus.innerHTML = '<span class="spinner" aria-hidden="true"></span> 프로젝트 로딩 중...';
  } else if (status === 'error') {
    projectStatus.classList.add('error');
    projectStatus.textContent = `프로젝트를 불러올 수 없습니다. ${errorMessage}`;
  } else if (status === 'empty') {
    projectStatus.textContent = '표시할 프로젝트가 없습니다.';
  } else {
    // filter: 선택한 언어대로 목록을 거른다. (보너스)
    const filteredRepos = filter === 'all' ? repos : repos.filter((repo) => repo.language === filter);

    if (filteredRepos.length === 0) {
      projectStatus.textContent = '표시할 프로젝트가 없습니다.';
    } else {
      projectStatus.hidden = true;
      // map: 배열의 객체 각각을 HTML 문자열로 바꾸고 join으로 합친다.
      projectGrid.innerHTML = filteredRepos.map(createProjectCard).join('');
    }

    // forEach: 모든 필터 버튼의 선택 상태를 변경한다.
    projectFilters.querySelectorAll('button').forEach((button) => {
      const isSelected = button.dataset.language === filter;
      button.classList.toggle('active', isSelected);
      button.setAttribute('aria-pressed', String(isSelected));
    });
  }
};

const createFilters = () => {
  const languages = [...new Set(projectState.repos.map(({ language }) => language).filter(Boolean))].sort();
  projectFilters.innerHTML = [{ label: '전체', value: 'all' }, ...languages.map((language) => ({ label: language, value: language }))]
    .map(({ label, value }) => `<button type="button" class="filter-button" data-language="${escapeHTML(value)}" aria-pressed="false">${escapeHTML(label)}</button>`)
    .join('');
};

projectFilters.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-language]');
  if (!button) return;
  projectState.filter = button.dataset.language;
  renderProjects();
});

const loadProjects = async () => {
  projectState.status = 'loading';
  projectState.filter = 'all';
  projectState.errorMessage = '';
  renderProjects();

  try {
    // 비인증 GitHub API. 한 번에 최대 100개, 최근 업데이트 순으로 요청한다.
    const endpoint = `https://api.github.com/users/${encodeURIComponent(GITHUB_USERNAME)}/repos?sort=updated&per_page=100`;
    const response = await fetch(endpoint);

    // fetch는 403/404/500 등 HTTP 오류 자체로는 예외를 발생시키지 않는다.
    if (response.status === 403 || response.status === 429) {
      throw new Error('GitHub API 요청 한도에 도달했거나 접근이 제한되었습니다. 잠시 후 다시 시도해 주세요.');
    }
    if (!response.ok) throw new Error(`GitHub 응답 오류 (HTTP ${response.status}).`);
    const repos = await response.json();
    if (!Array.isArray(repos)) throw new Error('GitHub의 응답 형식이 올바르지 않습니다.');

    projectState.repos = repos;
    projectState.status = repos.length === 0 ? 'empty' : 'success';
    createFilters();
  } catch (error) {
    projectState.repos = [];
    projectState.status = 'error';
    projectState.errorMessage = error.message === 'Failed to fetch' ? '인터넷 연결을 확인해 주세요.' : error.message;
  }

  renderProjects();
};

retryButton.addEventListener('click', loadProjects);
loadProjects();

/* 상태 3: 폼 유효성. 입력 이벤트 → 오류 상태 변경 → renderField() */
const formState = {
  errors: { name: '', email: '', message: '' },
  submitted: false,
  sending: false
};
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const validateField = (field) => {
  const value = field.value.trim();
  const { name } = field;
  if (!value) {
    const messages = { name: '이름을 입력해 주세요.', email: '이메일을 입력해 주세요.', message: '메시지를 입력해 주세요.' };
    formState.errors[name] = messages[name];
  } else if (name === 'email' && !emailPattern.test(value)) {
    formState.errors[name] = '올바른 이메일 형식을 입력해 주세요.';
  } else {
    formState.errors[name] = '';
  }
  return formState.errors[name] === '';
};

const renderField = (field) => {
  const error = formState.errors[field.name];
  document.querySelector(`#${field.id}-error`).textContent = error;
  field.setAttribute('aria-invalid', String(Boolean(error)));
};

fields.forEach((field) => {
  field.addEventListener('input', () => {
    formSuccess.hidden = true;
    // 제출했거나 이전에 오류가 있으면 입력 중에 오류를 갱신한다.
    if (formState.submitted || formState.errors[field.name]) {
      validateField(field);
      renderField(field);
    }
  });
});

const sendButton = document.querySelector('#send-button');
const showStatus = (message, error = false) => {
  formSuccess.textContent = message;
  formSuccess.classList.toggle('error', error);
  formSuccess.hidden = false;
};

contactForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (formState.sending) return;
  formState.submitted = true;
  formSuccess.hidden = true;

  const results = fields.map((field) => {
    const valid = validateField(field);
    renderField(field);
    return valid;
  });

  if (!results.every(Boolean)) {
    fields[results.indexOf(false)].focus();
    return;
  }

  const { endpoint } = contactForm.dataset;
  if (!endpoint) {
    showStatus('문의 양식을 준비 중입니다. 메시지는 전송되지 않았습니다.', true);
    return;
  }

  formState.sending = true;
  sendButton.disabled = true;
  fields.forEach(field => { field.readOnly = true; });
  showStatus('메시지를 보내고 있습니다…');
  try {
    const data = new FormData();
    fields.forEach(field => data.append(field.name, field.value.trim()));
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: data,
      signal: AbortSignal.timeout(15000)
    });
    if (!response.ok) {
      showStatus(response.status === 429
        ? '요청이 많습니다. 잠시 후 다시 시도해 주세요.'
        : '전송에 실패했습니다. 입력 내용을 확인하고 다시 시도해 주세요.', true);
      return;
    }
    contactForm.reset();
    formState.submitted = false;
    showStatus('메시지가 접수되었습니다. 감사합니다!');
  } catch {
    showStatus('전송 결과를 확인하지 못했습니다. 네트워크 연결을 확인해 주세요.', true);
  } finally {
    formState.sending = false;
    sendButton.disabled = false;
    fields.forEach(field => { field.readOnly = false; });
  }
});

document.querySelector('#year').textContent = String(new Date().getFullYear());
