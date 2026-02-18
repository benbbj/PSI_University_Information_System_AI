import { useEffect, useState } from "react";
import styles from "./HomePageLogged.module.css";
import { useAuth } from "../AuthContextx";

interface SystemUpdate {
  id: string;
  version: string;
  description: string;
  dateReleased: string;
  isVisible: boolean;
}

interface Actuality {
  id: string;
  title: string;
  content: string;
  target: string;
  datePublished: string;
  isActive: boolean;
}

interface ClassInfo {
  subject: string;
  time: string;
  location: string;
  lecturer: string;
}

interface TermInfo {
  name: string;
  date: string;
  type: "Exam" | "Deadline" | "Project";
}

export const HomePageLogged = () => {
  const { user } = useAuth();

  const [systemUpdates, setSystemUpdates] = useState<SystemUpdate[]>([]);
  const [actualities, setActualities] = useState<Actuality[]>([]);
  const [nextClass, setNextClass] = useState<ClassInfo | null>(null);
  const [upcomingTerms, setUpcomingTerms] = useState<TermInfo[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      const userRole = user?.role || 'student';
      const target = userRole === 'admin' ? 'both' : userRole;

      const systemUpdatesResponse = await fetch('http://localhost:8080/admin/system-update', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (systemUpdatesResponse.ok) {
        const data = await systemUpdatesResponse.json();
        setSystemUpdates(data.slice(0, 3));
      }

      const actualitiesResponse = await fetch(`http://localhost:8080/admin/actuality?target=${target}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (actualitiesResponse.ok) {
        const data = await actualitiesResponse.json();
        setActualities(data.slice(0, 4));
      }
      // Determine next class and upcoming assigned terms for the current user
      const tryEndpoints = async (urls: string[]) => {
        const authHeaders: HeadersInit | undefined = token ? { Authorization: `Bearer ${token}` } : undefined;
        for (const url of urls) {
          try {
            const res = await fetch(url, {
              headers: authHeaders,
            });
            if (!res.ok) continue;
            const json = await res.json();
            if (Array.isArray(json) && json.length > 0) return json;
            // Some endpoints may return an object with a `data` array
            if (json && Array.isArray(json.data) && json.data.length > 0) return json.data;
          } catch (e) {
            // ignore and try next
          }
        }
        return [];
      };

      // Fetch next class via new student endpoint
      const authHeaders: HeadersInit | undefined = token ? { Authorization: `Bearer ${token}` } : undefined;
      let scheduleUnits: any[] = [];
      try {
        if (user?.studentId) {
          const r = await fetch(`http://localhost:8080/api/students/me/next-class`, { headers: authHeaders });
          if (r.ok) {
            const data = await r.json();
            if (data && Object.keys(data).length > 0) {
              // convert single DTO into an array-like for existing parsing
              scheduleUnits = [{ startTime: data.start, dayOfWeek: data.dayOfWeek, room: { name: data.room }, teacher: { name: data.teacher }, subject: { name: data.subject }, scheduleUnitId: data.scheduleUnitId }];
            }
          }
        }
      } catch (e) {
      }

      // Helper to compute next occurrence for a schedule unit
      const now = new Date();
      const dayNameToIndex = (d: string) => {
        if (!d) return -1;
        const x = d.toString().toLowerCase();
        if (x.startsWith('mon') || x === 'monday') return 1;
        if (x.startsWith('tue') || x === 'tuesday') return 2;
        if (x.startsWith('wed') || x === 'wednesday') return 3;
        if (x.startsWith('thu') || x === 'thursday') return 4;
        if (x.startsWith('fri') || x === 'friday') return 5;
        if (x.startsWith('sat') || x === 'saturday') return 6;
        if (x.startsWith('sun') || x === 'sunday') return 0;
        // If backend sends numeric weekday
        const n = parseInt(x, 10);
        if (!isNaN(n) && n >= 0 && n <= 6) return n;
        return -1;
      };

      const parseStartDate = (unit: any) => {
        // Prefer ISO startTime if present
        if (unit.startTime) {
          const parsed = new Date(unit.startTime);
          if (!isNaN(parsed.getTime()) && unit.startTime.includes('-')) return parsed;
        }
        // If dayOfWeek and startTime (time-only) provided, compute next date for that weekday
        if (unit.dayOfWeek && unit.startTime) {
          const weekday = dayNameToIndex(unit.dayOfWeek);
          if (weekday >= 0) {
            const timeParts = unit.startTime.split(':').map((s: string) => parseInt(s, 10));
            const candidate = new Date(now);
            // set to the next weekday
            const daysAhead = (weekday + 7 - candidate.getDay()) % 7;
            candidate.setDate(candidate.getDate() + daysAhead);
            if (timeParts.length >= 1) candidate.setHours(timeParts[0]);
            if (timeParts.length >= 2) candidate.setMinutes(timeParts[1]);
            candidate.setSeconds(0);
            if (candidate < now) candidate.setDate(candidate.getDate() + 7);
            return candidate;
          }
        }
        return null;
      };

      let nearestUnit: any = null;
      let nearestDiff = Number.POSITIVE_INFINITY;
      for (const u of scheduleUnits) {
        const start = parseStartDate(u);
        if (!start) continue;
        const diff = start.getTime() - now.getTime();
        if (diff >= 0 && diff < nearestDiff) {
          nearestDiff = diff;
          nearestUnit = { unit: u, start };
        }
      }

      if (nearestUnit) {
        setNextClass({
          subject: nearestUnit.unit.subject?.name || nearestUnit.unit.courseName || 'Predmet',
          time: `${nearestUnit.start.toLocaleString('sk-SK')}`,
          location: nearestUnit.unit.room?.name || nearestUnit.unit.location || 'TBA',
          lecturer: nearestUnit.unit.teacher?.name || nearestUnit.unit.lecturer || '',
        });
      } else {
        setNextClass(null);
      }

      // Fetch nearest final term via new student endpoint
      console.debug('HomePage: token present length=', token ? token.length : 0);
      const upcoming: TermInfo[] = [];
      try {
        if (user?.studentId) {
          const r2 = await fetch(`http://localhost:8080/api/students/me/next-final-term`, { headers: authHeaders });
          if (r2.ok) {
            const t = await r2.json();
            if (t && Object.keys(t).length > 0) {
              // t.examDate is ISO yyyy-MM-dd and t.startTime is HH:mm(:ss)
              const dt = t.examDate ? (t.startTime ? new Date(`${t.examDate}T${t.startTime}`) : new Date(t.examDate)) : null;
              if (dt && !isNaN(dt.getTime()) && dt.getTime() >= now.getTime()) {
                upcoming.push({ name: t.subject || 'Termín', date: dt.toISOString().slice(0,10), type: 'Exam' });
              }
            }
          }
        }
      } catch (e) {
        // fallback: probe older endpoints
        const terms = await tryEndpoints([
          `http://localhost:8080/api/students/me/final-terms`,
          `http://localhost:8080/api/final-exam-terms/student/${user?.studentId}`,
        ]);
        for (const t of terms) {
          const d = t.date || t.termDate || t.start || t.datetime || t.examDate;
          const parsed = d ? new Date(d) : null;
          if (parsed && !isNaN(parsed.getTime()) && parsed.getTime() >= now.getTime()) {
            upcoming.push({ name: t.name || t.subjectName || 'Termín', date: parsed.toISOString().slice(0,10), type: t.type || 'Exam' });
          }
        }
      }
      // sort by soonest
      upcoming.sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime());
      setUpcomingTerms(upcoming.slice(0,5));

    } catch (error) {
      console.error('Error fetching homepage data:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.homeContainer}>
      <div className={styles.welcomeBanner}>
        <h1>Vitajte späť, {user?.username || "Student"} 👋</h1>
        <p className={styles.subText}>Váš akademický portál pre všetko na TUKE.</p>
      </div>

      <div className={styles.sectionsGrid}>
        <section className={`${styles.cardSection} ${styles.classCard}`}>
          <h2>📅 Nasledujúca hodina</h2>
          {loading ? (
            <p>Načítavam...</p>
          ) : nextClass ? (
            <div className={styles.classDetails}>
              <p><strong>Predmet:</strong> {nextClass.subject}</p>
              <p><strong>Čas:</strong> {nextClass.time}</p>
              <p><strong>Miestnosť:</strong> {nextClass.location}</p>
              <p><strong>Vyučujúci:</strong> {nextClass.lecturer}</p>
            </div>
          ) : (
            <p>Žiadne nasledujúce hodiny</p>
          )}
        </section>

        <section className={`${styles.cardSection} ${styles.termCard}`}>
          <h2>🧾 Nadchádzajúce termíny</h2>
          {loading ? (
            <p>Načítavam...</p>
          ) : upcomingTerms.length === 0 ? (
            <p>Žiadne nadchádzajúce termíny</p>
          ) : (
            <ul className={styles.termList}>
              {upcomingTerms.map((term, i) => (
                <li key={i} className={styles.termItem}>
                  <div>
                    <strong>{term.name}</strong>
                    <span className={styles.termType}>
                      {term.type === "Exam"
                        ? "🧠 Skúška"
                        : term.type === "Deadline"
                        ? "📎 Deadline"
                        : "💻 Projekt"}
                    </span>
                  </div>
                  <span className={styles.termDate}>
                    {new Date(term.date).toLocaleDateString('sk-SK')}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={`${styles.cardSection} ${styles.updatesCard}`}>
          <h2>🔧 Systémové aktualizácie</h2>
          <div className={styles.updatesList}>
            {loading ? (
              <p>Načítavam aktualizácie...</p>
            ) : systemUpdates.length === 0 ? (
              <p>Žiadne systémové aktualizácie</p>
            ) : (
              systemUpdates.map((update) => (
                <div key={update.id} className={styles.updateCard}>
                  <h3>Verzia {update.version}</h3>
                  <span className={styles.updateDate}>
                    {new Date(update.dateReleased).toLocaleDateString('sk-SK')}
                  </span>
                  <p>{update.description}</p>
                </div>
              ))
            )}
          </div>
        </section>

        <section className={`${styles.cardSection} ${styles.actualitiesCard}`}>
          <h2>📢 Aktuality</h2>
          <div className={styles.updatesList}>
            {loading ? (
              <p>Načítavam aktuality...</p>
            ) : actualities.length === 0 ? (
              <p>Žiadne aktuality</p>
            ) : (
              actualities.map((actuality) => (
                <div key={actuality.id} className={styles.actualityCard}>
                  <h3>{actuality.title}</h3>
                  <span className={styles.updateDate}>
                    {new Date(actuality.datePublished).toLocaleDateString('sk-SK')}
                  </span>
                  <p>{actuality.content}</p>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
