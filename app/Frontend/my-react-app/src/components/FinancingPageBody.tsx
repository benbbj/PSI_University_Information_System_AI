import { useEffect, useState } from "react";
import { useAuth } from "../AuthContextx";
import styles from "./FinancingPageBody.module.css";
import type { Invoice } from "../types/Finance";

export const FinancingPageBody = () => {
  const auth = useAuth();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [iban] = useState<string>("SK9781800000007000084912");
  const [bic] = useState<string>("SPSRSKBA");
  const [variableSymbol] = useState<string>("2022000710");
  const [selectedQr, setSelectedQr] = useState<string | null>(null);

  useEffect(() => {
    // Fetch actual student charges from backend
    const studentId = auth.user?.studentId;
    if (!studentId) return;

    const token = localStorage.getItem("token");
    // Log whether we have a token (length only) so we can debug 403s without printing secrets
    console.log("[Financing] token present:", token ? token.length : 0);
    fetch(`http://localhost:8080/api/finance/student/${studentId}/charges`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      credentials: 'include', // include cookie token as fallback if server uses HttpOnly cookie
    })
      .then((r) => {
        if (!r.ok) {
          console.error("Finance fetch failed", r.status, r.statusText);
          r.text().then((t) => console.error("Finance response body:", t));
          // surface empty list on errors so UI doesn't break
          return [] as any;
        }
        return r.json();
      })
      .then((data) => {
        if (!Array.isArray(data)) return;
        const mapped = data.map((c: any, idx: number) => {
          const status = c.status === "paid" ? "Paid" : c.status === "pending" ? "Pending" : "Overdue";
          const amount = Number(c.amount);
          const qr = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${iban}|${amount}EUR`;
          return {
            id: idx + 1,
            title: c.feeType ? c.feeType.name : (c.description || "Charge"),
            amount,
            dueDate: c.dueDate || (c.createdAt ? c.createdAt.split('T')[0] : ""),
            paidDate: c.status === "paid" ? (c.paidAt ? c.paidAt.split('T')[0] : undefined) : undefined,
            status,
            variableSymbol: c.variableSymbol || variableSymbol,
            qrCodeUrl: qr,
            raw: c,
          } as any;
        });
        setInvoices(mapped);
      })
      .catch((err) => {
        console.error("Failed to load finance charges", err);
        // fallback to sample data if backend unavailable
      });
  }, [/* run once */ auth.user?.studentId]);

  return (
    <div className={styles.container}>
      <h2>💰 Finančné informácie</h2>

      {/* Payment details */}
      <section className={styles.cardSection}>
        <h3>🏦 Údaje pre platbu</h3>
        <div className={styles.paymentInfo}>
          <p><strong>IBAN:</strong> {iban}</p>
          <p><strong>BIC/SWIFT:</strong> {bic}</p>
          <p><strong>Variabilný symbol:</strong> {variableSymbol}</p>
        </div>
        <p className={styles.instructions}>
          Platby prosím realizujte prevodom na uvedený účet. Ako variabilný symbol používajte svoj osobný VS. 
          Po prijatí platby bude stav aktualizovaný automaticky.
        </p>
      </section>

      {/* Invoice List */}
      <section className={styles.cardSection}>
        <h3>📜 Prehľad platieb</h3>
        {invoices.length === 0 ? (
          <p>Načítavam údaje o faktúrach...</p>
        ) : (
          <div className={styles.invoiceList}>
            {invoices.map((inv) => (
              <div key={inv.id} className={styles.invoiceCard}>
                <div className={styles.invoiceDetails}>
                  <h4>{inv.title}</h4>
                  <p><strong>Suma:</strong> {inv.amount} €</p>
                  <p><strong>Splatnosť:</strong> {inv.dueDate}</p>
                  {inv.paidDate && (
                    <p><strong>Dátum úhrady:</strong> {inv.paidDate}</p>
                  )}
                  <p>
                    <strong>Status:</strong>{" "}
                    <span
                      className={
                        inv.status === "Paid"
                          ? styles.paid
                          : inv.status === "Pending"
                          ? styles.pending
                          : styles.overdue
                      }
                    >
                      {inv.status === "Paid"
                        ? "Uhradené"
                        : inv.status === "Pending"
                        ? "Čaká na úhradu"
                        : "Po splatnosti"}
                    </span>
                  </p>
                  <p><strong>VS:</strong> {inv.variableSymbol}</p>
                </div>

                {/* QR code */}
                <div className={styles.qrWrapper}>
                  <img
                    src={inv.qrCodeUrl}
                    alt="QR Code"
                    onClick={() => setSelectedQr(inv.qrCodeUrl)}
                  />
                  {inv.status === "Pending" && (
                    <button
                      className={styles.payButton}
                      onClick={() => alert(`Platba ${inv.amount} € odoslaná.`)}
                    >
                      Zaplatiť teraz
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Enlarged QR Modal */}
      {selectedQr && (
        <div
          className={styles.qrModalOverlay}
          onClick={() => setSelectedQr(null)}
        >
          <div className={styles.qrModal}>
            <img src={selectedQr} alt="QR Enlarged" />
          </div>
        </div>
      )}
    </div>
  );
};
