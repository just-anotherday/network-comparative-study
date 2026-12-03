import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import console from "node:console";
import { URL, fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../dist/", import.meta.url));
const denied =
  /BEGIN (?:OPENSSH |RSA |EC )?PRIVATE KEY|[\w.-]+@[\w.-]+:\/|(?:192\.168|10\.\d+|172\.(?:1[6-9]|2\d|3[01]))\.\d+\.\d+|(?:[\da-f]{2}:){5}[\da-f]{2}|\.pcapng\b|data\/raw\/|C:\\\\Users\\\\/i;
function check(dir) {
  for (const file of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, file.name),
      name = relative(root, path).replaceAll("\\", "/");
    if (file.isDirectory() && name === "assets") {
      check(path);
      continue;
    }
    if (
      !file.isFile() ||
      !/^(index\.html|assets\/[\w-]+\.(js|css))$/.test(name)
    )
      throw Error("Unexpected artifact: " + name);
    if (denied.test(readFileSync(path, "utf8")))
      throw Error("Review required for " + name);
  }
}
check(root);
console.log("Artifact inventory and privacy checks passed.");
