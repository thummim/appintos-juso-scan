import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { setupServer } from 'msw/node';
import { TDSMobileAITProvider } from '@toss/tds-mobile-ait';
import { handlers } from './handlers';
import App from '../App';

function AppWithProvider() {
  return (
    <TDSMobileAITProvider>
      <App />
    </TDSMobileAITProvider>
  );
}

const server = setupServer(...handlers);

beforeAll(() => server.listen({ onUnhandledRequest: 'bypass' }));
afterEach(() => {
  server.resetHandlers();
  // Search history persists in localStorage between tests — clear it so
  // one test's result doesn't leak into the next test's empty-state view.
  localStorage.clear();
  sessionStorage.clear();
});
afterAll(() => server.close());

describe('Integration: App', () => {
  it('renders tagline', () => {
    render(<AppWithProvider />);
    // App title is provided by the framework navigation bar (granite.config.ts brand.displayName)
    expect(screen.getByText('이 자리에 창업해도 될까?')).toBeInTheDocument();
  });

  it('renders search input', () => {
    render(<AppWithProvider />);
    expect(screen.getByPlaceholderText('주소 또는 지역명을 입력하세요')).toBeInTheDocument();
  });

  it('shows example search buttons', () => {
    render(<AppWithProvider />);
    expect(screen.getByText('강남역')).toBeInTheDocument();
    expect(screen.getByText('홍대입구')).toBeInTheDocument();
    expect(screen.getByText('서울 동작구 상도로 369')).toBeInTheDocument();
  });

  it('shows autocomplete dropdown after typing address', async () => {
    render(<AppWithProvider />);

    const input = screen.getByPlaceholderText('주소 또는 지역명을 입력하세요');
    fireEvent.change(input, { target: { value: '상도로 369' } });

    await waitFor(
      () => {
        expect(screen.getByText('서울특별시 동작구 상도로 369')).toBeInTheDocument();
      },
      { timeout: 3000 },
    );
  });

  it('selects address and shows report tabs', async () => {
    render(<AppWithProvider />);

    const input = screen.getByPlaceholderText('주소 또는 지역명을 입력하세요');
    fireEvent.change(input, { target: { value: '상도로 369' } });

    await waitFor(
      () => {
        expect(screen.getByText('서울특별시 동작구 상도로 369')).toBeInTheDocument();
      },
      { timeout: 3000 },
    );

    fireEvent.click(screen.getByText('서울특별시 동작구 상도로 369'));

    // Address selected → 조회 button becomes enabled → click it
    await waitFor(
      () => {
        const btn = screen.getByRole('button', { name: '조회' });
        expect(btn).not.toBeDisabled();
      },
      { timeout: 5000 },
    );
    fireEvent.click(screen.getByRole('button', { name: '조회' }));

    // Should show tabs after confirming search
    await waitFor(
      () => {
        expect(screen.getByText('상권')).toBeInTheDocument();
        expect(screen.getByText('주변 상가 매매이력')).toBeInTheDocument();
      },
      { timeout: 3000 },
    );
  });

  it('does not trigger search for single character input', async () => {
    render(<AppWithProvider />);

    const input = screen.getByPlaceholderText('주소 또는 지역명을 입력하세요');
    fireEvent.change(input, { target: { value: '서' } });

    // Give the debounce timer a chance to not fire. Use real time wait,
    // shorter than the component's minimum query length gate.
    await new Promise((r) => setTimeout(r, 400));
    expect(
      screen.queryByText('서울특별시 동작구 상도로 369'),
    ).not.toBeInTheDocument();
  }, 15000);

  it('shows empty state message when no report', () => {
    render(<AppWithProvider />);
    expect(screen.getByText('주소를 입력하면 상권을 분석해드립니다')).toBeInTheDocument();
  });
});
