import { createElement, type ComponentType } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

const { action, review } = vi.hoisted(() => ({
  action: vi.fn(async () => ({ ok: true })),
  review: { id: 'review-test', profissional_id: 'professional-test', nota: 5, comentario: 'Excelente atendimento', publicada: false, avaliacoes_visitantes: { nome: 'Maria visitante' } },
}));
vi.mock('@tanstack/react-start', () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock('@tanstack/react-query', async importOriginal => ({
  ...await importOriginal<typeof import('@tanstack/react-query')>(),
  useSuspenseQuery: () => ({ data: { professionals: [], subscriptions: [], reviews: [review], reports: [] } }),
}));
vi.mock('@/lib/directory.functions', () => ({ getAdmin: vi.fn(), adminAction: action }));
vi.mock('@/components/admin-references', () => ({ AdminReferences: () => null, adminReferencesOptions: vi.fn() }));
vi.mock('@/components/directory-ui', () => ({ PageError: () => null, Missing: () => null }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
import { Route } from '@/routes/_authenticated/admin';

afterEach(() => { cleanup(); vi.restoreAllMocks(); action.mockClear(); });
function openAdmin() {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  render(<QueryClientProvider client={client}>{createElement(Route.options.component as ComponentType)}</QueryClientProvider>);
}
it('mostra o nome do visitante antes de aprovar e envia a exclusão confirmada', async () => {
  vi.spyOn(window, 'confirm').mockReturnValue(true);
  openAdmin();
  expect(screen.getByText('Maria visitante · Aguardando aprovação')).toBeVisible();
  expect(screen.getByText('Excelente atendimento')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: /^Excluir avaliação$/ }));
  await waitFor(() => expect(action).toHaveBeenCalledWith({ data: { id: 'review-test', action: 'delete-review' } }, expect.anything()));
});
it('não exclui quando o admin cancela a confirmação', () => {
  vi.spyOn(window, 'confirm').mockReturnValue(false);
  openAdmin();
  fireEvent.click(screen.getByRole('button', { name: /^Excluir avaliação$/ }));
  expect(action).not.toHaveBeenCalled();
});