/**
 * Structured technical profile synced with Dividh Vijay's systems résumé.
 * Shared across AboutMe (home stack receipts), /about, and /resume so
 * skill labels, aliases, education, and certifications never drift.
 */

export interface SkillGroup {
  group: string;
  shortGroup: string;
  items: string[];
}

export interface Certification {
  title: string;
  issuer: string;
}

export const EDUCATION = {
  degree: "B.Tech in Computer Science and Engineering",
  institution: "BML Munjal University",
  period: "Aug 2023 – Present (Graduating 2027)",
  cgpa: "7.68 / 10.0",
};

export const SKILL_GROUPS: SkillGroup[] = [
  {
    group: "Languages",
    shortGroup: "Languages",
    items: ["Python", "Bash", "SQL", "JavaScript", "Java", "Go"],
  },
  {
    group: "Cloud & Infrastructure",
    shortGroup: "Cloud & Infra",
    items: ["Linux", "GCP", "Docker", "Docker Compose", "Git", "GitHub Actions"],
  },
  {
    group: "Observability & Reliability",
    shortGroup: "Observability",
    items: ["Prometheus", "Jaeger", "OpenTelemetry", "Langfuse", "Incident Response"],
  },
  {
    group: "Networking & Security",
    shortGroup: "Net & Security",
    items: ["TCP/IP", "DNS", "SSH", "CIDR Subnetting", "iptables/ufw", "Intrusion Detection"],
  },
  {
    group: "Backend & Data",
    shortGroup: "Backend & Data",
    items: ["FastAPI", "Node.js", "Express.js", "PostgreSQL", "Pydantic", "AsyncIO", "Prisma ORM"],
  },
  {
    group: "Core CS",
    shortGroup: "Core CS",
    items: ["Operating Systems", "Computer Networks", "DBMS", "DSA", "OOP"],
  },
];

/**
 * Stack aliases mapping display labels to case-file stack tokens
 * so receipt links resolve even when granularity differs (e.g. Docker Compose -> Docker).
 */
export const STACK_ALIASES: Record<string, string[]> = {
  "Docker Compose": ["Docker"],
  "Incident Response": ["Google ADK", "OpenTelemetry", "Prometheus"],
  "Intrusion Detection": ["iptables/ufw"],
  "GCP (Compute Engine, Vertex AI, IAM)": ["GCP"],
};

export const CERTIFICATIONS: Certification[] = [
  { title: "Introduction to Cybersecurity", issuer: "Cisco Networking Academy" },
  { title: "AI For Everyone", issuer: "DeepLearning.AI" },
];

export interface ProofRef {
  href: string;
  title: string;
}

export function buildProofIndex(
  works: { id: string; data: { title: string; stack: string[]; draft?: boolean } }[],
): Map<string, ProofRef> {
  const index = new Map<string, ProofRef>();
  for (const w of works) {
    if (w.data.draft) continue;
    for (const token of w.data.stack) {
      const key = token.toLowerCase();
      if (!index.has(key)) {
        index.set(key, { href: `/work/${w.id}`, title: w.data.title });
      }
    }
  }
  return index;
}

export function resolveProof(label: string, index: Map<string, ProofRef>): ProofRef | undefined {
  const direct = index.get(label.toLowerCase());
  if (direct) return direct;
  const aliases = STACK_ALIASES[label] ?? [];
  for (const alias of aliases) {
    const match = index.get(alias.toLowerCase());
    if (match) return match;
  }
  return undefined;
}
