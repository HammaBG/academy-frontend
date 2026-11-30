import { create } from 'zustand';

import { createSafeStorage } from '@/lib/storage';
import { authenticatedFetch } from '@/lib/api';

export interface IComment {
    user: any;
    question: string;
    question_replies: IComment[];
}

export interface IReview {
    user: any;
    rating?: number;
    comment: string;
    comment_replies?: IReview[];
}

export interface ILink {
    title: string;
    url: string;
    public_id?: string;
    source: "url" | "file";
}

export interface IAnswers {
    answer: string;
    is_correct: boolean;
}

export interface IQuestions {
    question: string;
    answers: IAnswers[];
}

export interface ITest {
    duration: number;
    questions: IQuestions[];
}

export interface ICourseData {
    id?: string;
    _id?: string;
    title: string;
    description: string;
    video_url: string;
    video_thumbnail: object;
    video_section: string;
    video_length: number;
    video_player: string;
    links: ILink[];
    suggestion: string;
    questions?: IComment[];
}

export interface Course {
    id: string;
    name: string;
    description: string;
    short_description: string;
    categories: string;
    price: number;
    estimated_price?: number;
    preregistration_discount?: number;
    thumbnail: {
        public_id: string;
        url: string;
    };
    tags: string;
    level: string;
    demo_url: string;
    benefits: { title: string }[];
    prerequisites: { title: string }[];
    course_data: ICourseData[];
    reviews: IReview[];
    ratings?: number;
    purchased: number;
    creator: any;
    status: boolean;
    ready: boolean;
    url: string;
    test: ITest;
    fake_user: number;
    display_order: number;
    category_color?: string;
    created_at?: string;
    completedVideos?: string[];
    progress?: number;
    lessonsProgress?: LessonProgress[];
    totalWatchedSeconds?: number;
    watchLog?: WatchLogEntry[];
}

export interface LessonProgress {
    lessonKey: string;
    lastPosition: number;
    duration: number;
    watchedSeconds: number;
    completed: boolean;
    updatedAt?: string;
}

export interface WatchLogEntry {
    date: string;
    seconds: number;
}

export interface VideoHeartbeatPayload {
    courseId: string;
    lessonKey: string;
    position: number;
    duration: number;
    watchedDelta: number;
}

export interface VideoHeartbeatResult {
    justCompleted: boolean;
    progress: number;
}

const mergeLesson = (list: LessonProgress[] | undefined, lesson: LessonProgress): LessonProgress[] => {
    const rest = (list ?? []).filter((l) => l.lessonKey !== lesson.lessonKey);
    return [...rest, lesson];
};

interface CourseData {
    courses: Course[];
    enrolledCourses: Course[];
    currentCourse: Course | null;
    isLoading: boolean;
    error: string | null;
}

interface CourseActions {
    createCourse: (data: Partial<Course>, token: string) => Promise<void>;
    getAllCourses: (token: string) => Promise<void>;
    getInstructorCourses: (token: string) => Promise<void>;
    getPublicCourses: () => Promise<void>;
    getCourseById: (id: string, token: string) => Promise<void>;
    getPublicCourseById: (id: string) => Promise<void>;
    updateCourse: (id: string, data: Partial<Course>, token: string) => Promise<void>;
    deleteCourse: (id: string, token: string) => Promise<void>;
    clearError: () => void;
    clearCurrentCourse: () => void;
    assignCourseToUser: (courseId: string, userId: string, token: string) => Promise<void>;
    getEnrolledCourses: (token: string) => Promise<void>;
    enrollFreeCourse: (courseId: string, token: string) => Promise<void>;
    getCourseContent: (id: string, token: string) => Promise<void>;
    addQuestion: (question: string, courseId: string, contentId: string, token: string) => Promise<void>;
    addAnswer: (answer: string, courseId: string, contentId: string, questionId: string, token: string) => Promise<void>;
    toggleVideoProgress: (courseId: string, videoSectionTitle: string, token: string) => Promise<void>;
    sendVideoHeartbeat: (payload: VideoHeartbeatPayload, token: string) => Promise<VideoHeartbeatResult | null>;
    reorderCourses: (orders: { id: string; display_order: number }[], token: string) => Promise<void>;
}

import { API_ENDPOINTS } from '@/config/api';

export type CourseStore = CourseData & CourseActions;

