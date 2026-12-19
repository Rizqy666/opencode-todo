import { addMcp, getExtensionsStatus, installSkillSh, type WorkshopAdvanced } from "@/lib/invoke";

export type PresetTier = "easy" | "medium" | "expert" | "superadvance";

type PresetSkill = { id: string; source: string; skillId: string };
type PresetMcp = { name: string; command?: string[] };

export type DevPreset = {
  id: PresetTier;
  label: string;
  description: string;
  mcp: PresetMcp[];
  skills: PresetSkill[];
};

const BASE_MCP: PresetMcp[] = [{ name: "codebase-memory-mcp" }, { name: "craft-anything" }];
const SEQUENTIAL_MCP: PresetMcp = {
  name: "sequential-thinking",
  command: ["npx", "-y", "@modelcontextprotocol/server-sequential-thinking"],
};
const MEMORY_MCP: PresetMcp = {
  name: "memory",
  command: ["npx", "-y", "@modelcontextprotocol/server-memory"],
};

const SKILL_CODE_REVIEW: PresetSkill = {
  id: "code-review",
  source: "mattpocock/skills",
  skillId: "code-review",
};
const SKILL_FIND_SKILLS: PresetSkill = {
  id: "find-skills",
  source: "vercel-labs/skills",
  skillId: "find-skills",
};
const SKILL_SYSTEMATIC_DEBUG: PresetSkill = {
  id: "systematic-debugging",
  source: "obra/superpowers",
  skillId: "systematic-debugging",
};
const SKILL_GIT_COMMIT: PresetSkill = {
  id: "git-commit",
  source: "github/awesome-copilot",
  skillId: "git-commit",
};
const SKILL_REFACTOR_PLAN: PresetSkill = {
  id: "request-refactor-plan",
  source: "mattpocock/skills",
  skillId: "request-refactor-plan",
};
const SKILL_WEBAPP_TESTING: PresetSkill = {
  id: "webapp-testing",
  source: "anthropics/skills",
  skillId: "webapp-testing",
};
const SKILL_SECURITY_AUDIT: PresetSkill = {
  id: "security-audit",
  source: "cloudflare/security-audit-skill",
  skillId: "security-audit",
};
const SKILL_DOC_WRITER: PresetSkill = {
  id: "documentation-writer",
  source: "github/awesome-copilot",
  skillId: "documentation-writer",
};
const SKILL_REQUEST_REVIEW: PresetSkill = {
  id: "requesting-code-review",
  source: "obra/superpowers",
  skillId: "requesting-code-review",
};
const SKILL_DEBUG_RECOVERY: PresetSkill = {
  id: "debugging-and-error-recovery",
  source: "addyosmani/agent-skills",
  skillId: "debugging-and-error-recovery",
};
const SKILL_GIT_WORKFLOW: PresetSkill = {
  id: "git-workflow-and-versioning",
  source: "addyosmani/agent-skills",
  skillId: "git-workflow-and-versioning",
};
const SKILL_SECURITY_HARDENING: PresetSkill = {
  id: "security-and-hardening",
  source: "addyosmani/agent-skills",
  skillId: "security-and-hardening",
};
const SKILL_DOC_ADR: PresetSkill = {
  id: "documentation-and-adrs",
  source: "addyosmani/agent-skills",
  skillId: "documentation-and-adrs",
};
const SKILL_GIT_GUARDRAILS: PresetSkill = {
  id: "git-guardrails-claude-code",
  source: "mattpocock/skills",
  skillId: "git-guardrails-claude-code",
};

const EASY_SKILLS = [SKILL_CODE_REVIEW, SKILL_FIND_SKILLS];
const MEDIUM_SKILLS = [
  ...EASY_SKILLS,
  SKILL_SYSTEMATIC_DEBUG,
  SKILL_GIT_COMMIT,
  SKILL_REFACTOR_PLAN,
];
const EXPERT_SKILLS = [
  ...MEDIUM_SKILLS,
  SKILL_WEBAPP_TESTING,
  SKILL_SECURITY_AUDIT,
  SKILL_DOC_WRITER,
  SKILL_REQUEST_REVIEW,
];
const SUPER_SKILLS = [
  ...EXPERT_SKILLS,
  SKILL_DEBUG_RECOVERY,
  SKILL_GIT_WORKFLOW,
  SKILL_SECURITY_HARDENING,
  SKILL_DOC_ADR,
  SKILL_GIT_GUARDRAILS,
];

export const DEV_PRESETS: DevPreset[] = [
  {
    id: "easy",
    label: "Easy",
    description: "Dasar: code review + pencarian skill, 2 MCP inti.",
    mcp: [...BASE_MCP],
    skills: EASY_SKILLS,
  },
  {
    id: "medium",
    label: "Medium",
    description: "Tambah debugging sistematis, git commit, rencana refactor, sequential-thinking.",
    mcp: [...BASE_MCP, SEQUENTIAL_MCP],
    skills: MEDIUM_SKILLS,
  },
  {
    id: "expert",
    label: "Expert",
    description: "Tambah testing web, audit keamanan, dokumentasi, memory MCP, code review silang.",
    mcp: [...BASE_MCP, SEQUENTIAL_MCP, MEMORY_MCP],
    skills: EXPERT_SKILLS,
  },
  {
    id: "superadvance",
    label: "Superadvance",
    description: "Paket lengkap: semua skill engineering + memory/sequential-thinking MCP.",
    mcp: [...BASE_MCP, SEQUENTIAL_MCP, MEMORY_MCP],
    skills: SUPER_SKILLS,
  },
];

export type PresetApplyResult = {
  advanced: WorkshopAdvanced;
  messages: string[];
};

export async function applyDevPreset(tier: PresetTier): Promise<PresetApplyResult> {
  const preset = DEV_PRESETS.find((item) => item.id === tier);
  if (!preset) throw new Error("preset tidak dikenal");
  const status = await getExtensionsStatus();
  const messages: string[] = [];
  const installedSkills: string[] = [];
  const installedMcp: string[] = [];

  for (const skill of preset.skills) {
    const exists = status.skills.some((item) => item.id === skill.id);
    if (exists) {
      installedSkills.push(skill.id);
      continue;
    }
    try {
      await installSkillSh(skill.source, skill.skillId);
      installedSkills.push(skill.id);
      messages.push(`+skill ${skill.id}`);
    } catch (err: unknown) {
      messages.push(`gagal skill ${skill.id}: ${String(err)}`);
    }
  }

  for (const server of preset.mcp) {
    const exists = status.mcp.some((item) => item.name === server.name);
    if (exists) {
      installedMcp.push(server.name);
      continue;
    }
    if (!server.command) continue;
    try {
      await addMcp({ name: server.name, command: server.command });
      installedMcp.push(server.name);
      messages.push(`+MCP ${server.name}`);
    } catch (err: unknown) {
      messages.push(`gagal MCP ${server.name}: ${String(err)}`);
    }
  }

  const accountPlugin = status.pluginConfig.find((entry) =>
    entry.package.toLowerCase().includes("opencode-multi-account"),
  );
  const plugins = accountPlugin ? [accountPlugin.package] : [];

  return {
    advanced: {
      mcp: installedMcp,
      skills: installedSkills,
      plugins,
      bundles: [],
      memoryProjects: [],
    },
    messages,
  };
}
