(() => {
  const base = new URL("../../", document.currentScript.src);
  const url = path => new URL(path, base).href;
  async function json(path) {
    const response = await fetch(url(path));
    if (!response.ok) throw new Error(path + " HTTP " + response.status);
    return response.json();
  }
  function build(project, legacy) {
    let feature;
    let groups;
    if (project.sourceGroup) {
      const film = legacy.groups.find(group => group.id === project.sourceGroup);
      if (!film) throw new Error("Missing source film for " + project.id);
      feature = film;
      groups = film.video.chapters.map((part, i, all) => ({
        ...film, id: "chapter-" + i, slot: i + 1, name_zh: part.zh, name_en: part.en,
        title_zh: "", title_en: "", startAt: part.start,
        seconds: (all[i + 1]?.start ?? film.video.duration_seconds) - part.start
      }));
    } else {
      groups = project.segments.map((part, i) => ({
        id: part.id, slot: i + 1, name_zh: part.title.zh, name_en: part.title.en,
        title_zh: part.note.zh, title_en: part.note.en, cover: part.cover, status: "ready",
        seconds: part.seconds, video: {kind: "file", src: part.video, duration_seconds: part.seconds}
      }));
      feature = groups.find(group => group.id === project.featured) || groups[0];
    }
    return {...project, groups, feature, duration: groups.reduce((sum, g) => sum + g.seconds, 0)};
  }
  let catalog;
  function load() {
    catalog ??= Promise.all([json("data/portfolio.json"), json("data/works.json")])
      .then(([list, legacy]) => list.projects.map(project => build(project, legacy)));
    return catalog;
  }
  function detail(id, lang = "zh") {
    const target = new URL("studio/", base);
    target.searchParams.set("work", id);
    if (lang === "en") target.searchParams.set("lang", "en");
    return target.href;
  }
  window.FrameCollection = {load, url, detail};
})();
