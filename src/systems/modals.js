function resolveModalEl(target) {
  if (!target) return null;
  if (typeof target === 'string') {
    return document.getElementById(target.startsWith('#') ? target.slice(1) : target);
  }
  return target.nodeType === 1 ? target : null;
}

const modalStack = [];

function getTopOpenModal() {
  const modals = document.querySelectorAll('.modal-backdrop');
  for (let i = modals.length - 1; i >= 0; i--) {
    if (!modals[i].classList.contains('hidden')) return modals[i];
  }
  return null;
}

export function isAnyModalOpen() {
  return Boolean(getTopOpenModal());
}

export function closeAllModals() {
  modalStack.length = 0;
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
  const current = getTopOpenModal();
  if (current && current !== m) {
    if (current.id && modalStack[modalStack.length - 1] !== current.id) {
      modalStack.push(current.id);
    }
    current.classList.remove('open');
    current.classList.add('hidden');
  }
  // Убираем целевое окно из стека, если оно там уже было, чтобы не зацикливать историю
  if (m.id) {
    for (let i = modalStack.length - 1; i >= 0; i--) {
      if (modalStack[i] === m.id) modalStack.splice(i, 1);
    }
  }
  m.classList.remove('hidden');
  m.classList.add('open');
  document.body.style.overflow = 'hidden';
}

export function closeModal(id) {
  const m = resolveModalEl(id);
  if (m) {
    m.classList.remove('open');
    m.classList.add('hidden');
    if (m.id) {
      for (let i = modalStack.length - 1; i >= 0; i--) {
        if (modalStack[i] === m.id) modalStack.splice(i, 1);
      }
    }
  }
  // Если под закрытым окном есть родительское в стеке — возвращаем его
  if (!isAnyModalOpen()) {
    while (modalStack.length > 0) {
      const prevId = modalStack.pop();
      const prevEl = resolveModalEl(prevId);
      if (prevEl) {
        prevEl.classList.remove('hidden');
        prevEl.classList.add('open');
        document.body.style.overflow = 'hidden';
        return;
      }
    }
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
    if (e.key === 'Escape') {
      const top = getTopOpenModal();
      if (top) closeModal(top);
    }
  });
}
