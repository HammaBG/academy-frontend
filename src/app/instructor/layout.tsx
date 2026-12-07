"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/auth";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { InstructorSidebar } from "@/components/instructor/InstructorSidebar"
import { Loader } from "@/components/ui/Loader";

import { NotificationBell } from "@/components/NotificationBell";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function InstructorLayout({ children }: { children: React.ReactNode }) {
  const [isHydrated, setIsHydrated] = useState(false);
  const { user, isAuthenticated, isAuthLoading } = useAuthStore();
  const router = useRouter();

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

  const role = user?.role || (user as any)?.user_metadata?.role;
  const isInstructor = role === 'instructor' || role === 'admin';

  useEffect(() => {
    if (isHydrated && !isAuthLoading && (!isAuthenticated || !isInstructor)) {
      router.push("/");
    }
  }, [isHydrated, user, isAuthenticated, isAuthLoading, isInstructor, router]);

  if (!isHydrated || isAuthLoading || !isAuthenticated || !isInstructor) {
    return <Loader fullscreen size="lg" />;
  }

  return (
    <SidebarProvider defaultOpen>
      <div className="flex min-h-screen bg-background flex-1 w-full" dir="ltr">
         <InstructorSidebar />
         
         <main className="flex-1 overflow-auto flex flex-col items-stretch bg-background">
            <header className="h-16 w-full flex items-center justify-between px-6 bg-surface border-b border-border shrink-0 sticky top-0 z-10 shadow-sm">
               <SidebarTrigger className="text-[#0d7377] scale-125" />
               <div className="flex items-center gap-4">
                 <ThemeToggle />
                  <NotificationBell align="end" />
               </div>
            </header>
            
            <div className="p-6 md:p-8 w-full flex-1">
               {children}
            </div>
         </main>
      </div>
    </SidebarProvider>
  );
}
