import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import i18n, { normalizeDetectedLocale } from '@/i18n';
import { Landing } from '@/pages/Landing';
import { Footer } from '@/components/shared/Footer';
import { LoginModal } from '@/components/shared/LoginModal';

const openLoginModal = vi.fn();
const closeLoginModal = vi.fn();
const renderGoogleButton = vi.fn();

vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({
    user: null,
    isLoading: false,
    isSyncingSession: false,
    isLoginModalOpen: true,
    openLoginModal,
    closeLoginModal,
    renderGoogleButton,
    googleClientId: '',
    isAuthConfigLoading: false,
  }),
}));

vi.mock('@/hooks/useTheme', () => ({
  useTheme: () => ({
    theme: 'light',
    setTheme: vi.fn(),
  }),
}));

describe('Landing, i18n fallback & trust navigation', () => {
  beforeEach(async () => {
    openLoginModal.mockClear();
    await i18n.changeLanguage('en');
  });

  it('falls back to English for unsupported locales like fr-FR and updates document.documentElement.lang', async () => {
    await i18n.changeLanguage('fr-FR');
    render(<Landing />);
    expect(document.documentElement.lang).toBe('en');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(/Studio-Grade 16:9 Presentations/i);
    // Ensure zero Vietnamese leaks in DEMO_SLIDES or footer
    expect(document.body.textContent).not.toContain('Tối Giản Thanh Lịch');
    expect(document.body.textContent).not.toContain('Chính sách Bảo mật');
  });

  it('renders rich visible content, all 4 FAQ items verbatim, mobile nav, and working no-login OutlineSandbox', async () => {
    await i18n.changeLanguage('en');
    const { container } = render(<Landing />);
    const words = (container.textContent || '').trim().split(/\s+/).filter(Boolean).length;
    expect(words).toBeGreaterThanOrEqual(800);

    // Exact 4 FAQ questions matching index.html JSON-LD
    expect(screen.getByText('How does PowerPoint (.pptx) export work in Banana Slides?')).toBeInTheDocument();
    expect(screen.getByText('Can I convert an existing PDF, Word (DOCX), or Markdown report into slides?')).toBeInTheDocument();
    expect(screen.getByText('How is Banana Slides different from Gamma AI or Canva Magic Design?')).toBeInTheDocument();
    expect(screen.getByText('How do I edit one visual element on a slide without regenerating the entire deck?')).toBeInTheDocument();

    // Mobile nav exists
    expect(screen.getByLabelText('Mobile navigation')).toBeInTheDocument();

    // Interactive OutlineSandbox works without triggering login modal
    fireEvent.click(screen.getByRole('button', { name: 'Executive QBR' }));
    const topicInput = screen.getByLabelText('1. Presentation Topic') as HTMLInputElement;
    expect(topicInput.value).toMatch(/Q1 2027 Revenue Performance/i);
    expect(openLoginModal).not.toHaveBeenCalled();
  });

  it('switches cleanly to Vietnamese, updates html[lang], and initializes OutlineSandbox in Vietnamese', async () => {
    await i18n.changeLanguage('vi');
    render(<Landing />);
    expect(document.documentElement.lang).toBe('vi');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(/Biến Ý Tưởng/i);
    const topicInput = screen.getByLabelText('1. Chủ đề bài thuyết trình') as HTMLInputElement;
    expect(topicInput.value).toMatch(/Nền tảng Tự động hóa Quy trình Tài chính/i);
  });

  it('maps unsupported browser locales including zh-CN and fr-FR to English during detection', () => {
    expect(normalizeDetectedLocale('zh-CN')).toBe('en');
    expect(normalizeDetectedLocale('zh-TW')).toBe('en');
    expect(normalizeDetectedLocale('fr-FR')).toBe('en');
    expect(normalizeDetectedLocale('vi-VN')).toBe('vi');
    expect(normalizeDetectedLocale('vi')).toBe('vi');
    expect(normalizeDetectedLocale('en-US')).toBe('en');
  });

  it('localizes LoginModal in English with zero Vietnamese leaks', async () => {
    await i18n.changeLanguage('en');
    render(<LoginModal />);
    expect(screen.getByText('Sign In to Banana Slides')).toBeInTheDocument();
    expect(screen.getByText('Welcome to Banana Slides')).toBeInTheDocument();
    expect(document.body.textContent).not.toContain('Đăng nhập tài khoản');
  });

  it('includes About, Contact, Privacy, and Terms links in shared Footer', async () => {
    await i18n.changeLanguage('en');
    render(<Footer />);
    expect(screen.getByRole('link', { name: 'About' })).toHaveAttribute('href', '/about');
    expect(screen.getByRole('link', { name: 'Contact' })).toHaveAttribute('href', '/contact');
    expect(screen.getByRole('link', { name: 'Privacy' })).toHaveAttribute('href', '/privacy');
    expect(screen.getByRole('link', { name: 'Terms' })).toHaveAttribute('href', '/terms');
  });
});
