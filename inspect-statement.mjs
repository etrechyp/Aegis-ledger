import fs from "fs";
import path from "path";

const filesToInspect = [
  "src/app/api/wallet/transactions/route.ts",
  "src/components/dashboard/HistoryTable.tsx",
  "src/models/Ledger.ts",
  "src/lib/ledger.ts",
];

console.log("==================================================");
console.log("🔍 INSPECCIONANDO COMPONENTES DEL ESTADO DE CUENTA");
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
