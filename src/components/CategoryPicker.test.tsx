import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { CategoryPicker } from './CategoryPicker';

const mockCategories = [
  { code: 'I2', name: '음식', count: 100, ratio: 0.3 },
  { code: 'G2', name: '소매', count: 80, ratio: 0.24 },
  { code: 'M1', name: '전문·사무', count: 50, ratio: 0.15 },
  { code: 'P1', name: '교육', count: 30, ratio: 0.09 },
];

describe('CategoryPicker', () => {
  it('renders 대분류 select with category options', () => {
    const onSelect = vi.fn();
    render(<CategoryPicker selected={null} categories={mockCategories} onSelect={onSelect} />);

    expect(screen.getByText('업종별 경쟁 분석')).toBeInTheDocument();
    expect(screen.getByText('업종 선택')).toBeInTheDocument();
    // All categories should appear as options
    expect(screen.getByText(/음식.*100/)).toBeInTheDocument();
    expect(screen.getByText(/소매.*80/)).toBeInTheDocument();
  });

  it('shows 세부 업종 select after selecting 대분류', () => {
    const onSelect = vi.fn();
    render(<CategoryPicker selected={null} categories={mockCategories} onSelect={onSelect} />);

    const lclsSelect = screen.getAllByRole('combobox')[0];
    fireEvent.change(lclsSelect, { target: { value: 'I2' } });

    expect(screen.getByText('세부 업종')).toBeInTheDocument();
    expect(screen.getByText('세부 업종 선택')).toBeInTheDocument();
    // Check some subcategory options exist
    expect(screen.getByText('한식')).toBeInTheDocument();
    expect(screen.getByText('중식')).toBeInTheDocument();
    expect(screen.getByText('비알코올(카페)')).toBeInTheDocument();
    expect(screen.getByText('치킨')).toBeInTheDocument();
  });

  it('calls onSelect with correct code/name/level when selecting 세부 업종', () => {
    const onSelect = vi.fn();
    render(<CategoryPicker selected={null} categories={mockCategories} onSelect={onSelect} />);

    // Select 대분류
    const lclsSelect = screen.getAllByRole('combobox')[0];
    fireEvent.change(lclsSelect, { target: { value: 'I2' } });

    // Select 세부 업종 (mcls level)
    const subSelect = screen.getAllByRole('combobox')[1];
    fireEvent.change(subSelect, { target: { value: 'I201' } });

    expect(onSelect).toHaveBeenCalledWith('I201', '한식', 'mcls');
  });

  it('calls onSelect with scls level for subcategory codes', () => {
    const onSelect = vi.fn();
    render(<CategoryPicker selected={null} categories={mockCategories} onSelect={onSelect} />);

    const lclsSelect = screen.getAllByRole('combobox')[0];
    fireEvent.change(lclsSelect, { target: { value: 'I2' } });

    const subSelect = screen.getAllByRole('combobox')[1];
    fireEvent.change(subSelect, { target: { value: 'I21006' } });

    expect(onSelect).toHaveBeenCalledWith('I21006', '치킨', 'scls');
  });

  it('shows correct subcategories for M1 (전문·사무)', () => {
    const onSelect = vi.fn();
    render(<CategoryPicker selected={null} categories={mockCategories} onSelect={onSelect} />);

    const lclsSelect = screen.getAllByRole('combobox')[0];
    fireEvent.change(lclsSelect, { target: { value: 'M1' } });

    expect(screen.getByText('법무관련')).toBeInTheDocument();
    expect(screen.getByText('회계·세무')).toBeInTheDocument();
    expect(screen.getByText('광고')).toBeInTheDocument();
    expect(screen.getByText('전문 디자인')).toBeInTheDocument();
  });

  it('shows correct subcategories for G2 (소매)', () => {
    const onSelect = vi.fn();
    render(<CategoryPicker selected={null} categories={mockCategories} onSelect={onSelect} />);

    const lclsSelect = screen.getAllByRole('combobox')[0];
    fireEvent.change(lclsSelect, { target: { value: 'G2' } });

    expect(screen.getByText('종합 소매')).toBeInTheDocument();
    expect(screen.getByText('편의점')).toBeInTheDocument();
    expect(screen.getByText('약국')).toBeInTheDocument();
  });

  it('does not show 세부 업종 when no 대분류 selected', () => {
    const onSelect = vi.fn();
    render(<CategoryPicker selected={null} categories={mockCategories} onSelect={onSelect} />);

    expect(screen.queryByText('세부 업종')).not.toBeInTheDocument();
  });

  it('does not call onSelect when empty value is selected', () => {
    const onSelect = vi.fn();
    render(<CategoryPicker selected={null} categories={mockCategories} onSelect={onSelect} />);

    const lclsSelect = screen.getAllByRole('combobox')[0];
    fireEvent.change(lclsSelect, { target: { value: 'I2' } });

    const subSelect = screen.getAllByRole('combobox')[1];
    fireEvent.change(subSelect, { target: { value: '' } });

    expect(onSelect).not.toHaveBeenCalled();
  });

  it('displays subtitle text', () => {
    const onSelect = vi.fn();
    render(<CategoryPicker selected={null} categories={mockCategories} onSelect={onSelect} />);

    expect(screen.getByText(/반경 500m/)).toBeInTheDocument();
  });
});
