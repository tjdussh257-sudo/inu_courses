"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import SidebarMenu from "@/components/SidebarMenu";
import LoginModal from "@/components/LoginModal";
import UserProfilePopover from "@/components/UserProfilePopover";
import CourseDetailModal from "@/components/CourseDetailModal";
import AdminPasswordModal from "@/components/AdminPasswordModal";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/contexts/CartContext";
import { createClient } from "@/lib/supabase/client";
import { Course } from "@/types/course";
import {
  ClipboardList,
  ShoppingCart,
  LogIn,
  ArrowRight,
  CheckCircle2,
  XCircle,
  Calendar,
  Award,
  DollarSign,
  AlertCircle,
  RefreshCw,
  Loader2,
  BookOpen,
  Shield,
} from "lucide-react";

interface OrderItemDetail {
  id: string;
  order_id: string;
  course_id: number | null;
  이수구분?: string;
  이수영역?: string;
  교과목명: string;
  담당교수?: string;
  시간표?: string;
  학점?: number;
  수강가격?: number;
  courses?: Course | null;
}

interface OrderDetailItem {
  id: string;
  order_no: string;
  user_id: string;
  total_courses: number;
  total_credits: number;
  total_price: number;
  status: "completed" | "cancelled";
  created_at: string;
  cancelled_at?: string | null;
  items: OrderItemDetail[];
}

