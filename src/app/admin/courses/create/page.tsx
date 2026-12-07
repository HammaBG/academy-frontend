"use client";

import { useAuthStore } from "@/store/auth";
import { useCourseStore, Course } from "@/store/course";
import { CourseForm } from "../CourseForm";
import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function CreateCoursePage() {
  const router = useRouter();
  const { token } = useAuthStore();
  const { createCourse, isLoading } = useCourseStore();

  const handleSubmit = async (data: Partial<Course>) => {
    if (!token) return;
    
    try {
      await createCourse(data, token);
      toast.success("Course created successfully!");
      router.push("/admin/courses");
    } catch (err: any) {
      console.error("Create course error:", err);
      toast.error(err.message || "Failed to create course. Please check all required fields.");
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-2rem)] bg-surface rounded-2xl border border-border overflow-hidden shadow-sm">
      <div className="p-6 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => router.push("/admin/courses")}
            className="text-text-secondary/70 hover:text-[#8b3d6f] hover:bg-purple-50 dark:bg-purple-950/40"
          >
            <ChevronLeft className="w-6 h-6" />
          </Button>
          <div>
            <h1 className="text-2xl font-extrabold text-text-primary">Create New Course</h1>
            <p className="text-sm text-text-secondary font-medium">Design your curriculum and launch a new learning experience.</p>
          </div>
        </div>
      </div>
      
      <div className="flex-1 overflow-hidden">
        <CourseForm 
          onSubmit={handleSubmit} 
          onCancel={() => router.push("/admin/courses")}
          isLoading={isLoading}
        />
      </div>
    </div>
  );
}
