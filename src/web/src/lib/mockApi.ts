import type {
  DimensionScore,
  InternalReport,
  ModelDetail,
  PaperListItem,
  PaperStatus,
  PublicReport,
  ReviewCommentPayload,
  ReviewQueueItem,
  ReviewTask,
  User,
} from "./types";

export type MockRole = User["role"];

type MockState = {
  users: User[];
  papers: PaperListItem[];
  statuses: Record<string, PaperStatus>;
  publicReports: Record<string, PublicReport>;
  internalReports: Record<string, InternalReport>;
  reviewQueue: ReviewQueueItem[];
  reviewTasksByUserId: Record<string, ReviewTask[]>;
  counters: {
    paper: number;
    task: number;
    review: number;
    user: number;
  };
};

const SESSION_STORAGE_KEY = "socialeval.mock.session.user-id";
const STATE_STORAGE_KEY = "socialeval.mock.state";
const MOCK_PASSWORD = "secret123";
const MOCK_LATENCY_MS = 80;

const CORE_MOCK_USERS: Record<MockRole, User> = {
  submitter: {
    id: "user-submitter",
    email: "submitter@example.com",
    role: "submitter",
    display_name: "投稿人演示账号",
  },
  editor: {
    id: "user-editor",
    email: "editor@example.com",
    role: "editor",
    display_name: "编辑演示账号",
  },
  expert: {
    id: "user-expert",
    email: "expert@example.com",
    role: "expert",
    display_name: "专家演示账号",
  },
  admin: {
    id: "user-admin",
    email: "admin@example.com",
    role: "admin",
    display_name: "管理员演示账号",
  },
};

const DEFAULT_ROLE: MockRole = import.meta.env.VITE_MOCK_ROLE ?? "submitter";
const AUTO_LOGIN = import.meta.env.VITE_MOCK_AUTO_LOGIN === "true";

function clone<T>(value: T): T {
  return structuredClone(value);
}

function wait<T>(value: T): Promise<T> {
  return new Promise((resolve) => {
    window.setTimeout(() => resolve(clone(value)), MOCK_LATENCY_MS);
  });
}

function buildModelDetail(
  modelName: string,
  score: number,
  summary: string,
  rationale: string,
  strengths: string[],
  weaknesses: string[],
  evidenceQuotes: string[]
): ModelDetail {
  return {
    model_name: modelName,
    score,
    summary,
    core_judgment: summary,
    score_rationale: rationale,
    strengths,
    weaknesses,
    review_flags: weaknesses.map((item) => `关注：${item}`),
    evidence_quotes: evidenceQuotes,
  };
}

function buildDimension(
  key: string,
  nameZh: string,
  nameEn: string,
  weight: number,
  meanScore: number,
  stdScore: number,
  summary: string,
  modelDetails: ModelDetail[]
): DimensionScore {
  return {
    key,
    name_zh: nameZh,
    name_en: nameEn,
    weight,
    summary,
    ai: {
      mean_score: meanScore,
      std_score: stdScore,
      is_high_confidence: stdScore <= 5,
      model_details: modelDetails,
      model_scores: Object.fromEntries(modelDetails.map((detail) => [detail.model_name, detail.score])),
    },
  };
}

