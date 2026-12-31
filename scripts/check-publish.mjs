import { execFileSync } from "node:child_process";
import { appendFileSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));

function runNpm(args) {
  const npmCli = process.env.npm_execpath;
  if (!npmCli) {
    throw new Error("请通过 npm 脚本运行本脚本。");
  }
  return execFileSync(process.execPath, [npmCli, ...args], {
    cwd: root,
    encoding: "utf8",
  });
}

function parseVersion(value) {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(value);
  if (!match) {
    throw new Error(`不支持的版本号：${value}`);
  }
  return match.slice(1).map(Number);
}

function compareVersions(left, right) {
  const a = parseVersion(left);
  const b = parseVersion(right);
  for (let index = 0; index < 3; index += 1) {
    if (a[index] !== b[index]) {
      return a[index] - b[index];
    }
  }
  return 0;
}

const rawVersions = JSON.parse(runNpm(["view", pkg.name, "versions", "--json"]));
const versions = Array.isArray(rawVersions) ? rawVersions : [rawVersions];
const latest = JSON.parse(runNpm(["view", pkg.name, "dist-tags.latest", "--json"]));
const exists = versions.includes(pkg.version);

if (!exists && compareVersions(pkg.version, latest) <= 0) {
  console.error(`package.json 版本 ${pkg.version} 不高于 npm latest ${latest}，拒绝发布。`);
  process.exit(1);
}

const publish = !exists;
console.log(publish ? `将发布版本 ${pkg.version}。` : `版本 ${pkg.version} 已发布，跳过发布。`);
if (process.env.GITHUB_OUTPUT) {
  appendFileSync(process.env.GITHUB_OUTPUT, `publish=${publish}\n`);
}
