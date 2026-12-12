import { applyRelease, FALLBACK_RELEASE, resolveLatestRelease } from './release-store.js';

const menuButton = document.querySelector('.menu-button');
const navigation = document.querySelector('.main-nav');
const navigationLinks = [...document.querySelectorAll('.main-nav a[href^="#"]')];
const trackedSections = navigationLinks.map((link) => document.querySelector(link.getAttribute('href')));

function setMenu(open) {
  if (!menuButton || !navigation) return;
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? '关闭导航菜单' : '打开导航菜单');
  navigation.classList.toggle('is-open', open);
  document.querySelector('header').classList.toggle('menu-is-open', open);
}

menuButton?.addEventListener('click', () => setMenu(menuButton.getAttribute('aria-expanded') !== 'true'));
navigation?.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setMenu(false)));
document.addEventListener('click', (event) => {
  if (!event.target.closest('.site-header')) setMenu(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menuButton?.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menuButton.focus();
  }
});
const desktopQuery = window.matchMedia('(min-width: 901px)');
desktopQuery.addEventListener('change', (event) => { if (event.matches) setMenu(false); });

function markSection(id) {
  navigationLinks.forEach((link) => {
    if (link.getAttribute('href') === `#${id}`) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}

if ('IntersectionObserver' in window) {
  const visibleSections = new Set();
  const syncActiveSection = () => {
    const current = [...visibleSections]
      .sort((first, second) => Math.abs(first.getBoundingClientRect().top - 100) - Math.abs(second.getBoundingClientRect().top - 100))[0];
    const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
    const lastSection = trackedSections[trackedSections.length - 1];
    if (atBottom && lastSection && visibleSections.has(lastSection)) markSection(lastSection.id);
    else if (current) markSection(current.id);
    else if (window.scrollY < 250) markSection('');
  };
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) visibleSections.add(entry.target);
      else visibleSections.delete(entry.target);
    });
    syncActiveSection();
  }, { rootMargin: '-85px 0px -45% 0px', threshold: [0, 0.1, 0.25, 0.5, 0.75, 1] });
  trackedSections.forEach((section) => { if (section) observer.observe(section); });
  window.addEventListener('scrollend', syncActiveSection, { passive: true });
}
navigationLinks.forEach((link) => link.addEventListener('click', () => markSection(link.getAttribute('href').slice(1))));

const tabs = [...document.querySelectorAll('[role="tab"]')];
const previewContent = {
  home: {
    title: '首页',
    description: '今日下节课、近期考试和今天要交的数量放在顶部，下面按日期排好每一份待交作业。已完成的会移到本地记录里。',
    alt: '首页完整界面，合成样例数据',
  },
  calendar: {
    title: '日历',
    description: '月历上用颜色区分作业、考试和待办，点一天就能看到当天议程，也可以直接记一条新的待办。',
    alt: '课业日历完整界面，合成样例数据',
  },
  stats: {
    title: '统计',
    description: '按本学期、本学年或全部学期查看已完成、待完成和已逾期，各课程还剩几份一目了然，点进去就是对应的作业。',
    alt: '课业统计完整界面，合成样例数据',
  },
  campus: {
    title: '长沙理工校园服务',
    description: '课表、成绩、考试、大物实验、校内网课、空教室和宿舍电量集中在一页。仅长沙理工大学账号可用，记录只存在手机上。',
    alt: '长沙理工校园服务完整界面，合成样例数据',
  },
  sync: {
    title: '待办云同步',
    description: '个人待办、置顶顺序、课程设置和完成标记端到端加密后同步。恢复码只保存在手机上，换手机时凭它接上。',
    alt: '待办云同步完整界面，合成样例数据',
  },
  profile: {
    title: '我的',
    description: '管理关注的课程、校园服务、主题外观、提示音、提醒、备份和检查更新。',
    alt: '我的页面完整界面，合成样例数据',
  },
};
let screenTheme = 'light';
const screenSource = (id) => `assets/screens/${id}-${screenTheme}.webp`;
const previewTitle = document.querySelector('[data-preview-title]');
const previewDescription = document.querySelector('[data-preview-description]');

function activateTab(tab, moveFocus = false) {
  tabs.forEach((item) => {
    const active = item === tab;
    item.setAttribute('aria-selected', String(active));
    item.tabIndex = active ? 0 : -1;
    const panel = document.getElementById(item.getAttribute('aria-controls'));
    if (panel) panel.hidden = !active;
  });
  const content = previewContent[tab.id.replace('tab-', '')];
  if (content) {
    previewTitle.textContent = content.title;
    previewDescription.textContent = content.description;
  }
  if (moveFocus) tab.focus();
}
tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => activateTab(tab));
  tab.addEventListener('keydown', (event) => {
    let next = null;
    if (event.key === 'ArrowRight') next = tabs[(index + 1) % tabs.length];
    if (event.key === 'ArrowLeft') next = tabs[(index - 1 + tabs.length) % tabs.length];
    if (event.key === 'Home') next = tabs[0];
    if (event.key === 'End') next = tabs[tabs.length - 1];
    if (next) {
      event.preventDefault();
      activateTab(next, true);
    }
  });
});

const themeToggle = document.querySelector('[data-theme-toggle]');
const gallery = document.querySelector('.gallery');
themeToggle?.addEventListener('click', () => {
  screenTheme = screenTheme === 'light' ? 'dark' : 'light';
  const dark = screenTheme === 'dark';
  themeToggle.setAttribute('aria-pressed', String(dark));
  gallery?.classList.toggle('is-dark', dark);
  document.querySelectorAll('[data-screen]').forEach((image) => {
    image.src = screenSource(image.dataset.screen);
    image.closest('.gallery-phone')?.querySelector('.preview-source')?.setAttribute('href', image.src);
  });
});

