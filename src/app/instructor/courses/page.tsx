"use client";

import { useEffect, useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  MoreHorizontal,
  Search,
  Edit,
  Loader2,
  BookOpen,
  ExternalLink,
} from "lucide-react";

import { useAuthStore } from "@/store/auth";
import { useCourseStore } from "@/store/course";

export default function InstructorCoursesPage() {
  const router = useRouter();
  const { token } = useAuthStore();
  const { courses, isLoading, error, getInstructorCourses } = useCourseStore();
  
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    if (token) {
      getInstructorCourses(token);
    }
  }, [token, getInstructorCourses]);

  const filteredCourses = (courses ?? []).filter(course => 
    course.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleEdit = (id: string) => {
    router.push(`/instructor/courses/edit/${id}`);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-[#0a3d3f]">My Courses</h1>
          <p className="text-text-secondary font-medium mt-1">View and manage your assigned courses.</p>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 rounded-lg text-sm font-bold flex items-center gap-2">
          <div className="w-2 h-2 bg-red-600 rounded-full animate-pulse" />
          Error: {error}
        </div>
      )}

      <div className="bg-surface rounded-xl shadow-sm border border-border overflow-hidden min-h-[400px]">
        <div className="p-4 border-b border-border flex items-center gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary/70" />
            <Input 
              placeholder="Search by course name..." 
              className="pl-10 bg-background border-border focus:bg-surface transition-all shadow-none"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          {isLoading && <Loader2 className="w-5 h-5 text-[#0d7377] animate-spin" />}
        </div>

        <Table>
          <TableHeader className="bg-background/50">
            <TableRow className="border-b border-border">
              <TableHead className="font-bold text-[#0a3d3f]">Course</TableHead>
              <TableHead className="font-bold text-[#0a3d3f]">Price</TableHead>
              <TableHead className="font-bold text-[#0a3d3f]">Level</TableHead>
              <TableHead className="font-bold text-[#0a3d3f]">Students</TableHead>
              <TableHead className="font-bold text-[#0a3d3f]">Status</TableHead>
              <TableHead className="font-bold text-[#0a3d3f] text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {!isLoading && filteredCourses.map((course) => {
              const courseId = course.id || (course as any)._id;
              return (
                <TableRow key={courseId} className="hover:bg-background/50 transition-colors border-b border-border">
                  <TableCell>
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-lg border border-border bg-background overflow-hidden shrink-0 flex items-center justify-center">
                        {course.thumbnail?.url ? (
                          <img src={course.thumbnail.url} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <BookOpen className="w-5 h-5 text-text-secondary/70" />
                        )}
                      </div>
                      <div className="flex flex-col max-w-[300px] md:max-w-[400px]">
                        <span className="font-bold text-[#0a3d3f] text-[15px] truncate">{course.name}</span>
                        <span className="text-[11px] text-text-secondary/70 line-clamp-1">{course.short_description ?? "No description provided"}</span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-bold text-[#0a3d3f]">${course.price}</span>
                      {course.estimated_price ? (
                         <span className="text-[10px] text-text-secondary/70 line-through">${course.estimated_price}</span>
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="px-2 py-0.5 rounded-md bg-background text-text-secondary font-bold text-[11px] uppercase">
                      {course.level}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="font-bold text-[#0a3d3f]">{course.purchased ?? 0}</span>
                  </TableCell>
                  <TableCell>
                    <span className={`px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest ${
                      course.status 
                        ? 'bg-green-50 dark:bg-green-950/40 text-green-600 dark:text-green-400 border border-green-100 dark:border-green-900/60' 
                        : 'bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 border border-orange-100 dark:border-orange-900/60'
                    }`}>
                      {course.status ? 'Published' : 'Draft'}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger render={
                        <Button variant="ghost" className="h-9 w-9 p-0 hover:bg-background text-text-secondary/70">
                          <MoreHorizontal className="h-5 w-5" />
                        </Button>
                      } />
                      <DropdownMenuContent align="end" className="w-56 font-bold shadow-xl border-border p-2">
                        <DropdownMenuGroup>
                          <DropdownMenuLabel className="text-text-secondary/70 uppercase text-[10px] py-2 px-3 tracking-widest">Course Actions</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem 
                            onClick={() => handleEdit(courseId)}
                            className="gap-3 py-2.5 px-3 hover:bg-background transition-colors cursor-pointer rounded-md"
                          >
                            <Edit className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                            <span>Edit Course</span>
                          </DropdownMenuItem>
                          
                          <Link href={`/courses/${course.url || courseId}`} target="_blank">
                            <DropdownMenuItem className="gap-3 py-2.5 px-3 hover:bg-background transition-colors cursor-pointer rounded-md">
                              <ExternalLink className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                              <span>Preview Online</span>
                            </DropdownMenuItem>
                          </Link>
                        </DropdownMenuGroup>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
        
        {!isLoading && filteredCourses.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <BookOpen className="w-12 h-12 text-border mb-4" />
            <p className="text-text-secondary/70 font-bold text-lg">No courses found</p>
            <p className="text-text-secondary/70 text-sm">You don&apos;t have any courses assigned yet.</p>
          </div>
        )}

        {isLoading && courses.length === 0 && (
          <div className="flex flex-col items-center justify-center py-40">
            <Loader2 className="w-12 h-12 text-[#0d7377] animate-spin mb-4" />
            <p className="text-[#0d7377] font-bold animate-pulse uppercase tracking-widest text-xs">Loading your courses...</p>
          </div>
        )}
      </div>
    </div>
  );
}
