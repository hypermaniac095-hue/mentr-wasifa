const WHATSAPP_NUMBER = '923204071978';
const DASHBOARD_REDIRECT = './dashboard.html';

const PARTNER_LINKS = [
  { title: 'TFW session', url: 'https://mentr.pk/mentr-parallel?ref=V0FTSUZBNTY' },
  { title: 'Mission 180', url: 'https://mentr.pk/mission180?ref=V0FTSUZBNTY' },
  { title: 'TMW session', url: 'https://mentr.pk/tmw?ref=V0FTSUZBNTY' },
  { title: 'Masterbook', url: 'https://mentr.pk/master_books?ref=V0FTSUZBNTY' },
  { title: 'Mdcat kit', url: 'https://mentr.pk/mdcat-kit?ref=V0FTSUZBNTY' }
];

const ENROLL_COURSES = [
  'Clarity & Roadmap Session',
  '1-on-1 Mentorship Core',
  'University Applications'
];

let isEditMode = true;

function renderPartnerLinks() {
  const container = document.getElementById('partner-links-list');
  if (!container) return;
  container.innerHTML = PARTNER_LINKS.map((item) => `
    <a href="${item.url}" target="_blank" rel="noopener noreferrer"
       class="flex items-center justify-between p-3.5 rounded-2xl bg-navy-deep/70 border border-cyan-logo/25 hover:border-cyan-bright transition">
      <div>
        <div class="text-sm font-bold text-white">${item.title}</div>
        <div class="text-xs text-cyan-logo">Use WASIFA56</div>
      </div>
      <span class="text-cyan-bright text-sm font-bold">↗</span>
    </a>
  `).join('');
}

function renderEnrollCheckboxes() {
  const container = document.getElementById('enroll-checkboxes');
  if (!container) return;
  container.innerHTML = ENROLL_COURSES.map((course, idx) => `
    <label class="flex items-center gap-2.5 p-3 rounded-xl bg-void-black/80 border border-navy-electric cursor-pointer">
      <input type="checkbox" name="enrollCourse" value="${course}" data-course-index="${idx}" class="accent-teal-400 w-4 h-4" />
      <span>${course}</span>
    </label>
  `).join('');
}

function toggleMobileMenu() {
  document.getElementById('mobile-menu')?.classList.toggle('hidden');
}

function copyPromoCode(code, btn) {
  navigator.clipboard?.writeText(code).catch(() => {});
  const prev = btn.textContent;
  btn.textContent = 'Copied!';
  setTimeout(() => { btn.textContent = prev; }, 1800);
}

function openModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove('hidden');
  el.classList.add('flex');
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.add('hidden');
  el.classList.remove('flex');
}

function openBookingModal(track = '') {
  if (isEditMode) return;
  document.getElementById('booking-goal').value = track ? `Interested in: ${track}` : '';
  document.getElementById('booking-confirm').classList.add('hidden');
  openModal('booking-modal');
}

function handleBookingSubmit(e) {
  e.preventDefault();
  const name = document.getElementById('booking-name').value.trim();
  const confirmEl = document.getElementById('booking-confirm');
  confirmEl.textContent = `Thanks, ${name}. Your booking request is noted.`;
  confirmEl.classList.remove('hidden');
  e.target.reset();
}

function scrollToEnrollWithTrack(trackName) {
  const boxes = document.querySelectorAll('input[name="enrollCourse"]');
  boxes.forEach((box) => {
    if (box.value === trackName) box.checked = true;
  });
  document.getElementById('enroll-free')?.scrollIntoView({ behavior: 'smooth' });
}

function handleWhatsAppEnroll(e) {
  e.preventDefault();
  const selected = [...document.querySelectorAll('input[name="enrollCourse"]:checked')].map((b) => b.value);
  const cls = document.getElementById('enroll-class').value;
  const type = document.getElementById('enroll-type').value;
  const name = document.getElementById('enroll-name').value.trim();
  const reason = document.getElementById('enroll-reason').value.trim();

  const coursesText = selected.length ? selected.join(', ') : 'General guidance';
  const text = [
    `Assalamualaikum Wasifa, I want to enroll for free.`,
    `Name: ${name}`,
    `Class/Track: ${cls} (${type})`,
    `Courses: ${coursesText}`,
    `Why I want to join: ${reason}`
  ].join('\n');

  window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
}

function openAuthModal(tab = 'login') {
  if (isEditMode) return;
  switchAuthTab(tab);
  document.getElementById('auth-message').textContent = '';
  openModal('auth-modal');
}

function switchAuthTab(tab) {
  const isLogin = tab === 'login';
  document.getElementById('login-form').classList.toggle('hidden', !isLogin);
  document.getElementById('register-form').classList.toggle('hidden', isLogin);
  document.getElementById('tab-login').className = isLogin
    ? 'px-4 py-1.5 rounded-full text-xs font-bold bg-cyan-logo text-void-black cursor-pointer'
    : 'px-4 py-1.5 rounded-full text-xs font-bold bg-navy-deep text-white/75 border border-navy-electric cursor-pointer';
  document.getElementById('tab-register').className = !isLogin
    ? 'px-4 py-1.5 rounded-full text-xs font-bold bg-cyan-logo text-void-black cursor-pointer'
    : 'px-4 py-1.5 rounded-full text-xs font-bold bg-navy-deep text-white/75 border border-navy-electric cursor-pointer';
}

function getStoredUsers() {
  try { return JSON.parse(localStorage.getItem('mw_users') || '[]'); } catch { return []; }
}

function handleRegister(e) {
  e.preventDefault();
  const name = document.getElementById('register-name').value.trim();
  const email = document.getElementById('register-email').value.trim().toLowerCase();
  const users = getStoredUsers();
  const existing = users.find((u) => u.email === email);
  if (!existing) {
    users.push({ name, email, createdAt: new Date().toISOString() });
    localStorage.setItem('mw_users', JSON.stringify(users));
  }
  localStorage.setItem('mw_active_user', JSON.stringify(existing || { name, email }));
  window.location.href = DASHBOARD_REDIRECT;
}

function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById('login-email').value.trim().toLowerCase();
  const user = getStoredUsers().find((u) => u.email === email);
  const msg = document.getElementById('auth-message');
  if (!user) {
    msg.textContent = 'No account found in this browser yet. Switch to Register first.';
    return;
  }
  localStorage.setItem('mw_active_user', JSON.stringify(user));
  window.location.href = DASHBOARD_REDIRECT;
}

function toggleEditMode() {
  isEditMode = !isEditMode;
  document.body.classList.toggle('edit-mode-active', isEditMode);
  document.querySelectorAll('[data-editable="true"]').forEach((el) => {
    el.setAttribute('contenteditable', isEditMode ? 'true' : 'false');
  });
  document.getElementById('edit-label').textContent = isEditMode ? 'Done Editing' : 'Edit Mode';
}

function downloadUpdatedHTML() {
  const html = '<!DOCTYPE html>\n' + document.documentElement.outerHTML;
  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'mentr-wasifa.html';
  a.click();
  URL.revokeObjectURL(url);
}

renderPartnerLinks();
renderEnrollCheckboxes();
