import { Check, Copy } from 'lucide-react';

export type AppView = 'rounds' | 'settlement' | 'history';

interface HeaderProps {
  activeView: AppView;
  onChangeView: (view: AppView) => void;
  onCopySummary: () => void;
  copied: boolean;
}

export function Header({
  activeView,
  onChangeView,
  onCopySummary,
  copied,
}: HeaderProps) {
  const navItems: { id: AppView; label: string }[] = [
    { id: 'rounds', label: '지출 내역' },
    { id: 'settlement', label: '정산 결과' },
    { id: 'history', label: '지난 기록' },
  ];

  return (
    <header className="bg-white border-b border-slate-200 md:sticky md:top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => onChangeView('rounds')}
          className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-md"
        >
          장애노갱 정산
        </button>

        <nav className="hidden md:flex items-center gap-7" aria-label="주요 메뉴">
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeView(item.id)}
                className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-md ${
                  isActive
                    ? 'text-blue-600 font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 rounded-full"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onCopySummary}
            className={`min-h-[42px] px-4 py-2 rounded-xl text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
              copied
                ? 'bg-emerald-600 text-white'
                : 'bg-blue-600 text-white hover:bg-blue-700'
            }`}
          >
            {copied ? <Check className="w-4 h-4 shrink-0" /> : <Copy className="w-4 h-4 shrink-0" />}
            <span>{copied ? '복사 완료' : '카톡 정산서 복사'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
