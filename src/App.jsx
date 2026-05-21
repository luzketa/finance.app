import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Wallet,
  PiggyBank,
  TrendingUp,
  TriangleAlert,
  CalendarDays,
  MessageCircleMore,
  Heart,
  Target,
  ShieldCheck,
  Sparkles,
  Home,
  ShoppingCart,
  Plus,
  Trash2,
  Settings,
  BarChart3,
  Pencil,
  Upload,
  CheckCircle2,
  X,
  BellRing,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from "recharts";
import { loadRemoteAppData, saveRemoteAppData } from "./lib/appStateService";

const chartColors = ["#60a5fa", "#7c3aed", "#34d399", "#f59e0b", "#f472b6", "#a78bfa"];

const defaultData = {
  appName: "Finance App",
  people: {
    person1: "Lucas",
    person2: "Débora",
  },
  settings: {
    closeDay: 10,
    storageMode: "supabase",
  },
  incomes: [],
  fixedAccounts: [],
  variableAccounts: [],
  debts: [],
  goals: [],
  monthlyClosures: [],
};

function money(value) {
  return `R$ ${Number(value || 0).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function parseNumber(value) {
  return Number(String(value).replace(",", ".")) || 0;
}

function pad2(n) {
  return String(n).padStart(2, "0");
}

function todayIso() {
  const now = new Date();
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

function formatDate(dateStr) {
  if (!dateStr) return "-";
  const [y, m, d] = dateStr.split("-");
  return `${d}/${m}/${y}`;
}

function toDateAtNoon(dateStr) {
  if (!dateStr) return null;
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d, 12, 0, 0);
}

function compareDateStrings(a, b) {
  return String(a || "").localeCompare(String(b || ""));
}

function startOfCycle(date = new Date(), closeDay = 10) {
  const y = date.getFullYear();
  const m = date.getMonth();
  const d = date.getDate();

  if (d > closeDay) {
    return new Date(y, m, closeDay + 1, 12, 0, 0);
  }

  return new Date(y, m - 1, closeDay + 1, 12, 0, 0);
}

function endOfCycle(date = new Date(), closeDay = 10) {
  const start = startOfCycle(date, closeDay);
  return new Date(start.getFullYear(), start.getMonth() + 1, closeDay, 12, 0, 0);
}

function getCycleLabelByDate(dateInput, closeDay) {
  const date = typeof dateInput === "string" ? toDateAtNoon(dateInput) : dateInput;
  if (!date) return "-";
  const end = endOfCycle(date, closeDay);
  return end.toLocaleString("pt-BR", { month: "long", year: "numeric" });
}

function itemCycleInfo(date, closeDay) {
  return getCycleLabelByDate(date, closeDay);
}

function daysInMonth(year, monthIndex) {
  return new Date(year, monthIndex + 1, 0).getDate();
}

function addOneMonthPreserveDay(dateStr) {
  const base = toDateAtNoon(dateStr);
  if (!base) return todayIso();

  const year = base.getFullYear();
  const month = base.getMonth();
  const day = base.getDate();

  const nextMonthIndex = month + 1;
  const nextYear = nextMonthIndex > 11 ? year + 1 : year;
  const normalizedNextMonth = nextMonthIndex % 12;

  const maxDay = daysInMonth(nextYear, normalizedNextMonth);
  const safeDay = Math.min(day, maxDay);

  return `${nextYear}-${pad2(normalizedNextMonth + 1)}-${pad2(safeDay)}`;
}

function generateId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.floor(Math.random() * 1000000)}`;
}

function sumValues(items) {
  return items.reduce((acc, item) => acc + (Number(item.value) || 0), 0);
}

function goalCurrent(goal) {
  return (goal.contributions || []).reduce(
    (acc, item) => acc + (Number(item.value) || 0),
    0
  );
}

function goalContributionsInCycle(goal, cycleLabel, closeDay) {
  return (goal.contributions || []).filter(
    (item) => itemCycleInfo(item.date, closeDay) === cycleLabel
  );
}

function isFutureDate(dateStr) {
  const d = toDateAtNoon(dateStr);
  if (!d) return false;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return d >= today;
}

