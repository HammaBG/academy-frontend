"use client";

import { useEffect, useState } from "react";
import { useAuthStore } from "@/store/auth";
import {
  useFormStore,
  IForm,
  ContactStatus,
  ContactReason,
  DeliveryStatus,
  DeliveryFailureReason,
} from "@/store/form";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ClipboardList,
  Search,
  Trash2,
  MoreHorizontal,
  MessageSquare,
  CheckCircle,
  TrendingUp,
  Clock,
  Send,
  Loader2
} from "lucide-react";

const CONTACT_LABELS: Record<ContactStatus, string> = {
  pending: "قيد الانتظار",
  contacted: "تم الاتصال",
  confirmed: "مؤكد",
  callback: "إعادة اتصال",
  "not-available": "غير متاح",
  "not-interested": "غير مهتم",
};

const CONTACT_REASON_LABELS: Record<ContactReason, string> = {
  price: "السعر",
  "chose-other-course": "اختار كورس آخر",
  "no-longer-needed": "لم يعد بحاجته",
  other: "أخرى",
  "no-answer": "لا يرد",
  "wrong-number": "رقم خاطئ",
  unreachable: "غير قابل للوصول",
};

// Reasons offered for each negative contact outcome.
const CONTACT_REASON_OPTIONS: Partial<Record<ContactStatus, ContactReason[]>> = {
  "not-interested": ["price", "chose-other-course", "no-longer-needed", "other"],
  "not-available": ["no-answer", "wrong-number", "unreachable"],
};

const DELIVERY_LABELS: Record<DeliveryStatus, string> = {
  "not-started": "لم يبدأ التوصيل",
  preparing: "قيد التجهيز",
  shipped: "تم الشحن",
  delivered: "تم التسليم",
  "delivery-failed": "فشل التوصيل",
  returned: "مرتجع",
  cancelled: "ملغي",
};

const DELIVERY_FAILURE_LABELS: Record<DeliveryFailureReason, string> = {
  "wrong-address": "عنوان خاطئ",
  unreachable: "غير قابل للوصول",
  refused: "رفض الاستلام",
  other: "أخرى",
};

const CONTACT_ORDER: ContactStatus[] = ["pending", "contacted", "confirmed", "callback", "not-interested", "not-available"];
const DELIVERY_ORDER: DeliveryStatus[] = ["not-started", "preparing", "shipped", "delivered", "delivery-failed", "returned", "cancelled"];

const contactBadgeClass = (status: ContactStatus) => {
  switch (status) {
    case "confirmed": return "bg-green-100 dark:bg-green-950/50 text-green-800 dark:text-green-300 border-green-200 dark:border-green-900/60";
    case "pending": return "bg-yellow-100 dark:bg-yellow-950/50 text-yellow-800 dark:text-yellow-300 border-yellow-200 dark:border-yellow-900/60";
    case "contacted": return "bg-blue-100 dark:bg-blue-950/50 text-blue-800 dark:text-blue-300 border-blue-200 dark:border-blue-900/60";
    case "callback": return "bg-purple-100 dark:bg-purple-950/50 text-purple-800 dark:text-purple-300 border-purple-200 dark:border-purple-900/60";
    case "not-interested":
    case "not-available":
      return "bg-red-100 dark:bg-red-950/50 text-red-800 dark:text-red-300 border-red-200 dark:border-red-900/60";
    default: return "bg-background text-text-primary border-border";
  }
};

const deliveryBadgeClass = (status: DeliveryStatus) => {
  switch (status) {
    case "delivered": return "bg-teal-100 dark:bg-teal-950/50 text-teal-800 dark:text-teal-300 border-teal-200 dark:border-teal-900/60";
    case "shipped": return "bg-blue-100 dark:bg-blue-950/50 text-blue-800 dark:text-blue-300 border-blue-200 dark:border-blue-900/60";
    case "preparing": return "bg-yellow-100 dark:bg-yellow-950/50 text-yellow-800 dark:text-yellow-300 border-yellow-200 dark:border-yellow-900/60";
    case "delivery-failed":
    case "returned":
    case "cancelled":
      return "bg-red-100 dark:bg-red-950/50 text-red-800 dark:text-red-300 border-red-200 dark:border-red-900/60";
    default: return "bg-background text-text-secondary border-border";
  }
};

