export function assertFixturesAllowed(): void {
  const allow = process.env.DANA_ALLOW_FIXTURES === "true";
  if (process.env.NODE_ENV === "production" && !allow) {
    console.error(
      "[fixtures] Refusing to run in NODE_ENV=production without DANA_ALLOW_FIXTURES=true",
    );
    process.exit(1);
  }
}
