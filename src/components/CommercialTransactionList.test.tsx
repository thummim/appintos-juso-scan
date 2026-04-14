import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { CommercialTransactionList } from './CommercialTransactionList';
import type { MolitCommercialTradeItem } from '../services/types';

// Mock recharts (heavy chart lib, not needed for logic tests)
vi.mock('recharts', () => ({
  AreaChart: ({ children }: { children: React.ReactNode }) => <div data-testid="chart">{children}</div>,
  Area: () => null,
  XAxis: () => null,
  YAxis: () => null,
  Tooltip: () => null,
  CartesianGrid: () => null,
  ResponsiveContainer: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

const mockFetch = vi.fn();
vi.mock('../services/api', () => ({
  fetchCommercialTrade: (...args: unknown[]) => mockFetch(...args),
}));

function makeTrade(overrides: Partial<MolitCommercialTradeItem> = {}): MolitCommercialTradeItem {
  return {
    dealAmount: '30,000',
    buildYear: '2015',
    dealYear: '2026',
    dealMonth: '3',
    dealDay: '15',
    buildingAr: '100.5',
    buildingType: '집합',
    buildingUse: '제2종근린생활',
    floor: '2',
    sggCd: '11590',
    umdNm: '상도동',
    jibun: '369',
    cdealDay: '',
    cdealType: '',
    sggNm: '동작구',
    ...overrides,
  };
}

// Return the given trades on the first fetch (most recent month) and empty for
// every subsequent month. The component fetches 60 months (5 years) by default.
function mockTrades(trades: MolitCommercialTradeItem[]) {
  let first = true;
  mockFetch.mockImplementation(() => {
    if (first) {
      first = false;
      return Promise.resolve(trades);
    }
    return Promise.resolve([]);
  });
}

describe('CommercialTransactionList', () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('renders trades filtered to the searched dong', async () => {
    mockTrades([
      makeTrade({ umdNm: '상도동', jibun: '369', dealAmount: '30,000' }),
      makeTrade({ umdNm: '다른동', jibun: '100', dealAmount: '99,000' }),
    ]);

    render(
      <CommercialTransactionList lawdCd="11590" emdNm="상도동" jibun="369" />,
    );

    await waitFor(
      () => {
        // Address line renders as "상도동 369" on an addrLine div
        const rows = screen.getAllByText(/상도동 369/);
        expect(rows.length).toBeGreaterThan(0);
      },
      { timeout: 10000 },
    );

    expect(screen.queryByText(/다른동/)).not.toBeInTheDocument();
  }, 15000);

  it('shows "이 건물만" toggle with exact count and filters when toggled on', async () => {
    mockTrades([
      makeTrade({ jibun: '369', dealAmount: '10,000' }),
      makeTrade({ jibun: '369-12', dealAmount: '20,000' }),
      makeTrade({ jibun: '500', dealAmount: '30,000' }),
      makeTrade({ jibun: '123', dealAmount: '40,000' }),
    ]);

    render(
      <CommercialTransactionList lawdCd="11590" emdNm="상도동" jibun="369" />,
    );

    // Wait for load
    await waitFor(() => {
      expect(screen.getByText(/이 건물만/)).toBeInTheDocument();
    }, { timeout: 5000 });

    const toggle = screen.getByRole('button', { name: /이 건물만/ });
    // Two trades match (369 and 369-12)
    expect(toggle).toHaveTextContent('(2건)');

    // Click toggle → filter narrows
    fireEvent.click(toggle);

    await waitFor(() => {
      expect(screen.getByText('2건')).toBeInTheDocument();
    });
    // 내 주소 badge should appear on matching rows
    expect(screen.getAllByText('내 주소').length).toBe(2);
  });

  it('shows expanded row detail: address, 건축연도, 매도→매수자, 평당가', async () => {
    mockTrades([
      makeTrade({
        jibun: '465-1',
        buildYear: '2018',
        buyerGbn: '개인',
        slerGbn: '법인',
        dealingGbn: '중개거래',
        landUse: '일반상업',
      }),
    ]);

    render(
      <CommercialTransactionList lawdCd="11590" emdNm="상도동" jibun="511" />,
    );

    await waitFor(() => {
      expect(screen.getByText(/상도동 465-1/)).toBeInTheDocument();
    }, { timeout: 5000 });

    expect(screen.getByText(/2018년 준공/)).toBeInTheDocument();
    expect(screen.getByText(/법인 → 개인/)).toBeInTheDocument();
    expect(screen.getByText(/중개거래/)).toBeInTheDocument();
    expect(screen.getByText(/일반상업/)).toBeInTheDocument();
    // Price per pyeong should be rendered
    expect(screen.getByText(/평당/)).toBeInTheDocument();
  });

  it('shows API key error UI when fetch throws "등록되지 않았습니다"', async () => {
    mockFetch.mockRejectedValue(new Error('API 키가 이 서비스(국토부 실거래가)에 등록되지 않았습니다.'));

    render(
      <CommercialTransactionList lawdCd="11590" emdNm="상도동" jibun="369" />,
    );

    await waitFor(() => {
      expect(screen.getByText(/국토부 실거래 API 호출 실패/)).toBeInTheDocument();
    }, { timeout: 5000 });

    expect(screen.getByText(/data.go.kr 개발계정/)).toBeInTheDocument();
  });
});
