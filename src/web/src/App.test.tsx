import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { App } from "./App";

vi.mock("./lib/api", async () => {
  const actual = await vi.importActual<typeof import("./lib/api")>("./lib/api");
  const mockApi = await vi.importActual<typeof import("./lib/mockApi")>("./lib/mockApi");

  return {
    ...actual,
    IS_MOCK_MODE: true,
    mockDevApi: {
      listMockUsers: mockApi.listMockUsers,
      switchMockUser: mockApi.switchMockUser,
      resetMockState: mockApi.resetMockState,
      isMockUser: mockApi.isMockUser,
    },
    getCurrentUser: mockApi.getCurrentUser,
    login: mockApi.login,
    logout: mockApi.logout,
    listPapers: mockApi.listPapers,
    uploadPaper: mockApi.uploadPaper,
    getPaperStatus: mockApi.getPaperStatus,
    getPublicReport: mockApi.getPublicReport,
    getInternalReport: mockApi.getInternalReport,
    getReviewQueue: mockApi.getReviewQueue,
    listExperts: mockApi.listExperts,
    assignExpert: mockApi.assignExpert,
    listMyReviews: mockApi.listMyReviews,
    submitReview: mockApi.submitReview,
    listUsers: mockApi.listUsers,
    createInvitation: mockApi.createInvitation,
    exportSimpleReport: mockApi.exportSimpleReport,
  };
});

describe("App", () => {
  it("shows the login form when there is no authenticated user", () => {
    render(<App initialUser={null} />);

    expect(screen.getByRole("heading", { name: /选择入口后登录/i })).toBeInTheDocument();
  });

  it("shows the submitter dashboard for submitter users", () => {
    render(
      <App
        initialUser={{
          id: "user-1",
          email: "submitter@example.com",
          role: "submitter",
          display_name: "Submitter",
        }}
      />
    );

    expect(screen.getAllByText(/普通学生 \/ 投稿人入口/i).length).toBeGreaterThan(0);
  });

  it("shows the editor dashboard for editor users", () => {
    render(
      <App
        initialUser={{
          id: "user-2",
          email: "editor@example.com",
          role: "editor",
          display_name: "Editor",
        }}
      />
    );

    expect(screen.getByText(/编辑 \/ 专家工作台/i)).toBeInTheDocument();
  });

  it("shows the expert review entry for expert users", () => {
    render(
      <App
        initialUser={{
          id: "user-4",
          email: "expert@example.com",
          role: "expert",
          display_name: "Expert",
        }}
      />
    );

    expect(screen.getByText(/我的复核任务/i)).toBeInTheDocument();
  });

  it("shows the admin dashboard for admin users", () => {
    render(
      <App
        initialUser={{
          id: "user-3",
          email: "admin@example.com",
          role: "admin",
          display_name: "Admin",
        }}
      />
    );

    expect(screen.getByText(/系统管理/i)).toBeInTheDocument();
  });

  it("renders public report fields from mock data", async () => {
    render(
      <App
        initialUser={{
          id: "user-submitter",
          email: "submitter@example.com",
          role: "submitter",
          display_name: "投稿人演示账号",
        }}
      />
    );

    expect(await screen.findByText("平台算法责任的可解释性边界")).toBeInTheDocument();
    expect(
      await screen.findByText(/问题意识明确，能快速说明研究价值与切入点/i)
    ).toBeInTheDocument();
  });

  it("shows mock role switcher for mock users", async () => {
    render(
      <App
        initialUser={{
          id: "user-submitter",
          email: "submitter@example.com",
          role: "submitter",
          display_name: "投稿人演示账号",
        }}
      />
    );

    expect(screen.getByText(/本地角色切换/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "editor" })).toBeInTheDocument();
  });

  it("switches role inside mock mode", async () => {
    render(
      <App
        initialUser={{
          id: "user-submitter",
          email: "submitter@example.com",
          role: "submitter",
          display_name: "投稿人演示账号",
        }}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "editor" }));

    await waitFor(() => {
      expect(screen.getByText(/复核队列/i)).toBeInTheDocument();
    });
  });
});
