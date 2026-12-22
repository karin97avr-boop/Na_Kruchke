function resolveModalEl(target) {
  if (!target) return null;
  if (typeof target === 'string') {
    return document.getElementById(target.startsWith('#') ? target.slice(1) : target);
  }
  return target.nodeType === 1 ? target : null;
}

export function isAnyModalOpen() {
  const modals = document.querySelectorAll('.modal-backdrop');
  for (let i = 0; i < modals.length; i++) {
    if (!modals[i].classList.contains('hidden')) return true;
  }
  return false;
}

export function closeAllModals() {
  const modals = document.querySelectorAll('.modal-backdrop');
  for (let i = 0; i < modals.length; i++) {
    modals[i].classList.remove('open');
    modals[i].classList.add('hidden');
  }
  document.body.style.overflow = '';
}

export function openModal(id) {
  const m = resolveModalEl(id);
  if (!m) return;
  closeAllModals();
  m.classList.remove('hidden');
  m.classList.add('open');
  document.body.style.overflow = 'hidden';
}

export function closeModal(id) {
  const m = resolveModalEl(id);
  if (m) {
    m.classList.remove('open');
    m.classList.add('hidden');
  }
  if (!isAnyModalOpen()) {
    document.body.style.overflow = '';
  }
}

export function bindModalGlobalEvents() {
  document.addEventListener('click', (e) => {
    const target = e.target;
    if (!target) return;
    const closeBtn = target.closest ? target.closest('[data-close]') : null;
    if (closeBtn) {
      const closeId = closeBtn.getAttribute('data-close');
      if (closeId) closeModal(closeId);
      else closeAllModals();
      return;
    }
    if (target.classList && target.classList.contains('modal-backdrop')) {
      closeModal(target);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isAnyModalOpen()) {
      closeAllModals();
    }
  });
}
