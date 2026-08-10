import fs from "fs";
import path from "path";

const filesToInspect = [
  "src/components/dashboard/WalletSummary.tsx",
  "src/app/[lang]/dashboard/dashboard-client.tsx",
];

console.log("==================================================");
console.log("🔍 INSPECCIONANDO COMPONENTES DEL DASHBOARD");
console.log("==================================================\n");

filesToInspect.forEach((filePath) => {
  const fullPath = path.resolve(process.cwd(), filePath);
  console.log(`--- [ FILE: ${filePath} ] ---`);
  if (fs.existsSync(fullPath)) {
    console.log(fs.readFileSync(fullPath, "utf8"));
  } else {
    console.log(`❌ Archivo no encontrado: ${filePath}`);
  }
  console.log("\n" + "=".repeat(50) + "\n");
});
