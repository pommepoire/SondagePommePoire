import { useState, useEffect } from "react";
import { db } from "./firebase";
import { collection, addDoc, onSnapshot, serverTimestamp } from "firebase/firestore";

const SECRET_PATH = "/resultats-k9x2m7pq4w";

const CATEGORIES = [
  {
    key: "vol", icon: "✈️", title: "Vol", color: "#378add", bg: "#e6f1fb",
    fields: [
      { key: "num_vol", name: "Numéro de vol", hint: "ex : AF1234" },
      { key: "compagnie", name: "Compagnie aérienne", hint: "ex : Air France" },
      { key: "terminal_dep", name: "Terminal de départ", hint: "ex : Terminal 2E" },
      { key: "terminal_arr", name: "Terminal d'arrivée", hint: "" },
      { key: "aeroport_dep", name: "Aéroport de départ", hint: "ex : CDG, Orly" },
      { key: "aeroport_arr", name: "Aéroport d'arrivée", hint: "ex : KUL" },
      { key: "classe", name: "Classe", hint: "Économique, Business…" },
      { key: "siege", name: "Numéro de siège", hint: "ex : 24A" },
      { key: "bagages", name: "Bagages inclus", hint: "nb de valises autorisées" },
      { key: "escale", name: "Escale", hint: "ville et durée" },
      { key: "enregistrement", name: "Lien d'enregistrement", hint: "check-in en ligne" },
      { key: "num_resa", name: "N° de réservation", hint: "code PNR" },
    ]
  },
  {
    key: "hotel", icon: "🏨", title: "Hôtel", color: "#1d9e75", bg: "#e1f5ee",
    fields: [
      { key: "adresse", name: "Adresse complète", hint: "" },
      { key: "type_chambre", name: "Type de chambre", hint: "double, suite…" },
      { key: "nb_nuits", name: "Nombre de nuits", hint: "" },
      { key: "heure_checkin", name: "Heure de check-in", hint: "ex : 15h00" },
      { key: "heure_checkout", name: "Heure de check-out", hint: "ex : 12h00" },
      { key: "petit_dej", name: "Petit-déjeuner inclus", hint: "" },
      { key: "annulation", name: "Conditions d'annulation", hint: "date limite" },
      { key: "num_resa", name: "N° de réservation", hint: "" },
      { key: "parking", name: "Parking disponible", hint: "" },
      { key: "wifi", name: "Wifi inclus", hint: "" },
      { key: "num_chambre", name: "Numéro de chambre", hint: "" },
      { key: "contact", name: "Contact de l'hôtel", hint: "téléphone / email" },
    ]
  },
  {
    key: "transport", icon: "🚌", title: "Transport", color: "#ef9f27", bg: "#faeeda",
    fields: [
      { key: "type", name: "Type de transport", hint: "train, bus, ferry…" },
      { key: "compagnie", name: "Compagnie / Opérateur", hint: "ex : Renfe, Flixbus" },
      { key: "num_ligne", name: "Numéro de train/bus", hint: "ex : TGV 6201" },
      { key: "gare_dep", name: "Gare / Arrêt de départ", hint: "" },
      { key: "gare_arr", name: "Gare / Arrêt d'arrivée", hint: "" },
      { key: "quai", name: "Quai / Voie", hint: "" },
      { key: "classe", name: "Classe", hint: "1re, 2e classe…" },
      { key: "siege", name: "Numéro de siège", hint: "" },
      { key: "num_resa", name: "N° de réservation", hint: "" },
      { key: "bagages", name: "Franchise bagage", hint: "" },
    ]
  },
  {
    key: "activite", icon: "🎭", title: "Activité", color: "#d4537e", bg: "#fbeaf0",
    fields: [
      { key: "lieu", name: "Lieu / Adresse", hint: "" },
      { key: "duree", name: "Durée", hint: "ex : 2h30" },
      { key: "nb_personnes", name: "Nombre de participants", hint: "" },
      { key: "guide", name: "Avec guide inclus", hint: "visite guidée ou libre" },
      { key: "point_rdv", name: "Point de rendez-vous", hint: "" },
      { key: "num_resa", name: "N° de réservation", hint: "" },
      { key: "contact", name: "Contact organisateur", hint: "" },
      { key: "materiel", name: "Matériel nécessaire", hint: "tenue, équipement…" },
      { key: "age_min", name: "Âge minimum requis", hint: "" },
      { key: "annulation", name: "Conditions d'annulation", hint: "" },
    ]
  },
  {
    key: "restaurant", icon: "🍽️", title: "Restaurant", color: "#9b59b6", bg: "#f5eafb",
    fields: [
      { key: "adresse", name: "Adresse", hint: "" },
      { key: "nb_couverts", name: "Nombre de couverts", hint: "" },
      { key: "num_resa", name: "N° de réservation", hint: "" },
      { key: "contact", name: "Téléphone du restaurant", hint: "" },
      { key: "type_cuisine", name: "Type de cuisine", hint: "japonais, français…" },
      { key: "budget", name: "Budget estimé / personne", hint: "" },
      { key: "dress_code", name: "Dress code", hint: "" },
      { key: "acces", name: "Accès / Transport", hint: "comment y aller" },
      { key: "allergies", name: "Allergies / régimes", hint: "à signaler au resto" },
    ]
  },
];