function createCompletedDimensions(title: string): DimensionScore[] {
  return [
    buildDimension(
      "problem_originality",
      "问题创新性",
      "Problem Originality",
      0.3,
      84,
      3.2,
      `${title} 的问题意识明确，能快速说明研究价值与切入点。`,
      [
        buildModelDetail(
          "GPT-5.4",
          86,
          "选题聚焦，问题提出较有力度。",
          "核心争点与制度背景衔接自然。",
          ["提出了清晰的研究边界", "研究对象具有现实争议"],
          ["对同类问题的差异化说明还可再强一点"],
          ["论文开篇直接定义了争点与制度影响范围"]
        ),
        buildModelDetail(
          "Claude 3.7 Sonnet",
          82,
          "问题设计稳健，但亮点表达略保守。",
          "研究意义明确，不过原创性的展示还不够外显。",
          ["论题进入路径清楚", "能与实践情境相连"],
          ["文题和摘要的锋芒不足"],
          ["摘要部分呈现了具体制度矛盾"]
        ),
        buildModelDetail(
          "DeepSeek V3",
          84,
          "兼顾理论与实践，适合作为评审初筛的正样本。",
          "问题不是泛泛表态，而是针对具体制度缺口。",
          ["研究对象具体", "问题导向明显"],
          ["标题仍可更聚焦"],
          ["引言用两段交代了现实冲突"]
        ),
      ]
    ),
    buildDimension(
      "literature_insight",
      "现状洞察度",
      "Literature Insight",
      0.15,
      78,
      4.6,
      "对既有研究的阶段性整理较清楚，能指出仍未解决的争点。",
      [
        buildModelDetail(
          "GPT-5.4",
          79,
          "研究地图完整，已识别未竟点。",
          "梳理不是简单罗列，而是围绕核心争议展开。",
          ["能区分代表性观点", "指出前人研究缺口"],
          ["不同流派间的比较还可再压实"],
          ["文献综述末尾明确提出本文切入点"]
        ),
        buildModelDetail(
          "Claude 3.7 Sonnet",
          76,
          "综述结构稳定，但概括层次略平。",
          "已覆盖主流观点，不过分歧焦点凝练不足。",
          ["覆盖面较广"],
          ["分歧与本文关系解释略简略"],
          ["第二部分按主题分组回顾文献"]
        ),
        buildModelDetail(
          "DeepSeek V3",
          79,
          "综述与本文问题贴合，阅读成本较低。",
          "文献回顾服务于论证主线，不是堆砌资料。",
          ["综述与论证衔接顺畅"],
          ["个别观点出处可再细化"],
          ["综述结尾用一句话转入本文假设"]
        ),
      ]
    ),
    buildDimension(
      "logical_coherence",
      "逻辑严密性",
      "Logical Coherence",
      0.25,
      81,
      3.8,
      "论证链条完整，章节之间前后衔接自然。",
      [
        buildModelDetail(
          "GPT-5.4",
          82,
          "从问题提出到对策落地的链条较完整。",
          "主要论证步骤可以相互支撑，没有明显跳跃。",
          ["章节推进清晰", "反驳处理较充分"],
          ["个别过渡段可更凝练"],
          ["第三部分先论证原则，再推导制度建议"]
        ),
        buildModelDetail(
          "Claude 3.7 Sonnet",
          79,
          "整体顺，但一处论证略显简略。",
          "大框架成立，局部推导可以再展开。",
          ["骨架稳定"],
          ["中段例证与结论的连接稍弱"],
          ["中间章节使用案例支撑推理"]
        ),
        buildModelDetail(
          "DeepSeek V3",
          82,
          "论证步进感明显，阅读体验流畅。",
          "每一节都回应上一节遗留的问题。",
          ["结构推进明确"],
          ["个别句子重复表达"],
          ["章节标题本身构成一条论证链"]
        ),
      ]
    ),
  ];
}

