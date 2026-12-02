import { useEffect, useMemo, useState } from 'react';
import {
  BookmarkCheck,
  Calculator,
  History,
  Plus,
  Receipt,
  RotateCcw,
  UserPlus,
} from 'lucide-react';
import { AddFriendModal } from './components/AddFriendModal';
import { AppView, Header } from './components/Header';
import { HistoryView } from './components/HistoryView';
import { MemberStrip } from './components/MemberStrip';
import { RoundCard } from './components/RoundCard';
import { RoundEditorModal } from './components/RoundEditorModal';
import { SettlementPanel } from './components/SettlementPanel';
import {
  createEmptySession,
  createSampleSession,
  DEFAULT_FRIENDS,
  getTodayKoreanDate,
} from './data/defaultSession';
import {
  ArchivedSession,
  ExpenseRound,
  Friend,
  HangoutSession,
  VenueCategory,
} from './types/settlement';
import {
  buildKakaoSummaryText,
  calculateSettlement,
  formatKRW,
  VENUE_META,
} from './utils/calculator';

const STORAGE_KEYS = {
  SESSION: 'sachongsa_session_v1',
  FRIENDS: 'sachongsa_friends_v1',
  HISTORY: 'sachongsa_history_v1',
};

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const QUICK_ADD_PRESETS: { category: VenueCategory; label: string }[] = [
  { category: 'pub', label: '+ 술집' },
  { category: 'food', label: '+ 식당' },
  { category: 'karaoke', label: '+ 노래방' },
  { category: 'cafe', label: '+ 카페' },
  { category: 'pcbang', label: '+ PC방' },
  { category: 'taxi', label: '+ 택시' },
  { category: 'etc', label: '+ 기타 장소' },
];

