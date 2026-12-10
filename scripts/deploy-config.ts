// scripts/deploy-config.ts
/** The Vercel project name and team scope, pinned so deploy never targets another account or creates a new project (PS-07). */
export const vercelProject: string = 'first-week-home'
export const vercelScope: string = 'zynztehrs-projects'

export function deployArgs(project: string, scope: string): string[] {
  return ['deploy', './out', '--prod', '--yes', '--scope', scope, '--project', project]
}