function createReviewDimensions(): DimensionScore[] {
  return [
    buildDimension(
      "problem_originality",
      "问题创新性",
      "Problem Originality",
      0.3,
      76,
      6.8,
      "问题具备现实价值，但不同模型对其原创性判断分歧较大。",
      [
        buildModelDetail(
          "GPT-5.4",
          82,
          "选题抓住了平台治理中的新型冲突。",
          "认为问题具有制度枢纽意义。",
          ["现实问题明确"],
          ["与同类议题的差别还可再压实"],
          ["引言部分强调了算法治理的新冲突"]
        ),
        buildModelDetail(
          "Claude 3.7 Sonnet",
          71,
          "问题有价值，但创新强度偏中等。",
          "认为选题仍落在既有争论框架内。",
          ["问题清晰"],
          ["原创点表达不够集中"],
          ["第二节与既有平台治理研究高度重叠"]
        ),
        buildModelDetail(
          "DeepSeek V3",
          75,
          "更像稳健型选题，而非强创新论文。",
          "价值主要来自材料组织，不完全来自问题本身。",
          ["论题具备实务意义"],
          ["研究问题的突破口略保守"],
          ["结论段强调现实适用而非理论突破"]
        ),
      ]
    ),
    buildDimension(
      "literature_insight",
      "现状洞察度",
      "Literature Insight",
      0.15,
      69,
      9.4,
      "文献综述覆盖面尚可，但对核心争点与未竟点的提炼不够一致。",
      [
        buildModelDetail(
          "GPT-5.4",
          77,
          "已覆盖主要研究群组，但缺口表述略模糊。",
          "能够识别到未竟点，不过没有完全展开。",
          ["文献分组较清晰"],
          ["到达点与未竟点区分不够锐利"],
          ["综述部分提到多个流派，但比较较短"]
        ),
        buildModelDetail(
          "Claude 3.7 Sonnet",
          63,
          "更像资料汇编，研究地图不够鲜明。",
          "对学术争点的定位仍显松散。",
          ["资料量充足"],
          ["缺少明确的争点线索"],
          ["多段文献综述仅罗列结论"]
        ),
        buildModelDetail(
          "DeepSeek V3",
          67,
          "能看出作者做了准备，但切口提纯不够。",
          "问题意识在综述部分被稀释。",
          ["素材较丰富"],
          ["综述未完全服务于本文主线"],
          ["末尾转入本文观点时稍显突然"]
        ),
      ]
    ),
    buildDimension(
      "logical_coherence",
      "逻辑严密性",
      "Logical Coherence",
      0.25,
      73,
      8.1,
      "总体逻辑可读，但局部推理是否充分存在明显分歧。",
      [
        buildModelDetail(
          "GPT-5.4",
          79,
          "主线成立，但中间层推理还可补证。",
          "框架上站得住，细部仍需打磨。",
          ["结构骨架完整"],
          ["个别推导略跳步"],
          ["第三部分从原则直接跳到制度建议"]
        ),
        buildModelDetail(
          "Claude 3.7 Sonnet",
          68,
          "存在论证省略，结论支持力度不足。",
          "认为中段举例与最终结论的连接不够强。",
          ["主题一致"],
          ["反驳论证偏少"],
          ["未充分回应相反观点"]
        ),
        buildModelDetail(
          "DeepSeek V3",
          72,
          "逻辑方向正确，但局部证成不够充分。",
          "更像可用初稿，而非完全收束的定稿。",
          ["文章结构没有跑偏"],
          ["中后段需要再补一层论证"],
          ["第四部分主要是结论展开，论证较少"]
        ),
      ]
    ),
  ];
}

