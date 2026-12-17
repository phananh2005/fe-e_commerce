/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Backend base URL incl. context path, e.g. http://localhost:8080/e-commerce */
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_SHOW_DEMO_LOGIN?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
