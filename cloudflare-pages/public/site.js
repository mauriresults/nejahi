"use strict";
const $ = (id) => document.getElementById(id);
let fr = false;
try {
  fr = localStorage.lang === "fr";
  document.documentElement.classList.toggle(
    "dark",
    localStorage.theme === "dark",
  );
} catch {}
const tr = (a, b) => (fr ? b : a),
  esc = (x) =>
    String(x ?? "").replace(/[<>&"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
const norm = (n) =>
  String(n)
    .trim()
    .replace(/[٠-٩۰-۹]/g, (c) => String(c.charCodeAt(0) % 16));
const nameOf = (x) => esc(fr ? x.fr : x.ar);
const field = (s, h) => "<label>" + s + h + "</label>";
const row = (a, b) =>
  '<div class="row"><span>' + a + '</span><b dir="auto">' + b + "</b></div>";
function dropdown(id, items, v) {
  return (
    '<select id="' +
    id +
    '">' +
    items
      .map(
        ([k, l]) =>
          '<option value="' +
          esc(k) +
          '" ' +
          (String(v) === String(k) ? "selected" : "") +
          ">" +
          l +
          "</option>",
      )
      .join("") +
    "</select>"
  );
}
const card = (h) => '<div class="card">' + h + "</div>";
const message = (s) => card('<p class="warning">' + s + "</p>");
const btn = (s) => '<button class="primary">' + s + "</button>";
const pages = {
  search: ["البحث", "Recherche"],
  stats: ["الإحصائيات", "Statistiques"],
  top: ["الأوائل", "Palmarès"],
  calc: ["حاسبة المعدل", "Moyenne"],
  books: ["الدروس", "Livres"],
  privacy: ["الخصوصية", "Confidentialité"],
};
let exams = [],
  year = "",
  exam,
  centres = [],
  op = 0,
  view = "";
async function data(url) {
  for (let i = 0; i < 2; i++) {
    const controller = new AbortController(),
      timer = setTimeout(() => controller.abort(), 9000);
    try {
      const r = await fetch("/" + url, {
        signal: controller.signal,
        cache: "no-cache",
      });
      if (!r.ok) throw Error("HTTP");
      return await r.json();
    } catch (e) {
      if (i) throw e;
    } finally {
      clearTimeout(timer);
    }
  }
}
function retry(node, fn) {
  node.innerHTML =
    message(
      tr(
        "تعذّر تحميل البيانات. تحقّق من اتصالك وحاول مجددًا.",
        "Chargement impossible. Vérifiez votre connexion.",
      ),
    ) + btn(tr("إعادة المحاولة", "Réessayer"));
  node.querySelector("button").onclick = fn;
}
function render() {
  op++;
  view = location.hash.slice(1);
  if (!Object.hasOwn(pages, view)) view = "search";
  document.documentElement.lang = tr("ar", "fr");
  document.documentElement.dir = tr("rtl", "ltr");
  $("lang").textContent = tr("FR", "عربي");
  $("menu").innerHTML = Object.keys(pages)
    .slice(0, 5)
    .map(
      (k) =>
        '<a class="' +
        (k === view ? "active" : "") +
        '" href="#' +
        k +
        '">' +
        tr(...pages[k]) +
        "</a>",
    )
    .join("");
  $("intro").innerHTML =
    "<small>" +
    tr("موريتانيا · المسابقات الوطنية", "Mauritanie · Examens nationaux") +
    "</small><h1>" +
    (view === "search"
      ? tr("ابحث عن نتيجتك", "Consultez votre résultat")
      : tr(...pages[view])) +
    "</h1>";
  $("priv").textContent = tr(...pages.privacy);
  $("old").textContent = tr(
    "الموقع الأصلي والخدمات الإضافية",
    "Site initial et autres services",
  );
  $("note").textContent = tr(
    "خدمة مستقلة. المرجع النهائي هو الإعلان الرسمي للجهة المنظمة.",
    "Service indépendant. Seule la publication officielle fait foi.",
  );
  $("answer").innerHTML = "";
  if (view === "calc") return calculator();
  if (view === "books") return books();
  if (view === "privacy") {
    $("box").innerHTML =
      "<p>" +
      tr(
        "تُعرض بيانات مختصرة من النتائج المنشورة. يحمّل المتصفح ملفًا عامًا لمجموعة أرقام أو لمركز، ثم يبحث داخله على جهازك. هذه الملفات قابلة للتنزيل ولا تحتوي على أسماء أو تواريخ ميلاد. لا تنشر صورة النتيجة دون إذن. نحفظ اللغة والمظهر محليًا. قد يحتفظ مزوّد الاستضافة بسجلات الطلبات.",
        "Le navigateur consulte localement un fichier public de résultats par groupe ou centre, sans noms ni dates de naissance. Les fichiers sont téléchargeables. Ne partagez pas de résultat sans autorisation. La langue et le thème sont enregistrés localement. L’hébergeur peut conserver des journaux techniques.",
      ) +
      '</p><a href="https://mauri-results.vercel.app/about">' +
      tr("التواصل والتصحيح", "Contact et corrections") +
      "</a>";
    return;
  }
  if (!exams.length) return retry($("box"), start);
  const years = [...new Set(exams.map((x) => x.year))].sort().reverse();
  if (!years.includes(year)) year = years[0];
  const list = exams.filter((x) => x.year === year);
  if (!list.includes(exam)) exam = list[0];
  $("box").innerHTML =
    '<div class="tabs">' +
    years
      .map(
        (y) =>
          '<button type="button" data-year="' +
          esc(y) +
          '" class="' +
          (year === y ? "selected" : "") +
          '">' +
          esc(y) +
          "</button>",
      )
      .join("") +
    "</div>" +
    field(
      tr("المسابقة", "Examen"),
      dropdown(
        "exam",
        list.map((x) => [x.id, nameOf(x)]),
        exam.id,
      ),
    ) +
    '<div class="counter">' +
    exam.count.toLocaleString("fr-FR") +
    tr(" مترشحًا", " candidats") +
    '</div><div id="body"></div>';
  document.querySelectorAll("[data-year]").forEach(
    (b) =>
      (b.onclick = () => {
        year = b.dataset.year;
        render();
      }),
  );
  $("exam").onchange = (e) => {
    exam = list.find((x) => x.id === e.target.value);
    render();
  };
  if (view === "search") return form();
  const scoreLabel = exam.centre
    ? tr("المجموع", "Total")
    : tr("المعدل", "Moyenne");
  if (view === "top") {
    $("body").innerHTML =
      '<h2 class="space">' +
      tr("أعلى الدرجات المنشورة", "Meilleurs scores publiés") +
      "</h2>" +
      exam.top
        .map(([id, s, p], i) =>
          row(
            i +
              1 +
              " · " +
              tr("رقم ", "N° ") +
              id +
              (exam.centre ? " · " + tr("المركز ", "Centre ") + (p + 1) : ""),
            esc(s),
          ),
        )
        .join("") +
      (exam.centre ? '<p id="ct" class="muted"></p>' : "");
    if (exam.centre) {
      const token = op;
      data("d/" + exam.id + "/centres.json")
        .then((a) => {
          if (token === op)
            $("body").innerHTML =
              '<h2 class="space">' +
              tr("أعلى المجاميع", "Meilleurs totaux") +
              "</h2>" +
              exam.top
                .map(([id, s, p], i) =>
                  row(
                    i +
                      1 +
                      " · " +
                      esc(a[p].join(" / ")) +
                      " · " +
                      tr("رقم ", "N° ") +
                      id,
                    esc(s),
                  ),
                )
                .join("");
        })
        .catch(() => {
          if (token === op) retry($("body"), render);
        });
    }
    return;
  }
  $("body").innerHTML =
    '<div class="grid"><div class="metric">' +
    tr("المترشحون", "Candidats") +
    "<strong>" +
    exam.count.toLocaleString("fr-FR") +
    '</strong></div><div class="metric">' +
    tr("أعلى درجة", "Maximum") +
    "<strong>" +
    esc(exam.top[0]?.[1] ?? "—") +
    "</strong></div></div>" +
    (exam.known
      ? row(tr("الناجحون المؤكدون", "Admis confirmés"), exam.passed) +
        row(
          tr("نسبة النجاح المؤكدة", "Taux confirmé"),
          ((100 * exam.passed) / exam.count).toFixed(2) + "%",
        ) +
        (exam.known < exam.count
          ? row(
              tr("دون قرار واضح", "Décision inconnue"),
              exam.count - exam.known,
            )
          : "")
      : "") +
    row(tr("نوع الدرجة", "Barème"), scoreLabel);
}
async function form() {
  const n = op;
  $("body").innerHTML =
    '<form id="lookup"><div id="location"></div>' +
    field(
      tr("رقم المترشح", "Numéro du candidat"),
      '<input id="num" dir="ltr" inputmode="numeric" maxlength="20" autocomplete="off" placeholder="12345" required>',
    ) +
    btn(tr("عرض النتيجة", "Afficher le résultat")) +
    "</form>";
  const f = $("lookup"),
    submit = f.querySelector("button");
  f.onsubmit = (e) => e.preventDefault();
  if (exam.centre) {
    submit.disabled = true;
    $("location").textContent = tr(
      "جارٍ تحميل المراكز…",
      "Chargement des centres…",
    );
    try {
      const a = await data("d/" + exam.id + "/centres.json");
      if (n !== op) return;
      centres = a;
    } catch {
      if (n === op) retry($("body"), render);
      return;
    }
    const set = new Set(centres.map((x) => x[0]));
    const choose = (id, items) =>
      dropdown(id, [["", tr("اختر…", "Choisir…")], ...items], "").replace(
        "<select ",
        "<select required ",
      );
    $("location").innerHTML =
      '<div class="grid loc">' +
      field(
        tr("الولاية", "Wilaya"),
        choose(
          "w",
          [...set].map((w) => [w, esc(w)]),
        ),
      ) +
      '<div id="mg"></div></div><div id="zn"></div>';
    const setCentre = () => {
      if (!$("m").value) {
        $("zn").innerHTML = "";
        return;
      }
      $("zn").innerHTML = field(
        tr("المركز", "Centre"),
        choose(
          "centre",
          centres
            .map((x, i) => [i, ...x])
            .filter(([, w, m]) => w === $("w").value && m === $("m").value)
            .map(([i, , , z]) => [i, esc(z)]),
        ),
      );
    };
    const setM = () => {
      $("zn").innerHTML = "";
      if (!$("w").value) {
        $("mg").innerHTML = "";
        return;
      }
      $("mg").innerHTML = field(
        tr("المقاطعة", "Moughataa"),
        choose(
          "m",
          [
            ...new Set(
              centres.filter((x) => x[0] === $("w").value).map((x) => x[1]),
            ),
          ].map((x) => [x, esc(x)]),
        ),
      );
      $("m").onchange = setCentre;
      setCentre();
    };
    $("w").onchange = setM;
    setM();
    submit.disabled = false;
  }
  let rev = 0;
  f.oninput = () => {
    rev++;
    $("answer").innerHTML = "";
    submit.disabled = false;
  };
  f.onsubmit = async (e) => {
    e.preventDefault();
    const num = norm($("num").value),
      a = $("answer"),
      ticket = ++rev;
    if (!/^\d+$/.test(num) || !Number.isSafeInteger(+num)) {
      a.innerHTML = message(
        tr("أدخل رقمًا صحيحًا", "Saisissez un numéro valide"),
      );
      return;
    }
    if (exam.centre && !$("centre")?.value) {
      a.innerHTML = message(
        tr(
          "اختر الولاية والمقاطعة والمركز أولًا.",
          "Choisissez la wilaya, la moughataa et le centre.",
        ),
      );
      return;
    }
    const p = exam.centre ? +$("centre").value : +num % 256;
    submit.disabled = true;
    a.textContent = tr("جارٍ البحث…", "Recherche…");
    try {
      const rows = await data("d/" + exam.id + "/" + p + ".json");
      if (n !== op || ticket !== rev) return;
      const found = rows.filter((x) => x[0] === +num);
      if (!found.length)
        a.innerHTML = message(
          tr(
            "لم نجد هذا الرقم. راجع السنة والمسابقة والمركز.",
            "Aucun résultat. Vérifiez l’année, l’examen et le centre.",
          ),
        );
      else if (found.length > 1) {
        const choices = [...new Set(found.map((x) => x[5]?.trim()))];
        if (choices.every(Boolean) && choices.length === found.length) {
          a.innerHTML = card(
            "<h2>" +
              tr(
                "الرقم مكرر، اختر المركز",
                "Numéro en double, choisissez le centre",
              ) +
              "</h2>" +
              choices
                .map(
                  (s, i) =>
                    '<button type="button" class="space" data-pick="' +
                    i +
                    '">' +
                    esc(s) +
                    "</button>",
                )
                .join(""),
          );
          a.querySelectorAll("button").forEach(
            (b) =>
              (b.onclick = () => {
                show(found[+b.dataset.pick], p);
                a.focus();
                a.scrollIntoView({ block: "nearest" });
              }),
          );
        } else if (
          choices.length === 1 &&
          choices[0] &&
          found[0][1] !== "" &&
          found[0][1] != null &&
          found[0][2] &&
          found.every((x) => [1, 2, 4].every((i) => x[i] === found[0][i]))
        ) {
          const common = found[0].slice();
          common[3] = null;
          show(
            common,
            p,
            tr(
              "الرقم مكرر في المركز نفسه. المعدل والقرار متطابقان، وتعذّر تحديد الرتبة. راجع القائمة الرسمية.",
              "Numéro répété dans ce centre. La moyenne et la décision sont identiques. Vérifiez le rang sur la liste officielle.",
            ),
          );
        } else
          a.innerHTML = message(
            tr(
              "أكثر من سجل لهذا الرقم. لا يمكن تحديد النتيجة بأمان. راجع القائمة الرسمية.",
              "Numéro ambigu. Consultez la liste officielle.",
            ),
          );
      } else show(found[0], p);
      a.focus({ preventScroll: true });
      a.scrollIntoView({ block: "nearest" });
    } catch {
      if (n === op && ticket === rev) retry(a, () => f.requestSubmit());
    } finally {
      if (ticket === rev) submit.disabled = false;
    }
  };
}
function show([id, s, d, r, t, z], p, notice = "") {
  const labels = fr
    ? [
        "",
        "Admis",
        "Ajourné",
        "Absent",
        "Session complémentaire",
        "Annulation / élimination",
      ]
    : ["", "ناجح", "راسب", "غائب", "دورة تكميلية", "إلغاء أو إقصاء"];
  $("answer").innerHTML = card(
    (notice ? '<p class="warning">' + esc(notice) + "</p>" : "") +
      '<div class="row"><h2>' +
      nameOf(exam) +
      " · " +
      exam.year +
      "</h2>" +
      (d ? '<span class="pill">' + labels[d] + "</span>" : "") +
      "</div>" +
      row(tr("رقم المترشح", "N° candidat"), id) +
      (exam.centre
        ? row(tr("المركز", "Centre"), esc(centres[p].join(" / ")))
        : z
          ? row(tr("المركز", "Centre"), esc(z))
          : "") +
      (t ? row(tr("الشعبة", "Série"), esc(t)) : "") +
      row(
        exam.centre ? tr("المجموع", "Total") : tr("المعدل", "Moyenne"),
        '<span class="score">' + esc(s ?? "—") + "</span>",
      ) +
      (!d && !exam.centre
        ? '<p class="warning">' +
          tr(
            "القرار غير واضح في المصدر. راجع القائمة الرسمية.",
            "Décision illisible dans la source. Consultez la liste officielle.",
          ) +
          "</p>"
        : "") +
      (r ? row(tr("الرتبة", "Rang"), r) : "") +
      '<button class="space noprint" id="print">' +
      tr("طباعة / حفظ PDF", "Imprimer / PDF") +
      "</button>",
  );
  $("print").onclick = () => window.print();
}
const TRACKS = {
  SN: {
    label: "شعبة العلوم الطبيعية",
    short: "Bac D",
    subjects: [
      ["العلوم الطبيعية", 8],
      ["الفيزياء والكيمياء", 7],
      ["الرياضيات", 6],
      ["العربية", 3],
      ["الفرنسية", 3],
      ["الإنجليزية", 2],
      ["التربية الإسلامية", 2],
      ["الرياضة البدنية", 1],
    ],
  },
  M: {
    label: "شعبة الرياضيات",
    short: "Bac C",
    subjects: [
      ["الرياضيات", 9],
      ["الفيزياء والكيمياء", 8],
      ["العلوم الطبيعية", 4],
      ["العربية", 3],
      ["الفرنسية", 3],
      ["الإنجليزية", 2],
      ["التربية الإسلامية", 2],
      ["الرياضة البدنية", 1],
    ],
  },
  LO: {
    label: "شعبة الآداب العصرية",
    short: "Bac A",
    subjects: [
      ["العربية", 6],
      ["الفلسفة", 6],
      ["الفرنسية", 6],
      ["التاريخ والجغرافيا", 5],
      ["الإنجليزية", 4],
      ["الرياضيات", 2],
      ["التربية الإسلامية", 2],
      ["الرياضة البدنية", 1],
    ],
  },
  LM: {
    label: "شعبة الآداب الأصلية",
    short: "Bac O",
    subjects: [
      ["التشريع الإسلامي", 7],
      ["العربية", 7],
      ["الفكر الإسلامي", 6],
      ["التاريخ والجغرافيا", 4],
      ["القرآن والحديث", 3],
      ["الفرنسية", 2],
      ["الرياضيات", 2],
      ["الرياضة البدنية", 1],
    ],
  },
  BREVET: {
    label: "شهادة ختم الدروس الإعدادية",
    short: "ابريفه",
    subjects: [
      ["الرياضيات", 5],
      ["العربية", 3],
      ["الفرنسية", 2],
      ["العلوم", 2],
      ["الفيزياء والكيمياء", 2],
      ["التربية الإسلامية", 2],
      ["التربية المدنية", 1],
      ["الإنجليزية", 1],
      ["التاريخ والجغرافيا", 1],
      ["الرياضة البدنية", 1],
    ],
  },
};

function calculator() {
  const options = Object.entries(TRACKS).map(([k, v]) => [
    k,
    fr ? (k === "BREVET" ? "BEPC" : v.short) : v.label,
  ]);
  $("box").innerHTML =
    field(tr("الشعبة", "Série"), dropdown("track", options)) +
    '<div id="grades"></div>';
  const dict = {
    "العلوم الطبيعية": "Sciences naturelles",
    "الفيزياء والكيمياء": "Physique-chimie",
    الرياضيات: "Mathématiques",
    العربية: "Arabe",
    الفرنسية: "Français",
    الإنجليزية: "Anglais",
    "التربية الإسلامية": "Éducation islamique",
    "الرياضة البدنية": "EPS",
    الفلسفة: "Philosophie",
    "التاريخ والجغرافيا": "Histoire-géographie",
    "التشريع الإسلامي": "Législation islamique",
    "الفكر الإسلامي": "Pensée islamique",
    "القرآن والحديث": "Coran et Hadith",
    العلوم: "Sciences",
    "التربية المدنية": "Éducation civique",
  };
  const update = () => {
    $("answer").innerHTML = "";
    const subs = TRACKS[$("track").value].subjects;
    $("grades").innerHTML =
      '<form><div class="grid">' +
      subs
        .map(([n, k]) =>
          field(
            tr(n, dict[n]) + " × " + k,
            '<input type="text" required inputmode="decimal" placeholder="0 – 20">',
          ),
        )
        .join("") +
      "</div>" +
      btn(tr("احسب المعدل", "Calculer")) +
      "</form>";
    $("grades").querySelector("form").onsubmit = (e) => {
      e.preventDefault();
      let total = 0,
        weights = 0;
      for (const [i, f] of Array.from(
        e.target.querySelectorAll("input"),
      ).entries()) {
        const v = norm(f.value).replace(/[٫,]/g, ".");
        if (!/^\d+(\.\d+)?$/.test(v) || +v > 20) {
          f.focus();
          $("answer").innerHTML = message(
            tr("يجب إدخال درجة بين 0 و20", "Saisissez une note entre 0 et 20"),
          );
          return;
        }
        total += v * subs[i][1];
        weights += subs[i][1];
      }
      $("answer").innerHTML = card(
        row(
          tr("المعدل التقريبي", "Moyenne estimée"),
          (total / weights).toFixed(2) + " / 20",
        ),
      );
      $("answer").scrollIntoView({ block: "nearest" });
    };
  };
  $("track").onchange = update;
  update();
}
async function books() {
  const n = op;
  $("box").textContent = "…";
  try {
    const rows = await data("books.json");
    if (n !== op) return;
    const grades = [
      ...new Map(rows.map((x) => [x[0], esc(tr(x[1], x[2]))])).entries(),
    ];
    $("box").innerHTML =
      field(tr("الصف", "Classe"), dropdown("grade", grades)) +
      '<div id="books"></div>';
    function refresh() {
      $("books").innerHTML = rows
        .filter((x) => x[0] === $("grade").value && /^https:\/\//.test(x[7]))
        .map((x) =>
          row(
            '<a target="_blank" rel="noopener noreferrer" href="' +
              esc(x[7]) +
              '">' +
              esc(tr(x[3], x[4])) +
              " · " +
              esc(tr(x[5], x[6])) +
              "</a>",
            "PDF",
          ),
        )
        .join("");
    }
    $("grade").onchange = refresh;
    refresh();
  } catch {
    if (n === op) retry($("box"), books);
  }
}
$("lang").onclick = () => {
  fr = !fr;
  try {
    localStorage.lang = fr ? "fr" : "ar";
  } catch {}
  render();
};
$("theme").onclick = () => {
  const d = document.documentElement.classList.toggle("dark");
  try {
    localStorage.theme = d ? "dark" : "light";
  } catch {}
};
window.onhashchange = () => {
  render();
  window.scrollTo(0, 0);
};
async function start() {
  try {
    const a = await data("catalog.json");
    if (!a.exams.length) throw Error("Unavailable");
    exams = a.exams;
    render();
  } catch {
    retry($("box"), start);
  }
}
start();