function createDefaultState(): MockState {
  const completedDimensions = createCompletedDimensions("平台算法责任的可解释性边界");
  const reviewDimensions = createReviewDimensions();

  return {
    users: Object.values(CORE_MOCK_USERS),
    papers: [
      {
        paper_id: "paper-1",
        title: "平台算法责任的可解释性边界",
        original_filename: "platform-liability.pdf",
        paper_status: "completed",
      },
      {
        paper_id: "paper-2",
        title: "数字平台内容治理中的责任分配",
        original_filename: "platform-governance.docx",
        paper_status: "reviewing",
      },
      {
        paper_id: "paper-3",
        title: "数据合规的制度图谱",
        original_filename: "data-compliance.txt",
        paper_status: "precheck_failed",
        precheck_status: "reject",
      },
    ],
    statuses: {
      "paper-1": {
        paper_id: "paper-1",
        task_id: "task-1",
        paper_status: "completed",
        task_status: "completed",
        precheck_status: "pass",
        reliability_summary: {
          total_dimensions: completedDimensions.length,
          high_confidence_count: completedDimensions.filter((item) => item.ai.is_high_confidence).length,
          low_confidence_count: completedDimensions.filter((item) => item.ai.is_high_confidence === false).length,
          overall_high_confidence: true,
        },
      },
      "paper-2": {
        paper_id: "paper-2",
        task_id: "task-2",
        paper_status: "reviewing",
        task_status: "reviewing",
        precheck_status: "pass",
        reliability_summary: {
          total_dimensions: reviewDimensions.length,
          high_confidence_count: reviewDimensions.filter((item) => item.ai.is_high_confidence).length,
          low_confidence_count: reviewDimensions.filter((item) => item.ai.is_high_confidence === false).length,
          overall_high_confidence: false,
        },
      },
      "paper-3": {
        paper_id: "paper-3",
        task_id: "task-3",
        paper_status: "precheck_failed",
        task_status: "failed",
        precheck_status: "reject",
      },
    },
    publicReports: {
      "paper-1": {
        report_type: "public",
        paper_id: "paper-1",
        task_id: "task-1",
        paper_title: "平台算法责任的可解释性边界",
        framework: {
          name: "法学评价框架",
          version: "V2.40",
        },
        model_count: 3,
        ai_weighted_total: 81,
        expert_adjusted_total: 82,
        weighted_total: 82,
        conclusion: "建议进入专家终审",
        expert_review_required: false,
        dimensions: completedDimensions,
        expert_reviews: [
          {
            review_id: "review-completed-1",
            status: "completed",
            comments: [
              {
                dimension_key: "logical_coherence",
                expert_score: 83,
                reason: "论证链完整，结论与前文衔接较自然。",
              },
            ],
          },
        ],
        expert_conclusion: "作为展示样本，这篇稿件适合用来观察完成态报告和学生版摘要布局。",
      },
      "paper-2": {
        report_type: "public",
        paper_id: "paper-2",
        task_id: "task-2",
        paper_title: "数字平台内容治理中的责任分配",
        framework: {
          name: "法学评价框架",
          version: "V2.40",
        },
        model_count: 3,
        ai_weighted_total: 72,
        expert_adjusted_total: null,
        weighted_total: 72,
        conclusion: "需专家复核",
        expert_review_required: true,
        dimensions: reviewDimensions,
        expert_reviews: [],
        expert_conclusion: null,
      },
    },
    internalReports: {
      "paper-1": {
        report_type: "internal",
        paper_id: "paper-1",
        task_id: "task-1",
        paper_title: "平台算法责任的可解释性边界",
        framework: {
          name: "法学评价框架",
          version: "V2.40",
        },
        weighted_total: 82,
        conclusion: "建议进入专家终审",
        expert_review_required: false,
        dimensions: completedDimensions,
        models: ["GPT-5.4", "Claude 3.7 Sonnet", "DeepSeek V3"],
        precheck_status: "pass",
        precheck_result: {
          writing_norm: "pass",
          citation_norm: "pass",
          ethics_flag: "clear",
        },
        expert_reviews: [
          {
            review_id: "review-completed-1",
            status: "completed",
            expert_id: CORE_MOCK_USERS.expert.id,
            version: 1,
            completed_at: "2026-04-27T09:30:00Z",
            comments: [
              {
                dimension_key: "logical_coherence",
                ai_score: 81,
                expert_score: 83,
                reason: "论证链完整，结论与前文衔接较自然。",
              },
            ],
          },
        ],
      },
      "paper-2": {
        report_type: "internal",
        paper_id: "paper-2",
        task_id: "task-2",
        paper_title: "数字平台内容治理中的责任分配",
        framework: {
          name: "法学评价框架",
          version: "V2.40",
        },
        weighted_total: 72,
        conclusion: "需专家复核",
        expert_review_required: true,
        dimensions: reviewDimensions,
        models: ["GPT-5.4", "Claude 3.7 Sonnet", "DeepSeek V3"],
        precheck_status: "pass",
        precheck_result: {
          writing_norm: "pass",
          citation_norm: "pass",
          ethics_flag: "needs_manual_review",
        },
        expert_reviews: [],
      },
    },
    reviewQueue: [
      {
        task_id: "task-2",
        paper_id: "paper-2",
        paper_title: "数字平台内容治理中的责任分配",
        paper_status: "reviewing",
        task_status: "reviewing",
        low_confidence_dimensions: ["现状洞察度", "逻辑严密性"],
      },
    ],
    reviewTasksByUserId: {
      [CORE_MOCK_USERS.expert.id]: [
        {
          review_id: "review-1",
          task_id: "task-2",
          paper_id: "paper-2",
          paper_title: "数字平台内容治理中的责任分配",
          status: "pending",
        },
      ],
    },
    counters: {
      paper: 4,
      task: 4,
      review: 2,
      user: 5,
    },
  };
}

