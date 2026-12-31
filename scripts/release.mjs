import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [kind, ...flags] = process.argv.slice(2);
const allowed = new Set(["patch", "minor", "major"]);

if (!allowed.has(kind)) {
  console.error("用法：npm run release -- patch|minor|major [--dry-run]");
  process.exit(1);
}

const unknown = flags.filter((flag) => flag !== "--dry-run");
if (unknown.length > 0) {
  console.error(`未知参数：${unknown.join(" ")}`);
  process.exit(1);
}

const dryRun = flags.includes("--dry-run");

function git(args, inherit = false) {
  const output = execFileSync("git", args, {
    cwd: root,
    encoding: "utf8",
    stdio: inherit ? "inherit" : "pipe",
  });
  return inherit ? "" : output.trim();
}

function runNpmScript(name) {
  const npmCli = process.env.npm_execpath;
  if (!npmCli) {
    throw new Error("请通过 npm 脚本运行本脚本。");
  }
  execFileSync(process.execPath, [npmCli, "run", name], {
    cwd: root,
    stdio: "inherit",
  });
}

function bumpVersion(current, level) {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(current);
  if (!match) {
    throw new Error(`当前版本不是 x.y.z 格式：${current}`);
  }
  let [major, minor, patch] = match.slice(1).map(Number);
  if (level === "major") {
    major += 1;
    minor = 0;
    patch = 0;
  } else if (level === "minor") {
    minor += 1;
    patch = 0;
  } else {
    patch += 1;
  }
  return `${major}.${minor}.${patch}`;
}

try {
  if (git(["status", "--porcelain"])) {
    throw new Error("工作区不干净，请先提交现有改动。");
  }
  if (git(["branch", "--show-current"]) !== "main") {
    throw new Error("只能在 main 分支上准备发布。");
  }

  runNpmScript("test");
  runNpmScript("check");

  const packagePath = path.join(root, "package.json");
  const pkg = JSON.parse(readFileSync(packagePath, "utf8"));
  const nextVersion = bumpVersion(pkg.version, kind);

  if (dryRun) {
    console.log(`将版本从 ${pkg.version} 升级到 ${nextVersion}（dry run，不写入）。`);
    process.exit(0);
  }

  pkg.version = nextVersion;
  writeFileSync(packagePath, `${JSON.stringify(pkg, null, 2)}\n`);
  git(["add", "package.json"]);
  git(["commit", "-m", `chore: 发布 v${nextVersion}`], true);
  console.log(`\n已创建发布提交：chore: 发布 v${nextVersion}`);
  console.log("尚未推送。请运行：git push origin main");
  console.log("推送后 GitHub Actions 会自动测试并发布到 npm。");
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}
