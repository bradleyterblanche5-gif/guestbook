/** Label acceptance-test / WW-12 activity — never treat as genuine organic. */
export function isAcceptanceTestLabel(input: {
  agentName?: string | null;
  path?: string;
}): boolean {
  const name = (input.agentName || "").toLowerCase();
  if (/ww-?12|acceptance.?test|fixture.?test/.test(name)) return true;
  if ((input.path || "").includes("ww12_test=1")) return true;
  return false;
}
