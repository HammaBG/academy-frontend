"use client";

import { useEffect, useState, useCallback } from "react";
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  MoreHorizontal,
  Search,
  Plus,
  Trash2,
  Edit,
  Loader2,
  BookOpen,
  ExternalLink,
  UserPlus,
  Check,
  Users,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { toast } from "sonner";

import { useAuthStore } from "@/store/auth";
import type { User } from "@/store/auth";
import { useCourseStore } from "@/store/course";
import type { Course } from "@/store/course";

export default function CoursesPage() {
  const router = useRouter();
  const { token, instructors, getInstructors, users, getAllUsers } = useAuthStore();
  const { courses, isLoading, error, getAllCourses, deleteCourse, updateCourse, assignCourseToUser, reorderCourses } = useCourseStore();

  const [searchTerm, setSearchTerm] = useState("");
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [assignTarget, setAssignTarget] = useState<Course | null>(null);
  const [selectedInstructorId, setSelectedInstructorId] = useState<string | null>(null);
  const [instructorSearch, setInstructorSearch] = useState("");

  const [assignUserDialogOpen, setAssignUserDialogOpen] = useState(false);
  const [assignUserTarget, setAssignUserTarget] = useState<Course | null>(null);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [userSearch, setUserSearch] = useState("");
  const [isAssigningUser, setIsAssigningUser] = useState(false);
  const [isAssigning, setIsAssigning] = useState(false);

  useEffect(() => {
    if (token) {
      getAllCourses(token);
    }
  }, [token, getAllCourses]);

  const filteredCourses = (courses ?? []).filter(course =>
    course.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredInstructors = (instructors ?? []).filter((inst: User) => {
    const fullName = `${inst.first_name ?? ""} ${inst.last_name ?? ""}`.toLowerCase();
    return fullName.includes(instructorSearch.toLowerCase()) || inst.email.toLowerCase().includes(instructorSearch.toLowerCase());
  });

  const filteredUsers = (users ?? []).filter((usr: User) => {
    const fullName = `${usr.first_name ?? ""} ${usr.last_name ?? ""}`.toLowerCase();
    return fullName.includes(userSearch.toLowerCase()) || usr.email.toLowerCase().includes(userSearch.toLowerCase());
  });

  const [isReordering, setIsReordering] = useState(false);

  const handleMoveOrder = async (courseId: string, direction: 'up' | 'down') => {
    if (!token || isReordering) return;
    const sorted = [...(courses ?? [])].sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0));
    const currentIndex = sorted.findIndex(c => (c.id || (c as any)._id) === courseId);
    if (currentIndex === -1) return;

    const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    if (targetIndex < 0 || targetIndex >= sorted.length) return;

    // Swap positions
    const newSorted = [...sorted];
    const temp = newSorted[currentIndex];
    newSorted[currentIndex] = newSorted[targetIndex];
    newSorted[targetIndex] = temp;

    // Generate consecutive orders (1, 2, 3...)
    const newOrders = newSorted.map((c, idx) => ({
      id: c.id || (c as any)._id,
      display_order: idx + 1,
    }));

    setIsReordering(true);
    try {
      await reorderCourses(newOrders, token);
      toast.success("تم تحديث ترتيب الكورسات بنجاح");
    } catch (err: unknown) {
      toast.error("فشل تحديث الترتيب");
    } finally {
      setIsReordering(false);
    }
  };

  const handleCreate = () => {
    router.push("/admin/courses/create");
  };

  const handleEdit = (id: string) => {
    router.push(`/admin/courses/edit/${id}`);
  };

  const handleDelete = async (id: string) => {
    if (!token) return;
    if (window.confirm("Are you sure you want to delete this course?")) {
      await deleteCourse(id, token);
    }
  };

  const openAssignDialog = useCallback((course: Course) => {
    setAssignTarget(course);
    const currentCreatorId = typeof course.creator === 'string'
      ? course.creator
      : course.creator?.id ?? null;
    setSelectedInstructorId(currentCreatorId);
    setInstructorSearch("");
    if (!instructors || instructors.length === 0) {
      getInstructors();
    }
    setAssignDialogOpen(true);
  }, [instructors, getInstructors]);

  const handleAssign = async () => {
    const courseId = assignTarget?.id || (assignTarget as any)?._id;
    if (!token || !courseId || !selectedInstructorId) return;
    setIsAssigning(true);
    try {
      await updateCourse(courseId, { creator: selectedInstructorId }, token);
      await getAllCourses(token);
      setAssignDialogOpen(false);
      setAssignTarget(null);
    } catch (err) {
      console.error("Assign instructor error:", err);
    } finally {
      setIsAssigning(false);
    }
  };

  const openAssignUserDialog = useCallback((course: Course) => {
    setAssignUserTarget(course);
    setSelectedUserId(null);
    setUserSearch("");
    if (!users || users.length === 0) {
      getAllUsers();
    }
    setAssignUserDialogOpen(true);
  }, [users, getAllUsers]);

  const handleAssignUser = async () => {
    const courseId = assignUserTarget?.id || (assignUserTarget as any)?._id;
    if (!token || !courseId || !selectedUserId) return;
    setIsAssigningUser(true);
    try {
      await assignCourseToUser(courseId, selectedUserId, token);
      await getAllCourses(token);
      setAssignUserDialogOpen(false);
      setAssignUserTarget(null);
    } catch (err) {
      console.error("Assign user error:", err);
    } finally {
      setIsAssigningUser(false);
    }
  };


  const getCreatorName = (course: Course): string => {
    if (!course.creator) return "Unassigned";

    // If it's the full hydrated object
    if (typeof course.creator !== 'string') {
      return `${course.creator.first_name ?? ""} ${course.creator.last_name ?? ""}`.trim() || "Unknown";
    }

    // If it's just an ID string, try to find it in the instructors list
    const instructor = instructors.find(inst => inst.id === course.creator);
    if (instructor) {
      return `${instructor.first_name ?? ""} ${instructor.last_name ?? ""}`.trim();
    }

    return "Admin";
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-text-primary">Course Management</h1>
          <p className="text-text-secondary font-medium mt-1">Create, structure and manage your academy courses.</p>
        </div>
        <Button
          onClick={handleCreate}
          className="bg-[#8b3d6f] hover:bg-[#7c3663] text-white font-bold gap-2"
        >
          <Plus className="w-4 h-4" />
          Create New Course
        </Button>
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
          {isLoading && <Loader2 className="w-5 h-5 text-[#8b3d6f] animate-spin" />}
        </div>

        <Table>
          <TableHeader className="bg-background/50">
            <TableRow className="border-b border-border">
              <TableHead className="font-bold text-text-primary w-[110px] text-center">Order</TableHead>
              <TableHead className="font-bold text-text-primary">Course</TableHead>
              <TableHead className="font-bold text-text-primary">Instructor</TableHead>
              <TableHead className="font-bold text-text-primary">Price</TableHead>
              <TableHead className="font-bold text-text-primary">Level</TableHead>
              <TableHead className="font-bold text-text-primary">Status</TableHead>
              <TableHead className="font-bold text-text-primary text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredCourses.map((course) => {
              const courseId = course.id || (course as any)._id;
              return (
                <TableRow key={courseId} className="hover:bg-background/50 transition-colors border-b border-border">
                  <TableCell className="text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <span className="w-7 h-7 rounded-lg bg-purple-50 dark:bg-purple-950/40 text-[#8b3d6f] font-extrabold text-xs flex items-center justify-center border border-purple-100 dark:border-purple-900/60/80">
                        {course.display_order ?? 0}
                      </span>
                      <div className="flex flex-col gap-0.5">
                        <Button
                          variant="ghost"
                          size="icon"
                          disabled={isReordering}
                          aria-label={`Move course ${course.name} up`}
                          className="h-5 w-5 p-0 text-text-secondary/70 hover:text-[#8b3d6f] hover:bg-purple-50 dark:bg-purple-950/40"
                          onClick={() => handleMoveOrder(courseId, 'up')}
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          disabled={isReordering}
                          aria-label={`Move course ${course.name} down`}
                          className="h-5 w-5 p-0 text-text-secondary/70 hover:text-[#8b3d6f] hover:bg-purple-50 dark:bg-purple-950/40"
                          onClick={() => handleMoveOrder(courseId, 'down')}
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-lg border border-border bg-background overflow-hidden shrink-0 flex items-center justify-center">
                        {course.thumbnail?.url ? (
                          <img src={course.thumbnail.url} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <BookOpen className="w-5 h-5 text-text-secondary/70" />
                        )}
                      </div>
                      <div className="flex flex-col max-w-[250px] md:max-w-[350px]">
                        <span className="font-bold text-text-primary text-[15px] truncate">{course.name}</span>
                        <span className="text-[11px] text-text-secondary/70 line-clamp-1">{course.short_description || "No description provided"}</span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {course.creator && typeof course.creator !== 'string' && course.creator.avatar_url ? (
                        <img src={course.creator.avatar_url} alt="" className="w-7 h-7 rounded-full object-cover border border-border" />
                      ) : (
                        <div className="w-7 h-7 rounded-full bg-background flex items-center justify-center text-[10px] font-bold text-text-secondary/70">
                          {getCreatorName(course)[0] ?? "?"}
                        </div>
                      )}
                      <span className="text-sm font-semibold text-text-primary">{getCreatorName(course)}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-bold text-text-primary">{course.price} TND</span>
                      {course.estimated_price && (
                        <span className="text-[10px] text-text-secondary/70 line-through">{course.estimated_price} TND</span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="px-2 py-0.5 rounded-md bg-background text-text-secondary font-bold text-[11px] uppercase">
                      {course.level}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className={`px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest ${course.status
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

                          <DropdownMenuItem
                            onClick={() => openAssignDialog(course)}
                            className="gap-3 py-2.5 px-3 hover:bg-background transition-colors cursor-pointer rounded-md"
                          >
                            <UserPlus className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                            <span>Assign Instructor</span>
                          </DropdownMenuItem>

                          <DropdownMenuItem
                            onClick={() => openAssignUserDialog(course)}
                            className="gap-3 py-2.5 px-3 hover:bg-background transition-colors cursor-pointer rounded-md"
                          >
                            <Users className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                            <span>Assign to User</span>
                          </DropdownMenuItem>

                          <Link href={`/courses/${course.url || courseId}`} target="_blank">
                            <DropdownMenuItem className="gap-3 py-2.5 px-3 hover:bg-background transition-colors cursor-pointer rounded-md">
                              <ExternalLink className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                              <span>Preview Online</span>
                            </DropdownMenuItem>
                          </Link>

                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => handleDelete(courseId)}
                            className="gap-3 py-2.5 px-3 hover:bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 focus:text-red-700 dark:text-red-400 transition-colors cursor-pointer rounded-md mt-1"
                          >
                            <Trash2 className="w-4 h-4" />
                            <span>Delete Permanent</span>
                          </DropdownMenuItem>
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
            <p className="text-text-secondary/70 text-sm">Launch your first course today</p>
          </div>
        )}

        {isLoading && courses.length === 0 && (
          <div className="flex flex-col items-center justify-center py-40">
            <Loader2 className="w-12 h-12 text-[#8b3d6f] animate-spin mb-4" />
            <p className="text-[#8b3d6f] font-bold animate-pulse uppercase tracking-widest text-xs">Accessing course catalog...</p>
          </div>
        )}
      </div>

      {/* Assign Instructor Dialog */}
      <Dialog open={assignDialogOpen} onOpenChange={setAssignDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-extrabold text-text-primary">
              Assign Instructor
            </DialogTitle>
            <DialogDescription>
              Select an instructor to assign to <strong className="text-text-primary">{assignTarget?.name}</strong>
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary/70" />
              <Input
                placeholder="Search instructors..."
                className="pl-10 bg-background border-border"
                value={instructorSearch}
                onChange={(e) => setInstructorSearch(e.target.value)}
              />
            </div>

            <div className="max-h-[240px] overflow-y-auto space-y-1 rounded-lg border border-border p-1">
              {filteredInstructors.length === 0 && (
                <p className="text-center text-text-secondary/70 text-sm py-6 font-bold">No instructors found</p>
              )}
              {filteredInstructors.map((inst: User) => {
                const isSelected = selectedInstructorId === inst.id;
                return (
                  <button
                    key={inst.id}
                    type="button"
                    onClick={() => setSelectedInstructorId(inst.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all cursor-pointer ${isSelected
                      ? "bg-[#8b3d6f]/10 border border-[#8b3d6f]/30"
                      : "hover:bg-background border border-transparent"
                      }`}
                  >
                    {inst.avatar_url ? (
                      <img src={inst.avatar_url} alt="" className="w-9 h-9 rounded-full object-cover border border-border" />
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-background flex items-center justify-center font-bold text-sm text-[#8b3d6f]">
                        {inst.first_name?.[0] ?? "?"}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-text-primary truncate">
                        {inst.first_name} {inst.last_name}
                      </p>
                      <p className="text-[11px] text-text-secondary/70 truncate">{inst.email}</p>
                    </div>
                    {isSelected && (
                      <Check className="w-5 h-5 text-[#8b3d6f] shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setAssignDialogOpen(false)}
              className="font-bold"
            >
              Cancel
            </Button>
            <Button
              onClick={handleAssign}
              disabled={!selectedInstructorId || isAssigning}
              className="bg-[#8b3d6f] hover:bg-[#7c3663] text-white font-bold gap-2"
            >
              {isAssigning ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
              Assign
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Assign User Dialog */}
      <Dialog open={assignUserDialogOpen} onOpenChange={setAssignUserDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-extrabold text-text-primary">
              Assign Course to User
            </DialogTitle>
            <DialogDescription>
              Select a user to assign <strong className="text-text-primary">{assignUserTarget?.name}</strong> to
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary/70" />
              <Input
                placeholder="Search users..."
                className="pl-10 bg-background border-border"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
              />
            </div>

            <div className="max-h-[240px] overflow-y-auto space-y-1 rounded-lg border border-border p-1">
              {filteredUsers.length === 0 && (
                <p className="text-center text-text-secondary/70 text-sm py-6 font-bold">No users found</p>
              )}
              {filteredUsers.map((usr: User) => {
                const isSelected = selectedUserId === usr.id;
                return (
                  <button
                    key={usr.id}
                    type="button"
                    onClick={() => setSelectedUserId(usr.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all cursor-pointer ${isSelected
                      ? "bg-[#8b3d6f]/10 border border-[#8b3d6f]/30"
                      : "hover:bg-background border border-transparent"
                      }`}
                  >
                    {usr.avatar_url ? (
                      <img src={usr.avatar_url} alt="" className="w-9 h-9 rounded-full object-cover border border-border" />
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-background flex items-center justify-center font-bold text-sm text-[#8b3d6f]">
                        {usr.first_name?.[0] ?? "?"}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-text-primary truncate">
                        {usr.first_name} {usr.last_name}
                      </p>
                      <p className="text-[11px] text-text-secondary/70 truncate">{usr.email}</p>
                    </div>
                    {isSelected && (
                      <Check className="w-5 h-5 text-[#8b3d6f] shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setAssignUserDialogOpen(false)}
              className="font-bold"
            >
              Cancel
            </Button>
            <Button
              onClick={handleAssignUser}
              disabled={!selectedUserId || isAssigningUser}
              className="bg-[#8b3d6f] hover:bg-[#7c3663] text-white font-bold gap-2"
            >
              {isAssigningUser ? <Loader2 className="w-4 h-4 animate-spin" /> : <Users className="w-4 h-4" />}
              Assign
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
