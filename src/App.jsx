import React, { useEffect, useMemo, useRef, useState } from "react";

// ====== POMOĆNE ======
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const uid = (() => {
  let i = 1;
  return () => `${Date.now().toString(36)}-${i++}`;
})();
const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// ====== MOCK PODACI: 2 riječi po kapitlu (1–14) ======
// (Kemal: lako ćeš kasnije ubaciti kompletnu bazu preko modala "Dodati → Uvoz JSON".)
const BASE_SAMPLE = [
  { de: "die Herausforderung", bs: "izazov", syn: "die Aufgabe", expl_de: "Etwas, das schwierig ist und Einsatz erfordert.", expl_bs: "Nešto što je teško i traži zalaganje.", ex_de: "Die Prüfung war eine große Herausforderung.", ex_bs: "Ispit je bio veliki izazov." },
  { de: "die Gelegenheit", bs: "prilika", syn: "die Chance", expl_de: "Günstiger Zeitpunkt für etwas.", expl_bs: "Povoljan trenutak za nešto.", ex_de: "Nutze die Gelegenheit, Deutsch zu üben.", ex_bs: "Iskoristi priliku da vježbaš njemački." },
];
const SAMPLE_DATA = Array.from({ length: 14 }, (_, idx) => {
  const chapter = idx + 1;
  return BASE_SAMPLE.map((x, k) => ({ id: `k${chapter}-${String(k + 1).padStart(3, "0")}`, chapter, ...x }));
}).flat();

// ====== STORAGE KEYS ======
const LS_CARDS = "fc.cards"; // cijela baza (po potrebi)
const LS_PROGRESS = "fc.progress"; // statusi po kartici

// ====== UI ELEMENTI ======
function Pill({ children }) {
  return (
    <span className="inline-flex items-center rounded-full bg-gray-100 px-3 py-1 text-sm font-medium text-gray-800 shadow-sm">
      {children}
    </span>
  );
}

function PrimaryButton({ className = "", ...props }) {
  return (
    <button
      {...props}
      className={`rounded-2xl px-5 py-3 text-lg font-semibold shadow-md active:scale-[0.98] ${className}`}
    />
  );
}

function Modal({ open, onClose, children }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative w-full max-w-[420px] rounded-3xl bg-white p-4 shadow-xl">
        {children}
      </div>
    </div>
  );
}

