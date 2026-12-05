/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** "true" only in the public demo build; see src/app/publicDemo.ts. */
  readonly VITE_PUBLIC_DEMO?: string;
}
