// Bootstrap for the preview harness: its spawned processes can start with an
// unreadable cwd, which crashes npm/npx before Next.js ever runs. Launching
// node directly and chdir-ing here avoids any process.cwd() call from a
// broken directory.
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const PROJECT_DIR = fileURLToPath(new URL("..", import.meta.url));

process.chdir(PROJECT_DIR);
process.argv = [process.argv[0], "next", "dev", "-p", process.env.PORT ?? "3000"];

const require = createRequire(import.meta.url);
require(`${PROJECT_DIR}node_modules/next/dist/bin/next`);
