// Run with Node and a GitHub CLI session from this repository's root.
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
const api = (...args) =>
  JSON.parse(execFileSync("gh", ["api", ...args], { encoding: "utf8" }));
const profile = api("users/laribdlp");
const { weeks, totalContributions } = api(
  "graphql",
  "-f",
  `query=query {
  user(login: "laribdlp") { contributionsCollection {
    contributionCalendar { totalContributions weeks { contributionDays { date contributionCount } } }
  } }
}`,
).data.user.contributionsCollection.contributionCalendar;
const days = weeks.flatMap((w) => w.contributionDays);
const active = days.filter((d) => d.contributionCount > 0).length;
if (
  days.reduce((n, d) => n + d.contributionCount, 0) !== totalContributions ||
  !Number.isInteger(profile.public_repos) ||
  !days.length
)
  throw Error("Dados incompletos do GitHub");
const br = (date) => date.split("-").reverse().join("/");
const end = br(days.at(-1).date);
const colors = ["#392852", "#88569f", "#b787ea", "#ddadff", "#ffb9da"];
const svg = [
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 273" width="960" height="273" font-family="DejaVu Sans, sans-serif">
<title>Atividade do GitHub de Larissa até ${end}</title>
<rect x="3" y="3" width="954" height="267" rx="20" fill="#211831" stroke="#966fbd" stroke-width="4"/>`,
];
function label(x, y, str, color = "#f3e6ff", size = 20) {
  svg.push(
    `<text x="${x}" y="${y}" font-size="${size}" font-weight="bold" fill="${color}">${str}</text>`,
  );
}
label(31, 48, totalContributions + " contribuições", "#f3cbff", 25);
label(369, 48, active + " dias ativos", "#f5ddff", 25);
label(625, 48, profile.public_repos + " repositórios públicos", "#ffc1de", 23);
for (const [i, week] of weeks.entries()) {
  for (const { date, contributionCount: n } of week.contributionDays) {
    const x = 31 + i * 17,
      y = 78 + new Date(date).getUTCDay() * 17;
    svg.push(
      `<rect x="${x}" y="${y}" width="14" height="14" rx="2" fill="${colors[Math.min(n, 4)]}"><title>${br(date)} • ${n}</title></rect>`,
    );
  }
}
label(31, 238, br(days[0].date) + " a " + end, "#d3c4e4", 18);
label(647, 238, "Menos", "#d3c4e4", 17);
colors.forEach((c, i) =>
  svg.push(
    `<rect x="${724 + i * 20}" y="224" width="16" height="16" fill="${c}" rx="2"/>`,
  ),
);
label(835, 238, "Mais", "#d3c4e4", 17);
svg.push("</svg>");
writeFileSync("assets/activity.svg", svg.join("\n") + "\n");