function readState(): MockState {
  const raw = window.localStorage.getItem(STATE_STORAGE_KEY);
  if (raw) {
    return JSON.parse(raw) as MockState;
  }

  const nextState = createDefaultState();
  writeState(nextState);
  return nextState;
}

function writeState(state: MockState): void {
  window.localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(state));
}

function getUserById(state: MockState, userId: string | null): User | null {
  if (!userId) {
    return null;
  }
  return state.users.find((user) => user.id === userId) ?? null;
}

function getSessionUser(state: MockState): User | null {
  return getUserById(state, window.localStorage.getItem(SESSION_STORAGE_KEY));
}

function setSessionUser(user: User): void {
  window.localStorage.setItem(SESSION_STORAGE_KEY, user.id);
}

function clearSessionUser(): void {
  window.localStorage.removeItem(SESSION_STORAGE_KEY);
}

function inferTitleFromFilename(filename: string): string {
  return filename.replace(/\.[^.]+$/, "").replace(/[-_]/g, " ").trim() || "未命名论文";
}

function buildUploadedReports(paperId: string, taskId: string, title: string): {
  publicReport: PublicReport;
  internalReport: InternalReport;
  status: PaperStatus;
} {
  const dimensions = createCompletedDimensions(title).map((dimension) => ({
    ...dimension,
    summary: `${dimension.summary} 这是本地 mock 模式根据上传文件即时生成的演示结果。`,
  }));

  return {
    publicReport: {
      report_type: "public",
      paper_id: paperId,
      task_id: taskId,
      paper_title: title,
      framework: {
        name: "法学评价框架",
        version: "V2.40",
      },
      model_count: 3,
      ai_weighted_total: 79,
      expert_adjusted_total: null,
      weighted_total: 79,
      conclusion: "mock 模式下已直接生成演示报告",
      expert_review_required: false,
      dimensions,
      expert_reviews: [],
      expert_conclusion: "该结果仅用于前端联调，不代表真实评审输出。",
    },
    internalReport: {
      report_type: "internal",
      paper_id: paperId,
      task_id: taskId,
      paper_title: title,
      framework: {
        name: "法学评价框架",
        version: "V2.40",
      },
      weighted_total: 79,
      conclusion: "mock 模式下已直接生成演示报告",
      expert_review_required: false,
      dimensions,
      models: ["GPT-5.4", "Claude 3.7 Sonnet", "DeepSeek V3"],
      precheck_status: "pass",
      precheck_result: {
        writing_norm: "pass",
        citation_norm: "pass",
        ethics_flag: "clear",
      },
      expert_reviews: [],
    },
    status: {
      paper_id: paperId,
      task_id: taskId,
      paper_status: "completed",
      task_status: "completed",
      precheck_status: "pass",
      reliability_summary: {
        total_dimensions: dimensions.length,
        high_confidence_count: dimensions.filter((item) => item.ai.is_high_confidence).length,
        low_confidence_count: dimensions.filter((item) => item.ai.is_high_confidence === false).length,
        overall_high_confidence: true,
      },
    },
  };
}

