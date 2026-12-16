export async function adminRequest<T = unknown>(
  endpoint: string,
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  payload: unknown
): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  try {
    const res = await fetch(endpoint, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) {
      return {
        ok: false,
        error:
          typeof data.error === 'string'
            ? data.error
            : `Error HTTP ${res.status}`,
      };
    }
    return { ok: true, data: data as T };
  } catch {
    return { ok: false, error: 'Error de red al guardar los cambios.' };
  }
}

export function confirmAdminDelete(message: string): Promise<boolean> {
  const dialog = document.getElementById(
    'confirm-delete-dialog'
  ) as HTMLDialogElement | null;
  const msgEl = document.getElementById('confirm-delete-message');

  if (!dialog || typeof dialog.showModal !== 'function') {
    return Promise.resolve(window.confirm(message));
  }

  if (msgEl) msgEl.textContent = message;

  return new Promise((resolve) => {
    const onClose = () => {
      const confirmed = dialog.returnValue === 'confirm';
      dialog.returnValue = '';
      dialog.removeEventListener('close', onClose);
      resolve(confirmed);
    };
    dialog.addEventListener('close', onClose);
    dialog.returnValue = '';
    dialog.showModal();
  });
}

export function setAdminFeedback(
  el: HTMLElement | null,
  message: string,
  isError = false
): void {
  if (!el) return;
  el.textContent = message;
  el.hidden = false;
  el.setAttribute('role', isError ? 'alert' : 'status');
  el.setAttribute('aria-live', isError ? 'assertive' : 'polite');
  el.className = isError
    ? 'border-l-4 border-[var(--danger)] bg-[var(--surface-alt)] px-3 py-2 text-xs text-[var(--danger)]'
    : 'border-l-4 border-[var(--accent)] bg-[var(--surface-alt)] px-3 py-2 text-xs text-[var(--text)]';

  const rect = el.getBoundingClientRect();
  if (rect.top < 0 || rect.bottom > window.innerHeight) {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'nearest' });
  }
}
