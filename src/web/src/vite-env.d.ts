/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE?: string;
  readonly VITE_APP_MODE?: "mock" | "api";
  readonly VITE_MOCK_ROLE?: "submitter" | "editor" | "expert" | "admin";
  readonly VITE_MOCK_AUTO_LOGIN?: "true" | "false";
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