function requireSessionUser(state: MockState): User {
  const user = getSessionUser(state);
  if (!user) {
    throw new Error("Mock session not found");
  }
  return user;
}

export function resetMockState(): void {
  window.localStorage.removeItem(SESSION_STORAGE_KEY);
  window.localStorage.removeItem(STATE_STORAGE_KEY);
}

export function isMockUser(user: User | null | undefined): boolean {
  return Boolean(user && user.id in Object.fromEntries(Object.values(CORE_MOCK_USERS).map((item) => [item.id, true])));
}

export function listMockUsers(): User[] {
  return Object.values(CORE_MOCK_USERS).map((user) => ({ ...user }));
}

export async function switchMockUser(role: MockRole): Promise<User> {
  const state = readState();
  const user = CORE_MOCK_USERS[role];
  setSessionUser(user);
  writeState(state);
  return wait(user);
}

export async function getCurrentUser(): Promise<User> {
  const state = readState();
  const currentUser = getSessionUser(state);
  if (currentUser) {
    return wait(currentUser);
  }
  if (AUTO_LOGIN) {
    return switchMockUser(DEFAULT_ROLE);
  }
  throw new Error("Mock session not found");
}

export async function login(email: string, password: string): Promise<User> {
  const normalizedEmail = email.trim().toLowerCase();
  if (password !== MOCK_PASSWORD) {
    throw new Error(`Mock 模式固定密码为 ${MOCK_PASSWORD}`);
  }

  const user = listMockUsers().find((item) => item.email.toLowerCase() === normalizedEmail);
  if (!user) {
    throw new Error("Mock 模式下仅支持内置演示账号登录");
  }

  setSessionUser(user);
  return wait(user);
}

export async function logout(): Promise<void> {
  clearSessionUser();
  return wait(undefined);
}

export async function listPapers(): Promise<PaperListItem[]> {
  return wait(readState().papers);
}

export async function uploadPaper(file: File): Promise<{ paper_id: string; task_id: string }> {
  const state = readState();
  requireSessionUser(state);

  const paperId = `paper-${state.counters.paper}`;
  const taskId = `task-${state.counters.task}`;
  state.counters.paper += 1;
  state.counters.task += 1;

  const title = inferTitleFromFilename(file.name);
  const paper: PaperListItem = {
    paper_id: paperId,
    title,
    original_filename: file.name,
    paper_status: "completed",
  };
  const generated = buildUploadedReports(paperId, taskId, title);

  state.papers = [paper, ...state.papers];
  state.statuses[paperId] = generated.status;
  state.publicReports[paperId] = generated.publicReport;
  state.internalReports[paperId] = generated.internalReport;
  writeState(state);

  return wait({ paper_id: paperId, task_id: taskId });
}

export async function getPaperStatus(paperId: string): Promise<PaperStatus> {
  const status = readState().statuses[paperId];
  if (!status) {
    throw new Error("Mock paper status not found");
  }
  return wait(status);
}

export async function getPublicReport(paperId: string): Promise<PublicReport> {
  const report = readState().publicReports[paperId];
  if (!report) {
    throw new Error("Mock public report not found");
  }
  return wait(report);
}

export async function getInternalReport(paperId: string): Promise<InternalReport> {
  const report = readState().internalReports[paperId];
  if (!report) {
    throw new Error("Mock internal report not found");
  }
  return wait(report);
}

export async function getReviewQueue(): Promise<ReviewQueueItem[]> {
  return wait(readState().reviewQueue);
}

export async function listExperts(): Promise<User[]> {
  return wait(readState().users.filter((user) => user.role === "expert"));
}

