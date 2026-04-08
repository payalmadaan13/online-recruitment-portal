export function calculateSkillMatch(requiredSkills: string[], candidateSkills: string[]): number {
  if (!requiredSkills.length) {
    return 0;
  }

  const requiredSet = new Set(requiredSkills.map((s) => s.toLowerCase().trim()));
  const candidateSet = new Set(candidateSkills.map((s) => s.toLowerCase().trim()));

  let matched = 0;
  for (const skill of requiredSet) {
    if (candidateSet.has(skill)) {
      matched += 1;
    }
  }

  return Math.round((matched / requiredSet.size) * 100);
}
