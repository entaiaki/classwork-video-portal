(() => {
  const $ = id => document.getElementById(id);
  const captions = [...document.querySelectorAll("[data-en]")];
  captions.forEach(node => { node.dataset.zh = node.textContent; });
  let lang = new URLSearchParams(location.search).get("lang") === "en" ? "en" : "zh";
  const tr = (zh, en) => lang === "zh" ? zh : en;
  const number = value => String(value).padStart(2, "0");
  const duration = s => Math.floor(s / 60) + ":" + number(s % 60);
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let projects = [], featured = 0, observer, currentRow, frame = 0;
  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  }
  function positionLens() {
    const strip = $("selector"), button = strip.children[featured];
    if (!button) return;
    strip.style.setProperty("--lens-x",button.offsetLeft + "px");
    strip.style.setProperty("--lens-width",button.offsetWidth + "px");
  }
  new ResizeObserver(positionLens).observe($("selector"));
  function select(i, animate = false) {
    const image = $("hero-image");
    const host = image.parentElement;
    host.querySelector(".outgoing")?.remove();
    if (animate && i !== featured && !reducedMotion.matches && image.complete && image.naturalWidth) {
      const old = image.cloneNode(false);
      old.removeAttribute("id"); old.className = "outgoing";
      host.append(old);
      const fade = () => {
        if (!old.isConnected) return;
        old.animate([{opacity:1},{opacity:0}],{duration:260,easing:"ease-out",fill:"forwards"}).finished.then(() => old.remove(),() => old.remove());
      };
      queueMicrotask(() => image.decode().then(fade,() => old.remove()));
    }
    featured = i;
    const project = projects[i];
    $("hero-image").src = FrameCollection.url(project.cover);
    $("hero-image").style.objectPosition = project.id === "shuyi" ? "50% 27%" : "center";
    $("hero-name").textContent = project.title[lang];
    $("hero-category").textContent = project.category[lang];
    $("frame-count").textContent = number(i + 1) + " / " + number(projects.length);
    $("prologue").dataset.work = project.id;
    positionLens();
    $("feature-link").href = FrameCollection.detail(project.id,lang);
    [...$("selector").children].forEach((button,j) => button.setAttribute("aria-pressed",String(i === j)));
  }
  function mark(id) {
    for (const link of $("directory").children) {
      if (link.hash === "#" + id) link.setAttribute("aria-current","location");
      else link.removeAttribute("aria-current");
    }
  }
  function syncScroll() {
    frame = 0;
    const range = document.documentElement.scrollHeight - innerHeight;
    const progress = range > 0 ? Math.max(0, Math.min(1,scrollY / range)) : 0;
    $("reading-progress").style.transform = "scaleX(" + progress + ")";
    $("navbar").classList.toggle("on-paper", $("prologue").getBoundingClientRect().bottom <= $("navbar").offsetHeight);
    const cards = [...$("projects").children];
    if (!cards.length) return;
    const readingLine = Math.min(innerHeight * .36, 270);
    const visibleRow = cards.filter(card => card.getBoundingClientRect().top <= readingLine);
    const last = visibleRow.at(-1) || cards[0];
    const rowTop = last.getBoundingClientRect().top;
    const row = cards.filter(card => Math.abs(card.getBoundingClientRect().top - rowTop) < 3);
    const selected = row.find(card => "#" + card.id === location.hash);
    const active = progress >= .995 ? cards.at(-1) : selected || row[0];
    if (currentRow !== active) { mark(active.id); currentRow = active; }
  }
  function onScroll() {
    if (!frame) frame = requestAnimationFrame(syncScroll);
  }
  window.addEventListener("scroll",onScroll,{passive:true});
  window.addEventListener("resize",onScroll);
  window.addEventListener("hashchange",onScroll);
  function step(offset) {
    if (projects.length) select((featured + offset + projects.length) % projects.length, true);
  }
  $("prev-feature").addEventListener("click", () => step(-1));
  $("next-feature").addEventListener("click", () => step(1));
  let touchStart, swiped = false;
  const slide = $("feature-link");
  slide.addEventListener("pointerdown", e => {
    swiped = false;
    touchStart = e.pointerType === "touch" ? [e.clientX,e.clientY] : null;
  });
  slide.addEventListener("pointercancel", () => { touchStart = null; });
  slide.addEventListener("pointerup", e => {
    if (!touchStart) return;
    const dx = e.clientX - touchStart[0], dy = e.clientY - touchStart[1];
    touchStart = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      swiped = true; step(dx < 0 ? 1 : -1);
    }
  });
  slide.addEventListener("click", e => { if (swiped && e.detail) e.preventDefault(); swiped = false; });
  slide.addEventListener("pointermove", e => {
    if (reducedMotion.matches || e.pointerType !== "mouse") return;
    const r = slide.getBoundingClientRect();
    slide.style.setProperty("--glint", (100 * (e.clientX-r.left)/r.width).toFixed(1) + "%");
  });
  $("selector").addEventListener("keydown", e => {
    if (!projects.length || !["ArrowLeft","ArrowRight","Home","End"].includes(e.key)) return;
    e.preventDefault();
    let index = featured;
    if (e.key === "Home") index = 0;
    else if (e.key === "End") index = projects.length - 1;
    else index = (featured + (e.key === "ArrowRight" ? 1 : -1) + projects.length) % projects.length;
    select(index,true); $("selector").children[index].focus({preventScroll:true});
  });
  function projectBlock(project) {
    const title = project.title[lang];
    const link = FrameCollection.detail(project.id,lang);
    const article = el("article","project");
    article.id = project.id;
    const still = el("a","still");
    still.href = link;
    still.dataset.work = project.id;
    still.setAttribute("aria-label", tr("进入作品","Open project") + " · " + title);
    const image = el("img");
    image.alt = ""; image.loading = "lazy"; image.decoding = "async";
    image.src = FrameCollection.url(project.cover);
    still.append(image,el("span","duration",duration(project.duration)));
    const body = el("div");
    const meta = el("div","project-meta");
    meta.append(el("span",null,project.category[lang]));
    if (project.recorded) meta.append(el("span",null,project.recorded.replaceAll("-",".")));
    const heading = el("h3");
    const titleLink = el("a",null,title); titleLink.href = link;
    heading.append(titleLink);
    const enter = el("a","enter",tr("进入作品","View project") + " · " + tr(project.groups.length + " 个片段", project.groups.length + (project.groups.length === 1 ? " excerpt" : " excerpts")));
    enter.href = link;
    body.append(meta,heading,el("p",null,project.summary[lang]),enter);
    article.append(still,body);
    return article;
  }
  function render() {
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
    document.title = tr("Maya 作品放映室","Maya Screening Room") + " · Frame Index";
    captions.forEach(node => { node.textContent = node.dataset[lang]; });
    $("lang").textContent = tr("EN","中文");
    $("lang").setAttribute("aria-label",tr("Switch to English","切换到中文"));
    $("prev-feature").setAttribute("aria-label", tr("上一部作品", "Previous project"));
    $("next-feature").setAttribute("aria-label", tr("下一部作品", "Next project"));
    $("selector").setAttribute("aria-label", tr("切换作品", "Choose a project"));
    if (!projects.length) return;
    const count = projects.reduce((sum,p) => sum + p.groups.length,0);
    $("total").textContent = tr(projects.length + " 部作品 / " + count + " 个选段",projects.length + " projects / " + count + " excerpts");
    $("selector").replaceChildren(...projects.map((p,i) => {
      const button = el("button"); button.type = "button";
      button.setAttribute("aria-label",tr("预览","Preview") + " " + p.title[lang]);
      button.title = p.title[lang];
      const image = el("img"); image.src = FrameCollection.url(p.cover); image.alt = "";
      if (p.id === "shuyi") image.style.objectPosition = "50% 27%";
      button.append(image);
      button.addEventListener("click", () => select(i,true));
      return button;
    }));
    $("directory").replaceChildren(...projects.map((p,i) => {
      const a = el("a"); a.href = "#" + p.id;
      a.append(el("span",null,number(i+1)),document.createTextNode(p.title[lang]));
      return a;
    }));
    $("projects").replaceChildren(...projects.map(projectBlock));
    select(featured);
    observer?.disconnect();
    observer = new IntersectionObserver(entries => {
      for (const {target,isIntersecting} of entries) {
        if (!isIntersecting) continue;
        target.classList.add("entered");
        observer.unobserve(target);
      }
    },{threshold:.08});
    for (const card of $("projects").children) observer.observe(card);
    currentRow = null;
    syncScroll();
  }
  $("lang").addEventListener("click", () => {
    lang = lang === "zh" ? "en" : "zh";
    const url = new URL(location.href);
    if (lang === "en") url.searchParams.set("lang","en"); else url.searchParams.delete("lang");
    history.replaceState(null,"",url); render();
  });
  render();
  FrameCollection.load().then(data => {
    projects = data; render();
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior:"instant"});
  }).catch(() => { $("load-status").textContent = tr("作品目录暂时无法加载，请刷新。","The project index could not load. Please refresh."); });
})();