export async function assignExpert(taskId: string, expertIds: string[]): Promise<void> {
  const state = readState();
  const queueItem = state.reviewQueue.find((item) => item.task_id === taskId);
  if (!queueItem) {
    throw new Error("Mock review task not found");
  }

  expertIds.forEach((expertId) => {
    const reviewTasks = state.reviewTasksByUserId[expertId] ?? [];
    if (!reviewTasks.some((item) => item.task_id === taskId)) {
      reviewTasks.unshift({
        review_id: `review-${state.counters.review}`,
        task_id: taskId,
        paper_id: queueItem.paper_id,
        paper_title: queueItem.paper_title,
        status: "pending",
      });
      state.counters.review += 1;
      state.reviewTasksByUserId[expertId] = reviewTasks;
    }
  });

  queueItem.task_status = "reviewing";
  writeState(state);
  return wait(undefined);
}

export async function listMyReviews(): Promise<ReviewTask[]> {
  const state = readState();
  const currentUser = requireSessionUser(state);
  return wait(state.reviewTasksByUserId[currentUser.id] ?? []);
}

export async function submitReview(reviewId: string, comments: ReviewCommentPayload[]): Promise<void> {
  const state = readState();
  const currentUser = requireSessionUser(state);
  const reviewTasks = state.reviewTasksByUserId[currentUser.id] ?? [];
  const reviewTask = reviewTasks.find((item) => item.review_id === reviewId);

  if (!reviewTask) {
    throw new Error("Mock review record not found");
  }

  reviewTask.status = "completed";
  const internalReport = state.internalReports[reviewTask.paper_id];
  const publicReport = state.publicReports[reviewTask.paper_id];

  if (internalReport) {
    internalReport.expert_reviews = [
      ...(internalReport.expert_reviews ?? []),
      {
        review_id: reviewTask.review_id,
        status: "completed",
        expert_id: currentUser.id,
        version: (internalReport.expert_reviews?.length ?? 0) + 1,
        completed_at: new Date().toISOString(),
        comments: comments.map((comment) => ({
          dimension_key: comment.dimension_key,
          ai_score: comment.ai_score,
          expert_score: comment.expert_score,
          reason: comment.reason,
        })),
      },
    ];
  }

  if (publicReport) {
    publicReport.expert_reviews = [
      ...(publicReport.expert_reviews ?? []),
      {
        review_id: reviewTask.review_id,
        status: "completed",
        comments: comments.map((comment) => ({
          dimension_key: comment.dimension_key,
          expert_score: comment.expert_score,
          reason: comment.reason,
        })),
      },
    ];
    publicReport.expert_conclusion = comments
      .map((comment) => comment.reason)
      .filter(Boolean)
      .slice(0, 3)
      .join("；");
  }

  const status = state.statuses[reviewTask.paper_id];
  if (status) {
    status.paper_status = "completed";
    status.task_status = "completed";
  }
  state.reviewQueue = state.reviewQueue.filter((item) => item.paper_id !== reviewTask.paper_id);
  writeState(state);
  return wait(undefined);
}

export async function listUsers(): Promise<User[]> {
  return wait(readState().users);
}

export async function createInvitation(email: string, role: string): Promise<void> {
  const state = readState();
  const normalizedEmail = email.trim().toLowerCase();
  if (state.users.some((user) => user.email.toLowerCase() === normalizedEmail)) {
    throw new Error("User with this email already exists");
  }

  state.users.push({
    id: `user-${state.counters.user}`,
    email: normalizedEmail,
    role: role as MockRole,
    display_name: null,
  });
  state.counters.user += 1;
  writeState(state);
  return wait(undefined);
}

export async function exportSimpleReport(paperId: string): Promise<Blob> {
  const report = readState().publicReports[paperId];
  if (!report) {
    throw new Error("Mock report export not found");
  }

  const body = [
    `SocialEval Mock Report`,
    `Title: ${report.paper_title ?? report.title ?? "Untitled"}`,
    `Weighted Total: ${report.weighted_total}`,
    `Conclusion: ${report.conclusion ?? "N/A"}`,
    `Mode: mock`,
  ].join("\n");
  return wait(new Blob([body], { type: "application/pdf" }));
}
