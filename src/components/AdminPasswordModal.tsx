"use client";

import React, { useState, useEffect } from "react";
import { X, ShieldAlert, KeyRound, AlertCircle, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";

interface AdminPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export default function AdminPasswordModal({
  isOpen,
  onClose,
  onSuccess,
}: AdminPasswordModalProps) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setPassword("");
      setError(null);
      setIsSubmitting(false);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSubmitting) onClose();
    };
    if (isOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.body.style.overflow = "unset";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose, isSubmitting]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!password.trim()) {
      setError("관리자 비밀번호를 입력해 주세요.");
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);

      // 서버의 비밀번호 검증 및 세션 발급 API 호출
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ password: password.trim() }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.message || "관리자 인증에 실패했습니다.");
        return;
      }

      // 성공 시
      onClose();
      if (onSuccess) {
        onSuccess();
      } else {
        router.push("/admin");
      }
    } catch (err: any) {
      setError(err.message || "서버와 통신 중 오류가 발생했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={() => !isSubmitting && onClose()}
    >
      <div
        className="relative w-full max-w-sm bg-[#0c1424] border border-[#1e293b] rounded-2xl shadow-2xl p-6 text-slate-100 animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 닫기 버튼 */}
        <button
          onClick={onClose}
          disabled={isSubmitting}
          className="absolute right-4 top-4 p-1.5 rounded-xl bg-slate-800/80 text-slate-400 hover:text-white hover:bg-slate-700 transition-colors disabled:opacity-50"
        >
          <X className="w-4 h-4" />
        </button>

        {/* 상단 아이콘 및 안내 */}
        <div className="flex flex-col items-center text-center mb-5">
          <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mb-3 shadow-lg">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-white tracking-tight">
            관리자 비밀번호 확인
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            관리자 전용 기능에 접근하려면 관리자 비밀번호를 입력해 주세요.
          </p>
        </div>

        {/* 폼 */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                value={password}
                autoFocus
                disabled={isSubmitting}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="관리자 비밀번호 입력"
                className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#131d31] border text-xs text-white placeholder-slate-500 focus:outline-none transition-all disabled:opacity-60 ${
                  error
                    ? "border-rose-500/80 focus:border-rose-400 focus:ring-1 focus:ring-rose-400/30"
                    : "border-slate-700/80 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/30"
                }`}
              />
            </div>

            {error && (
              <p className="mt-2 text-[11px] text-rose-400 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span className="leading-tight">{error}</span>
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="flex-1 py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors disabled:opacity-50"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 py-2.5 px-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 active:scale-95 text-slate-950 text-xs font-bold shadow-md transition-all flex items-center justify-center gap-1.5 disabled:opacity-75"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-950" />
                  <span>확인 중...</span>
                </>
              ) : (
                <span>확인</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
