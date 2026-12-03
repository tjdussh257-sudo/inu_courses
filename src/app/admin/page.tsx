import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import {
  isUserAdminAllowed,
  verifyAdminSessionToken,
  ADMIN_SESSION_COOKIE_NAME,
} from "@/lib/adminAuth";
import Link from "next/link";
import { ShieldCheck, ArrowLeft, Users, BookOpen, Layers } from "lucide-react";

export default async function AdminPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // 1. Google 로그인 여부 검증
  if (!user) {
    redirect("/");
  }

  // 2. 관리자 허용 계정(ADMIN_USER_IDS) 여부 검증
  if (!isUserAdminAllowed(user.id)) {
    redirect("/");
  }

  // 3. 관리자 세션 쿠키 검증 (30분 세션, HMAC 서명, 사용자 바인딩)
  const cookieStore = await cookies();
  const adminToken = cookieStore.get(ADMIN_SESSION_COOKIE_NAME)?.value;

  if (!verifyAdminSessionToken(adminToken, user.id)) {
    redirect("/");
  }

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 p-6 font-sans">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* 상단 네비게이션 헤더 */}
        <div className="flex items-center justify-between pb-4 border-b border-[#1e293b]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight">
                INU Courses 관리자 대시보드
              </h1>
              <p className="text-xs text-slate-400">
                수강신청 교과목 및 주문/회원 관리
              </p>
            </div>
          </div>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0c1424] hover:bg-[#131d31] text-slate-300 hover:text-white text-xs font-semibold border border-slate-800 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>포털 홈으로</span>
          </Link>
        </div>

        {/* 관리자 환영 카드 */}
        <div className="bg-[#0c1424] border border-[#1e293b] rounded-2xl p-6 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-950/80 text-amber-300 border border-amber-800/60 inline-block mb-2">
                관리자 세션 활성화 (30분)
              </span>
              <h2 className="text-lg font-bold text-white">
                환영합니다, {user.email} 관리자님
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                관리자 권한 인증이 성공적으로 완료되었습니다. 안전한 관리를 위해 작업을 마친 후 로그아웃해 주세요.
              </p>
            </div>
          </div>
        </div>

        {/* 빠른 바로가기 카드 그리드 */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Link
            href="/orders"
            className="p-5 rounded-xl bg-[#0c1424] border border-[#1e293b] hover:border-cyan-500/40 hover:bg-[#131d31] transition-all group shadow-lg"
          >
            <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mb-3 group-hover:scale-105 transition-transform">
              <Layers className="w-4 h-4" />
            </div>
            <h3 className="font-bold text-sm text-white mb-1">전체 주문 내역</h3>
            <p className="text-xs text-slate-400">
              학생들의 수강신청 주문 및 취소 상태를 확인합니다.
            </p>
          </Link>

          <Link
            href="/"
            className="p-5 rounded-xl bg-[#0c1424] border border-[#1e293b] hover:border-cyan-500/40 hover:bg-[#131d31] transition-all group shadow-lg"
          >
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400 mb-3 group-hover:scale-105 transition-transform">
              <BookOpen className="w-4 h-4" />
            </div>
            <h3 className="font-bold text-sm text-white mb-1">교과목 카탈로그</h3>
            <p className="text-xs text-slate-400">
              등록된 교양 교과목 목록 및 시간표를 조회합니다.
            </p>
          </Link>

          <div className="p-5 rounded-xl bg-[#0c1424] border border-[#1e293b] shadow-lg opacity-80">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400 mb-3">
              <Users className="w-4 h-4" />
            </div>
            <h3 className="font-bold text-sm text-white mb-1">관리자 설정</h3>
            <p className="text-xs text-slate-400">
              서버 환경변수 및 보안 정책이 정상 적용 중입니다.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