function Card({ children, style }) {
  return (
    <div
      style={{
        borderRadius: 24,
        border: "1px solid rgba(255,255,255,0.08)",
        background: "rgba(255,255,255,0.05)",
        boxShadow: "0 18px 40px rgba(0,0,0,0.22)",
        overflow: "hidden",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

function SectionTitle({ icon, title, subtitle }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <div
        style={{
          fontSize: 19,
          fontWeight: 700,
          display: "flex",
          alignItems: "center",
          gap: 8,
          marginBottom: 4,
        }}
      >
        {icon}
        {title}
      </div>
      {subtitle ? (
        <div style={{ fontSize: 13, color: "#94a3b8", lineHeight: 1.5 }}>{subtitle}</div>
      ) : null}
    </div>
  );
}

function Field({ label, placeholder, value, onChange, type = "text" }) {
  return (
    <div>
      <div className="field-label">{label}</div>
      <input
        className="input"
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
      />
    </div>
  );
}

function SelectField({ label, value, onChange, options }) {
  return (
    <div>
      <div className="field-label">{label}</div>
      <select className="select" value={value} onChange={onChange}>
        {options.map((option) => (
          <option key={String(option.value ?? option)} value={option.value ?? option}>
            {option.label ?? option}
          </option>
        ))}
      </select>
    </div>
  );
}

export default function App() {
  const [tab, setTab] = useState("overview");
  const [filterView, setFilterView] = useState("Casal");
  const [question, setQuestion] = useState("");
  const [aiReply, setAiReply] = useState(
    "Oi. Agora as metas aceitam aportes com data, e o valor fora do ciclo atual conta só o que ainda está em ciclos futuros."
  );

  const [data, setData] = useState(defaultData);
  const [isBooting, setIsBooting] = useState(true);
  const [editState, setEditState] = useState({ section: "", id: null, values: {} });
  const [closeMonthModalOpen, setCloseMonthModalOpen] = useState(false);
  const [closeMonthText, setCloseMonthText] = useState("");
  const fileRef = useRef(null);

  const [newIncome, setNewIncome] = useState({
    owner: "Lucas",
    title: "",
    value: "",
    date: todayIso(),
  });

  const [newFixed, setNewFixed] = useState({
    owner: "Casal",
    title: "",
    value: "",
    date: todayIso(),
  });

  const [newVariable, setNewVariable] = useState({
    owner: "Casal",
    title: "",
    value: "",
    date: todayIso(),
  });

  const [newDebt, setNewDebt] = useState({
    owner: "Casal",
    title: "",
    value: "",
    priority: "Média",
    date: todayIso(),
  });

  const [newGoal, setNewGoal] = useState({
    owner: "Casal",
    title: "",
    target: "",
    date: todayIso(),
    initialContribution: "",
  });

  const [goalContributionDrafts, setGoalContributionDrafts] = useState({});

  useEffect(() => {
    async function boot() {
      const loaded = await loadRemoteAppData(defaultData);
      const merged = {
        ...defaultData,
        ...loaded,
        settings: { ...defaultData.settings, ...(loaded.settings || {}) },
        people: { ...defaultData.people, ...(loaded.people || {}) },
        incomes: loaded.incomes || [],
        fixedAccounts: loaded.fixedAccounts || [],
        variableAccounts: loaded.variableAccounts || [],
        debts: loaded.debts || [],
        goals: (loaded.goals || []).map((goal) => ({
          ...goal,
          contributions: goal.contributions || [],
        })),
        monthlyClosures: loaded.monthlyClosures || [],
      };

      setData(merged);
      setIsBooting(false);
    }

    boot();
  }, []);

  useEffect(() => {
    if (isBooting) return;

    saveRemoteAppData(data).catch((err) => {
      console.error("Erro ao salvar no Supabase:", err);
    });
  }, [data, isBooting]);

  const ownerOptions = ["Casal", data.people.person1, data.people.person2];
  const currentCloseDay = Number(data.settings.closeDay || 10);
  const currentCycleLabel = useMemo(
    () => getCycleLabelByDate(new Date(), currentCloseDay),
    [currentCloseDay]
  );
    const incomesVisible =
    filterView === "Casal"
      ? data.incomes
      : data.incomes.filter((item) => item.owner === filterView);

  const fixedVisible =
    filterView === "Casal"
      ? data.fixedAccounts
      : data.fixedAccounts.filter((item) => item.owner === filterView);

  const variableVisible =
    filterView === "Casal"
      ? data.variableAccounts
      : data.variableAccounts.filter((item) => item.owner === filterView);

  const debtsVisible =
    filterView === "Casal"
      ? data.debts
      : data.debts.filter((item) => item.owner === filterView);

  const goalsVisible =
    filterView === "Casal"
      ? data.goals
      : data.goals.filter((item) => item.owner === filterView);

  const allDatedItems = useMemo(() => {
    const make = (section, items, type) =>
      items.map((item) => ({
        ...item,
        section,
        type,
      }));

    const goalsExpanded = data.goals.flatMap((goal) =>
      (goal.contributions || []).map((contribution) => ({
        id: `${goal.id}-${contribution.id}`,
        owner: goal.owner,
        title: `${goal.title} (aporte)`,
        value: contribution.value,
        date: contribution.date,
        section: "goals",
        type: "Meta",
      }))
    );

    let arr = [
      ...make("incomes", data.incomes, "Ganho"),
      ...make("fixedAccounts", data.fixedAccounts, "Conta fixa"),
      ...make("variableAccounts", data.variableAccounts, "Gasto variável"),
      ...make("debts", data.debts, "Dívida"),
      ...goalsExpanded,
    ];

    if (filterView !== "Casal") {
      arr = arr.filter((item) => item.owner === filterView);
    }

    return arr
      .filter((item) => item.date)
      .sort((a, b) => compareDateStrings(a.date, b.date));
  }, [data, filterView]);

  const currentCycleItems = useMemo(
    () =>
      allDatedItems.filter(
        (item) => itemCycleInfo(item.date, currentCloseDay) === currentCycleLabel
      ),
    [allDatedItems, currentCloseDay, currentCycleLabel]
  );

  const futureItems = useMemo(
    () =>
      allDatedItems.filter((item) => {
        const itemCycle = itemCycleInfo(item.date, currentCloseDay);
        return itemCycle !== currentCycleLabel && isFutureDate(item.date);
      }),
    [allDatedItems, currentCloseDay, currentCycleLabel]
  );

  const next7Days = useMemo(() => {
    const now = new Date();
    const limit = new Date();
    limit.setDate(limit.getDate() + 7);

    return allDatedItems.filter((item) => {
      const d = toDateAtNoon(item.date);
      return d && d >= now && d <= limit;
    });
  }, [allDatedItems]);

  const cycleSummary = useMemo(() => {
    const incomeCurrent = currentCycleItems
      .filter((item) => item.section === "incomes")
      .reduce((acc, item) => acc + (Number(item.value) || 0), 0);

    const fixedCurrent = currentCycleItems
      .filter((item) => item.section === "fixedAccounts")
      .reduce((acc, item) => acc + (Number(item.value) || 0), 0);

    const variableCurrent = currentCycleItems
      .filter((item) => item.section === "variableAccounts")
      .reduce((acc, item) => acc + (Number(item.value) || 0), 0);

    const debtsCurrent = currentCycleItems
      .filter((item) => item.section === "debts")
      .reduce((acc, item) => acc + (Number(item.value) || 0), 0);

    const goalsCurrent = currentCycleItems
      .filter((item) => item.section === "goals")
      .reduce((acc, item) => acc + (Number(item.value) || 0), 0);

    const next7Out = next7Days
      .filter((item) => item.section !== "incomes")
      .reduce((acc, item) => acc + (Number(item.value) || 0), 0);

    const futureOut = futureItems
      .filter((item) => item.section !== "incomes")
      .reduce((acc, item) => acc + (Number(item.value) || 0), 0);

    const cycleFreeValue =
      incomeCurrent - fixedCurrent - variableCurrent - debtsCurrent - goalsCurrent;

    const safeSpendNow = Math.max(cycleFreeValue, 0);

    return {
      incomeCurrent,
      fixedCurrent,
      variableCurrent,
      debtsCurrent,
      goalsCurrent,
      next7Out,
      futureOut,
      cycleFreeValue,
      safeSpendNow,
    };
  }, [currentCycleItems, next7Days, futureItems]);

  const totalSummary = useMemo(() => {
    const incomeTotal = sumValues(incomesVisible);
    const fixedTotal = sumValues(fixedVisible);
    const variableTotal = sumValues(variableVisible);
    const debtsTotal = sumValues(debtsVisible);
    const reservedGoals = goalsVisible.reduce((acc, goal) => acc + goalCurrent(goal), 0);

    return {
      incomeTotal,
      fixedTotal,
      variableTotal,
      debtsTotal,
      reservedGoals,
      totalLeft: incomeTotal - fixedTotal - variableTotal - debtsTotal - reservedGoals,
    };
  }, [incomesVisible, fixedVisible, variableVisible, debtsVisible, goalsVisible]);

  const monthlyFlow = [
    { name: "Sem 1", valor: Math.max(cycleSummary.cycleFreeValue * 0.95, 0) },
    { name: "Sem 2", valor: Math.max(cycleSummary.cycleFreeValue * 0.72, 0) },
    { name: "Sem 3", valor: Math.max(cycleSummary.cycleFreeValue * 0.44, 0) },
    { name: "Sem 4", valor: Math.max(cycleSummary.safeSpendNow, 0) },
  ];

  const distributionData = [
    { name: "Ganhos", value: cycleSummary.incomeCurrent },
    { name: "Fixos", value: cycleSummary.fixedCurrent },
    { name: "Variáveis", value: cycleSummary.variableCurrent },
    { name: "Dívidas", value: cycleSummary.debtsCurrent },
    { name: "Metas", value: cycleSummary.goalsCurrent },
  ];

  const debtChartData = debtsVisible.map((item) => ({
    name: item.title,
    valor: item.value,
  }));

  const visionCompareData = [
    {
      name: "Casal",
      renda: sumValues(data.incomes),
      gastos:
        sumValues(data.fixedAccounts) +
        sumValues(data.variableAccounts) +
        sumValues(data.debts) +
        data.goals.reduce((acc, goal) => acc + goalCurrent(goal), 0),
    },
    {
      name: data.people.person1,
      renda: sumValues(data.incomes.filter((item) => item.owner === data.people.person1)),
      gastos:
        sumValues(data.fixedAccounts.filter((item) => item.owner === data.people.person1)) +
        sumValues(data.variableAccounts.filter((item) => item.owner === data.people.person1)) +
        sumValues(data.debts.filter((item) => item.owner === data.people.person1)) +
        data.goals
          .filter((goal) => goal.owner === data.people.person1)
          .reduce((acc, goal) => acc + goalCurrent(goal), 0),
    },
    {
      name: data.people.person2,
      renda: sumValues(data.incomes.filter((item) => item.owner === data.people.person2)),
      gastos:
        sumValues(data.fixedAccounts.filter((item) => item.owner === data.people.person2)) +
        sumValues(data.variableAccounts.filter((item) => item.owner === data.people.person2)) +
        sumValues(data.debts.filter((item) => item.owner === data.people.person2)) +
        data.goals
          .filter((goal) => goal.owner === data.people.person2)
          .reduce((acc, goal) => acc + goalCurrent(goal), 0),
    },
  ];

  function updatePerson(field, value) {
    setData((prev) => ({
      ...prev,
      people: {
        ...prev.people,
        [field]: value,
      },
    }));
  }

  function updateCloseDay(value) {
    const day = Math.max(1, Math.min(28, Number(value) || 10));
    setData((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        closeDay: day,
      },
    }));
  }

  function addIncome() {
    const parsedValue = parseNumber(newIncome.value);
    if (!newIncome.title || !parsedValue || !newIncome.date) return;

    setData((prev) => ({
      ...prev,
      incomes: [
        ...prev.incomes,
        {
          id: generateId(),
          owner: newIncome.owner,
          title: newIncome.title,
          value: parsedValue,
          date: newIncome.date,
        },
      ],
    }));

    setNewIncome({ owner: data.people.person1, title: "", value: "", date: todayIso() });
  }

  function addFixed() {
    const parsedValue = parseNumber(newFixed.value);
    if (!newFixed.title || !parsedValue || !newFixed.date) return;

    setData((prev) => ({
      ...prev,
      fixedAccounts: [
        ...prev.fixedAccounts,
        {
          id: generateId(),
          owner: newFixed.owner,
          title: newFixed.title,
          value: parsedValue,
          date: newFixed.date,
        },
      ],
    }));

    setNewFixed({ owner: "Casal", title: "", value: "", date: todayIso() });
  }

  function addVariable() {
    const parsedValue = parseNumber(newVariable.value);
    if (!newVariable.title || !parsedValue || !newVariable.date) return;

    setData((prev) => ({
      ...prev,
      variableAccounts: [
        ...prev.variableAccounts,
        {
          id: generateId(),
          owner: newVariable.owner,
          title: newVariable.title,
          value: parsedValue,
          date: newVariable.date,
        },
      ],
    }));

    setNewVariable({ owner: "Casal", title: "", value: "", date: todayIso() });
  }

  function addDebt() {
    const parsedValue = parseNumber(newDebt.value);
    if (!newDebt.title || !parsedValue || !newDebt.date) return;

    setData((prev) => ({
      ...prev,
      debts: [
        ...prev.debts,
        {
          id: generateId(),
          owner: newDebt.owner,
          title: newDebt.title,
          value: parsedValue,
          priority: newDebt.priority,
          date: newDebt.date,
        },
      ],
    }));

    setNewDebt({
      owner: "Casal",
      title: "",
      value: "",
      priority: "Média",
      date: todayIso(),
    });
  }

  function addGoal() {
    const target = parseNumber(newGoal.target);
    const initialContribution = parseNumber(newGoal.initialContribution);

    if (!newGoal.title || !target || !newGoal.date) return;

    const contributions = initialContribution
      ? [
          {
            id: generateId(),
            value: initialContribution,
            date: newGoal.date,
          },
        ]
      : [];

    setData((prev) => ({
      ...prev,
      goals: [
        ...prev.goals,
        {
          id: generateId(),
          owner: newGoal.owner,
          title: newGoal.title,
          target,
          date: newGoal.date,
          contributions,
        },
      ],
    }));

    setNewGoal({
      owner: "Casal",
      title: "",
      target: "",
      date: todayIso(),
      initialContribution: "",
    });
  }

  function updateGoalDraft(goalId, field, value) {
    setGoalContributionDrafts((prev) => ({
      ...prev,
      [goalId]: {
        value: prev[goalId]?.value || "",
        date: prev[goalId]?.date || todayIso(),
        [field]: value,
      },
    }));
  }

  function addContributionToGoal(goalId) {
    const draft = goalContributionDrafts[goalId] || { value: "", date: todayIso() };
    const parsedValue = parseNumber(draft.value);
    if (!parsedValue || !draft.date) return;

    setData((prev) => ({
      ...prev,
      goals: prev.goals.map((goal) =>
        goal.id !== goalId
          ? goal
          : {
              ...goal,
              contributions: [
                ...(goal.contributions || []),
                {
                  id: generateId(),
                  value: parsedValue,
                  date: draft.date,
                },
              ].sort((a, b) => compareDateStrings(a.date, b.date)),
            }
      ),
    }));

    setGoalContributionDrafts((prev) => ({
      ...prev,
      [goalId]: { value: "", date: todayIso() },
    }));
  }
    function removeGoalContribution(goalId, contributionId) {
    setData((prev) => ({
      ...prev,
      goals: prev.goals.map((goal) =>
        goal.id !== goalId
          ? goal
          : {
              ...goal,
              contributions: (goal.contributions || []).filter(
                (item) => item.id !== contributionId
              ),
            }
      ),
    }));
  }

  function removeItem(section, id) {
    setData((prev) => ({
      ...prev,
      [section]: prev[section].filter((item) => item.id !== id),
    }));
  }

  function startEdit(section, item) {
    setEditState({
      section,
      id: item.id,
      values: { ...item },
    });
  }

  function cancelEdit() {
    setEditState({ section: "", id: null, values: {} });
  }

  function saveEdit() {
    if (!editState.section || !editState.id) return;

    setData((prev) => ({
      ...prev,
      [editState.section]: prev[editState.section].map((item) => {
        if (item.id !== editState.id) return item;

        const next = { ...editState.values };

        ["value", "target"].forEach((field) => {
          if (field in next) next[field] = parseNumber(next[field]);
        });

        return next;
      }),
    }));

    cancelEdit();
  }

  function openCloseMonthModal() {
    setCloseMonthModalOpen(true);
    setCloseMonthText("");
  }

  function closeCurrentMonth() {
    const confirmationText = closeMonthText.trim();

    if (confirmationText !== "Fechar Mês") {
      setAiReply('Para fechar o mês, digite exatamente "Fechar Mês".');
      return;
    }

    const isCurrentCycle = (itemDate) =>
      itemCycleInfo(itemDate, currentCloseDay) === currentCycleLabel;

    const currentCycleIncomes = data.incomes.filter((item) => isCurrentCycle(item.date));
    const currentCycleFixed = data.fixedAccounts.filter((item) => isCurrentCycle(item.date));
    const currentCycleVariable = data.variableAccounts.filter((item) => isCurrentCycle(item.date));
    const currentCycleDebts = data.debts.filter((item) => isCurrentCycle(item.date));

    const currentCycleGoals = data.goals
      .map((goal) => ({
        ...goal,
        contributions: goalContributionsInCycle(goal, currentCycleLabel, currentCloseDay),
      }))
      .filter((goal) => goal.contributions.length > 0);

    const futureIncomes = data.incomes.filter((item) => !isCurrentCycle(item.date));
    const futureFixed = data.fixedAccounts.filter((item) => !isCurrentCycle(item.date));
    const futureVariable = data.variableAccounts.filter((item) => !isCurrentCycle(item.date));
    const futureDebts = data.debts.filter((item) => !isCurrentCycle(item.date));

    const futureGoals = data.goals
      .map((goal) => ({
        ...goal,
        contributions: (goal.contributions || []).filter(
          (item) => itemCycleInfo(item.date, currentCloseDay) !== currentCycleLabel
        ),
      }))
      .filter((goal) => goal.target || goal.contributions.length > 0);

    const regeneratedIncomes = currentCycleIncomes.map((item) => ({
      ...item,
      id: generateId(),
      date: addOneMonthPreserveDay(item.date),
    }));

    const regeneratedFixed = currentCycleFixed.map((item) => ({
      ...item,
      id: generateId(),
      date: addOneMonthPreserveDay(item.date),
    }));

    const closure = {
      id: generateId(),
      monthLabel: currentCycleLabel,
      createdAt: new Date().toLocaleString("pt-BR"),
      summary: {
        income: currentCycleIncomes.reduce((acc, item) => acc + item.value, 0),
        fixed: currentCycleFixed.reduce((acc, item) => acc + item.value, 0),
        variable: currentCycleVariable.reduce((acc, item) => acc + item.value, 0),
        debts: currentCycleDebts.reduce((acc, item) => acc + item.value, 0),
        goals: currentCycleGoals.reduce((acc, goal) => acc + goalCurrent(goal), 0),
        safeSpendNow: cycleSummary.safeSpendNow,
        next7Days: cycleSummary.next7Out,
        outOfCycle: cycleSummary.futureOut,
      },
      snapshot: {
        incomes: currentCycleIncomes,
        fixedAccounts: currentCycleFixed,
        variableAccounts: currentCycleVariable,
        debts: currentCycleDebts,
        goals: currentCycleGoals,
      },
    };

    setData((prev) => ({
      ...prev,
      monthlyClosures: [closure, ...prev.monthlyClosures],
      incomes: [...futureIncomes, ...regeneratedIncomes].sort((a, b) =>
        compareDateStrings(a.date, b.date)
      ),
      fixedAccounts: [...futureFixed, ...regeneratedFixed].sort((a, b) =>
        compareDateStrings(a.date, b.date)
      ),
      variableAccounts: futureVariable,
      debts: futureDebts,
      goals: futureGoals,
    }));

    setCloseMonthModalOpen(false);
    setCloseMonthText("");
    setAiReply(
      "Ciclo fechado com sucesso. Ganhos e contas fixas foram recriados automaticamente. Os aportes das metas deste ciclo foram para o histórico."
    );
  }

  function importCsvText(text) {
    const lines = text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    if (lines.length < 2) {
      setAiReply("CSV inválido. Use colunas como: owner,type,title,value,date");
      return;
    }

    const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
    const required = ["owner", "type", "title", "value", "date"];
    const hasAll = required.every((field) => headers.includes(field));

    if (!hasAll) {
      setAiReply("CSV inválido. Cabeçalho esperado: owner,type,title,value,date");
      return;
    }

    const byType = { income: [], fixed: [], variable: [], debt: [] };

    lines.slice(1).forEach((line) => {
      const parts = line.split(",");
      const row = Object.fromEntries(headers.map((h, i) => [h, (parts[i] || "").trim()]));
      const common = {
        id: generateId(),
        owner: row.owner || "Casal",
        title: row.title || "Item importado",
        value: parseNumber(row.value),
        date: row.date || todayIso(),
      };

      if (!common.value) return;

      if (row.type === "income") byType.income.push(common);
      else if (row.type === "fixed") byType.fixed.push(common);
      else if (row.type === "variable") byType.variable.push(common);
      else if (row.type === "debt") byType.debt.push({ ...common, priority: "Média" });
    });

    setData((prev) => ({
      ...prev,
      incomes: [...byType.income, ...prev.incomes],
      fixedAccounts: [...byType.fixed, ...prev.fixedAccounts],
      variableAccounts: [...byType.variable, ...prev.variableAccounts],
      debts: [...byType.debt, ...prev.debts],
    }));

    setAiReply("Importação concluída.");
  }

  function handleCsvFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => importCsvText(String(reader.result || ""));
    reader.readAsText(file, "utf-8");
  }

  function askAI() {
    const q = question.toLowerCase().trim();
    if (!q) return;

    if (q.includes("meta")) {
      setAiReply(
        `Na visão de ${filterView}, existem ${goalsVisible.length} meta(s). O total já reservado em metas é ${money(goalsVisible.reduce((acc, goal) => acc + goalCurrent(goal), 0))}.`
      );
    } else if (q.includes("próxim") || q.includes("proxim") || q.includes("7 dias")) {
      setAiReply(
        `Nos próximos 7 dias, existem ${next7Days.length} item(ns), somando ${money(cycleSummary.next7Out)} em saídas previstas.`
      );
    } else if (q.includes("quanto podemos gastar") || q.includes("quanto posso gastar")) {
      setAiReply(
        `Na visão de ${filterView}, o valor mais seguro agora é ${money(cycleSummary.safeSpendNow)}.`
      );
    } else {
      setAiReply(
        `Na visão de ${filterView}, o consolidado atual é: ganhos ${money(totalSummary.incomeTotal)}, fixos ${money(totalSummary.fixedTotal)}, variáveis ${money(totalSummary.variableTotal)}, dívidas ${money(totalSummary.debtsTotal)} e metas reservadas ${money(totalSummary.reservedGoals)}.`
      );
    }
  }

  if (isBooting) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#020617",
          color: "white",
          fontFamily: "Inter, Arial, sans-serif",
        }}
      >
        Carregando dados...
      </div>
    );
  }

  return (
    <div className="app-root">
      <style>{`
        * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
        body { margin: 0; font-family: Inter, Arial, sans-serif; background: #020617; color: #e2e8f0; }
        .app-root {
          min-height: 100vh;
          background:
            radial-gradient(circle at top left, rgba(96,165,250,0.14), transparent 28%),
            radial-gradient(circle at top right, rgba(124,58,237,0.18), transparent 24%),
            #020617;
          padding: 14px;
        }
        .container { max-width: 1100px; margin: 0 auto; }
        .top-pill {
          display:inline-flex; align-items:center; gap:8px;
          border:1px solid rgba(96,165,250,0.25);
          background:rgba(96,165,250,0.10);
          color:#bfdbfe;
          padding:8px 14px; border-radius:999px; font-size:13px;
        }
        .header { display:flex; justify-content:space-between; align-items:flex-start; gap:14px; flex-wrap:wrap; margin-bottom:18px; }
        h1 { font-size: 34px; line-height: 1; margin: 12px 0 8px; color: #f8fafc; }
        .subtitle { color:#cbd5e1; max-width:760px; line-height:1.6; font-size:14px; }
        .couple-box {
          display:flex; align-items:center; gap:12px; padding:14px 18px;
          border-radius:22px; border:1px solid rgba(255,255,255,.08);
          background:rgba(255,255,255,.05);
          width:100%;
          max-width:280px;
        }
        .grid-4, .mini-grid-4 { display:grid; grid-template-columns:repeat(4,1fr); gap:14px; }
        .grid-3 { display:grid; grid-template-columns:repeat(3,1fr); gap:14px; }
        .grid-2 { display:grid; grid-template-columns:repeat(2,1fr); gap:14px; }
        .card-inner { padding:18px; }
        .kpi-top { display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; }
        .kpi-label { color:#94a3b8; font-size:13px; }
        .kpi-value { font-size:28px; font-weight:700; margin-top:4px; }
        .badge { display:inline-block; padding:6px 10px; border-radius:999px; font-size:12px; font-weight:600; }
        .badge-blue { background:rgba(59,130,246,.18); color:#bfdbfe; }
        .badge-violet { background:rgba(139,92,246,.18); color:#ddd6fe; }
        .badge-yellow { background:rgba(245,158,11,.18); color:#fde68a; }
        .tabs {
          display:flex; gap:8px; overflow-x:auto; padding:8px;
          background:rgba(255,255,255,.05); border:1px solid rgba(255,255,255,.08);
          border-radius:20px; margin-bottom:18px;
          position: sticky; top: 8px; z-index: 20; backdrop-filter: blur(10px);
        }
        .tabs::-webkit-scrollbar { display:none; }
        .tab-btn {
          border:none; background:transparent; color:#cbd5e1;
          padding:12px 14px; border-radius:14px; cursor:pointer; font-weight:600;
          white-space:nowrap; flex: 0 0 auto;
        }
        .tab-btn.active { background:rgba(255,255,255,.08); color:#fff; }
        .filters { display:flex; gap:10px; flex-wrap:wrap; margin-bottom:16px; }
        .filter-btn {
          border:1px solid rgba(255,255,255,.08);
          background:rgba(255,255,255,.04); color:#cbd5e1;
          padding:10px 14px; border-radius:14px; cursor:pointer; font-weight:600;
        }
        .filter-btn.active { background:rgba(96,165,250,.12); color:#fff; border-color:rgba(96,165,250,.25); }
        .chart-box { height:280px; }
        .insight { border-radius:18px; padding:15px; font-size:14px; line-height:1.6; }
        .insight.warn { background:rgba(245,158,11,.12); border:1px solid rgba(245,158,11,.18); }
        .insight.good { background:rgba(16,185,129,.12); border:1px solid rgba(16,185,129,.18); }
        .insight.info { background:rgba(96,165,250,.12); border:1px solid rgba(96,165,250,.18); }
        .list-row { display:flex; justify-content:space-between; align-items:center; gap:12px; padding:12px 0; border-bottom:1px solid rgba(255,255,255,.06); }
        .list-row:last-child { border-bottom:none; }
        .item-card {
          border:1px solid rgba(255,255,255,.06);
          border-radius:18px;
          padding:14px;
          background:rgba(2,6,23,.35);
        }
        .input, .select, .textarea {
          width:100%; background:rgba(2,6,23,.65);
          border:1px solid rgba(255,255,255,.10); color:white;
          padding:13px 14px; border-radius:14px; outline:none; font-size:14px;
        }
        .textarea { min-height:110px; resize:vertical; }
        .field-label { font-size:12px; color:#cbd5e1; margin-bottom:6px; font-weight:700; letter-spacing:.2px; }
        .btn {
          border:none; border-radius:14px; background:linear-gradient(90deg,#60a5fa,#7c3aed);
          color:white; font-weight:700; padding:13px 16px; cursor:pointer;
        }
        .btn-secondary {
          border:1px solid rgba(255,255,255,.10); background:rgba(255,255,255,.05);
          color:#fff; border-radius:14px; font-weight:700; padding:13px 16px; cursor:pointer;
        }
        .danger-btn {
          border:none; background:rgba(239,68,68,.14); color:#fecaca;
          border-radius:12px; padding:10px 12px; cursor:pointer;
        }
        .ghost-btn {
          border:none; background:rgba(255,255,255,.06); color:#fff;
          border-radius:12px; padding:10px 12px; cursor:pointer;
        }
        .progress-track {
          width:100%; height:10px; background:rgba(255,255,255,.08);
          border-radius:999px; overflow:hidden; margin-top:14px;
        }
        .progress-fill {
          height:100%; background:linear-gradient(90deg,#60a5fa,#7c3aed); border-radius:999px;
        }
        .small { font-size:13px; color:#94a3b8; }
        .ai-box {
          border-radius:20px; border:1px solid rgba(96,165,250,.18);
          background:rgba(96,165,250,.10); padding:18px; line-height:1.7;
        }
        .form-grid { display:grid; grid-template-columns:repeat(2,1fr); gap:12px; }
        .modal-backdrop {
          position:fixed; inset:0; background:rgba(2,6,23,.72);
          display:flex; align-items:center; justify-content:center; padding:20px; z-index:50;
        }
        .modal-card {
          width:100%; max-width:760px; border-radius:24px;
          border:1px solid rgba(255,255,255,.08); background:#0f172a;
          padding:20px; box-shadow:0 20px 50px rgba(0,0,0,.25);
        }
        @media (max-width:1100px) {
          .grid-4,.grid-3,.grid-2,.mini-grid-4,.form-grid { grid-template-columns:1fr 1fr; }
        }
        @media (max-width:720px) {
          .grid-4,.grid-3,.grid-2,.mini-grid-4,.form-grid { grid-template-columns:1fr; }
          h1 { font-size:30px; }
          .app-root { padding:12px; }
          .card-inner { padding:16px; }
          .kpi-value { font-size:24px; }
          .couple-box { max-width:none; }
          .chart-box { height:240px; }
        }
      `}</style>
            <div className="container">
        <div className="header">
          <div>
            <div className="top-pill">
              <Sparkles size={16} />
              Finance App — metas com aportes
            </div>
            <h1>Finance App</h1>
            <div className="subtitle">
              Agora você pode criar a meta uma vez e ir adicionando dinheiro nela com data.
            </div>
          </div>

          <div className="couple-box">
            <Heart size={20} color="#f472b6" />
            <div>
              <div className="small">Visão atual</div>
              <div style={{ fontWeight: 700 }}>{filterView}</div>
              <div className="small">Ciclo atual: {currentCycleLabel}</div>
            </div>
          </div>
        </div>

        <Card style={{ marginBottom: 16 }}>
          <div className="card-inner">
            <SectionTitle
              icon={<Settings size={20} color="#60a5fa" />}
              title="Configurações principais"
              subtitle="Defina nomes, dia de fechamento e importação."
            />
            <div className="mini-grid-4">
              <Field
                label="Nome da pessoa 1"
                placeholder="Ex.: Lucas"
                value={data.people.person1}
                onChange={(e) => updatePerson("person1", e.target.value)}
              />
              <Field
                label="Nome da pessoa 2"
                placeholder="Ex.: Débora"
                value={data.people.person2}
                onChange={(e) => updatePerson("person2", e.target.value)}
              />
              <Field
                label="Dia de fechamento do ciclo"
                placeholder="10"
                value={String(data.settings.closeDay || 10)}
                onChange={(e) => updateCloseDay(e.target.value)}
                type="number"
              />
              <div>
                <div className="field-label">Importar CSV</div>
                <button
                  className="btn-secondary"
                  style={{ width: "100%" }}
                  onClick={() => fileRef.current?.click()}
                >
                  <Upload size={16} style={{ marginRight: 8, verticalAlign: "middle" }} />
                  Importar CSV
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".csv,text/csv"
                  style={{ display: "none" }}
                  onChange={handleCsvFile}
                />
              </div>
            </div>
          </div>
        </Card>

        <div className="filters">
          {["Casal", data.people.person1, data.people.person2].map((item) => (
            <button
              key={item}
              className={`filter-btn ${filterView === item ? "active" : ""}`}
              onClick={() => setFilterView(item)}
            >
              {item === "Casal" ? "Visão do casal" : `Visão de ${item}`}
            </button>
          ))}
        </div>

        <div className="grid-4" style={{ marginBottom: 18 }}>
          <Card>
            <div className="card-inner">
              <div className="kpi-top">
                <Wallet size={20} color="#7dd3fc" />
                <span className="badge badge-blue">Livre</span>
              </div>
              <div className="kpi-label">Valor livre do ciclo atual</div>
              <div className="kpi-value">{money(cycleSummary.cycleFreeValue)}</div>
            </div>
          </Card>

          <Card>
            <div className="card-inner">
              <div className="kpi-top">
                <BellRing size={20} color="#fde68a" />
                <span className="badge badge-yellow">7 dias</span>
              </div>
              <div className="kpi-label">Saídas nos próximos 7 dias</div>
              <div className="kpi-value">{money(cycleSummary.next7Out)}</div>
            </div>
          </Card>

          <Card>
            <div className="card-inner">
              <div className="kpi-top">
                <ShieldCheck size={20} color="#c4b5fd" />
                <span className="badge badge-violet">Seguro</span>
              </div>
              <div className="kpi-label">Quanto ainda dá para gastar</div>
              <div className="kpi-value">{money(cycleSummary.safeSpendNow)}</div>
            </div>
          </Card>

          <Card>
            <div className="card-inner">
              <div className="kpi-top">
                <CalendarDays size={20} color="#86efac" />
                <span className="badge badge-blue">Futuro</span>
              </div>
              <div className="kpi-label">Valor fora do ciclo atual</div>
              <div className="kpi-value">{money(cycleSummary.futureOut)}</div>
              <div className="small" style={{ marginTop: 6 }}>
                {futureItems.length} item(ns) futuro(s)
              </div>
            </div>
          </Card>
        </div>

        <div className="tabs">
          <button className={`tab-btn ${tab === "overview" ? "active" : ""}`} onClick={() => setTab("overview")}>Resumo</button>
          <button className={`tab-btn ${tab === "income" ? "active" : ""}`} onClick={() => setTab("income")}>Ganhos</button>
          <button className={`tab-btn ${tab === "fixed" ? "active" : ""}`} onClick={() => setTab("fixed")}>Fixos</button>
          <button className={`tab-btn ${tab === "variable" ? "active" : ""}`} onClick={() => setTab("variable")}>Variáveis</button>
          <button className={`tab-btn ${tab === "debts" ? "active" : ""}`} onClick={() => setTab("debts")}>Dívidas</button>
          <button className={`tab-btn ${tab === "goals" ? "active" : ""}`} onClick={() => setTab("goals")}>Metas</button>
          <button className={`tab-btn ${tab === "closing" ? "active" : ""}`} onClick={() => setTab("closing")}>Fechamento</button>
          <button className={`tab-btn ${tab === "ai" ? "active" : ""}`} onClick={() => setTab("ai")}>Assistente</button>
        </div>

        {tab === "overview" && (
          <>
            <div className="grid-2" style={{ marginBottom: 14 }}>
              <Card>
                <div className="card-inner">
                  <SectionTitle icon={<TrendingUp size={20} color="#60a5fa" />} title="Visão do ciclo" subtitle="Resumo do comportamento do dinheiro ao longo do ciclo." />
                  <div className="chart-box">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={monthlyFlow}>
                        <XAxis dataKey="name" stroke="#94a3b8" />
                        <Tooltip />
                        <Area type="monotone" dataKey="valor" stroke="#60a5fa" fill="#60a5fa33" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </Card>

              <Card>
                <div className="card-inner">
                  <SectionTitle icon={<BarChart3 size={20} color="#7c3aed" />} title="Comparação entre visões" subtitle="Casal consolidando tudo, Lucas e Débora individualmente." />
                  <div className="chart-box">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={visionCompareData}>
                        <XAxis dataKey="name" stroke="#94a3b8" />
                        <Tooltip />
                        <Bar dataKey="renda" fill="#60a5fa" radius={[8, 8, 0, 0]} />
                        <Bar dataKey="gastos" fill="#7c3aed" radius={[8, 8, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </Card>
            </div>

            <div className="grid-2" style={{ marginBottom: 14 }}>
              <Card>
                <div className="card-inner">
                  <SectionTitle icon={<PieChart size={20} color="#7c3aed" />} title="Distribuição do ciclo atual" subtitle="Agora incluindo aportes em metas." />
                  <div className="chart-box">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={distributionData} dataKey="value" nameKey="name" outerRadius={86} innerRadius={46}>
                          {distributionData.map((entry, index) => (
                            <Cell key={entry.name} fill={chartColors[index % chartColors.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </Card>

              <Card>
                <div className="card-inner">
                  <SectionTitle icon={<TriangleAlert size={20} color="#fbbf24" />} title="Leitura automática" subtitle="Metas agora entram com aportes por data." />
                  <div className="insight warn" style={{ marginBottom: 12 }}>
                    Ciclo atual: {currentCycleLabel}, com fechamento no dia {currentCloseDay}.
                  </div>
                  <div className="insight good" style={{ marginBottom: 12 }}>
                    Na visão de {filterView}, restam {money(cycleSummary.safeSpendNow)} de margem mais segura neste ciclo.
                  </div>
                  <div className="insight info">
                    O total reservado em metas na visão atual é {money(goalsVisible.reduce((acc, goal) => acc + goalCurrent(goal), 0))}.
                  </div>
                </div>
              </Card>
            </div>
          </>
        )}

        {tab === "income" && (
          <div className="grid-2">
            <Card>
              <div className="card-inner">
                <SectionTitle icon={<Plus size={20} color="#60a5fa" />} title="Adicionar ganho" subtitle="Ganhos recorrentes automaticamente no fechamento." />
                <div className="form-grid">
                  <SelectField label="De quem é este ganho" value={newIncome.owner} onChange={(e) => setNewIncome((p) => ({ ...p, owner: e.target.value }))} options={[data.people.person1, data.people.person2, "Casal"]} />
                  <Field label="Título do ganho" placeholder="Ex.: Salário" value={newIncome.title} onChange={(e) => setNewIncome((p) => ({ ...p, title: e.target.value }))} />
                  <Field label="Valor" placeholder="Ex.: 1000" value={newIncome.value} onChange={(e) => setNewIncome((p) => ({ ...p, value: e.target.value }))} />
                  <Field label="Data" type="date" value={newIncome.date} onChange={(e) => setNewIncome((p) => ({ ...p, date: e.target.value }))} />
                </div>
                <div className="insight info" style={{ marginTop: 14 }}>
                  Esse ganho entra no ciclo: <strong>{itemCycleInfo(newIncome.date, currentCloseDay)}</strong>
                </div>
                <div style={{ marginTop: 12 }}>
                  <button className="btn" onClick={addIncome}>Adicionar ganho</button>
                </div>
              </div>
            </Card>

            <Card>
              <div className="card-inner">
                <SectionTitle icon={<Wallet size={20} color="#7c3aed" />} title="Lista de ganhos" subtitle="Com data e ciclo." />
                <div style={{ display: "grid", gap: 12, maxHeight: 520, overflowY: "auto", paddingRight: 6 }}>
                  {incomesVisible.length === 0 ? (
                    <div className="small">Nenhum ganho cadastrado.</div>
                  ) : (
                    [...incomesVisible].sort((a, b) => compareDateStrings(a.date, b.date)).map((item) => (
                      <div key={item.id} className="item-card">
                        <div style={{ fontWeight: 700 }}>{item.title}</div>
                        <div className="small" style={{ marginTop: 6 }}>
                          {item.owner} • {formatDate(item.date)} • {money(item.value)}
                        </div>
                        <div className="small" style={{ marginTop: 6 }}>
                          Ciclo: {itemCycleInfo(item.date, currentCloseDay)}
                        </div>
                        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 10 }}>
                          <button className="ghost-btn" onClick={() => startEdit("incomes", item)}><Pencil size={16} /></button>
                          <button className="danger-btn" onClick={() => removeItem("incomes", item.id)}><Trash2 size={16} /></button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </Card>
          </div>
        )}

        {tab === "fixed" && (
          <div className="grid-2">
            <Card>
              <div className="card-inner">
                <SectionTitle icon={<Home size={20} color="#60a5fa" />} title="Adicionar conta fixa" subtitle="Contas fixas recorrentes automaticamente no fechamento." />
                <div className="form-grid">
                  <SelectField label="De quem é esta conta" value={newFixed.owner} onChange={(e) => setNewFixed((p) => ({ ...p, owner: e.target.value }))} options={ownerOptions} />
                  <Field label="Título" placeholder="Ex.: Aluguel" value={newFixed.title} onChange={(e) => setNewFixed((p) => ({ ...p, title: e.target.value }))} />
                  <Field label="Valor" placeholder="Ex.: 1000" value={newFixed.value} onChange={(e) => setNewFixed((p) => ({ ...p, value: e.target.value }))} />
                  <Field label="Data" type="date" value={newFixed.date} onChange={(e) => setNewFixed((p) => ({ ...p, date: e.target.value }))} />
                </div>
                <div className="insight info" style={{ marginTop: 14 }}>
                  Essa conta entra no ciclo: <strong>{itemCycleInfo(newFixed.date, currentCloseDay)}</strong>
                </div>
                <div style={{ marginTop: 12 }}>
                  <button className="btn" onClick={addFixed}>Adicionar conta fixa</button>
                </div>
              </div>
            </Card>

            <Card>
              <div className="card-inner">
                <SectionTitle icon={<Pencil size={20} color="#7c3aed" />} title="Lista de contas fixas" subtitle="Mais organizada para uso rápido no celular." />
                <div style={{ display: "grid", gap: 12, maxHeight: 520, overflowY: "auto", paddingRight: 6 }}>
                  {fixedVisible.length === 0 ? (
                    <div className="small">Nenhuma conta fixa cadastrada.</div>
                  ) : (
                    [...fixedVisible].sort((a, b) => compareDateStrings(a.date, b.date)).map((item) => (
                      <div key={item.id} className="item-card">
                        <div style={{ fontWeight: 700 }}>{item.title}</div>
                        <div className="small" style={{ marginTop: 6 }}>
                          {item.owner} • {formatDate(item.date)} • {money(item.value)}
                        </div>
                        <div className="small" style={{ marginTop: 6 }}>
                          Ciclo: {itemCycleInfo(item.date, currentCloseDay)}
                        </div>
                        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 10 }}>
                          <button className="ghost-btn" onClick={() => startEdit("fixedAccounts", item)}><Pencil size={16} /></button>
                          <button className="danger-btn" onClick={() => removeItem("fixedAccounts", item.id)}><Trash2 size={16} /></button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </Card>
          </div>
        )}

        {tab === "variable" && (
          <div className="grid-2">
            <Card>
              <div className="card-inner">
                <SectionTitle icon={<ShoppingCart size={20} color="#60a5fa" />} title="Adicionar gasto variável" subtitle="Cadastre gastos com data." />
                <div className="form-grid">
                  <SelectField label="De quem é este gasto" value={newVariable.owner} onChange={(e) => setNewVariable((p) => ({ ...p, owner: e.target.value }))} options={ownerOptions} />
                  <Field label="Título" placeholder="Ex.: Mercado" value={newVariable.title} onChange={(e) => setNewVariable((p) => ({ ...p, title: e.target.value }))} />
                  <Field label="Valor" placeholder="Ex.: 250" value={newVariable.value} onChange={(e) => setNewVariable((p) => ({ ...p, value: e.target.value }))} />
                  <Field label="Data" type="date" value={newVariable.date} onChange={(e) => setNewVariable((p) => ({ ...p, date: e.target.value }))} />
                </div>
                <div className="insight info" style={{ marginTop: 14 }}>
                  Esse gasto entra no ciclo: <strong>{itemCycleInfo(newVariable.date, currentCloseDay)}</strong>
                </div>
                <div style={{ marginTop: 12 }}>
                  <button className="btn" onClick={addVariable}>Adicionar gasto variável</button>
                </div>
              </div>
            </Card>

            <Card>
              <div className="card-inner">
                <SectionTitle icon={<ShoppingCart size={20} color="#7c3aed" />} title="Lista de gastos variáveis" subtitle="Tudo em cards mais fáceis de usar no celular." />
                <div style={{ display: "grid", gap: 12, maxHeight: 520, overflowY: "auto", paddingRight: 6 }}>
                  {variableVisible.length === 0 ? (
                    <div className="small">Nenhum gasto variável cadastrado.</div>
                  ) : (
                    [...variableVisible].sort((a, b) => compareDateStrings(a.date, b.date)).map((item) => (
                      <div key={item.id} className="item-card">
                        <div style={{ fontWeight: 700 }}>{item.title}</div>
                        <div className="small" style={{ marginTop: 6 }}>
                          {item.owner} • {formatDate(item.date)} • {money(item.value)}
                        </div>
                        <div className="small" style={{ marginTop: 6 }}>
                          Ciclo: {itemCycleInfo(item.date, currentCloseDay)}
                        </div>
                        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 10 }}>
                          <button className="ghost-btn" onClick={() => startEdit("variableAccounts", item)}><Pencil size={16} /></button>
                          <button className="danger-btn" onClick={() => removeItem("variableAccounts", item.id)}><Trash2 size={16} /></button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </Card>
          </div>
        )}

        {tab === "debts" && (
          <div className="grid-2">
            <Card>
              <div className="card-inner">
                <SectionTitle icon={<TriangleAlert size={20} color="#f59e0b" />} title="Adicionar dívida" subtitle="Cadastre a dívida com data." />
                <div className="form-grid">
                  <SelectField label="De quem é esta dívida" value={newDebt.owner} onChange={(e) => setNewDebt((p) => ({ ...p, owner: e.target.value }))} options={ownerOptions} />
                  <Field label="Título" placeholder="Ex.: Cartão" value={newDebt.title} onChange={(e) => setNewDebt((p) => ({ ...p, title: e.target.value }))} />
                  <Field label="Valor" placeholder="Ex.: 1200" value={newDebt.value} onChange={(e) => setNewDebt((p) => ({ ...p, value: e.target.value }))} />
                  <Field label="Data" type="date" value={newDebt.date} onChange={(e) => setNewDebt((p) => ({ ...p, date: e.target.value }))} />
                  <SelectField label="Prioridade" value={newDebt.priority} onChange={(e) => setNewDebt((p) => ({ ...p, priority: e.target.value }))} options={["Alta", "Média", "Baixa"]} />
                </div>
                <div className="insight info" style={{ marginTop: 14 }}>
                  Essa dívida entra no ciclo: <strong>{itemCycleInfo(newDebt.date, currentCloseDay)}</strong>
                </div>
                <div style={{ marginTop: 12 }}>
                  <button className="btn" onClick={addDebt}>Adicionar dívida</button>
                </div>
              </div>
            </Card>

            <Card>
              <div className="card-inner">
                <SectionTitle icon={<BarChart3 size={20} color="#7c3aed" />} title="Dívidas da visão atual" subtitle="Com gráfico e lista mais limpa." />
                <div className="chart-box" style={{ marginBottom: 18 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={debtChartData}>
                      <XAxis dataKey="name" stroke="#94a3b8" />
                      <Tooltip />
                      <Bar dataKey="valor" fill="#7c3aed" radius={[10, 10, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div style={{ display: "grid", gap: 12, maxHeight: 240, overflowY: "auto", paddingRight: 6 }}>
                  {debtsVisible.map((item) => (
                    <div key={item.id} className="item-card">
                      <div style={{ fontWeight: 700 }}>{item.title}</div>
                      <div className="small" style={{ marginTop: 6 }}>
                        {item.owner} • {item.priority} • {formatDate(item.date)} • {money(item.value)}
                      </div>
                      <div className="small" style={{ marginTop: 6 }}>
                        Ciclo: {itemCycleInfo(item.date, currentCloseDay)}
                      </div>
                      <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 10 }}>
                        <button className="ghost-btn" onClick={() => startEdit("debts", item)}><Pencil size={16} /></button>
                        <button className="danger-btn" onClick={() => removeItem("debts", item.id)}><Trash2 size={16} /></button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          </div>
        )}

        {tab === "goals" && (
          <div className="grid-2">
            <Card>
              <div className="card-inner">
                <SectionTitle icon={<Target size={20} color="#60a5fa" />} title="Adicionar meta" subtitle="Crie a meta e, se quiser, já faça um primeiro aporte." />
                <div className="form-grid">
                  <SelectField label="De quem é esta meta" value={newGoal.owner} onChange={(e) => setNewGoal((p) => ({ ...p, owner: e.target.value }))} options={ownerOptions} />
                  <Field label="Título da meta" placeholder="Ex.: Reserva de emergência" value={newGoal.title} onChange={(e) => setNewGoal((p) => ({ ...p, title: e.target.value }))} />
                  <Field label="Objetivo final" placeholder="Ex.: 10000" value={newGoal.target} onChange={(e) => setNewGoal((p) => ({ ...p, target: e.target.value }))} />
                  <Field label="Primeiro aporte (opcional)" placeholder="Ex.: 500" value={newGoal.initialContribution} onChange={(e) => setNewGoal((p) => ({ ...p, initialContribution: e.target.value }))} />
                  <Field label="Data" type="date" value={newGoal.date} onChange={(e) => setNewGoal((p) => ({ ...p, date: e.target.value }))} />
                </div>
                <div className="insight info" style={{ marginTop: 14 }}>
                  Essa meta entra no ciclo: <strong>{itemCycleInfo(newGoal.date, currentCloseDay)}</strong>. Todo aporte com data será descontado do disponível do ciclo correspondente.
                </div>
                <div style={{ marginTop: 12 }}>
                  <button className="btn" onClick={addGoal}>Adicionar meta</button>
                </div>
              </div>
            </Card>

            <Card>
              <div className="card-inner">
                <SectionTitle icon={<PiggyBank size={20} color="#7c3aed" />} title="Metas da visão atual" subtitle="Agora com aportes, histórico e progresso." />
                <div style={{ display: "grid", gap: 12, maxHeight: 650, overflowY: "auto", paddingRight: 6 }}>
                  {goalsVisible.length === 0 ? (
                    <div className="small">Nenhuma meta cadastrada.</div>
                  ) : goalsVisible.map((goal) => {
                    const current = goalCurrent(goal);
                    const progress = goal.target ? Math.min((current / goal.target) * 100, 100) : 0;
                    const draft = goalContributionDrafts[goal.id] || { value: "", date: todayIso() };

                    return (
                      <div key={goal.id} className="item-card">
                        <div className="list-row" style={{ borderBottom: "none", padding: 0 }}>
                          <span>{goal.title} • {goal.owner}</span>
                          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                            <strong>{money(current)} / {money(goal.target)}</strong>
                            <button className="ghost-btn" onClick={() => startEdit("goals", goal)}><Pencil size={16} /></button>
                            <button className="danger-btn" onClick={() => removeItem("goals", goal.id)}><Trash2 size={16} /></button>
                          </div>
                        </div>

                        <div className="small" style={{ marginTop: 8 }}>
                          Data base: {formatDate(goal.date)} • Ciclo base: {itemCycleInfo(goal.date, currentCloseDay)}
                        </div>

                        <div className="progress-track">
                          <div className="progress-fill" style={{ width: `${progress}%` }} />
                        </div>

                        <div style={{ marginTop: 14 }}>
                          <div className="field-label">Adicionar aporte nesta meta</div>
                          <div className="form-grid">
                            <Field
                              label="Valor do aporte"
                              placeholder="Ex.: 300"
                              value={draft.value}
                              onChange={(e) => updateGoalDraft(goal.id, "value", e.target.value)}
                            />
                            <Field
                              label="Data do aporte"
                              type="date"
                              value={draft.date}
                              onChange={(e) => updateGoalDraft(goal.id, "date", e.target.value)}
                            />
                          </div>
                          <div className="insight info" style={{ marginTop: 12 }}>
                            Esse aporte entra no ciclo: <strong>{itemCycleInfo(draft.date, currentCloseDay)}</strong>
                          </div>
                          <div style={{ marginTop: 10 }}>
                            <button className="btn" onClick={() => addContributionToGoal(goal.id)}>
                              Adicionar aporte
                            </button>
                          </div>
                        </div>

                        <div style={{ marginTop: 16 }}>
                          <div className="field-label">Histórico de aportes</div>
                          <div style={{ display: "grid", gap: 8 }}>
                            {(goal.contributions || []).length === 0 ? (
                              <div className="small">Nenhum aporte ainda.</div>
                            ) : (
                              [...goal.contributions]
                                .sort((a, b) => compareDateStrings(a.date, b.date))
                                .map((contribution) => (
                                  <div
                                    key={contribution.id}
                                    style={{
                                      display: "flex",
                                      justifyContent: "space-between",
                                      gap: 12,
                                      alignItems: "center",
                                      border: "1px solid rgba(255,255,255,.06)",
                                      borderRadius: 14,
                                      padding: 10,
                                      background: "rgba(255,255,255,.03)",
                                    }}
                                  >
                                    <div className="small">
                                      {formatDate(contribution.date)} • {money(contribution.value)} • ciclo{" "}
                                      {itemCycleInfo(contribution.date, currentCloseDay)}
                                    </div>
                                    <button
                                      className="danger-btn"
                                      onClick={() => removeGoalContribution(goal.id, contribution.id)}
                                    >
                                      <Trash2 size={16} />
                                    </button>
                                  </div>
                                ))
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </Card>
          </div>
        )}

        {tab === "closing" && (
          <div style={{ display: "grid", gap: 14 }}>
            <Card>
              <div className="card-inner">
                <SectionTitle icon={<CheckCircle2 size={20} color="#60a5fa" />} title="Fechamento do ciclo" subtitle={`O ciclo fecha todo dia ${currentCloseDay}.`} />
                <div className="list-row"><span>Ciclo atual</span><strong>{currentCycleLabel}</strong></div>
                <div className="list-row"><span>Ganhos do ciclo</span><strong>{money(cycleSummary.incomeCurrent)}</strong></div>
                <div className="list-row"><span>Fixos do ciclo</span><strong>{money(cycleSummary.fixedCurrent)}</strong></div>
                <div className="list-row"><span>Variáveis do ciclo</span><strong>{money(cycleSummary.variableCurrent)}</strong></div>
                <div className="list-row"><span>Dívidas do ciclo</span><strong>{money(cycleSummary.debtsCurrent)}</strong></div>
                <div className="list-row"><span>Aportes em metas do ciclo</span><strong>{money(cycleSummary.goalsCurrent)}</strong></div>
                <div className="list-row"><span>Valor fora do ciclo</span><strong>{money(cycleSummary.futureOut)}</strong></div>
                <div style={{ marginTop: 12 }}>
                  <button className="btn" onClick={openCloseMonthModal}>Salvar e fechar ciclo</button>
                </div>
              </div>
            </Card>

            <Card>
              <div className="card-inner">
                <SectionTitle icon={<CalendarDays size={20} color="#7c3aed" />} title="Histórico de fechamentos" subtitle="Um abaixo do outro, com rolagem." />
                <div style={{ display: "grid", gap: 12, maxHeight: 420, overflowY: "auto", paddingRight: 6 }}>
                  {data.monthlyClosures.length === 0 ? (
                    <div className="small">Ainda não há fechamento salvo.</div>
                  ) : (
                    data.monthlyClosures.map((item) => (
                      <div key={item.id} className="item-card">
                        <div style={{ fontWeight: 700 }}>{item.monthLabel}</div>
                        <div className="small" style={{ marginTop: 6 }}>Salvo em {item.createdAt}</div>
                        <div className="small" style={{ marginTop: 8, lineHeight: 1.7 }}>
                          Ganhos: {money(item.summary.income)} • Fixos: {money(item.summary.fixed)} • Variáveis: {money(item.summary.variable)} • Dívidas: {money(item.summary.debts)} • Metas: {money(item.summary.goals || 0)} • Seguro: {money(item.summary.safeSpendNow || 0)} • Fora do ciclo: {money(item.summary.outOfCycle || 0)}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </Card>
          </div>
        )}

        {tab === "ai" && (
          <Card>
            <div className="card-inner">
              <SectionTitle icon={<MessageCircleMore size={20} color="#60a5fa" />} title="Assistente financeiro" subtitle="Agora entendendo metas com aportes." />
              <div className="ai-box">{aiReply}</div>
              <div style={{ height: 14 }} />
              <div className="grid-2">
                <div>
                  <div className="field-label">Pergunta</div>
                  <textarea className="textarea" placeholder="Ex.: quanto tenho reservado em metas?" value={question} onChange={(e) => setQuestion(e.target.value)} />
                </div>
                <div>
                  <div className="field-label">Perguntas rápidas</div>
                  <button className="btn" style={{ width: "100%", marginBottom: 12 }} onClick={askAI}>Perguntar</button>
                  <div style={{ display: "grid", gap: 10 }}>
                    <button className="btn-secondary" onClick={() => setQuestion("Quanto tenho reservado em metas?")}>Quanto tenho reservado em metas?</button>
                    <button className="btn-secondary" onClick={() => setQuestion("Quanto podemos gastar agora?")}>Quanto podemos gastar agora?</button>
                    <button className="btn-secondary" onClick={() => setQuestion("O que vence nos próximos 7 dias?")}>O que vence nos próximos 7 dias?</button>
                  </div>
                </div>
              </div>
            </div>
          </Card>
        )}
      </div>

      {editState.id && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <SectionTitle icon={<Pencil size={20} color="#60a5fa" />} title="Editar item" subtitle={`Seção: ${editState.section}`} />
            <div className="form-grid">
              {Object.keys(editState.values)
                .filter((key) => key !== "id" && key !== "contributions")
                .map((key) => (
                  <div key={key}>
                    <div className="field-label">{key}</div>
                    <input
                      className="input"
                      value={editState.values[key]}
                      onChange={(e) =>
                        setEditState((prev) => ({
                          ...prev,
                          values: { ...prev.values, [key]: e.target.value },
                        }))
                      }
                    />
                  </div>
                ))}
            </div>
            <div style={{ display: "flex", gap: 12, marginTop: 16, justifyContent: "flex-end" }}>
              <button className="btn-secondary" onClick={cancelEdit}>
                <X size={16} style={{ marginRight: 8, verticalAlign: "middle" }} />
                Cancelar
              </button>
              <button className="btn" onClick={saveEdit}>
                <CheckCircle2 size={16} style={{ marginRight: 8, verticalAlign: "middle" }} />
                Salvar edição
              </button>
            </div>
          </div>
        </div>
      )}

      {closeMonthModalOpen && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <SectionTitle
              icon={<TriangleAlert size={20} color="#f59e0b" />}
              title="Confirmar fechamento do ciclo"
              subtitle='Para confirmar, digite exatamente: Fechar Mês'
            />

            <div>
              <div className="field-label">Confirmação</div>
              <input
                className="input"
                value={closeMonthText}
                onChange={(e) => setCloseMonthText(e.target.value)}
                placeholder='Digite: Fechar Mês'
              />
            </div>

            <div style={{ display: "flex", gap: 12, marginTop: 16, justifyContent: "flex-end" }}>
              <button className="btn-secondary" onClick={() => setCloseMonthModalOpen(false)}>
                <X size={16} style={{ marginRight: 8, verticalAlign: "middle" }} />
                Cancelar
              </button>

              <button className="btn" onClick={closeCurrentMonth}>
                <CheckCircle2 size={16} style={{ marginRight: 8, verticalAlign: "middle" }} />
                Confirmar fechamento
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}