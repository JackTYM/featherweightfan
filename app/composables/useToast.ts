export interface Toast { id: number; kind: 'error' | 'info'; text: string }

let nextId = 1;

export function useToast() {
  const toasts = useState<Toast[]>('toasts', () => []);
  function dismiss(id: number) {
    toasts.value = toasts.value.filter((t) => t.id !== id);
  }
  function push(kind: Toast['kind'], text: string) {
    const id = nextId++;
    toasts.value = [...toasts.value, { id, kind, text }];
    if (import.meta.client) setTimeout(() => dismiss(id), kind === 'error' ? 9000 : 4000);
  }
  return { toasts, dismiss, error: (text: string) => push('error', text), info: (text: string) => push('info', text) };
}
