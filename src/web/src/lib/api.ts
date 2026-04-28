import type {
  InternalReport,
  PaperListItem,
  PaperStatus,
  PublicReport,
  ReviewCommentPayload,
  ReviewQueueItem,
  ReviewTask,
  User,
  UserListResponse,
} from "./types";
import * as mockApi from "./mockApi";

const API_BASE = import.meta.env.VITE_API_BASE ?? "http://localhost:8000";
export const IS_MOCK_MODE = import.meta.env.VITE_APP_MODE === "mock";

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    credentials: "include",
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `Request failed with ${response.status}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export async function getCurrentUser(): Promise<User> {
  if (IS_MOCK_MODE) {
    return mockApi.getCurrentUser();
  }
  return apiFetch<User>("/api/auth/me");
}

export async function login(email: string, password: string): Promise<User> {
  if (IS_MOCK_MODE) {
    return mockApi.login(email, password);
  }
  return apiFetch<User>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export async function logout(): Promise<void> {
  if (IS_MOCK_MODE) {
    return mockApi.logout();
  }
  await apiFetch<void>("/api/auth/logout", { method: "POST" });
}

export async function listPapers(): Promise<PaperListItem[]> {
  if (IS_MOCK_MODE) {
    return mockApi.listPapers();
  }
  const result = await apiFetch<{ items: PaperListItem[] }>("/api/papers");
  return result.items;
}

export async function uploadPaper(file: File): Promise<{ paper_id: string; task_id: string }> {
  if (IS_MOCK_MODE) {
    return mockApi.uploadPaper(file);
  }
  const formData = new FormData();
  formData.append("file", file);
  const response = await fetch(`${API_BASE}/api/papers`, {
    method: "POST",
    credentials: "include",
    body: formData,
  });

  if (!response.ok) {
    throw new Error(await response.text());
  }
  return response.json() as Promise<{ paper_id: string; task_id: string }>;
}

export async function getPaperStatus(paperId: string): Promise<PaperStatus> {
  if (IS_MOCK_MODE) {
    return mockApi.getPaperStatus(paperId);
  }
  return apiFetch<PaperStatus>(`/api/papers/${paperId}/status`);
}

export async function getPublicReport(paperId: string): Promise<PublicReport> {
  if (IS_MOCK_MODE) {
    return mockApi.getPublicReport(paperId);
  }
  return apiFetch<PublicReport>(`/api/papers/${paperId}/report`);
}

export async function getInternalReport(paperId: string): Promise<InternalReport> {
  if (IS_MOCK_MODE) {
    return mockApi.getInternalReport(paperId);
  }
  return apiFetch<InternalReport>(`/api/papers/${paperId}/internal-report`);
}

export async function getReviewQueue(): Promise<ReviewQueueItem[]> {
  if (IS_MOCK_MODE) {
    return mockApi.getReviewQueue();
  }
  const result = await apiFetch<{ items: ReviewQueueItem[] }>("/api/reviews/queue");
  return result.items;
}

export async function listExperts(): Promise<User[]> {
  if (IS_MOCK_MODE) {
    return mockApi.listExperts();
  }
  const result = await apiFetch<UserListResponse>("/api/users/experts");
  return result.items;
}

export async function assignExpert(taskId: string, expertIds: string[]): Promise<void> {
  if (IS_MOCK_MODE) {
    return mockApi.assignExpert(taskId, expertIds);
  }
  await apiFetch(`/api/reviews/${taskId}/assign`, {
    method: "POST",
    body: JSON.stringify({ expert_ids: expertIds }),
  });
}

export async function listMyReviews(): Promise<ReviewTask[]> {
  if (IS_MOCK_MODE) {
    return mockApi.listMyReviews();
  }
  const result = await apiFetch<{ items: ReviewTask[] }>("/api/reviews/mine");
  return result.items;
}

export async function submitReview(reviewId: string, comments: ReviewCommentPayload[]): Promise<void> {
  if (IS_MOCK_MODE) {
    return mockApi.submitReview(reviewId, comments);
  }
  await apiFetch(`/api/reviews/${reviewId}/submit`, {
    method: "POST",
    body: JSON.stringify({ comments }),
  });
}

export async function listUsers(): Promise<User[]> {
  if (IS_MOCK_MODE) {
    return mockApi.listUsers();
  }
  const result = await apiFetch<UserListResponse>("/api/users");
  return result.items;
}

export async function createInvitation(email: string, role: string): Promise<void> {
  if (IS_MOCK_MODE) {
    return mockApi.createInvitation(email, role);
  }
  await apiFetch("/api/users/invitations", {
    method: "POST",
    body: JSON.stringify({ email, role }),
  });
}

export async function exportSimpleReport(paperId: string): Promise<Blob> {
  if (IS_MOCK_MODE) {
    return mockApi.exportSimpleReport(paperId);
  }
  const response = await fetch(`${API_BASE}/api/papers/${paperId}/export/simple`, {
    credentials: "include",
  });
  if (!response.ok) {
    throw new Error("Failed to export simple report");
  }
  return response.blob();
}

export const mockDevApi = IS_MOCK_MODE
  ? {
      listMockUsers: mockApi.listMockUsers,
      switchMockUser: mockApi.switchMockUser,
      resetMockState: mockApi.resetMockState,
      isMockUser: mockApi.isMockUser,
    }
  : null;
