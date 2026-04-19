// Mock Data: 求职申请管理看板
const jobApplications = [
  {
    id: 1,
    companyName: "美团",
    position: "前端开发工程师（校招）",
    stage: "准备投递",
    deadline: "2026-04-25 23:59",
    interviewTime: null
  },
  {
    id: 2,
    companyName: "字节跳动",
    position: "客户端开发工程师（校招）",
    stage: "已投递",
    deadline: "2026-04-22 18:00",
    interviewTime: null
  },
  {
    id: 3,
    companyName: "腾讯",
    position: "产品经理培训生",
    stage: "笔试",
    deadline: "2026-04-20 20:00",
    interviewTime: "2026-04-23 19:30"
  },
  {
    id: 4,
    companyName: "阿里巴巴",
    position: "数据分析师（应届生）",
    stage: "面试中",
    deadline: "2026-05-01 17:00",
    interviewTime: "2026-04-21 14:00"
  },
  {
    id: 5,
    companyName: "京东",
    position: "运营培训生",
    stage: "Offer",
    deadline: "2026-04-30 12:00",
    interviewTime: "2026-04-15 10:00"
  },
  {
    id: 6,
    companyName: "拼多多",
    position: "后端开发工程师（校招）",
    stage: "已投递",
    deadline: "2026-04-27 23:59",
    interviewTime: null
  },
  {
    id: 7,
    companyName: "小米",
    position: "测试开发工程师（应届）",
    stage: "笔试",
    deadline: "2026-04-24 21:00",
    interviewTime: "2026-04-26 09:30"
  },
  {
    id: 8,
    companyName: "网易",
    position: "游戏策划（校招）",
    stage: "准备投递",
    deadline: "2026-05-03 18:00",
    interviewTime: null
  },
  {
    id: 9,
    companyName: "快手",
    position: "增长产品经理",
    stage: "面试中",
    deadline: "2026-04-29 19:00",
    interviewTime: "2026-04-22 16:30"
  },
  {
    id: 10,
    companyName: "滴滴",
    position: "算法工程师（应届）",
    stage: "已投递",
    deadline: "2026-04-28 23:59",
    interviewTime: null
  },
  {
    id: 11,
    companyName: "华为",
    position: "软件开发工程师",
    stage: "Offer",
    deadline: "2026-04-30 17:00",
    interviewTime: "2026-04-16 15:00"
  },
  {
    id: 12,
    companyName: "百度",
    position: "AI产品实习转正",
    stage: "面试中",
    deadline: "2026-04-26 20:00",
    interviewTime: "2026-04-20 11:00"
  }
];

const KANBAN_STAGES = [
  { key: "prepare", label: "准备投递" },
  { key: "applied", label: "已投递" },
  { key: "test", label: "笔试/测评" },
  { key: "interview", label: "面试中" },
  { key: "result", label: "结果(Offer/拒绝)" }
];

const filterState = {
  keyword: "",
  stageKeys: new Set(KANBAN_STAGES.map((stage) => stage.key)),
  startDate: "",
  endDate: ""
};

const uiState = {
  currentView: "kanban",
  listCompanyKeyword: ""
};

const modalApi = {
  open: () => {},
  close: () => {}
};

const jobTimelineMap = new Map();

function getStageKey(stage) {
  if (stage === "准备投递") return "prepare";
  if (stage === "已投递") return "applied";
  if (stage.includes("笔试") || stage.includes("测评")) return "test";
  if (stage === "面试中") return "interview";
  if (stage.includes("Offer") || stage.includes("拒绝")) return "result";
  return "prepare";
}

function parseDateTime(dateTimeText) {
  if (!dateTimeText) return null;
  return new Date(dateTimeText.replace(" ", "T"));
}

