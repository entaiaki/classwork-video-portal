(() => {
  const $ = id => document.getElementById(id);
  const query = new URLSearchParams(location.search);
  const filters = [...document.querySelectorAll("[data-filter]")];
  const captions = [...document.querySelectorAll("[data-en]")];
  captions.forEach(node => { node.dataset.zh = node.textContent; });
  let lang = query.get("lang") === "en" ? "en" : "zh";
  let filter = filters.some(b => b.dataset.filter === query.get("f")) ? query.get("f") : "all";
  let groups = [], featured, loaded = false, failed = false, trigger;
  const tr = (zh, en) => lang === "zh" ? zh : en;
  const number = value => String(value).padStart(2, "0");
  const slotLabel = group => "G" + number(group.slot);
  const name = group => group["name_" + lang] || slotLabel(group);
  const title = group => group["title_" + lang] || "";
  const ready = group => group.status === "ready" && !!group.video?.src;
  const pending = group => !group.status || group.status === "empty";
  const sample = group => group.video?.src === "media/samples/sample-demo.mp4";
  const asset = path => window.framePreview?.assets?.[path] || new URL(path, new URL("../", document.baseURI)).href;
  const mediaSource = group => (sample(group) && window.framePreview?.video) || asset(group.video.src);
  const clock = seconds => Math.floor(seconds / 60) + ":" + number(Math.floor(seconds % 60));
  const workId = query.get("work");
  let project, missing = false, chapters = [], files = [];
  if (workId) filter = "all";
  const unavailable = () => tr("视频暂时无法播放。请稍后再试。", "This video is unavailable. Please try again later.");
  const status = group => ready(group) ? tr("可播放", "Playable") : pending(group) ? tr("待提交", "Pending") : tr("不可播放", "Unavailable");
  const show = (element, display) => { element.hidden = !display; };
  function make(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    if (text) node.textContent = text;
    return node;
  }
  function updateAddress() {
    const url = new URL(location.href);
    if (lang === "en") url.searchParams.set("lang", lang);
    else url.searchParams.delete("lang");
    if (filter !== "all") url.searchParams.set("f", filter);
    else url.searchParams.delete("f");
    try { history.replaceState(null, "", url); } catch { /* Local-file previews can restrict URL updates. */ }
  }
  function renderFeature() {
    show($("feature"), !!featured);
    if (!featured) return;
    const isSample = sample(featured);
    const portrait = featured.cover_layout === "portrait";
    const customCover = !!featured.cover && !featured.cover.endsWith("/placeholder-cover.svg");
    const label = project ? (project.sourceGroup ? "FILM" : "CUT " + number(featured.slot)) : slotLabel(featured);
    $("poster-id").textContent = label + "  /  " + tr("试映", "SCREENING");
    $("feature-no").textContent = label;
    $("feature-name").textContent = name(featured);
    $("feature-description").textContent = isSample
      ? tr("这段无声短片用来测试放映效果，由作品门户提供。", "A silent test film made for the portal’s first screening.")
      : featured["description_" + lang] || title(featured);
    const video = featured.video;
    const details = [];
    if (video.duration_seconds) details.push(clock(video.duration_seconds));
    if (video.chapters?.length) details.push(tr(video.chapters.length + " 个选段", video.chapters.length + " excerpts"));
    if (details.length) details.push("MP4");
    $("feature-format").textContent = isSample ? tr("00:03  /  无声  /  MP4", "00:03  /  SILENT  /  MP4") : details.join("  /  ");
    $("poster-play").setAttribute("aria-label", tr("播放", "Play") + " " + name(featured));
    show($("feature-cover"), customCover);
    show($("film"), !customCover || portrait);
    $("poster-word").firstChild.nodeValue = featured.poster_label || "Taste";
    show($("poster-word"), !!featured.poster_label || (isSample && !customCover));
    $("poster").classList.toggle("portrait", customCover && portrait);
    $("poster").classList.toggle("has-photo", customCover);
    if (customCover) $("feature-cover").src = asset(featured.cover);
  }
  function play(group, clicked) {
    if (!ready(group)) return;
    const dialog = $("player");
    const video = $("video");
    if (!dialog.open) trigger = clicked;
    $("player-title").textContent = project?.sourceGroup ? project.title[lang] : name(group);
    $("video-error").hidden = true;
    chapters = group.video.chapters || [];
    files = !chapters.length && project?.groups.length > 1 ? project.groups : [];
    const select = $("chapter");
    const options = chapters.length
      ? chapters.map((part, i) => new Option(clock(part.start) + "　" + part[lang], String(i)))
      : files.map((part, i) => new Option(name(part), String(i)));
    select.replaceChildren(...options);
    if (files.length) select.selectedIndex = files.indexOf(group);
    show($("chapter-picker"), options.length > 0);
    video.onloadedmetadata = group.startAt ? () => { video.currentTime = group.startAt; } : null;
    video.src = mediaSource(group);
    if (!dialog.open) {
      dialog.showModal();
      $("close").focus();
    }
    video.play().catch(() => { /* Native controls allow another play attempt. */ });
  }
  function renderIndex() {
    for (const b of filters) b.setAttribute("aria-pressed", String(b.dataset.filter === filter));
    const visible = groups.filter(g => filter === "all" || (filter === "playable" ? ready(g) : pending(g)));
    const rows = visible.map(group => {
      const row = make("li", "work" + (ready(group) ? " ready" : ""));
      const description = pending(group) ? "" : sample(group) ? tr("门户试映样片", "Portal test film") : title(group);
      row.append(make("span", "row-num", number(group.slot)), make("span", "row-name", name(group)),
                 make("span", "row-title", project?.sourceGroup ? clock(group.startAt) : description),
                 make("span", "status", project ? clock(group.seconds) : status(group)));
      if (project && !project.sourceGroup) {
        const thumb = new Image();
        thumb.src = asset(group.cover); thumb.alt = ""; thumb.loading = "lazy";
        thumb.className = "cut-thumb";
        row.firstElementChild.replaceChildren(thumb);
      }
      if (ready(group)) {
        const btn = make("button", "row-play");
        btn.type = "button";
        btn.setAttribute("aria-label", tr("播放", "Play") + " " + name(group));
        btn.append(make("i", "triangle"));
        btn.addEventListener("click", () => play(group, btn));
        row.append(btn);
      }
      return row;
    });
    $("works").replaceChildren(...rows);
    $("feedback").textContent = missing ? tr("这个作品链接已失效。请从全部作品重新选择。", "This project link is unavailable. Choose a film from All projects.")
      : failed
      ? tr("无法读取作品清单。请通过本地预览地址打开此页。", "The works list could not load. Open this page through the local preview server.")
      : loaded && !rows.length ? tr("这一分类暂时没有作品。", "No works in this category yet.") : "";
  }
  function render() {
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
    document.title = tr("放映簿 · 班级作品集", "Frame Index · Classwork films");
    captions.forEach(node => { node.textContent = node.dataset[lang]; });
    $("language").textContent = tr("EN", "中文");
    $("language").setAttribute("aria-label", tr("Switch to English", "切换到中文"));
    $("close").setAttribute("aria-label", tr("关闭播放器", "Close player"));
    $("group-count").textContent = loaded ? number(groups.length) : "";
    $("available-count").textContent = number(groups.filter(ready).length);
    $("pending-count").textContent = number(groups.filter(pending).length);
    const home = new URL("../", document.baseURI);
    if (lang === "en") home.searchParams.set("lang", "en");
    if (project) home.hash = project.id;
    $("all-projects").href = home.href;
    if (workId) {
      document.body.classList.add("project-detail");
      const heading = project?.title[lang] || (missing ? tr("找不到这部作品", "Project not found") : tr("作品放映室", "Screening room"));
      document.title = heading + " · Frame Index";
      $("title").textContent = heading;
      $("index-label").textContent = tr("作品片段", "Project excerpts");
      document.querySelector(".nav-index").textContent = tr("片段目录", "Excerpts");
      $("ready-label").textContent = tr("可播放片段", "Excerpts");
      $("project-summary").textContent = project?.summary[lang] || "";
      show($("project-summary"), !!project);
      show($("pending-stat"), false);
      show(document.querySelector(".filters"), false);
    }
    show($("stats"), loaded);
    renderFeature();
    renderIndex();
  }
  $("language").addEventListener("click", () => {
    lang = lang === "zh" ? "en" : "zh";
    updateAddress(); render();
  });
  filters.forEach(button => button.addEventListener("click", () => {
    filter = button.dataset.filter;
    updateAddress(); renderIndex();
  }));
  [$("poster-play"), $("feature-play")].forEach(button =>
    button.addEventListener("click", () => play(featured, button)));
  $("feature-cover").addEventListener("error", () => {
    $("feature-cover").hidden = true;
    $("film").hidden = false;
  });
  $("chapter").addEventListener("change", () => {
    const index = Number($("chapter").value);
    if (files.length) {
      play(files[index], $("chapter"));
      return;
    }
    const part = chapters[index];
    if (part) $("video").currentTime = part.start;
  });
  $("video").addEventListener("timeupdate", () => {
    if (!chapters.length) return;
    let index = 0;
    while (index + 1 < chapters.length && chapters[index + 1].start <= $("video").currentTime) index++;
    $("chapter").selectedIndex = index;
  });
  $("video").addEventListener("error", () => {
    if (!$("player").open) return;
    $("video-error").textContent = unavailable();
    $("video-error").hidden = false;
  });
  $("close").addEventListener("click", () => $("player").close());
  $("player").addEventListener("click", e => { if (e.target === $("player")) $("player").close(); });
  $("player").addEventListener("close", () => {
    chapters = []; files = [];
    $("video").onloadedmetadata = null;
    $("video").pause(); $("video").removeAttribute("src"); $("video").load();
    trigger?.focus({ preventScroll: true });
  });
  async function boot() {
    try {
      if (workId) {
        project = (await window.FrameCollection.load()).find(item => item.id === workId);
        if (project) {
          groups = project.groups; featured = project.feature; loaded = true;
        } else {
          missing = true;
        }
        render(); return;
      }
      let data = window.framePreview?.data;
      if (!data) {
        const res = await fetch(asset("data/works.json"));
        if (!res.ok) throw Error("Manifest HTTP " + res.status);
        data = await res.json();
      }
      const slots = new Map(data.groups.map(group => [Number(group.slot), group]));
      groups = Array.from({length: 10}, (_, index) => slots.get(index + 1) || {
        slot: index + 1, status: "empty", name_zh: "第 " + (index + 1) + " 组", name_en: "Group " + (index + 1)
      });
      featured = groups.find(ready);
      loaded = true;
    } catch { failed = true; }
    render();
  }
  render();
  boot();
})();
