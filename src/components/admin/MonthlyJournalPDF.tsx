import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";

export type JournalVoucher = {
  voucher_number: number;
  voucher_date: string;
  description: string;
  lines: { account_number: string; account_name: string; debit: number; credit: number }[];
};

export type MonthlyJournalData = {
  label: string;
  periodStart: string;
  periodEnd: string;
  vouchers: JournalVoucher[];
};

const styles = StyleSheet.create({
  page: { padding: 32, fontSize: 9, color: "#111827" },
  title: { fontSize: 16, fontWeight: "bold", marginBottom: 2 },
  subtitle: { fontSize: 10, color: "#4b5563", marginBottom: 14 },
  voucher: { marginBottom: 12, borderBottom: 1, borderBottomColor: "#e5e7eb", paddingBottom: 6 },
  voucherHead: { flexDirection: "row", justifyContent: "space-between", marginBottom: 4 },
  bold: { fontWeight: "bold" },
  row: { flexDirection: "row", paddingVertical: 1 },
  cAcc: { width: "14%" },
  cName: { width: "46%" },
  cNum: { width: "20%", textAlign: "right" },
  totalRow: {
    flexDirection: "row",
    marginTop: 10,
    paddingTop: 6,
    borderTop: 1,
    borderTopColor: "#111827",
    fontWeight: "bold",
  },
  footer: { marginTop: 18, fontSize: 8, color: "#6b7280" },
});

const fmt = (n: number) =>
  n === 0 ? "–" : n.toLocaleString("sv-SE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function MonthlyJournalPDF({ journal }: { journal: MonthlyJournalData }) {
  const totalDebit = journal.vouchers.reduce(
    (s, v) => s + v.lines.reduce((a, l) => a + Number(l.debit || 0), 0),
    0,
  );
  const totalCredit = journal.vouchers.reduce(
    (s, v) => s + v.lines.reduce((a, l) => a + Number(l.credit || 0), 0),
    0,
  );

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>Verifikationsjournal – {journal.label}</Text>
        <Text style={styles.subtitle}>
          Period {journal.periodStart} – {journal.periodEnd} · {journal.vouchers.length} verifikat ·
          Genererad {new Date().toLocaleString("sv-SE")}
        </Text>

        {journal.vouchers.map((v) => {
          const d = v.lines.reduce((a, l) => a + Number(l.debit || 0), 0);
          const c = v.lines.reduce((a, l) => a + Number(l.credit || 0), 0);
          return (
            <View key={v.voucher_number} style={styles.voucher} wrap={false}>
              <View style={styles.voucherHead}>
                <Text style={styles.bold}>
                  V{v.voucher_number} · {v.voucher_date}
                </Text>
                <Text>{v.description}</Text>
              </View>
              <View style={styles.row}>
                <Text style={[styles.cAcc, styles.bold]}>Konto</Text>
                <Text style={[styles.cName, styles.bold]}>Benämning</Text>
                <Text style={[styles.cNum, styles.bold]}>Debet</Text>
                <Text style={[styles.cNum, styles.bold]}>Kredit</Text>
              </View>
              {v.lines.map((l, i) => (
                <View key={i} style={styles.row}>
                  <Text style={styles.cAcc}>{l.account_number}</Text>
                  <Text style={styles.cName}>{l.account_name}</Text>
                  <Text style={styles.cNum}>{fmt(Number(l.debit || 0))}</Text>
                  <Text style={styles.cNum}>{fmt(Number(l.credit || 0))}</Text>
                </View>
              ))}
              <View style={styles.row}>
                <Text style={styles.cAcc} />
                <Text style={[styles.cName, styles.bold]}>Summa verifikat</Text>
                <Text style={[styles.cNum, styles.bold]}>{fmt(d)}</Text>
                <Text style={[styles.cNum, styles.bold]}>{fmt(c)}</Text>
              </View>
            </View>
          );
        })}

        <View style={styles.totalRow}>
          <Text style={styles.cAcc} />
          <Text style={styles.cName}>TOTALT PERIODEN</Text>
          <Text style={styles.cNum}>{fmt(totalDebit)}</Text>
          <Text style={styles.cNum}>{fmt(totalCredit)}</Text>
        </View>

        <Text style={styles.footer}>
          {Math.abs(totalDebit - totalCredit) < 0.005
            ? "Perioden balanserar (debet = kredit)."
            : `OBS: differens ${fmt(Math.abs(totalDebit - totalCredit))} mellan debet och kredit.`}
        </Text>
      </Page>
    </Document>
  );
}