function FlipCard({ card, flipped, onFlip, onWrong, onHalf }) {
  if (!card) return null;
  return (
    <div className="relative w-full max-w-[420px]">
      <div className="mx-auto aspect-square w-full [perspective:1000px]">
        <div
          className={`relative h-full w-full rounded-3xl border bg-white shadow-xl transition-transform duration-500 [transform-style:preserve-3d] ${
            flipped ? "[transform:rotateY(180deg)]" : ""
          }`}
        >
          {/* FRONT (DE) */}
          <div
            className="absolute inset-0 grid place-items-center p-6 [backface-visibility:hidden]"
            onClick={onFlip}
          >
            <div className="flex h-full w-full flex-col items-center justify-center">
              <div className="flex w-full items-center justify-between text-sm text-gray-500">
                <span> Pokušaji: {card.attempts ?? 0} </span>
                <span> Kapitel {card.chapter} </span>
              </div>
              <div className="mt-6 text-3xl font-extrabold">{card.de}</div>
              <div className="mt-3 text-base italic opacity-80">{card.expl_bs}</div>
              <div className="mt-4 text-base opacity-80 text-center">{card.ex_de}</div>
              {/* Bottom left controls */}
              <div className="pointer-events-auto absolute bottom-4 left-4 flex w-[55%] gap-3">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onWrong();
                  }}
                  className="flex-1 rounded-xl border bg-white/90 py-2 text-center text-lg font-semibold shadow hover:bg-red-50"
                >
                  ×
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onHalf();
                  }}
                  className="flex-1 rounded-xl border bg-white/90 py-2 text-center text-lg font-semibold shadow hover:bg-amber-50"
                >
                  1/2
                </button>
              </div>
            </div>
          </div>

          {/* BACK (BS) */}
          <div
            className="absolute inset-0 grid place-items-center p-6 [transform:rotateY(180deg)] [backface-visibility:hidden]"
            onClick={onFlip}
          >
            <div className="flex h-full w-full flex-col items-center justify-center">
              <div className="flex w-full items-center justify-between text-sm text-gray-500">
                <span> Pokušaji: {card.attempts ?? 0} </span>
                <span> Kapitel {card.chapter} </span>
              </div>
              <div className="mt-6 text-2xl font-bold">{card.bs}</div>
              {card.syn ? (
                <div className="mt-2 text-base">Sinonim: {card.syn}</div>
              ) : null}
              <div className="mt-3 text-base italic opacity-80">{card.expl_de}</div>
              <div className="mt-4 text-base opacity-80 text-center">{card.ex_bs}</div>
              <div className="pointer-events-auto absolute bottom-4 left-4 flex w-[55%] gap-3">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onWrong();
                  }}
                  className="flex-1 rounded-xl border bg-white/90 py-2 text-center text-lg font-semibold shadow hover:bg-red-50"
                >
                  ×
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onHalf();
                  }}
                  className="flex-1 rounded-xl border bg-white/90 py-2 text-center text-lg font-semibold shadow hover:bg-amber-50"
                >
                  1/2
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ====== APP ======
export default function App() {
  // --- baza
  const [cards, setCards] = useState(() => {
    const fromLs = localStorage.getItem(LS_CARDS);
    if (fromLs) {
      try {
        const parsed = JSON.parse(fromLs);
        return parsed;
      } catch {}
    }
    // inicijalizuj attempts
    return SAMPLE_DATA.map((c) => ({ ...c, attempts: 0 }));
  });

  // --- progress map (po kartici)
  const [progress, setProgress] = useState(() => {
    const raw = localStorage.getItem(LS_PROGRESS);
    return raw ? JSON.parse(raw) : {}; // { [id]: { learned: bool, wrong: n, half: n } }
  });

  useEffect(() => {
    localStorage.setItem(LS_CARDS, JSON.stringify(cards));
  }, [cards]);
  useEffect(() => {
    localStorage.setItem(LS_PROGRESS, JSON.stringify(progress));
  }, [progress]);

  // --- filter kapitla
  const [chapterFilter, setChapterFilter] = useState(0); // 0 = kompletno

  const filtered = useMemo(() => {
    return chapterFilter === 0 ? cards : cards.filter((c) => c.chapter === chapterFilter);
  }, [cards, chapterFilter]);

  // radni špil
  const [work, setWork] = useState(() => shuffle(SAMPLE_DATA.map((c) => ({ ...c }))));
  const [current, setCurrent] = useState(() => work[0] || null);
  const [flipped, setFlipped] = useState(false);
  const [pending, setPending] = useState(null); // 'know' | 'dont'
  const [stats, setStats] = useState({ right: 0, wrong: 0, half: 0 });

  useEffect(() => {
    const base = chapterFilter === 0 ? cards : cards.filter((c) => c.chapter === chapterFilter);
    const w = shuffle(base.map((c) => ({ ...c })));
    setWork(w);
    setCurrent(w[0] || null);
    setFlipped(false);
    setPending(null);
  }, [chapterFilter, cards]);

  const total = filtered.length;
  const learnedCount = Object.values(progress).filter((p) => p?.learned).length;
  const percent = total ? Math.round((learnedCount / total) * 100) : 0;

  const applyDecision = (decision) => {
    if (!current) return;
    setWork((w) => {
      const rest = w.slice(1);
      const cur = { ...current, attempts: (current.attempts || 0) + 1 };
      if (decision === "know") {
        // ukloni iz špila
        setStats((s) => ({ ...s, right: s.right + 1 }));
      } else if (decision === "dont") {
        // vrati na kraj
        rest.push(cur);
        setStats((s) => ({ ...s, wrong: s.wrong + 1 }));
      } else if (decision === "half") {
        rest.push(cur);
        setStats((s) => ({ ...s, half: s.half + 1 }));
      }
      setCurrent(rest[0] || null);
      setFlipped(false);
      setPending(null);
      return rest;
    });

    // upiši progress
    setProgress((p) => ({
      ...p,
      [current.id]: {
        learned: decision === "know" ? true : p[current.id]?.learned || false,
        wrong: (p[current.id]?.wrong || 0) + (decision === "dont" ? 1 : 0),
        half: (p[current.id]?.half || 0) + (decision === "half" ? 1 : 0),
      },
    }));
  };

  const onWrong = () => applyDecision("dont");
  const onHalf = () => applyDecision("half");

  // ====== MODAL DODATI ======
  const [openAdd, setOpenAdd] = useState(false);
  const [addTab, setAddTab] = useState("json"); // 'json' | 'manual'
  const [jsonText, setJsonText] = useState("");
  const [addChapter, setAddChapter] = useState(1);

  function normalizeKey(k) {
    if (!k) return k;
    const m = {
      germanword: "de",
      bosniantranslation: "bs",
      synonym: "syn",
      germanexplanation: "expl_de",
      bosnianexplanation: "expl_bs",
      examplesentence: "ex_de",
      exampletranslation: "ex_bs",
    };
    const kk = k.toLowerCase().replace(/\s+/g, "");
    return m[kk] || k;
  }

  const importJSON = () => {
    try {
      let text = jsonText.trim();
      if (!text) return;
      if (!text.startsWith("[") && text.includes("},{")) {
        text = `[${text}]`;
      }
      const raw = JSON.parse(text);
      const mapped = raw.map((it, i) => {
        const obj = {};
        for (const [k, v] of Object.entries(it)) obj[normalizeKey(k)] = v;
        return {
          id: `k${addChapter}-${String(Date.now() + i).slice(-6)}`,
          chapter: addChapter,
          de: obj.de || obj.germanWord || "",
          bs: obj.bs || obj.bosnianTranslation || "",
          syn: obj.syn || null,
          expl_de: obj.expl_de || "",
          expl_bs: obj.expl_bs || "",
          ex_de: obj.ex_de || "",
          ex_bs: obj.ex_bs || "",
          attempts: 0,
        };
      });
      setCards((prev) => [...prev, ...mapped]);
      setOpenAdd(false);
      setJsonText("");
      setChapterFilter(addChapter === 0 ? 0 : addChapter);
    } catch (e) {
      alert("Greška pri parsiranju JSON-a. Provjeri format.");
    }
  };

  const chapters = useMemo(() => [
    { value: 0, label: "Kompletno" },
    ...Array.from({ length: 14 }, (_, i) => ({ value: i + 1, label: `Kapitel ${i + 1}` })),
  ], []);

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-gray-50 to-white py-5">
      <div className="mx-auto flex w-full max-w-[420px] flex-col items-stretch px-4">
        {/* Gornja traka: naslov desno poravnat uz karticu? Ovde centriramo po kartici */}
        <div className="mb-2 flex items-center justify-between">
          <div className="text-3xl font-extrabold tracking-tight">Kartice</div>
          <div className="flex gap-2">
            <Pill>Tačnih: {stats.right}</Pill>
            <Pill>Netačnih: {stats.wrong}</Pill>
            <Pill>1/2: {stats.half}</Pill>
          </div>
        </div>

        {/* Napredak (debela cjevčica) */}
        <div className="relative mb-4 h-5 w-full overflow-hidden rounded-full bg-gray-200">
          <div className="h-full bg-green-500 transition-all" style={{ width: `${percent}%` }} />
          <div className="absolute inset-0 grid place-items-center text-[13px] font-semibold text-gray-800">{percent}%</div>
        </div>

        {/* Kontrole */}
        <div className="mb-4 flex items-center justify-between gap-2 rounded-2xl border bg-white p-3 shadow-sm">
          <select
            className="w-1/2 rounded-xl border bg-white px-3 py-2 text-base"
            value={chapterFilter}
            onChange={(e) => setChapterFilter(Number(e.target.value))}
          >
            {chapters.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
          <div className="text-sm text-gray-600">Napredak: {learnedCount}/{total} • Preostalo: {Math.max(total - learnedCount, 0)}</div>
          <div className="flex gap-2">
            <PrimaryButton className="bg-gray-100" onClick={() => {
              setWork((w) => shuffle(w));
              setCurrent((w) => (work[0] || null));
            }}>Mix</PrimaryButton>
            <PrimaryButton className="bg-gray-100" onClick={() => setOpenAdd(true)}>Dodati</PrimaryButton>
          </div>
        </div>

        {/* KARTICA */}
        <FlipCard
          card={current}
          flipped={flipped}
          onFlip={() => {
            if (pending) {
              applyDecision(pending);
            } else {
              setFlipped((f) => !f);
            }
          }}
          onWrong={() => applyDecision("dont")}
          onHalf={() => applyDecision("half")}
        />

        {/* DONJE DUGME */}
        <div className="mt-5 grid grid-cols-3 gap-3">
          <PrimaryButton
            className="bg-red-600 text-white"
            onClick={() => {
              setPending("dont");
              setFlipped(true);
            }}
          >
            Ne znam
          </PrimaryButton>
          <PrimaryButton className="bg-gray-200" onClick={() => setFlipped((f) => !f)}>
            Okreni
          </PrimaryButton>
          <PrimaryButton
            className="bg-green-600 text-white"
            onClick={() => {
              setPending("know");
              setFlipped(true);
            }}
          >
            Znam
          </PrimaryButton>
        </div>

        {/* MODAL: Dodati */}
        <Modal open={openAdd} onClose={() => setOpenAdd(false)}>
          <div className="mb-3 flex items-center justify-between">
            <div className="text-xl font-bold">Dodaj riječi</div>
            <button className="rounded-xl bg-gray-100 px-3 py-1" onClick={() => setOpenAdd(false)}>Zatvori</button>
          </div>

          <div className="mb-2 flex gap-2">
            <button
              onClick={() => setAddTab("json")}
              className={`flex-1 rounded-xl px-3 py-2 text-center text-sm font-semibold ${addTab === "json" ? "bg-gray-900 text-white" : "bg-gray-100"}`}
            >
              Uvoz JSON
            </button>
            <button
              onClick={() => setAddTab("manual")}
              className={`flex-1 rounded-xl px-3 py-2 text-center text-sm font-semibold ${addTab === "manual" ? "bg-gray-900 text-white" : "bg-gray-100"}`}
            >
              Ručni unos
            </button>
          </div>

          {/* Izbor kapitla */}
          <div className="mb-3">
            <label className="mb-1 block text-sm text-gray-700">Kapitel</label>
            <select
              className="w-full rounded-xl border bg-white px-3 py-2"
              value={addChapter}
              onChange={(e) => setAddChapter(Number(e.target.value))}
            >
              {Array.from({ length: 14 }, (_, i) => (
                <option key={i + 1} value={i + 1}>{`Kapitel ${i + 1}`}</option>
              ))}
            </select>
          </div>

          {addTab === "json" ? (
            <div>
              <label className="mb-1 block text-sm text-gray-700">Zalijepi JSON (mogu i objekti odvojeni zarezima bez uglastih zagrada)</label>
              <textarea
                className="h-44 w-full resize-vertical rounded-2xl border p-3 text-sm"
                placeholder="{\"germanWord\": \"...\", ...}, { ... }"
                value={jsonText}
                onChange={(e) => setJsonText(e.target.value)}
              />
              <div className="mt-3 flex justify-end">
                <PrimaryButton className="bg-green-600 text-white" onClick={importJSON}>
                  Pretvori & dodaj
                </PrimaryButton>
              </div>
            </div>
          ) : (
            <ManualAdd onAdd={(card) => {
              setCards((prev) => [...prev, { id: uid(), chapter: addChapter, attempts: 0, ...card }]);
              setOpenAdd(false);
            }} />
          )}
        </Modal>
      </div>
    </div>
  );
}

function ManualAdd({ onAdd }) {
  const [form, setForm] = useState({ de: "", bs: "", syn: "", expl_de: "", expl_bs: "", ex_de: "", ex_bs: "" });
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  return (
    <div className="space-y-2">
      {[
        ["de", "Njemačka riječ (DE)"],
        ["bs", "Prijevod (BS)"],
        ["syn", "Sinonim (DE)", true],
        ["expl_de", "Objašnjenje (DE)", true],
        ["expl_bs", "Objašnjenje (BS)", true],
        ["ex_de", "Primjer rečenice (DE)", true],
        ["ex_bs", "Primjer rečenice (BS)", true],
      ].map(([k, label]) => (
        <div key={k}>
          <label className="mb-1 block text-sm text-gray-700">{label}</label>
          <input
            className="w-full rounded-xl border px-3 py-2"
            value={form[k]}
            onChange={(e) => set(k, e.target.value)}
          />
        </div>
      ))}
      <div className="flex justify-end pt-2">
        <PrimaryButton className="bg-green-600 text-white" onClick={() => onAdd(form)}>Dodaj riječ</PrimaryButton>
      </div>
    </div>
  );
}