export default function App() {
  const isResultsPage = window.location.pathname === SECRET_PATH;
  return isResultsPage ? <ResultsPage /> : <SurveyPage />;
}

function SurveyPage() {
  const [name, setName] = useState("");
  const [selected, setSelected] = useState(() => {
    const s = {};
    CATEGORIES.forEach(c => { s[c.key] = new Set(); });
    return s;
  });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [totalResponses, setTotalResponses] = useState(0);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "survey_responses"), snap => {
      setTotalResponses(snap.docs.length);
    });
    return unsub;
  }, []);

  function toggle(catKey, fieldKey) {
    if (submitted) return;
    setSelected(prev => {
      const ns = { ...prev, [catKey]: new Set(prev[catKey]) };
      ns[catKey].has(fieldKey) ? ns[catKey].delete(fieldKey) : ns[catKey].add(fieldKey);
      return ns;
    });
  }

  const totalSelected = CATEGORIES.reduce((sum, c) => sum + selected[c.key].size, 0);

  async function handleSubmit() {
    if (totalSelected === 0) return;
    setLoading(true);
    const data = { name: name.trim() || "Anonyme", createdAt: serverTimestamp() };
    CATEGORIES.forEach(cat => { data[cat.key] = [...selected[cat.key]]; });
    await addDoc(collection(db, "survey_responses"), data);
    setSubmitted(true);
    setLoading(false);
  }

  const s = styles;

  if (submitted) return (
    <div style={s.page}>
      <div style={s.container}>
        <div style={s.header}>
          <div style={{ fontSize: 36, marginBottom: 8 }}>✈️</div>
          <div style={s.headerTitle}>Sondage Pommepoire</div>
        </div>
        <div style={{ background: "#e1f5ee", borderRadius: 14, padding: "40px 24px", textAlign: "center" }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>🎉</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: "#0f6e56", marginBottom: 10 }}>
            Merci {name || ""} !
          </div>
          <div style={{ fontSize: 15, color: "#1d9e75", lineHeight: 1.6 }}>
            Tes réponses ont bien été enregistrées.<br />
            Les résultats seront analysés par Sid-Ahmed.
          </div>
        </div>
        <div style={s.footer}>Pommepoire · Sondage interne</div>
      </div>
    </div>
  );

  return (
    <div style={s.page}>
      <div style={s.container}>
        <div style={s.header}>
          <div style={{ fontSize: 36, marginBottom: 8 }}>✈️</div>
          <div style={s.headerTitle}>Sondage Pommepoire</div>
          <div style={s.headerSub}>Aide-nous à concevoir le meilleur formulaire de réservation !</div>
          {totalResponses > 0 && (
            <div style={s.badge}>{totalResponses} réponse{totalResponses > 1 ? "s" : ""} déjà reçue{totalResponses > 1 ? "s" : ""}</div>
          )}
        </div>

        <div style={s.intro}>
          Pour chaque catégorie, coche les informations que tu trouves <strong>utiles à avoir dans une app de voyage</strong>. Pas de bonne ou mauvaise réponse !
        </div>

        <div style={s.fieldGroup}>
          <label style={s.label}>Ton prénom (facultatif)</label>
          <input style={s.input} placeholder="ex : Marie" value={name} onChange={e => setName(e.target.value)} />
        </div>

        {CATEGORIES.map(cat => (
          <div key={cat.key} style={s.catBlock}>
            <div style={{ ...s.catHeader, borderLeft: `4px solid ${cat.color}`, background: cat.bg }}>
              <span style={{ fontSize: 22 }}>{cat.icon}</span>
              <span style={{ fontSize: 16, fontWeight: 700, flex: 1, color: cat.color }}>{cat.title}</span>
              <span style={{ background: cat.color, color: "white", fontSize: 11, borderRadius: 99, padding: "2px 10px", fontWeight: 600 }}>
                {selected[cat.key].size} / {cat.fields.length}
              </span>
            </div>
            <div style={s.fieldsGrid}>
              {cat.fields.map(field => {
                const checked = selected[cat.key].has(field.key);
                return (
                  <div key={field.key} onClick={() => toggle(cat.key, field.key)}
                    style={{ ...s.fieldItem, ...(checked ? { borderColor: cat.color, borderWidth: 1.5, background: cat.bg } : {}) }}>
                    <div style={{ ...s.checkbox, ...(checked ? { background: cat.color, borderColor: cat.color } : {}) }}>
                      {checked && <svg width="10" height="8" viewBox="0 0 10 8"><path d="M1 4l3 3 5-6" stroke="white" strokeWidth="1.5" fill="none" strokeLinecap="round" /></svg>}
                    </div>
                    <div>
                      <div style={{ fontSize: 13, color: checked ? cat.color : "#222", fontWeight: checked ? 600 : 400, lineHeight: 1.4 }}>{field.name}</div>
                      {field.hint && <div style={{ fontSize: 11, color: "#999", marginTop: 2 }}>{field.hint}</div>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}

        <button onClick={handleSubmit} disabled={loading || totalSelected === 0}
          style={{ ...s.submitBtn, opacity: totalSelected === 0 ? 0.5 : 1 }}>
          {loading ? "Envoi…" : `Envoyer mes réponses (${totalSelected} sélection${totalSelected > 1 ? "s" : ""})`}
        </button>
        <div style={s.footer}>Pommepoire · Sondage interne</div>
      </div>
    </div>
  );
}

function ResultsPage() {
  const [responses, setResponses] = useState([]);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "survey_responses"), snap => {
      setResponses(snap.docs.map(d => d.data()));
    });
    return unsub;
  }, []);

  const counts = {};
  CATEGORIES.forEach(cat => {
    counts[cat.key] = {};
    cat.fields.forEach(f => {
      counts[cat.key][f.key] = responses.filter(r => r[cat.key]?.includes(f.key)).length;
    });
  });

  const s = styles;

  return (
    <div style={s.page}>
      <div style={s.container}>
        <div style={s.header}>
          <div style={{ fontSize: 36, marginBottom: 8 }}>📊</div>
          <div style={s.headerTitle}>Résultats du sondage</div>
          <div style={s.headerSub}>{responses.length} réponse{responses.length > 1 ? "s" : ""} reçue{responses.length > 1 ? "s" : ""}</div>
          {responses.length > 0 && (
            <div style={{ ...s.badge, marginTop: 8 }}>
              Répondants : {responses.map(r => r.name || "Anonyme").join(", ")}
            </div>
          )}
        </div>

        {responses.length === 0 ? (
          <div style={{ textAlign: "center", padding: "40px 0", color: "#888", fontSize: 15 }}>
            Aucune réponse pour le moment.<br />
            <span style={{ fontSize: 13, color: "#aaa" }}>Partagez le lien du sondage !</span>
          </div>
        ) : (
          CATEGORIES.map(cat => {
            const sorted = [...cat.fields]
              .map(f => ({ ...f, count: counts[cat.key][f.key] || 0 }))
              .sort((a, b) => b.count - a.count);
            const max = Math.max(...sorted.map(f => f.count), 1);
            return (
              <div key={cat.key} style={{ ...s.catBlock, marginBottom: 16 }}>
                <div style={{ ...s.catHeader, borderLeft: `4px solid ${cat.color}`, background: cat.bg }}>
                  <span style={{ fontSize: 22 }}>{cat.icon}</span>
                  <span style={{ fontSize: 16, fontWeight: 700, color: cat.color }}>{cat.title}</span>
                </div>
                <div style={{ padding: "14px 16px" }}>
                  {sorted.map(f => (
                    <div key={f.key} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 9 }}>
                      <div style={{ fontSize: 13, color: f.count > 0 ? "#222" : "#bbb", width: 160, flexShrink: 0, fontWeight: f.count === max && f.count > 0 ? 600 : 400 }}>{f.name}</div>
                      <div style={{ flex: 1, height: 8, background: "#f0f0f0", borderRadius: 99, overflow: "hidden" }}>
                        <div style={{ height: "100%", borderRadius: 99, background: cat.color, width: `${(f.count / max) * 100}%`, transition: "width 0.5s", opacity: f.count === 0 ? 0 : 1 }}></div>
                      </div>
                      <div style={{ fontSize: 13, fontWeight: f.count === max && f.count > 0 ? 700 : 400, color: f.count > 0 ? cat.color : "#ccc", width: 28, textAlign: "right" }}>{f.count}</div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })
        )}
        <div style={s.footer}>Page privée · Pommepoire</div>
      </div>
    </div>
  );
}

const styles = {
  page: { minHeight: "100vh", background: "#f5f5f5", padding: "20px 16px 40px" },
  container: { maxWidth: 560, margin: "0 auto" },
  header: { background: "#1a6bb5", borderRadius: 16, padding: "28px 24px 24px", color: "white", textAlign: "center", marginBottom: 20 },
  headerTitle: { fontSize: 22, fontWeight: 700, marginBottom: 6 },
  headerSub: { fontSize: 14, opacity: 0.85, lineHeight: 1.5 },
  badge: { display: "inline-block", marginTop: 10, background: "rgba(255,255,255,0.2)", borderRadius: 99, padding: "4px 14px", fontSize: 12 },
  intro: { background: "#fff", borderRadius: 12, padding: "14px 16px", fontSize: 14, color: "#444", lineHeight: 1.7, marginBottom: 16, border: "0.5px solid #e8e8e8" },
  fieldGroup: { marginBottom: 16 },
  label: { display: "block", fontSize: 13, fontWeight: 600, color: "#555", marginBottom: 6 },
  input: { width: "100%", padding: "11px 14px", border: "1px solid #ddd", borderRadius: 10, fontSize: 15, background: "#fff", boxSizing: "border-box" },
  catBlock: { background: "#fff", borderRadius: 14, marginBottom: 14, overflow: "hidden", border: "0.5px solid #e8e8e8" },
  catHeader: { display: "flex", alignItems: "center", gap: 10, padding: "13px 16px" },
  fieldsGrid: { padding: "12px 14px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 },
  fieldItem: { display: "flex", alignItems: "flex-start", gap: 9, padding: "10px 10px", borderRadius: 8, border: "0.5px solid #e0e0e0", cursor: "pointer", background: "#fafafa" },
  checkbox: { width: 18, height: 18, borderRadius: 4, border: "1.5px solid #ccc", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: 1 },
  submitBtn: { width: "100%", padding: 14, background: "#1a6bb5", border: "none", borderRadius: 12, color: "white", fontSize: 15, fontWeight: 700, cursor: "pointer", marginTop: 8, marginBottom: 24 },
  footer: { textAlign: "center", fontSize: 12, color: "#aaa", marginTop: 24 },
};
