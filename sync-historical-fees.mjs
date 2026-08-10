import mongoose from "mongoose";
import fs from "fs";
import path from "path";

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

async function syncOldFees() {
  try {
    console.log("🔄 Conectando a MongoDB Atlas...");
    await mongoose.connect(MONGODB_URI);

    const Transactions = mongoose.connection.collection("transactions");
    const JournalEntries = mongoose.connection.collection("journalentries");

    const withdrawals = await Transactions.find({ type: "WITHDRAWAL" }).toArray();

    console.log(`🔎 Auditando ${withdrawals.length} retiros registrados...`);

    for (const tx of withdrawals) {
      let feeVal = tx.fee ? parseFloat(tx.fee.toString()) : 0;

      // Si no tenía fee guardado en la transacción, se busca en JournalEntry
      if (!feeVal || feeVal === 0) {
        const feeJournal = await JournalEntries.findOne({
          transactionId: `${tx.txHash}-FEE`
        });

        if (feeJournal && feeJournal.amount) {
          feeVal = parseFloat(feeJournal.amount.toString());
        } else {
          // Fallback contable: 4.25% exacto para retiros históricos sin asiento
          const totalAmt = parseFloat(tx.amount ? tx.amount.toString() : "0");
          feeVal = totalAmt * 0.0425;
        }

        await Transactions.updateOne(
          { _id: tx._id },
          { $set: { fee: mongoose.Types.Decimal128.fromString(feeVal.toFixed(8)) } }
        );

        console.log(`✅ Retiro ID [${tx._id}] actualizado con comisión histórica de $${feeVal.toFixed(4)} (4.25%)`);
      }
    }

    console.log("\n🎉 Reconciliación de comisiones pasadas finalizada con éxito.");
    process.exit(0);
  } catch (err) {
    console.error("❌ Error reconciliando comisiones:", err);
    process.exit(1);
  }
}

syncOldFees();
