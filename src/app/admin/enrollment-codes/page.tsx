"use client";

import { useEffect, useState } from "react";
import { useAuthStore } from "@/store/auth";
import { useEnrollmentCodeStore, IEnrollmentCode } from "@/store/enrollmentCode";
import { useCourseStore } from "@/store/course";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { 
  Ticket, 
  Plus, 
  Trash2, 
  BookOpen, 
  Clock, 
  UserCheck, 
  AlertCircle,
  Loader2,
  CheckCircle,
  HelpCircle,
  ChevronLeft,
  ChevronRight
} from "lucide-react";

export default function AdminEnrollmentCodesPage() {
  const { token } = useAuthStore();
  const { 
    enrollmentCodes, 
    isLoading, 
    error: storeError,
    success,
    fetchEnrollmentCodes, 
    createEnrollmentCode, 
    deleteEnrollmentCode,
    clearStatus
  } = useEnrollmentCodeStore();

  const { courses, getPublicCourses } = useCourseStore();

  // Dialog/Sheet state
  const [isCreateSheetOpen, setIsCreateSheetOpen] = useState(false);
  const [codeName, setCodeName] = useState("");
  const [selectedCourses, setSelectedCourses] = useState<string[]>([]);
  const [usageLimit, setUsageLimit] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Pagination: 10 codes per page
  const PAGE_SIZE = 10;
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(enrollmentCodes.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const pageEnd = Math.min(pageStart + PAGE_SIZE, enrollmentCodes.length);
  const paginatedCodes = enrollmentCodes.slice(pageStart, pageStart + PAGE_SIZE);

  useEffect(() => {
    if (token) {
      fetchEnrollmentCodes(token);
    }
    getPublicCourses();
  }, [token, fetchEnrollmentCodes, getPublicCourses]);

  const handleOpenCreateSheet = () => {
    setCodeName("");
    setSelectedCourses([]);
    setUsageLimit(1);
    setErrorMsg(null);
    clearStatus();
    setIsCreateSheetOpen(true);
  };

  const handleCheckboxChange = (courseId: string) => {
    setSelectedCourses(prev => 
      prev.includes(courseId)
        ? prev.filter(id => id !== courseId)
        : [...prev, courseId]
    );
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    setErrorMsg(null);
    if (!codeName.trim()) {
      setErrorMsg("يرجى إدخال اسم الكود.");
      return;
    }
    if (selectedCourses.length === 0) {
      setErrorMsg("يرجى اختيار كورس واحد على الأقل.");
      return;
    }

    setIsSubmitting(true);
    try {
      await createEnrollmentCode({
        name: codeName.toUpperCase().trim(),
        courses: selectedCourses,
        usageLimit: Number(usageLimit)
      }, token);
      
      setIsCreateSheetOpen(false);
    } catch (err: any) {
      setErrorMsg(err.message || "فشلت عملية إنشاء الكود.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteCode = async (id: string) => {
    if (token && window.confirm("هل أنت متأكد من حذف كود الاشتراك هذا نهائياً؟")) {
      try {
        await deleteEnrollmentCode(id, token);
      } catch (err) {
        console.error("Failed to delete enrollment code", err);
      }
    }
  };

  const getCodeStatusBadgeClass = (code: IEnrollmentCode) => {
    if (!code.active) return "bg-background text-text-primary border-border";
    if (code.used) return "bg-red-100 dark:bg-red-950/50 text-red-800 dark:text-red-300 border-red-200 dark:border-red-900/60";
    return "bg-green-100 dark:bg-green-950/50 text-green-800 dark:text-green-300 border-green-200 dark:border-green-900/60";
  };

  const getCodeStatusLabel = (code: IEnrollmentCode) => {
    if (!code.active) return "غير نشط";
    if (code.used) return "مستخدم بالكامل";
    return "نشط / متاح";
  };

  return (
    <div className="space-y-6 text-right dir-rtl" dir="rtl">
      {/* Page Title */}
      <div className="flex items-center justify-between pb-5 border-b border-border">
        <div>
          <h1 className="text-2xl font-black text-text-primary">أكواد التفعيل والاشتراك</h1>
          <p className="text-sm text-text-secondary mt-1">إنشاء وإدارة أكواد التسجيل المجاني والمسبق للدفع في الكورسات</p>
        </div>
        <Button
          onClick={handleOpenCreateSheet}
          className="bg-[#8b3d6f] hover:bg-[#8b3d6f]/90 text-white font-bold rounded-xl px-5 flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>إنشاء كود جديد</span>
        </Button>
      </div>

      {/* Main Codes Table */}
      <div className="bg-surface rounded-2xl border border-border shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-10 h-10 text-[#8b3d6f] animate-spin" />
            <p className="text-sm text-text-secondary">جاري تحميل البيانات...</p>
          </div>
        ) : enrollmentCodes.length === 0 ? (
          <div className="py-20 text-center space-y-3">
            <Ticket className="w-12 h-12 text-text-secondary/70 mx-auto" />
            <h3 className="font-bold text-text-primary">لا توجد أكواد تفعيل</h3>
            <p className="text-xs text-text-secondary/70">انقر فوق زر "إنشاء كود جديد" لبدء إنشاء الأكواد.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-background/50">
                <TableRow>
                  <TableHead className="text-right font-bold text-text-primary text-xs">الكود</TableHead>
                  <TableHead className="text-right font-bold text-text-primary text-xs">الكورسات المرتبطة</TableHead>
                  <TableHead className="text-right font-bold text-text-primary text-xs">حد الاستخدام</TableHead>
                  <TableHead className="text-right font-bold text-text-primary text-xs">تاريخ الإنشاء</TableHead>
                  <TableHead className="text-right font-bold text-text-primary text-xs">مستخدم من قبل</TableHead>
                  <TableHead className="text-right font-bold text-text-primary text-xs">الحالة</TableHead>
                  <TableHead className="text-center font-bold text-text-primary text-xs w-20">حذف</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedCodes.map((code) => (
                  <TableRow key={code.id} className="hover:bg-background/30">
                    <TableCell className="font-mono font-black text-text-primary text-sm tracking-wider whitespace-nowrap">
                      {code.name}
                    </TableCell>
                    <TableCell className="text-xs">
                      <div className="space-y-1 py-1 max-w-[260px]">
                        {(code.courses || []).map((c: any, index: number) => (
                          <div key={index} className="flex items-center gap-1.5 text-text-primary">
                            <BookOpen className="w-3.5 h-3.5 text-[#8b3d6f] shrink-0" />
                            <span className="truncate font-semibold">{c.name || "كورس غير معروف"}</span>
                          </div>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell className="text-xs font-bold text-text-primary">
                      {code.usedBy?.length || 0} / {code.usageLimit}
                    </TableCell>
                    <TableCell className="text-xs text-text-secondary font-medium whitespace-nowrap">
                      {new Date(code.createdAt).toLocaleDateString("ar-TN", {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric'
                      })}
                    </TableCell>
                    <TableCell className="text-xs">
                      {code.usedBy && code.usedBy.length > 0 ? (
                        <div className="flex flex-col gap-1 max-h-[80px] overflow-y-auto">
                          {code.usedBy.map((usr: any, index: number) => (
                            <div key={index} className="flex items-center gap-1 text-text-secondary">
                              <span className="w-1.5 h-1.5 rounded-full bg-green-500 shrink-0" />
                              <span className="font-bold truncate" title={usr.email}>{usr.name}</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <span className="text-text-secondary/70">لم يستخدم بعد</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border ${getCodeStatusBadgeClass(code)}`}>
                        {getCodeStatusLabel(code)}
                      </span>
                    </TableCell>
                    <TableCell className="text-center">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteCode(code.id)}
                        className="h-8 w-8 rounded-lg text-red-500 hover:text-red-700 dark:text-red-400 hover:bg-red-50 dark:bg-red-950/40"
                        title="حذف كود التفعيل"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            {enrollmentCodes.length > PAGE_SIZE && (
              <div className="flex flex-row-reverse items-center justify-between gap-4 border-t border-border px-4 py-3">
                <span className="text-sm font-bold text-text-secondary">
                  {pageStart + 1}–{pageEnd} of {enrollmentCodes.length}
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => setPage(currentPage - 1)}
                    disabled={currentPage <= 1}
                    aria-label="Previous page"
                    className="h-9 w-9 border-border"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                  <span className="min-w-[90px] text-center text-sm font-bold text-text-primary">
                    Page {currentPage} of {totalPages}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => setPage(currentPage + 1)}
                    disabled={currentPage >= totalPages}
                    aria-label="Next page"
                    className="h-9 w-9 border-border"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Slide-over Sheet for Creating Codes */}
      <Sheet open={isCreateSheetOpen} onOpenChange={setIsCreateSheetOpen}>
        <SheetContent side="right" className="w-full sm:max-w-md text-right dir-rtl p-6 overflow-y-auto">
          <SheetHeader className="pb-5 border-b border-border mb-5">
            <SheetTitle className="text-lg font-black text-text-primary">إنشاء كود تفعيل جديد</SheetTitle>
            <SheetDescription className="text-xs text-text-secondary">
              أنشئ كود اشتراك مخصص لربطه بكورس أو عدة كورسات مع تحديد حد أقصى لعدد مرات الاستخدام.
            </SheetDescription>
          </SheetHeader>

          {/* Form Banner Error */}
          {errorMsg && (
            <div className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 p-3.5 rounded-xl flex items-start gap-2.5 text-xs text-red-700 dark:text-red-400 mb-5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleCreateSubmit} className="space-y-5">
            <div className="space-y-1.5">
              <label htmlFor="codeName" className="text-xs font-bold text-text-secondary block">
                اسم الكود التفعيلي <span className="text-red-500">*</span>
              </label>
              <Input
                id="codeName"
                value={codeName}
                onChange={(e) => setCodeName(e.target.value)}
                placeholder="مثال: BENAA2026"
                className="text-right uppercase font-mono tracking-wider focus:border-[#8b3d6f] focus:ring-1 focus:ring-[#8b3d6f]/20 rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="usageLimit" className="text-xs font-bold text-text-secondary block">
                الحد الأقصى لعدد مرات الاستخدام <span className="text-red-500">*</span>
              </label>
              <Input
                id="usageLimit"
                type="number"
                min={1}
                value={usageLimit}
                onChange={(e) => setUsageLimit(Number(e.target.value))}
                className="text-right focus:border-[#8b3d6f] focus:ring-1 focus:ring-[#8b3d6f]/20 rounded-xl"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-text-secondary block">
                اختر الكورسات المرتبطة بالكود <span className="text-red-500">*</span>
              </label>
              
              <div className="border border-border rounded-xl overflow-hidden max-h-[220px] overflow-y-auto bg-background/50 p-2 space-y-1.5">
                {courses.length === 0 ? (
                  <p className="text-xs text-text-secondary/70 p-3 text-center">لا توجد كورسات متاحة حالياً.</p>
                ) : (
                  courses.map((course) => (
                    <label
                      key={course.id}
                      className="flex items-center gap-3 p-2 bg-surface rounded-lg border border-border hover:border-purple-200 dark:border-purple-900/60 cursor-pointer transition-all"
                    >
                      <input
                        type="checkbox"
                        checked={selectedCourses.includes(course.id)}
                        onChange={() => handleCheckboxChange(course.id)}
                        className="rounded border-border text-[#8b3d6f] focus:ring-[#8b3d6f] h-4 w-4"
                      />
                      <div className="flex-1 min-w-0 text-right">
                        <p className="text-xs font-bold text-text-primary truncate">{course.name}</p>
                        <p className="text-[10px] text-text-secondary/70">{course.price} DT</p>
                      </div>
                    </label>
                  ))
                )}
              </div>
            </div>

            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full flex items-center justify-center gap-1.5 py-3.5 bg-[#8b3d6f] hover:bg-[#8b3d6f]/90 text-white rounded-xl font-bold text-xs shadow-md mt-6"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>جاري إنشاء الكود...</span>
                </>
              ) : (
                <>
                  <CheckCircle className="w-3.5 h-3.5" />
                  <span>تأكيد وإنشاء كود التفعيل</span>
                </>
              )}
            </Button>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  );
}