export default function AdminFormsPage() {
  const { token } = useAuthStore();
  const {
    forms,
    stats,
    isLoading,
    fetchForms,
    fetchStats,
    updateFormStatus,
    deleteForm,
    addNote,
    deleteNote
  } = useFormStore();

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedContact, setSelectedContact] = useState<string>("all");
  const [selectedDelivery, setSelectedDelivery] = useState<string>("all");

  // Sheet states for notes
  const [isNotesSheetOpen, setIsNotesSheetOpen] = useState(false);
  const [selectedForm, setSelectedForm] = useState<IForm | null>(null);
  const [newNoteText, setNewNoteText] = useState("");
  const [isNoteSubmitting, setIsNoteSubmitting] = useState(false);

  useEffect(() => {
    if (token) {
      fetchForms(token);
      fetchStats(token);
    }
  }, [token, fetchForms, fetchStats]);

  const handleUpdate = async (id: string, patch: Partial<IForm>) => {
    if (token) {
      try {
        await updateFormStatus(id, patch, token);
        fetchStats(token);
      } catch (err) {
        console.error("Failed to update form", err);
      }
    }
  };

  const handleDeleteForm = async (id: string) => {
    if (token && window.confirm("هل أنت متأكد من حذف هذا الطلب نهائياً؟")) {
      try {
        await deleteForm(id, token);
        fetchStats(token);
      } catch (err) {
        console.error("Failed to delete form", err);
      }
    }
  };

  const handleOpenNotes = (form: IForm) => {
    setSelectedForm(form);
    setIsNotesSheetOpen(true);
    setNewNoteText("");
  };

  const handleAddNoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !selectedForm || !newNoteText.trim()) return;

    setIsNoteSubmitting(true);
    try {
      await addNote(selectedForm.id, newNoteText.trim(), token);
      // Refresh selected form notes in local state
      const updatedForm = useFormStore.getState().forms.find(f => f.id === selectedForm.id);
      if (updatedForm) {
        setSelectedForm(updatedForm);
      }
      setNewNoteText("");
    } catch (err) {
      console.error("Failed to add note", err);
    } finally {
      setIsNoteSubmitting(false);
    }
  };

  const handleDeleteNoteClick = async (noteId: string) => {
    if (!token || !selectedForm) return;
    if (window.confirm("هل أنت متأكد من حذف هذه الملاحظة؟")) {
      try {
        await deleteNote(selectedForm.id, noteId, token);
        const updatedForm = useFormStore.getState().forms.find(f => f.id === selectedForm.id);
        if (updatedForm) {
          setSelectedForm(updatedForm);
        }
      } catch (err) {
        console.error("Failed to delete note", err);
      }
    }
  };

  // Filter forms
  const filteredForms = forms.filter(form => {
    const matchesSearch =
      form.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      form.phoneNumber.includes(searchTerm) ||
      form.courseName.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesContact = selectedContact === "all" || form.contactStatus === selectedContact;
    const matchesDelivery = selectedDelivery === "all" || form.deliveryStatus === selectedDelivery;

    return matchesSearch && matchesContact && matchesDelivery;
  });

  const contactTabs: { id: string; label: string }[] = [
    { id: "all", label: "الكل" },
    ...CONTACT_ORDER.map((s) => ({ id: s, label: CONTACT_LABELS[s] })),
  ];

  return (
    <div className="space-y-6 text-right dir-rtl" dir="rtl">
      {/* Page Title */}
      <div className="flex items-center justify-between pb-5 border-b border-border">
        <div>
          <h1 className="text-2xl font-black text-text-primary">طلبات الدفع عند الاستلام</h1>
          <p className="text-sm text-text-secondary mt-1">إدارة ومتابعة طلبات التسجيل والدفع عند الاستلام للكورسات</p>
        </div>
        <div className="p-3 bg-[#8b3d6f]/10 text-[#8b3d6f] rounded-2xl">
          <ClipboardList className="w-6 h-6" />
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface p-5 rounded-2xl border border-border shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-xs text-text-secondary/70 font-bold">إجمالي الطلبات</p>
            <h3 className="text-xl font-black text-text-primary">{stats?.total || 0}</h3>
          </div>
          <div className="p-3 bg-background text-text-secondary rounded-xl">
            <ClipboardList className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-surface p-5 rounded-2xl border border-border shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-xs text-text-secondary/70 font-bold">قيد الانتظار</p>
            <h3 className="text-xl font-black text-yellow-600 dark:text-yellow-400">{stats?.contact?.pending || 0}</h3>
          </div>
          <div className="p-3 bg-yellow-50 dark:bg-yellow-950/40 text-yellow-600 dark:text-yellow-400 rounded-xl">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-surface p-5 rounded-2xl border border-border shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-xs text-text-secondary/70 font-bold">تم التسليم</p>
            <h3 className="text-xl font-black text-green-600 dark:text-green-400">{stats?.delivery?.delivered || 0}</h3>
          </div>
          <div className="p-3 bg-green-50 dark:bg-green-950/40 text-green-600 dark:text-green-400 rounded-xl">
            <CheckCircle className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-surface p-5 rounded-2xl border border-border shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-xs text-text-secondary/70 font-bold">طلبات اليوم</p>
            <h3 className="text-xl font-black text-[#8b3d6f]">{stats?.today || 0}</h3>
          </div>
          <div className="p-3 bg-purple-50 dark:bg-purple-950/40 text-[#8b3d6f] rounded-xl">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="bg-surface p-4 rounded-2xl border border-border shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative w-full md:w-80">
            <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary/70" />
            <Input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="بحث بالاسم، الهاتف أو الكورس..."
              className="pr-10 text-right bg-background border-border focus:bg-surface focus:border-[#8b3d6f]"
            />
          </div>

          <select
            value={selectedDelivery}
            onChange={(e) => setSelectedDelivery(e.target.value)}
            className="w-full md:w-56 h-9 rounded-xl border border-border bg-surface px-3 text-xs font-bold text-text-primary focus:border-[#8b3d6f] outline-none"
          >
            <option value="all">حالة التوصيل: الكل</option>
            {DELIVERY_ORDER.map((s) => (
              <option key={s} value={s}>{DELIVERY_LABELS[s]}</option>
            ))}
          </select>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {contactTabs.map(tab => (
            <Button
              key={tab.id}
              variant={selectedContact === tab.id ? "default" : "outline"}
              onClick={() => setSelectedContact(tab.id)}
              className={`text-xs font-bold rounded-xl shrink-0 ${
                selectedContact === tab.id
                  ? "bg-[#8b3d6f] hover:bg-[#8b3d6f]/90 text-white"
                  : "border-border text-text-secondary hover:bg-background"
              }`}
            >
              {tab.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-surface rounded-2xl border border-border shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-10 h-10 text-[#8b3d6f] animate-spin" />
            <p className="text-sm text-text-secondary">جاري تحميل البيانات...</p>
          </div>
        ) : filteredForms.length === 0 ? (
          <div className="py-20 text-center space-y-3">
            <ClipboardList className="w-12 h-12 text-text-secondary/70 mx-auto" />
            <h3 className="font-bold text-text-primary">لا توجد طلبات مطابقة</h3>
            <p className="text-xs text-text-secondary/70">لم يتم العثور على أي طلبات دفع عند الاستلام تناسب البحث الحالي.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-background/50">
                <TableRow>
                  <TableHead className="text-right font-bold text-text-primary text-xs">التاريخ</TableHead>
                  <TableHead className="text-right font-bold text-text-primary text-xs">الاسم</TableHead>
                  <TableHead className="text-right font-bold text-text-primary text-xs">الهاتف</TableHead>
                  <TableHead className="text-right font-bold text-text-primary text-xs">العنوان</TableHead>
                  <TableHead className="text-right font-bold text-text-primary text-xs">الكورس المطلوب</TableHead>
                  <TableHead className="text-right font-bold text-text-primary text-xs">السعر</TableHead>
                  <TableHead className="text-right font-bold text-text-primary text-xs">حالة الاتصال</TableHead>
                  <TableHead className="text-right font-bold text-text-primary text-xs">حالة التوصيل</TableHead>
                  <TableHead className="text-center font-bold text-text-primary text-xs w-28">إجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredForms.map((form) => (
                  <TableRow key={form.id} className="hover:bg-background/30">
                    <TableCell className="text-xs text-text-secondary font-medium whitespace-nowrap">
                      {new Date(form.createdAt).toLocaleDateString("ar-TN", {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric'
                      })}
                    </TableCell>
                    <TableCell className="font-bold text-text-primary text-sm whitespace-nowrap">{form.fullName}</TableCell>
                    <TableCell className="text-text-primary text-xs font-mono whitespace-nowrap">{form.phoneNumber}</TableCell>
                    <TableCell className="text-text-secondary text-xs truncate max-w-[150px]" title={form.address}>{form.address}</TableCell>
                    <TableCell className="font-bold text-text-primary text-xs truncate max-w-[150px]" title={form.courseName}>{form.courseName}</TableCell>
                    <TableCell className="text-xs font-mono font-bold text-brand-primary whitespace-nowrap">{form.coursePrice} DT</TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1 items-start">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border ${contactBadgeClass(form.contactStatus)}`}>
                          {CONTACT_LABELS[form.contactStatus] ?? form.contactStatus}
                        </span>
                        {form.contactReason && (
                          <span className="text-[10px] text-text-secondary">
                            {CONTACT_REASON_LABELS[form.contactReason]}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1 items-start">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border ${deliveryBadgeClass(form.deliveryStatus)}`}>
                          {DELIVERY_LABELS[form.deliveryStatus] ?? form.deliveryStatus}
                        </span>
                        {form.deliveryFailureReason && (
                          <span className="text-[10px] text-text-secondary">
                            {DELIVERY_FAILURE_LABELS[form.deliveryFailureReason]}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-center gap-1.5">
                        {/* Notes button */}
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleOpenNotes(form)}
                          className="h-8 w-8 rounded-lg text-text-secondary hover:text-[#8b3d6f] hover:bg-[#8b3d6f]/5 relative"
                          title="ملاحظات العميل"
                        >
                          <MessageSquare className="w-4 h-4" />
                          {form.notes && form.notes.length > 0 && (
                            <span className="absolute -top-1 -left-1 bg-[#8b3d6f] text-white text-[9px] w-4.5 h-4.5 rounded-full flex items-center justify-center font-bold border border-white">
                              {form.notes.length}
                            </span>
                          )}
                        </Button>

                        {/* Actions dropmenu */}
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            render={
                              <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg text-text-secondary hover:bg-background">
                                <MoreHorizontal className="w-4 h-4" />
                              </Button>
                            }
                          />
                          <DropdownMenuContent align="end" className="text-right max-h-96 overflow-y-auto">
                            <div className="px-2 py-1 text-[10px] font-bold text-text-secondary/70">حالة الاتصال</div>
                            {CONTACT_ORDER.flatMap((s) => {
                              const reasons = CONTACT_REASON_OPTIONS[s];
                              if (!reasons) {
                                return [
                                  <DropdownMenuItem
                                    key={s}
                                    onClick={() => handleUpdate(form.id, { contactStatus: s, contactReason: null })}
                                    className={`text-xs font-bold cursor-pointer justify-end ${
                                      form.contactStatus === s ? "text-[#8b3d6f] bg-purple-50/50" : "text-text-primary"
                                    }`}
                                  >
                                    {CONTACT_LABELS[s]}
                                  </DropdownMenuItem>
                                ];
                              }
                              return reasons.map((r) => (
                                <DropdownMenuItem
                                  key={`${s}-${r}`}
                                  onClick={() => handleUpdate(form.id, { contactStatus: s, contactReason: r })}
                                  className={`text-xs font-bold cursor-pointer justify-end ${
                                    form.contactStatus === s && form.contactReason === r ? "text-[#8b3d6f] bg-purple-50/50" : "text-text-primary"
                                  }`}
                                >
                                  {`${CONTACT_LABELS[s]}: ${CONTACT_REASON_LABELS[r]}`}
                                </DropdownMenuItem>
                              ));
                            })}

                            <div className="h-px bg-background my-1" />
                            <div className="px-2 py-1 text-[10px] font-bold text-text-secondary/70">حالة التوصيل</div>
                            {DELIVERY_ORDER.flatMap((s) => {
                              if (s !== "delivery-failed") {
                                return [
                                  <DropdownMenuItem
                                    key={s}
                                    onClick={() => handleUpdate(form.id, { deliveryStatus: s, deliveryFailureReason: null })}
                                    className={`text-xs font-bold cursor-pointer justify-end ${
                                      form.deliveryStatus === s ? "text-[#8b3d6f] bg-purple-50/50" : "text-text-primary"
                                    }`}
                                  >
                                    {DELIVERY_LABELS[s]}
                                  </DropdownMenuItem>
                                ];
                              }
                              return (Object.keys(DELIVERY_FAILURE_LABELS) as DeliveryFailureReason[]).map((r) => (
                                <DropdownMenuItem
                                  key={`${s}-${r}`}
                                  onClick={() => handleUpdate(form.id, { deliveryStatus: s, deliveryFailureReason: r })}
                                  className={`text-xs font-bold cursor-pointer justify-end ${
                                    form.deliveryStatus === s && form.deliveryFailureReason === r ? "text-[#8b3d6f] bg-purple-50/50" : "text-text-primary"
                                  }`}
                                >
                                  {`${DELIVERY_LABELS[s]}: ${DELIVERY_FAILURE_LABELS[r]}`}
                                </DropdownMenuItem>
                              ));
                            })}

                            <div className="h-px bg-background my-1" />
                            <DropdownMenuItem
                              onClick={() => handleDeleteForm(form.id)}
                              className="text-xs font-bold text-red-600 dark:text-red-400 cursor-pointer justify-end hover:bg-red-50 dark:bg-red-950/40"
                            >
                              <span className="flex items-center gap-1">
                                <span>حذف الطلب</span>
                                <Trash2 className="w-3.5 h-3.5" />
                              </span>
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {/* Slide-over Sheet for Notes */}
      <Sheet open={isNotesSheetOpen} onOpenChange={setIsNotesSheetOpen}>
        <SheetContent side="right" className="w-full sm:max-w-md text-right dir-rtl p-6 overflow-y-auto">
          <SheetHeader className="pb-5 border-b border-border mb-5">
            <SheetTitle className="text-lg font-black text-text-primary">ملاحظات ومتابعة العميل</SheetTitle>
            <SheetDescription className="text-xs text-text-secondary">
              إضافة وتدوين تفاصيل الاتصال مع العميل <strong>{selectedForm?.fullName}</strong>
            </SheetDescription>
          </SheetHeader>

          {/* Notes History */}
          <div className="space-y-4 mb-8">
            <h4 className="text-xs font-bold text-text-secondary/70 uppercase tracking-wider">سجل الملاحظات</h4>

            {!selectedForm?.notes || selectedForm.notes.length === 0 ? (
              <div className="bg-background p-6 rounded-2xl text-center border border-border text-text-secondary/70 text-xs space-y-1">
                <MessageSquare className="w-6 h-6 mx-auto opacity-30 mb-1" />
                <p>لا توجد ملاحظات مدونة بعد.</p>
                <p className="text-[10px] text-text-secondary/70">استخدم النموذج أدناه لإضافة أول ملاحظة.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {selectedForm.notes.map((note, index) => (
                  <div key={index} className="bg-background border border-border p-3 rounded-2xl relative group">
                    <p className="text-xs text-text-primary leading-relaxed pr-1">{note.text}</p>
                    <div className="flex items-center justify-between mt-2 pt-2 border-t border-border/50 text-[10px] text-text-secondary/70">
                      <span>
                        {new Date(note.createdAt).toLocaleString("ar-TN", {
                          month: 'short',
                          day: 'numeric',
                          hour: 'numeric',
                          minute: '2-digit'
                        })}
                      </span>
                      <button
                        onClick={() => handleDeleteNoteClick(index.toString())}
                        className="text-red-500 hover:text-red-700 dark:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity font-bold"
                      >
                        حذف
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Add Note Form */}
          <form onSubmit={handleAddNoteSubmit} className="space-y-3">
            <h4 className="text-xs font-bold text-text-secondary/70 uppercase tracking-wider">تدوين ملاحظة جديدة</h4>
            <textarea
              required
              rows={3}
              value={newNoteText}
              onChange={(e) => setNewNoteText(e.target.value)}
              placeholder="اكتب تفاصيل المكالمة أو حالة الدفع هنا..."
              className="w-full p-3 bg-background border border-border rounded-2xl text-xs focus:bg-surface focus:border-[#8b3d6f] focus:ring-1 focus:ring-[#8b3d6f]/20 outline-none resize-none transition-all leading-relaxed"
            />
            <Button
              type="submit"
              disabled={isNoteSubmitting}
              className="w-full flex items-center justify-center gap-1.5 py-3 bg-[#8b3d6f] hover:bg-[#8b3d6f]/90 text-white rounded-xl font-bold text-xs shadow-md"
            >
              {isNoteSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>جاري الإرسال...</span>
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  <span>حفظ الملاحظة</span>
                </>
              )}
            </Button>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  );
}
