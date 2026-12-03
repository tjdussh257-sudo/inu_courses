"use client";

import React, { useState, useEffect } from "react";
import { X, CreditCard, User, Mail, AlertCircle } from "lucide-react";

interface PayerInfoModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultName?: string;
  defaultEmail?: string;
  totalCourses: number;
  totalCredits: number;
  totalPrice: number;
  onSubmit: (payerData: { name: string; email: string }) => void;
}

export default function PayerInfoModal({
  isOpen,
  onClose,
  defaultName = "",
  defaultEmail = "",
  totalCourses,
  totalCredits,
  totalPrice,
  onSubmit,
}: PayerInfoModalProps) {
  const [name, setName] = useState(defaultName);
  const [email, setEmail] = useState(defaultEmail);

  // 인라인 유효성 검사 에러 상태
  const [nameError, setNameError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);

  // 기본값 반영
  useEffect(() => {
    if (isOpen) {
      setName(defaultName || "");
      setEmail(defaultEmail || "");
      setNameError(null);
      setEmailError(null);
    }
  }, [isOpen, defaultName, defaultEmail]);

  // ESC 키 닫기 이벤트 핸들링
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.body.style.overflow = "unset";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const validateEmail = (value: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(value.trim());
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    let hasError = false;

    // 이름 유효성 검사
    if (!name.trim()) {
      setNameError("결제자 이름을 입력해 주세요.");
      hasError = true;
    } else {
      setNameError(null);
    }

    // 이메일 유효성 검사
    if (!email.trim()) {
      setEmailError("이메일 주소를 입력해 주세요.");
      hasError = true;
    } else if (!validateEmail(email)) {
      setEmailError("올바른 이메일 형식으로 입력해 주세요. (예: user@inu.ac.kr)");
      hasError = true;
    } else {
      setEmailError(null);
    }

    if (hasError) return;

    // 검증 통과 시 상위 핸들러 호출
    onSubmit({
      name: name.trim(),
      email: email.trim(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md bg-[#0c1424] border border-[#1e293b] rounded-2xl shadow-2xl p-6 text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 닫기 버튼 */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 p-1.5 rounded-xl bg-slate-800/80 text-slate-400 hover:text-white hover:bg-slate-700 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* 상단 아이콘 및 타이틀 */}
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white tracking-tight">
              결제자 정보 입력
            </h3>
            <p className="text-xs text-slate-400">
              결제 승인 및 영수증 전송을 위한 정보를 확인해 주세요.
            </p>
          </div>
        </div>

        {/* 결제 요약 카드 */}
        <div className="bg-[#131d31] p-3.5 rounded-xl border border-slate-800 text-xs space-y-2 mb-5">
          <div className="flex justify-between">
            <span className="text-slate-400">신청 과목 수</span>
            <span className="font-bold text-white">{totalCourses}과목 ({totalCredits}학점)</span>
          </div>
          <div className="flex justify-between pt-1.5 border-t border-slate-800">
            <span className="text-slate-300 font-semibold">최종 결제 금액</span>
            <span className="font-extrabold text-emerald-400 text-sm">
              {totalPrice.toLocaleString()}원
            </span>
          </div>
        </div>

        {/* 입력 폼 */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* 이름 필드 */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-slate-400" />
              <span>결제자 이름</span>
              <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (nameError) setNameError(null);
              }}
              placeholder="홍길동"
              className={`w-full px-3.5 py-2.5 rounded-xl bg-[#131d31] border text-xs text-white placeholder-slate-500 focus:outline-none transition-colors ${
                nameError
                  ? "border-rose-500/80 focus:border-rose-400 focus:ring-1 focus:ring-rose-400/30"
                  : "border-slate-700/80 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/30"
              }`}
            />
            {nameError && (
              <p className="mt-1.5 text-[11px] text-rose-400 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                <span>{nameError}</span>
              </p>
            )}
          </div>

          {/* 이메일 필드 */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-slate-400" />
              <span>이메일 주소</span>
              <span className="text-rose-400">*</span>
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (emailError) setEmailError(null);
              }}
              placeholder="example@inu.ac.kr"
              className={`w-full px-3.5 py-2.5 rounded-xl bg-[#131d31] border text-xs text-white placeholder-slate-500 focus:outline-none transition-colors ${
                emailError
                  ? "border-rose-500/80 focus:border-rose-400 focus:ring-1 focus:ring-rose-400/30"
                  : "border-slate-700/80 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/30"
              }`}
            />
            {emailError && (
              <p className="mt-1.5 text-[11px] text-rose-400 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                <span>{emailError}</span>
              </p>
            )}
          </div>

          {/* 하단 버튼 */}
          <div className="pt-2 flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors"
            >
              취소
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 active:scale-95 text-slate-950 text-xs font-bold shadow-md transition-all flex items-center justify-center gap-1.5"
            >
              <span>결제하기</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
