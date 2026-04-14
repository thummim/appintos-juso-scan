import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { CompetitionCard } from './CompetitionCard';
import type { CompetitionResult, DensityGrade } from '../services/types';

function makeResult(overrides: Partial<CompetitionResult> = {}): CompetitionResult {
  return {
    categoryName: '치킨',
    categoryCode: 'I21006',
    storeCount: 3,
    stores: [
      { name: '치킨집1', address: '서울 동작구 상도로 1', floor: '1', subCategory: '프라이드치킨' },
      { name: '치킨집2', address: '서울 동작구 상도로 2', floor: '2', subCategory: '양념치킨' },
      { name: '치킨집3', address: '서울 동작구 상도로 3', floor: '', subCategory: '구운치킨' },
    ],
    densityGrade: 'B',
    ...overrides,
  };
}

describe('CompetitionCard', () => {
  it('displays grade letter in badge', () => {
    render(<CompetitionCard result={makeResult({ densityGrade: 'A' })} loading={false} />);
    expect(screen.getByText('A')).toBeInTheDocument();
  });

  const gradeMessages: [DensityGrade, string][] = [
    ['A', '경쟁이 매우 적습니다'],
    ['B', '경쟁이 적은 편입니다'],
    ['C', '보통 수준의 경쟁입니다'],
    ['D', '경쟁이 다소 치열합니다'],
    ['E', '경쟁이 매우 치열합니다'],
    ['F', '과밀 지역입니다'],
  ];

  for (const [grade, msg] of gradeMessages) {
    it(`grade ${grade} shows "${msg}"`, () => {
      render(<CompetitionCard result={makeResult({ densityGrade: grade })} loading={false} />);
      expect(screen.getByText(msg)).toBeInTheDocument();
    });
  }

  it('shows store count in detail text', () => {
    render(<CompetitionCard result={makeResult({ storeCount: 3 })} loading={false} />);
    expect(screen.getByText(/치킨 3개/)).toBeInTheDocument();
  });

  it('shows radius in detail (default 500m)', () => {
    render(<CompetitionCard result={makeResult()} loading={false} />);
    expect(screen.getByText(/500m/)).toBeInTheDocument();
  });

  it('shows radius in km when >= 1000', () => {
    render(<CompetitionCard result={makeResult()} loading={false} radius={1000} />);
    expect(screen.getByText(/1km/)).toBeInTheDocument();
  });

  it('displays store list (up to 5)', () => {
    render(<CompetitionCard result={makeResult()} loading={false} />);
    expect(screen.getByText('치킨집1')).toBeInTheDocument();
    expect(screen.getByText('치킨집2')).toBeInTheDocument();
    expect(screen.getByText('치킨집3')).toBeInTheDocument();
  });

  it('shows expand button when > 5 stores and expands/collapses', () => {
    const stores = Array.from({ length: 8 }, (_, i) => ({
      name: `치킨집${i + 1}`,
      address: `주소${i + 1}`,
      floor: String(i + 1),
      subCategory: '치킨',
    }));
    const result = makeResult({ storeCount: 8, stores });

    render(<CompetitionCard result={result} loading={false} />);

    // Initially only 5 stores shown
    expect(screen.getByText('치킨집1')).toBeInTheDocument();
    expect(screen.getByText('치킨집5')).toBeInTheDocument();
    expect(screen.queryByText('치킨집6')).not.toBeInTheDocument();

    const expandBtn = screen.getByText('3개 더 보기');
    expect(expandBtn).toBeInTheDocument();

    // Click to expand
    fireEvent.click(expandBtn);
    expect(screen.getByText('치킨집6')).toBeInTheDocument();
    expect(screen.getByText('치킨집8')).toBeInTheDocument();
    expect(screen.getByText('접기')).toBeInTheDocument();

    // Click to collapse
    fireEvent.click(screen.getByText('접기'));
    expect(screen.queryByText('치킨집6')).not.toBeInTheDocument();
  });

  it('does not show expand button for <= 5 stores', () => {
    render(<CompetitionCard result={makeResult()} loading={false} />);
    expect(screen.queryByText(/더 보기/)).not.toBeInTheDocument();
  });

  it('shows loading state', () => {
    render(<CompetitionCard result={makeResult()} loading={true} />);
    expect(screen.getByText('분석 중...')).toBeInTheDocument();
    expect(screen.queryByText('치킨집1')).not.toBeInTheDocument();
  });

  it('shows actionable tip for low competition (A/B)', () => {
    render(<CompetitionCard result={makeResult({ densityGrade: 'A' })} loading={false} />);
    expect(screen.getByText(/선점 기회/)).toBeInTheDocument();
  });

  it('shows actionable tip for moderate competition (C)', () => {
    render(<CompetitionCard result={makeResult({ densityGrade: 'C' })} loading={false} />);
    expect(screen.getByText(/적정 경쟁 수준입니다/)).toBeInTheDocument();
  });

  it('shows actionable tip for high competition (D-F)', () => {
    render(<CompetitionCard result={makeResult({ densityGrade: 'F' })} loading={false} />);
    expect(screen.getByText(/포화 상권/)).toBeInTheDocument();
  });

  it('shows floor info when available', () => {
    render(<CompetitionCard result={makeResult()} loading={false} />);
    expect(screen.getByText(/1층/)).toBeInTheDocument();
    expect(screen.getByText(/2층/)).toBeInTheDocument();
  });

  it('handles empty store list', () => {
    render(
      <CompetitionCard
        result={makeResult({ storeCount: 0, stores: [] })}
        loading={false}
      />,
    );
    // Should render without store list section
    expect(screen.queryByText('주변 치킨 매장')).not.toBeInTheDocument();
  });
});
