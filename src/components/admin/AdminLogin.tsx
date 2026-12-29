type Props = {
  error?: string;
};

export function AdminLogin({ error }: Props) {
  return (
    <div className="site-shell max-w-md py-16">
      <h1 className="brand-mark text-4xl">Admin</h1>
      <p className="mt-2 text-[var(--muted)]">
        Sign in with the shared admin password from the environment.
      </p>
      {error === "invalid" && (
        <p className="mt-3 text-[var(--danger)]">Invalid password.</p>
      )}
      {error === "rate" && (
        <p className="mt-3 text-[var(--danger)]">
          Too many sign-in attempts. Try again later.
        </p>
      )}
      <form action="/admin/login" className="mt-6 space-y-4" method="post">
        <label className="block text-sm">
          <span className="mb-1 block text-[var(--muted)]">Password</span>
          <input
            className="field"
            type="password"
            name="password"
            autoComplete="current-password"
            required
          />
        </label>
        <button type="submit" className="btn btn-primary">
          Sign in
        </button>
      </form>
    </div>
  );
}
