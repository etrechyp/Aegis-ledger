import fs from "fs";
import path from "path";

const filePath = "src/components/dashboard/WalletTab.tsx";
const fullPath = path.resolve(process.cwd(), filePath);

console.log(`--- [ FILE: ${filePath} ] ---`);
if (fs.existsSync(fullPath)) {
  console.log(fs.readFileSync(fullPath, "utf8"));
} else {
  console.log(`❌ Archivo no encontrado: ${filePath}`);
}