function parseDateOnly(dateText) {
  if (!dateText) return null;
  const date = new Date(`${dateText}T00:00:00`);
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

function formatDateInputValue(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDateTimeText(date) {
  if (!date || Number.isNaN(date.getTime())) return "-";
  return formatTimelineDate(date);
}

function formatDateCN(dateText) {
  const date = parseDateOnly(dateText) || parseDateTime(dateText);
  if (!date || Number.isNaN(date.getTime())) return "-";
  return `${date.getMonth() + 1}月${date.getDate()}日`;
}

function getSubmitTime(item) {
  if (item.submitTime) return item.submitTime;

  const ddl = parseDateTime(item.deadline);
  if (!ddl || Number.isNaN(ddl.getTime())) return "-";

  const submit = new Date(ddl);
  submit.setDate(submit.getDate() - (8 + (item.id % 5)));
  submit.setHours(10 + (item.id % 4), 0, 0, 0);
  return formatDateTimeText(submit);
}

function getLastFollowUpTime(item) {
  if (item.lastFollowUpTime) return item.lastFollowUpTime;

  const interview = parseDateTime(item.interviewTime);
  if (interview && !Number.isNaN(interview.getTime())) {
    const follow = new Date(interview);
    follow.setDate(follow.getDate() - 1);
    return formatDateTimeText(follow);
  }

  const submitText = getSubmitTime(item);
  const submit = parseDateTime(submitText);
  if (!submit || Number.isNaN(submit.getTime())) return "-";

  const follow = new Date(submit);
  follow.setDate(follow.getDate() + 2);
  return formatDateTimeText(follow);
}

function initJobTimelines() {
  jobApplications.forEach((item) => {
    if (jobTimelineMap.has(item.id)) return;

    const submitDate = parseDateTime(getSubmitTime(item));
    const fallbackDate = parseDateTime(item.deadline) || new Date();
    const nodes = [];

    if (submitDate && !Number.isNaN(submitDate.getTime())) {
      nodes.push({ type: "投递简历", date: formatDateInputValue(submitDate) });
    }

    if (item.stage.includes("笔试") || item.stage.includes("测评") || item.stage === "面试中" || item.stage.includes("Offer")) {
      const testDate = submitDate ? new Date(submitDate) : new Date(fallbackDate);
      testDate.setDate(testDate.getDate() + 4);
      nodes.push({ type: "笔试", date: formatDateInputValue(testDate) });
    }

    if (item.interviewTime) {
      const interviewDate = parseDateTime(item.interviewTime);
      if (interviewDate && !Number.isNaN(interviewDate.getTime())) {
        nodes.push({ type: "一面", date: formatDateInputValue(interviewDate) });
      }
    }

    if (item.stage.includes("Offer") || item.stage.includes("拒绝")) {
      const resultDate = item.interviewTime
        ? new Date(parseDateTime(item.interviewTime))
        : new Date(fallbackDate);
      resultDate.setDate(resultDate.getDate() + 3);
      nodes.push({
        type: item.stage.includes("Offer") ? "Offer" : "拒绝",
        date: formatDateInputValue(resultDate)
      });
    }

    nodes.sort((a, b) => parseDateOnly(a.date) - parseDateOnly(b.date));
    jobTimelineMap.set(item.id, nodes);
  });
}

function renderJobTimeline(jobId) {
  const timelineRoot = document.getElementById("timeline-list");
  if (!timelineRoot) return;

  const nodes = jobTimelineMap.get(jobId) || [];
  if (!nodes.length) {
    timelineRoot.innerHTML = '<div class="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-4 text-center text-xs text-slate-500">暂无时间线节点</div>';
    return;
  }

  timelineRoot.innerHTML = nodes
    .map((node) => {
      return `
        <div class="timeline-item">
          <div class="flex items-center justify-between gap-2">
            <p class="text-xs font-bold text-slate-700">${formatDateCN(node.date)}</p>
            <span class="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">${node.type}</span>
          </div>
          <p class="mt-1 text-sm text-slate-700">${node.type}</p>
        </div>
      `;
    })
    .join("");
}

function getDaysToDeadline(deadlineText) {
  const deadline = parseDateTime(deadlineText);
  if (!deadline || Number.isNaN(deadline.getTime())) return null;

  const now = new Date();
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.ceil((deadline - now) / msPerDay);
}

function getCompanyAbbr(companyName) {
  const name = (companyName || "").trim();
  if (!name) return "NA";

  if (/^[A-Za-z\s]+$/.test(name)) {
    const parts = name.split(/\s+/).filter(Boolean);
    return parts.slice(0, 2).map((p) => p[0].toUpperCase()).join("") || "NA";
  }

  return name.slice(0, 2);
}

function getDeadlineBadge(daysLeft) {
  if (daysLeft === null) {
    return '<span class="rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600">DDL: -</span>';
  }

  if (daysLeft < 0) {
    return `<span class="rounded-md bg-red-100 px-2 py-1 text-xs font-semibold text-red-700">已过期 ${Math.abs(daysLeft)} 天</span>`;
  }

  if (daysLeft < 3) {
    return `<span class="rounded-md bg-red-100 px-2 py-1 text-xs font-semibold text-red-700">DDL ${daysLeft} 天</span>`;
  }

  return `<span class="rounded-md bg-emerald-100 px-2 py-1 text-xs font-medium text-emerald-700">DDL ${daysLeft} 天</span>`;
}

function createKanbanCard(item) {
  const daysLeft = getDaysToDeadline(item.deadline);
  const companyAbbr = getCompanyAbbr(item.companyName);

  return `
    <article
      class="kanban-card cursor-pointer rounded-xl border border-slate-200 bg-white p-3 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
      data-job-id="${item.id}"
      role="button"
      tabindex="0"
      aria-label="查看 ${item.companyName} ${item.position} 详情"
    >
      <div class="flex items-start justify-between gap-3">
        <div class="flex items-center gap-2">
          <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sky-100 text-xs font-bold text-sky-700">
            ${companyAbbr}
          </div>
          <div>
            <p class="text-xs text-slate-500">${item.companyName}</p>
            <h3 class="line-clamp-2 text-sm font-semibold leading-5 text-slate-800">${item.position}</h3>
          </div>
        </div>
      </div>
      <div class="mt-3 flex items-center justify-between">
        <span class="text-xs text-slate-500">${item.deadline || "无截止"}</span>
        ${getDeadlineBadge(daysLeft)}
      </div>
    </article>
  `;
}

function renderKanbanBoard(data) {
  const root = document.getElementById("kanban-columns");
  if (!root) return;

  const grouped = {
    prepare: [],
    applied: [],
    test: [],
    interview: [],
    result: []
  };

  data.forEach((item) => {
    const key = getStageKey(item.stage || "");
    grouped[key].push(item);
  });

  root.innerHTML = KANBAN_STAGES
    .map((stage) => {
      const cards = grouped[stage.key]
        .map((item) => createKanbanCard(item))
        .join("");

      return `
        <section class="rounded-xl border border-slate-200 bg-slate-50 p-3">
          <header class="mb-3 flex items-center justify-between">
            <h3 class="text-sm font-bold text-slate-700">${stage.label}</h3>
            <span class="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-slate-600">${grouped[stage.key].length}</span>
          </header>
          <div class="space-y-3">
            ${cards || '<div class="rounded-lg border border-dashed border-slate-300 bg-white px-3 py-4 text-center text-xs text-slate-400">暂无记录</div>'}
          </div>
        </section>
      `;
    })
    .join("");
}

function renderListView(data) {
  const tableBody = document.getElementById("list-table-body");
  const emptyTip = document.getElementById("list-empty-tip");
  if (!tableBody || !emptyTip) return;

  const keyword = uiState.listCompanyKeyword.trim().toLowerCase();
  const listData = keyword
    ? data.filter((item) => item.companyName.toLowerCase().includes(keyword))
    : data;

  if (!listData.length) {
    tableBody.innerHTML = "";
    emptyTip.classList.remove("hidden");
    return;
  }

  emptyTip.classList.add("hidden");
  tableBody.innerHTML = listData
    .map((item) => {
      return `
        <tr class="hover:bg-slate-50">
          <td class="px-3 py-3 font-semibold text-slate-800">${item.companyName}</td>
          <td class="px-3 py-3 text-slate-700">${item.position}</td>
          <td class="px-3 py-3"><span class="rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">${item.stage}</span></td>
          <td class="px-3 py-3 text-slate-600">${getSubmitTime(item)}</td>
          <td class="px-3 py-3 text-slate-600">${getLastFollowUpTime(item)}</td>
          <td class="px-3 py-3">
            <div class="flex items-center gap-2">
              <button type="button" data-action="view" data-job-id="${item.id}" class="list-action-btn rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700">查看</button>
              <button type="button" data-action="delete" data-job-id="${item.id}" class="list-action-btn rounded-md border border-red-200 bg-red-50 px-2 py-1 text-xs font-semibold text-red-700">删除</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");
}

function setViewMode(view) {
  const kanbanView = document.getElementById("kanban-view");
  const listView = document.getElementById("list-view");
  const kanbanBtn = document.getElementById("view-kanban-btn");
  const listBtn = document.getElementById("view-list-btn");
  if (!kanbanView || !listView || !kanbanBtn || !listBtn) return;

  uiState.currentView = view;
  const isKanban = view === "kanban";

  kanbanView.classList.toggle("hidden", !isKanban);
  listView.classList.toggle("hidden", isKanban);

  kanbanBtn.className = isKanban
    ? "rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition"
    : "rounded-md px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100";

  listBtn.className = !isKanban
    ? "rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition"
    : "rounded-md px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100";
}

function setupViewSwitch() {
  const kanbanBtn = document.getElementById("view-kanban-btn");
  const listBtn = document.getElementById("view-list-btn");
  const listSearch = document.getElementById("list-company-search");
  const listTableBody = document.getElementById("list-table-body");

  if (kanbanBtn) {
    kanbanBtn.addEventListener("click", () => {
      setViewMode("kanban");
    });
  }

  if (listBtn) {
    listBtn.addEventListener("click", () => {
      setViewMode("list");
      applyFiltersAndRender();
    });
  }

  if (listSearch) {
    listSearch.addEventListener("input", () => {
      uiState.listCompanyKeyword = listSearch.value;
      applyFiltersAndRender();
    });
  }

  if (listTableBody) {
    listTableBody.addEventListener("click", (event) => {
      const button = event.target.closest(".list-action-btn");
      if (!button) return;

      const jobId = Number(button.dataset.jobId);
      const action = button.dataset.action;
      const job = jobApplications.find((item) => item.id === jobId);
      if (!job) return;

      if (action === "view") {
        modalApi.open(job);
        return;
      }

      if (action === "delete") {
        const ok = window.confirm(`确定删除 ${job.companyName} - ${job.position} 吗？`);
        if (!ok) return;

        const index = jobApplications.findIndex((item) => item.id === jobId);
        if (index >= 0) {
          jobApplications.splice(index, 1);
          applyFiltersAndRender();
        }
      }
    });
  }

  setViewMode("kanban");
}

function getTimeDiffDays(targetDate) {
  const now = new Date();
  return (targetDate - now) / (24 * 60 * 60 * 1000);
}

function getUrgencyClass(daysLeft) {
  if (daysLeft < 1) return "bg-red-50 border-red-200";
  if (daysLeft < 3) return "bg-amber-50 border-amber-200";
  return "bg-sky-50 border-sky-200";
}

function getUrgencyBadge(daysLeft) {
  if (daysLeft < 1) {
    return '<span class="rounded-md bg-red-100 px-2 py-1 text-[11px] font-semibold text-red-700">24h 内</span>';
  }
  if (daysLeft < 3) {
    return '<span class="rounded-md bg-amber-100 px-2 py-1 text-[11px] font-semibold text-amber-700">3天内</span>';
  }
  return '<span class="rounded-md bg-sky-100 px-2 py-1 text-[11px] font-semibold text-sky-700">本周</span>';
}

function buildUpcomingSchedule(data, withinDays = 7) {
  const events = [];

  data.forEach((item) => {
    const deadline = parseDateTime(item.deadline);
    if (deadline && !Number.isNaN(deadline.getTime())) {
      const diffDays = getTimeDiffDays(deadline);
      if (diffDays >= 0 && diffDays <= withinDays) {
        events.push({
          type: "ddl",
          time: deadline,
          companyName: item.companyName,
          position: item.position,
          stage: item.stage,
          label: "网申截止",
          daysLeft: diffDays
        });
      }
    }

    const interview = parseDateTime(item.interviewTime);
    if (interview && !Number.isNaN(interview.getTime())) {
      const diffDays = getTimeDiffDays(interview);
      if (diffDays >= 0 && diffDays <= withinDays) {
        events.push({
          type: "interview",
          time: interview,
          companyName: item.companyName,
          position: item.position,
          stage: item.stage,
          label: "面试安排",
          daysLeft: diffDays
        });
      }
    }
  });

  events.sort((a, b) => a.time - b.time);
  return events;
}

function formatTimelineDate(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hour = String(date.getHours()).padStart(2, "0");
  const minute = String(date.getMinutes()).padStart(2, "0");
  return `${month}-${day} ${hour}:${minute}`;
}

function renderUpcomingTimeline(data) {
  const timelineRoot = document.getElementById("upcoming-timeline");
  if (!timelineRoot) return;

  const upcomingEvents = buildUpcomingSchedule(data, 7);
  if (!upcomingEvents.length) {
    timelineRoot.innerHTML = `
      <div class="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-6 text-center text-sm text-slate-500">
        未来 7 天暂无紧急日程
      </div>
    `;
    return;
  }

  timelineRoot.innerHTML = upcomingEvents
    .map((event) => {
      const urgencyClass = getUrgencyClass(event.daysLeft);
      const urgencyBadge = getUrgencyBadge(event.daysLeft);
      const icon = event.type === "ddl" ? "fa-hourglass-end" : "fa-user-check";

      return `
        <article class="relative rounded-xl border p-3 shadow-sm ${urgencyClass}">
          <div class="absolute left-3 top-4 h-[calc(100%-1rem)] w-px bg-slate-200"></div>
          <div class="relative flex items-start gap-3">
            <div class="z-10 mt-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-white text-[11px] text-slate-600 ring-2 ring-white">
              <i class="fa-solid ${icon}"></i>
            </div>
            <div class="min-w-0 flex-1">
              <div class="flex items-center justify-between gap-2">
                <p class="text-xs font-semibold text-slate-700">${event.label}</p>
                ${urgencyBadge}
              </div>
              <p class="mt-1 text-sm font-bold text-slate-900">${event.companyName}</p>
              <p class="line-clamp-1 text-xs text-slate-600">${event.position}</p>
              <div class="mt-2 flex items-center justify-between text-[11px] text-slate-500">
                <span>${formatTimelineDate(event.time)}</span>
                <span>阶段：${event.stage}</span>
              </div>
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

function readStageFilters() {
  const checkedKeys = Array.from(document.querySelectorAll(".stage-filter:checked"))
    .map((input) => input.value);

  if (!checkedKeys.length) return new Set();
  return new Set(checkedKeys);
}

function matchesDateRange(item, startDateText, endDateText) {
  if (!startDateText && !endDateText) return true;

  const deadline = parseDateTime(item.deadline);
  if (!deadline || Number.isNaN(deadline.getTime())) return false;

  const deadlineDay = new Date(deadline);
  deadlineDay.setHours(0, 0, 0, 0);

  const start = parseDateOnly(startDateText);
  const end = parseDateOnly(endDateText);

  if (start && deadlineDay < start) return false;
  if (end && deadlineDay > end) return false;

  return true;
}

function filterApplications(data) {
  return data.filter((item) => {
    const stageKey = getStageKey(item.stage || "");
    if (!filterState.stageKeys.has(stageKey)) return false;

    const keyword = filterState.keyword.trim().toLowerCase();
    if (keyword) {
      const source = `${item.companyName} ${item.position}`.toLowerCase();
      if (!source.includes(keyword)) return false;
    }

    return matchesDateRange(item, filterState.startDate, filterState.endDate);
  });
}

function updateResultCount(count) {
  const resultCount = document.getElementById("filter-result-count");
  if (resultCount) resultCount.textContent = `${count} 条`;
}

function applyFiltersAndRender() {
  const filtered = filterApplications(jobApplications);
  renderKanbanBoard(filtered);
  renderListView(filtered);
  renderUpcomingTimeline(filtered);
  updateResultCount(filtered.length);
}

function setupFilterControls() {
  const keywordInput = document.getElementById("keyword-input");
  const dateStart = document.getElementById("date-start");
  const dateEnd = document.getElementById("date-end");
  const resetBtn = document.getElementById("reset-filters-btn");
  const stageInputs = document.querySelectorAll(".stage-filter");
  const quickRangeBtns = document.querySelectorAll(".quick-range-btn");

  if (!keywordInput || !dateStart || !dateEnd || !resetBtn || !stageInputs.length) {
    applyFiltersAndRender();
    return;
  }

  keywordInput.addEventListener("input", () => {
    filterState.keyword = keywordInput.value;
    applyFiltersAndRender();
  });

  function setQuickRangeActive(daysText) {
    quickRangeBtns.forEach((btn) => {
      const isActive = btn.dataset.days === daysText;
      btn.classList.toggle("border-emerald-500", isActive);
      btn.classList.toggle("bg-emerald-50", isActive);
      btn.classList.toggle("text-emerald-700", isActive);
      btn.classList.toggle("border-slate-300", !isActive);
      btn.classList.toggle("bg-white", !isActive);
      btn.classList.toggle("text-slate-600", !isActive);
    });
  }

  stageInputs.forEach((input) => {
    input.addEventListener("change", (event) => {
      const checkedCount = Array.from(stageInputs).filter((item) => item.checked).length;
      if (checkedCount === 0) {
        event.target.checked = true;
        return;
      }

      filterState.stageKeys = readStageFilters();
      applyFiltersAndRender();
    });
  });

  dateStart.addEventListener("change", () => {
    filterState.startDate = dateStart.value;
    setQuickRangeActive("custom");
    applyFiltersAndRender();
  });

  dateEnd.addEventListener("change", () => {
    filterState.endDate = dateEnd.value;
    setQuickRangeActive("custom");
    applyFiltersAndRender();
  });

  quickRangeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const daysText = btn.dataset.days;
      const today = new Date();

      if (daysText === "") {
        dateStart.value = "";
        dateEnd.value = "";
      } else {
        const days = Number(daysText);
        const end = new Date(today);
        end.setDate(end.getDate() + days);

        dateStart.value = formatDateInputValue(today);
        dateEnd.value = formatDateInputValue(end);
      }

      filterState.startDate = dateStart.value;
      filterState.endDate = dateEnd.value;
      setQuickRangeActive(daysText);
      applyFiltersAndRender();
    });
  });

  resetBtn.addEventListener("click", () => {
    keywordInput.value = "";
    dateStart.value = "";
    dateEnd.value = "";
    stageInputs.forEach((input) => {
      input.checked = true;
    });

    filterState.keyword = "";
    filterState.startDate = "";
    filterState.endDate = "";
    filterState.stageKeys = readStageFilters();

    setQuickRangeActive("");
    applyFiltersAndRender();
  });

  filterState.stageKeys = readStageFilters();
  setQuickRangeActive("");
  applyFiltersAndRender();
}

function setupJobModal() {
  const modal = document.getElementById("job-modal");
  const closeBtn = document.getElementById("modal-close-btn");
  const saveBtn = document.getElementById("modal-save-btn");
  const kanbanRoot = document.getElementById("kanban-columns");
  const timelineType = document.getElementById("timeline-node-type");
  const timelineDate = document.getElementById("timeline-node-date");
  const timelineAddBtn = document.getElementById("timeline-add-btn");

  const titleEl = document.getElementById("job-modal-title");
  const companyEl = document.getElementById("modal-company");
  const stageEl = document.getElementById("modal-stage");
  const deadlineEl = document.getElementById("modal-deadline");
  const interviewEl = document.getElementById("modal-interview");
  const noteEl = document.getElementById("modal-note");

  if (!modal || !closeBtn || !saveBtn || !kanbanRoot) return;

  let activeJobId = null;

  function closeModal() {
    modal.classList.remove("is-open");
    setTimeout(() => {
      modal.classList.add("hidden");
    }, 200);
    activeJobId = null;
  }

  function openModal(job) {
    titleEl.textContent = job.position || "-";
    companyEl.textContent = job.companyName || "-";
    stageEl.textContent = job.stage || "-";
    deadlineEl.textContent = job.deadline || "-";
    interviewEl.textContent = job.interviewTime || "待安排";
    noteEl.value = "";
    if (timelineDate) {
      timelineDate.value = formatDateInputValue(new Date());
    }
    renderJobTimeline(job.id);

    modal.classList.remove("hidden");
    requestAnimationFrame(() => {
      modal.classList.add("is-open");
    });
    activeJobId = job.id;
  }

  modalApi.open = openModal;
  modalApi.close = closeModal;

  if (timelineAddBtn && timelineType && timelineDate) {
    timelineAddBtn.addEventListener("click", () => {
      if (activeJobId === null) return;
      if (!timelineDate.value) return;

      const nodes = jobTimelineMap.get(activeJobId) || [];
      nodes.push({
        type: timelineType.value,
        date: timelineDate.value
      });

      nodes.sort((a, b) => parseDateOnly(a.date) - parseDateOnly(b.date));
      jobTimelineMap.set(activeJobId, nodes);
      renderJobTimeline(activeJobId);
    });
  }

  kanbanRoot.addEventListener("click", (event) => {
    const card = event.target.closest(".kanban-card");
    if (!card) return;

    const jobId = Number(card.dataset.jobId);
    const job = jobApplications.find((item) => item.id === jobId);
    if (!job) return;

    openModal(job);
  });

  kanbanRoot.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;

    const card = event.target.closest(".kanban-card");
    if (!card) return;

    event.preventDefault();
    const jobId = Number(card.dataset.jobId);
    const job = jobApplications.find((item) => item.id === jobId);
    if (!job) return;

    openModal(job);
  });

  closeBtn.addEventListener("click", closeModal);

  saveBtn.addEventListener("click", () => {
    if (activeJobId !== null) closeModal();
  });

  modal.addEventListener("click", (event) => {
    if (event.target === modal) closeModal();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !modal.classList.contains("hidden")) {
      closeModal();
    }
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initJobTimelines();
  setupViewSwitch();
  setupJobModal();
  setupFilterControls();
  console.log("Mock Data Loaded:", jobApplications);
});
