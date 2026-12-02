import React, { useState } from 'react';
import { X } from 'lucide-react';
import {
  AlcoholSplitMode,
  ExpenseRound,
  Friend,
  GeneralSplitMode,
  VenueCategory,
} from '../types/settlement';
import { formatKRW, VENUE_META } from '../utils/calculator';

interface RoundEditorModalProps {
  friends: Friend[];
  initialRound?: ExpenseRound | null;
  defaultCategory?: VenueCategory;
  nextOrderNumber: number;
  onSave: (round: ExpenseRound) => void;
  onClose: () => void;
}

const CATEGORIES: VenueCategory[] = [
  'pub',
  'food',
  'karaoke',
  'cafe',
  'pcbang',
  'taxi',
  'etc',
];

export function RoundEditorModal({
  friends,
  initialRound,
  defaultCategory = 'pub',
  nextOrderNumber,
  onSave,
  onClose,
}: RoundEditorModalProps) {
  const allIds = friends.map((f) => f.id);
  const isEditing = Boolean(initialRound);

  const initialCat = initialRound?.category ?? defaultCategory;
  const initialMode: 'pub' | 'general' =
    initialRound?.mode ?? (initialCat === 'pub' ? 'pub' : 'general');

  const [category, setCategory] = useState<VenueCategory>(initialCat);
  const [title, setTitle] = useState<string>(
    initialRound?.title ??
      `${nextOrderNumber}차 ${VENUE_META[initialCat].defaultTitle}`
  );
  const [mode, setMode] = useState<'pub' | 'general'>(initialMode);

  // 술집 영수증 총액 역산 도우미
  const [useTotalReceiptHelper, setUseTotalReceiptHelper] = useState<boolean>(false);
  const [receiptTotalInput, setReceiptTotalInput] = useState<number>(
    initialRound && initialRound.mode === 'pub'
      ? (initialRound.foodAmount || 0) +
          (initialRound.alcoholSplitMode === 'individual'
            ? Object.values(initialRound.alcoholIndividual).reduce(
                (a, b) => a + b,
                0
              )
            : initialRound.alcoholTotalAmount || 0)
      : 0
  );

  // 술집(술값 따로) 상태
  const [foodAmount, setFoodAmount] = useState<number>(
    initialRound?.foodAmount ?? 0
  );
  const [foodPayerId, setFoodPayerId] = useState<string>(
    initialRound?.foodPayerId ?? allIds[0]
  );
  const [foodParticipantIds, setFoodParticipantIds] = useState<string[]>(
    initialRound?.foodParticipantIds ?? allIds
  );
  const [alcoholSplitMode, setAlcoholSplitMode] = useState<AlcoholSplitMode>(
    initialRound?.alcoholSplitMode ?? 'individual'
  );
  const [alcoholTotalAmount, setAlcoholTotalAmount] = useState<number>(
    initialRound?.alcoholTotalAmount ?? 0
  );
  const [alcoholDrinkerIds, setAlcoholDrinkerIds] = useState<string[]>(
    initialRound?.alcoholDrinkerIds ?? allIds
  );
  const [alcoholIndividual, setAlcoholIndividual] = useState<
    Record<string, number>
  >(
    initialRound?.alcoholIndividual ??
      Object.fromEntries(allIds.map((id) => [id, 0]))
  );
  const [alcoholSeparatePayer, setAlcoholSeparatePayer] = useState<boolean>(
    initialRound?.alcoholSeparatePayer ?? false
  );
  const [alcoholPayerId, setAlcoholPayerId] = useState<string>(
    initialRound?.alcoholPayerId ?? allIds[0]
  );

  // 일반 모드 상태
  const [totalAmount, setTotalAmount] = useState<number>(
    initialRound?.totalAmount ?? 0
  );
  const [payerId, setPayerId] = useState<string>(
    initialRound?.payerId ?? allIds[0]
  );
  const [generalSplitMode, setGeneralSplitMode] = useState<GeneralSplitMode>(
    initialRound?.generalSplitMode ?? 'equal'
  );
  const [participantIds, setParticipantIds] = useState<string[]>(
    initialRound?.participantIds ?? allIds
  );
  const [individualAmounts, setIndividualAmounts] = useState<
    Record<string, number>
  >(
    initialRound?.individualAmounts ??
      Object.fromEntries(allIds.map((id) => [id, 0]))
  );

  const [memo, setMemo] = useState<string>(initialRound?.memo ?? '');
  const [errorMsg, setErrorMsg] = useState<string>('');

  const currentAlcoholSum =
    alcoholSplitMode === 'individual'
      ? allIds.reduce((sum, id) => sum + (alcoholIndividual[id] || 0), 0)
      : alcoholTotalAmount;

  const computedFoodAmount = useTotalReceiptHelper
    ? Math.max(0, receiptTotalInput - currentAlcoholSum)
    : foodAmount;

  const currentGeneralIndividualSum = allIds.reduce(
    (sum, id) => sum + (individualAmounts[id] || 0),
    0
  );

  const handleSelectCategory = (cat: VenueCategory) => {
    setCategory(cat);
    const prevDefaultTitle = `${nextOrderNumber}차 ${VENUE_META[category].defaultTitle}`;
    if (!isEditing && (title === prevDefaultTitle || title.trim() === '')) {
      setTitle(`${nextOrderNumber}차 ${VENUE_META[cat].defaultTitle}`);
    }
    if (cat === 'pub') {
      if (!isEditing) {
        setMode('pub');
      }
    } else {
      setMode('general');
    }
  };

  const toggleIdInList = (
    id: string,
    list: string[],
    setter: (val: string[]) => void
  ) => {
    if (list.includes(id)) {
      setter(list.filter((item) => item !== id));
    } else {
      setter([...list, id]);
    }
  };

  const handleAlcoholChange = (friendId: string, val: number) => {
    setAlcoholIndividual((prev) => ({
      ...prev,
      [friendId]: Math.max(0, val),
    }));
  };

  const handleGeneralIndividualChange = (friendId: string, val: number) => {
    setIndividualAmounts((prev) => ({
      ...prev,
      [friendId]: Math.max(0, val),
    }));
  };

  const parseAmountInput = (raw: string): number => {
    const digits = raw.replace(/[^\d]/g, '');
    return digits ? Number(digits) : 0;
  };

  const effectiveMode = category === 'pub' ? mode : 'general';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle =
      title.trim() || `${nextOrderNumber}차 ${VENUE_META[category].defaultTitle}`;

    if (effectiveMode === 'pub') {
      if (computedFoodAmount > 0 && foodParticipantIds.length === 0) {
        setErrorMsg('안주·공통 비용을 나눌 인원을 1명 이상 선택해주세요.');
        return;
      }
      if (
        alcoholSplitMode === 'equal_drinkers' &&
        alcoholTotalAmount > 0 &&
        alcoholDrinkerIds.length === 0
      ) {
        setErrorMsg('술값을 나눌 인원을 1명 이상 선택해주세요.');
        return;
      }
      if (useTotalReceiptHelper && currentAlcoholSum > receiptTotalInput) {
        setErrorMsg('술값 합계가 전체 영수증 금액보다 큽니다.');
        return;
      }
      if (computedFoodAmount + currentAlcoholSum <= 0) {
        setErrorMsg('금액을 입력해주세요.');
        return;
      }
    } else {
      if (generalSplitMode === 'equal') {
        if (totalAmount <= 0) {
          setErrorMsg('금액을 입력해주세요.');
          return;
        }
        if (participantIds.length === 0) {
          setErrorMsg('함께 계산할 인원을 1명 이상 선택해주세요.');
          return;
        }
      } else if (currentGeneralIndividualSum <= 0) {
        setErrorMsg('인원별 금액을 입력해주세요.');
        return;
      }
    }

    setErrorMsg('');

    onSave({
      id: initialRound?.id ?? `round-${Date.now()}`,
      title: cleanTitle,
      category,
      mode: effectiveMode,
      foodAmount: computedFoodAmount,
      foodPayerId,
      foodParticipantIds,
      alcoholSplitMode,
      alcoholTotalAmount,
      alcoholDrinkerIds,
      alcoholIndividual,
      alcoholSeparatePayer,
      alcoholPayerId,
      totalAmount,
      payerId,
      generalSplitMode,
      participantIds,
      individualAmounts,
      memo: memo.trim(),
      createdAt: initialRound?.createdAt ?? Date.now(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="round-editor-title"
    >
      <div className="bg-white w-full sm:max-w-2xl rounded-t-3xl sm:rounded-2xl shadow-xl border border-slate-200 max-h-[92vh] flex flex-col overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <h2 id="round-editor-title" className="text-lg font-bold text-slate-900">
            {isEditing ? '지출 내역 수정' : '새 장소·지출 추가'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="min-h-[44px] min-w-[44px] -mr-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col flex-1 min-h-0 overflow-hidden"
        >
          <div className="overflow-y-auto flex-1 px-5 sm:px-6 py-5 space-y-5">
            {/* 장소 카테고리 */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-2">
                장소 종류
              </label>
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((cat) => {
                  const active = category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => handleSelectCategory(cat)}
                      className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-sm font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {VENUE_META[cat].label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 장소 이름 + (술집일 때만 술값 따로/같이 선택, 그 외에는 분배 방식) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="round-title-input"
                  className="block text-xs font-semibold text-slate-600 mb-1.5"
                >
                  장소 이름
                </label>
                <input
                  id="round-title-input"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="예: 1차 술집, 2차 노래방"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              {category === 'pub' ? (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    술집 계산 방식
                  </label>
                  <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-xl min-h-[44px]">
                    <button
                      type="button"
                      onClick={() => setMode('pub')}
                      className={`rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        mode === 'pub'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      술값 따로 계산
                    </button>
                    <button
                      type="button"
                      onClick={() => setMode('general')}
                      className={`rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        mode === 'general'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      전체 같이 계산
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    분배 방식
                  </label>
                  <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-xl min-h-[44px]">
                    <button
                      type="button"
                      onClick={() => setGeneralSplitMode('equal')}
                      className={`rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        generalSplitMode === 'equal'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      참여자 N빵
                    </button>
                    <button
                      type="button"
                      onClick={() => setGeneralSplitMode('individual')}
                      className={`rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        generalSplitMode === 'individual'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      인원별 직접 입력
                    </button>
                  </div>
                </div>
              )}
            </div>

            {effectiveMode === 'pub' ? (
              <div className="space-y-5">
                {/* 영수증 합계 역산 옵션 */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">
                      영수증 총액에서 술값 빼기
                    </div>
                    <div className="text-xs text-slate-500">
                      전체 영수증 금액과 술값을 적으면 안주 금액이 자동 계산됩니다.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (!useTotalReceiptHelper) {
                        setReceiptTotalInput(foodAmount + currentAlcoholSum);
                      } else {
                        setFoodAmount(computedFoodAmount);
                      }
                      setUseTotalReceiptHelper(!useTotalReceiptHelper);
                    }}
                    className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      useTotalReceiptHelper
                        ? 'bg-blue-50 text-blue-700 border-blue-200'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {useTotalReceiptHelper ? '총액 입력 중' : '직접 따로 입력'}
                  </button>
                </div>

                {useTotalReceiptHelper && (
                  <div>
                    <label
                      htmlFor="receipt-total"
                      className="block text-xs font-semibold text-slate-600 mb-1.5"
                    >
                      술집 영수증 총 결제 금액
                    </label>
                    <div className="relative">
                      <input
                        id="receipt-total"
                        type="text"
                        inputMode="numeric"
                        value={
                          receiptTotalInput
                            ? receiptTotalInput.toLocaleString('ko-KR')
                            : ''
                        }
                        onChange={(e) =>
                          setReceiptTotalInput(parseAmountInput(e.target.value))
                        }
                        placeholder="0"
                        className="w-full min-h-[46px] pl-3.5 pr-10 py-2 rounded-xl border border-slate-200 text-base font-bold font-num text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                      <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-500">
                        원
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {[10000, 30000, 50000].map((add) => (
                        <button
                          key={add}
                          type="button"
                          onClick={() => setReceiptTotalInput((v) => v + add)}
                          className="min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 font-num cursor-pointer"
                        >
                          +{(add / 10000).toLocaleString()}만
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* 1. 술값 (따로 계산) */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        1. 술값 (따로 계산)
                      </h3>
                      <p className="text-xs text-slate-500">
                        각자 마신 술값을 입력하거나 마신 사람끼리만 나눕니다.
                      </p>
                    </div>
                    <div className="inline-flex p-1 bg-slate-100 rounded-xl">
                      <button
                        type="button"
                        onClick={() => setAlcoholSplitMode('individual')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          alcoholSplitMode === 'individual'
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600'
                        }`}
                      >
                        인원별 직접 입력
                      </button>
                      <button
                        type="button"
                        onClick={() => setAlcoholSplitMode('equal_drinkers')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          alcoholSplitMode === 'equal_drinkers'
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600'
                        }`}
                      >
                        마신 사람만 N빵
                      </button>
                    </div>
                  </div>

                  {alcoholSplitMode === 'individual' ? (
                    <div className="border border-slate-200 rounded-2xl divide-y divide-slate-100 overflow-hidden">
                      {friends.map((f) => {
                        const val = alcoholIndividual[f.id] || 0;
                        return (
                          <div
                            key={f.id}
                            className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 bg-white"
                          >
                            <div className="flex items-center gap-2.5 min-w-[90px]">
                              <span
                                className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold ${f.badgeBgClass} ${f.badgeTextClass}`}
                              >
                                {f.shortName}
                              </span>
                              <span className="text-sm font-semibold text-slate-900">
                                {f.name}
                              </span>
                            </div>

                            <div className="flex items-center gap-2 flex-1 justify-end">
                              <div className="hidden sm:flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleAlcoholChange(f.id, val + 5000)
                                  }
                                  className="min-h-[34px] px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-700 font-num cursor-pointer"
                                >
                                  +5천
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleAlcoholChange(f.id, val + 10000)
                                  }
                                  className="min-h-[34px] px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-700 font-num cursor-pointer"
                                >
                                  +1만
                                </button>
                                {val > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => handleAlcoholChange(f.id, 0)}
                                    className="min-h-[34px] px-2 py-1 rounded-lg text-xs text-slate-400 hover:text-slate-700 cursor-pointer"
                                  >
                                    0원
                                  </button>
                                )}
                              </div>

                              <div className="relative w-32 sm:w-36">
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  aria-label={`${f.name} 술값`}
                                  value={val ? val.toLocaleString('ko-KR') : ''}
                                  onChange={(e) =>
                                    handleAlcoholChange(
                                      f.id,
                                      parseAmountInput(e.target.value)
                                    )
                                  }
                                  placeholder="0"
                                  className="w-full min-h-[40px] pl-3 pr-8 py-1.5 rounded-xl border border-slate-200 text-right text-sm font-semibold font-num text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                                />
                                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500">
                                  원
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                      <div className="px-4 py-2.5 bg-slate-50 flex items-center justify-between text-xs">
                        <span className="text-slate-500">술값 합계</span>
                        <span className="font-bold text-slate-900 font-num">
                          {formatKRW(currentAlcoholSum)}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3 border border-slate-200 rounded-2xl p-4">
                      <div>
                        <label
                          htmlFor="alcohol-total"
                          className="block text-xs font-semibold text-slate-600 mb-1.5"
                        >
                          술값 총액
                        </label>
                        <div className="relative">
                          <input
                            id="alcohol-total"
                            type="text"
                            inputMode="numeric"
                            value={
                              alcoholTotalAmount
                                ? alcoholTotalAmount.toLocaleString('ko-KR')
                                : ''
                            }
                            onChange={(e) =>
                              setAlcoholTotalAmount(parseAmountInput(e.target.value))
                            }
                            placeholder="0"
                            className="w-full min-h-[44px] pl-3.5 pr-10 py-2 rounded-xl border border-slate-200 text-sm font-bold font-num text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                          />
                          <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-500">
                            원
                          </span>
                        </div>
                      </div>

                      <div>
                        <span className="block text-xs font-semibold text-slate-600 mb-2">
                          술 마신 사람 선택 ({alcoholDrinkerIds.length}명)
                        </span>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          {friends.map((f) => {
                            const checked = alcoholDrinkerIds.includes(f.id);
                            return (
                              <button
                                key={f.id}
                                type="button"
                                onClick={() =>
                                  toggleIdInList(
                                    f.id,
                                    alcoholDrinkerIds,
                                    setAlcoholDrinkerIds
                                  )
                                }
                                className={`min-h-[44px] px-3 py-2 rounded-xl text-sm font-medium border transition-colors cursor-pointer ${
                                  checked
                                    ? 'bg-amber-50 border-amber-300 text-amber-900 font-semibold'
                                    : 'bg-white border-slate-200 text-slate-500'
                                }`}
                              >
                                {f.name}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* 2. 안주·공통 (같이 계산) */}
                <div className="pt-2 border-t border-slate-100 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        2. 안주·음식 (같이 계산)
                      </h3>
                      <p className="text-xs text-slate-500">
                        선택한 인원이 똑같이 나눕니다.
                      </p>
                    </div>
                    <span className="text-sm font-bold text-slate-900 font-num">
                      {formatKRW(computedFoodAmount)}
                    </span>
                  </div>

                  {!useTotalReceiptHelper && (
                    <div>
                      <div className="relative">
                        <input
                          type="text"
                          inputMode="numeric"
                          aria-label="안주·공통 금액"
                          value={
                            foodAmount ? foodAmount.toLocaleString('ko-KR') : ''
                          }
                          onChange={(e) =>
                            setFoodAmount(parseAmountInput(e.target.value))
                          }
                          placeholder="안주 및 공통 음식 금액"
                          className="w-full min-h-[44px] pl-3.5 pr-10 py-2 rounded-xl border border-slate-200 text-sm font-bold font-num text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                        <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-500">
                          원
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {[5000, 10000, 30000, 50000].map((add) => (
                          <button
                            key={add}
                            type="button"
                            onClick={() => setFoodAmount((v) => v + add)}
                            className="min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 font-num cursor-pointer"
                          >
                            +{add >= 10000 ? `${add / 10000}만` : `${add / 1000}천`}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <span className="block text-xs font-semibold text-slate-600 mb-2">
                      안주 같이 나눌 인원 ({foodParticipantIds.length}명)
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {friends.map((f) => {
                        const checked = foodParticipantIds.includes(f.id);
                        return (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() =>
                              toggleIdInList(
                                f.id,
                                foodParticipantIds,
                                setFoodParticipantIds
                              )
                            }
                            className={`min-h-[44px] px-3 py-2 rounded-xl text-sm font-medium border transition-colors cursor-pointer ${
                              checked
                                ? 'bg-blue-50 border-blue-300 text-blue-900 font-semibold'
                                : 'bg-white border-slate-200 text-slate-500'
                            }`}
                          >
                            {f.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* 결제자 선택 */}
                <div className="pt-2 border-t border-slate-100 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-semibold text-slate-600">
                      누가 계산했나요? (결제자)
                    </label>
                    <button
                      type="button"
                      onClick={() => setAlcoholSeparatePayer(!alcoholSeparatePayer)}
                      className="text-xs font-medium text-blue-600 hover:underline cursor-pointer"
                    >
                      {alcoholSeparatePayer
                        ? '한 명이 전부 계산했어요'
                        : '안주랑 술값을 다른 사람이 냈어요'}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {friends.map((f) => {
                      const active = foodPayerId === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setFoodPayerId(f.id)}
                          className={`min-h-[44px] px-3 py-2 rounded-xl text-sm font-medium border transition-colors cursor-pointer ${
                            active
                              ? 'bg-slate-900 border-slate-900 text-white'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {f.name}
                        </button>
                      );
                    })}
                  </div>

                  {alcoholSeparatePayer && (
                    <div className="pt-2">
                      <span className="block text-xs font-semibold text-amber-700 mb-2">
                        술값 결제자 선택
                      </span>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {friends.map((f) => {
                          const active = alcoholPayerId === f.id;
                          return (
                            <button
                              key={f.id}
                              type="button"
                              onClick={() => setAlcoholPayerId(f.id)}
                              className={`min-h-[44px] px-3 py-2 rounded-xl text-sm font-medium border transition-colors cursor-pointer ${
                                active
                                  ? 'bg-amber-600 border-amber-600 text-white'
                                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                              }`}
                            >
                              {f.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* 일반 모드 (술집 전체 같이 계산 + 다른 모든 장소) */
              <div className="space-y-5">
                {category === 'pub' && (
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-600">
                      분배 방식
                    </span>
                    <div className="inline-flex p-1 bg-slate-100 rounded-xl">
                      <button
                        type="button"
                        onClick={() => setGeneralSplitMode('equal')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          generalSplitMode === 'equal'
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600'
                        }`}
                      >
                        참여자 N빵
                      </button>
                      <button
                        type="button"
                        onClick={() => setGeneralSplitMode('individual')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          generalSplitMode === 'individual'
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600'
                        }`}
                      >
                        인원별 직접 입력
                      </button>
                    </div>
                  </div>
                )}

                {generalSplitMode === 'equal' ? (
                  <>
                    <div>
                      <label
                        htmlFor="general-total"
                        className="block text-xs font-semibold text-slate-600 mb-1.5"
                      >
                        총 결제 금액
                      </label>
                      <div className="relative">
                        <input
                          id="general-total"
                          type="text"
                          inputMode="numeric"
                          value={
                            totalAmount ? totalAmount.toLocaleString('ko-KR') : ''
                          }
                          onChange={(e) =>
                            setTotalAmount(parseAmountInput(e.target.value))
                          }
                          placeholder="0"
                          className="w-full min-h-[46px] pl-3.5 pr-10 py-2 rounded-xl border border-slate-200 text-base font-bold font-num text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                        <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-500">
                          원
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {[1000, 5000, 10000, 30000, 50000].map((add) => (
                          <button
                            key={add}
                            type="button"
                            onClick={() => setTotalAmount((v) => v + add)}
                            className="min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 font-num cursor-pointer"
                          >
                            +{add >= 10000 ? `${add / 10000}만` : `${add / 1000}천`}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="block text-xs font-semibold text-slate-600 mb-2">
                        함께 계산할 인원 ({participantIds.length}명 · 인당{' '}
                        <span className="font-num">
                          {participantIds.length > 0
                            ? formatKRW(
                                Math.round(totalAmount / participantIds.length)
                              )
                            : '0원'}
                        </span>
                        )
                      </span>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {friends.map((f) => {
                          const checked = participantIds.includes(f.id);
                          return (
                            <button
                              key={f.id}
                              type="button"
                              onClick={() =>
                                toggleIdInList(
                                  f.id,
                                  participantIds,
                                  setParticipantIds
                                )
                              }
                              className={`min-h-[44px] px-3 py-2 rounded-xl text-sm font-medium border transition-colors cursor-pointer ${
                                checked
                                  ? 'bg-blue-50 border-blue-300 text-blue-900 font-semibold'
                                  : 'bg-white border-slate-200 text-slate-500'
                              }`}
                            >
                              {f.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="border border-slate-200 rounded-2xl divide-y divide-slate-100 overflow-hidden">
                    {friends.map((f) => {
                      const val = individualAmounts[f.id] || 0;
                      return (
                        <div
                          key={f.id}
                          className="px-4 py-3 flex items-center justify-between gap-3 bg-white"
                        >
                          <span className="text-sm font-semibold text-slate-900">
                            {f.name}
                          </span>
                          <div className="flex items-center gap-2">
                            <div className="hidden sm:flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  handleGeneralIndividualChange(f.id, val + 5000)
                                }
                                className="min-h-[34px] px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-700 font-num cursor-pointer"
                              >
                                +5천
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleGeneralIndividualChange(f.id, val + 10000)
                                }
                                className="min-h-[34px] px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-700 font-num cursor-pointer"
                              >
                                +1만
                              </button>
                            </div>
                            <div className="relative w-32 sm:w-36">
                              <input
                                type="text"
                                inputMode="numeric"
                                aria-label={`${f.name} 금액`}
                                value={val ? val.toLocaleString('ko-KR') : ''}
                                onChange={(e) =>
                                  handleGeneralIndividualChange(
                                    f.id,
                                    parseAmountInput(e.target.value)
                                  )
                                }
                                placeholder="0"
                                className="w-full min-h-[40px] pl-3 pr-8 py-1.5 rounded-xl border border-slate-200 text-right text-sm font-semibold font-num text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                              />
                              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500">
                                원
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    <div className="px-4 py-2.5 bg-slate-50 flex items-center justify-between text-xs">
                      <span className="text-slate-500">합계</span>
                      <span className="font-bold text-slate-900 font-num">
                        {formatKRW(currentGeneralIndividualSum)}
                      </span>
                    </div>
                  </div>
                )}

                <div>
                  <span className="block text-xs font-semibold text-slate-600 mb-2">
                    누가 계산했나요? (결제자)
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {friends.map((f) => {
                      const active = payerId === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setPayerId(f.id)}
                          className={`min-h-[44px] px-3 py-2 rounded-xl text-sm font-medium border transition-colors cursor-pointer ${
                            active
                              ? 'bg-slate-900 border-slate-900 text-white'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {f.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* 메모 */}
            <div>
              <label
                htmlFor="round-memo"
                className="block text-xs font-semibold text-slate-600 mb-1.5"
              >
                메모 (선택)
              </label>
              <input
                id="round-memo"
                type="text"
                value={memo}
                onChange={(e) => setMemo(e.target.value)}
                placeholder="예: 소주 4병, 안주 2개"
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            {errorMsg && (
              <p role="alert" className="text-sm font-medium text-rose-600">
                {errorMsg}
              </p>
            )}
          </div>

          <div className="px-5 sm:px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3 shrink-0">
            <div className="text-sm text-slate-600">
              합계{' '}
              <strong className="text-base font-bold text-slate-900 font-num">
                {formatKRW(
                  effectiveMode === 'pub'
                    ? computedFoodAmount + currentAlcoholSum
                    : generalSplitMode === 'equal'
                    ? totalAmount
                    : currentGeneralIndividualSum
                )}
              </strong>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap cursor-pointer"
              >
                취소
              </button>
              <button
                type="submit"
                className="min-h-[44px] px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold whitespace-nowrap cursor-pointer"
              >
                {isEditing ? '수정 저장' : '추가하기'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
