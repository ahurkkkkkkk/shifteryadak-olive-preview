// Author: @mabae / ahura
"use client";

import styles from "./invoice.module.css";

export default function PrintButton() {
  return (
    <button className={styles.printButton} type="button" onClick={() => window.print()}>
      چاپ فاکتور
    </button>
  );
}