document.querySelectorAll('[data-enhanced]').forEach((element) => { element.hidden = false; });
const screenshotDialog = document.getElementById('screenshot-dialog');
const dialogTitle = document.getElementById('dialog-title');
const dialogDescription = document.getElementById('dialog-description');
const dialogImage = screenshotDialog?.querySelector('.dialog-screenshot');
const pageContent = [...document.body.children].filter((element) => element !== screenshotDialog && !['SCRIPT', 'NOSCRIPT'].includes(element.tagName));
let previewTrigger;

function openPreview(id, trigger) {
  const content = previewContent[id];
  if (!content || !screenshotDialog) return;
  previewTrigger = trigger;
  dialogTitle.textContent = content.title;
  dialogDescription.textContent = content.description;
  dialogImage.src = screenSource(id);
  dialogImage.alt = content.alt;
  pageContent.forEach((element) => { element.inert = true; });
  document.body.classList.add('has-dialog');
  screenshotDialog.showModal();
  screenshotDialog.querySelector('.dialog-close').focus();
}

function closePreview() {
  screenshotDialog?.close();
  pageContent.forEach((element) => { element.inert = false; });
  document.body.classList.remove('has-dialog');
  previewTrigger?.focus();
}

document.querySelectorAll('[data-preview]').forEach((button) => {
  button.addEventListener('click', () => openPreview(button.dataset.preview, button));
});
screenshotDialog?.querySelector('.dialog-close').addEventListener('click', closePreview);
screenshotDialog?.addEventListener('cancel', (event) => {
  event.preventDefault();
  closePreview();
});
screenshotDialog?.addEventListener('click', (event) => {
  if (event.target !== screenshotDialog) return;
  const bounds = screenshotDialog.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) closePreview();
});
screenshotDialog?.addEventListener('close', () => {
  pageContent.forEach((element) => { element.inert = false; });
  document.body.classList.remove('has-dialog');
});

const copyButton = document.querySelector('[data-copy-checksum]');
const copyStatus = document.querySelector('[data-copy-status]');
function fallbackCopy() {
  const checksum = document.querySelector('[data-checksum-value]');
  if (!checksum || checksum.hidden || !checksum.textContent.trim()) return;
  const selection = window.getSelection();
  const range = document.createRange();
  range.selectNodeContents(checksum);
  selection.removeAllRanges();
  selection.addRange(range);
  copyStatus.textContent = '已选中摘要，请长按或使用系统复制。';
}
copyButton?.addEventListener('click', async () => {
  const checksum = document.querySelector('[data-checksum-value]')?.textContent.trim();
  if (!checksum || copyButton.disabled) return;
  try {
    if (!navigator.clipboard?.writeText) throw new Error('clipboard-unavailable');
    await navigator.clipboard.writeText(checksum);
    copyStatus.textContent = 'SHA-256 已复制。请与同版本校验文件核对。';
  } catch {
    fallbackCopy();
  }
});

let downloadFeedbackTimeout;
document.querySelectorAll('[data-download]').forEach((link) => {
  link.addEventListener('click', () => {
    const feedback = document.querySelector('[data-download-feedback]');
    clearTimeout(downloadFeedbackTimeout);
    feedback.textContent = '下载已开始。完成后请在浏览器下载记录中打开 APK 安装。';
    downloadFeedbackTimeout = setTimeout(() => { feedback.textContent = ''; }, 12000);
  });
});

const VISIBLE_POLL_INTERVAL_MS = 300_000;
const VISIBILITY_THROTTLE_MS = 60_000;
const ONLINE_THROTTLE_MS = 5_000;

let updateController = null;
let pollTimer = null;
let lastCheckedAt = 0;
let isChecking = false;

async function updateRelease() {
  if (isChecking) return;
  isChecking = true;
  const previousCheckedAt = lastCheckedAt;
  lastCheckedAt = Date.now();
  const controller = new AbortController();
  updateController = controller;
  try {
    const result = await resolveLatestRelease({ signal: controller.signal, timeoutMs: 6000 });
    if (!controller.signal.aborted) applyRelease(document, result);
  } catch {
    if (!controller.signal.aborted) applyRelease(document, { release: FALLBACK_RELEASE, isFallback: true });
  } finally {
    if (controller.signal.aborted) lastCheckedAt = previousCheckedAt;
    if (updateController === controller) updateController = null;
    isChecking = false;
  }
}

function stopReleasePolling() {
  if (pollTimer !== null) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
}

function startReleasePolling() {
  if (pollTimer !== null || document.visibilityState === 'hidden') return;
  pollTimer = setInterval(() => {
    if (document.visibilityState === 'visible') updateRelease();
  }, VISIBLE_POLL_INTERVAL_MS);
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    stopReleasePolling();
    updateController?.abort();
    return;
  }
  if (document.visibilityState === 'visible') {
    if (Date.now() - lastCheckedAt >= VISIBILITY_THROTTLE_MS) updateRelease();
    startReleasePolling();
  }
});

window.addEventListener('online', () => {
  if (Date.now() - lastCheckedAt >= ONLINE_THROTTLE_MS) updateRelease();
});

window.addEventListener('pagehide', () => {
  stopReleasePolling();
  updateController?.abort();
});

updateRelease();
startReleasePolling();
