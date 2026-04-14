import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { setupServer } from 'msw/node';
import { handlers } from './handlers';
import App from '../App';

const server = setupServer(...handlers);

beforeAll(() => server.listen({ onUnhandledRequest: 'bypass' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('Integration: App', () => {
  it('renders tagline', () => {
    render(<App />);
    // App title is provided by the framework navigation bar (granite.config.ts brand.displayName)
    expect(screen.getByText('이 자리에 창업해도 될까?')).toBeInTheDocument();
  });

  it('renders search input', () => {
    render(<App />);
    expect(screen.getByPlaceholderText('주소 또는 지역명을 입력하세요')).toBeInTheDocument();
  });

  it('shows example search buttons', () => {
    render(<App />);
    expect(screen.getByText('강남역')).toBeInTheDocument();
    expect(screen.getByText('홍대입구')).toBeInTheDocument();
    expect(screen.getByText('서울 동작구 상도로 369')).toBeInTheDocument();
  });

  it('shows autocomplete dropdown after typing address', async () => {
    render(<App />);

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
    render(<App />);

    const input = screen.getByPlaceholderText('주소 또는 지역명을 입력하세요');
    fireEvent.change(input, { target: { value: '상도로 369' } });

    await waitFor(
      () => {
        expect(screen.getByText('서울특별시 동작구 상도로 369')).toBeInTheDocument();
      },
      { timeout: 3000 },
    );

    fireEvent.click(screen.getByText('서울특별시 동작구 상도로 369'));

    // Should show tabs after selecting address
    await waitFor(
      () => {
        expect(screen.getByText('상권')).toBeInTheDocument();
        expect(screen.getByText('상가거래')).toBeInTheDocument();
        expect(screen.getByText('공매')).toBeInTheDocument();
      },
      { timeout: 3000 },
    );
  });

  it('does not trigger search for single character input', async () => {
    render(<App />);

    const input = screen.getByPlaceholderText('주소 또는 지역명을 입력하세요');
    fireEvent.change(input, { target: { value: '서' } });

    await waitFor(
      () => {
        expect(screen.queryByText('서울특별시 동작구 상도로 369')).not.toBeInTheDocument();
      },
      { timeout: 1000 },
    );
  });

  it('shows empty state message when no report', () => {
    render(<App />);
    expect(screen.getByText('주소를 입력하면 상권을 분석해드립니다')).toBeInTheDocument();
  });
});
