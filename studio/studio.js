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
  let chapters = [];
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
    $("poster-id").textContent = slotLabel(featured) + "  /  " + tr("试映", "SCREENING");
    $("feature-no").textContent = slotLabel(featured);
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
    trigger = clicked;
    $("player-title").textContent = name(group);
    $("video-error").hidden = true;
    chapters = group.video.chapters || [];
    const select = $("chapter");
    select.replaceChildren(...chapters.map((part, i) => new Option(clock(part.start) + "　" + part[lang], String(i))));
    show($("chapter-picker"), chapters.length > 0);
    $("video").src = mediaSource(group);
    $("player").showModal();
    $("close").focus();
    $("video").play().catch(() => { /* Native controls allow another play attempt. */ });
  }
  function renderIndex() {
    for (const b of filters) b.setAttribute("aria-pressed", String(b.dataset.filter === filter));
    const visible = groups.filter(g => filter === "all" || (filter === "playable" ? ready(g) : pending(g)));
    const rows = visible.map(group => {
      const row = make("li", "work" + (ready(group) ? " ready" : ""));
      const description = pending(group) ? "" : sample(group) ? tr("门户试映样片", "Portal test film") : title(group);
      row.append(make("span", "row-num", number(group.slot)), make("span", "row-name", name(group)),
                 make("span", "row-title", description), make("span", "status", status(group)));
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
    $("feedback").textContent = failed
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
    const part = chapters[Number($("chapter").value)];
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
    chapters = [];
    $("video").pause(); $("video").removeAttribute("src"); $("video").load();
    trigger?.focus({ preventScroll: true });
  });
  async function boot() {
    try {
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