export default function App() {
  const [friends, setFriends] = useState<Friend[]>(() =>
    loadFromStorage<Friend[]>(STORAGE_KEYS.FRIENDS, DEFAULT_FRIENDS)
  );
  const [session, setSession] = useState<HangoutSession>(() =>
    loadFromStorage<HangoutSession>(STORAGE_KEYS.SESSION, createSampleSession())
  );
  const [history, setHistory] = useState<ArchivedSession[]>(() =>
    loadFromStorage<ArchivedSession[]>(STORAGE_KEYS.HISTORY, [])
  );

  const [activeView, setActiveView] = useState<AppView>('rounds');
  const [selectedFriendId, setSelectedFriendId] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [addFriendOpen, setAddFriendOpen] = useState(false);
  const [editingRound, setEditingRound] = useState<ExpenseRound | null>(null);
  const [editorDefaultCategory, setEditorDefaultCategory] =
    useState<VenueCategory>('pub');
  const [copied, setCopied] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.FRIENDS, JSON.stringify(friends));
    } catch {
      // ignore storage quota errors
    }
  }, [friends]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(session));
    } catch {
      // ignore storage quota errors
    }
  }, [session]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(history));
    } catch {
      // ignore storage quota errors
    }
  }, [history]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  const settlement = useMemo(
    () => calculateSettlement(session.rounds, friends),
    [session.rounds, friends]
  );

  const kakaoText = useMemo(
    () =>
      buildKakaoSummaryText(
        session.title,
        session.date,
        session.rounds,
        settlement,
        friends
      ),
    [session.title, session.date, session.rounds, settlement, friends]
  );

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(kakaoText);
      setCopied(true);
      showToast('카카오톡 정산서가 클립보드에 복사되었습니다.');
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      showToast('복사에 실패했습니다. 아래 정산서 텍스트를 직접 복사해주세요.');
    }
  };

  const openNewRoundModal = (category: VenueCategory = 'pub') => {
    setEditingRound(null);
    setEditorDefaultCategory(category);
    setEditorOpen(true);
  };

  const openEditRoundModal = (round: ExpenseRound) => {
    setEditingRound(round);
    setEditorDefaultCategory(round.category);
    setEditorOpen(true);
  };

  const handleSaveRound = (savedRound: ExpenseRound) => {
    setSession((prev) => {
      const exists = prev.rounds.some((r) => r.id === savedRound.id);
      const rounds = exists
        ? prev.rounds.map((r) => (r.id === savedRound.id ? savedRound : r))
        : [...prev.rounds, savedRound];
      return {
        ...prev,
        rounds,
        completedTransferIds: [],
      };
    });
    setEditorOpen(false);
    setEditingRound(null);
  };

  const handleDeleteRound = (roundId: string) => {
    setSession((prev) => ({
      ...prev,
      rounds: prev.rounds.filter((r) => r.id !== roundId),
      completedTransferIds: [],
    }));
  };

  const handleToggleTransferComplete = (transferId: string) => {
    setSession((prev) => {
      const exists = prev.completedTransferIds.includes(transferId);
      return {
        ...prev,
        completedTransferIds: exists
          ? prev.completedTransferIds.filter((id) => id !== transferId)
          : [...prev.completedTransferIds, transferId],
      };
    });
  };

  const handleResetSession = () => {
    setSession(createEmptySession());
    setFriends(DEFAULT_FRIENDS);
    setConfirmReset(false);
    setSelectedFriendId(null);
    showToast('새 모임 정산을 시작했습니다.');
  };

  const handleSaveToHistory = () => {
    if (session.rounds.length === 0) return;
    const archived: ArchivedSession = {
      ...session,
      id: `archive-${Date.now()}`,
      savedAt: Date.now(),
      totalAmount: settlement.totalAmount,
    };
    setHistory((prev) => [archived, ...prev]);
    showToast('현재 모임을 지난 기록에 저장했습니다.');
  };

  const handleLoadFromHistory = (archived: ArchivedSession) => {
    setSession({
      id: `session-${Date.now()}`,
      title: archived.title,
      date: archived.date || getTodayKoreanDate(),
      rounds: archived.rounds,
      completedTransferIds: archived.completedTransferIds || [],
    });
    setActiveView('rounds');
    showToast(`'${archived.title}' 내역을 불러왔습니다.`);
  };

  const handleDeleteHistory = (id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
  };

  const handleAddFriend = (name: string) => {
    const badgePalette = [
      { accentHex: '#0891B2', badgeBgClass: 'bg-cyan-50', badgeTextClass: 'text-cyan-700' },
      { accentHex: '#7C3AED', badgeBgClass: 'bg-violet-50', badgeTextClass: 'text-violet-700' },
      { accentHex: '#E11D48', badgeBgClass: 'bg-rose-50', badgeTextClass: 'text-rose-700' },
      { accentHex: '#0D9488', badgeBgClass: 'bg-teal-50', badgeTextClass: 'text-teal-700' },
      { accentHex: '#EA580C', badgeBgClass: 'bg-orange-50', badgeTextClass: 'text-orange-700' },
    ];
    const palette = badgePalette[friends.length % badgePalette.length];
    const shortName = name.length >= 2 ? name.slice(-2) : name;
    const newFriend: Friend = {
      id: `friend-${Date.now()}`,
      name,
      shortName,
      accentHex: palette.accentHex,
      badgeBgClass: palette.badgeBgClass,
      badgeTextClass: palette.badgeTextClass,
      bankName: '',
      accountNumber: '',
    };
    setFriends((prev) => [...prev, newFriend]);
    showToast(`${name}님이 인원에 추가되었습니다.`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F9] text-slate-900 pb-24 md:pb-12">
      <Header
        activeView={activeView}
        onChangeView={setActiveView}
        onCopySummary={handleCopySummary}
        copied={copied}
      />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {/* 모임 헤더 바 */}
        <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <input
                type="text"
                aria-label="모임 날짜"
                value={session.date}
                onChange={(e) =>
                  setSession((prev) => ({ ...prev, date: e.target.value }))
                }
                className="w-24 bg-transparent border-b border-transparent hover:border-slate-300 focus:border-blue-600 focus:outline-none font-num text-slate-600"
              />
              <span aria-hidden="true">·</span>
              <span>총 {session.rounds.length}개 장소</span>
              <span aria-hidden="true">·</span>
              <span className="font-num font-semibold text-slate-700">
                누적 {formatKRW(settlement.totalAmount)}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                aria-label="모임 제목"
                value={session.title}
                onChange={(e) =>
                  setSession((prev) => ({ ...prev, title: e.target.value }))
                }
                placeholder="모임 이름을 입력하세요"
                className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 bg-transparent border-b border-transparent hover:border-slate-300 focus:border-blue-600 focus:outline-none w-full max-w-md"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {session.rounds.length > 0 && (
              <button
                type="button"
                onClick={handleSaveToHistory}
                className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <BookmarkCheck className="w-4 h-4 text-slate-500" />
                <span>기록 저장</span>
              </button>
            )}

            {confirmReset ? (
              <div className="inline-flex items-center gap-1.5 bg-white border border-rose-200 rounded-xl p-1">
                <button
                  type="button"
                  onClick={handleResetSession}
                  className="min-h-[34px] px-3 py-1 rounded-lg bg-rose-600 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                >
                  전체 비우기 확인
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 whitespace-nowrap cursor-pointer"
                >
                  취소
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
                <span>새 모임 시작</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setAddFriendOpen(true)}
              className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <UserPlus className="w-4 h-4 text-slate-500" />
              <span>인원 추가</span>
            </button>

            <button
              type="button"
              onClick={() => openNewRoundModal('pub')}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>장소 추가</span>
            </button>
          </div>
        </section>

        {/* 뷰 라우팅 */}
        {activeView === 'rounds' && (
          <div className="space-y-6">
            {/* 멤버별 정산 요약 스트립 (지출 내역 전용) */}
            <MemberStrip
              friends={friends}
              summaries={settlement.friendSummaries}
              selectedFriendId={selectedFriendId}
              onSelectFriend={setSelectedFriendId}
            />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* 왼쪽: 차수별 지출 타임라인 */}
            <div className="lg:col-span-7 space-y-4">
              <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-base font-bold text-slate-900">
                    차수별 지출 내역
                  </h2>
                  {selectedFriendId && (
                    <button
                      type="button"
                      onClick={() => setSelectedFriendId(null)}
                      className="text-xs font-medium text-blue-600 hover:underline cursor-pointer"
                    >
                      전체 보기
                    </button>
                  )}
                </div>

                {session.rounds.length === 0 ? (
                  <div className="px-6 py-14 text-center space-y-4">
                    <div>
                      <p className="text-base font-semibold text-slate-800">
                        아직 등록된 장소가 없습니다
                      </p>
                      <p className="text-sm text-slate-500 mt-1">
                        장소를 등록해 지출 내역을 추가해보세요.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => openNewRoundModal('pub')}
                        className="min-h-[44px] px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
                      >
                        장소 등록하기
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-200">
                    {session.rounds.map((round, index) => (
                      <RoundCard
                        key={round.id}
                        index={index}
                        round={round}
                        breakdown={settlement.roundBreakdowns[round.id]}
                        friends={friends}
                        highlightedFriendId={selectedFriendId}
                        onEdit={openEditRoundModal}
                        onDelete={handleDeleteRound}
                      />
                    ))}
                  </div>
                )}

                {/* 빠른 차수 추가 바 */}
                <div className="px-5 sm:px-6 py-4 bg-slate-50/80 border-t border-slate-200">
                  <div className="text-xs font-semibold text-slate-500 mb-2.5">
                    다음 장소 바로 추가 ({session.rounds.length + 1}차)
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {QUICK_ADD_PRESETS.map((preset) => (
                      <button
                        key={preset.category}
                        type="button"
                        onClick={() => openNewRoundModal(preset.category)}
                        className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:border-blue-300 hover:text-blue-700 text-xs font-semibold text-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              </section>
            </div>

            {/* 오른쪽 (데스크톱): 실시간 정산 패널 */}
            <div className="hidden lg:block lg:col-span-5">
              <SettlementPanel
                friends={friends}
                settlement={settlement}
                completedTransferIds={session.completedTransferIds}
                onToggleTransferComplete={handleToggleTransferComplete}
                kakaoText={kakaoText}
                onCopySummary={handleCopySummary}
                copied={copied}
              />
            </div>

            {/* 모바일: 지출 탭 하단 정산 바로가기 카드 */}
            {session.rounds.length > 0 && (
              <div className="lg:hidden bg-white border border-slate-200 rounded-2xl p-5 flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs text-slate-500">
                    최소 이체 {settlement.transfers.length}건
                  </div>
                  <div className="text-base font-bold text-slate-900 mt-0.5">
                    총 {formatKRW(settlement.totalAmount)} 정산 결과 보기
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveView('settlement')}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  정산 확인
                </button>
              </div>
            )}
            </div>
          </div>
        )}

        {activeView === 'settlement' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7">
                <SettlementPanel
                  friends={friends}
                  settlement={settlement}
                  completedTransferIds={session.completedTransferIds}
                  onToggleTransferComplete={handleToggleTransferComplete}
                  kakaoText={kakaoText}
                  onCopySummary={handleCopySummary}
                  copied={copied}
                />
              </div>

              {/* 장소별 개인 부담 매트릭스 */}
              <section className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl overflow-hidden">
                <div className="px-5 sm:px-6 py-4 border-b border-slate-200">
                  <h2 className="text-base font-bold text-slate-900">
                    장소별 인당 부담금 내역
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    각 장소에서 누가 얼마씩 부담했는지 한눈에 확인합니다.
                  </p>
                </div>

                {session.rounds.length === 0 ? (
                  <div className="px-6 py-10 text-center text-sm text-slate-500">
                    등록된 장소가 없습니다.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 bg-slate-50/70">
                          <th className="py-3 pl-5 pr-2 whitespace-nowrap">장소</th>
                          {friends.map((f) => (
                            <th
                              key={f.id}
                              className="py-3 px-2 text-right whitespace-nowrap"
                            >
                              {f.shortName}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                        {session.rounds.map((round, idx) => {
                          const rb = settlement.roundBreakdowns[round.id];
                          return (
                            <tr key={round.id} className="hover:bg-slate-50/50">
                              <td className="py-3 pl-5 pr-2 font-medium text-slate-900 max-w-[140px] truncate">
                                {idx + 1}차 · {VENUE_META[round.category]?.label}
                              </td>
                              {friends.map((f) => (
                                <td
                                  key={f.id}
                                  className="py-3 px-2 text-right font-num text-slate-700 whitespace-nowrap"
                                >
                                  {formatKRW(rb?.owedByFriend[f.id] ?? 0)}
                                </td>
                              ))}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          </div>
        )}

        {activeView === 'history' && (
          <HistoryView
            history={history}
            onLoadSession={handleLoadFromHistory}
            onDeleteHistory={handleDeleteHistory}
            onSaveCurrentToHistory={handleSaveToHistory}
            canSaveCurrent={session.rounds.length > 0}
          />
        )}
      </main>

      {/* 모바일 하단 탭 바 (고정 높이 64px <= 15% 뷰포트) */}
      <nav
        aria-label="하단 메뉴"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-3"
      >
        {[
          { id: 'rounds' as AppView, label: '지출 내역', icon: Receipt },
          { id: 'settlement' as AppView, label: '정산 결과', icon: Calculator },
          { id: 'history' as AppView, label: '지난 기록', icon: History },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeView === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveView(tab.id)}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                active ? 'text-blue-600 font-semibold' : 'text-slate-500'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* 장소 추가/수정 모달 */}
      {editorOpen && (
        <RoundEditorModal
          friends={friends}
          initialRound={editingRound}
          defaultCategory={editorDefaultCategory}
          nextOrderNumber={session.rounds.length + 1}
          onSave={handleSaveRound}
          onClose={() => {
            setEditorOpen(false);
            setEditingRound(null);
          }}
        />
      )}

      {/* 인원 추가 모달 */}
      {addFriendOpen && (
        <AddFriendModal
          onAdd={handleAddFriend}
          onClose={() => setAddFriendOpen(false)}
        />
      )}

      {/* 토스트 알림 */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs sm:text-sm font-medium shadow-lg whitespace-nowrap"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
