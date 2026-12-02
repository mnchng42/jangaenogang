import { FolderOpen, Trash2 } from 'lucide-react';
import { ArchivedSession } from '../types/settlement';
import { formatKRW } from '../utils/calculator';

interface HistoryViewProps {
  history: ArchivedSession[];
  onLoadSession: (archived: ArchivedSession) => void;
  onDeleteHistory: (id: string) => void;
  onSaveCurrentToHistory: () => void;
  canSaveCurrent: boolean;
}

export function HistoryView({
  history,
  onLoadSession,
  onDeleteHistory,
  onSaveCurrentToHistory,
  canSaveCurrent,
}: HistoryViewProps) {
  return (
    <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
      <div className="px-5 sm:px-6 py-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">지난 모임 기록</h2>
          <p className="text-sm text-slate-500 mt-1">
            지금 작성 중인 정산 내역을 보관해 두거나 이전 모임을 다시 불러올 수 있습니다.
          </p>
        </div>

        <button
          type="button"
          disabled={!canSaveCurrent}
          onClick={onSaveCurrentToHistory}
          className="min-h-[42px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
        >
          현재 모임 기록 저장
        </button>
      </div>

      {history.length === 0 ? (
        <div className="px-6 py-14 text-center">
          <p className="text-sm font-medium text-slate-600">
            아직 저장된 모임 기록이 없습니다.
          </p>
          <p className="text-xs text-slate-400 mt-1">
            정산이 끝난 뒤 상단의 &ldquo;현재 모임 기록 저장&rdquo; 버튼을 눌러 보관해보세요.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-200">
          {history.map((item) => (
            <div
              key={item.id}
              className="px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/50"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                  <span className="font-num">{item.date}</span>
                  <span aria-hidden="true">·</span>
                  <span>총 {item.rounds.length}차</span>
                </div>
                <h3 className="text-base font-semibold text-slate-900 truncate">
                  {item.title}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 truncate">
                  {item.rounds.map((r) => r.title).join(' → ')}
                </p>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                <span className="text-base font-bold text-slate-900 font-num">
                  {formatKRW(item.totalAmount)}
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onLoadSession(item)}
                    className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    <span>불러오기</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteHistory(item.id)}
                    aria-label={`${item.title} 기록 삭제`}
                    className="min-h-[40px] min-w-[40px] rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 inline-flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
