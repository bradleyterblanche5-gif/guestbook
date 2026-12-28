import { origin } from "@origin/ci";

/**
 * Required CI for What Worked. Secret scanning is a first-class job (not an
 * optional local hook). GitHub Actions–compatible mirror: .github/workflows/ci.yml
 */
origin({
  on: {
    pull_request: true,
    push: { branches: ["main", "cursor/**"] },
  },
  jobs: {
    "secret-scan": {
      name: "Secret scan (gitleaks)",
      image: "node:22",
      // Whole-repo checkout so history scan sees commits.
      inputs: ["**"],
      reportWhenUnselected: "skipped",
      // GitHub release downloads 302 to release-assets.githubusercontent.com.
      egress: {
        allow: [
          "github.com",
          "objects.githubusercontent.com",
          "release-assets.githubusercontent.com",
        ],
      },
      steps: [
        "curl -sSL -o /tmp/gitleaks.tgz https://github.com/gitleaks/gitleaks/releases/download/v8.21.2/gitleaks_8.21.2_linux_x64.tar.gz",
        "tar -xzf /tmp/gitleaks.tgz -C /usr/local/bin gitleaks",
        "chmod +x /usr/local/bin/gitleaks",
        "gitleaks version",
        "npm run secret:scan",
      ],
    },
    test: {
      name: "Unit tests",
      image: "node:22",
      inputs: [
        "src/**",
        "tests/**",
        "scripts/**",
        "package.json",
        "package-lock.json",
        "vitest.config.ts",
        "tsconfig.json",
        "drizzle/**",
        ".gitleaks.toml",
      ],
      reportWhenUnselected: "skipped",
      egress: { allow: ["registry.npmjs.org"] },
      steps: ["npm ci", "npm test"],
    },
    lint: {
      name: "ESLint",
      image: "node:22",
      inputs: [
        "src/**",
        "tests/**",
        "eslint.config.mjs",
        "package.json",
        "package-lock.json",
        "tsconfig.json",
      ],
      reportWhenUnselected: "skipped",
      egress: { allow: ["registry.npmjs.org"] },
      steps: ["npm ci", "npm run lint"],
    },
    typecheck: {
      name: "Typecheck",
      image: "node:22",
      inputs: [
        "src/**",
        "tests/**",
        "package.json",
        "package-lock.json",
        "tsconfig.json",
        "next.config.ts",
        "drizzle.config.ts",
        "vitest.config.ts",
      ],
      reportWhenUnselected: "skipped",
      egress: { allow: ["registry.npmjs.org"] },
      steps: ["npm ci", "npm run typecheck"],
    },
    build: {
      name: "Production build",
      image: "node:22",
      inputs: ["**"],
      reportWhenUnselected: "skipped",
      // Fonts are self-hosted under src/fonts (no Google Fonts at build time).
      egress: { allow: ["registry.npmjs.org"] },
      env: {
        // Build-time placeholders only — not production secrets. `next build`
        // loads modules that read DATABASE_URL; runtime still asserts real secrets.
        NEXT_PUBLIC_SITE_URL: "https://what-worked.example",
        DATABASE_URL: "postgresql://ci:ci@127.0.0.1:5432/ci",
        ADMIN_PASSWORD: "ci-build-placeholder-not-production",
        SESSION_SECRET: "ci-build-session-secret-placeholder-32b",
      },
      steps: ["npm ci", "npm run build"],
    },
  },
});