export default function OrdersClient() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const { totalCount: cartTotalCount } = useCart();
  const supabase = createClient();

  const [orders, setOrders] = useState<OrderDetailItem[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // 모달 상태
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const { isAdmin } = useIsAdmin();
  const [selectedCourseForDetail, setSelectedCourseForDetail] = useState<Course | null>(null);

  // 상태 필터 탭: 'all' | 'completed' | 'cancelled'
  const [statusFilter, setStatusFilter] = useState<"all" | "completed" | "cancelled">("all");

  // 한국 시간 포맷팅: YYYY.MM.DD HH:mm
  const formatDateTime = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const dd = String(d.getDate()).padStart(2, "0");
      const hh = String(d.getHours()).padStart(2, "0");
      const min = String(d.getMinutes()).padStart(2, "0");
      return `${yyyy}.${mm}.${dd} ${hh}:${min}`;
    } catch {
      return dateStr;
    }
  };

  // 주문 목록 조회
  const fetchOrders = async () => {
    if (!user) return;
    try {
      setLoadingOrders(true);
      setErrorMessage(null);

      const { data, error } = await supabase
        .from("orders")
        .select(`
          id,
          order_no,
          user_id,
          total_courses,
          total_credits,
          total_price,
          status,
          created_at,
          cancelled_at,
          order_items (
            id,
            order_id,
            course_id,
            이수구분,
            이수영역,
            교과목명,
            담당교수,
            시간표,
            학점,
            수강가격,
            courses (*)
          )
        `)
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Error fetching orders:", error);
        setErrorMessage("주문 내역을 불러오는 중 오류가 발생했습니다. 다시 시도해 주세요.");
        return;
      }

      if (data) {
        const formatted: OrderDetailItem[] = data.map((ord: any) => ({
          id: ord.id,
          order_no: ord.order_no,
          user_id: ord.user_id,
          total_courses: ord.total_courses,
          total_credits: ord.total_credits,
          total_price: ord.total_price,
          status: ord.status,
          created_at: ord.created_at,
          cancelled_at: ord.cancelled_at,
          items: ord.order_items || [],
        }));

        setOrders(formatted);
      }
    } catch (err: any) {
      console.error("fetchOrders error:", err);
      setErrorMessage(err.message || "주문 내역을 불러오지 못했습니다.");
    } finally {
      setLoadingOrders(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchOrders();
    }
  }, [user]);

  // 카운트 계산
  const totalCount = orders.length;
  const completedCount = useMemo(() => orders.filter((o) => o.status === "completed").length, [orders]);
  const cancelledCount = useMemo(() => orders.filter((o) => o.status === "cancelled").length, [orders]);

  // 필터링 적용된 주문 목록
  const filteredOrders = useMemo(() => {
    if (statusFilter === "all") return orders;
    return orders.filter((order) => order.status === statusFilter);
  }, [orders, statusFilter]);

  // 주문 항목 클릭 시 모달 열기용 Course 생성 (원본 courses 가 없어도 스냅샷 데이터로 구성)
  const handleOpenCourseDetail = (item: OrderItemDetail) => {
    if (item.courses) {
      setSelectedCourseForDetail(item.courses);
    } else {
      const fallbackCourse: Course = {
        순번: item.course_id || 0,
        교과목명: item.교과목명,
        이수구분: item.이수구분,
        이수영역: item.이수영역,
        담당교수: item.담당교수,
        "시간표(시간)": item.시간표,
        학점: item.학점,
        수강가격: item.수강가격,
      };
      setSelectedCourseForDetail(fallbackCourse);
    }
  };

  return (
    <div className="flex h-screen w-full bg-[#070b14] text-slate-100 overflow-hidden font-sans">
      {/* 1. 왼쪽 사이드 메뉴 */}
      <SidebarMenu
        onSelectCategory={() => {
          router.push("/");
        }}
      />

      {/* 2. 오른쪽 메인 컨텐츠 영역 */}
      <main className="flex-1 my-4 mr-4 p-4 sm:p-6 bg-[#0c1424] rounded-2xl border border-[#1e293b] shadow-2xl overflow-y-auto scrollbar-thin scrollbar-thumb-slate-700 flex flex-col">
        <div className="max-w-7xl mx-auto w-full flex-1 flex flex-col">
          {/* 상단 헤더: 메인/장바구니 페이지와 동일 레이아웃 */}
          <div className="flex items-center justify-between pb-4 mb-6 border-b border-[#1e293b]/80 min-h-[48px]">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-400">
                인천대학교 수강신청 교과목 안내
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-[#131d31] text-cyan-400 border border-cyan-800/40">
                2026-1 학기
              </span>
            </div>

            {/* 오른쪽 상단: 관리자, 주문내역(활성), 장바구니 & 로그인/프로필 영역 */}
            <div className="flex items-center gap-2.5">
              {/* 관리자 허용 계정일 때만 노출되는 '관리자' 버튼 */}
              {user && isAdmin && (
                <button
                  type="button"
                  onClick={() => setIsAdminModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 hover:text-amber-200 text-xs font-semibold border border-amber-500/30 hover:border-amber-400/50 transition-all shadow-sm active:scale-95"
                  title="관리자 모드"
                >
                  <Shield className="w-3.5 h-3.5 text-amber-400" />
                  <span>관리자</span>
                </button>
              )}

              <Link
                href="/orders"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-500/10 text-cyan-400 text-xs font-semibold border border-cyan-500/40 transition-all shadow-sm group"
                title="수강신청 주문내역"
              >
                <ClipboardList className="w-3.5 h-3.5 text-cyan-400" />
                <span>주문내역</span>
              </Link>

              <Link
                href="/cart"
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#131d31] hover:bg-[#1e293b] text-slate-200 hover:text-white text-xs font-semibold border border-slate-700/80 hover:border-cyan-500/50 transition-all shadow-sm active:scale-95 group"
                title="수강신청 장바구니"
              >
                <div className="relative">
                  <ShoppingCart className="w-3.5 h-3.5 text-cyan-400 group-hover:scale-110 transition-transform" />
                  {cartTotalCount > 0 && (
                    <span className="absolute -top-2 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-cyan-500 text-slate-950 text-[10px] font-bold flex items-center justify-center ring-2 ring-[#0c1424]">
                      {cartTotalCount}
                    </span>
                  )}
                </div>
                <span>장바구니</span>
                {cartTotalCount > 0 && (
                  <span className="text-[11px] font-bold text-cyan-400 ml-0.5">
                    ({cartTotalCount})
                  </span>
                )}
              </Link>

              <div>
                {authLoading ? (
                  <div className="w-20 h-7 rounded-full bg-slate-800/60 animate-pulse" />
                ) : user ? (
                  <UserProfilePopover />
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsLoginModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#131d31] hover:bg-cyan-500 text-slate-200 hover:text-slate-950 text-xs font-semibold border border-slate-700/80 hover:border-cyan-400 transition-all shadow-sm active:scale-95"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>로그인</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* 본문 컨텐츠 */}
          <div className="space-y-6 pb-10">
            {/* 상단 타이틀 및 탭 필터 영역 */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#1e293b]">
              <div>
                <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
                  <span>주문 내역</span>
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-cyan-950/80 text-cyan-300 border border-cyan-800/60 font-semibold">
                    총 {totalCount}건
                  </span>
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  수강신청 완료 및 처리 상태를 최신순으로 확인하실 수 있습니다.
                </p>
              </div>

              {/* 상태 필터 탭 (우측 상단) */}
              <div className="inline-flex p-1 rounded-xl bg-[#131d31] border border-slate-800 text-xs font-medium self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setStatusFilter("all")}
                  className={`px-3 py-1.5 rounded-lg transition-all ${
                    statusFilter === "all"
                      ? "bg-cyan-500 text-slate-950 font-bold shadow-sm"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  전체 ({totalCount})
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter("completed")}
                  className={`px-3 py-1.5 rounded-lg transition-all ${
                    statusFilter === "completed"
                      ? "bg-cyan-500 text-slate-950 font-bold shadow-sm"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  신청완료 ({completedCount})
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter("cancelled")}
                  className={`px-3 py-1.5 rounded-lg transition-all ${
                    statusFilter === "cancelled"
                      ? "bg-cyan-500 text-slate-950 font-bold shadow-sm"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  신청취소 ({cancelledCount})
                </button>
              </div>
            </div>

            {/* 1) 로딩 상태 */}
            {loadingOrders ? (
              <div className="space-y-4">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="bg-white/95 rounded-xl p-5 border border-slate-200 shadow-sm animate-pulse space-y-4"
                  >
                    <div className="flex justify-between items-center">
                      <div className="h-4 bg-slate-200 rounded w-48" />
                      <div className="h-6 bg-slate-200 rounded w-20" />
                    </div>
                    <div className="space-y-2 py-2">
                      <div className="h-5 bg-slate-300 rounded w-3/4" />
                      <div className="h-4 bg-slate-200 rounded w-1/2" />
                    </div>
                    <div className="h-4 bg-slate-200 rounded w-1/3 pt-2" />
                  </div>
                ))}
              </div>
            ) : errorMessage ? (
              /* 2) 조회 실패 상태 & 재시도 버튼 */
              <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
                <div className="w-16 h-16 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center mb-4 text-rose-400 shadow-xl">
                  <AlertCircle className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-bold text-white mb-2">조회 실패</h3>
                <p className="text-xs text-slate-400 max-w-sm mb-6">
                  {errorMessage}
                </p>
                <button
                  type="button"
                  onClick={fetchOrders}
                  className="px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold shadow-lg transition-all active:scale-95 flex items-center gap-2"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>다시 시도하기</span>
                </button>
              </div>
            ) : totalCount === 0 ? (
              /* 3) 전체 주문 내역이 없을 때 */
              <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
                <div className="w-16 h-16 rounded-2xl bg-[#131d31] border border-slate-700 flex items-center justify-center mb-4 text-slate-400 shadow-xl">
                  <ClipboardList className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">주문 내역이 없습니다</h3>
                <p className="text-xs text-slate-400 max-w-sm mb-6">
                  수강신청을 완료한 과목이 없습니다. 관심 있는 교과목을 확인하고 신청해 보세요.
                </p>
                <Link
                  href="/"
                  className="px-6 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold shadow-lg transition-all active:scale-95 flex items-center gap-2"
                >
                  <span>교과목 보러가기</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            ) : filteredOrders.length === 0 ? (
              /* 4) 특정 탭만 비어 있을 때 */
              <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
                <div className="w-14 h-14 rounded-2xl bg-[#131d31] border border-slate-700 flex items-center justify-center mb-3 text-slate-400 shadow-md">
                  <ClipboardList className="w-7 h-7" />
                </div>
                <h3 className="text-base font-bold text-white mb-1.5">
                  {statusFilter === "completed"
                    ? "신청완료된 내역이 없습니다"
                    : "신청취소된 내역이 없습니다"}
                </h3>
                <p className="text-xs text-slate-400 max-w-sm mb-4">
                  해당 상태에 속하는 주문이 존재하지 않습니다.
                </p>
                <button
                  type="button"
                  onClick={() => setStatusFilter("all")}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-all"
                >
                  전체 주문 보기
                </button>
              </div>
            ) : (
              /* 5) 주문 카드 리스트 (흰색 카드, 최신순) */
              <div className="space-y-4">
                {filteredOrders.map((order) => {
                  const isCompleted = order.status === "completed";
                  const shortId = (order.id || "").slice(0, 8);

                  return (
                    <div
                      key={order.id}
                      className="bg-white text-zinc-900 rounded-xl p-5 sm:p-6 border border-slate-200 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between gap-5"
                    >
                      {/* 상단: 주문번호(ID 앞 8자리), 신청일시(한국 시간), 상태 배지 */}
                      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                        <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-600">
                          <span className="font-mono font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                            #{shortId}
                          </span>
                          <span className="text-slate-300">|</span>
                          <span className="flex items-center gap-1 font-medium">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            신청: {formatDateTime(order.created_at)}
                          </span>
                          {order.cancelled_at && (
                            <>
                              <span className="text-slate-300">|</span>
                              <span className="text-rose-600 font-medium">
                                취소: {formatDateTime(order.cancelled_at)}
                              </span>
                            </>
                          )}
                        </div>

                        {/* 상태 배지 */}
                        <div>
                          {isCompleted ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-900 text-white shadow-sm">
                              <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                              <span>신청완료</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-200 text-slate-700">
                              <XCircle className="w-3 h-3 text-slate-500" />
                              <span>신청취소</span>
                            </span>
                          )}
                        </div>
                      </div>

                      {/* 본문: 교과목 목록 (교과목명, 담당교수, 학점, 수강가격) */}
                      <div className="space-y-2">
                        {order.items.map((item) => {
                          const priceText =
                            item.수강가격 !== undefined && item.수강가격 !== null
                              ? `${item.수강가격.toLocaleString()}원`
                              : "무료 / 포함";

                          return (
                            <div
                              key={item.id}
                              onClick={() => handleOpenCourseDetail(item)}
                              className="group p-3 rounded-lg bg-slate-50 hover:bg-cyan-50/60 border border-slate-100 hover:border-cyan-300 cursor-pointer transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                              title="교과목 상세정보 보기"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                {item.이수구분 && (
                                  <span className="shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded bg-blue-100 text-blue-900 border border-blue-200">
                                    {item.이수구분}
                                  </span>
                                )}
                                <span className="font-bold text-sm text-slate-900 group-hover:text-cyan-700 transition-colors truncate">
                                  {item.교과목명}
                                </span>
                                <span className="text-xs text-slate-500 shrink-0">
                                  ({item.담당교수 || "담당교수 미정"})
                                </span>
                              </div>

                              <div className="flex items-center gap-3 text-xs shrink-0 self-end sm:self-auto text-slate-600">
                                <span className="flex items-center gap-1 font-medium">
                                  <Award className="w-3.5 h-3.5 text-slate-400" />
                                  {item.학점 !== undefined ? `${item.학점}학점` : "-"}
                                </span>
                                <span className="flex items-center gap-1 font-bold text-emerald-700">
                                  <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
                                  {priceText}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* 하단: 총 신청 과목수, 총 신청 학점과 총 수강가격 & 상세보기 링크 */}
                      <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                        <div className="flex flex-wrap items-center gap-4 text-slate-600">
                          <span className="flex items-center gap-1">
                            <span className="text-slate-400 font-medium">신청과목:</span>
                            <span className="font-bold text-slate-900">{order.total_courses}개</span>
                          </span>
                          <span className="flex items-center gap-1">
                            <span className="text-slate-400 font-medium">총 신청 학점:</span>
                            <span className="font-bold text-blue-700">{order.total_credits}학점</span>
                          </span>
                          <span className="flex items-center gap-1">
                            <span className="text-slate-400 font-medium">총 수강가격:</span>
                            <span className="font-extrabold text-emerald-700 text-sm">
                              {order.total_price.toLocaleString()}원
                            </span>
                          </span>
                        </div>

                        <div>
                          <Link
                            href={`/orders/${order.id}`}
                            className="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-black active:scale-95 text-white text-xs font-semibold shadow-sm transition-all inline-flex items-center gap-1"
                          >
                            <span>상세보기</span>
                            <ArrowRight className="w-3 h-3 text-slate-300" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* 교과목 상세 모달 (주문내역에서는 장바구니 담기 버튼 숨김) */}
      <CourseDetailModal
        course={selectedCourseForDetail}
        onClose={() => setSelectedCourseForDetail(null)}
        hideCartButton={true}
      />

      {/* 로그인 모달 */}
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
      />

      {/* 관리자 비밀번호 확인 모달 */}
      <AdminPasswordModal
        isOpen={isAdminModalOpen}
        onClose={() => setIsAdminModalOpen(false)}
      />
    </div>
  );
}
