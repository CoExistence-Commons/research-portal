"use strict";
(() => {
  const $ = id => document.getElementById(id);
  const form = $("search-form"), query = $("query"), section = $("section"), kind = $("kind");
  const results = $("results"), status = $("results-status"), pagination = $("pagination");
  const previous = $("previous"), next = $("next"), pageLabel = $("page");
  const pageSize = 25;
  let index = [], matches = [], page = 0, ready = false;
  const normalize = value => value.normalize("NFKC").toLocaleLowerCase("en").trim();
  function el(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  function render() {
    results.replaceChildren();
    const total = matches.length, pages = Math.ceil(total/pageSize);
    for (const item of matches.slice(page*pageSize,(page+1)*pageSize)) {
      const row = el("li","","question-row");
      row.append(el("span",item.number || "Collection","num"));
      const body = el("div");
      if (item.context) body.append(el("p",item.context,"context"));
      const a = el("a",item.title);
      a.href = "../research/" + item.id + "/";
      body.append(a, el("p",item.id + (item.historic && item.historic !== item.number ? " · Historical " + item.historic : ""),"context"));
      if (item.summary) body.append(el("p",item.summary));
      row.append(body,el("span",item.kind === "research_question" ? "Planned" : item.kind,"status"));
      results.append(row);
    }
    status.textContent = total ? total.toLocaleString("en") + " matching records · Showing " + (page*pageSize+1) + "–" + Math.min(total,(page+1)*pageSize) : "No matching records. Try a different search or remove a filter.";
    pagination.hidden = pages <= 1;
    previous.disabled = page === 0;
    next.disabled = page+1 >= pages;
    pageLabel.textContent = "Page " + (page+1) + " of " + pages;
  }
  function search(updateUrl=true) {
    if (!ready) return;
    const q = normalize(query.value);
    const tokens = q.split(/\s+/).filter(Boolean);
    matches = index.filter(item => {
      if (section.value && item.section !== section.value) return false;
      if (kind.value && item.kind !== kind.value) return false;
      return tokens.every(t => item.searchText.includes(t));
    });
    // Exact ID or exact historical/current reference always comes first.
    if (q) matches.sort((a,b) => {
      const score = i => (i.id.toLowerCase() === q ? 4 : normalize(i.historic) === q || normalize(i.number) === q ? 3 : normalize(i.title) === q ? 2 : normalize(i.title).includes(q) ? 1 : 0);
      return score(b)-score(a);
    });
    page=0;
    if (updateUrl) {
      const params = new URLSearchParams();
      if (query.value.trim()) params.set("q",query.value.trim());
      if (section.value) params.set("section",section.value);
      if (kind.value) params.set("kind",kind.value);
      history.replaceState(null,"",location.pathname+(params.size ? "?"+params : ""));
    }
    render();
  }
  const params = new URLSearchParams(location.search);
  query.value = params.get("q") || "";
  section.value = params.get("section") || "";
  if (section.selectedIndex===-1) section.value="";
  kind.value = params.get("kind") || "";
  if (kind.selectedIndex===-1) kind.value="";
  form.addEventListener("submit",e => {e.preventDefault();search();});
  section.addEventListener("change",()=>search());
  kind.addEventListener("change",()=>search());
  previous.addEventListener("click",()=>{if(page>0){page--;render();}});
  next.addEventListener("click",()=>{if((page+1)*pageSize<matches.length){page++;render();}});
  fetch("../assets/search-index.json").then(r=>{if(!r.ok)throw Error("index");return r.json();}).then(data=>{
    if (!Array.isArray(data) || data.length!==8921) throw Error("invalid index");
    index = data.map(item=>({...item, searchText:normalize([item.id,item.title,item.number,item.historic,item.summary,item.context,item.editorial].join(" "))}));
    ready=true;
    search(false);
  }).catch(()=>{status.textContent="Could not load the search index. Start the local HTTP server as described in the preview README, or browse the section directory.";});
})();
