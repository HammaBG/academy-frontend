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
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

import {
  MoreHorizontal,
  Search,
  UserPlus,
  Mail,
  Phone,
  Shield,
  Trash2,
  Edit,
  Loader2,
  BookOpen,
  ChevronLeft,
  ChevronRight
} from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useAuthStore } from "@/store/auth";
import { useCourseStore } from "@/store/course";

export default function UsersPage() {
  const { users, isDataLoading, getAllUsers, updateUser, deleteUser, error, token } = useAuthStore();
  const { courses, getAllCourses } = useCourseStore();
  const [searchTerm, setSearchTerm] = useState("");

  // Instructor Promotion States
  const [selectedUserToPromote, setSelectedUserToPromote] = useState<any>(null);
  const [promoteDialogOpen, setPromoteDialogOpen] = useState(false);
  const [instructorTitle, setInstructorTitle] = useState("");
  const [instructorAvatar, setInstructorAvatar] = useState("");
  const [isPromoting, setIsPromoting] = useState(false);

  // User Deletion States
  const [selectedUserToDelete, setSelectedUserToDelete] = useState<any>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Purchased courses dialog
  const [selectedUserCourses, setSelectedUserCourses] = useState<any>(null);

  // Pagination: 10 users per page
  const PAGE_SIZE = 10;
  const [page, setPage] = useState(1);

  useEffect(() => {
    getAllUsers();
  }, [getAllUsers]);

  useEffect(() => {
    if (token) {
      getAllCourses(token);
    }
  }, [token, getAllCourses]);

  const getCourseName = (courseId: string) => {
    const course = courses.find((c) => c.id === courseId);
    return course?.name || `Unknown course (${courseId})`;
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        if (reader.readyState === 2) {
          setInstructorAvatar(reader.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handlePromote = async () => {
    if (!selectedUserToPromote) return;
    try {
      setIsPromoting(true);
      await updateUser(selectedUserToPromote.id, {
        role: "instructor",
        title: instructorTitle,
        avatar_url: instructorAvatar,
      });
      toast.success(`${selectedUserToPromote.first_name} is now an Instructor!`);
      setPromoteDialogOpen(false);
      setSelectedUserToPromote(null);
      setInstructorTitle("");
      setInstructorAvatar("");
    } catch (err: any) {
      toast.error(err.message || "Failed to promote user");
    } finally {
      setIsPromoting(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedUserToDelete) return;
    try {
      setIsDeleting(true);
      await deleteUser(selectedUserToDelete.id);
      toast.success(`User ${selectedUserToDelete.first_name || ""} ${selectedUserToDelete.last_name || ""} deleted successfully`);
      setDeleteDialogOpen(false);
      setSelectedUserToDelete(null);
    } catch (err: any) {
      toast.error(err.message || "Failed to delete user");
    } finally {
      setIsDeleting(false);
    }
  };

  const filteredUsers = (users || []).filter(user => {
    const fullName = `${user.first_name || (user as any).user_metadata?.first_name || ""} ${user.last_name || (user as any).user_metadata?.last_name || ""}`;
    const email = user.email || "";
    return fullName.toLowerCase().includes(searchTerm.toLowerCase()) || email.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const paginatedUsers = filteredUsers.slice(pageStart, pageStart + PAGE_SIZE);
  const pageEnd = Math.min(pageStart + PAGE_SIZE, filteredUsers.length);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-text-primary">User Management</h1>
          <p className="text-text-secondary font-medium mt-1">View, manage and update user permissions.</p>
        </div>
        <Button className="bg-[#8b3d6f] hover:bg-[#7c3663] text-white font-bold gap-2">
          <UserPlus className="w-4 h-4" />
          Add New User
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
              placeholder="Search by name or email..."
              className="pl-10 bg-background border-border focus:bg-surface transition-all"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(1);
              }}
            />
          </div>
          {isDataLoading && <Loader2 className="w-5 h-5 text-[#8b3d6f] animate-spin" />}
        </div>

        <Table>
          <TableHeader className="bg-background/50">
            <TableRow>
              <TableHead className="font-bold text-text-primary">User</TableHead>
              <TableHead className="font-bold text-text-primary">Email</TableHead>
              <TableHead className="font-bold text-text-primary">Phone</TableHead>
              <TableHead className="font-bold text-text-primary">Role</TableHead>
              <TableHead className="font-bold text-text-primary">Courses</TableHead>
              <TableHead className="font-bold text-text-primary">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {!isDataLoading && paginatedUsers.map((user) => {
              const firstName = user.first_name || (user as any).user_metadata?.first_name || "";
              const lastName = user.last_name || (user as any).user_metadata?.last_name || "";
              const role = user.role || (user as any).user_metadata?.role || "user";
              const avatarUrl = user.avatar_url || (user as any).user_metadata?.avatar_url || "";
              const phone = (user as any).phone || (user as any).user_metadata?.phone || "";
              const purchasedCourses: string[] = user.courses || [];

              return (
                <TableRow key={user.id} className="hover:bg-background/80 transition-colors border-b border-border">
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-9 w-9 border border-border shadow-sm overflow-hidden">
                        {avatarUrl ? (
                          <img src={avatarUrl} alt={firstName} className="w-full h-full object-cover" />
                        ) : (
                          <AvatarFallback className="bg-[#8b3d6f] text-white font-bold text-xs uppercase">
                            {firstName ? firstName[0] : ""}
                            {lastName ? lastName[0] : ""}
                          </AvatarFallback>
                        )}
                      </Avatar>
                      <div className="flex flex-col">
                        <span className="font-bold text-text-primary text-[15px]">
                          {firstName} {lastName}
                        </span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-text-secondary font-bold text-[14px]">
                    <div className="flex items-center gap-2">
                      <Mail className="w-3.5 h-3.5 text-[#8b3d6f]/60" />
                      {user.email}
                    </div>
                  </TableCell>
                  <TableCell className="text-text-secondary font-bold text-[14px]">
                    {phone ? (
                      <div className="flex items-center gap-2" dir="ltr">
                        <Phone className="w-3.5 h-3.5 text-[#8b3d6f]/60" />
                        {phone}
                      </div>
                    ) : (
                      <span className="text-text-secondary/70">—</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <span className={`px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest ${
                        role === 'admin'
                          ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900/60'
                          : role === 'instructor'
                          ? 'bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 border border-purple-100 dark:border-purple-900/60'
                          : 'bg-background text-text-secondary/70 border border-border'
                      }`}>
                        {role}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    {purchasedCourses.length > 0 ? (
                      <button
                        type="button"
                        onClick={() => setSelectedUserCourses(user)}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold bg-[#8b3d6f]/10 text-[#8b3d6f] hover:bg-[#8b3d6f]/20 transition-colors"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        {purchasedCourses.length}
                      </button>
                    ) : (
                      <span className="text-text-secondary/70 text-sm font-bold">0</span>
                    )}
                  </TableCell>
                  <TableCell className="">
                    <DropdownMenu>
                      <DropdownMenuTrigger render={
                        <Button variant="ghost" className="h-9 w-9 p-0 hover:bg-background text-text-secondary/70">
                          <MoreHorizontal className="h-5 w-5" />
                        </Button>
                      } />
                      <DropdownMenuContent align="end" className="w-56 font-bold shadow-xl border-border p-2">
                        <DropdownMenuGroup>
                          <DropdownMenuLabel className="text-text-secondary/70 uppercase text-[10px] py-2 px-3 tracking-widest">User Actions</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => {
                              setSelectedUserToPromote(user);
                              setPromoteDialogOpen(true);
                            }}
                            className="gap-3 py-2.5 px-3 hover:bg-background transition-colors cursor-pointer rounded-md"
                          >
                            <Shield className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                            <span>Promote to Instructor</span>
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => {
                              setSelectedUserToDelete(user);
                              setDeleteDialogOpen(true);
                            }}
                            className="gap-3 py-2.5 px-3 hover:bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 focus:text-red-700 dark:text-red-400 transition-colors cursor-pointer rounded-md mt-1"
                          >
                            <Trash2 className="w-4 h-4" />
                            <span>Delete User</span>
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

        {!isDataLoading && filteredUsers.length > 0 && (
          <div className="flex items-center justify-between gap-4 border-t border-gray-100 px-4 py-3">
            <span className="text-sm font-bold text-gray-500">
              {pageStart + 1}–{pageEnd} of {filteredUsers.length}
            </span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => setPage(currentPage - 1)}
                disabled={currentPage <= 1}
                aria-label="Previous page"
                className="h-9 w-9 border-gray-200"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="min-w-[90px] text-center text-sm font-bold text-[#2c1a4d]">
                Page {currentPage} / {totalPages}
              </span>
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => setPage(currentPage + 1)}
                disabled={currentPage >= totalPages}
                aria-label="Next page"
                className="h-9 w-9 border-gray-200"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {!isDataLoading && filteredUsers.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Search className="w-12 h-12 text-border mb-4" />
            <p className="text-text-secondary/70 font-bold text-lg">No matches found</p>
            <p className="text-text-secondary/70 text-sm">Try adjusting your search criteria</p>
          </div>
        )}

        {isDataLoading && (
          <div className="flex flex-col items-center justify-center py-40">
            <Loader2 className="w-12 h-12 text-[#8b3d6f] animate-spin mb-4" />
            <p className="text-[#8b3d6f] font-bold animate-pulse">Syncing user database...</p>
          </div>
        )}
      </div>

      {/* Purchased courses dialog */}
      <Dialog open={!!selectedUserCourses} onOpenChange={(open) => !open && setSelectedUserCourses(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-text-primary font-black text-xl">Purchased courses</DialogTitle>
            <DialogDescription className="text-text-secondary font-medium">
              Courses owned by {selectedUserCourses?.first_name || (selectedUserCourses as any)?.user_metadata?.first_name || ""}{" "}
              {selectedUserCourses?.last_name || (selectedUserCourses as any)?.user_metadata?.last_name || ""}.
            </DialogDescription>
          </DialogHeader>
          <ul className="space-y-2 py-2 max-h-[60vh] overflow-y-auto">
            {(selectedUserCourses?.courses || []).map((courseId: string) => (
              <li
                key={courseId}
                className="flex items-center gap-3 p-3 rounded-xl bg-background border border-border text-sm font-bold text-text-primary"
              >
                <BookOpen className="w-4 h-4 text-[#8b3d6f] shrink-0" />
                <span className="truncate">{getCourseName(courseId)}</span>
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>

      <Dialog open={promoteDialogOpen} onOpenChange={setPromoteDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-text-primary font-black text-xl">Promote to Instructor</DialogTitle>
            <DialogDescription className="text-text-secondary font-medium">
              Update {selectedUserToPromote?.first_name}'s profile to give them teaching privileges.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-6 py-4">
            <div className="space-y-2">
              <Label htmlFor="title" className="text-text-primary font-bold">Professional Title</Label>
              <Input
                id="title"
                placeholder="e.g. Senior Software Engineer"
                value={instructorTitle}
                onChange={(e) => setInstructorTitle(e.target.value)}
                className="bg-background py-2 border-border"
              />
            </div>
            <div className="space-y-4">
              <Label className="text-text-primary font-bold">Profile Photo</Label>
              <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16 border-2 border-border shadow-sm">
                  {instructorAvatar ? (
                    <img src={instructorAvatar} alt="preview" className="w-full h-full object-cover" />
                  ) : (
                    <AvatarFallback className="bg-background text-text-secondary/70 font-bold">
                      <UserPlus className="w-6 h-6" />
                    </AvatarFallback>
                  )}
                </Avatar>
                <div className="flex-1 space-y-1">
                  <Input
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarChange}
                    className="cursor-pointer file:bg-[#8b3d6f] file:text-white file:border-0 file:rounded-md file:px-4 file:py-1 file:mr-4 file:hover:bg-[#7c3663] text-sm text-text-secondary"
                  />
                  <p className="text-[11px] text-text-secondary/70 font-medium">Max file size: 2MB. Recommended 400x400px.</p>
                </div>
              </div>
            </div>
          </div>
          <DialogFooter className="sm:justify-between border-t border-border pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setPromoteDialogOpen(false)}
              className="font-bold border-border"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handlePromote}
              disabled={isPromoting || !instructorTitle}
              className="bg-[#fbad26] hover:bg-[#e09a1f] text-text-primary font-bold min-w-[120px]"
            >
              {isPromoting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Promoting...
                </>
              ) : (
                "Confirm Promotion"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete User Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-red-600 dark:text-red-400 font-black text-xl flex items-center gap-2">
              <Trash2 className="w-5 h-5 text-red-600 dark:text-red-400" />
              Delete User
            </DialogTitle>
            <DialogDescription className="text-text-secondary font-medium">
              Are you sure you want to permanently delete user{" "}
              <strong className="text-text-primary">
                {selectedUserToDelete?.first_name || (selectedUserToDelete as any)?.user_metadata?.first_name || ""}{" "}
                {selectedUserToDelete?.last_name || (selectedUserToDelete as any)?.user_metadata?.last_name || ""}
              </strong>{" "}
              ({selectedUserToDelete?.email})? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="sm:justify-between border-t border-border pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setDeleteDialogOpen(false);
                setSelectedUserToDelete(null);
              }}
              className="font-bold border-border"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleDelete}
              disabled={isDeleting}
              className="bg-red-600 hover:bg-red-700 text-white font-bold min-w-[120px]"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete User"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
