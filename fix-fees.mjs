import mongoose from "mongoose";
import fs from "fs";
import path from "path";

// Lectura nativa de .env.local sin librerías externas
function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (fs.existsSync(envPath)) {
    const envFile = fs.readFileSync(envPath, "utf8");
    envFile.split("\n").forEach((line) => {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith("#") && trimmed.includes("=")) {
        const [key, ...values] = trimmed.split("=");
        const val = values.join("=").trim().replace(/^["']|["']$/g, "");
        process.env[key.trim()] = val;
      }
    });
  }
}

loadEnvLocal();

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error("❌ Error: No se encontró MONGODB_URI en .env.local");
  process.exit(1);
}

async function sanitizeFees() {
  try {
    console.log("🔄 Conectando a MongoDB Atlas...");
    await mongoose.connect(MONGODB_URI);

    const LedgerAccount = mongoose.connection.collection("ledgeraccounts");
    const JournalEntry = mongoose.connection.collection("journalentries");

    const feeAccounts = await LedgerAccount.find({
      accountType: { $in: ["FEE_REVENUE", "SYSTEM_FEES", "BLOCKCHAIN_GATEWAY"] },
    }).toArray();

    if (feeAccounts.length === 0) {
      console.log("⚠️ No se encontraron cuentas de comisiones.");
      process.exit(0);
    }

    for (const acc of feeAccounts) {
      const incoming = await JournalEntry.find({ toAccountId: acc._id }).toArray();
      const outgoing = await JournalEntry.find({ fromAccountId: acc._id }).toArray();

      let totalIn = 0;
      let totalOut = 0;

      incoming.forEach((e) => {
        totalIn += parseFloat(e.amount ? e.amount.toString() : "0");
      });

      outgoing.forEach((e) => {
        totalOut += parseFloat(e.amount ? e.amount.toString() : "0");
      });

      const realBalance = (totalIn - totalOut).toFixed(8);

      await LedgerAccount.updateOne(
        { _id: acc._id },
        { $set: { balance: mongoose.Types.Decimal128.fromString(realBalance) } }
      );

      console.log(`✅ Cuenta [${acc.accountType}] (${acc.currency}) corregida:`);
      console.log(`   Saldo anterior: ${acc.balance}`);
      console.log(`   Saldo real auditado: $${realBalance}`);
    }

    console.log("\n🎉 Saneamiento completado con éxito.");
    process.exit(0);
  } catch (error) {
    console.error("❌ Error ejecutando la corrección:", error);
    process.exit(1);
  }
}

sanitizeFees();
