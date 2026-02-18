import styles from "./HomePageBody.module.css";

export const HomePageBody: React.FC = () => {
  return (
    <main className={styles.container}>
      <section className={styles.welcome}>
        <h1>Vitajte na Študentskom portáli</h1>
        <p>
          Tento portál poskytuje základné informácie pre návštevníkov a budúcich
          študentov. Po prihlásení získate prístup k študentským službám, ako sú
          zápis, rozvrh, známky a dokumenty.
        </p>
      </section>

      <section className={styles.info}>
        <h2>O portáli</h2>
        <p>
          Portál je navrhnutý tak, aby študentom poskytoval prehľad o ich
          štúdiu a súvisiacich procesoch. Poskytujeme tiež informácie o
          ubytovaní, financovaní štúdia a ďalších službách univerzity.
        </p>
        <p>
          Všetky údaje sú spracovávané v súlade s pravidlami ochrany osobných
          údajov (GDPR) a sú určené len pre oprávnených používateľov.
        </p>
      </section>

      <section className={styles.footer}>
        <p>
          © 2025 Technická univerzita v Košiciach. Všetky práva vyhradené.
        </p>
      </section>
    </main>
  );
};
