"use client";

import { useState, useEffect, CSSProperties } from "react";
import { useAuthStore } from "@/store/auth";
import { useEnrollmentCodeStore } from "@/store/enrollmentCode";
import { Button } from "@/components/ui/button";
import {
  Ticket,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Lock,
  ArrowLeft,
  BookOpen,
  KeyRound,
  ChevronDown,
  Sparkles,
  ClipboardCheck,
  PhoneCall,
  Truck,
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";

// The real flow for cash-on-delivery buyers, in order.
const STEPS = [
  {
    icon: ClipboardCheck,
    title: "تقدّم طلبك",
    text: "تملأ نموذج الشراء وتختار التوصيل إلى عنوانك.",
    anim: "act-step-form",
  },
  {
    icon: PhoneCall,
    title: "يتصل بك فريق المبيعات",
    text: "يؤكدون معك الطلب ويوافقون على شراء الكورس.",
    anim: "act-step-call",
  },
  {
    icon: Truck,
    title: "يصلك المندوب",
    text: "يحضر لك ورقة عليها الكود، ويستلم منك المبلغ.",
    anim: "act-step-truck",
  },
  {
    icon: Ticket,
    title: "تكتب الكود هنا",
    text: "أدخل الكود كما هو مكتوب على الورقة، فتُفتح الكورسات في حسابك.",
    anim: "act-step-ticket",
  },
];

const STEP_DURATION_MS = 3600;

const FAQ = [
  {
    q: "هل يمكن استخدام الكود أكثر من مرة؟",
    a: "لا. لكل كود حد استخدام تحدده الإدارة، وكل حساب يستطيع استخدام الكود مرة واحدة فقط.",
  },
  {
    q: "ماذا يحدث إذا كنت مسجلاً في هذه الكورسات بالفعل؟",
    a: "سيخبرك النظام بذلك، ولن يتم احتساب استخدام جديد على الكود.",
  },
  {
    q: "متى يصبح الكود غير صالح؟",
    a: "عندما ينتهي حد الاستخدام، أو تتوقف الإدارة عن تفعيله. ستظهر لك رسالة توضح السبب.",
  },
];

// Decorative particles for the success burst. Each one flies out in its own direction.
const BURST = Array.from({ length: 16 }, (_, i) => {
  const angle = (i / 16) * Math.PI * 2;
  const distance = 90 + (i % 3) * 25;
  return {
    dx: `${Math.cos(angle) * distance}px`,
    dy: `${Math.sin(angle) * distance}px`,
    color: ["#F95353", "#FF8A5C", "#7C3AED", "#10B981", "#FBBF24"][i % 5],
    delay: `${(i % 4) * 40}ms`,
  };
});

export default function ActivateCodePage() {
  const [isHydrated, setIsHydrated] = useState(false);
  const { token, isAuthenticated } = useAuthStore();
  const { isLoading, success, useCode: redeemCode, clearStatus } = useEnrollmentCodeStore();

  const [code, setCode] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [activeStep, setActiveStep] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (useAuthStore.persist.hasHydrated()) {
      setIsHydrated(true);
      return;
    }
    const unsubFinish = useAuthStore.persist.onFinishHydration(() => {
      setIsHydrated(true);
    });
    return () => {
      unsubFinish();
    };
  }, []);

  useEffect(() => {
    clearStatus();
  }, [clearStatus]);

  // Walk through the steps automatically. Hovering the list pauses the walk.
  useEffect(() => {
    if (paused) return;
    const id = window.setInterval(() => {
      setActiveStep((s) => (s + 1) % STEPS.length);
    }, STEP_DURATION_MS);
    return () => window.clearInterval(id);
  }, [paused]);

  const showError = (message: string) => {
    setFormError(message);
    setShakeKey((k) => k + 1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanCode = code.trim();
    if (!cleanCode) {
      showError("اكتب كود التفعيل أولاً.");
      return;
    }

    try {
      await redeemCode(cleanCode, token || "");
      toast.success("تم تفعيل الكود بنجاح!", {
        description: "أُضيفت الكورسات إلى حسابك مدى الحياة.",
      });
    } catch (err) {
      showError(
        (err instanceof Error && err.message) ||
          "الكود غير صالح أو منتهٍ أو تم استخدامه من قبل."
      );
    }
  };

  const resetForAnotherCode = () => {
    clearStatus();
    setCode("");
    setFormError(null);
  };

  if (!isHydrated) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-10 h-10 text-brand-primary animate-spin" />
        <p className="text-text-secondary text-sm font-semibold">جاري التحقق من الحساب...</p>
      </div>
    );
  }

  return (
    <div className="relative min-h-[80vh] overflow-hidden bg-background text-text-primary flex items-center justify-center px-4 py-12" dir="rtl">
      <style>{`
        @keyframes act-float {
          0%, 100% { transform: translate3d(0,0,0) scale(1); }
          50% { transform: translate3d(2%,-3%,0) scale(1.06); }
        }
        @keyframes act-rise {
          from { opacity: 0; transform: translateY(18px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes act-pop {
          0% { opacity: 0; transform: scale(.4); }
          70% { transform: scale(1.08); }
          100% { opacity: 1; transform: scale(1); }
        }
        @keyframes act-draw {
          from { transform: scaleY(0); }
          to { transform: scaleY(1); }
        }
        @keyframes act-shake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-8px); }
          40% { transform: translateX(7px); }
          60% { transform: translateX(-5px); }
          80% { transform: translateX(3px); }
        }
        @keyframes act-burst {
          0% { opacity: 1; transform: translate(0,0) scale(.4); }
          100% { opacity: 0; transform: translate(var(--dx), var(--dy)) scale(1); }
        }
        @keyframes act-ring {
          0% { transform: scale(.6); opacity: .8; }
          100% { transform: scale(1.9); opacity: 0; }
        }
        @keyframes act-shine {
          0% { background-position: 0% 50%; }
          100% { background-position: 200% 50%; }
        }
        @keyframes act-progress { from { transform: scaleX(0); } to { transform: scaleX(1); } }
        @keyframes act-call-ring {
          0% { box-shadow: 0 0 0 0 rgba(249,83,83,.55); }
          100% { box-shadow: 0 0 0 16px rgba(249,83,83,0); }
        }
        @keyframes act-call-shake {
          0%, 100% { transform: rotate(0deg); }
          15% { transform: rotate(-14deg); }
          30% { transform: rotate(12deg); }
          45% { transform: rotate(-10deg); }
          60% { transform: rotate(8deg); }
          75% { transform: rotate(0deg); }
        }
        @keyframes act-truck-drive {
          0% { transform: translateX(-26px); opacity: 0; }
          25% { opacity: 1; }
          60% { transform: translateX(0); }
          75% { transform: translateX(0) translateY(-3px); }
          100% { transform: translateX(0) translateY(0); }
        }
        @keyframes act-ticket-drop {
          0% { transform: translateY(-22px) rotate(-18deg); opacity: 0; }
          55% { transform: translateY(4px) rotate(4deg); opacity: 1; }
          75% { transform: translateY(-2px) rotate(-2deg); }
          100% { transform: translateY(0) rotate(0deg); }
        }
        @keyframes act-form-type {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(.9); }
        }
        .act-blob { animation: act-float 14s ease-in-out infinite; filter: blur(70px); }
        .act-rise { animation: act-rise .7s cubic-bezier(.2,.7,.2,1) both; }
        .act-pop { animation: act-pop .6s cubic-bezier(.2,.8,.2,1) both; }
        .act-draw { transform-origin: top; animation: act-draw .6s ease-out both; }
        .act-shake { animation: act-shake .5s ease-in-out; }
        .act-burst { animation: act-burst .9s ease-out both; }
        .act-ring { animation: act-ring 1.4s ease-out infinite; }
        .act-shine { background-size: 200% 100%; animation: act-shine 6s linear infinite; }
        .act-progress-bar { transform-origin: right; animation: act-progress ${STEP_DURATION_MS}ms linear both; }
        .act-step-call .act-icon-box { animation: act-call-ring 1.2s ease-out infinite; }
        .act-step-call .act-icon-glyph { animation: act-call-shake 1.2s ease-in-out infinite; }
        .act-step-truck .act-icon-glyph { animation: act-truck-drive 2s ease-out infinite; }
        .act-step-ticket .act-icon-glyph { animation: act-ticket-drop 1.6s cubic-bezier(.2,.8,.2,1) infinite; }
        .act-step-form .act-icon-glyph { animation: act-form-type 1.4s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .act-blob, .act-rise, .act-pop, .act-draw, .act-shake, .act-burst, .act-ring, .act-shine,
          .act-progress-bar, .act-step-call .act-icon-box, .act-step-call .act-icon-glyph,
          .act-step-truck .act-icon-glyph, .act-step-ticket .act-icon-glyph, .act-step-form .act-icon-glyph { animation: none; }
        }
      `}</style>

      {/* Ambient background */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <span className="act-blob absolute rounded-full bg-[#F95353]/60" style={{ top: "-8%", insetInlineStart: "-8%", width: "40%", height: "40%" }} />
        <span className="act-blob absolute rounded-full bg-[#FFB48A]/60" style={{ bottom: "-10%", insetInlineEnd: "-6%", width: "44%", height: "44%", animationDelay: "-5s" } as CSSProperties} />
        <span className="act-blob absolute rounded-full bg-[#7C3AED]/40" style={{ top: "40%", insetInlineStart: "40%", width: "22%", height: "22%", animationDelay: "-9s" } as CSSProperties} />
      </div>

      <div className="relative z-10 w-full max-w-5xl grid gap-8 lg:grid-cols-[1fr_1.05fr] items-start">
        {/* How it works */}
        <section className="act-rise space-y-6">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-brand-primary/10 px-3 py-1 text-xs font-black text-brand-primary">
              <Sparkles className="w-3.5 h-3.5" />
              كود الاشتراك
            </p>
            <h1 className="mt-4 text-3xl md:text-4xl font-black leading-tight">
              كيف يعمل{" "}
              <span className="act-shine bg-gradient-to-l from-[#F95353] via-[#FF8A5C] to-[#7C3AED] bg-clip-text text-transparent">
                كود التفعيل؟
              </span>
            </h1>
            <p className="mt-3 text-sm md:text-base text-text-secondary leading-relaxed">
              إذا اخترت الدفع عند الاستلام، يصلك الكود من المندوب بعد تأكيد الطلب. اتبع الخطوات الأربع التالية.
            </p>
          </div>

          {/* Animated steps. The active step plays its animation and the bar shows time left. */}
          <div className="space-y-3" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
            <div className="h-1 w-full overflow-hidden rounded-full bg-border/60">
              <div key={`bar-${activeStep}-${paused}`} className={`act-progress-bar h-full w-full bg-gradient-to-l from-[#F95353] to-[#7C3AED] ${paused ? "[animation-play-state:paused]" : ""}`} />
            </div>

            <ol className="relative space-y-3">
              {STEPS.map((step, i) => {
                const isActive = i === activeStep;
                return (
                  <li
                    key={step.title}
                    onClick={() => setActiveStep(i)}
                    className={`act-rise relative flex cursor-pointer gap-4 rounded-2xl border p-4 backdrop-blur transition-all duration-500 ${
                      isActive
                        ? `${step.anim} border-brand-primary/50 bg-brand-primary/5 shadow-lg shadow-brand-primary/10`
                        : "border-border/40 bg-surface/70 opacity-75"
                    }`}
                    style={{ animationDelay: `${0.15 + i * 0.12}s` }}
                  >
                    {i < STEPS.length - 1 && (
                      <span
                        aria-hidden="true"
                        className="act-draw absolute start-[2.1rem] top-[4.25rem] h-[calc(100%-1rem)] w-0.5 bg-gradient-to-b from-brand-primary/60 to-transparent"
                        style={{ animationDelay: `${0.5 + i * 0.2}s` }}
                      />
                    )}
                    <span className="act-icon-box relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#F95353] to-[#FF8A5C] text-white shadow-md shadow-[#F95353]/30">
                      <span className="act-icon-glyph inline-flex">
                        <step.icon className="h-5 w-5" />
                      </span>
                    </span>
                    <span className="min-w-0">
                      <span className="flex items-center gap-2 text-xs font-black text-brand-primary">
                        الخطوة {i + 1}
                      </span>
                      <span className="block text-sm font-black text-text-primary">{step.title}</span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-text-secondary">{step.text}</span>
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* FAQ */}
          <div className="space-y-2">
            <h2 className="text-sm font-black text-text-primary">أسئلة شائعة</h2>
            {FAQ.map((item, i) => {
              const open = openFaq === i;
              return (
                <div key={item.q} className="rounded-2xl border border-border/40 bg-surface/70 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? null : i)}
                    aria-expanded={open}
                    className="w-full flex items-center justify-between gap-3 px-4 py-3 text-right text-sm font-bold text-text-primary"
                  >
                    <span>{item.q}</span>
                    <ChevronDown className={`w-4 h-4 shrink-0 text-brand-primary transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
                  </button>
                  <div
                    className={`grid transition-all duration-300 ease-out ${open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
                  >
                    <p className="overflow-hidden px-4 text-xs leading-relaxed text-text-secondary">
                      <span className="block pb-3">{item.a}</span>
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Action card */}
        <section className="act-rise" style={{ animationDelay: ".1s" }}>
          <div className="relative overflow-hidden rounded-[2.5rem] border border-border/40 bg-surface/80 p-8 md:p-10 shadow-2xl backdrop-blur-xl">
            {!isAuthenticated ? (
              <div className="text-center py-6 space-y-6">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-primary/10 text-brand-primary act-pop">
                  <Lock className="h-8 w-8" />
                </div>
                <div className="space-y-2">
                  <h2 className="text-2xl font-black text-text-primary">تسجيل الدخول مطلوب</h2>
                  <p className="mx-auto max-w-sm text-sm leading-relaxed text-text-secondary">
                    سجّل الدخول أولاً حتى تُضاف الكورسات إلى حسابك بعد تفعيل الكود.
                  </p>
                </div>
                <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
                  <Link href="/login" className="w-full sm:w-auto">
                    <Button className="w-full sm:w-44 py-6 rounded-xl bg-brand-primary text-sm font-bold text-white shadow-md hover:bg-brand-primary/95">
                      تسجيل الدخول
                    </Button>
                  </Link>
                  <Link href="/signup" className="w-full sm:w-auto">
                    <Button variant="outline" className="w-full sm:w-44 py-6 rounded-xl border-border text-sm font-bold text-text-primary">
                      إنشاء حساب جديد
                    </Button>
                  </Link>
                </div>
              </div>
            ) : success ? (
              <div className="relative text-center py-6 space-y-6">
                {/* Burst */}
                <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-12 -translate-x-1/2">
                  {BURST.map((p, i) => (
                    <span
                      key={i}
                      className="act-burst absolute block h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: p.color, animationDelay: p.delay, "--dx": p.dx, "--dy": p.dy } as CSSProperties}
                    />
                  ))}
                </div>

                <div className="relative mx-auto flex h-24 w-24 items-center justify-center">
                  <span className="act-ring absolute inset-0 rounded-full bg-emerald-500/30" />
                  <span className="act-pop relative flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-500">
                    <CheckCircle2 className="h-12 w-12" />
                  </span>
                </div>

                <div className="act-rise space-y-2" style={{ animationDelay: ".2s" }}>
                  <h2 className="text-2xl font-black text-text-primary">تم تفعيل الكود!</h2>
                  <p className="mx-auto max-w-sm text-sm leading-relaxed text-text-secondary">
                    أُضيفت الكورسات إلى حسابك ويمكنك البدء بالتعلم الآن، ومدة الوصول مدى الحياة.
                  </p>
                </div>

                <div className="act-rise flex flex-col gap-3 sm:flex-row sm:justify-center pt-2" style={{ animationDelay: ".35s" }}>
                  <Link href="/my-courses" className="w-full sm:w-auto">
                    <Button className="w-full sm:w-48 py-6 rounded-xl bg-brand-primary text-sm font-bold text-white shadow-md flex items-center justify-center gap-2">
                      <BookOpen className="h-4 w-4" />
                      <span>الذهاب إلى كورساتي</span>
                    </Button>
                  </Link>
                  <Button
                    variant="outline"
                    onClick={resetForAnotherCode}
                    className="w-full sm:w-48 py-6 rounded-xl border-border text-sm font-bold text-text-primary"
                  >
                    تفعيل كود آخر
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="flex items-center gap-3 border-b border-border/30 pb-5">
                  <div className="rounded-xl bg-brand-primary/10 p-3 text-brand-primary">
                    <Ticket className="h-6 w-6" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-black text-text-primary">أدخل كود التفعيل</h2>
                    <p className="mt-0.5 text-xs text-text-secondary">الكود المكتوب على الورقة التي أحضرها المندوب</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <label htmlFor="code" className="text-xs font-bold text-text-secondary">
                    كود التفعيل
                  </label>
                  <div className="relative">
                    <KeyRound className="pointer-events-none absolute start-4 top-1/2 h-5 w-5 -translate-y-1/2 text-text-secondary/60" />
                    <input
                      id="code"
                      type="text"
                      autoComplete="off"
                      autoCapitalize="characters"
                      value={code}
                      onChange={(e) => {
                        setCode(e.target.value);
                        if (formError) setFormError(null);
                      }}
                      aria-invalid={!!formError}
                      aria-describedby={formError ? "code-error" : "code-help"}
                      disabled={isLoading}
                      placeholder="CODE-1234"
                      className={`w-full rounded-2xl border-2 bg-background/60 ps-12 pe-4 py-4 font-mono text-lg uppercase tracking-[0.2em] text-text-primary outline-none transition-all duration-300 placeholder:normal-case placeholder:tracking-normal placeholder:text-text-secondary/50 focus:border-brand-primary focus:bg-surface focus:shadow-[0_0_0_5px_rgba(249,83,83,0.12)] disabled:opacity-60 ${
                        formError ? "border-red-400" : "border-border"
                      }`}
                    />
                  </div>
                  {formError ? (
                    <p
                      key={shakeKey}
                      id="code-error"
                      role="alert"
                      className="act-shake flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-semibold text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{formError}</span>
                    </p>
                  ) : (
                    <p id="code-help" className="text-xs text-text-secondary/80">
                      اكتب الكود كما هو مكتوب على الورقة، والحروف الكبيرة والصغيرة لا تهم.
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  disabled={isLoading}
                  className="group w-full flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-[#F95353] to-[#FF7A4D] py-6 text-base font-black text-white shadow-xl shadow-[#F95353]/30 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-2xl"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" />
                      <span>جاري التحقق من الكود...</span>
                    </>
                  ) : (
                    <>
                      <span>تفعيل الكود</span>
                      <ArrowLeft className="h-5 w-5 transition-transform duration-300 group-hover:-translate-x-1" />
                    </>
                  )}
                </Button>

                <p className="text-center text-xs text-text-secondary/80">
                  لم يصلك الكود بعد؟ تأكد من طلبك مع فريق المبيعات أو انتظر المندوب.
                </p>
              </form>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
