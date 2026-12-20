use crate::modules::extensions::bundles::{BundleMcp, BundleSkill, SkillBundle};

fn skill(skill_id: &str, source: &str) -> BundleSkill {
    BundleSkill {
        skill_id: skill_id.to_string(),
        source: source.to_string(),
    }
}

pub fn builtin_bundles() -> Vec<SkillBundle> {
    vec![
        SkillBundle {
            id: "caveman".to_string(),
            name: "Caveman".to_string(),
            description: "Jawaban terse ala caveman: semua substansi teknis tetap, kata basi dibuang. Hemat token output.".to_string(),
            builtin: true,
            skills: vec![
                skill("caveman", "juliusbrussee/caveman"),
                skill("caveman-commit", "juliusbrussee/caveman"),
            ],
            mcp: vec![],
            plugins: vec![],
        },
        SkillBundle {
            id: "ponytail".to_string(),
            name: "Ponytail".to_string(),
            description: "Gaya senior dev paling malas: kode paling sedikit yang benar-benar jalan, anti over-engineering, review fokus bug nyata.".to_string(),
            builtin: true,
            skills: vec![
                skill("ponytail", "dietrichgebert/ponytail"),
                skill("ponytail-review", "dietrichgebert/ponytail"),
            ],
            mcp: vec![],
            plugins: vec![],
        },
        SkillBundle {
            id: "hemat-token".to_string(),
            name: "Hemat Token".to_string(),
            description: "Kombinasi caveman + kompresi konteks untuk sesi panjang: output ringkas dan konteks dipadatkan.".to_string(),
            builtin: true,
            skills: vec![
                skill("caveman", "juliusbrussee/caveman"),
                skill("caveman-compress", "juliusbrussee/caveman"),
            ],
            mcp: vec![],
            plugins: vec![],
        },
        SkillBundle {
            id: "audit-aman".to_string(),
            name: "Audit Aman".to_string(),
            description: "Paket keamanan: audit keamanan, hardening, dan review silang sebelum merge.".to_string(),
            builtin: true,
            skills: vec![
                skill("security-audit", "cloudflare/security-audit-skill"),
                skill("security-and-hardening", "addyosmani/agent-skills"),
                skill("requesting-code-review", "obra/superpowers"),
            ],
            mcp: vec![],
            plugins: vec![],
        },
        SkillBundle {
            id: "berpikir-jelas".to_string(),
            name: "Berpikir Jelas".to_string(),
            description: "Urutkan logika dengan sequential-thinking + memori MCP, plus skill debugging sistematis dan rencana refactor.".to_string(),
            builtin: true,
            skills: vec![
                skill("systematic-debugging", "obra/superpowers"),
                skill("request-refactor-plan", "mattpocock/skills"),
            ],
            mcp: vec![
                BundleMcp {
                    name: "sequential-thinking".to_string(),
                    command: Some(vec![
                        "npx".to_string(),
                        "-y".to_string(),
                        "@modelcontextprotocol/server-sequential-thinking".to_string(),
                    ]),
                },
                BundleMcp {
                    name: "memory".to_string(),
                    command: Some(vec![
                        "npx".to_string(),
                        "-y".to_string(),
                        "@modelcontextprotocol/server-memory".to_string(),
                    ]),
                },
            ],
            plugins: vec![],
        },
        SkillBundle {
            id: "redteam".to_string(),
            name: "Red Team".to_string(),
            description: "Playbook pengujian keamanan ofensif untuk mode Brutal: recon, exploit/PoC, bukti, dan laporan temuan.".to_string(),
            builtin: true,
            skills: vec![skill("red-team", "builtin")],
            mcp: vec![],
            plugins: vec![],
        },
    ]
}