const API_URL = API_ENDPOINTS.courses;

const normalizeCourse = (c: any): Course => ({
    ...c,
    id: c.id || c._id?.toString() || c._id || '',
});

const normalizeCourses = (raw: any[]): Course[] => (raw || []).map(normalizeCourse);

export const useCourseStore = create<CourseStore>((set, get) => ({
            // State
            courses: [],
            enrolledCourses: [],
            currentCourse: null,
            isLoading: false,
            error: null,

            // Actions
            clearError: () => set({ error: null }),
            clearCurrentCourse: () => set({ currentCourse: null }),

            createCourse: async (courseData, token) => {
                set({ isLoading: true, error: null });
                try {
                    const res = await authenticatedFetch(`${API_URL}/create-course`, {
                        method: 'POST',
                        headers: {
                            'Authorization': `Bearer ${token}`,
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify(courseData),
                    });

                    const data = await res.json();
                    if (!res.ok) {
                        throw new Error(data.error || 'Failed to create course');
                    }

                    await get().getAllCourses(token);
                } catch (err: any) {
                    set({ error: err.message, isLoading: false });
                    throw err;
                }
            },

            getAllCourses: async (token) => {
                set({ isLoading: true, error: null });
                try {
                    const res = await authenticatedFetch(`${API_URL}/get-admin-courses`, {
                        method: 'GET',
                        headers: {
                            'Authorization': `Bearer ${token}`,
                            'Content-Type': 'application/json',
                        },
                    });

                    const data = await res.json();
                    if (!res.ok) {
                        throw new Error(data.error || 'Failed to fetch courses');
                    }

                    set({ courses: normalizeCourses(data.courses), isLoading: false });
                } catch (err: any) {
                    set({ error: err.message, isLoading: false });
                }
            },

            getInstructorCourses: async (token) => {
                set({ isLoading: true, error: null });
                try {
                    const res = await authenticatedFetch(`${API_URL}/get-instructor-courses`, {
                        method: 'GET',
                        headers: {
                            'Authorization': `Bearer ${token}`,
                            'Content-Type': 'application/json',
                        },
                    });

                    const data = await res.json();
                    if (!res.ok) {
                        throw new Error(data.error || 'Failed to fetch instructor courses');
                    }

                    set({ courses: normalizeCourses(data.courses), isLoading: false });
                } catch (err: any) {
                    set({ error: err.message, isLoading: false });
                }
            },

            getPublicCourses: async () => {
                // If we already have cached courses, keep showing them while fetching updates in background (stale-while-revalidate)
                if (get().courses.length === 0) {
                    set({ isLoading: true, error: null });
                }
                try {
                    const res = await authenticatedFetch(`${API_URL}/get-courses`, {
                        method: 'GET',
                        headers: {
                            'Content-Type': 'application/json',
                        },
                    });

                    const data = await res.json();
                    if (!res.ok) {
                        throw new Error(data.error || 'Failed to fetch courses');
                    }

                    set({ courses: normalizeCourses(data.courses), isLoading: false });
                } catch (err: any) {
                    set({ error: err.message, isLoading: false });
                }
            },

            enrollFreeCourse: async (courseId, token) => {
                const res = await authenticatedFetch(`${API_URL}/${courseId}/enroll-free`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json',
                    },
                });
                const data = await res.json();
                if (!res.ok) {
                    throw new Error(data.message || data.error || 'Failed to enroll in course');
                }
            },

            getEnrolledCourses: async (token) => {
                set({ isLoading: true, error: null });
                try {
                    const res = await authenticatedFetch(`${API_URL}/get-enrolled-courses`, {
                        method: 'GET',
                        headers: {
                            'Authorization': `Bearer ${token}`,
                            'Content-Type': 'application/json',
                        },
                    });

                    const data = await res.json();
                    if (!res.ok) {
                        throw new Error(data.error || 'Failed to fetch enrolled courses');
                    }

                    set({ enrolledCourses: normalizeCourses(data.courses), isLoading: false });
                } catch (err: any) {
                    set({ error: err.message, isLoading: false });
                }
            },

            getCourseById: async (id, token) => {
                set({ isLoading: true, error: null });
                try {
                    const res = await authenticatedFetch(`${API_URL}/get-course/${id}`, {
                        method: 'GET',
                        headers: {
                            'Authorization': `Bearer ${token}`,
                            'Content-Type': 'application/json',
                        },
                    });

                    const data = await res.json();
                    if (!res.ok) {
                        throw new Error(data.error || 'Course not found');
                    }

                    set({ currentCourse: data.course, isLoading: false });
                } catch (err: any) {
                    set({ error: err.message, isLoading: false });
                }
            },

            getCourseContent: async (id: string, token: string) => {
                set({ isLoading: true, error: null });
                try {
                    const res = await authenticatedFetch(`${API_URL}/get-course-content/${id}`, {
                        method: 'GET',
                        headers: {
                            'Authorization': `Bearer ${token}`,
                            'Content-Type': 'application/json',
                        },
                    });

                    const data = await res.json();
                    if (!res.ok) {
                        throw new Error(data.error || 'Failed to fetch course content');
                    }

                    set({ currentCourse: data.course, isLoading: false });
                } catch (err: any) {
                    set({ error: err.message, isLoading: false });
                }
            },

            getPublicCourseById: async (id) => {
                set({ isLoading: true, error: null });
                try {
                    const res = await authenticatedFetch(`${API_URL}/get-course/${id}`, {
                        method: 'GET',
                        headers: {
                            'Content-Type': 'application/json',
                        },
                    });

                    const data = await res.json();
                    if (!res.ok) {
                        throw new Error(data.error || 'Course not found');
                    }

                    set({ currentCourse: data.course, isLoading: false });
                } catch (err: any) {
                    set({ error: err.message, isLoading: false });
                }
            },

            updateCourse: async (id, courseData, token) => {
                if (!id) {
                    throw new Error('Course ID is required');
                }
                set({ isLoading: true, error: null });
                try {
                    const res = await authenticatedFetch(`${API_URL}/edit-course/${id}`, {
                        method: 'PUT',
                        headers: {
                            'Authorization': `Bearer ${token}`,
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify(courseData),
                    });

                    const data = await res.json();
                    if (!res.ok) {
                        throw new Error(data.error || 'Failed to update course');
                    }

                    await get().getAllCourses(token);
                    set({ currentCourse: data.course ? normalizeCourse(data.course) : null, isLoading: false });
                } catch (err: any) {
                    set({ error: err.message, isLoading: false });
                    throw err;
                }
            },

            assignCourseToUser: async (courseId, userId, token) => {
                if (!courseId) {
                    throw new Error('Course ID is required');
                }
                set({ isLoading: true, error: null });
                try {
                    const res = await authenticatedFetch(`${API_URL}/assign-course`, {
                        method: 'POST',
                        headers: {
                            'Authorization': `Bearer ${token}`,
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({ courseId, userId }),
                    });

                    const data = await res.json();
                    if (!res.ok) {
                        throw new Error(data.error || 'Failed to assign course');
                    }

                    set({ isLoading: false });
                } catch (err: any) {
                    set({ error: err.message, isLoading: false });
                    throw err;
                }
            },

            deleteCourse: async (id, token) => {
                if (!id) {
                    throw new Error('Course ID is required');
                }
                set({ isLoading: true, error: null });
                try {
                    const res = await authenticatedFetch(`${API_URL}/delete-course/${id}`, {
                        method: 'DELETE',
                        headers: {
                            'Authorization': `Bearer ${token}`,
                            'Content-Type': 'application/json',
                        },
                    });

                    const data = await res.json();
                    if (!res.ok) {
                        throw new Error(data.error || 'Failed to delete course');
                    }

                    set((state) => ({
                        courses: state.courses.filter((c) => c.id !== id),
                        isLoading: false,
                    }));
                } catch (err: any) {
                    set({ error: err.message, isLoading: false });
                }
            },

            addQuestion: async (question, courseId, contentId, token) => {
                set({ isLoading: true, error: null });
                try {
                    const res = await authenticatedFetch(`${API_URL}/add-question`, {
                        method: 'PUT',
                        headers: {
                            'Authorization': `Bearer ${token}`,
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({ question, courseId, contentId }),
                    });

                    const data = await res.json();
                    if (!res.ok) {
                        throw new Error(data.error || 'Failed to add question');
                    }

                    set((state) => ({
                        currentCourse: state.currentCourse && data.course
                            ? { ...state.currentCourse, course_data: data.course.course_data || data.course }
                            : (data.course || state.currentCourse),
                        isLoading: false,
                    }));
                } catch (err: any) {
                    set({ error: err.message, isLoading: false });
                    throw err;
                }
            },

            addAnswer: async (answer, courseId, contentId, questionId, token) => {
                set({ isLoading: true, error: null });
                try {
                    const res = await authenticatedFetch(`${API_URL}/add-answer`, {
                        method: 'PUT',
                        headers: {
                            'Authorization': `Bearer ${token}`,
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({ answer, courseId, contentId, questionId }),
                    });

                    const data = await res.json();
                    if (!res.ok) {
                        throw new Error(data.error || 'Failed to add answer');
                    }

                    set((state) => ({
                        currentCourse: state.currentCourse && data.course
                            ? { ...state.currentCourse, course_data: data.course.course_data || data.course }
                            : (data.course || state.currentCourse),
                        isLoading: false,
                    }));
                } catch (err: any) {
                    set({ error: err.message, isLoading: false });
                    throw err;
                }
            },

            toggleVideoProgress: async (courseId, videoSectionTitle, token) => {
                try {
                    const res = await authenticatedFetch(`${API_URL}/toggle-video-progress`, {
                        method: 'POST',
                        headers: {
                            'Authorization': `Bearer ${token}`,
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({ courseId, videoSectionTitle }),
                    });

                    const data = await res.json();
                    if (!res.ok) {
                        throw new Error(data.error || 'Failed to update video progress');
                    }

                    set((state) => {
                        const updatedCourse = state.currentCourse && state.currentCourse.id === courseId
                            ? { ...state.currentCourse, completedVideos: data.completedVideos, progress: data.progress }
                            : state.currentCourse;

                        const updatedEnrolled = state.enrolledCourses.map(c =>
                            c.id === courseId ? { ...c, completedVideos: data.completedVideos, progress: data.progress } : c
                        );

                        return {
                            currentCourse: updatedCourse,
                            enrolledCourses: updatedEnrolled
                        };
                    });
                } catch (err: any) {
                    set({ error: err.message });
                    throw err;
                }
            },

            sendVideoHeartbeat: async (payload, token) => {
                try {
                    const res = await authenticatedFetch(`${API_URL}/video-heartbeat`, {
                        method: 'POST',
                        keepalive: true,
                        headers: {
                            'Authorization': `Bearer ${token}`,
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify(payload),
                    });
                    if (!res.ok) return null;
                    const data = (await res.json()) as {
                        lesson: LessonProgress;
                        justCompleted: boolean;
                        completedVideos: string[];
                        progress: number;
                        totalWatchedSeconds: number;
                    };
                    const apply = (c: Course): Course => ({
                        ...c,
                        completedVideos: data.completedVideos,
                        progress: data.progress,
                        totalWatchedSeconds: data.totalWatchedSeconds,
                        lessonsProgress: mergeLesson(c.lessonsProgress, data.lesson),
                    });
                    set((state) => ({
                        currentCourse: state.currentCourse?.id === payload.courseId ? apply(state.currentCourse) : state.currentCourse,
                        enrolledCourses: state.enrolledCourses.map((c) => (c.id === payload.courseId ? apply(c) : c)),
                    }));
                    return { justCompleted: data.justCompleted, progress: data.progress };
                } catch {
                    return null;
                }
            },

            reorderCourses: async (orders, token) => {
                set({ isLoading: true, error: null });
                try {
                    const res = await authenticatedFetch(`${API_URL}/reorder-courses`, {
                        method: 'PUT',
                        headers: {
                            'Authorization': `Bearer ${token}`,
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({ orders }),
                    });

                    const data = await res.json();
                    if (!res.ok) {
                        throw new Error(data.error || 'Failed to reorder courses');
                    }

                    // Update local courses state with new display_order
                    const orderMap = new Map(orders.map((o) => [o.id, o.display_order]));
                    set((state) => ({
                        courses: [...state.courses]
                            .map((c) => ({
                                ...c,
                                display_order: orderMap.has(c.id) ? (orderMap.get(c.id) as number) : (c.display_order || 0),
                            }))
                            .sort((a, b) => (a.display_order || 0) - (b.display_order || 0)),
                        isLoading: false,
                    }));
                } catch (err: any) {
                    set({ error: err.message, isLoading: false });
                    throw err;
                }
            },
    })
);
