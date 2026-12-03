"use client";

import React, { createContext, useContext, useEffect, useState, useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { createClient } from "@/lib/supabase/client";
import { Course } from "@/types/course";
import { MAX_CREDITS } from "@/constants/courseRules";
import { parseScheduleString, checkScheduleConflict } from "@/lib/scheduleParser";

export interface CartItem {
  id: string; // cart_items uuid
  user_id: string;
  course_id: number; // courses '순번'
  created_at: string;
  course?: Course;
}

export interface ValidationResult {
  valid: boolean;
  reason?: string;
  conflictCourseName?: string;
}

interface CartContextType {
  cartItems: CartItem[];
  cartCourseIds: Set<number>;
  totalCount: number;
  totalCredits: number;
  totalPrice: number;
  isLoading: boolean;
  addToCart: (course: Course) => Promise<boolean>;
  removeFromCart: (courseId: number) => Promise<boolean>;
  clearCart: () => Promise<boolean>;
  refreshCart: () => Promise<void>;
  isCourseInCart: (courseId: number) => boolean;
  validateCourseForCart: (course: Course) => ValidationResult;
  getCourseWarningReasons: (course: Course) => string[];
  toastMessage: string | null;
  toastType: "success" | "error" | "info" | null;
  showToast: (message: string, type?: "success" | "error" | "info") => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // 토스트 상태
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<"success" | "error" | "info" | null>(null);

  const supabase = createClient();

  const showToast = (message: string, type: "success" | "error" | "info" = "success") => {
    setToastMessage(message);
    setToastType(type);
    setTimeout(() => {
      setToastMessage(null);
      setToastType(null);
    }, 2800);
  };

  // 장바구니 항목 로드 (사용자 로그인 시)
  const fetchCartItems = async (userId: string) => {
    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from("cart_items")
        .select(`
          id,
          user_id,
          course_id,
          created_at,
          courses (*)
        `)
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Error fetching cart items:", error);
        return;
      }

      if (data) {
        const items: CartItem[] = data.map((item: any) => ({
          id: item.id,
          user_id: item.user_id,
          course_id: item.course_id,
          created_at: item.created_at,
          course: item.courses as Course,
        }));
        setCartItems(items);
      }
    } catch (err) {
      console.error("fetchCartItems err:", err);
    } finally {
      setIsLoading(false);
    }
  };

  // 로그인 사용자 변경 감지
  useEffect(() => {
    if (user?.id) {
      fetchCartItems(user.id);
    } else {
      setCartItems([]);
    }
  }, [user?.id]);

  // 담긴 과목 ID Set
  const cartCourseIds = useMemo(() => {
    return new Set(cartItems.map((item) => item.course_id));
  }, [cartItems]);

  const isCourseInCart = (courseId: number) => {
    return cartCourseIds.has(courseId);
  };

  // 담긴 개수
  const totalCount = cartItems.length;

  // 총 학점
  const totalCredits = useMemo(() => {
    return cartItems.reduce((sum, item) => sum + (item.course?.학점 || 0), 0);
  }, [cartItems]);

  // 총 수강가격
  const totalPrice = useMemo(() => {
    return cartItems.reduce((sum, item) => sum + (item.course?.수강가격 || 0), 0);
  }, [cartItems]);

  /**
   * 장바구니 담기 유효성 규칙 검사 함수:
   * 1. 같은 교과목명(분반만 다른 과목) 중복 불가
   * 2. 최대 신청 학점(MAX_CREDITS = 21) 초과 불가
   * 3. 시간표 충돌 검사
   */
  const validateCourseForCart = (course: Course): ValidationResult => {
    // 1. 이미 정확히 같은 과목(순번 일치)인지
    if (cartCourseIds.has(course.순번)) {
      return { valid: false, reason: "이미 장바구니에 담긴 교과목입니다." };
    }

    // 2. 같은 교과목명(분반만 다른 과목) 검사
    const sameNameCourse = cartItems.find(
      (item) => item.course?.교과목명.trim() === course.교과목명.trim()
    );
    if (sameNameCourse) {
      return {
        valid: false,
        reason: `'${course.교과목명}' 과목이 이미 장바구니에 담겨 있습니다. (동일 교과목 중복 담기 불가)`,
        conflictCourseName: sameNameCourse.course?.교과목명,
      };
    }

    // 3. 최대 신청 학점 (MAX_CREDITS = 21) 검사
    const courseCredit = course.학점 || 0;
    if (totalCredits + courseCredit > MAX_CREDITS) {
      return {
        valid: false,
        reason: `최대 신청 학점(${MAX_CREDITS}학점)을 초과합니다. (현재 ${totalCredits}학점 + 신청 ${courseCredit}학점)`,
      };
    }

    // 4. 시간표 충돌 검사
    const newSlots = parseScheduleString(
      course["시간표(시간)"] || course["시간표(교시)"]
    );

    if (newSlots.length > 0) {
      for (const item of cartItems) {
        if (!item.course) continue;
        const existingSlots = parseScheduleString(
          item.course["시간표(시간)"] || item.course["시간표(교시)"]
        );
        const conflictDetail = checkScheduleConflict(newSlots, existingSlots);
        if (conflictDetail) {
          return {
            valid: false,
            reason: `'${item.course.교과목명}' 과목과 시간표가 겹칩니다! (${conflictDetail})`,
            conflictCourseName: item.course.교과목명,
          };
        }
      }
    }

    return { valid: true };
  };

  /**
   * 장바구니 목록 화면에서 현재 담긴 과목들 간에 충돌/경고 사유가 있는지 검사
   */
  const getCourseWarningReasons = (course: Course): string[] => {
    const warnings: string[] = [];

    // 동일 교과목명 복수 존재 확인
    const duplicates = cartItems.filter(
      (item) => item.course?.교과목명.trim() === course.교과목명.trim()
    );
    if (duplicates.length > 1) {
      warnings.push("동일 교과목명 중복 담김");
    }

    // 시간표 충돌 확인
    const currentSlots = parseScheduleString(
      course["시간표(시간)"] || course["시간표(교시)"]
    );
    if (currentSlots.length > 0) {
      for (const other of cartItems) {
        if (other.course_id === course.순번 || !other.course) continue;
        const otherSlots = parseScheduleString(
          other.course["시간표(시간)"] || other.course["시간표(교시)"]
        );
        const conflict = checkScheduleConflict(currentSlots, otherSlots);
        if (conflict) {
          warnings.push(`'${other.course.교과목명}'과 시간 겹침`);
          break;
        }
      }
    }

    return warnings;
  };

  // 장바구니 담기 (addToCart)
  const addToCart = async (course: Course): Promise<boolean> => {
    if (!user) {
      showToast("로그인이 필요한 서비스입니다.", "info");
      return false;
    }

    // 규칙 검사 실행
    const validation = validateCourseForCart(course);
    if (!validation.valid) {
      showToast(validation.reason || "장바구니 담기 규칙에 위배됩니다.", "error");
      return false;
    }

    try {
      const { data, error } = await supabase
        .from("cart_items")
        .insert({
          user_id: user.id,
          course_id: course.순번,
        })
        .select()
        .single();

      if (error) {
        console.error("Error adding to cart:", error);
        showToast("장바구니 담기에 실패했습니다.", "error");
        return false;
      }

      // 로컬 상태 즉시 갱신
      if (data) {
        const newItem: CartItem = {
          id: data.id,
          user_id: data.user_id,
          course_id: data.course_id,
          created_at: data.created_at,
          course: course,
        };
        setCartItems((prev) => [newItem, ...prev]);
        showToast(`'${course.교과목명}' 장바구니에 담았습니다.`, "success");
        return true;
      }
      return false;
    } catch (err) {
      console.error(err);
      showToast("장바구니 담기 중 오류가 발생했습니다.", "error");
      return false;
    }
  };

  // 장바구니 삭제 (removeFromCart)
  const removeFromCart = async (courseId: number): Promise<boolean> => {
    if (!user) return false;

    try {
      const { error } = await supabase
        .from("cart_items")
        .delete()
        .eq("user_id", user.id)
        .eq("course_id", courseId);

      if (error) {
        console.error("Error removing from cart:", error);
        showToast("장바구니 삭제에 실패했습니다.", "error");
        return false;
      }

      setCartItems((prev) => prev.filter((item) => item.course_id !== courseId));
      showToast("장바구니에서 삭제되었습니다.", "success");
      return true;
    } catch (err) {
      console.error(err);
      showToast("삭제 중 오류가 발생했습니다.", "error");
      return false;
    }
  };

  // 전체 비우기 (clearCart)
  const clearCart = async (): Promise<boolean> => {
    if (!user) return false;

    try {
      const { error } = await supabase
        .from("cart_items")
        .delete()
        .eq("user_id", user.id);

      if (error) {
        console.error("Error clearing cart:", error);
        showToast("장바구니 비우기에 실패했습니다.", "error");
        return false;
      }

      setCartItems([]);
      showToast("장바구니를 모두 비웠습니다.", "success");
      return true;
    } catch (err) {
      console.error(err);
      showToast("장바구니 비우기 중 오류가 발생했습니다.", "error");
      return false;
    }
  };

  // 장바구니 상태 다시 불러오기 (refreshCart)
  const refreshCart = async () => {
    if (user?.id) {
      await fetchCartItems(user.id);
    } else {
      setCartItems([]);
    }
  };

  return (
    <CartContext.Provider
      value={{
        cartItems,
        cartCourseIds,
        totalCount,
        totalCredits,
        totalPrice,
        isLoading,
        addToCart,
        removeFromCart,
        clearCart,
        refreshCart,
        isCourseInCart,
        validateCourseForCart,
        getCourseWarningReasons,
        toastMessage,
        toastType,
        showToast,
      }}
    >
      {children}

      {/* 전역 토스트 메시지 UI */}
      {toastMessage && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 animate-in fade-in slide-in-from-bottom-4 duration-200">
          <div
            className={`px-5 py-3 rounded-2xl shadow-2xl border text-xs font-semibold flex items-center gap-2 backdrop-blur-md max-w-md text-center ${
              toastType === "error"
                ? "bg-rose-950/95 text-rose-200 border-rose-800 shadow-rose-950/50"
                : toastType === "info"
                ? "bg-slate-900/95 text-cyan-300 border-cyan-800 shadow-cyan-950/50"
                : "bg-emerald-950/95 text-emerald-200 border-emerald-800 shadow-emerald-950/50"
            }`}
          >
            <span>{toastMessage}</span>
          </div>
        </div>
      )}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
