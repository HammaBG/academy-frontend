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
    case "confirmed": return "bg-green-100 text-green-800 border-green-200";
    case "pending": return "bg-yellow-100 text-yellow-800 border-yellow-200";
    case "contacted": return "bg-blue-100 text-blue-800 border-blue-200";
    case "callback": return "bg-purple-100 text-purple-800 border-purple-200";
    case "not-interested":
    case "not-available":
      return "bg-red-100 text-red-800 border-red-200";
    default: return "bg-gray-100 text-gray-800 border-gray-200";
  }
};

const deliveryBadgeClass = (status: DeliveryStatus) => {
  switch (status) {
    case "delivered": return "bg-teal-100 text-teal-800 border-teal-200";
    case "shipped": return "bg-blue-100 text-blue-800 border-blue-200";
    case "preparing": return "bg-yellow-100 text-yellow-800 border-yellow-200";
    case "delivery-failed":
    case "returned":
    case "cancelled":
      return "bg-red-100 text-red-800 border-red-200";
    default: return "bg-gray-100 text-gray-500 border-gray-200";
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
      <div className="flex items-center justify-between pb-5 border-b border-gray-200">
        <div>
          <h1 className="text-2xl font-black text-gray-900">طلبات الدفع عند الاستلام</h1>
          <p className="text-sm text-gray-500 mt-1">إدارة ومتابعة طلبات التسجيل والدفع عند الاستلام للكورسات</p>
        </div>
        <div className="p-3 bg-[#8b3d6f]/10 text-[#8b3d6f] rounded-2xl">
          <ClipboardList className="w-6 h-6" />
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-xs text-gray-400 font-bold">إجمالي الطلبات</p>
            <h3 className="text-xl font-black text-gray-900">{stats?.total || 0}</h3>
          </div>
          <div className="p-3 bg-gray-100 text-gray-500 rounded-xl">
            <ClipboardList className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-xs text-gray-400 font-bold">قيد الانتظار</p>
            <h3 className="text-xl font-black text-yellow-600">{stats?.contact?.pending || 0}</h3>
          </div>
          <div className="p-3 bg-yellow-50 text-yellow-600 rounded-xl">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-xs text-gray-400 font-bold">تم التسليم</p>
            <h3 className="text-xl font-black text-green-600">{stats?.delivery?.delivered || 0}</h3>
          </div>
          <div className="p-3 bg-green-50 text-green-600 rounded-xl">
            <CheckCircle className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-xs text-gray-400 font-bold">طلبات اليوم</p>
            <h3 className="text-xl font-black text-[#8b3d6f]">{stats?.today || 0}</h3>
          </div>
          <div className="p-3 bg-purple-50 text-[#8b3d6f] rounded-xl">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative w-full md:w-80">
            <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="بحث بالاسم، الهاتف أو الكورس..."
              className="pr-10 text-right bg-gray-50 border-gray-200 focus:bg-white focus:border-[#8b3d6f]"
            />
          </div>

          <select
            value={selectedDelivery}
            onChange={(e) => setSelectedDelivery(e.target.value)}
            className="w-full md:w-56 h-9 rounded-xl border border-gray-200 bg-white px-3 text-xs font-bold text-gray-700 focus:border-[#8b3d6f] outline-none"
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
                  : "border-gray-200 text-gray-600 hover:bg-gray-50"
              }`}
            >
              {tab.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-10 h-10 text-[#8b3d6f] animate-spin" />
            <p className="text-sm text-gray-500">جاري تحميل البيانات...</p>
          </div>
        ) : filteredForms.length === 0 ? (
          <div className="py-20 text-center space-y-3">
            <ClipboardList className="w-12 h-12 text-gray-300 mx-auto" />
            <h3 className="font-bold text-gray-700">لا توجد طلبات مطابقة</h3>
            <p className="text-xs text-gray-400">لم يتم العثور على أي طلبات دفع عند الاستلام تناسب البحث الحالي.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-gray-50/50">
                <TableRow>
                  <TableHead className="text-right font-bold text-gray-700 text-xs">التاريخ</TableHead>
                  <TableHead className="text-right font-bold text-gray-700 text-xs">الاسم</TableHead>
                  <TableHead className="text-right font-bold text-gray-700 text-xs">الهاتف</TableHead>
                  <TableHead className="text-right font-bold text-gray-700 text-xs">العنوان</TableHead>
                  <TableHead className="text-right font-bold text-gray-700 text-xs">الكورس المطلوب</TableHead>
                  <TableHead className="text-right font-bold text-gray-700 text-xs">السعر</TableHead>
                  <TableHead className="text-right font-bold text-gray-700 text-xs">حالة الاتصال</TableHead>
                  <TableHead className="text-right font-bold text-gray-700 text-xs">حالة التوصيل</TableHead>
                  <TableHead className="text-center font-bold text-gray-700 text-xs w-28">إجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredForms.map((form) => (
                  <TableRow key={form.id} className="hover:bg-gray-50/30">
                    <TableCell className="text-xs text-gray-500 font-medium whitespace-nowrap">
                      {new Date(form.createdAt).toLocaleDateString("ar-TN", {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric'
                      })}
                    </TableCell>
                    <TableCell className="font-bold text-gray-900 text-sm whitespace-nowrap">{form.fullName}</TableCell>
                    <TableCell className="text-gray-700 text-xs font-mono whitespace-nowrap">{form.phoneNumber}</TableCell>
                    <TableCell className="text-gray-600 text-xs truncate max-w-[150px]" title={form.address}>{form.address}</TableCell>
                    <TableCell className="font-bold text-gray-800 text-xs truncate max-w-[150px]" title={form.courseName}>{form.courseName}</TableCell>
                    <TableCell className="text-xs font-mono font-bold text-brand-primary whitespace-nowrap">{form.coursePrice} DT</TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1 items-start">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border ${contactBadgeClass(form.contactStatus)}`}>
                          {CONTACT_LABELS[form.contactStatus] ?? form.contactStatus}
                        </span>
                        {form.contactReason && (
                          <span className="text-[10px] text-gray-500">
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
                          <span className="text-[10px] text-gray-500">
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
                          className="h-8 w-8 rounded-lg text-gray-500 hover:text-[#8b3d6f] hover:bg-[#8b3d6f]/5 relative"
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
                              <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg text-gray-500 hover:bg-gray-100">
                                <MoreHorizontal className="w-4 h-4" />
                              </Button>
                            }
                          />
                          <DropdownMenuContent align="end" className="text-right max-h-96 overflow-y-auto">
                            <div className="px-2 py-1 text-[10px] font-bold text-gray-400">حالة الاتصال</div>
                            {CONTACT_ORDER.flatMap((s) => {
                              const reasons = CONTACT_REASON_OPTIONS[s];
                              if (!reasons) {
                                return [
                                  <DropdownMenuItem
                                    key={s}
                                    onClick={() => handleUpdate(form.id, { contactStatus: s, contactReason: null })}
                                    className={`text-xs font-bold cursor-pointer justify-end ${
                                      form.contactStatus === s ? "text-[#8b3d6f] bg-purple-50/50" : "text-gray-700"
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
                                    form.contactStatus === s && form.contactReason === r ? "text-[#8b3d6f] bg-purple-50/50" : "text-gray-700"
                                  }`}
                                >
                                  {`${CONTACT_LABELS[s]}: ${CONTACT_REASON_LABELS[r]}`}
                                </DropdownMenuItem>
                              ));
                            })}

                            <div className="h-px bg-gray-100 my-1" />
                            <div className="px-2 py-1 text-[10px] font-bold text-gray-400">حالة التوصيل</div>
                            {DELIVERY_ORDER.flatMap((s) => {
                              if (s !== "delivery-failed") {
                                return [
                                  <DropdownMenuItem
                                    key={s}
                                    onClick={() => handleUpdate(form.id, { deliveryStatus: s, deliveryFailureReason: null })}
                                    className={`text-xs font-bold cursor-pointer justify-end ${
                                      form.deliveryStatus === s ? "text-[#8b3d6f] bg-purple-50/50" : "text-gray-700"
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
                                    form.deliveryStatus === s && form.deliveryFailureReason === r ? "text-[#8b3d6f] bg-purple-50/50" : "text-gray-700"
                                  }`}
                                >
                                  {`${DELIVERY_LABELS[s]}: ${DELIVERY_FAILURE_LABELS[r]}`}
                                </DropdownMenuItem>
                              ));
                            })}

                            <div className="h-px bg-gray-100 my-1" />
                            <DropdownMenuItem
                              onClick={() => handleDeleteForm(form.id)}
                              className="text-xs font-bold text-red-600 cursor-pointer justify-end hover:bg-red-50"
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
          <SheetHeader className="pb-5 border-b border-gray-150 mb-5">
            <SheetTitle className="text-lg font-black text-gray-900">ملاحظات ومتابعة العميل</SheetTitle>
            <SheetDescription className="text-xs text-gray-500">
              إضافة وتدوين تفاصيل الاتصال مع العميل <strong>{selectedForm?.fullName}</strong>
            </SheetDescription>
          </SheetHeader>

          {/* Notes History */}
          <div className="space-y-4 mb-8">
            <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">سجل الملاحظات</h4>

            {!selectedForm?.notes || selectedForm.notes.length === 0 ? (
              <div className="bg-gray-50 p-6 rounded-2xl text-center border border-gray-100 text-gray-400 text-xs space-y-1">
                <MessageSquare className="w-6 h-6 mx-auto opacity-30 mb-1" />
                <p>لا توجد ملاحظات مدونة بعد.</p>
                <p className="text-[10px] text-gray-300">استخدم النموذج أدناه لإضافة أول ملاحظة.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {selectedForm.notes.map((note, index) => (
                  <div key={index} className="bg-gray-50 border border-gray-100 p-3 rounded-2xl relative group">
                    <p className="text-xs text-gray-800 leading-relaxed pr-1">{note.text}</p>
                    <div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-100/50 text-[10px] text-gray-400">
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
                        className="text-red-500 hover:text-red-700 opacity-0 group-hover:opacity-100 transition-opacity font-bold"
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
            <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">تدوين ملاحظة جديدة</h4>
            <textarea
              required
              rows={3}
              value={newNoteText}
              onChange={(e) => setNewNoteText(e.target.value)}
              placeholder="اكتب تفاصيل المكالمة أو حالة الدفع هنا..."
              className="w-full p-3 bg-gray-50 border border-gray-200 rounded-2xl text-xs focus:bg-white focus:border-[#8b3d6f] focus:ring-1 focus:ring-[#8b3d6f]/20 outline-none resize-none transition-all leading-relaxed"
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
