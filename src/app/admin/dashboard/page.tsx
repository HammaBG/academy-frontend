"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Users, BookOpen, CreditCard, Newspaper } from "lucide-react";
import { useAuthStore } from "@/store/auth";
import { useArticleStore } from "@/store/article";
import { useCourseStore } from "@/store/course";
import { useFormStore } from "@/store/form";
import type { IForm } from "@/store/form";
import { useEffect } from "react";
import Link from "next/link";


export default function AdminDashboardPage() {
  const { user, token, users, getAllUsers } = useAuthStore();
  const { articles, getAllArticles } = useArticleStore();
  const { courses, getAllCourses } = useCourseStore();
  const { forms, fetchForms } = useFormStore();

  useEffect(() => {
    if (token) {
      getAllArticles(token);
      getAllCourses(token);
      fetchForms(token);
    }
    getAllUsers();
  }, [token, getAllArticles, getAllCourses, fetchForms, getAllUsers]);

  const totalStudents = users.filter((student) => {
    const role = student.role || (student as { user_metadata?: { role?: string } }).user_metadata?.role;
    return role === "user";
  }).length;
  const activeCourses = courses.filter((course) => course.status).length;
  const recentUsers = [...users]
    .filter((student) => {
      const role = student.role || student.user_metadata?.role;
      return role === "user";
    })
    .sort((a, b) => {
      const firstTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const secondTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return secondTime - firstTime;
    })
    .slice(0, 3);
  const recentForms = [...forms]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 3);
  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString(undefined, { day: "numeric", month: "short" });

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <div>
         <h1 className="text-3xl font-extrabold text-text-primary">Welcome back, {user?.first_name}!</h1>
         <p className="text-text-secondary font-medium mt-2">Here is an overview of your academy&apos;s performance and key metrics today.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 pt-2">
        <Card className="shadow-sm border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-extrabold text-text-primary uppercase tracking-tighter">Total Students</CardTitle>
            <Users className="h-5 w-5 text-[#8b3d6f]" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-extrabold text-text-primary">{totalStudents}</div>
            <p className="text-xs font-bold text-text-secondary mt-2">Registered student accounts</p>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-extrabold text-text-primary uppercase tracking-tighter">Monthly Revenue</CardTitle>
            <CreditCard className="h-5 w-5 text-[#fbad26]" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-extrabold text-text-primary">0 TND</div>
            <p className="text-xs font-bold text-text-secondary mt-2">No revenue recorded</p>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-extrabold text-text-primary uppercase tracking-tighter">Active Courses</CardTitle>
            <BookOpen className="h-5 w-5 text-[#3ab795]" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-extrabold text-text-primary">{activeCourses}</div>
            <p className="text-xs font-bold text-text-secondary mt-2">Currently published courses</p>
          </CardContent>
        </Card>

        <Link href="/admin/articles" className="block transition-transform hover:scale-[1.01] active:scale-[0.99]">
          <Card className="shadow-sm border-border hover:border-[#8b3d6f] hover:shadow-md transition-all cursor-pointer group">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-extrabold text-text-primary uppercase tracking-tighter group-hover:text-[#8b3d6f] transition-colors">Total Articles</CardTitle>
              <Newspaper className="h-5 w-5 text-[#8b3d6f]" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-extrabold text-text-primary">{articles.length}</div>
              <p className="text-xs font-bold text-text-secondary mt-2 lowercase">
                Published and drafts
              </p>
            </CardContent>
          </Card>
        </Link>

      </div>

      <div className="grid gap-6 md:grid-cols-2 mt-8">
         <Card className="shadow-sm border-border">
            <CardHeader>
               <CardTitle className="font-extrabold text-text-primary uppercase tracking-tight">Recent Users</CardTitle>
            </CardHeader>
            <CardContent>
               {recentUsers.length > 0 ? recentUsers.map((student) => {
                 const firstName = student.first_name || student.user_metadata?.first_name || "";
                 const lastName = student.last_name || student.user_metadata?.last_name || "";
                 const name = `${firstName} ${lastName}`.trim() || student.email;
                 return (
                   <div key={student.id} className="flex items-center justify-between py-3 border-b border-border last:border-0">
                     <div className="flex items-center gap-3 min-w-0">
                       <Avatar className="h-10 w-10 shrink-0 border border-border shadow-sm overflow-hidden">
                         {(student.avatar_url || student.user_metadata?.avatar_url) ? (
                           <img
                             src={student.avatar_url || student.user_metadata?.avatar_url}
                             alt={firstName}
                             className="w-full h-full object-cover"
                           />
                         ) : (
                           <AvatarFallback className="bg-[#8b3d6f] text-white font-bold text-xs uppercase">
                             {firstName ? firstName[0] : ""}
                             {lastName ? lastName[0] : ""}
                           </AvatarFallback>
                         )}
                       </Avatar>
                       <div className="min-w-0">
                         <p className="truncate text-sm font-bold text-text-primary">{name}</p>
                         <p className="truncate text-xs text-text-secondary">{student.email}</p>
                       </div>
                     </div>
                   </div>
                 );
               }) : (
                 <p className="py-6 text-sm text-text-secondary">No students found.</p>
               )}
            </CardContent>
         </Card>

         <Card className="shadow-sm border-border">
            <CardHeader>
               <CardTitle className="font-extrabold text-text-primary uppercase tracking-tight">Recent Course Forms</CardTitle>
            </CardHeader>
            <CardContent>
               {recentForms.length > 0 ? recentForms.map((form) => {
                 const delivery = (form as IForm & { deliveryMethod?: string }).deliveryMethod || form.address;
                 return (
                   <div key={form.id} className="flex items-center justify-between py-3 border-b border-border last:border-0">
                     <div className="min-w-0">
                       <p className="truncate text-sm font-bold text-text-primary">{form.fullName}</p>
                       <p className="truncate text-xs text-text-secondary">{form.courseName}</p>
                       <p className="truncate text-xs text-text-secondary/70">Delivery: {delivery}</p>
                     </div>
                     <span className="ml-3 shrink-0 text-xs font-bold text-text-secondary/70">{formatDate(form.createdAt)}</span>
                   </div>
                 );
               }) : (
                 <p className="py-6 text-sm text-text-secondary">No course forms found.</p>
               )}
            </CardContent>
         </Card>
      </div>
    </div>
  );
}
