import { writeFileSync } from "node:fs";

const token = process.env.GITHUB_TOKEN;
const login = process.env.GITHUB_LOGIN || "MuhSaider";

if (!token) {
  console.error("GITHUB_TOKEN is required");
  process.exit(1);
}

const query = `
  query ($login: String!) {
    user(login: $login) {
      repositories(privacy: PUBLIC, ownerAffiliations: OWNER) {
        totalCount
      }
      contributionsCollection {
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
            }
          }
        }
      }
    }
  }
`;

const response = await fetch("https://api.github.com/graphql", {
  method: "POST",
  headers: {
    Authorization: `bearer ${token}`,
    "Content-Type": "application/json",
    "User-Agent": "muhsaider-profile-stats",
  },
  body: JSON.stringify({ query, variables: { login } }),
});

const payload = await response.json();

if (!response.ok || payload.errors) {
  console.error(JSON.stringify(payload, null, 2));
  process.exit(1);
}

const user = payload.data.user;
const calendar = user.contributionsCollection.contributionCalendar;
const totalContributions = calendar.totalContributions;
const repoCount = user.repositories.totalCount;

const weeks = calendar.weeks.slice(-52);
const days = weeks.flatMap((week) => week.contributionDays);

let currentStreak = 0;
let cursor = days.length - 1;
if (cursor >= 0 && days[cursor].contributionCount === 0) cursor -= 1;
for (let i = cursor; i >= 0 && days[i].contributionCount > 0; i -= 1) {
  currentStreak += 1;
}

let longestStreak = 0;
let run = 0;
for (const day of days) {
  if (day.contributionCount > 0) {
    run += 1;
    longestStreak = Math.max(longestStreak, run);
  } else {
    run = 0;
  }
}

const palette = ["#E6E1D3", "#EFC3B5", "#E3937A", "#D6401F", "#A82F14"];
const colorFor = (count) => {
  if (count === 0) return palette[0];
  if (count <= 1) return palette[1];
  if (count <= 3) return palette[2];
  if (count <= 6) return palette[3];
  return palette[4];
};

const cell = 6;
const gap = 2;
let heatmap = "";
weeks.forEach((week, weekIndex) => {
  week.contributionDays.forEach((day, dayIndex) => {
    const x = 20 + weekIndex * (cell + gap);
    const y = 166 + dayIndex * (cell + gap);
    heatmap += `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" fill="${colorFor(day.contributionCount)}"/>`;
  });
});

const updated = new Intl.DateTimeFormat("id-ID", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
}).format(new Date());

const metric = (x, value, label) => `
    <text x="${x}" y="98" font-family="Georgia, 'Times New Roman', serif" font-size="42" fill="#14130F">${value}</text>
    <rect x="${x}" y="108" width="5" height="5" fill="#D6401F"/>
    <text x="${x + 11}" y="115" font-family="Consolas, 'Courier New', monospace" font-size="9" letter-spacing="1.4" fill="#6E6A60">${label}</text>`;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="280" viewBox="0 0 900 280" role="img" aria-label="Statistik GitHub MuhSaider">
  <rect width="900" height="280" fill="#F4F1E8"/>
  <rect x="0.5" y="0.5" width="899" height="279" fill="none" stroke="#D5D0C2"/>

  <rect width="900" height="34" fill="#14130F"/>
  <text x="20" y="22" font-family="Consolas, 'Courier New', monospace" font-size="10" letter-spacing="1.8" fill="#F4F1E8">STATISTIK / GITHUB</text>
  <text x="880" y="22" text-anchor="end" font-family="Consolas, 'Courier New', monospace" font-size="10" letter-spacing="1.8" fill="#F4F1E8">${updated}</text>

  ${metric(20, totalContributions, "KONTRIBUSI")}
  ${metric(240, repoCount, "REPOSITORI PUBLIK")}
  ${metric(460, currentStreak, "STREAK SAAT INI")}
  ${metric(680, longestStreak, "STREAK TERPANJANG")}

  <line x1="220" y1="54" x2="220" y2="126" stroke="#D5D0C2"/>
  <line x1="440" y1="54" x2="440" y2="126" stroke="#D5D0C2"/>
  <line x1="660" y1="54" x2="660" y2="126" stroke="#D5D0C2"/>

  <line x1="20" y1="142" x2="880" y2="142" stroke="#D5D0C2"/>

  ${heatmap}

  <text x="480" y="176" font-family="Consolas, 'Courier New', monospace" font-size="9" letter-spacing="1.4" fill="#6E6A60">AKTIVITAS 52 MINGGU TERAKHIR</text>
  <text x="480" y="200" font-family="Inter Tight, Segoe UI, Arial, sans-serif" font-size="12" fill="#6E6A60">Setiap kotak mewakili satu hari kontribusi.</text>
  <text x="480" y="220" font-family="Inter Tight, Segoe UI, Arial, sans-serif" font-size="12" fill="#8A8578">Diperbarui otomatis setiap hari lewat GitHub Actions.</text>

  <line x1="20" y1="244" x2="880" y2="244" stroke="#D5D0C2"/>
  <text x="20" y="264" font-family="Consolas, 'Courier New', monospace" font-size="9" letter-spacing="1.4" fill="#6E6A60">github.com/${login}</text>
</svg>
`;

writeFileSync(new URL("../assets/stats.svg", import.meta.url), svg, "utf8");
console.log(`stats.svg updated: ${totalContributions} contributions, ${repoCount} repos, ${currentStreak}/${longestStreak} streak`);
